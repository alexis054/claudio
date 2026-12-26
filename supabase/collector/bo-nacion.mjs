// Boletín Oficial de la República Argentina (primera sección: decretos, resoluciones, disposiciones).
// Lee el listado de cada día, abre cada aviso (HTML estático) y arma borradores. Si el formato no es el esperado, imprime un diagnóstico.
const BASE = (process.env.BONAC_BASE || 'https://www.boletinoficial.gob.ar').replace(/\/$/, '');
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<br\s*\/?>|<\/p>|<\/div>|<\/h\d>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
const ymd = (d) => `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
const MAX_CHARS = 9000;
const ESPERA = (+(process.env.BONAC_ESPERA || 24)) * 1000; // pausa entre avisos: el sitio corta (429) si vamos rápido

export function parseListing(html) {
  const out = new Map();
  for (const m of html.matchAll(/href\s*=\s*["'](?:https?:\/\/[^"']*)?\/?detalleAviso\/primera\/(\d+)(?:\/(\d{8}))?[^"']*["']/gi)) if (!out.has(m[1])) out.set(m[1], { id: m[1], date: m[2] || null });
  return [...out.values()];
}
export function parseDetail(html) {
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, ''])[1].replace(/\s+/g, ' ').trim();
  const kind = (title.match(/-\s*(Decreto|Decisi[óo]n Administrativa|Resoluci[óo]n(?: Conjunta| General| Sintetizada)?|Disposici[óo]n|Ley)\s+([\w\-\/\.]+)/i) || []);
  const text = strip(html);
  const org = (text.match(/\b(Presidencia de la Naci[óo]n|MINISTERIO[^\n(]{3,80}|AGENCIA[^\n(]{3,80}|JEFATURA[^\n(]{3,80}|SECRETAR[ÍI]A[^\n(]{3,80}|[A-ZÁÉÍÓÚ ]{6,60})\s*\(([A-Z]+-\d{4}-[\w\-]+)\)/) || []);
  const start = text.search(/\bVISTO\b/);
  return { title, kind: kind[1] || '', num: kind[2] || '', org: org[1] ? org[1].trim() : '', body: (start >= 0 ? text.slice(start) : text).slice(0, MAX_CHARS) };
}

export async function run(ctx) {
  const { classify, insert, get, brief, subject, DRY, today, log, review, DAYS } = ctx;
  let problems = 0, read = 0;
  // El sitio responde 429 si vamos rápido: reintenta esperando cada vez más
  const getRetry = async (url) => { for (let k = 0; ; k++) { try { return await get(url); } catch (e) { if (!/^429/.test(e.message) || k >= 4) throw e; await new Promise((r) => setTimeout(r, 8000 * (k + 1))); } } };
  log(`\n== Boletín Oficial de la Nación (últimos ${DAYS} días)`);
  const todayD = new Date(today + 'T12:00:00Z'), avisos = new Map();
  for (let i = 0; i < DAYS; i++) {
    const d = new Date(todayD.getTime() - i * 864e5), wd = d.getUTCDay(); if (wd === 0 || wd === 6) continue;
    const day = ymd(d);
    for (const url of i === 0 ? [`${BASE}/seccion/primera`, `${BASE}/seccion/primera/${day}`] : [`${BASE}/seccion/primera/${day}`]) {
      try {
        const html = await getRetry(url), found = parseListing(html);
        if (found.length) { found.forEach((a) => avisos.has(a.id) || avisos.set(a.id, { ...a, date: a.date || day })); break; }
        if (i === 0) { console.error(`  [diagnóstico BO nación] ${url}: sin enlaces de avisos. largo=${html.length} título=${(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, ''])[1].trim()} enlaces=${[...new Set([...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]))].slice(0, 40).join(' | ')} scripts=${[...html.matchAll(/<script[^>]+src=["']([^"']+)/gi)].map((m) => m[1]).slice(0, 10).join(' | ')}`); }
      } catch (e) { if (i === 0) { console.error(`  ✗ ${url}: ${e.message}`); } }
      await new Promise((r) => setTimeout(r, ESPERA));
    }
  }
  log(`  ${avisos.size} avisos encontrados en el período`);
  if (!avisos.size) { console.error('  ✗ No pude listar avisos del Boletín Nacional (ver diagnóstico arriba).'); return { problems: 1, read: 0 }; }
  const lista = [...avisos.values()].sort((x, y) => (+y.id) - (+x.id));
  log(`  Leyendo uno por uno con ${ESPERA / 1000} s de pausa: tarda unos ${Math.ceil(lista.length * ESPERA / 60000)} min. Sin novedades no se imprime nada, es normal.`);
  let n = 0;
  for (const a of lista) {
    if (++n % 5 === 0) log(`  … ${n}/${lista.length} avisos revisados`);
    try {
      await new Promise((r) => setTimeout(r, ESPERA));
      const url = `${BASE}/detalleAviso/primera/${a.id}${a.date ? '/' + a.date : ''}`, d = parseDetail(await getRetry(url));
      read++;
      if (!d.kind) continue; // avisos que no son normas
      const t = `${d.org}\n${d.body}`; let c = classify(t);
      if (c.v === 'revisar') c = { v: 'no', why: [] };
      if (c.v === 'no') continue;
      const iso = a.date ? `${a.date.slice(0, 4)}-${a.date.slice(4, 6)}-${a.date.slice(6, 8)}` : today, kind = d.kind.replace(/^./, (x) => x.toUpperCase());
      const sub = subject(d.body), row = { title: `${kind} ${d.num}${sub ? ' – ' + sub : ''} (Nación)`.slice(0, 200), summary: brief(d.body) || 'Revisar el texto de la norma.',
        area: 'nacional', kind, source_name: 'Boletín Oficial de la Nación', source_url: url, published_at: iso, published: false, auto: true, review: c.v === 'revisar', source_ref: `nac:bo:${a.id}` };
      log(`      · ${row.title}  [${c.why.join(', ')}]`);
      if (row.review) review.push(`Nación – ${kind} ${d.num} (${c.why.join(', ')}): ${url}`);
      if (!DRY) log(`      → ${await insert([row])} nuevos borradores`);
    } catch (err) { console.error(`  ✗ aviso ${a.id}: ${err.message}`); problems++; }
  }
  log(`  avisos leídos: ${read}`);
  return { problems, read };
}
