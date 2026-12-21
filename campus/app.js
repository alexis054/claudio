(function () {
  'use strict';
  var CFG = window.CAMPUS_CONFIG, DATA = window.CAMPUS_DATA;
  var root = document.getElementById('root');
  var SESSION_KEY = 'ecc_session';

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(kind) { try { return window[kind]; } catch (e) { return null; } }
  function get(kind, k) { try { var s = store(kind); return s ? s.getItem(k) : null; } catch (e) { return null; } }
  function set(kind, k, v) { try { var s = store(kind); if (s) s.setItem(k, v); } catch (e) {} }
  function del(kind, k) { try { var s = store(kind); if (s) s.removeItem(k); } catch (e) {} }

  /* ---------- autenticación ---------- */
  // DEMO: validación en el navegador. En producción debe reemplazarse por un servidor (ver LEEME.md).
  function sha256(text) {
    if (!window.crypto || !crypto.subtle) return Promise.reject(new Error('nocrypto'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }
  function currentSession() {
    var raw = get('sessionStorage', SESSION_KEY); if (!raw) return null;
    try { var s = JSON.parse(raw); if (s.exp > Date.now()) return s; } catch (e) {}
    del('sessionStorage', SESSION_KEY); return null;
  }
  var attempts = 0, lockedUntil = 0;
  function login(user, pass) {
    if (Date.now() < lockedUntil) return Promise.resolve({ ok: false, msg: 'Demasiados intentos. Esperá unos segundos y volvé a probar.' });
    return sha256(pass).then(function (h) {
      var u = CFG.users.filter(function (x) { return x.user === user.trim().toLowerCase() && x.hash === h; })[0];
      if (!u) {
        attempts++; if (attempts >= 5) { lockedUntil = Date.now() + 30000; attempts = 0; }
        return { ok: false, msg: 'Usuario o contraseña incorrectos. Revisá los datos que te dio la escuela.' };
      }
      attempts = 0;
      var s = { user: u.user, name: u.name, exp: Date.now() + CFG.sessionHours * 3600000 };
      set('sessionStorage', SESSION_KEY, JSON.stringify(s));
      return { ok: true, session: s };
    }, function () { return { ok: false, msg: 'Tu navegador no permite iniciar sesión de forma segura en esta página.' }; });
  }
  function logout() { del('sessionStorage', SESSION_KEY); location.hash = ''; renderLogin(); }

  /* ---------- vista de login ---------- */
  function renderLogin() {
    document.title = 'Ingresar | Campus virtual Claudio';
    root.innerHTML =
      '<main class="login" id="main"><form class="login-card" id="login-form" novalidate>' +
      '<img src="../assets/logo-320.png" alt="Escuela de Conductores Claudio" width="112" height="112">' +
      '<h1>Campus virtual</h1>' +
      '<div id="login-error" role="alert"></div>' +
      '<div class="field"><label for="u">Usuario</label><input id="u" name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>' +
      '<div class="field"><label for="p">Contraseña</label><div class="pw-wrap"><input id="p" name="clave" type="password" autocomplete="current-password" required>' +
      '<button class="pw-toggle" type="button" aria-controls="p" aria-pressed="false">Mostrar</button></div></div>' +
      '<button class="btn btn-primary" type="submit">Ingresar</button>' +
      (CFG.demo ? '<p class="demo-hint"><strong>Cuenta de prueba:</strong> usuario <code>alumno</code>, contraseña <code>claudio2026</code>.</p>' : '') +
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
      login(u, p).then(function (r) {
        btn.disabled = false; btn.textContent = 'Ingresar';
        if (r.ok) { startApp(r.session); }
        else { err.innerHTML = '<p class="error">' + esc(r.msg) + '</p>'; pw.value = ''; pw.focus(); }
      });
    });
    form.usuario.focus();
  }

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
  var session;
  function startApp(s) {
    session = s;
    root.innerHTML =
      '<div class="shell">' +
      '<aside class="sidebar" id="sidebar" aria-label="Menú del campus">' +
      '<a class="sidebar-brand" href="#inicio"><img src="../assets/logo-320.png" alt="" width="44" height="44">Campus Claudio</a>' +
      '<nav aria-label="Campus"><ul id="nav"></ul></nav></aside>' +
      '<div class="scrim" id="scrim" hidden></div>' +
      '<div class="shell-body"><header class="topbar">' +
      '<button class="btn btn-outline btn-sm menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="sidebar">Menú</button>' +
      '<div class="topbar-actions" style="margin-left:auto"><span class="who">' + esc(s.name) + '</span>' +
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
    window.removeEventListener('hashchange', route); window.addEventListener('hashchange', route);
    route(true);
  }

  /* ---------- skeletons ---------- */
  function skeleton(kind) {
    var head = '<div class="view-head"><div class="sk sk-title"></div><div class="sk sk-line" style="width:45%"></div></div>';
    if (kind === 'video') return head + '<ul class="video-grid">' + [1, 2, 3].map(function () { return '<li class="video"><div class="sk sk-thumb"></div><div class="body"><div class="sk sk-line" style="width:70%"></div><div class="sk sk-line"></div></div></li>'; }).join('') + '</ul>';
    if (kind === 'tiles') return head + '<div class="tiles">' + [1, 2, 3, 4].map(function () { return '<div class="sk sk-block"></div>'; }).join('') + '</div>';
    return head + '<ul class="res-list">' + [1, 2, 3].map(function () { return '<li class="sk-row"><div class="sk sk-ico"></div><div class="sk-stack"><div class="sk sk-line" style="width:55%"></div><div class="sk sk-line" style="width:85%"></div></div></li>'; }).join('') + '</ul>';
  }

  /* ---------- vistas ---------- */
  function head(id) { return '<div class="view-head"><h1 id="view-title" tabindex="-1">' + esc(ROUTES[id].t) + '</h1>' + (ROUTES[id].d ? '<p>' + esc(ROUTES[id].d) + '</p>' : '') + '</div>'; }

  function fileList(items, label) {
    return '<ul class="res-list">' + items.map(function (it) {
      var act = it.file ? '<a class="btn btn-primary btn-sm" href="' + esc(it.file) + '" target="_blank" rel="noopener">Abrir PDF<span class="visually-hidden"> ' + esc(it.title) + '</span></a>' : '<span class="badge">A cargar</span>';
      return '<li class="res"><span class="ico" aria-hidden="true">' + label + '</span><div><h2>' + esc(it.title) + '</h2><p>' + esc(it.desc) + '</p></div><div class="act">' + act + '</div></li>';
    }).join('') + '</ul>';
  }
  var PLAY = '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="21" stroke="currentColor" stroke-width="3"/><path d="m20 16 13 8-13 8V16Z" fill="currentColor"/></svg>';
  function videoGrid(items) {
    return '<ul class="video-grid">' + items.map(function (it) {
      var act = it.url ? '<a class="btn btn-primary btn-sm" href="' + esc(it.url) + '" target="_blank" rel="noopener">Ver video<span class="visually-hidden">: ' + esc(it.title) + '</span></a>' : '<span class="badge">A cargar</span>';
      return '<li class="video"><div class="thumb" aria-hidden="true">' + PLAY + '</div><div class="body"><h2>' + esc(it.title) + '</h2><p>' + esc(it.desc) + '</p><div>' + act + '</div></div></li>';
    }).join('') + '</ul>';
  }

  function quizView() {
    var q = DATA.cuestionario;
    return '<form id="quiz" novalidate>' + q.map(function (it, i) {
      return '<fieldset class="quiz-q"><legend>' + (i + 1) + '. ' + esc(it.q) + '</legend><div class="opts">' +
        it.o.map(function (o, j) { return '<label class="opt"><input type="radio" name="q' + i + '" value="' + j + '"><span>' + esc(o) + '</span></label>'; }).join('') +
        '</div><div class="explain" id="ex' + i + '" aria-live="polite"></div></fieldset>';
    }).join('') + '<div style="display:flex;gap:var(--space-3);flex-wrap:wrap;align-items:center"><button class="btn btn-primary" type="submit">Corregir</button><button class="btn btn-ghost" type="reset" id="quiz-reset">Reiniciar</button><p class="score" id="score" role="status"></p></div>' +
      '<p style="margin-top:var(--space-4);color:var(--color-text-muted);font-size:var(--text-sm)">Preguntas de ejemplo. La escuela puede reemplazarlas en <code>data.js</code>.</p></form>';
  }
  function bindQuiz() {
    var f = document.getElementById('quiz'); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var ok = 0, unanswered = 0;
      DATA.cuestionario.forEach(function (it, i) {
        var sel = f.querySelector('input[name=q' + i + ']:checked'), labels = f.querySelectorAll('input[name=q' + i + ']');
        labels.forEach(function (inp, j) { var l = inp.parentNode; l.classList.remove('is-right', 'is-wrong'); if (j === it.a) l.classList.add('is-right'); else if (sel && +sel.value === j) l.classList.add('is-wrong'); });
        var ex = document.getElementById('ex' + i);
        if (!sel) { unanswered++; ex.textContent = 'Sin responder. ' + it.e; } else { if (+sel.value === it.a) ok++; ex.textContent = (+sel.value === it.a ? 'Correcto. ' : 'Incorrecto. ') + it.e; }
      });
      document.getElementById('score').textContent = 'Resultado: ' + ok + ' de ' + DATA.cuestionario.length + (unanswered ? ' (' + unanswered + ' sin responder)' : '');
    });
    f.addEventListener('reset', function () {
      setTimeout(function () { f.querySelectorAll('.opt').forEach(function (l) { l.classList.remove('is-right', 'is-wrong'); }); f.querySelectorAll('.explain').forEach(function (x) { x.textContent = ''; }); document.getElementById('score').textContent = ''; }, 0);
    });
  }

  function checklistView() {
    var saved = []; try { saved = JSON.parse(get('localStorage', 'ecc_check') || '[]'); } catch (e) {}
    return '<div class="panel"><h2 style="font-size:var(--text-xl)">Antes de un viaje largo</h2><ul class="todo" id="todo">' +
      DATA.checklistViaje.map(function (t, i) { return '<li><label class="opt"><input type="checkbox" data-i="' + i + '"' + (saved.indexOf(i) > -1 ? ' checked' : '') + '><span>' + esc(t) + '</span></label></li>'; }).join('') +
      '</ul><p id="todo-count" role="status" style="color:var(--color-text-muted)"></p></div>';
  }
  function bindChecklist() {
    var ul = document.getElementById('todo'); if (!ul) return;
    function upd() {
      var on = [].map.call(ul.querySelectorAll('input:checked'), function (c) { return +c.dataset.i; });
      set('localStorage', 'ecc_check', JSON.stringify(on));
      document.getElementById('todo-count').textContent = on.length + ' de ' + DATA.checklistViaje.length + ' revisados';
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
    return '<div class="view-head"><h1 id="view-title" tabindex="-1">Hola, ' + esc(session.name.split(' ')[0]) + '</h1><p>Tu material de estudio, siempre disponible.</p></div>' +
      '<div class="tiles">' + tiles.map(function (t) { return '<a class="tile" href="#' + t[0] + '"><h2>' + esc(t[1]) + '</h2><p>' + esc(t[2]) + '</p></a>'; }).join('') + '</div>';
  }

  function content(id) {
    switch (id) {
      case 'inicio': return inicioView();
      case 'manual': return head(id) + fileList(DATA.manual, 'PDF');
      case 'leyes': return head(id) + fileList(DATA.leyes, 'PDF');
      case 'cuestionarios': return head(id) + quizView();
      case 'videos-maniobras': return head(id) + videoGrid(DATA.videosManiobras);
      case 'videos-transito': return head(id) + videoGrid(DATA.videosTransito);
      case 'videos-mecanica': return head(id) + videoGrid(DATA.videosMecanica);
      case 'investigacion': return head(id) + fileList(DATA.investigacion, 'PDF');
      case 'recomendaciones': return head(id) + checklistView();
      case 'proxima-clase': return head(id) + proximaView();
    }
  }

  var timer;
  function route(first) {
    if (!currentSession()) { renderLogin(); return; }
    var id = routeId(), view = document.getElementById('view'), main = document.getElementById('main');
    document.getElementById('nav').innerHTML = navHtml(id);
    document.title = ROUTES[id].t + ' | Campus Claudio';
    clearTimeout(timer);
    view.setAttribute('aria-busy', 'true');
    view.innerHTML = skeleton(ROUTES[id].skel);
    // En producción acá va el fetch del contenido; el retardo simula la carga para mostrar el skeleton.
    timer = setTimeout(function () {
      view.innerHTML = content(id); view.removeAttribute('aria-busy');
      bindQuiz(); bindChecklist();
      if (first !== true) { var h = document.getElementById('view-title'); if (h) h.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    }, 450);
  }

  /* ---------- arranque ---------- */
  var s = currentSession();
  if (s) startApp(s); else renderLogin();
})();
