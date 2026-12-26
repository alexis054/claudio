// Leyes de la Provincia de Buenos Aires (normas.gba.gob.ar → "Últimas leyes").
// Cada ley trae un "Resumen" oficial, así que se clasifica con eso. Se guardan como borrador, igual que SIBOM.
const BASE = (process.env.PBA_BASE || 'https://normas.gba.gob.ar').replace(/\/$/, '');
const PAGES = +(process.env.PBA_PAGES || 3);   // 10 leyes por página, de la más nueva a la más vieja

const strip = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const sentence = (t) => { // "MODIFICA LA LEY 13927…" → "Modifica la ley 13927…"
  const l = t.toLowerCase().replace(/(^|[.;:]\s+)([a-záéíóúñ])/g, (_, a, b) => a + b.toUpperCase());
  return l.replace(/\bley (\d)/g, 'Ley $1').replace(/\bdecreto (\d)/g, 'Decreto $1');
};
const cut = (x, max) => x.length <= max ? x : x.slice(0, max).replace(/\s+\S*$/, '').replace(/(\s+(de|del|la|el|los|las|y|e|a|al|en|por|que|para|con|o|u))+$/i, '') + '…';

export function parseLaws(html) {
  const out = [], seen = new Set();
  const re = /href\s*=\s*["']((?:https?:\/\/normas\.gba\.gob\.ar)?\/ar-b\/ley\/(\d{4})\/(\d+)\/(\d+))["']/gi;
  const hits = [...html.matchAll(re)];
  for (let i = 0; i < hits.length; i++) {
    const m = hits[i], num = m[3];
    if (seen.has(num)) continue; seen.add(num);
    const next = hits.slice(i + 1).find((x) => x[3] !== num);
    const chunk = strip(html.slice(m.index, next ? Math.max(m.index + 1, html.lastIndexOf('<', next.index)) : html.length));
    const res = chunk.match(/Resumen\s*:?\s*(.+)$/i);
    const pub = chunk.match(/publicaci[óo]n\s*:?\s*(\d{2})\/(\d{2})\/(\d{4})/i) || chunk.match(/promulgaci[óo]n\s*:?\s*(\d{2})\/(\d{2})\/(\d{4})/i);
    out.push({ num, year: m[2], id: m[4], path: m[1].replace(/^https?:\/\/normas\.gba\.gob\.ar/i, ''), resumen: res ? res[1].replace(/\s(Fecha de [a-záéíóú]+|Boletín Oficial|Tipo de publicaci[óo]n|Observaciones)\s*:.*$/i, '').replace(/\s+(?:«|‹|›|»|SIBOM\b|RANOP\b|\d\s+\d\s+\d\b|Primero\s+‹|Siguiente\s*›|Anterior\s+\d).*$/i, '').slice(0, 600).trim() : '', date: pub ? `${pub[3]}-${pub[2]}-${pub[1]}` : null });
  }
  return out;
}

export async function run({ classify, insert, get, DRY, MAX_DAYS, today, log, review }) {
  let problems = 0, read = 0;
  log(`\n== Leyes de la Provincia de Buenos Aires (${PAGES} páginas)`);
  const laws = [];
  for (let p = 1; p <= PAGES; p++) {
    try { const html = await get(`${BASE}/ultimas-leyes?page=${p}`); const l = parseLaws(html); if (!l.length && p === 1) { console.error('  ✗ No encontré leyes en la página: ¿cambió el formato de normas.gba.gob.ar?'); diag(html); problems++; } laws.push(...l); }
    catch (e) { console.error(`  ✗ página ${p}: ${e.message}`); problems++; }
  }
  const rows = []; let sinResumen = 0, viejas = 0;
  log(`  ${laws.length} leyes en las páginas leídas (${laws[laws.length - 1]?.date || '?'} la más vieja).`);
  for (const l of laws) {
    if (l.date && (Date.parse(today) - Date.parse(l.date)) / 864e5 > MAX_DAYS) { viejas++; continue; }
    read++;
    if (!l.resumen) sinResumen++;
    const c = classify(l.resumen || '');
    log(`    ${c.v === 'si' ? 'SÍ    ' : c.v === 'revisar' ? 'DUDOSA' : 'no    '} Ley ${l.num} (${l.date || 's/fecha'}): ${(l.resumen || '(sin resumen)').slice(0, 90)}`);
    if (c.v === 'no' || (c.v === 'revisar' && c.why.length < 2)) continue;   // en leyes, 1 palabra débil suelta es ruido
    if (c.v === 'revisar') review.push(`Provincia – Ley ${l.num} (${c.why.join(', ')}): ${BASE}${l.path}`);
    const res = sentence(l.resumen);
    rows.push({
      title: `Ley ${l.num} – ${cut(res, 110)}`.slice(0, 200), summary: cut(res, 420) || 'Revisar el texto de la ley.',
      area: 'provincial', kind: 'Ley', source_name: 'Normas PBA', source_url: `${BASE}${l.path}`,
      published_at: l.date || today, published: false, auto: true, review: c.v === 'revisar', source_ref: `pba:ley:${l.num}`,
    });
  }
  if (viejas) log(`  (${viejas} leyes más viejas que el límite de días: omitidas)`);
  if (read && sinResumen > read / 2) { console.error('  ✗ Más de la mitad de las leyes salieron sin resumen: el lector no está interpretando bien la página.'); diag(laws.length ? '' : ''); problems++; }
  log(`  ${read} leyes recientes leídas, ${rows.length} para revisar`);
  for (const r of rows) log(`      ${r.review ? '? (dudosa)' : '·'} ${r.title}`);
  if (!DRY && rows.length) log(`      → ${await insert(rows)} nuevos borradores (el resto ya estaba cargado)`);
  return { problems, read };
}
function diag(html) {
  const hrefs = [...new Set([...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]))];
  console.error(`  [diagnóstico leyes] largo=${html.length} enlaces=${hrefs.length}. Primeros 30: ${hrefs.slice(0, 30).join(' | ')}`);
  const i = html.search(/Resumen/i); console.error(`  [diagnóstico leyes] alrededor de "Resumen": ${i < 0 ? '(no aparece)' : html.slice(Math.max(0, i - 500), i + 300).replace(/\s+/g, ' ')}`);
}
