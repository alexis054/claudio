(function () {
  'use strict';
  var CFG = window.CAMPUS_CONFIG, API = window.API;
  var root = document.getElementById('root');

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------- login ---------- */
  var session, tree = [], subById = {};
  function renderLogin(msg) {
    document.title = 'Ingresar | Campus virtual Claudio';
    root.innerHTML =
      '<main class="login" id="main"><form class="login-card" id="login-form" novalidate>' +
      '<img src="../assets/logo-320.png" alt="Escuela de Conductores Claudio" width="112" height="112">' +
      '<h1>Campus virtual</h1>' +
      '<div id="login-error" role="alert">' + (msg ? '<p class="error">' + esc(msg) + '</p>' : '') + '</div>' +
      '<div class="field"><label for="u">Usuario</label><input id="u" name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>' +
      '<div class="field"><label for="p">Contraseña</label><div class="pw-wrap"><input id="p" name="clave" type="password" autocomplete="current-password" required>' +
      '<button class="pw-toggle" type="button" aria-controls="p" aria-pressed="false">Mostrar</button></div></div>' +
      '<button class="btn btn-primary" type="submit">Ingresar</button>' +
      (API.mode === 'demo' && CFG.demoHints ? '<p class="demo-hint"><strong>Modo demo.</strong> ' + API.hints[0] + '</p>' : '') +
      '<p class="back-link"><a href="../index.html">Volver al sitio</a></p>' +
      '</form></main>';
    var form = document.getElementById('login-form'), err = document.getElementById('login-error');
    var pw = document.getElementById('p'), tg = form.querySelector('.pw-toggle');
    tg.addEventListener('click', function () {
      var show = pw.type === 'password'; pw.type = show ? 'text' : 'password';
      tg.textContent = show ? 'Ocultar' : 'Mostrar'; tg.setAttribute('aria-pressed', String(show));
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); err.innerHTML = '';
      var u = form.usuario.value, p = form.clave.value;
      if (!u.trim() || !p) { err.innerHTML = '<p class="error">Completá usuario y contraseña.</p>'; (u.trim() ? pw : form.usuario).focus(); return; }
      var btn = form.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Verificando…';
      API.signIn(u, p).then(function (prof) { startApp(prof); }, function (x) {
        btn.disabled = false; btn.textContent = 'Ingresar';
        err.innerHTML = '<p class="error">' + esc(x.message) + '</p>'; pw.value = ''; pw.focus();
      });
    });
    form.usuario.focus();
  }
  function passwordDialog() {
    var d = document.createElement('dialog'); d.className = 'dlg-box'; d.setAttribute('aria-labelledby', 'pw-t');
    d.innerHTML = '<form id="pw-form" novalidate class="dlg-in"><h2 id="pw-t">Cambiar contraseña</h2>' +
      '<div class="field"><label for="pw0">Contraseña actual</label><input id="pw0" name="cur" type="password" autocomplete="current-password" required></div>' +
      '<div class="field"><label for="pw1">Contraseña nueva</label><input id="pw1" name="n1" type="password" autocomplete="new-password" minlength="8" required><span class="hint">Mínimo 8 caracteres.</span></div>' +
      '<div class="field"><label for="pw2">Repetí la contraseña nueva</label><input id="pw2" name="n2" type="password" autocomplete="new-password" required></div>' +
      '<label class="check"><input type="checkbox" id="pw-show"> Mostrar contraseñas</label>' +
      '<div id="pw-err" role="alert"></div>' +
      '<div class="dlg-actions"><button class="btn btn-ghost" type="button" data-cancel>Cancelar</button><button class="btn btn-primary" type="submit">Guardar</button></div></form>';
    document.body.appendChild(d);
    var f = d.querySelector('form'), err = d.querySelector('#pw-err');
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.querySelector('[data-cancel]').addEventListener('click', function () { d.close(); });
    d.querySelector('#pw-show').addEventListener('change', function (e) { ['cur', 'n1', 'n2'].forEach(function (n) { f[n].type = e.target.checked ? 'text' : 'password'; }); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); err.innerHTML = '';
      function bad(m) { err.innerHTML = '<p class="error">' + esc(m) + '</p>'; }
      if (!f.cur.value) return bad('Escribí tu contraseña actual.');
      if (f.n1.value.length < 8) return bad('La contraseña nueva debe tener al menos 8 caracteres.');
      if (f.n1.value === f.cur.value) return bad('La contraseña nueva tiene que ser distinta de la actual.');
      if (f.n1.value !== f.n2.value) return bad('Las contraseñas nuevas no coinciden.');
      var b = f.querySelector('[type=submit]'); b.disabled = true;
      API.changePassword(f.cur.value, f.n1.value).then(function () {
        f.innerHTML = '<h2 id="pw-t">Contraseña actualizada</h2><p role="status">Desde ahora ingresá con tu contraseña nueva.</p><div class="dlg-actions"><button class="btn btn-primary" type="button" data-cancel>Listo</button></div>';
        f.querySelector('[data-cancel]').addEventListener('click', function () { d.close(); }); f.querySelector('[data-cancel]').focus();
      }, function (x) { b.disabled = false; bad(x.message); });
    });
    d.showModal(); f.cur.focus();
  }

  function logout() { API.signOut().then(function () { location.hash = ''; renderLogin(); }); }

  /* ---------- menú dinámico (máx. pocas entradas de primer nivel: ley de Hick) ---------- */
  var CHEV = '<svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>';
  var openGroups = {};
  var FIXED = { inicio: { t: 'Inicio', skel: 'tiles' }, cuestionarios: { t: 'Banco de preguntas', skel: 'list', d: 'Todas las preguntas del examen teórico, con la respuesta correcta.' }, simulacro: { t: 'Simulacro de examen', skel: 'list', d: 'Rendí un examen con el mismo formato que el de tu municipio.' }, novedades: { t: 'Novedades', skel: 'list', d: 'Cambios en las normas de tránsito que afectan a Zárate y Campana.' }, 'proxima-clase': { t: 'Próxima clase', skel: 'list', d: 'Reservá tu lugar en la siguiente clase.' } };

  function buildTree(list) {
    tree = []; subById = {}; list = list.map(function (x) { return Object.assign({}, x); });
    list.filter(function (x) { return !x.parent_id; }).forEach(function (t) {
      var subs = list.filter(function (x) { return x.parent_id === t.id; });
      if (/^material de estudio$/i.test((t.title || '').trim())) {
        subs = subs.filter(function (x) { return !/^investigaci[oó]n$/i.test((x.title || '').trim()); });
        subs.push({ id: 'verdad', title: '¿Es verdad?', layout: 'verdad', parent_id: t.id, virtual: true });
      }
      if (!subs.length) return;
      t.subs = subs; tree.push(t); subs.forEach(function (s) { s.parent = t; subById['s-' + s.id] = s; });
    });
  }
  function routeId() { var h = location.hash.replace('#', ''); if (h === 'investigacion') h = 's-verdad'; return FIXED[h] || subById[h] ? h : 'inicio'; }
  function routeInfo(id) {
    if (FIXED[id]) return FIXED[id];
    var s = subById[id]; return { t: s.title, skel: s.layout === 'videos' ? 'video' : 'list', d: s.virtual ? 'Lo que decimos en clase, con estudios que lo respaldan.' : s.parent.title };
  }
  function link(id, label, cur) { return '<li><a class="nav-link" href="#' + id + '"' + (cur === id ? ' aria-current="page"' : '') + '>' + esc(label) + '</a></li>'; }
  function navHtml(cur) {
    var h = link('inicio', 'Inicio', cur);
    tree.forEach(function (t, i) {
      if (t.subs.length === 1) { h += link('s-' + t.subs[0].id, t.title, cur); return; }
      var has = t.subs.some(function (s) { return 's-' + s.id === cur; }), open = has || openGroups[t.id];
      h += '<li><button class="nav-group-btn" type="button" aria-expanded="' + !!open + '" aria-controls="grp' + i + '" data-grp="' + i + '" data-sec="' + esc(t.id) + '">' + esc(t.title) + CHEV + '</button>' +
        '<ul class="nav-sub" id="grp' + i + '"' + (open ? '' : ' hidden') + '>' + t.subs.map(function (s) { return link('s-' + s.id, s.title, cur); }).join('') + '</ul></li>';
    });
    return h + link('novedades', 'Novedades', cur) + link('cuestionarios', 'Banco de preguntas', cur) + link('simulacro', 'Simulacro de examen', cur) + link('proxima-clase', 'Próxima clase', cur);
  }

  /* ---------- shell ---------- */
  function startApp(s) {
    session = s;
    API.listSections().then(function (list) { buildTree(list); }, function () { buildTree([]); }).then(function () {
      root.innerHTML =
        '<div class="shell has-tabbar">' +
        '<aside class="sidebar" id="sidebar" aria-label="Menú del campus">' +
        '<a class="sidebar-brand" href="#inicio"><img src="../assets/logo-320.png" alt="" width="44" height="44">Campus Claudio</a>' +
        '<nav aria-label="Campus"><ul id="nav"></ul></nav></aside>' +
        '<div class="scrim" id="scrim" hidden></div>' +
        '<div class="shell-body"><header class="topbar">' +
        '<button class="btn btn-outline btn-sm menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="sidebar">Menú</button>' +
        '<a class="top-brand" href="#inicio"><img src="../assets/logo-320.png" alt="" width="36" height="36"><span>Campus Claudio</span></a>' +
        '<div class="topbar-actions" style="margin-left:auto"><span class="who">' + esc(s.full_name || s.username) + '</span>' +
        '<div class="cfg"><button class="btn btn-ghost btn-sm cfg-btn" id="cfg-btn" type="button" aria-expanded="false" aria-controls="cfg-menu" aria-label="Configuración de la cuenta">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg></button>' +
        '<div class="cfg-menu" id="cfg-menu" hidden><p class="cfg-who">' + esc(s.full_name || s.username) + '</p>' +
        (s.role === 'admin' ? '<a class="cfg-item" href="../admin/index.html">Administración</a>' : '') +
        '<button class="cfg-item" id="chpw" type="button">Cambiar contraseña</button>' +
        '<button class="cfg-item" id="logout" type="button">Salir</button></div></div></div></header>' +
        '<main class="campus-main" id="main" tabindex="-1"><div id="view"></div></main></div>' + '<nav class="tabbar" id="tabbar" aria-label="Secciones principales"><a href="#inicio" data-tab="inicio"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/></svg><span>Inicio</span></a><a href="#novedades" data-tab="novedades"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h13v14H6a2 2 0 0 1-2-2V5Z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M8 9h5M8 13h5"/></svg><span>Novedades</span></a><a href="#cuestionarios" data-tab="cuestionarios"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7"/><path d="M12 17h.01"/></svg><span>Preguntas</span></a><a href="#proxima-clase" data-tab="proxima-clase"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg><span>Clase</span></a></nav>' + '</div>';
      document.getElementById('logout').addEventListener('click', logout);
      var cb = document.getElementById('cfg-btn'), cm = document.getElementById('cfg-menu');
      function cfg(open, back) { cm.hidden = !open; cb.setAttribute('aria-expanded', String(open)); if (open) cm.querySelector('.cfg-item').focus(); else if (back) cb.focus(); }
      cb.addEventListener('click', function () { cfg(cm.hidden); });
      document.addEventListener('click', function (e) { if (!cm.hidden && !e.target.closest('.cfg')) cfg(false); });
      cm.addEventListener('keydown', function (e) {
        var it = Array.prototype.slice.call(cm.querySelectorAll('.cfg-item')), i = it.indexOf(document.activeElement);
        if (e.key === 'Escape') { e.preventDefault(); cfg(false, true); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); it[(i + 1) % it.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); it[(i + it.length - 1) % it.length].focus(); }
        else if (e.key === 'Tab' && !e.shiftKey && i === it.length - 1) cfg(false);
      });
      document.getElementById('chpw').addEventListener('click', function () { cfg(false); passwordDialog(); });
      var sb = document.getElementById('sidebar'), scrim = document.getElementById('scrim'), mb = document.getElementById('menu-btn');
      function drawer(open) { sb.classList.toggle('is-open', open); scrim.hidden = !open; mb.setAttribute('aria-expanded', String(open)); if (open) sb.querySelector('a,button').focus(); }
      mb.addEventListener('click', function () { drawer(mb.getAttribute('aria-expanded') !== 'true'); });
      scrim.addEventListener('click', function () { drawer(false); mb.focus(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sb.classList.contains('is-open')) { drawer(false); mb.focus(); } });
      document.getElementById('nav').addEventListener('click', function (e) {
        var b = e.target.closest('.nav-group-btn');
        if (b) { var i = b.dataset.grp, open = b.getAttribute('aria-expanded') !== 'true'; openGroups[b.dataset.sec] = open; b.setAttribute('aria-expanded', String(open)); document.getElementById('grp' + i).hidden = !open; return; }
        if (e.target.closest('a')) drawer(false);
      });
      window.removeEventListener('hashchange', hashRoute); window.addEventListener('hashchange', hashRoute);
      route(true);
    });
  }
  function hashRoute() { route(); }

  /* ---------- skeletons ---------- */
  function skeleton(kind) {
    var head = '<div class="view-head"><div class="sk sk-title"></div><div class="sk sk-line" style="width:45%"></div></div>';
    if (kind === 'video') return head + '<ul class="video-grid">' + [1, 2, 3].map(function () { return '<li class="video"><div class="sk sk-thumb"></div><div class="body"><div class="sk sk-line" style="width:70%"></div><div class="sk sk-line"></div></div></li>'; }).join('') + '</ul>';
    if (kind === 'tiles') return head + '<div class="tiles">' + [1, 2, 3, 4].map(function () { return '<div class="sk sk-block"></div>'; }).join('') + '</div>';
    return head + '<ul class="res-list">' + [1, 2, 3].map(function () { return '<li class="sk-row"><div class="sk sk-ico"></div><div class="sk-stack"><div class="sk sk-line" style="width:55%"></div><div class="sk sk-line" style="width:85%"></div></div></li>'; }).join('') + '</ul>';
  }

  /* ---------- vistas ---------- */
  var cache = {};
  function head(id) {
    var r = routeInfo(id), sub = subById[id], sib = '';
    if (sub && sub.parent && sub.parent.subs.length > 1) sib = '<nav class="sub-tabs" aria-label="' + esc(sub.parent.title) + '">' + sub.parent.subs.map(function (x) { return '<a class="chip" href="#s-' + esc(x.id) + '"' + ('s-' + x.id === id ? ' aria-current="page"' : '') + '>' + esc(x.title) + '</a>'; }).join('') + '</nav>';
    return '<div class="view-head"><h1 id="view-title" tabindex="-1">' + esc(r.t) + '</h1>' + (r.d ? '<p>' + esc(r.d) + '</p>' : '') + '</div>' + sib;
  }
  function empty(t) { return '<p class="badge" style="font-size:var(--text-sm)">' + esc(t) + '</p>'; }
  function openBtn(it, label) {
    return (it.url || it.file_path) ? '<button class="btn btn-primary btn-sm" type="button" data-open="' + esc(it.id) + '">' + label + '<span class="visually-hidden">: ' + esc(it.title) + '</span></button>' : '<span class="badge">A cargar</span>';
  }
  function fileList(items) {
    items.forEach(function (i) { cache[i.id] = i; });
    if (!items.length) return empty('Todavía no hay material en esta sección.');
    return '<ul class="res-list">' + items.map(function (it) {
      return '<li class="res"><span class="ico" aria-hidden="true">PDF</span><div><h2>' + esc(it.title) + '</h2><p>' + esc(it.description) + '</p></div><div class="act">' + openBtn(it, 'Abrir') + '</div></li>';
    }).join('') + '</ul>';
  }
  var PLAY = '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="21" stroke="currentColor" stroke-width="3"/><path d="m20 16 13 8-13 8V16Z" fill="currentColor"/></svg>';
  // Detecta el tipo de enlace: YouTube / Vimeo se incrustan; el resto se reproduce como archivo de video
  function embedInfo(url) {
    if (!url) return null; var m;
    if ((m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/))) return { type: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0', thumb: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg', vertical: /shorts\//.test(url) };
    if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/))) return { type: 'iframe', src: 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1', thumb: null };
    return { type: 'file' };
  }
  function videoGrid(items) {
    items.forEach(function (i) { cache[i.id] = i; });
    if (!items.length) return empty('Todavía no hay videos en esta sección.');
    return '<ul class="video-grid">' + items.map(function (it) {
      var playable = it.url || it.file_path;
      var inner = '<span class="thumb" data-thumb="' + esc(it.id) + '">' + PLAY + '</span><span class="body"><span class="vtitle">' + esc(it.title) + '</span>' + (it.description ? '<span class="vdesc">' + esc(it.description) + '</span>' : '') + '</span>';
      return '<li class="video">' + (playable ? '<button type="button" class="video-card" data-play="' + esc(it.id) + '" aria-label="Reproducir: ' + esc(it.title) + '">' + inner + '</button>' : '<div class="video-card is-pending">' + inner + '<span class="badge">A cargar</span></div>') + '</li>';
    }).join('') + '</ul>';
  }
  // Miniaturas reales: portada de YouTube o primer cuadro del propio video
  function loadThumbs() {
    [].forEach.call(document.querySelectorAll('[data-thumb]'), function (el) {
      var it = cache[el.dataset.thumb]; if (!it) return;
      var info = embedInfo(it.url);
      function done(node) { el.insertBefore(node, el.firstChild); el.classList.add('has-img'); }
      if (info && info.type === 'iframe') {
        if (!info.thumb) return;
        var img = new Image(); img.alt = ''; img.loading = 'lazy'; img.onload = function () { done(img); }; img.src = info.thumb; return;
      }
      API.mediaUrl(it).then(function (url) {
        if (!url) return;
        var v = document.createElement('video'); v.muted = true; v.preload = 'metadata'; v.playsInline = true; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
        v.addEventListener('loadedmetadata', function () { if (v.videoHeight > v.videoWidth) el.classList.add('portrait'); done(v); });
        v.src = url + (url.indexOf('#') < 0 ? '#t=0.4' : '');
      }, function () {});
    });
  }
  // Feed vertical tipo reels: deslizar para pasar al siguiente video
  var feed, feedMuted = false;
  function ensureFeed() {
    if (feed) return feed;
    feed = document.createElement('dialog'); feed.className = 'feed'; feed.setAttribute('aria-label', 'Videos');
    document.body.appendChild(feed);
    feed.addEventListener('close', function () { feed.innerHTML = ''; });
    return feed;
  }
  function openFeed(startId) {
    var items = [].map.call(document.querySelectorAll('[data-play]'), function (b) { return cache[b.dataset.play]; }).filter(Boolean);
    if (!items.length) return;
    var start = Math.max(0, items.map(function (i) { return i.id; }).indexOf(startId));
    var d = ensureFeed(), many = items.length > 1;
    var ICON_MUTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor"/><path d="m16 9 5 6m0-6-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    var ICON_SOUND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
    d.innerHTML = '<div class="feed-scroller" tabindex="-1">' + items.map(function (it, i) {
      return '<section class="feed-slide" role="group" aria-roledescription="video" aria-label="' + (i + 1) + ' de ' + items.length + ': ' + esc(it.title) + '">' +
        '<div class="feed-media"><div class="feed-load">Cargando…</div></div>' +
        '<div class="feed-info"><h2>' + esc(it.title) + '</h2>' + (it.description ? '<p>' + esc(it.description) + '</p>' : '') + '</div>' +
        '<div class="feed-progress"><span></span></div></section>';
    }).join('') + '</div>' +
      '<button type="button" class="feed-btn feed-close" data-fclose aria-label="Cerrar videos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>' +
      '<button type="button" class="feed-btn feed-mute" data-fmute aria-label="Silenciar"></button>' +
      (many ? '<div class="feed-count" aria-hidden="true"></div><div class="feed-nav"><button type="button" class="feed-btn" data-fnav="-1" aria-label="Video anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="feed-btn" data-fnav="1" aria-label="Video siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><p class="feed-hint" aria-hidden="true">Deslizá para ver el siguiente</p>' : '') +
      '<p class="visually-hidden" aria-live="polite" data-flive></p>';
    var sc = d.querySelector('.feed-scroller'), slides = [].slice.call(d.querySelectorAll('.feed-slide')),
        muteBtn = d.querySelector('[data-fmute]'), count = d.querySelector('.feed-count'), live = d.querySelector('[data-flive]');
    var state = items.map(function () { return { el: null, ready: false, logged: false }; }), current = -1;
    function syncMute() { muteBtn.innerHTML = feedMuted ? ICON_MUTE : ICON_SOUND; muteBtn.setAttribute('aria-label', feedMuted ? 'Activar sonido' : 'Silenciar'); state.forEach(function (st) { if (st.el && st.el.tagName === 'VIDEO') st.el.muted = feedMuted; }); }
    function mount(i, log) {
      var st = state[i], it = items[i]; if (!st || st.ready === 'loading' || st.el) { if (log && st.el && !st.logged) { st.logged = true; API.openItem(it); } return Promise.resolve(); }
      st.ready = 'loading';
      var p = log ? (st.logged = true, API.openItem(it)) : API.mediaUrl(it);
      return p.then(function (url) {
        var box = slides[i].querySelector('.feed-media'), info = embedInfo(it.url);
        if (!url) { box.innerHTML = '<p class="feed-load">Este video todavía no está disponible.</p>'; return; }
        if (info && info.type === 'iframe') {
          st.el = document.createElement('iframe'); st.el.className = 'feed-frame' + (info.vertical ? ' is-vertical' : '');
          st.el.title = it.title; st.el.allow = 'autoplay; fullscreen; picture-in-picture'; st.el.setAttribute('allowfullscreen', ''); st.el.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
          st.el.dataset.src = info.src; box.innerHTML = ''; box.appendChild(st.el); st.ready = true; if (i === current) { st.el.src = info.src; } return;
        }
        var v = document.createElement('video'); v.playsInline = true; v.loop = true; v.muted = feedMuted; v.preload = 'auto'; v.setAttribute('controlsList', 'nodownload');
        v.setAttribute('aria-label', it.title);
        v.addEventListener('timeupdate', function () { var b = slides[i].querySelector('.feed-progress span'); if (v.duration) b.style.width = (v.currentTime / v.duration * 100) + '%'; });
        v.addEventListener('error', function () { box.innerHTML = '<p class="feed-load">No se pudo reproducir. <a href="' + esc(url) + '" target="_blank" rel="noopener">Abrir el enlace</a></p>'; st.el = null; });
        v.addEventListener('click', function () { if (v.paused) v.play(); else v.pause(); slides[i].classList.toggle('is-paused', v.paused); });
        v.src = url; box.innerHTML = ''; box.appendChild(v); st.el = v; st.ready = true;
        if (i === current) playCurrent();
      }, function (x) { slides[i].querySelector('.feed-media').innerHTML = '<p class="feed-load">No se pudo cargar el video. ' + esc(x.message) + '</p>'; st.ready = false; });
    }
    function playCurrent() {
      var st = state[current]; if (!st || !st.el) return;
      slides[current].classList.remove('is-paused');
      if (st.el.tagName === 'IFRAME') { if (!st.el.src) st.el.src = st.el.dataset.src; return; }
      var pr = st.el.play(); if (pr && pr.catch) pr.catch(function () { feedMuted = true; syncMute(); st.el.play().catch(function () {}); });
    }
    function activate(i) {
      if (i === current) return; current = i;
      state.forEach(function (st, k) { if (k === i || !st.el) return; if (st.el.tagName === 'VIDEO') { st.el.pause(); } else if (st.el.src) { st.el.removeAttribute('src'); } });
      mount(i, true).then(playCurrent); if (i + 1 < items.length) mount(i + 1, false); if (i > 0) mount(i - 1, false);
      if (st = state[i], st && st.el) playCurrent();
      if (count) count.textContent = (i + 1) + ' / ' + items.length;
      live.textContent = (i + 1) + ' de ' + items.length + ': ' + items[i].title;
      var h = d.querySelector('.feed-hint'); if (h && i !== start) h.classList.add('is-gone');
    }
    var st;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio >= .6) activate(slides.indexOf(e.target)); }); }, { root: sc, threshold: [.6] });
    function go(delta) { var n = Math.max(0, Math.min(items.length - 1, (current < 0 ? start : current) + delta)); sc.scrollTo({ top: n * sc.clientHeight, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    d.onclick = function (e) {
      if (e.target.closest('[data-fclose]')) d.close();
      else if (e.target.closest('[data-fmute]')) { feedMuted = !feedMuted; syncMute(); }
      else { var n = e.target.closest('[data-fnav]'); if (n) go(+n.dataset.fnav); }
    };
    d.onkeydown = function (e) {
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'j') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'k') { e.preventDefault(); go(-1); }
      else if (e.key === 'm') { feedMuted = !feedMuted; syncMute(); }
      else if (e.key === ' ' && e.target === d || e.key === ' ' && e.target === sc) { e.preventDefault(); var v = state[current] && state[current].el; if (v && v.tagName === 'VIDEO') { if (v.paused) v.play(); else v.pause(); slides[current].classList.toggle('is-paused', v.paused); } }
    };
    d.addEventListener('close', function () { io.disconnect(); state.forEach(function (st) { if (st.el && st.el.tagName === 'VIDEO') { st.el.pause(); st.el.removeAttribute('src'); st.el.load(); } }); }, { once: true });
    syncMute(); d.showModal();
    sc.scrollTop = start * sc.clientHeight; slides.forEach(function (sl) { io.observe(sl); });
    sc.focus({ preventScroll: true });
    if (start === 0) activate(0);
  }
  function openItem(id, btn) {
    var it = cache[id]; if (!it) return;
    var w = window.open('', '_blank'); if (w) w.opener = null;
    btn.disabled = true;
    API.openItem(it).then(function (url) {
      btn.disabled = false;
      if (!url) { if (w) w.close(); return; }
      if (w) w.location.href = url; else window.location.href = url;
    }, function (x) { btn.disabled = false; if (w) w.close(); alert('No se pudo abrir el archivo. ' + x.message); });
  }

  var questions = [], pool = [];
  function pick(list, n) { var a = list.slice(), i, j, t; for (i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a.slice(0, n); }
  function quizForm(list) {
    questions = list;
    return '<form id="quiz" novalidate>' + list.map(function (it, i) {
      return '<fieldset class="quiz-q"><legend>' + (i + 1) + '. ' + esc(it.question) + '</legend><div class="opts">' +
        it.options.map(function (o, j) { return '<label class="opt"><input type="radio" name="q' + i + '" value="' + j + '"><span>' + esc(o) + '</span></label>'; }).join('') +
        '</div><div class="explain" id="ex' + i + '" aria-live="polite"></div></fieldset>';
    }).join('') + '<div style="display:flex;gap:var(--space-3);flex-wrap:wrap;align-items:center"><button class="btn btn-primary" type="submit">Corregir</button><button class="btn btn-ghost" type="reset">Reiniciar</button>' + (pool.length > list.length ? '<button class="btn btn-ghost" type="button" id="again">Nuevo intento con otras preguntas</button>' : '') + '<p class="score" id="score" role="status"></p></div></form>';
  }
  function quizView(q) {
    pool = q;
    if (!q.length) return empty('Todavía no hay preguntas cargadas.');
    var n = CFG.quizSize || 20, list = pick(q, n);
    return (q.length > list.length ? '<p class="quiz-note">Cada intento muestra ' + list.length + ' preguntas al azar, de un total de ' + q.length + '.</p>' : '') + '<div id="quiz-box">' + quizForm(list) + '</div>';
  }
  function bankView(q) {
    if (!q.length) return empty('Todavía no hay preguntas cargadas.');
    var isAdmin = session && session.role === 'admin', L = ['A', 'B', 'C', 'D', 'E'];
    return '<div class="bank-tools"><label class="visually-hidden" for="bank-q">Buscar en las preguntas</label><input id="bank-q" type="search" placeholder="Buscar una pregunta o palabra…" autocomplete="off"><p id="bank-n" class="bank-n" aria-live="polite">' + q.length + ' preguntas</p></div>' +
      '<ol class="bank-list" id="bank">' + q.map(function (it, i) {
        return '<li class="bank-q"><p class="bank-t"><span class="bank-num">' + (i + 1) + '</span>' + esc(it.question) + (isAdmin ? ' <span class="badge">' + esc(it.bank === 'campana' ? 'Campana' : it.bank === 'ambos' ? 'Ambos' : 'Zárate') + '</span>' : '') + '</p><ul class="bank-opts">' +
          it.options.map(function (o, j) { return '<li class="' + (j === it.correct ? 'is-right' : '') + '"><span class="bank-l">' + L[j] + '</span><span>' + esc(o) + (j === it.correct ? '<span class="visually-hidden"> (respuesta correcta)</span>' : '') + '</span></li>'; }).join('') + '</ul>' +
          (it.explanation ? '<p class="explain">' + esc(it.explanation) + '</p>' : '') + '</li>';
      }).join('') + '</ol><p id="bank-none" class="empty" hidden>No hay preguntas que coincidan con tu búsqueda.</p>';
  }
  function bindBank() {
    var inp = document.getElementById('bank-q'); if (!inp) return;
    var items = [].slice.call(document.querySelectorAll('#bank > li')), txt = items.map(function (li) { return li.textContent.toLowerCase(); });
    function norm(t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    txt = txt.map(norm);
    inp.addEventListener('input', function () {
      var v = norm(inp.value.trim()), n = 0;
      items.forEach(function (li, i) { var ok = !v || txt[i].indexOf(v) !== -1; li.hidden = !ok; if (ok) n++; });
      document.getElementById('bank-n').textContent = v ? n + ' de ' + items.length + ' preguntas' : items.length + ' preguntas';
      document.getElementById('bank-none').hidden = n > 0;
    });
  }
  function bindQuiz() {
    var f = document.getElementById('quiz'); if (!f) return;
    var again = document.getElementById('again');
    if (again) again.addEventListener('click', function () { document.getElementById('quiz-box').innerHTML = quizForm(pick(pool, CFG.quizSize || 20)); bindQuiz(); window.scrollTo({ top: 0 }); var h = document.getElementById('quiz-box'); h.setAttribute('tabindex', '-1'); h.focus(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var ok = 0, unanswered = 0;
      questions.forEach(function (it, i) {
        var sel = f.querySelector('input[name="q' + i + '"]:checked'), labels = f.querySelectorAll('input[name="q' + i + '"]');
        labels.forEach(function (inp, j) { var l = inp.parentNode; l.classList.remove('is-right', 'is-wrong'); if (j === it.correct) l.classList.add('is-right'); else if (sel && +sel.value === j) l.classList.add('is-wrong'); });
        var ex = document.getElementById('ex' + i), e2 = it.explanation || '';
        if (!sel) { unanswered++; ex.textContent = 'Sin responder. ' + e2; } else { if (+sel.value === it.correct) ok++; ex.textContent = (+sel.value === it.correct ? 'Correcto. ' : 'Incorrecto. ') + e2; }
      });
      document.getElementById('score').textContent = 'Resultado: ' + ok + ' de ' + questions.length + (unanswered ? ' (' + unanswered + ' sin responder)' : '');
      if (!unanswered) API.saveAttempt(ok, questions.length).catch(function () {});
    });
    f.addEventListener('reset', function () {
      setTimeout(function () { f.querySelectorAll('.opt').forEach(function (l) { l.classList.remove('is-right', 'is-wrong'); }); f.querySelectorAll('.explain').forEach(function (x) { x.textContent = ''; }); document.getElementById('score').textContent = ''; }, 0);
    });
  }

  /* ---------- simulacro de examen (condiciones del examen teórico de cada municipio) ---------- */
  var SIM = { zarate: { name: 'Zárate', n: 40, minutes: 120, pass: 75 }, campana: { name: 'Campana', n: 20, minutes: 10, pass: 80 } };
  if (CFG.simulacros) Object.keys(CFG.simulacros).forEach(function (k) { SIM[k] = Object.assign({}, SIM[k] || {}, CFG.simulacros[k]); });
  var simTimer = null, simRunning = false, simAll = [];
  function stopSim() { if (simTimer) { clearInterval(simTimer); simTimer = null; } simRunning = false; window.onbeforeunload = null; }
  function practiceTabs(cur) {
    return '<nav class="sub-tabs" aria-label="Práctica"><a class="chip" href="#cuestionarios"' + (cur === 'cuestionarios' ? ' aria-current="page"' : '') + '>Banco de preguntas</a><a class="chip" href="#simulacro"' + (cur === 'simulacro' ? ' aria-current="page"' : '') + '>Simulacro de examen</a></nav>';
  }
  function simBank(all, key) { return all.filter(function (q) { return !q.bank || q.bank === key || q.bank === 'ambos'; }); }
  function simNeeded(total, cfg) { return Math.ceil(total * cfg.pass / 100 - 1e-9); }
  function fmtTime(sec) { sec = Math.max(0, Math.round(sec)); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), x = sec % 60; return (h ? h + ':' + (m < 10 ? '0' : '') + m : m) + ':' + (x < 10 ? '0' : '') + x; }
  function simView(all) { simAll = all; return '<div id="sim"></div>'; }
  function bindSim() { if (document.getElementById('sim')) simStart(); }
  function simBox() { return document.getElementById('sim'); }
  function simStart() {
    stopSim();
    var box = simBox(); if (!box) return;
    var mine = session && session.role !== 'admin' ? (SIM[session.municipality] ? session.municipality : 'zarate') : null;
    box.innerHTML = (mine ? '<p class="sim-mine">Tu examen es el de <strong>' + esc(SIM[mine].name) + '</strong>.</p>' : '') + '<div class="sim-cards">' + Object.keys(SIM).filter(function (k) { return !mine || k === mine; }).map(function (k) {
      var c = SIM[k], avail = simBank(simAll, k).length, total = Math.min(c.n, avail), need = simNeeded(total, c);
      return '<section class="sim-card" aria-labelledby="sc-' + k + '"><h2 id="sc-' + k + '">Examen de ' + esc(c.name) + '</h2><ul class="sim-facts"><li><strong>' + c.n + '</strong> preguntas</li><li><strong>' + (c.minutes >= 60 && c.minutes % 60 === 0 ? c.minutes / 60 + (c.minutes === 60 ? ' hora' : ' horas') : c.minutes + ' minutos') + '</strong> para responder</li><li>Se aprueba con <strong>' + c.pass + '%</strong>' + (total ? ' (' + need + ' de ' + total + ')' : '') + '</li></ul>' +
        (avail ? (avail < c.n ? '<p class="sim-note">Por ahora hay ' + avail + ' preguntas cargadas para este examen.</p>' : '') + '<button class="btn btn-primary" type="button" data-sim="' + k + '">Empezar simulacro</button>' : '<p class="sim-note">Todavía no hay preguntas cargadas para este examen.</p>') + '</section>';
    }).join('') + '</div><p class="quiz-note">El simulacro se hace de corrido: el reloj no se pausa y no se puede volver a una pregunta anterior. Si salís de esta pantalla, el intento se pierde.</p><div id="sim-hist"></div>';
    box.querySelectorAll('[data-sim]').forEach(function (b) { b.addEventListener('click', function () { simRun(b.dataset.sim); }); });
    API.listSimAttempts().then(function (h) {
      var el = document.getElementById('sim-hist'); if (!el || !h.length) return;
      el.innerHTML = '<h2 class="sim-h">Tus últimos simulacros</h2><ul class="sim-hist">' + h.map(function (a) {
        var d = new Date(a.created_at), c = SIM[a.bank] || { name: a.bank || '' };
        return '<li><span>' + d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) + ' · ' + esc(c.name) + '</span><span>' + a.score + ' de ' + a.total + '</span><span class="badge ' + (a.passed ? 'ok' : 'off') + '">' + (a.passed ? 'Aprobado' : 'Desaprobado') + '</span></li>';
      }).join('') + '</ul>';
    }).catch(function () {});
  }
  function simRun(key) {
    var cfg = SIM[key], list = pick(simBank(simAll, key), cfg.n).map(function (q) {
      return { question: q.question, explanation: q.explanation || '', opts: pick(q.options.map(function (t, j) { return { t: t, ok: j === q.correct }; }), q.options.length) };
    });
    if (!list.length) return;
    var st = { key: key, cfg: cfg, list: list, i: 0, ok: 0, bad: 0, answers: [], start: Date.now(), deadline: Date.now() + cfg.minutes * 60000, alerted: {} };
    simRunning = true; window.onbeforeunload = function (e) { e.preventDefault(); e.returnValue = ''; return ''; };
    function clock() {
      var left = Math.ceil((st.deadline - Date.now()) / 1000), el = document.getElementById('sim-clock');
      if (left <= 0) { simFinish(st, true); return; }
      if (el) { el.textContent = fmtTime(left); el.classList.toggle('is-low', left <= 60); }
      var al = document.getElementById('sim-alert');
      [300, 60].forEach(function (t) { if (cfg.minutes * 60 > t * 2 && left <= t && !st.alerted[t]) { st.alerted[t] = 1; if (al) al.textContent = 'Quedan ' + (t === 300 ? '5 minutos' : '1 minuto') + '.'; } });
    }
    function ask() {
      var box = simBox(); if (!box) return;
      var it = st.list[st.i], n = st.list.length;
      box.innerHTML = '<div class="sim-bar"><span class="sim-pos">Pregunta <b>' + (st.i + 1) + '</b> de ' + n + '</span><span class="sim-score" id="sim-score">Correctas <b>' + st.ok + '</b> · Incorrectas <b>' + st.bad + '</b></span><span class="sim-clock" id="sim-clock" role="timer" aria-live="off">' + fmtTime((st.deadline - Date.now()) / 1000) + '</span></div>' +
        '<div class="sim-progress" role="progressbar" aria-label="Avance" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + st.i + '"><span style="width:' + Math.round(st.i / n * 100) + '%"></span></div>' +
        '<h2 class="sim-q" id="sim-q" tabindex="-1">' + esc(it.question) + '</h2><div class="sim-opts" role="group" aria-labelledby="sim-q">' + it.opts.map(function (o, j) { return '<button type="button" class="sim-opt" data-j="' + j + '">' + esc(o.t) + '</button>'; }).join('') + '</div>' +
        '<div class="sim-fb" id="sim-fb" role="status" aria-live="polite"></div><div class="sim-next"><button class="btn btn-primary" type="button" id="sim-next" hidden>' + (st.i + 1 === n ? 'Ver resultado' : 'Siguiente') + '</button></div><p class="visually-hidden" id="sim-alert" role="status" aria-live="polite"></p>';
      var done = false, btns = box.querySelectorAll('.sim-opt');
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          if (done) return; done = true;
          var j = +b.dataset.j, right = it.opts[j].ok;
          btns.forEach(function (x, k) { x.disabled = true; if (it.opts[k].ok) x.classList.add('is-right'); else if (k === j) x.classList.add('is-wrong'); });
          if (right) st.ok++; else st.bad++;
          st.answers.push({ it: it, chosen: j, ok: right });
          document.getElementById('sim-score').innerHTML = 'Correctas <b>' + st.ok + '</b> · Incorrectas <b>' + st.bad + '</b>';
          var correct = it.opts.filter(function (o) { return o.ok; })[0].t;
          document.getElementById('sim-fb').innerHTML = '<p><strong>' + (right ? 'Correcto.' : 'Incorrecto.') + '</strong>' + (right ? '' : ' La respuesta correcta es: ' + esc(correct)) + '</p>' + (it.explanation ? '<p>' + esc(it.explanation) + '</p>' : '');
          var nx = document.getElementById('sim-next'); nx.hidden = false; nx.focus({ preventScroll: false });
        });
      });
      document.getElementById('sim-next').addEventListener('click', function () { st.i++; if (st.i >= n) simFinish(st, false); else { ask(); var q = document.getElementById('sim-q'); if (q) q.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); } });
    }
    ask(); simTimer = setInterval(clock, 500); clock();
  }
  function simFinish(st, timeUp) {
    stopSim();
    var box = simBox(); if (!box) return;
    var total = st.list.length, need = simNeeded(total, st.cfg), passed = st.ok >= need, secs = Math.min(Math.round((Date.now() - st.start) / 1000), st.cfg.minutes * 60), pct = Math.round(st.ok / total * 100);
    API.saveAttempt(st.ok, total, { mode: 'simulacro', bank: st.key, passed: passed, seconds: secs }).catch(function () {});
    var answeredIds = st.answers.length, pending = st.list.slice(answeredIds);
    var review = st.answers.filter(function (a) { return !a.ok; }).map(function (a) { return { it: a.it, chosen: a.it.opts[a.chosen].t }; }).concat(pending.map(function (it) { return { it: it, chosen: null }; }));
    box.innerHTML = '<div class="sim-result ' + (passed ? 'is-pass' : 'is-fail') + '" role="status"><p class="sim-verdict">' + (passed ? 'Aprobado' : 'Desaprobado') + '</p><p class="sim-big">' + st.ok + ' de ' + total + '</p><p>' + pct + '% · Hacían falta ' + need + ' de ' + total + ' (' + st.cfg.pass + '%) · Tiempo: ' + fmtTime(secs) + (timeUp ? ' · Se terminó el tiempo' : '') + '</p></div>' +
      (review.length ? '<h2 class="sim-h">Repasá lo que fallaste (' + review.length + ')</h2><ol class="sim-review">' + review.map(function (r) {
        var c = r.it.opts.filter(function (o) { return o.ok; })[0].t;
        return '<li><p class="sim-rq">' + esc(r.it.question) + '</p><p class="sim-ra">' + (r.chosen === null ? 'Sin responder.' : 'Tu respuesta: <span class="bad">' + esc(r.chosen) + '</span>') + '</p><p class="sim-ra">Correcta: <span class="good">' + esc(c) + '</span></p>' + (r.it.explanation ? '<p class="sim-ex">' + esc(r.it.explanation) + '</p>' : '') + '</li>';
      }).join('') + '</ol>' : '<p class="quiz-note">¡Sin errores!</p>') +
      '<div class="sim-actions"><button class="btn btn-primary" type="button" id="sim-again">Repetir simulacro de ' + esc(st.cfg.name) + '</button><button class="btn btn-ghost" type="button" id="sim-back">Volver</button></div>';
    window.scrollTo({ top: 0 });
    document.getElementById('sim-again').addEventListener('click', function () { simRun(st.key); });
    document.getElementById('sim-back').addEventListener('click', simStart);
  }

  var checkItems = [];
  function checklistView(items) {
    checkItems = items;
    if (!items.length) return empty('Todavía no hay ítems cargados.');
    var saved = []; try { saved = JSON.parse(get('ecc_check2') || '[]'); } catch (e) {}
    return '<div class="panel"><ul class="todo" id="todo">' +
      items.map(function (t) { return '<li><label class="opt"><input type="checkbox" data-i="' + esc(t.id) + '"' + (saved.indexOf(t.id) > -1 ? ' checked' : '') + '><span>' + esc(t.title) + '</span></label></li>'; }).join('') +
      '</ul><p id="todo-count" role="status" style="color:var(--color-text-muted)"></p></div>';
  }
  function bindChecklist() {
    var ul = document.getElementById('todo'); if (!ul) return;
    function upd() {
      var on = [].map.call(ul.querySelectorAll('input:checked'), function (c) { return c.dataset.i; });
      set('ecc_check2', JSON.stringify(on));
      document.getElementById('todo-count').textContent = on.length + ' de ' + checkItems.length + ' revisados';
    }
    ul.addEventListener('change', upd); upd();
  }

  function proximaView() {
    var url = CFG.neocitaUrl;
    return '<div class="panel"><h2 style="font-size:var(--text-xl)">Reservá tu próxima clase</h2>' +
      '<p>La reserva se hace en Neocita. Elegí día y horario disponible.</p>' +
      (url ? '<a class="btn btn-primary" href="' + esc(url) + '" target="_blank" rel="noopener">Ir a Neocita<span class="visually-hidden"> (se abre en otra pestaña)</span></a>'
           : '<span class="btn btn-primary" role="link" aria-disabled="true">Ir a Neocita</span><p class="badge" style="justify-self:start">Enlace pendiente de configurar</p>') +
      '</div>';
  }

  function inicioView() {
    var tiles = tree.map(function (t) { return ['s-' + t.subs[0].id, t.title, t.subs.slice(0, 3).map(function (s) { return s.title; }).join(', ')]; });
    tiles.push(['novedades', 'Novedades', 'Cambios en las normas de tránsito de la zona.'], ['cuestionarios', 'Banco de preguntas', 'Todas las preguntas del examen con su respuesta.'], ['simulacro', 'Simulacro de examen', 'Rendí con el tiempo y el puntaje reales.'], ['proxima-clase', 'Próxima clase', 'Reservá tu lugar en Neocita.']);
    return '<div class="view-head"><h1 id="view-title" tabindex="-1">Hola, ' + esc((session.full_name || session.username).split(' ')[0]) + '</h1><p>Tu material de estudio, siempre disponible.</p></div>' +
      '<div class="tiles">' + tiles.map(function (t) { return '<a class="tile" href="#' + t[0] + '"><h2>' + esc(t[1]) + '</h2><p>' + esc(t[2]) + '</p></a>'; }).join('') + '</div>';
  }

  /* ---------- novedades ---------- */
  var NEWS_AREAS = { nacional: 'Nacional', provincial: 'Provincia de Buenos Aires', zarate: 'Zárate', campana: 'Campana' };
  function newsDate(d) { try { return new Date(d + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } }
  function newsDateShort(d) { try { return new Date(d + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } }
  var STAR = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  var STAR_OFF = STAR.replace('fill="currentColor"', 'fill="none"');
  function newsRows(l, favs, expanded) {
    if (!l.length) return '<p class="empty">No hay novedades para mostrar.</p>';
    return l.map(function (n) {
      var u = /^https?:\/\//i.test(n.source_url || '') ? n.source_url : '', fav = favs.indexOf(n.id) >= 0, open = expanded.indexOf(n.id) >= 0;
      var thumb = n.image_url ? '<img class="news-thumb" src="' + esc(n.image_url) + '" alt="" loading="lazy">' : '<span class="news-thumb news-ph news-ph-' + esc(n.area) + '" aria-hidden="true">' + esc((n.kind || NEWS_AREAS[n.area] || '').slice(0, 3)) + '</span>';
      return '<article class="news-row' + (open ? ' is-open' : '') + '" data-id="' + esc(n.id) + '">' +
        '<button type="button" class="news-main" data-a="toggle" aria-expanded="' + open + '">' + thumb +
        '<span class="news-text"><span class="news-meta"><span class="news-area">' + esc(({ provincial: 'Provincia' })[n.area] || NEWS_AREAS[n.area] || n.area) + '</span><time datetime="' + esc(n.published_at) + '">' + esc(newsDateShort(n.published_at)) + '</time></span>' +
        '<span class="news-title">' + esc(n.title) + '</span>' +
        '<span class="news-sum">' + esc(n.summary) + '</span></span></button>' +
        '<button type="button" class="news-fav" data-a="fav" aria-pressed="' + fav + '" aria-label="' + (fav ? 'Quitar de favoritas: ' : 'Marcar como favorita: ') + esc(n.title) + '">' + (fav ? STAR : STAR_OFF) + '</button>' +
        (u ? '<a class="news-src" href="' + esc(u) + '" target="_blank" rel="noopener">Ver la norma oficial' + (n.source_name ? ' (' + esc(n.source_name) + ')' : '') + '<span class="visually-hidden"> (se abre en otra pestaña)</span></a>' : '') + '</article>';
    }).join('');
  }
  function newsView(items, favIds) {
    if (!items.length) return '<p class="empty">Todavía no hay novedades. Cuando haya cambios en las normas, los vas a ver acá.</p>';
    var favs = favIds.slice(), expanded = [], area = '', onlyFav = false, shown = 10;
    var html = '<div class="news-filters" role="group" aria-label="Filtrar novedades" id="news-filters"><button type="button" class="chip" data-area="" aria-pressed="true">Todas</button>' +
      '<button type="button" class="chip" data-fav="1" aria-pressed="false">★ Favoritas</button>' +
      Object.keys(NEWS_AREAS).filter(function (k) { return items.some(function (n) { return n.area === k; }); }).map(function (k) { return '<button type="button" class="chip" data-area="' + k + '" aria-pressed="false">' + NEWS_AREAS[k] + '</button>'; }).join('') + '</div>' +
      '<p class="news-msg" id="news-msg" role="status"></p><div class="news-list" id="news-list" aria-live="polite"></div><button type="button" class="btn btn-outline news-more" id="news-more" hidden>Ver más novedades</button>' +
      '<p class="news-disclaimer">Son resúmenes informativos de la escuela. Vale siempre el texto oficial de la norma: usá el enlace a la fuente.</p>';
    (function init(tries) {
      var bar = document.getElementById('news-filters'), box = document.getElementById('news-list'), more = document.getElementById('news-more');
      if (!bar) { if (tries < 40) setTimeout(function () { init(tries + 1); }, 50); return; }   // espera a que la vista esté en pantalla
      function draw() {
        var l = items.filter(function (n) { return (!area || n.area === area) && (!onlyFav || favs.indexOf(n.id) >= 0); });
        box.innerHTML = l.length ? newsRows(l.slice(0, shown), favs, expanded) : '<p class="empty">' + (onlyFav ? 'Todavía no marcaste favoritas. Tocá la estrella de una novedad.' : 'No hay novedades en este ámbito por ahora.') + '</p>';
        more.hidden = l.length <= shown;
      }
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        bar.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true'); onlyFav = !!b.dataset.fav; area = b.dataset.area || ''; shown = 10; draw();
      });
      more.addEventListener('click', function () { shown += 10; draw(); });
      box.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-a]'); if (!b) return;
        var id = b.closest('.news-row').dataset.id;
        if (b.dataset.a === 'toggle') { var i = expanded.indexOf(id); if (i >= 0) expanded.splice(i, 1); else expanded.push(id); draw(); var again = box.querySelector('[data-id="' + id + '"] .news-main'); if (again) again.focus(); }
        else {
          var on = favs.indexOf(id) < 0; if (on) favs.push(id); else favs.splice(favs.indexOf(id), 1); draw();
          var f = box.querySelector('[data-id="' + id + '"] .news-fav'); if (f) f.focus();
          API.setFavorite(id, on).catch(function () { if (on) favs.splice(favs.indexOf(id), 1); else favs.push(id); draw(); document.getElementById('news-msg').textContent = 'No pudimos guardar la favorita. Probá de nuevo.'; });
        }
      });
      draw();
    })(0);
    return html;
  }

  function content(id) {
    if (id === 'inicio') return Promise.resolve(inicioView());
    if (id === 'proxima-clase') return Promise.resolve(head(id) + proximaView());
    if (id === 'novedades') return Promise.all([API.listNews(), API.listFavorites().catch(function () { return []; })]).then(function (r) { return head(id) + newsView(r[0], r[1]); });
    if (id === 'cuestionarios') return API.listQuestions().then(function (q) { return head(id) + practiceTabs(id) + bankView(session && session.role !== 'admin' ? simBank(q, SIM[session.municipality] ? session.municipality : 'zarate') : q); });
    if (id === 'simulacro') return API.listQuestions().then(function (q) { return head(id) + practiceTabs(id) + simView(q); });
    var sub = subById[id];
    if (sub.virtual) return Promise.resolve(head(id) + researchView());
    return API.listContent(sub.id).then(function (items) {
      return head(id) + (sub.layout === 'checklist' ? checklistView(items) : sub.layout === 'videos' ? videoGrid(items) : fileList(items));
    });
  }

  function apaHtml(t) { return esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/(https?:\/\/\S+)/g, '<span class="apa-url">$1</span>'); }
  function researchView() {
    var T = window.INVESTIGACION || [];
    if (!T.length) return '<p class="empty">Todavía no hay estudios cargados.</p>';
    return '<div class="inv-list">' + T.map(function (t) {
      return '<section class="inv-row"><button class="inv-main" type="button" aria-expanded="false" aria-controls="inv-' + esc(t.id) + '"><span class="inv-q" aria-hidden="true">“</span><span class="inv-text"><span class="inv-eyebrow">Se suele decir</span><span class="inv-title">' + esc(t.afirmacion) + '</span></span><span class="inv-chev" aria-hidden="true"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8l5 5 5-5"/></svg></span></button>' +
        '<div class="inv-panel" id="inv-' + esc(t.id) + '"><div class="inv-inner"><div class="inv-body"><span class="inv-chip">Lo que dicen los estudios</span><p>' + esc(t.resumen) + '</p>' +
        '<button class="inv-more" type="button" aria-expanded="false" aria-controls="invref-' + esc(t.id) + '">Ver fuentes (' + t.articulos.length + ')</button>' +
        '<ul class="inv-refs" id="invref-' + esc(t.id) + '" hidden>' + t.articulos.map(function (a) {
          return '<li><span class="inv-apa">' + apaHtml(a.apa) + '</span><a class="inv-open" href="' + esc(a.url) + '" target="_blank" rel="noopener">Abrir artículo<span class="visually-hidden"> (pestaña nueva)</span> ↗</a></li>';
        }).join('') + '</ul></div></div></div></section>';
    }).join('') + '</div><p class="news-disclaimer">Son estudios publicados que respaldan lo que explicamos en las clases. Si te interesa, buscalos con el enlace.</p>';
  }
  function bindResearch() {
    document.querySelectorAll('.inv-main').forEach(function (b) {
      var p = document.getElementById(b.getAttribute('aria-controls'));
      p.inert = true;
      b.addEventListener('click', function () {
        var open = b.getAttribute('aria-expanded') === 'true';
        b.setAttribute('aria-expanded', String(!open)); p.inert = open; b.closest('.inv-row').classList.toggle('is-open', !open);
      });
    });
    document.querySelectorAll('.inv-more').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = document.getElementById(b.getAttribute('aria-controls')), open = b.getAttribute('aria-expanded') === 'true', n = p.children.length;
        b.setAttribute('aria-expanded', String(!open)); p.hidden = open; b.textContent = open ? 'Ver fuentes (' + n + ')' : 'Ocultar fuentes';
      });
    });
  }

  var token = 0;
  function route(first) {
    stopSim();
    var id = routeId(), view = document.getElementById('view'); if (!view) return;
    var info = routeInfo(id);
    document.getElementById('nav').innerHTML = navHtml(id);
    document.querySelectorAll('#tabbar a').forEach(function (a) { if (a.dataset.tab === (id === 'simulacro' ? 'cuestionarios' : id)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = info.t + ' | Campus Claudio';
    var my = ++token;
    view.setAttribute('aria-busy', 'true');
    view.innerHTML = skeleton(info.skel);
    var minWait = new Promise(function (r) { setTimeout(r, 250); });
    Promise.all([content(id), minWait]).then(function (r) {
      if (my !== token) return;
      view.innerHTML = r[0]; view.removeAttribute('aria-busy');
      bindQuiz(); bindBank(); bindSim(); bindResearch(); bindChecklist(); loadThumbs();
      if (first !== true) { var h = document.getElementById('view-title'); if (h) h.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    }).catch(function (x) {
      if (my !== token) return;
      if (/JWT|session|autenticad/i.test(x.message)) { renderLogin('Tu sesión venció. Volvé a ingresar.'); return; }
      view.removeAttribute('aria-busy');
      view.innerHTML = '<div class="view-head"><h1 id="view-title" tabindex="-1">No se pudo cargar</h1><p>' + esc(x.message) + '</p></div><button class="btn btn-primary" type="button" onclick="location.reload()">Reintentar</button>';
    });
  }

  /* ---------- arranque ---------- */
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-open]'); if (b) { openItem(b.dataset.open, b); return; } var c = e.target.closest('[data-play]'); if (c) openFeed(c.dataset.play); });
  API.getSession().then(function (p) { if (p) { API.touch(); startApp(p); } else renderLogin(); }, function () { renderLogin(); });
})();
