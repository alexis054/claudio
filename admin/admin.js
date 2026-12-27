(function () {
  'use strict';
  var API = window.API, CFG = window.CAMPUS_CONFIG, root = document.getElementById('root');
  var me = null;

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var DAY = 864e5;
  function daysAgo(iso) { return iso ? Math.floor((Date.now() - new Date(iso).getTime()) / DAY) : null; }
  function rel(iso) { var d = daysAgo(iso); if (d === null) return 'Nunca'; if (d <= 0) return 'Hoy'; if (d === 1) return 'Ayer'; return 'Hace ' + d + ' días'; }
  function fdate(iso) { return new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' }); }
  var toastT;
  function toast(msg, err) { var t = document.getElementById('toast'); t.textContent = msg; t.className = 'toast is-on' + (err ? ' is-err' : ''); clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'toast'; }, 3800); }
  function genPass() { var set = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', a = new Uint32Array(10); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (n) { return set[n % set.length]; }).join(''); }
  function slug(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, ''); }
  function copy(text) { return (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { toast('Copiado'); }, function () { toast('No se pudo copiar. Seleccioná el texto y copialo.', true); }); }

  var LAYOUTS = { archivos: ['Archivos (PDF)', 'pdf'], videos: ['Videos', 'video'], checklist: ['Checklist (lista de tildes)', 'text'] };

  /* ---------- diálogos ---------- */
  function dialog(html, onOpen) {
    var d = document.createElement('dialog'); d.innerHTML = '<div class="dlg">' + html + '</div>';
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.showModal(); if (onOpen) onOpen(d); return d;
  }
  function confirmDlg(title, text, label, danger) {
    return new Promise(function (res) {
      var d = dialog('<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p><div class="dlg-actions"><button class="btn btn-ghost" value="no">Cancelar</button><button class="btn btn-primary" value="yes">' + esc(label) + '</button></div>', function (d) {
        d.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { d._r = b.value === 'yes'; d.close(); }); });
      });
      d.addEventListener('close', function () { res(!!d._r); });
    });
  }
  function formDlg(title, body, submitLabel, onSubmit, onOpen) {
    return dialog('<h2>' + esc(title) + '</h2><form id="dlg-form" novalidate>' + body + '<div id="dlg-err" role="alert"></div><div class="dlg-actions" style="margin-top:var(--space-4)"><button class="btn btn-ghost" type="button" data-cancel>Cancelar</button><button class="btn btn-primary" type="submit">' + esc(submitLabel) + '</button></div></form>', function (d) {
      var f = d.querySelector('form'), err = d.querySelector('#dlg-err');
      d.querySelector('[data-cancel]').addEventListener('click', function () { d.close(); });
      f.addEventListener('submit', function (e) {
        e.preventDefault(); err.innerHTML = ''; var b = f.querySelector('[type=submit]'); b.disabled = true;
        Promise.resolve().then(function () { return onSubmit(f, d); }).then(function (r) { if (r !== false) d.close(); b.disabled = false; }, function (x) { err.innerHTML = '<p class="error">' + esc(x.message) + '</p>'; b.disabled = false; });
      });
      if (onOpen) onOpen(f, d);
      var first = f.querySelector('input:not([type=hidden]),select,textarea'); if (first) first.focus();
    });
  }
  function field(id, label, extra, hint) { return '<div class="field"><label for="' + id + '">' + esc(label) + '</label>' + extra + (hint ? '<span class="hint">' + esc(hint) + '</span>' : '') + '</div>'; }

  /* ---------- login ---------- */
  function renderLogin(msg) {
    document.title = 'Ingresar | Administración';
    root.innerHTML = '<main class="login" id="main"><form class="login-card" id="lf" novalidate><img src="../assets/logo-320.png" alt="Escuela de Conductores Claudio" width="112" height="112"><h1>Administración</h1>' +
      '<div role="alert">' + (msg ? '<p class="error">' + esc(msg) + '</p>' : '') + '<div id="le"></div></div>' +
      '<div class="field"><label for="u">Email</label><input id="u" name="u" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>' +
      '<div class="field"><label for="p">Contraseña</label><div class="pw-wrap"><input id="p" name="p" type="password" autocomplete="current-password" required><button class="pw-toggle" type="button" aria-controls="p" aria-pressed="false">Mostrar</button></div></div>' +
      '<button class="btn btn-primary" type="submit">Ingresar</button>' +
      (API.mode === 'demo' && CFG.demoHints ? '<p class="demo-hint"><strong>Modo demo.</strong> ' + API.hints[1] + '</p>' : '') +
      '<p class="back-link"><a href="../index.html">Volver al sitio</a></p></form></main>';
    var f = document.getElementById('lf'), tg = f.querySelector('.pw-toggle'), pw = f.p;
    tg.addEventListener('click', function () { var s = pw.type === 'password'; pw.type = s ? 'text' : 'password'; tg.textContent = s ? 'Ocultar' : 'Mostrar'; tg.setAttribute('aria-pressed', String(s)); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var le = document.getElementById('le'); le.innerHTML = '';
      if (!f.u.value.trim() || !pw.value) { le.innerHTML = '<p class="error">Completá email y contraseña.</p>'; return; }
      var b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Verificando…';
      API.signIn(f.u.value, pw.value).then(function (p) {
        if (p.role !== 'admin') return API.signOut().then(function () { throw new Error('Esta cuenta no tiene acceso de administrador.'); });
        start(p);
      }).catch(function (x) { b.disabled = false; b.textContent = 'Ingresar'; le.innerHTML = '<p class="error">' + esc(x.message) + '</p>'; pw.value = ''; pw.focus(); });
    });
    f.u.focus();
  }

  /* ---------- shell ---------- */
  var ROUTES = { panel: 'Panel', alumnos: 'Alumnos', contenido: 'Contenido', preguntas: 'Preguntas', noticias: 'Novedades' };
  function routeId() { var h = location.hash.slice(1); return ROUTES[h] || h.indexOf('contenido-') === 0 ? h : 'panel'; }
  function start(p) {
    me = p;
    root.innerHTML = '<div class="shell"><aside class="sidebar" id="sidebar" aria-label="Menú de administración"><a class="sidebar-brand" href="#panel"><img src="../assets/logo-320.png" alt="" width="44" height="44">Administración</a><nav aria-label="Administración"><ul id="nav"></ul></nav></aside>' +
      '<div class="scrim" id="scrim" hidden></div><div class="shell-body"><header class="topbar"><button class="btn btn-outline btn-sm menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="sidebar">Menú</button>' +
      '<div class="topbar-actions" style="margin-left:auto"><a class="btn btn-ghost btn-sm" href="../campus/index.html">Ver campus</a><button class="btn btn-ghost btn-sm" id="out" type="button">Salir</button></div></header>' +
      '<main class="campus-main" id="main" tabindex="-1"><div id="view"></div></main></div></div>';
    var sb = document.getElementById('sidebar'), sc = document.getElementById('scrim'), mb = document.getElementById('menu-btn');
    function drawer(o) { sb.classList.toggle('is-open', o); sc.hidden = !o; mb.setAttribute('aria-expanded', String(o)); if (o) sb.querySelector('a').focus(); }
    mb.addEventListener('click', function () { drawer(mb.getAttribute('aria-expanded') !== 'true'); });
    sc.addEventListener('click', function () { drawer(false); mb.focus(); });
    document.getElementById('nav').addEventListener('click', function (e) { if (e.target.closest('a')) drawer(false); });
    document.getElementById('out').addEventListener('click', function () { API.signOut().then(function () { location.hash = ''; renderLogin(); }); });
    window.addEventListener('hashchange', route); route(true);
  }
  function skeleton() { return '<div class="view-head"><div class="sk sk-title"></div></div><div class="kpis">' + [1, 2, 3, 4].map(function () { return '<div class="sk sk-block" style="height:5rem"></div>'; }).join('') + '</div><div class="sk sk-block" style="height:12rem"></div>'; }
  var token = 0;
  function route(first) {
    var id = routeId(), view = document.getElementById('view'); if (!view) return;
    var base = id.indexOf('contenido-') === 0 ? 'contenido' : id;
    document.getElementById('nav').innerHTML = Object.keys(ROUTES).map(function (k) { return '<li><a class="nav-link" href="#' + k + '"' + (k === base ? ' aria-current="page"' : '') + '>' + ROUTES[k] + '</a></li>'; }).join('');
    document.title = ROUTES[base] + ' | Administración';
    var my = ++token; view.setAttribute('aria-busy', 'true'); if (keepY === null) view.innerHTML = skeleton();
    (base === 'contenido' && id !== 'contenido' ? VIEWS.subseccion(id.slice(10)) : VIEWS[id]()).then(function (html) {
      if (my !== token) return; view.removeAttribute('aria-busy'); view.innerHTML = '<div>' + html.html + '</div>'; if (html.bind) html.bind(view.firstChild);
      if (keepY !== null) { window.scrollTo(0, keepY); keepY = null; }
      if (first !== true) { var h = document.getElementById('view-title'); if (h) h.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    }).catch(function (x) { if (my !== token) return; keepY = null; view.removeAttribute('aria-busy'); view.innerHTML = '<div class="view-head"><h1 id="view-title" tabindex="-1">No se pudo cargar</h1><p>' + esc(x.message) + '</p></div><button class="btn btn-primary" onclick="location.reload()">Reintentar</button>'; });
  }
  var keepY = null;
  function refresh() { keepY = window.scrollY; route(true); }
  function head(t, d, action) { return '<div class="view-head"><h1 id="view-title" tabindex="-1">' + esc(t) + '</h1>' + (d ? '<p>' + esc(d) + '</p>' : '') + (action || '') + '</div>'; }

  /* ---------- estadísticas ---------- */
  function stats(d) {
    var byUser = {}; d.attempts.forEach(function (a) { (byUser[a.user_id] = byUser[a.user_id] || []).push(a); });
    var vUser = {}; d.views.forEach(function (v) { vUser[v.user_id] = (vUser[v.user_id] || 0) + 1; });
    function avg(list) { if (!list || !list.length) return null; var s = 0, t = 0; list.forEach(function (a) { s += a.score; t += a.total; }); return Math.round(100 * s / t); }
    return { byUser: byUser, vUser: vUser, avg: avg };
  }

  /* ---------- vistas ---------- */
  var VIEWS = {
    panel: function () {
      return API.dashboard().then(function (d) {
        var s = stats(d), act = d.students.filter(function (x) { return x.active; });
        var w7 = act.filter(function (x) { var k = daysAgo(x.last_seen); return k !== null && k <= 7; }).length;
        var overall = s.avg(d.attempts);
        var c6 = act.filter(function (x) { return x.course === '6'; }).length, c10 = act.filter(function (x) { return x.course === '10'; }).length, mx = Math.max(c6, c10, 1);
        var inactive = act.filter(function (x) { var k = daysAgo(x.last_seen); return k === null || k > 14; }).sort(function (a, b) { return (daysAgo(b.last_seen) || 999) - (daysAgo(a.last_seen) || 999); }).slice(0, 6);
        var counts = {}; d.views.forEach(function (v) { counts[v.item_id] = (counts[v.item_id] || 0) + 1; });
        var top = d.content.filter(function (c) { return counts[c.id]; }).sort(function (a, b) { return counts[b.id] - counts[a.id]; }).slice(0, 5);
        var names = {}; d.students.forEach(function (x) { names[x.id] = x.full_name || x.username; });
        var last = d.attempts.slice().sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).slice(0, 6);
        var html = head('Panel') +
          '<div class="kpis"><div class="kpi"><span class="n">' + act.length + '</span><span class="l">Alumnos activos</span></div>' +
          '<div class="kpi"><span class="n">' + w7 + '</span><span class="l">Ingresaron en 7 días</span></div>' +
          '<div class="kpi"><span class="n">' + (overall === null ? '–' : overall + '%') + '</span><span class="l">Promedio en autocuestionarios</span></div>' +
          '<div class="kpi"><span class="n">' + d.attempts.length + '</span><span class="l">Intentos realizados</span></div></div>' +
          '<div class="dash-grid">' +
          '<section class="box" aria-labelledby="h1"><h2 id="h1">Alumnos por curso</h2>' +
          '<div class="bar"><span>10 clases</span><i><b style="width:' + (100 * c10 / mx) + '%"></b></i><span>' + c10 + '</span></div>' +
          '<div class="bar alt"><span>6 clases</span><i><b style="width:' + (100 * c6 / mx) + '%"></b></i><span>' + c6 + '</span></div></section>' +
          '<section class="box" aria-labelledby="h2"><h2 id="h2">Sin ingresar hace más de 14 días</h2>' + (inactive.length ? '<ul class="rows">' + inactive.map(function (x) { return '<li><span>' + esc(x.full_name || x.username) + '</span><small>' + rel(x.last_seen) + '</small></li>'; }).join('') + '</ul>' : '<p class="empty">Todos ingresaron recientemente.</p>') + '</section>' +
          '<section class="box" aria-labelledby="h3"><h2 id="h3">Contenido más visto</h2>' + (top.length ? '<ul class="rows">' + top.map(function (c) { return '<li><span>' + esc(c.title) + '</span><small>' + counts[c.id] + ' vistas</small></li>'; }).join('') + '</ul>' : '<p class="empty">Todavía no hay visitas.</p>') + '</section>' +
          '<section class="box" aria-labelledby="h4"><h2 id="h4">Últimos autocuestionarios</h2>' + (last.length ? '<ul class="rows">' + last.map(function (a) { return '<li><span>' + esc(names[a.user_id] || 'Alumno') + '</span><small>' + a.score + '/' + a.total + ' · ' + fdate(a.created_at) + '</small></li>'; }).join('') + '</ul>' : '<p class="empty">Todavía no hay intentos.</p>') + '</section></div>';
        return { html: html };
      });
    },

    alumnos: function () {
      return API.dashboard().then(function (d) {
        var s = stats(d), list = d.students;
        function rows(q) {
          q = (q || '').trim().toLowerCase();
          var l = list.filter(function (x) { return !q || (x.full_name + ' ' + x.username).toLowerCase().indexOf(q) > -1; });
          if (!l.length) return '<tr><td colspan="7" class="empty">' + (list.length ? 'Ningún alumno coincide con la búsqueda.' : 'Todavía no cargaste alumnos. Usá "Nuevo alumno".') + '</td></tr>';
          return l.map(function (x) {
            var av = s.avg(s.byUser[x.id]), k = daysAgo(x.last_seen);
            var nm = esc(x.full_name || x.username);
            return '<tr data-id="' + esc(x.id) + '"><td class="name"><strong>' + esc(x.full_name || '(sin nombre)') + '</strong><small>' + esc(x.username) + ' · ' + (x.municipality === 'campana' ? 'Campana' : 'Zárate') + '</small></td>' +
              '<td data-label="Curso">' + (x.course ? x.course + ' clases' : '–') + '</td>' +
              '<td data-label="Acceso"><button type="button" class="switch' + (x.active ? ' is-on' : '') + '" role="switch" aria-checked="' + (x.active ? 'true' : 'false') + '" data-a="toggle" aria-label="Acceso al campus de ' + nm + '"><span class="knob" aria-hidden="true"></span><span class="switch-text">' + (x.active ? 'Activo' : 'Desactivado') + '</span></button></td>' +
              '<td data-label="Último ingreso">' + rel(x.last_seen) + (x.active && (k === null || k > 14) ? ' <span class="badge warn">Inactivo</span>' : '') + '</td>' +
              '<td data-label="Promedio">' + (av === null ? '–' : av + '%') + '</td><td data-label="Materiales vistos">' + (s.vUser[x.id] || 0) + '</td>' +
              '<td class="act"><div class="actions"><button class="btn btn-ghost btn-xs" data-a="edit">Editar</button><button class="btn btn-ghost btn-xs" data-a="pw">Contraseña</button><button class="btn btn-ghost btn-xs" data-a="del">Eliminar</button></div></td></tr>';
          }).join('');
        }
        var html = head('Alumnos', list.length + ' en total', '<div><button class="btn btn-primary" id="new" type="button">Nuevo alumno</button></div>') +
          '<div class="toolbar"><div class="field"><label for="q">Buscar</label><input id="q" type="search" placeholder="Nombre o usuario"></div></div>' +
          '<div class="table-wrap"><table class="table-cards"><caption class="visually-hidden">Lista de alumnos</caption><thead><tr><th scope="col">Alumno</th><th scope="col">Curso</th><th scope="col">Acceso</th><th scope="col">Último ingreso</th><th scope="col">Promedio</th><th scope="col">Materiales vistos</th><th scope="col">Acciones</th></tr></thead><tbody id="tb">' + rows('') + '</tbody></table></div>';
        return {
          html: html, bind: function (v) {
            v.querySelector('#q').addEventListener('input', function (e) { v.querySelector('#tb').innerHTML = rows(e.target.value); });
            v.querySelector('#new').addEventListener('click', newStudent);
            v.querySelector('#tb').addEventListener('click', function (e) {
              var b = e.target.closest('button[data-a]'); if (!b) return;
              var st = list.filter(function (x) { return x.id === b.closest('tr').dataset.id; })[0];
              ({ edit: editStudent, pw: resetPw, toggle: toggleStudent, del: delStudent })[b.dataset.a](st);
            });
          }
        };
      });
    },

    contenido: function () {
      return Promise.all([API.listSections(), API.listContentAdmin()]).then(function (r) {
        var secs = r[0], items = r[1];
        var tops = secs.filter(function (x) { return !x.parent_id; }).sort(function (a, b) { return a.sort - b.sort; });
        function subs(p) { return secs.filter(function (x) { return x.parent_id === p.id; }).sort(function (a, b) { return a.sort - b.sort; }); }
        function count(id) { return items.filter(function (c) { return c.section_id === id; }).length; }
        function mv(sib, x) { var i = sib.indexOf(x); return '<button class="btn btn-ghost btn-xs" data-a="up" aria-label="Subir ' + esc(x.title) + '"' + (i === 0 ? ' disabled' : '') + '>↑</button><button class="btn btn-ghost btn-xs" data-a="down" aria-label="Bajar ' + esc(x.title) + '"' + (i === sib.length - 1 ? ' disabled' : '') + '>↓</button>'; }
        var vis = function (x) { return '<span class="badge ' + (x.published ? 'ok' : 'off') + '">' + (x.published ? 'Visible' : 'Oculta') + '</span>'; };
        var html = head('Contenido', 'Organizá el material en secciones y subsecciones. Lo que cargues aparece en el menú del campus.', '<div><button class="btn btn-primary" id="new-sec" type="button">Nueva sección</button></div>') +
          (tops.length ? tops.map(function (t) {
            var ch = subs(t);
            return '<section class="box sec" data-id="' + esc(t.id) + '" aria-label="Sección ' + esc(t.title) + '"><div class="sec-head"><h2>' + esc(t.title) + ' ' + vis(t) + '</h2><div class="actions">' + mv(tops, t) +
              '<button class="btn btn-ghost btn-xs" data-a="edit-sec">Editar</button><button class="btn btn-ghost btn-xs" data-a="add-sub">Agregar subsección</button><button class="btn btn-ghost btn-xs" data-a="del-sec">Eliminar</button></div></div>' +
              (ch.length ? '<ul class="rows subs">' + ch.map(function (c) {
                return '<li data-id="' + esc(c.id) + '"><div><a href="#contenido-' + esc(c.id) + '"><strong>' + esc(c.title) + '</strong></a> ' + vis(c) + '<br><small>' + LAYOUTS[c.layout][0] + ' · ' + count(c.id) + (count(c.id) === 1 ? ' ítem' : ' ítems') + '</small></div><div class="actions">' + mv(ch, c) +
                  '<a class="btn btn-primary btn-xs" href="#contenido-' + esc(c.id) + '">Cargar material</a><button class="btn btn-ghost btn-xs" data-a="edit-sub">Editar</button><button class="btn btn-ghost btn-xs" data-a="del-sub">Eliminar</button></div></li>';
              }).join('') + '</ul>' : '<p class="empty">Esta sección todavía no tiene subsecciones.</p>') + '</section>';
          }).join('') : '<p class="empty">Todavía no hay secciones. Creá la primera con "Nueva sección".</p>');
        return {
          html: html, bind: function (v) {
            function find(id) { return secs.filter(function (x) { return x.id === id; })[0]; }
            function done(msg) { return function () { if (msg) toast(msg); refresh(); }; }
            function err(x) { toast(x.message, true); }
            v.querySelector('#new-sec').addEventListener('click', function () { sectionForm(null, null); });
            v.addEventListener('click', function (e) {
              var b = e.target.closest('button[data-a]'); if (!b || b.disabled) return;
              var li = b.closest('li[data-id]'), sec = b.closest('.sec'), x = find(li ? li.dataset.id : sec.dataset.id), a = b.dataset.a;
              if (a === 'up' || a === 'down') API.moveSection(x.id, a === 'up' ? -1 : 1).then(done(), err);
              else if (a === 'edit-sec' || a === 'edit-sub') sectionForm(x, x.parent_id);
              else if (a === 'add-sub') sectionForm(null, x.id);
              else confirmDlg('Eliminar ' + (x.parent_id ? 'subsección' : 'sección'), x.parent_id ? 'Se elimina "' + x.title + '" y todo el material que tiene cargado. No se puede deshacer.' : 'Se elimina "' + x.title + '", sus subsecciones y todo el material cargado. No se puede deshacer.', 'Eliminar').then(function (y) { if (y) API.deleteSection(x.id).then(done('Eliminado'), err); });
            });
          }
        };
      });
    },

    subseccion: function (id) {
      return Promise.all([API.listSections(), API.listContentAdmin(id)]).then(function (r) {
        var sub = r[0].filter(function (x) { return x.id === id; })[0];
        if (!sub) return { html: head('No encontrada', 'Esa subsección ya no existe.') + '<a class="btn btn-primary" href="#contenido">Volver a Contenido</a>' };
        var par = r[0].filter(function (x) { return x.id === sub.parent_id; })[0], items = r[1], lay = sub.layout;
        var html = '<p><a href="#contenido">← Contenido</a></p>' + head(sub.title, (par ? par.title + ' · ' : '') + LAYOUTS[lay][0], '<div><button class="btn btn-primary" id="new" type="button">' + (lay === 'checklist' ? 'Agregar ítem' : 'Agregar material') + '</button></div>') +
          (items.length ? '<div class="table-wrap"><table><caption class="visually-hidden">Material de ' + esc(sub.title) + '</caption><thead><tr><th scope="col">Título</th>' + (lay === 'checklist' ? '' : '<th scope="col">Origen</th>') + '<th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead><tbody id="tb">' +
            items.map(function (i) {
              var src = i.url ? 'Enlace' : i.file_path ? 'Archivo' : '<span class="badge warn">Sin cargar</span>';
              return '<tr data-id="' + esc(i.id) + '"><td class="name"><strong>' + esc(i.title) + '</strong>' + (i.description ? '<small>' + esc(i.description) + '</small>' : '') + '</td>' + (lay === 'checklist' ? '' : '<td>' + src + '</td>') + '<td><span class="badge ' + (i.published ? 'ok' : 'off') + '">' + (i.published ? 'Visible' : 'Oculto') + '</span></td>' +
                '<td><div class="actions"><button class="btn btn-ghost btn-xs" data-a="edit">Editar</button><button class="btn btn-ghost btn-xs" data-a="del">Eliminar</button></div></td></tr>';
            }).join('') + '</tbody></table></div>' : '<p class="empty">Todavía no cargaste nada acá. Usá el botón de arriba.</p>');
        return {
          html: html, bind: function (v) {
            v.querySelector('#new').addEventListener('click', function () { contentForm(null, sub); });
            var tb = v.querySelector('#tb'); if (!tb) return;
            tb.addEventListener('click', function (e) {
              var b = e.target.closest('button[data-a]'); if (!b) return;
              var it = items.filter(function (x) { return x.id === b.closest('tr').dataset.id; })[0];
              if (b.dataset.a === 'edit') contentForm(it, sub);
              else confirmDlg('Eliminar', '¿Eliminar "' + it.title + '"? Los alumnos dejarán de verlo.', 'Eliminar').then(function (y) { if (y) API.deleteContent(it.id).then(function () { toast('Eliminado'); refresh(); }, function (x) { toast(x.message, true); }); });
            });
          }
        };
      });
    },

    noticias: function () {
      return API.listNewsAdmin().then(function (all) {
        var rev = all.filter(function (n) { return n.review && !n.published; }), ns = all.filter(function (n) { return !(n.review && !n.published); }).sort(function (a, b) { return (a.published ? 1 : 0) - (b.published ? 1 : 0); });
        var drafts = ns.filter(function (n) { return !n.published; }).length;
        var html = head('Novedades', 'Cambios normativos que ven los alumnos en el campus. Cada novedad lleva el enlace a la fuente oficial.', '<div class="actions"><button class="btn btn-primary" id="new" type="button">Nueva novedad</button></div>') +
          
          (drafts ? '<p class="count" role="status">' + drafts + (drafts === 1 ? ' borrador pendiente de revisión' : ' borradores pendientes de revisión') + '</p>' : '') +
          (ns.length ? '<ul class="res-list">' + ns.map(function (n) {
            return '<li class="res res-news" data-id="' + esc(n.id) + '"><div><p class="q-text">' + newsLink(n) + '</p>' + (n.summary ? '<p class="news-sum">' + esc(n.summary) + '</p>' : '') + '<p>' + esc(NEWS_AREAS[n.area] || n.area) + ' · ' + esc(n.published_at) + '</p><p><span class="badge ' + (n.published ? 'ok' : 'off') + '">' + (n.published ? 'Publicada' : 'Borrador') + '</span>' + (n.auto ? ' <span class="badge warn">Automática</span>' : '') + '</p></div>' +
              '<div class="actions">' + (n.published ? '' : '<button class="btn btn-primary btn-xs" data-a="ok">Aprobar</button>') + '<button class="btn btn-ghost btn-xs" data-a="edit">Editar</button><button class="btn btn-ghost btn-xs" data-a="del">Eliminar</button></div></li>';
          }).join('') + '</ul>' : (rev.length ? '' : '<p class="empty">Todavía no cargaste novedades. Usá "Nueva novedad".</p>')) +
          (rev.length ? '<section class="review-box" aria-labelledby="rv-t"><h2 id="rv-t">Para revisar (' + rev.length + ')</h2><p>El buscador no está seguro de estas. Abrí la norma si hace falta y decidí.</p><ul class="res-list">' + rev.map(function (n) {
            return '<li class="res res-news" data-id="' + esc(n.id) + '"><div><p class="q-text">' + newsLink(n) + '</p>' + (n.summary ? '<p class="news-sum">' + esc(n.summary) + '</p>' : '') + '<p>' + esc(NEWS_AREAS[n.area] || n.area) + ' · ' + esc(n.published_at) + (n.source_url ? ' · <a href="' + esc(n.source_url) + '" target="_blank" rel="noopener">Ver norma<span class="visually-hidden"> (se abre en otra pestaña)</span></a>' : '') + '</p></div>' +
              '<div class="actions"><button class="btn btn-primary btn-xs" data-a="keep">Es novedad</button><button class="btn btn-ghost btn-xs" data-a="no">Descartar</button></div></li>';
          }).join('') + '</ul></section>' : '');
        function bad(x) { toast(x.message, true); }
        return {
          html: html, bind: function (v) {
            v.querySelector('#new').addEventListener('click', function () { newsForm(null); });
            v.addEventListener('click', function (e) {
              var b = e.target.closest('button[data-a]'); if (!b) return;
              var n = all.filter(function (x) { return x.id === b.closest('li').dataset.id; })[0];
              var act = b.dataset.a;
              if (act === 'edit') newsForm(n);
              else if (act === 'keep') { n.review = false; API.saveNews(n).then(function () { toast('Pasó a borradores'); refresh(); }, bad); }
              else if (act === 'no') { n.dismissed = true; n.published = false; API.saveNews(n).then(function () { toast('Descartada'); refresh(); }, bad); }
              else if (act === 'ok') { n.published = true; n.review = false; API.saveNews(n).then(function () { toast('Novedad aprobada: ya la ven los alumnos'); refresh(); }, bad); }
              else confirmDlg('Eliminar novedad', '¿Eliminar esta novedad?', 'Eliminar').then(function (y) {
                if (!y) return;
                // Las automáticas se marcan como descartadas (si se borraran, el buscador las volvería a proponer).
                (n.auto ? API.saveNews(Object.assign({}, n, { dismissed: true, published: false })) : API.deleteNews(n.id)).then(function () { toast('Novedad eliminada'); refresh(); }, bad);
              });
            });
          }
        };
      });
    },

    preguntas: function () {
      return API.listQuestionsAdmin().then(function (qs) {
        var LIMIT = 100;
        function list(q, all) {
          q = (q || '').trim().toLowerCase();
          var l = qs.filter(function (x) { return !q || x.question.toLowerCase().indexOf(q) > -1; });
          if (!l.length) return '<p class="empty">' + (qs.length ? 'Ninguna pregunta coincide con la búsqueda.' : 'Todavía no hay preguntas. Usá "Nueva pregunta" o "Importar CSV".') + '</p>';
          var shown = all ? l : l.slice(0, LIMIT);
          return '<p class="count" role="status">' + l.length + (l.length === 1 ? ' pregunta' : ' preguntas') + (shown.length < l.length ? ' (mostrando ' + shown.length + ')' : '') + '</p><ul class="res-list">' + shown.map(function (q) {
            return '<li class="res" data-id="' + esc(q.id) + '" style="grid-template-columns:1fr auto"><div><p class="q-text">' + esc(q.question) + '</p><p>Correcta: ' + esc(q.options[q.correct]) + '</p><p><span class="badge ' + (q.published ? 'ok' : 'off') + '">' + (q.published ? 'Publicada' : 'Oculta') + '</span></p></div>' +
              '<div class="actions"><button class="btn btn-ghost btn-xs" data-a="edit">Editar</button><button class="btn btn-ghost btn-xs" data-a="del">Eliminar</button></div></li>';
          }).join('') + '</ul>' + (shown.length < l.length ? '<p><button class="btn btn-ghost" type="button" id="more">Mostrar todas</button></p>' : '');
        }
        var html = head('Preguntas', 'Autocuestionario que ven los alumnos. Cada intento muestra ' + (CFG.quizSize || 20) + ' al azar.', '<div class="actions"><button class="btn btn-ghost" id="imp" type="button">Importar CSV</button><button class="btn btn-primary" id="new" type="button">Nueva pregunta</button></div>') +
          (qs.length > 5 ? '<div class="toolbar"><div class="field"><label for="q">Buscar pregunta</label><input id="q" type="search" placeholder="Palabra o frase"></div></div>' : '') +
          '<div id="ql">' + list('') + '</div>';
        return {
          html: html, bind: function (v) {
            v.querySelector('#new').addEventListener('click', function () { questionForm(null); });
            v.querySelector('#imp').addEventListener('click', function () { importForm(qs); });
            var box = v.querySelector('#ql'), qi = v.querySelector('#q');
            if (qi) qi.addEventListener('input', function () { box.innerHTML = list(qi.value); });
            v.addEventListener('click', function (e) {
              if (e.target.id === 'more') { box.innerHTML = list(qi ? qi.value : '', true); return; }
              var b = e.target.closest('button[data-a]'); if (!b) return;
              var q = qs.filter(function (x) { return x.id === b.closest('li').dataset.id; })[0];
              if (b.dataset.a === 'edit') questionForm(q);
              else confirmDlg('Eliminar pregunta', '¿Eliminar esta pregunta del autocuestionario?', 'Eliminar').then(function (y) { if (y) API.deleteQuestion(q.id).then(function () { toast('Pregunta eliminada'); refresh(); }, function (x) { toast(x.message, true); }); });
            });
          }
        };
      });
    }
  };

  /* ---------- acciones: alumnos ---------- */
  function showCred(user, pass, title) {
    var text = 'Campus: ' + location.origin + location.pathname.replace(/admin\/.*$/, 'campus/') + '\nUsuario: ' + user + '\nContraseña: ' + pass;
    dialog('<h2>' + esc(title) + '</h2><p>Guardá o enviá estos datos ahora. La contraseña no se vuelve a mostrar.</p><div class="cred"><div>Usuario: <code>' + esc(user) + '</code></div><div>Contraseña: <code>' + esc(pass) + '</code></div></div><div class="dlg-actions"><button class="btn btn-ghost" data-c>Copiar datos</button><button class="btn btn-primary" data-x>Listo</button></div>', function (d) {
      d.querySelector('[data-c]').addEventListener('click', function () { copy(text); });
      d.querySelector('[data-x]').addEventListener('click', function () { d.close(); });
    });
  }
  function studentFields(s) {
    s = s || {};
    return field('f-name', 'Nombre y apellido', '<input id="f-name" name="full_name" required value="' + esc(s.full_name) + '" autocomplete="off">') +
      field('f-course', 'Curso', '<select id="f-course" name="course"><option value="10"' + (s.course === '10' ? ' selected' : '') + '>10 clases (sin experiencia)</option><option value="6"' + (s.course === '6' ? ' selected' : '') + '>6 clases (con experiencia)</option></select>') +
      field('f-muni', 'Municipio', '<select id="f-muni" name="municipality"><option value="zarate"' + (s.municipality !== 'campana' ? ' selected' : '') + '>Zárate</option><option value="campana"' + (s.municipality === 'campana' ? ' selected' : '') + '>Campana</option></select>', 'Define con qué examen y preguntas practica en el simulacro.') +
      field('f-phone', 'Teléfono (opcional)', '<input id="f-phone" name="phone" type="tel" value="' + esc(s.phone) + '" autocomplete="off">');
  }
  function newStudent() {
    var pass = genPass();
    formDlg('Nuevo alumno', studentFields() +
      field('f-user', 'Usuario', '<input id="f-user" name="username" required autocapitalize="none" spellcheck="false" autocomplete="off">', 'Letras minúsculas, números, punto o guion. Se sugiere desde el nombre.') +
      field('f-pass', 'Contraseña inicial', '<input id="f-pass" name="password" required minlength="8" value="' + esc(pass) + '" autocomplete="off">', 'Generada automáticamente. Podés cambiarla.'),
      'Crear alumno', function (f) {
        var u = f.username.value.trim().toLowerCase();
        if (!f.full_name.value.trim()) throw new Error('Completá el nombre.');
        if (!/^[a-z0-9._-]{3,30}$/.test(u)) throw new Error('Usuario inválido: 3 a 30 letras minúsculas, números, punto o guion.');
        if (f.password.value.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.');
        return API.createStudent({ username: u, full_name: f.full_name.value.trim(), course: f.course.value, municipality: f.municipality.value, phone: f.phone.value.trim(), password: f.password.value }).then(function () {
          refresh(); showCred(u, f.password.value, 'Alumno creado');
        });
      }, function (f) {
        var touched = false; f.username.addEventListener('input', function () { touched = true; });
        f.full_name.addEventListener('input', function () { if (!touched) f.username.value = slug(f.full_name.value); });
      });
  }
  function editStudent(s) {
    formDlg('Editar alumno', studentFields(s), 'Guardar', function (f) {
      if (!f.full_name.value.trim()) throw new Error('Completá el nombre.');
      return API.updateStudent(s.id, { full_name: f.full_name.value.trim(), course: f.course.value, municipality: f.municipality.value, phone: f.phone.value.trim() }).then(function () { toast('Cambios guardados'); refresh(); });
    });
  }
  function resetPw(s) {
    var pass = genPass();
    formDlg('Nueva contraseña para ' + (s.full_name || s.username), field('f-pass', 'Contraseña', '<input id="f-pass" name="password" required minlength="8" value="' + esc(pass) + '" autocomplete="off">', 'Mínimo 8 caracteres.'), 'Cambiar contraseña', function (f) {
      if (f.password.value.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.');
      return API.resetPassword(s.id, f.password.value).then(function () { showCred(s.username, f.password.value, 'Contraseña actualizada'); });
    });
  }
  function toggleStudent(s) {
    var on = !s.active;
    confirmDlg(on ? 'Activar alumno' : 'Desactivar alumno', on ? s.full_name + ' podrá volver a ingresar al campus.' : s.full_name + ' no podrá ingresar al campus. Sus datos se conservan.', on ? 'Activar' : 'Desactivar').then(function (y) { if (y) API.setActive(s.id, on).then(function () { toast(on ? 'Alumno activado' : 'Alumno desactivado'); refresh(); }, function (x) { toast(x.message, true); }); });
  }
  function delStudent(s) {
    confirmDlg('Eliminar alumno', 'Se borra a ' + s.full_name + ' y todo su historial. No se puede deshacer. Si solo querés que no ingrese, desactivalo.', 'Eliminar definitivamente').then(function (y) { if (y) API.deleteStudent(s.id).then(function () { toast('Alumno eliminado'); refresh(); }, function (x) { toast(x.message, true); }); });
  }

  /* ---------- acciones: contenido y preguntas ---------- */
  function sectionForm(x, parentId) {
    var isSub = !!parentId, t = isSub ? 'subsección' : 'sección';
    formDlg((x ? 'Editar ' : 'Nueva ') + t,
      field('s-title', 'Nombre', '<input id="s-title" name="title" required value="' + esc(x && x.title) + '" autocomplete="off">', isSub ? 'Por ejemplo: Manual del conductor, Leyes, Maniobras.' : 'Agrupa subsecciones. Por ejemplo: Material de estudio, Videos.') +
      (isSub ? field('s-layout', 'Tipo de material', '<select id="s-layout" name="layout">' + Object.keys(LAYOUTS).map(function (k) { return '<option value="' + k + '"' + (x && x.layout === k ? ' selected' : '') + '>' + LAYOUTS[k][0] + '</option>'; }).join('') + '</select>', 'Define cómo lo ven los alumnos. Los PDF van en "Archivos".') : '') +
      '<label class="check"><input type="checkbox" name="published"' + (!x || x.published ? ' checked' : '') + '> Visible para los alumnos</label>',
      'Guardar', function (f) {
        if (!f.title.value.trim()) throw new Error('Escribí un nombre.');
        return API.saveSection({ id: x && x.id, parent_id: parentId || null, title: f.title.value.trim(), layout: isSub ? f.layout.value : 'archivos', published: f.published.checked }).then(function () { toast('Guardado'); refresh(); });
      });
  }
  function contentForm(it, sub) {
    var lay = sub.layout, kind = LAYOUTS[lay][1], isCheck = lay === 'checklist';
    formDlg(it ? 'Editar' : (isCheck ? 'Agregar ítem' : 'Agregar material'),
      field('c-title', isCheck ? 'Texto del ítem' : 'Título', '<input id="c-title" name="title" required value="' + esc(it && it.title) + '" autocomplete="off">') +
      (isCheck ? '' :
        field('c-desc', 'Descripción (opcional)', '<textarea id="c-desc" name="description">' + esc(it && it.description) + '</textarea>') +
        field('c-url', 'Enlace', '<input id="c-url" name="url" type="url" placeholder="https://" value="' + esc(it && it.url) + '" autocomplete="off">', lay === 'videos' ? 'Para videos conviene un enlace de YouTube "no listado".' : 'Si el PDF está en internet, pegá su enlace.') +
        field('c-file', 'o subir un archivo', '<input id="c-file" name="file" type="file" accept="' + (lay === 'videos' ? 'video/*' : 'application/pdf') + '">', it && it.file_path ? 'Ya hay un archivo cargado. Subí otro solo si querés reemplazarlo.' : 'Hasta 50 MB por archivo en el plan gratuito.')) +
      '<label class="check"><input type="checkbox" name="published"' + (!it || it.published ? ' checked' : '') + '> Visible para los alumnos</label>',
      'Guardar', function (f) {
        var file = isCheck ? null : f.file.files[0] || null, url = isCheck ? '' : f.url.value.trim();
        if (!f.title.value.trim()) throw new Error('Completá el ' + (isCheck ? 'texto.' : 'título.'));
        if (!isCheck && !url && !file && !(it && it.file_path)) throw new Error('Agregá un enlace o subí un archivo.');
        if (file && file.size > 50 * 1024 * 1024) throw new Error('El archivo supera los 50 MB. Subilo a YouTube como "no listado" y pegá el enlace.');
        return API.saveContent({ id: it && it.id, section_id: sub.id, kind: kind, title: f.title.value.trim(), description: isCheck ? '' : f.description.value.trim(), url: url || null, file_path: it && it.file_path, published: f.published.checked }, file).then(function () { toast('Guardado'); refresh(); });
      });
  }
  function questionForm(q) {
    var opts = q ? q.options : ['', '', '', ''], ok = q ? q.correct : 0;
    formDlg(q ? 'Editar pregunta' : 'Nueva pregunta',
      field('q-q', 'Pregunta', '<textarea id="q-q" name="question" required>' + esc(q && q.question) + '</textarea>') +
      '<fieldset style="border:0;padding:0;margin:var(--space-4) 0 0;display:grid;gap:var(--space-2)"><legend style="font-weight:700;font-size:var(--text-sm);margin-bottom:var(--space-2)">Opciones (marcá la correcta)</legend>' +
      [0, 1, 2, 3].map(function (i) { return '<div class="opt-row"><input type="radio" name="correct" value="' + i + '" id="r' + i + '" aria-label="Opción ' + (i + 1) + ' es la correcta"' + (i === ok ? ' checked' : '') + '><input id="o' + i + '" name="o' + i + '" aria-label="Opción ' + (i + 1) + '" value="' + esc(opts[i]) + '" autocomplete="off" style="min-height:var(--target-min);padding:var(--space-2) var(--space-3);font:inherit;border:2px solid var(--ink-500);border-radius:var(--radius-sm);width:100%"></div>'; }).join('') + '</fieldset>' +
      '<div style="margin-top:var(--space-4)">' + field('q-e', 'Explicación de la respuesta', '<textarea id="q-e" name="explanation">' + esc(q && q.explanation) + '</textarea>') + '</div>' +
      '<div style="margin-top:var(--space-4)">' + field('q-b', 'Banco (simulacro)', '<select id="q-b" name="bank">' + [['zarate', 'Zárate'], ['campana', 'Campana'], ['ambos', 'Ambos municipios']].map(function (b) { return '<option value="' + b[0] + '"' + ((q && q.bank || 'zarate') === b[0] ? ' selected' : '') + '>' + b[1] + '</option>'; }).join('') + '</select>') + '</div>' +
      '<label class="check"><input type="checkbox" name="published"' + (!q || q.published ? ' checked' : '') + '> Visible para los alumnos</label>',
      'Guardar', function (f) {
        var o = [0, 1, 2, 3].map(function (i) { return f['o' + i].value.trim(); }).filter(Boolean);
        var correct = +f.correct.value; if (!f.question.value.trim()) throw new Error('Escribí la pregunta.');
        var all = [0, 1, 2, 3].map(function (i) { return f['o' + i].value.trim(); });
        if (o.length < 2) throw new Error('Cargá al menos dos opciones.');
        if (!all[correct]) throw new Error('La opción marcada como correcta está vacía.');
        // compactar opciones vacías y recalcular el índice de la correcta
        var idx = 0; for (var i = 0; i < correct; i++) if (all[i]) idx++;
        return API.saveQuestion({ id: q && q.id, question: f.question.value.trim(), options: o, correct: idx, explanation: f.explanation.value.trim(), published: f.published.checked, bank: f.bank.value }).then(function () { toast('Pregunta guardada'); refresh(); });
      });
  }

  /* ---------- novedades ---------- */
  // El título abre la norma oficial en otra pestaña (si tiene enlace), sin entrar a editar.
  function newsLink(n) {
    return /^https?:\/\//i.test(n.source_url || '') ? '<a class="news-open" href="' + esc(n.source_url) + '" target="_blank" rel="noopener">' + esc(n.title) + '<span aria-hidden="true"> ↗</span><span class="visually-hidden"> (abre la norma en otra pestaña)</span></a>' : esc(n.title);
  }
  var NEWS_AREAS = { nacional: 'Nacional', provincial: 'Provincia de Buenos Aires', zarate: 'Zárate', campana: 'Campana' };
  // Arma un extracto breve y el tipo/número de la norma a partir del texto pegado. No usa IA ni servicios externos.
  function briefFrom(raw) {
    var t = String(raw || '').replace(/\s+/g, ' ').trim(), out = { kind: '', title: '', summary: '' };
    var k = t.match(/\b(Ley|Decreto|Ordenanza|Resoluci[oó]n|Disposici[oó]n)\s*(?:N[°º.o]*\s*)?(\d[\d.]*(?:[\/-]\d+)?)/i);
    if (k) { out.kind = k[1].charAt(0).toUpperCase() + k[1].slice(1).toLowerCase(); out.title = out.kind + ' ' + k[2]; }
    var m = t.match(/art[ií]culo\s*1\s*[°º.o]*\s*[:.\-–]?\s*(.{20,})/i), src = m ? m[1].split(/\s+art[ií]culo\s*\d/i)[0] : t;
    var sent = src.split(/(?<=[.;])\s+(?=[A-ZÁÉÍÓÚ¿¡])/), sum = '';
    for (var i = 0; i < sent.length && sum.length < 220; i++) sum += (sum ? ' ' : '') + sent[i];
    if (sum.length > 380) sum = sum.slice(0, 380).replace(/\s+\S*$/, '') + '…';
    out.summary = sum; return out;
  }
  function newsForm(n) {
    var today = new Date().toISOString().slice(0, 10);
    formDlg(n ? 'Editar novedad' : 'Nueva novedad',
      '<details class="helper"' + (n ? '' : ' open') + '><summary>Ayuda: armar el resumen desde el texto de la norma</summary>' +
      field('n-raw', 'Pegá acá el texto de la norma', '<textarea id="n-raw" rows="4" placeholder="Copiá el texto desde la fuente oficial"></textarea>', 'Genera un extracto breve y detecta tipo y número. Es solo un punto de partida: revisalo y reescribilo en lenguaje simple.') +
      '<button class="btn btn-ghost btn-sm" type="button" id="n-gen">Generar extracto</button></details>' +
      '<div style="margin-top:var(--space-4)">' + field('n-t', 'Título', '<input id="n-t" name="title" required maxlength="200" autocomplete="off" value="' + esc(n && n.title) + '">') + '</div>' +
      '<div style="margin-top:var(--space-4)">' + field('n-k', 'Tipo de norma', '<input id="n-k" name="kind" maxlength="30" autocomplete="off" placeholder="Ley, Decreto, Ordenanza…" value="' + esc(n && n.kind) + '">') + '</div>' +
      '<div style="margin-top:var(--space-4)">' + field('n-s', 'Resumen breve', '<textarea id="n-s" name="summary" required maxlength="1500">' + esc(n && n.summary) + '</textarea>', 'Qué cambia y a quién afecta, en pocas líneas.') + '</div>' +
      '<div style="margin-top:var(--space-4)">' + field('n-a', 'Ámbito', '<select id="n-a" name="area">' + Object.keys(NEWS_AREAS).map(function (k) { return '<option value="' + k + '"' + (n && n.area === k ? ' selected' : '') + '>' + NEWS_AREAS[k] + '</option>'; }).join('') + '</select>') + '</div>' +
      '<div style="margin-top:var(--space-4)">' + field('n-d', 'Fecha de la norma', '<input id="n-d" name="published_at" type="date" required value="' + esc((n && n.published_at) || today) + '">') + '</div>' +
      '<div style="margin-top:var(--space-4)">' + field('n-i', 'Imagen (opcional)', '<input id="n-i" name="image" type="file" accept="image/jpeg,image/png,image/webp">', (n && n.image_path ? 'Ya tiene imagen; si subís otra, la reemplaza. ' : '') + 'Sin imagen se muestra un fondo de color según el ámbito. Máximo 3 MB.') + '</div>' +
      '<div style="margin-top:var(--space-4)">' + field('n-fn', 'Fuente', '<input id="n-fn" name="source_name" maxlength="80" autocomplete="off" placeholder="Boletín Oficial, SIBOM…" value="' + esc(n && n.source_name) + '">') + '</div>' +
      '<div style="margin-top:var(--space-4)">' + field('n-u', 'Enlace a la norma oficial', '<input id="n-u" name="source_url" type="url" required placeholder="https://…" value="' + esc(n && n.source_url) + '">', 'Obligatorio: toda novedad debe poder verificarse en la fuente.') + '</div>' +
      '<label class="check"><input type="checkbox" name="published"' + (n && n.published ? ' checked' : '') + '> Publicada (la ven los alumnos). Desmarcá para dejarla como borrador.</label>',
      'Guardar', function (f) {
        if (!f.title.value.trim() || !f.summary.value.trim()) throw new Error('Completá título y resumen.');
        if (!/^https?:\/\//i.test(f.source_url.value.trim())) throw new Error('El enlace a la fuente debe empezar con http:// o https://');
        var file = f.image.files[0];
        if (file && file.size > 3 * 1024 * 1024) throw new Error('La imagen pesa más de 3 MB.');
        return API.saveNews({ id: n && n.id, image_path: n && n.image_path, title: f.title.value.trim(), summary: f.summary.value.trim(), area: f.area.value, kind: f.kind.value.trim(), source_name: f.source_name.value.trim(), source_url: f.source_url.value.trim(), published_at: f.published_at.value, published: f.published.checked }, file).then(function () { toast('Novedad guardada'); refresh(); });
      }, function (f) {
        f.querySelector('#n-gen').addEventListener('click', function () {
          var r = briefFrom(f.querySelector('#n-raw').value); if (!r.summary) { toast('Pegá primero el texto de la norma.', true); return; }
          f.summary.value = r.summary; if (r.kind && !f.kind.value) f.kind.value = r.kind; if (r.title && !f.title.value) f.title.value = r.title;
          toast('Extracto generado: revisalo antes de guardar'); f.summary.focus();
        });
      });
  }

  /* ---------- importar preguntas desde CSV ---------- */
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, '');
    var first = text.split(/\r?\n/)[0] || '', delim = ';', best = -1;
    [';', ',', '\t'].forEach(function (d) { var n = first.split(d).length; if (n > best) { best = n; delim = d; } });
    var rows = [], row = [], cell = '', q = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === delim) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; rows.push(row); row = []; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ''; }); });
  }
  function norm(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function mapQuestions(rows, existing, bank) {
    var out = { ok: [], errors: [], dup: 0 }, seen = {};
    existing.forEach(function (q) { if (!bank || (q.bank || 'zarate') === bank || q.bank === 'ambos') seen[norm(q.question)] = 1; });
    if (!rows.length) return out;
    var head = rows[0].map(norm), hasHead = /^(pregunta|question|enunciado)/.test(head[0] || ''), col = { q: 0, opts: [1, 2, 3, 4], c: 5, e: 6 }, start = 0;
    if (hasHead) {
      start = 1; col = { q: -1, opts: [], c: -1, e: -1 };
      head.forEach(function (h, i) {
        if (/^(pregunta|question|enunciado)/.test(h)) col.q = i;
        else if (/correct/.test(h)) col.c = i;
        else if (/explic/.test(h)) col.e = i;
        else if (/^(opcion|option|opc|respuesta)/.test(h)) col.opts.push(i);
      });
      if (col.q < 0 || col.c < 0 || col.opts.length < 2) { out.errors.push('No se reconocieron las columnas. La primera fila tiene que ser: pregunta, opcion1, opcion2, opcion3, opcion4, correcta, explicacion.'); return out; }
    }
    for (var r = start; r < rows.length; r++) {
      var x = rows[r], line = r + 1, qt = (x[col.q] || '').trim();
      if (!qt) { out.errors.push('Fila ' + line + ': falta la pregunta.'); continue; }
      var raw = col.opts.map(function (i) { return (x[i] || '').trim(); }), o = raw.filter(Boolean);
      if (o.length < 2) { out.errors.push('Fila ' + line + ': necesita al menos dos opciones.'); continue; }
      var cv = (x[col.c] || '').trim(), idx = -1;
      if (/^[a-fA-F]$/.test(cv)) idx = cv.toUpperCase().charCodeAt(0) - 65;
      else if (/^\d+$/.test(cv)) idx = +cv - 1;
      else if (cv) idx = raw.map(norm).indexOf(norm(cv));
      if (idx < 0 || idx >= raw.length || !raw[idx]) { out.errors.push('Fila ' + line + ': no se entiende cuál es la correcta ("' + cv + '"). Usá 1 a 4 o A a D.'); continue; }
      var ci = 0; for (var k = 0; k < idx; k++) if (raw[k]) ci++;
      if (seen[norm(qt)]) { out.dup++; continue; }
      seen[norm(qt)] = 1;
      out.ok.push({ question: qt, options: o, correct: ci, explanation: col.e >= 0 ? (x[col.e] || '').trim() : '', published: true, bank: bank || 'zarate' });
    }
    return out;
  }
  function readFileText(file) {
    return file.arrayBuffer().then(function (buf) {
      try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { return new TextDecoder('windows-1252').decode(buf); }
    });
  }
  function importForm(existing) {
    var tpl = '\uFEFFpregunta;opcion1;opcion2;opcion3;opcion4;correcta;explicacion\r\n' +
      '"Ejemplo: ¿Qué indica una luz roja fija en el semáforo?";"Detenerse";"Acelerar";"Reducir la velocidad";"Tocar bocina";1;"La luz roja fija obliga a detenerse."\r\n' +
      '"Ejemplo: ¿Se puede usar el celular en la mano mientras se conduce?";"Sí";"Solo en semáforos";"No";"Solo si es una llamada corta";3;"Está prohibido conducir usando el celular con la mano."\r\n';
    var href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(tpl);
    var parsed = null;
    dialog('<h2>Importar preguntas desde CSV</h2>' +
      '<p>Cargá muchas preguntas de una vez. Armá la planilla en Excel o Google Sheets y guardala como <strong>CSV</strong>.</p>' +
      '<ol class="imp-steps"><li><a href="' + href + '" download="plantilla-preguntas.csv">Descargá la plantilla</a> y reemplazá los ejemplos.</li><li>Columnas: <code>pregunta</code>, <code>opcion1</code> a <code>opcion4</code>, <code>correcta</code> (1 a 4, o A a D) y <code>explicacion</code> (opcional).</li><li>Elegí el archivo o pegá el contenido acá abajo.</li></ol>' +
      field('imp-bank', 'Banco de preguntas', '<select id="imp-bank"><option value="zarate">Zárate</option><option value="campana">Campana</option><option value="ambos">Ambos municipios</option></select>') +
      field('imp-file', 'Archivo CSV', '<input id="imp-file" type="file" accept=".csv,text/csv,text/plain">') +
      field('imp-text', 'O pegá las filas', '<textarea id="imp-text" rows="4" spellcheck="false" placeholder="pregunta;opcion1;opcion2;opcion3;opcion4;correcta;explicacion"></textarea>') +
      '<label class="check"><input type="checkbox" id="imp-pub" checked> Visibles para los alumnos</label>' +
      '<div id="imp-out" role="status" aria-live="polite"></div><div id="imp-err" role="alert"></div>' +
      '<div class="dlg-actions"><button class="btn btn-ghost" type="button" data-cancel>Cancelar</button><button class="btn btn-primary" type="button" id="imp-go" disabled>Importar</button></div>', function (d) {
      var out = d.querySelector('#imp-out'), go = d.querySelector('#imp-go'), txt = d.querySelector('#imp-text');
      function analyze(text) {
        parsed = mapQuestions(parseCSV(text), existing, d.querySelector('#imp-bank').value);
        var n = parsed.ok.length, h = '';
        if (n) h += '<p><strong>' + n + '</strong> ' + (n === 1 ? 'pregunta lista' : 'preguntas listas') + ' para importar.</p>';
        else if (text.trim()) h += '<p>No hay preguntas válidas para importar.</p>';
        if (parsed.dup) h += '<p>' + parsed.dup + ' ya existían en el cuestionario y se omiten.</p>';
        if (parsed.errors.length) h += '<div class="error"><p>' + parsed.errors.length + (parsed.errors.length === 1 ? ' fila con problemas (se omite):' : ' filas con problemas (se omiten):') + '</p><ul>' + parsed.errors.slice(0, 8).map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + (parsed.errors.length > 8 ? '<li>… y ' + (parsed.errors.length - 8) + ' más.</li>' : '') + '</ul></div>';
        if (n) h += '<details><summary>Ver las primeras preguntas</summary><ol class="imp-prev">' + parsed.ok.slice(0, 3).map(function (q) { return '<li>' + esc(q.question) + '<br><small>Correcta: ' + esc(q.options[q.correct]) + '</small></li>'; }).join('') + '</ol></details>';
        out.innerHTML = h; go.disabled = !n; go.textContent = n ? 'Importar ' + n : 'Importar';
      }
      d.querySelector('[data-cancel]').addEventListener('click', function () { d.close(); });
      d.querySelector('#imp-file').addEventListener('change', function (e) { var f = e.target.files[0]; if (!f) return; readFileText(f).then(function (t) { txt.value = t; analyze(t); }); });
      txt.addEventListener('input', function () { analyze(txt.value); });
      d.querySelector('#imp-bank').addEventListener('change', function () { if (txt.value.trim()) analyze(txt.value); });
      go.addEventListener('click', function () {
        var pub = d.querySelector('#imp-pub').checked, errBox = d.querySelector('#imp-err'); errBox.innerHTML = '';
        parsed.ok.forEach(function (q) { q.published = pub; }); go.disabled = true; go.textContent = 'Importando…';
        API.importQuestions(parsed.ok).then(function (n) { d.close(); toast(n + (n === 1 ? ' pregunta importada' : ' preguntas importadas')); refresh(); }, function (x) { errBox.innerHTML = '<p class="error">' + esc(x.message) + '</p>'; go.disabled = false; go.textContent = 'Importar ' + parsed.ok.length; });
      });
    });
  }

  /* ---------- arranque ---------- */
  API.getSession().then(function (p) { if (p && p.role === 'admin') start(p); else renderLogin(); }, function () { renderLogin(); });
})();
