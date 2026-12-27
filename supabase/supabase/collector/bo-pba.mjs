// Boletín Oficial de la Provincia de Buenos Aires: decretos, resoluciones y disposiciones.
// Busca las ediciones recientes (sección OFICIAL), baja el PDF de cada una y separa las normas. Borradores, como SIBOM.
const BASE = (process.env.BOPBA_BASE || 'https://boletinoficial.gba.gob.ar').replace(/\/$/, '');
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const fmt = (d) => `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
// Cortes: después de las normas vienen avisos (licitaciones, sociedades…) que no son normas y ensucian la clasificación
const FIN = /\n\s*(LICITACIONES|COLEGIACIONES|TRANSFERENCIAS|CONVOCATORIAS|SOCIEDADES(?: POR ACCIONES SIMPLIFICADAS)?|VARIOS|INSTITUTO DE PREVISI[ÓO]N SOCIAL|HONORABLE TRIBUNAL DE CUENTAS|CONSEJO DE LA MAGISTRATURA|ACORDADAS)\s*\n/;
const MAX_CHARS = 9000;

export function parseEditions(html) {
  const out = new Map();
  const re = /<a\b[^>]*href\s*=\s*["']([^"']*\/secciones\/(\d+)\/descargar)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const hits = [...html.matchAll(re)];
  hits.forEach((m, i) => {
    const id = m[2]; if (out.has(id)) return;
    const label = strip(m[3]).toUpperCase();
    const next = hits.slice(i + 1).find((x) => x[2] !== id);
    const text = strip(html.slice(m.index + m[0].length, next ? Math.max(m.index + m[0].length, html.lastIndexOf('<', next.index)) : html.length));
    const d = text.match(/FECHA DE PUBLICACI[ÓO]N\s*:?\s*(\d{2})\/(\d{2})\/(\d{4})/i), n = text.match(/N[º°o]\s*(\d{4,6})/);
    out.set(id, { id, label: /JUDICIAL/.test(label) ? 'JUDICIAL' : /OFICIAL/.test(label) ? 'OFICIAL' : (/SECCI[ÓO]N\s+JUDICIAL/i.test(text) ? 'JUDICIAL' : 'OFICIAL'), date: d ? `${d[3]}-${d[2]}-${d[1]}` : null, num: n ? n[1] : id });
  });
  return [...out.values()];
}

const soloSi = (c) => (c.v === 'revisar' ? { v: 'no', why: [] } : c); // en boletines grandes, una o dos palabras débiles son puro ruido
import { readFileSync } from 'node:fs';
const PALX = JSON.parse(readFileSync(new URL('./palabras.json', import.meta.url), 'utf8'));
const EXCL = new RegExp((PALX.excluir_provincia || ['(?!x)x']).join('|'), 'i'); // actos de personal, pensiones, sanciones a empresas, compras: no son novedades de tránsito
const HEAD_CHARS = 1800; // solo se clasifica el encabezado de cada norma, no todo su texto
export async function run(ctx) {
  const { classify, insert, get, pdfPages, splitNorms, brief, subject, kindName, DRY, today, log, review, DAYS } = ctx;
  let problems = 0, read = 0, edRead = 0;
  log(`\n== Boletín Oficial de la Provincia de Buenos Aires (últimos ${DAYS} días)`);
  const to = new Date(today + 'T12:00:00Z'), from = new Date(to.getTime() - DAYS * 864e5), eds = new Map();
  for (let p = 1; p <= 15; p++) {
    const q = `search%5Bdate_gteq%5D=${encodeURIComponent(fmt(from))}&search%5Bdate_lteq%5D=${encodeURIComponent(fmt(to))}&search%5Bsection%5D=&search%5Bwords%5D=&commit=Buscar`;
    let html; try { html = await get(`${BASE}/buscar?page=${p}&${q}`); } catch (e) { console.error(`  ✗ búsqueda página ${p}: ${e.message}`); problems++; break; }
    const found = parseEditions(html), before = eds.size;
    found.forEach((e) => eds.set(e.id, e));
    if (!found.length && p === 1) { console.error('  ✗ No encontré ediciones: ¿cambió el formato del Boletín Oficial provincial?'); diag(html); problems++; }
    if (eds.size === before) break; // no hay más páginas
    await new Promise((r) => setTimeout(r, 800));
  }
  const oficiales = [...eds.values()].filter((e) => e.label === 'OFICIAL').sort((a, b) => (a.date < b.date ? 1 : -1));
  log(`  ${eds.size} ediciones en el período (${oficiales.length} de sección OFICIAL)`);
  for (const e of oficiales) {
    try {
      await new Promise((r) => setTimeout(r, 1500));
      const pages = pdfPages(await get(`${BASE}/secciones/${e.id}/descargar`, true));
      const norms = splitNorms(pages).map((n) => { const t = n.text.split(FIN)[0].slice(0, MAX_CHARS); const cab = t.slice(0, HEAD_CHARS); return { ...n, text: t, c: EXCL.test(cab.slice(0, 900)) ? { v: 'no', why: [] } : soloSi(classify(cab)) }; });
      const hits = norms.filter((n) => n.c.v !== 'no'); edRead++; read += norms.length;
      for (const n of norms.filter((x) => x.c.v === 'revisar')) review.push(`Provincia – ${kindName(n.kind)} ${n.num} (${n.c.why.join(', ')}): ${BASE}/secciones/${e.id}/ver#page=${n.page}`);
      log(`  - edición ${e.num} (${e.date || 's/fecha'}): ${pages.length} págs, ${norms.length} normas, ${hits.filter((n) => n.c.v === 'si').length} de tránsito, ${hits.filter((n) => n.c.v === 'revisar').length} dudosas`);
      let rows = hits.map((n) => { const kind = kindName(n.kind), sub = subject(n.text); return {
        title: `${kind} ${n.num}${sub ? ' – ' + sub : ''} (Provincia)`.slice(0, 200), summary: brief(n.text) || 'Revisar el texto de la norma.',
        area: 'provincial', kind, source_name: 'Boletín Oficial PBA', source_url: `${BASE}/secciones/${e.id}/ver#page=${n.page}`,
        published_at: e.date || today, published: false, auto: true, review: n.c.v === 'revisar', source_ref: `pba:bo:${e.num}:${kind}-${n.num}` }; });
      for (const [i, r] of rows.entries()) log(`      · ${r.title}  [${hits[i].c.why.join(', ')}]`);
      if (rows.length > 2) { // muchas coincidencias en un mismo PDF: un solo borrador con la lista y las páginas
        const lista = hits.map((n) => `• ${kindName(n.kind)} ${n.num} (pág. ${n.page}): ${subject(n.text) || brief(n.text).slice(0, 110)}`).join('\n');
        rows = [{ title: `Boletín Oficial PBA ${e.num}: ${hits.length} normas para revisar (Provincia)`, summary: lista.slice(0, 1800), area: 'provincial', kind: 'Boletín', source_name: 'Boletín Oficial PBA', source_url: `${BASE}/secciones/${e.id}/ver`,
          published_at: e.date || today, published: false, auto: true, review: hits.every((n) => n.c.v === 'revisar'), source_ref: `pba:bo:${e.num}:grupo` }];
        log(`      → agrupadas en un solo borrador (${hits.length} normas)`);
      }
      if (!DRY && rows.length) log(`      → ${await insert(rows)} nuevos borradores (el resto ya estaba cargado)`);
    } catch (err) { console.error(`  ✗ edición ${e.num}: ${err.message}`); problems++; }
  }
  return { problems, read };
}
function diag(html) {
  const hrefs = [...new Set([...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]))];
  console.error(`  [diagnóstico BO provincia] largo=${html.length} enlaces=${hrefs.length}. Primeros 30: ${hrefs.slice(0, 30).join(' | ')}`);
}
