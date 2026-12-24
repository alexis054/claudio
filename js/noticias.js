/* Novedades normativas: lee las noticias publicadas desde Supabase (solo lectura, clave pública). */
(function () {
  'use strict';
  var C = window.CAMPUS_CONFIG || {}, list = document.getElementById('news-list'), bar = document.getElementById('news-filters');
  if (!list) return;
  var AREAS = { nacional: 'Nacional', provincial: 'Provincia de Buenos Aires', zarate: 'Zárate', campana: 'Campana' };
  var items = [], area = '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }
  function fmt(d) { try { return new Date(d + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } }

  function render() {
    var l = items.filter(function (n) { return !area || n.area === area; });
    if (!l.length) { list.innerHTML = '<p class="news-empty">' + (items.length ? 'No hay novedades en este ámbito por ahora.' : 'Todavía no hay novedades publicadas. Volvé a pasar pronto.') + '</p>'; return; }
    list.innerHTML = l.map(function (n) {
      var u = safeUrl(n.source_url);
      return '<article class="news-card"><div class="news-meta"><span class="news-area news-area-' + esc(n.area) + '">' + esc(AREAS[n.area] || n.area) + '</span><time datetime="' + esc(n.published_at) + '">' + esc(fmt(n.published_at)) + '</time></div>' +
        '<h2>' + esc(n.title) + '</h2><p>' + esc(n.summary) + '</p>' +
        (u ? '<a class="news-src" href="' + esc(u) + '" target="_blank" rel="noopener">Ver la norma oficial' + (n.source_name ? ' (' + esc(n.source_name) + ')' : '') + '<span class="visually-hidden"> (se abre en otra pestaña)</span></a>' : '') + '</article>';
    }).join('');
  }
  function done(rows) { items = rows || []; render(); }
  function fail() { list.innerHTML = '<p class="news-empty">No pudimos cargar las novedades. Probá de nuevo en un rato.</p>'; }

  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-area]'); if (!b) return;
    area = b.dataset.area;
    bar.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    render();
  });

  if (C.supabaseUrl && C.supabaseAnonKey) {
    fetch(C.supabaseUrl + '/rest/v1/news?select=id,title,summary,area,source_name,source_url,published_at&published=eq.true&order=published_at.desc&limit=100',
      { headers: { apikey: C.supabaseAnonKey, Authorization: 'Bearer ' + C.supabaseAnonKey } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(done, fail);
  } else {
    // Modo demo: usa lo cargado en el navegador desde el panel de pruebas.
    try { var d = JSON.parse(localStorage.getItem('ecc_demo_db_v2') || '{}'); done((d.news || []).filter(function (n) { return n.published; }).sort(function (a, b) { return a.published_at < b.published_at ? 1 : -1; })); } catch (e) { done([]); }
  }
})();
