(function () {
  'use strict';
  var CFG = window.CAMPUS_CONFIG, API = window.API;
  var root = document.getElementById('root');

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------- vista de login ---------- */
  var session;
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
  function logout() { API.signOut().then(function () { location.hash = ''; renderLogin(); }); }

  /* ---------- navegación (máx. 6 entradas de primer nivel: ley de Hick) ---------- */
  var ROUTES = {
    inicio: { t: 'Inicio', skel: 'tiles' },
    manual: { t: 'Manual del conductor', skel: 'list', d: 'Lectura básica para el examen teórico.' },
    leyes: { t: 'Leyes de tránsito', skel: 'list', d: 'Las normas que rigen la conducción.' },
    cuestionarios: { t: 'Autocuestionarios', skel: 'list', d: 'Practicá preguntas del tipo del examen teórico.' },
    'videos-maniobras': { t: 'Maniobras', skel: 'video', d: 'Videos que complementan las clases prácticas.' },
    'videos-transito': { t: 'Manejo en tránsito', skel: 'video', d: 'Conceptos fundamentales para circular.' },
    'videos-mecanica': { t: 'Mecánica básica', skel: 'video', d: 'Principios para entender el auto y mantenerlo bien.' },
    investigacion: { t: 'Investigación', skel: 'list', d: 'Los artículos que resumimos en las clases teóricas.' },
    recomendaciones: { t: 'Recomendaciones', skel: 'list', d: 'Qué revisar antes de salir de viaje.' },
    'proxima-clase': { t: 'Próxima clase', skel: 'list', d: 'Reservá tu lugar en la siguiente clase.' }
  };
  var NAV = [
    { id: 'inicio' },
    { g: 'Material de estudio', ids: ['manual', 'leyes', 'cuestionarios'] },
    { g: 'Videos', ids: ['videos-maniobras', 'videos-transito', 'videos-mecanica'] },
    { id: 'investigacion' }, { id: 'recomendaciones' }, { id: 'proxima-clase' }
  ];
  var CHEV = '<svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>';
  var openGroups = {};

  function routeId() { var h = location.hash.replace('#', ''); return ROUTES[h] ? h : 'inicio'; }

  function navHtml(cur) {
    return NAV.map(function (n, i) {
      if (n.id) return '<li><a class="nav-link" href="#' + n.id + '"' + (cur === n.id ? ' aria-current="page"' : '') + '>' + esc(ROUTES[n.id].t) + '</a></li>';
      var has = n.ids.indexOf(cur) > -1, open = has || openGroups[i];
      return '<li><button class="nav-group-btn" type="button" aria-expanded="' + open + '" aria-controls="grp' + i + '" data-grp="' + i + '">' + esc(n.g) + CHEV + '</button>' +
        '<ul class="nav-sub" id="grp' + i + '"' + (open ? '' : ' hidden') + '>' +
        n.ids.map(function (id) { return '<li><a class="nav-link" href="#' + id + '"' + (cur === id ? ' aria-current="page"' : '') + '>' + esc(ROUTES[id].t) + '</a></li>'; }).join('') + '</ul></li>';
    }).join('');
  }

  /* ---------- shell ---------- */
  function startApp(s) {
    session = s; if (!window._ecc) window._ecc = 1;
    root.innerHTML =
      '<div class="shell">' +
      '<aside class="sidebar" id="sidebar" aria-label="Menú del campus">' +
      '<a class="sidebar-brand" href="#inicio"><img src="../assets/logo-320.png" alt="" width="44" height="44">Campus Claudio</a>' +
      '<nav aria-label="Campus"><ul id="nav"></ul></nav></aside>' +
      '<div class="scrim" id="scrim" hidden></div>' +
      '<div class="shell-body"><header class="topbar">' +
      '<button class="btn btn-outline btn-sm menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="sidebar">Menú</button>' +
      '<div class="topbar-actions" style="margin-left:auto"><span class="who">' + esc(s.full_name || s.username) + '</span>' +
      '<button class="btn btn-ghost btn-sm" id="logout" type="button">Salir</button></div></header>' +
      '<main class="campus-main" id="main" tabindex="-1"><div id="view"></div></main></div></div>';
    document.getElementById('logout').addEventListener('click', logout);
    var sb = document.getElementById('sidebar'), scrim = document.getElementById('scrim'), mb = document.getElementById('menu-btn');
    function drawer(open) { sb.classList.toggle('is-open', open); scrim.hidden = !open; mb.setAttribute('aria-expanded', String(open)); if (open) sb.querySelector('a,button').focus(); }
    mb.addEventListener('click', function () { drawer(mb.getAttribute('aria-expanded') !== 'true'); });
    scrim.addEventListener('click', function () { drawer(false); mb.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sb.classList.contains('is-open')) { drawer(false); mb.focus(); } });
    document.getElementById('nav').addEventListener('click', function (e) {
      var b = e.target.closest('.nav-group-btn');
      if (b) { var i = b.dataset.grp, open = b.getAttribute('aria-expanded') !== 'true'; openGroups[i] = open; b.setAttribute('aria-expanded', String(open)); document.getElementById('grp' + i).hidden = !open; return; }
      if (e.target.closest('a')) drawer(false);
    });
    window.drawerClose = function () { drawer(false); };
    window.removeEventListener('hashchange', hashRoute); window.addEventListener('hashchange', hashRoute);
    route(true);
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
  var cache = {}; // id -> ítem de contenido, para los botones "Abrir"
  var CAT = { manual: 'manual', leyes: 'leyes', investigacion: 'investigacion', 'videos-maniobras': 'videos-maniobras', 'videos-transito': 'videos-transito', 'videos-mecanica': 'videos-mecanica', recomendaciones: 'recomendaciones' };
  function head(id) { return '<div class="view-head"><h1 id="view-title" tabindex="-1">' + esc(ROUTES[id].t) + '</h1>' + (ROUTES[id].d ? '<p>' + esc(ROUTES[id].d) + '</p>' : '') + '</div>'; }
  function empty(t) { return '<p class="badge" style="font-size:var(--text-sm)">' + esc(t) + '</p>'; }
  function hasSrc(it) { return !!(it.url || it.file_path); }
  function openBtn(it, label) {
    return hasSrc(it) ? '<button class="btn btn-primary btn-sm" type="button" data-open="' + esc(it.id) + '">' + label + '<span class="visually-hidden">: ' + esc(it.title) + '</span></button>' : '<span class="badge">A cargar</span>';
  }

  function fileList(items) {
    items.forEach(function (i) { cache[i.id] = i; });
    if (!items.length) return empty('Todavía no hay material en esta sección.');
    return '<ul class="res-list">' + items.map(function (it) {
      return '<li class="res"><span class="ico" aria-hidden="true">PDF</span><div><h2>' + esc(it.title) + '</h2><p>' + esc(it.description) + '</p></div><div class="act">' + openBtn(it, 'Abrir PDF') + '</div></li>';
    }).join('') + '</ul>';
  }
  var PLAY = '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="21" stroke="currentColor" stroke-width="3"/><path d="m20 16 13 8-13 8V16Z" fill="currentColor"/></svg>';
  function videoGrid(items) {
    items.forEach(function (i) { cache[i.id] = i; });
    if (!items.length) return empty('Todavía no hay videos en esta sección.');
    return '<ul class="video-grid">' + items.map(function (it) {
      return '<li class="video"><div class="thumb" aria-hidden="true">' + PLAY + '</div><div class="body"><h2>' + esc(it.title) + '</h2><p>' + esc(it.description) + '</p><div>' + openBtn(it, 'Ver video') + '</div></div></li>';
    }).join('') + '</ul>';
  }
  // Abre el recurso en otra pestaña. La pestaña se abre en el clic para que el navegador no la bloquee.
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

  var questions = [];
  function quizView(q) {
    questions = q;
    if (!q.length) return empty('Todavía no hay preguntas cargadas.');
    return '<form id="quiz" novalidate>' + q.map(function (it, i) {
      return '<fieldset class="quiz-q"><legend>' + (i + 1) + '. ' + esc(it.question) + '</legend><div class="opts">' +
        it.options.map(function (o, j) { return '<label class="opt"><input type="radio" name="q' + i + '" value="' + j + '"><span>' + esc(o) + '</span></label>'; }).join('') +
        '</div><div class="explain" id="ex' + i + '" aria-live="polite"></div></fieldset>';
    }).join('') + '<div style="display:flex;gap:var(--space-3);flex-wrap:wrap;align-items:center"><button class="btn btn-primary" type="submit">Corregir</button><button class="btn btn-ghost" type="reset">Reiniciar</button><p class="score" id="score" role="status"></p></div></form>';
  }
  function bindQuiz() {
    var f = document.getElementById('quiz'); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var ok = 0, unanswered = 0;
      questions.forEach(function (it, i) {
        var sel = f.querySelector('input[name=q' + i + ']:checked'), labels = f.querySelectorAll('input[name=q' + i + ']');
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

  var checkItems = [];
  function checklistView(items) {
    checkItems = items;
    if (!items.length) return empty('Todavía no hay recomendaciones cargadas.');
    var saved = []; try { saved = JSON.parse(get('ecc_check2') || '[]'); } catch (e) {}
    return '<div class="panel"><h2 style="font-size:var(--text-xl)">Antes de un viaje largo</h2><ul class="todo" id="todo">' +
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
    var tiles = [['cuestionarios', 'Autocuestionarios', 'Practicá para el examen teórico.'], ['videos-maniobras', 'Videos', 'Maniobras, tránsito y mecánica.'], ['recomendaciones', 'Recomendaciones', 'Qué revisar antes de un viaje largo.'], ['proxima-clase', 'Próxima clase', 'Reservá tu lugar en Neocita.']];
    return '<div class="view-head"><h1 id="view-title" tabindex="-1">Hola, ' + esc((session.full_name || session.username).split(' ')[0]) + '</h1><p>Tu material de estudio, siempre disponible.</p></div>' +
      '<div class="tiles">' + tiles.map(function (t) { return '<a class="tile" href="#' + t[0] + '"><h2>' + esc(t[1]) + '</h2><p>' + esc(t[2]) + '</p></a>'; }).join('') + '</div>';
  }

  function content(id) {
    if (id === 'inicio') return Promise.resolve(inicioView());
    if (id === 'proxima-clase') return Promise.resolve(head(id) + proximaView());
    if (id === 'cuestionarios') return API.listQuestions().then(function (q) { return head(id) + quizView(q); });
    return API.listContent(CAT[id]).then(function (items) {
      if (id === 'recomendaciones') return head(id) + checklistView(items);
      return head(id) + (ROUTES[id].skel === 'video' ? videoGrid(items) : fileList(items));
    });
  }

  var token = 0;
  function route(first) {
    var id = routeId(), view = document.getElementById('view'); if (!view) return;
    document.getElementById('nav').innerHTML = navHtml(id);
    document.title = ROUTES[id].t + ' | Campus Claudio';
    var my = ++token;
    view.setAttribute('aria-busy', 'true');
    view.innerHTML = skeleton(ROUTES[id].skel);
    var minWait = new Promise(function (r) { setTimeout(r, 250); });
    Promise.all([content(id), minWait]).then(function (r) {
      if (my !== token) return;
      view.innerHTML = r[0]; view.removeAttribute('aria-busy');
      bindQuiz(); bindChecklist();
      if (first !== true) { var h = document.getElementById('view-title'); if (h) h.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    }).catch(function (x) {
      if (my !== token) return;
      if (/JWT|session|autenticad/i.test(x.message)) { renderLogin('Tu sesión venció. Volvé a ingresar.'); return; }
      view.removeAttribute('aria-busy');
      view.innerHTML = '<div class="view-head"><h1 id="view-title" tabindex="-1">No se pudo cargar</h1><p>' + esc(x.message) + '</p></div><button class="btn btn-primary" type="button" onclick="location.reload()">Reintentar</button>';
    });
  }

  /* ---------- arranque ---------- */
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-open]'); if (b) openItem(b.dataset.open, b); });
  API.getSession().then(function (p) { if (p) { API.touch(); startApp(p); } else renderLogin(); }, function () { renderLogin(); });
})();
