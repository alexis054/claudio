// Recolector de normas de tránsito en SIBOM (Zárate y Campana).
// Lee los últimos boletines, separa las normas, se queda con las de tránsito y las guarda como BORRADOR en Supabase.
// Nada se publica solo: hay que aprobarlo desde el panel de administración.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, readFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = (process.env.SIBOM_BASE || 'https://sibom.slyt.gba.gob.ar').replace(/\/$/, '');
// Acepta la URL aunque venga sin https://, con espacios, o con /rest/v1 al final
let SB_URL = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
if (SB_URL && !/^https?:\/\//i.test(SB_URL)) SB_URL = 'https://' + SB_URL;
const SB_KEY = (process.env.SUPABASE_SERVICE_KEY || '').trim();
const DRY = process.env.DRY_RUN === '1' || process.env.DRY_RUN === 'true';
let AJ = {}; try { AJ = JSON.parse(readFileSync(new URL('./ajustes.json', import.meta.url), 'utf8')); } catch { /* sin ajustes: valores por defecto */ }
const MAX_BULLETINS = +(process.env.MAX_BULLETINS || AJ.boletines_por_municipio || 8);   // por municipio, los más recientes
const MAX_DAYS = +(process.env.MAX_DAYS || AJ.dias_hacia_atras || 45);                    // ignora lo más viejo que esto
process.env.PBA_PAGES = process.env.PBA_PAGES || String(AJ.paginas_leyes_provincia || 3);
const CITIES = [{ id: 134, name: 'Zárate', area: 'zarate' }, { id: 18, name: 'Campana', area: 'campana' }];

const PAL = JSON.parse(readFileSync(new URL('./palabras.json', import.meta.url), 'utf8'));
const norm = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const esc = (t) => norm(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
const mk = (list) => list.map((w) => ({ w, re: new RegExp('(^|[^a-z0-9])' + esc(w) + (/\d$/.test(w) ? '(?![0-9]|\\.\\d)' : ''), 'i') })); // prefijo: 'conductor' encuentra 'conductores'
const STRONG = mk(PAL.fuertes), WEAK = mk(PAL.debiles), MIN_WEAK = PAL.minimo_debiles ?? 3;
const HEAD = /^[ \t]*(ORDENANZA|DECRETO(?:\s+(?:H\.?C\.?D\.?|DE))?|RESOLUCI[ÓO]N)\s*(?:N[º°o.]*\s*)?(\d[\d.]*\s*(?:[\/-]\s*\d{2,4})?)/gim;

const log = (...a) => console.log(...a);
async function get(url, bin) {
  const r = await fetch(url, { signal: AbortSignal.timeout(120000), headers: { 'User-Agent': 'EscuelaClaudio-recolector/1.0 (+escueladeconductoresclaudio.com.ar)' } });
  if (!r.ok) throw new Error(`${r.status} en ${url}`);
  return bin ? Buffer.from(await r.arrayBuffer()) : r.text();
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function listBulletins(html) {
  // En SIBOM "Ver Boletín" es un formulario (<form action="/bulletins/16366">) y la fecha va ANTES del botón.
  // También aceptamos enlaces <a href> por si cambian el diseño.
  const out = [], seen = new Set();
  const dates = [...html.matchAll(/Publicado\s+el\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/gi)].map((m) => ({ pos: m.index, iso: `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` }));
  for (const m of html.matchAll(/(?:action|href)\s*=\s*["']([^"']*bulletins?\/(\d+))["']/gi)) {
    const id = m[2]; if (seen.has(id)) continue; seen.add(id);
    const before = dates.filter((d) => d.pos < m.index && m.index - d.pos < 600).pop();   // la más cercana anterior
    const after = dates.find((d) => d.pos > m.index && d.pos - m.index < 600);
    const d = before || after;
    out.push({ id, date: d ? d.iso : null });
  }
  return out.slice(0, MAX_BULLETINS);
}
function diagnose(name, html) {
  const hrefs = [...new Set([...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]))];
  console.error(`  [diagnóstico ${name}] largo=${html.length} título=${(html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]?.trim()}`);
  console.error(`  [diagnóstico ${name}] ${hrefs.length} enlaces. Primeros 40: ${hrefs.slice(0, 40).join(' | ')}`);
  const i = html.search(/Publicado/i);
  console.error(`  [diagnóstico ${name}] texto alrededor de "Publicado": ${i < 0 ? '(no aparece "Publicado" en el HTML)' : html.slice(Math.max(0, i - 600), i + 300).replace(/\s+/g, ' ')}`);
}

function pdfPages(buf) {
  const dir = mkdtempSync(join(tmpdir(), 'sibom-')), f = join(dir, 'b.pdf');
  writeFileSync(f, buf);
  const txt = execFileSync('pdftotext', ['-layout', f, '-'], { maxBuffer: 200 * 1024 * 1024 }).toString('utf8');
  return txt.split('\f');
}

function splitNorms(pages) {
  // Une todo el texto marcando en qué página empieza cada norma.
  let full = '', starts = [];
  pages.forEach((p, i) => { starts.push({ pos: full.length, page: i + 1 }); full += p + '\n'; });
  const pageAt = (pos) => { let pg = 1; for (const s of starts) if (s.pos <= pos) pg = s.page; return pg; };
  const heads = [...full.matchAll(HEAD)].map((m) => ({ pos: m.index, kind: m[1], num: m[2].replace(/\s+/g, '') }));
  return heads.map((h, i) => ({ ...h, page: pageAt(h.pos), text: full.slice(h.pos, i + 1 < heads.length ? heads[i + 1].pos : full.length) }));
}

// 'si' = va como borrador; 'revisar' = coincidencia débil (se lista aparte para mirar a mano); 'no' = sin relación
function classify(raw) {
  const t = norm(raw).replace(/\b(convenios?|contratos?|acuerdos?|negociacion(?:es)?|seguros?)\s+colectiv\w*/g, ' '), s = STRONG.filter((x) => x.re.test(t)).map((x) => x.w), w = WEAK.filter((x) => x.re.test(t)).map((x) => x.w);
  if (s.length || w.length >= MIN_WEAK) return { v: 'si', why: [...s, ...w] };
  return w.length ? { v: 'revisar', why: w } : { v: 'no', why: [] };
}
// Texto "limpio" de la norma: sin el encabezado (Ordenanza Nº…), sin la fecha de cabecera ni pies de página
function bodyOf(raw) {
  let t = raw.replace(/\s+/g, ' ').trim();
  t = t.replace(/^(ORDENANZA|DECRETO(?:\s+(?:H\.?C\.?D\.?|DE))?|RESOLUCI[ÓO]N)\s*(?:N[º°o.]*\s*)?\d[\d.]*\s*(?:[\/-]\s*\d{2,4})?/i, '');
  t = t.replace(/^[\s\-–:.,]*(?:[A-ZÁÉÍÓÚa-záéíóúñ ]{3,25},\s*)?\d{1,2}\s+de\s+[a-záéíóú]+\s+de\s+\d{4}[\s.,:-]*/i, '');
  t = t.replace(/(Municipio de [A-Za-záéíóúñ ]+)?\s*Bolet[íi]n Oficial[^.]{0,40}P[áa]g\.?\s*\d+/gi, ' ');
  t = t.replace(/Publicad[oa]\s+en\s+versi[óo]n\s+extractada\.?/gi, ' ');
  return t.replace(/^(Expte\.?|Corresp\.?\s*Expte\.?)[^.]{0,40}\.?\s*/i, '').trim();
}
function cutClean(x, max) {
  if (x.length <= max) return x;
  const cut = x.slice(0, max), br = Math.max(cut.lastIndexOf(', '), cut.lastIndexOf('; '), cut.lastIndexOf(': '));
  let r = br > max * 0.55 ? cut.slice(0, br) : cut.replace(/\s+\S*$/, '');
  r = r.replace(/(\s+(de|del|la|el|los|las|y|e|a|al|en|por|que|para|con|o|u|su|sus|un|una))+$/i, '');   // no terminar en "de…"
  return r + '…';
}
function brief(raw) {
  const t = bodyOf(raw);
  const m = t.match(/art[ií]culo\s*1\s*[°º.o]*\s*[:.\-–]?\s*(.{20,})/i);
  const src = m ? m[1].split(/\s+art[ií]culo\s*\d/i)[0] : t.replace(/^(VISTO|CONSIDERANDO)\s*:?\s*/i, '');
  const sent = src.split(/(?<=[.;])\s+(?=[A-ZÁÉÍÓÚ¿¡])/);
  let sum = ''; for (let i = 0; i < sent.length && sum.length < 260; i++) sum += (sum ? ' ' : '') + sent[i];
  sum = cutClean(sum, 420);
  return sum.length >= 25 ? sum : 'Publicada en versión extractada: abrí el enlace para leer el texto completo.';
}
function subject(text) {
  // 1) línea en mayúsculas debajo del encabezado (el "asunto"), 2) comienzo del Artículo 1°, 3) comienzo del texto
  const lines = text.split('\n').slice(1, 10).map((l) => l.trim()).filter(Boolean);
  const caps = lines.find((x) => x.length > 12 && x.length < 140 && x === x.toUpperCase() && /[A-ZÁÉÍÓÚ]{4}/.test(x) && !/^(VISTO|CONSIDERANDO|ARTICULO|ARTÍCULO|REGISTRESE|REG[ÍI]STRESE)/.test(x));
  if (caps) return caps.charAt(0) + caps.slice(1).toLowerCase();
  const t = bodyOf(text);
  const m = t.match(/art[ií]culo\s*1\s*[°º.o]*\s*[:.\-–]?\s*(.{15,})/i);
  const src = (m ? m[1] : t.replace(/^(VISTO|CONSIDERANDO)\s*:?\s*/i, '')).split(/\s+art[ií]culo\s*\d/i)[0];
  return src.length >= 15 ? cutClean(src, 100) : '';
}
const kindName = (k) => { const x = k.toUpperCase(); return x.startsWith('ORDEN') ? 'Ordenanza' : x.startsWith('RESOL') ? 'Resolución' : x.includes('HCD') || x.includes('H.C.D') ? 'Decreto HCD' : 'Decreto'; };

async function insert(rows) {
  if (!rows.length) return 0;
  const r = await fetch(`${SB_URL}/rest/v1/news?on_conflict=source_ref`, {
    method: 'POST',
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' },
    body: JSON.stringify(rows),
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${await r.text()}`);
  return (await r.json()).length;
}

if (!DRY) {
  try { const u = new URL(SB_URL); if (!/\.supabase\.(co|in)$/.test(u.hostname)) console.error(`⚠ SUPABASE_URL apunta a "${u.hostname}": ¿es la Project URL de Supabase (algo.supabase.co)?`); }
  catch { console.error('✗ SUPABASE_URL no es una dirección válida. Debe verse como https://xxxxxxxx.supabase.co (Settings → API → Project URL).'); process.exit(2); }
  if (!/^eyJ|^sb_secret_/.test(SB_KEY)) console.error('⚠ SUPABASE_SERVICE_KEY no tiene el formato esperado (suele empezar con "eyJ" o "sb_secret_"). Revisá que sea la clave service_role y no la anon.');
}
let problems = 0, total = 0; const review = [];
if (!DRY && (!SB_URL || !SB_KEY)) { console.error('Faltan SUPABASE_URL y SUPABASE_SERVICE_KEY (o usá DRY_RUN=1).'); process.exit(2); }
const today = new Date().toISOString().slice(0, 10);

for (const c of CITIES) {
  try {
    const html = await get(`${BASE}/cities/${c.id}`);
    const bs = listBulletins(html);
    log(`\n== ${c.name}: ${bs.length} boletines en la lista`);
    if (!bs.length) { console.error(`  ✗ No encontré boletines en la página de ${c.name}: ¿cambió el formato de SIBOM?`); diagnose(c.name, html); problems++; continue; }
    for (const b of bs) {
      if (b.date && (Date.parse(today) - Date.parse(b.date)) / 864e5 > MAX_DAYS) { log(`  - boletín ${b.id} (${b.date}): muy viejo, se omite`); continue; }
      try {
        await sleep(1500);
        const pages = pdfPages(await get(`${BASE}/bulletins/${b.id}.pdf`, true));
        const norms = splitNorms(pages).map((n) => ({ ...n, c: classify(n.text) })), hits = norms.filter((n) => n.c.v !== 'no');
        for (const n of norms.filter((x) => x.c.v === 'revisar')) review.push(`${c.name} – ${kindName(n.kind)} ${n.num} (${n.c.why.join(', ')}): ${BASE}/bulletins/${b.id}.pdf#page=${n.page}`);
        total += norms.length;
        log(`  - boletín ${b.id} (${b.date || 's/fecha'}): ${pages.length} págs, ${norms.length} normas, ${hits.filter((n) => n.c.v === 'si').length} de tránsito, ${hits.filter((n) => n.c.v === 'revisar').length} dudosas`);
        const rows = hits.map((n) => {
          const kind = kindName(n.kind), sub = subject(n.text);
          return {
            title: `${kind} ${n.num}${sub ? ' – ' + sub : ''}`.slice(0, 200),
            summary: brief(n.text) || 'Revisar el texto de la norma.',
            area: c.area, kind, source_name: `SIBOM ${c.name}`,
            source_url: `${BASE}/bulletins/${b.id}.pdf#page=${n.page}`,
            published_at: b.date || today, published: false, auto: true, review: n.c.v === 'revisar',
            source_ref: `sibom:${c.id}:${b.id}:${kind}-${n.num}`,
          };
        });
        for (const r of rows) log(`      ${r.review ? '? (dudosa)' : '·'} ${r.title}`);
        if (!DRY) log(`      → ${await insert(rows)} nuevos borradores (el resto ya estaba cargado)`);
      } catch (e) { console.error(`  ✗ boletín ${b.id}: ${e.message}`); problems++; }
    }
  } catch (e) { console.error(`✗ ${c.name}: ${e.message}`); problems++; }
}
// Fuentes provinciales (si algo falla acá no frena el resto)
try {
  const m = await import('./leyes-pba.mjs');
  const r = await m.run({ classify, insert, get, DRY, MAX_DAYS, today, log, review });
  problems += r.problems; total += r.read;
} catch (e) { console.error(`✗ Leyes provinciales: ${e.message}`); problems++; }
try {
  const m = await import('./bo-pba.mjs');
  const r = await m.run({ classify, insert, get, pdfPages, splitNorms, brief, subject, kindName, DRY, today, log, review, DAYS: +(process.env.BOPBA_DAYS || AJ.dias_boletin_provincial || 7) });
  problems += r.problems; total += r.read;
} catch (e) { console.error(`✗ Boletín Oficial provincial: ${e.message}`); problems++; }
try {
  if (AJ.espera_nacion_segundos && !process.env.BONAC_ESPERA) process.env.BONAC_ESPERA = String(AJ.espera_nacion_segundos);
  const m = await import('./bo-nacion.mjs');
  const r = await m.run({ classify, insert, get, brief, subject, DRY, today, log, review, DAYS: +(process.env.BONAC_DAYS || AJ.dias_boletin_nacional || 2) });
  problems += r.problems; total += r.read;
} catch (e) { console.error(`✗ Boletín Oficial de la Nación: ${e.message}`); problems++; }

log(`\nFin. Normas leídas: ${total}. Problemas: ${problems}.`);
if (review.length) {
  log(`\nDudosas (cargadas en el panel, sección 'Para revisar'):`); review.forEach((r) => log('  · ' + r));
}
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Búsqueda en SIBOM\n- Normas leídas: **${total}**\n- Problemas: **${problems}**\n` + (review.length ? `\n### Coincidencias débiles (no cargadas)\n` + review.map((r) => '- ' + r).join('\n') + '\n' : ''));
if (problems) process.exit(1); // GitHub avisa por mail cuando falla: así no creemos que "no hubo novedades"
