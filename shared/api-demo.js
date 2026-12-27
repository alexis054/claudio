// Modo DEMO: misma interfaz que api-supabase.js, con datos de ejemplo en localStorage.
(function () {
  'use strict';
  var KEY = 'ecc_demo_db_v2', SKEY = 'ecc_demo_session';
  var mem = null;
  function lget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lset(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function uid() { return 'id' + Math.random().toString(36).slice(2, 10); }
  function ago(days) { return new Date(Date.now() - days * 864e5).toISOString(); }

  function seed() {
    var D = window.CAMPUS_DATA || {};
    var sections = [], content = [], n = 0, m = 0;
    function S(id, parent, title, layout) { sections.push({ id: id, parent_id: parent, title: title, layout: layout || 'archivos', sort: ++n, published: true, created_at: ago(30) }); }
    function add(sec, kind, it) { content.push({ id: 'c' + (++m), section_id: sec, kind: kind, title: it.title, description: it.desc || '', url: it.url || null, file_path: it.file || null, published: true, sort: m, created_at: ago(30) }); }
    S('A1', null, 'Material de estudio'); S('A2', null, 'Videos'); S('A3', null, 'Recomendaciones');
    S('B1', 'A1', 'Manual del conductor'); S('B2', 'A1', 'Leyes de tránsito'); S('B3', 'A1', 'Investigación');
    S('B4', 'A2', 'Maniobras', 'videos'); S('B5', 'A2', 'Manejo en tránsito', 'videos'); S('B6', 'A2', 'Mecánica básica', 'videos');
    S('B7', 'A3', 'Antes de un viaje largo', 'checklist');
    (D.manual || []).forEach(function (i) { add('B1', 'pdf', i); });
    (D.leyes || []).forEach(function (i) { add('B2', 'pdf', i); });
    (D.investigacion || []).forEach(function (i) { add('B3', 'pdf', i); });
    (D.videosManiobras || []).forEach(function (i) { add('B4', 'video', i); });
    (D.videosTransito || []).forEach(function (i) { add('B5', 'video', i); });
    (D.videosMecanica || []).forEach(function (i) { add('B6', 'video', i); });
    (D.checklistViaje || []).forEach(function (t) { add('B7', 'text', { title: t }); });
    var questions = (D.cuestionario || []).map(function (q, i) { return { id: 'q' + (i + 1), question: q.q, options: q.o, correct: q.a, explanation: q.e, published: true }; });
    var people = [['maria.lopez', 'María López', '10', 1], ['juan.perez', 'Juan Pérez', '6', 3], ['sofia.diaz', 'Sofía Díaz', '10', 0], ['tomas.ruiz', 'Tomás Ruiz', '10', 21], ['lucia.gomez', 'Lucía Gómez', '6', 9], ['nicolas.vera', 'Nicolás Vera', '10', 40], ['camila.sosa', 'Camila Sosa', '10', 2], ['mateo.rios', 'Mateo Ríos', '6', 16]];
    var profiles = [{ id: 'admin1', username: 'admin', full_name: 'Claudio González', role: 'admin', course: null, phone: '', active: true, created_at: ago(90), last_seen: ago(0), _pw: 'admin1234', _email: 'admin@demo.com' }];
    var attempts = [], views = [];
    people.forEach(function (p, i) {
      var id = 'u' + (i + 1);
      profiles.push({ id: id, username: p[0], full_name: p[1], role: 'student', course: p[2], phone: '', municipality: i % 3 === 2 ? 'campana' : 'zarate', active: i !== 5, created_at: ago(60 - i * 3), last_seen: ago(p[3]), _pw: 'claudio2026' });
      for (var k = 0; k < (i % 4) + 1; k++) attempts.push({ id: uid(), user_id: id, score: Math.max(1, 6 - ((i + k) % 4)), total: 6, created_at: ago(p[3] + k * 2) });
      for (var v = 0; v < (i % 5) + 1; v++) views.push({ user_id: id, item_id: 'c' + (((i + v * 2) % 12) + 1), viewed_at: ago(p[3] + v) });
    });
    return { profiles: profiles, sections: sections, content: content, questions: questions, attempts: attempts, views: views };
  }
  function db() {
    if (mem) return mem;
    var raw = lget(KEY);
    if (raw) { try { mem = JSON.parse(raw); return mem; } catch (e) {} }
    mem = seed(); save(); return mem;
  }
  function save() { lset(KEY, JSON.stringify(mem)); }
  function pub(p) { var o = {}; for (var k in p) if (k[0] !== '_') o[k] = p[k]; return o; }
  function wait(v) { return new Promise(function (r) { setTimeout(function () { r(v); }, 120); }); }
  function fail(m) { return Promise.reject(new Error(m)); }
  var current = null;
  try { var s = sessionStorage.getItem(SKEY); if (s) current = JSON.parse(s); } catch (e) {}
  function me() { return current ? db().profiles.filter(function (p) { return p.id === current; })[0] : null; }
  function needAdmin() { var m = me(); if (!m || m.role !== 'admin') throw new Error('Sin permiso.'); }

  window.API = {
    mode: 'demo',
    hints: ['Alumno: <code>maria.lopez</code> / <code>claudio2026</code>', 'Administrador: <code>admin@demo.com</code> / <code>admin1234</code>'],
    signIn: function (id, pw) {
      id = id.trim().toLowerCase();
      var p = db().profiles.filter(function (x) { return (x.username === id || (x._email && x._email === id)) && x._pw === pw; })[0];
      if (!p) return fail('Usuario o contraseña incorrectos. Revisá los datos que te dio la escuela.');
      if (!p.active) return fail('Tu cuenta está desactivada. Consultá en la escuela.');
      current = p.id; try { sessionStorage.setItem(SKEY, JSON.stringify(p.id)); } catch (e) {}
      p.last_seen = new Date().toISOString(); save();
      return wait(pub(p));
    },
    getSession: function () { var m = me(); return Promise.resolve(m && m.active ? pub(m) : null); },
    signOut: function () { current = null; try { sessionStorage.removeItem(SKEY); } catch (e) {} return Promise.resolve(); },
    changePassword: function (current, next) {
      var m = me(); if (!m) return fail('Tu sesión venció. Volvé a ingresar.');
      if (m._pw !== current) return fail('La contraseña actual no es correcta.');
      m._pw = next; save(); return wait(true);
    },
    touch: function () { var m = me(); if (m) { m.last_seen = new Date().toISOString(); save(); } return Promise.resolve(); },

    listSections: function () {
      var adm = me() && me().role === 'admin', all = db().sections;
      var l = all.filter(function (x) { return adm || (x.published && (!x.parent_id || all.some(function (p) { return p.id === x.parent_id && p.published; }))); });
      return wait(l.slice().sort(function (a, b) { return a.sort - b.sort; }));
    },
    saveSection: function (x) {
      needAdmin(); var d = db(), row = d.sections.filter(function (s) { return s.id === x.id; })[0];
      if (!row) {
        var sib = d.sections.filter(function (s) { return (s.parent_id || null) === (x.parent_id || null); });
        row = { id: uid(), parent_id: x.parent_id || null, sort: sib.reduce(function (m, s) { return Math.max(m, s.sort); }, 0) + 1, created_at: new Date().toISOString() }; d.sections.push(row);
      }
      row.title = x.title; row.published = !!x.published; row.layout = x.parent_id || row.parent_id ? x.layout : 'archivos';
      save(); return wait(true);
    },
    deleteSection: function (id) {
      needAdmin(); var d = db(), ids = [id].concat(d.sections.filter(function (s) { return s.parent_id === id; }).map(function (s) { return s.id; }));
      d.sections = d.sections.filter(function (s) { return ids.indexOf(s.id) < 0; });
      d.content = d.content.filter(function (c) { return ids.indexOf(c.section_id) < 0; });
      save(); return wait(true);
    },
    moveSection: function (id, dir) {
      needAdmin(); var d = db(), it = d.sections.filter(function (s) { return s.id === id; })[0];
      var sib = d.sections.filter(function (s) { return (s.parent_id || null) === (it.parent_id || null); }).sort(function (a, b) { return a.sort - b.sort; });
      var i = sib.indexOf(it), j = i + dir; if (j < 0 || j >= sib.length) return wait(true);
      sib.splice(j, 0, sib.splice(i, 1)[0]); sib.forEach(function (s, k) { s.sort = k + 1; });
      save(); return wait(true);
    },
    listContent: function (sectionId) { return wait(db().content.filter(function (c) { return c.section_id === sectionId && c.published; }).sort(function (a, b) { return a.sort - b.sort; })); },
    mediaUrl: function (item) { return Promise.resolve(item.url || null); },
    openItem: function (item) {
      var m = me(); if (m) { db().views.push({ user_id: m.id, item_id: item.id, viewed_at: new Date().toISOString() }); save(); }
      return Promise.resolve(item.url || null);
    },
    listQuestions: function () { return wait(db().questions.filter(function (q) { return q.published; })); },
    saveAttempt: function (score, total, extra) { var m = me(); if (m) { var a = { id: uid(), user_id: m.id, score: score, total: total, created_at: new Date().toISOString(), mode: 'practica' }; if (extra) { a.mode = extra.mode; a.bank = extra.bank; a.passed = extra.passed; a.seconds = extra.seconds; } db().attempts.push(a); save(); } return Promise.resolve(); },
    listSimAttempts: function () { var m = me(); return wait(m ? db().attempts.filter(function (a) { return a.user_id === m.id && a.mode === 'simulacro'; }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).slice(0, 6) : []); },

    listStudents: function () { needAdmin(); return wait(db().profiles.filter(function (p) { return p.role === 'student'; }).map(pub)); },
    createStudent: function (s) {
      needAdmin(); var u = s.username.trim().toLowerCase();
      if (db().profiles.some(function (p) { return p.username === u; })) return fail('Ese usuario ya existe.');
      db().profiles.push({ id: uid(), username: u, full_name: s.full_name, role: 'student', course: s.course, phone: s.phone || '', municipality: s.municipality || 'zarate', active: true, created_at: new Date().toISOString(), last_seen: null, _pw: s.password });
      save(); return wait(true);
    },
    updateStudent: function (id, patch) { needAdmin(); var p = db().profiles.filter(function (x) { return x.id === id; })[0]; ['full_name', 'course', 'phone', 'municipality'].forEach(function (k) { if (k in patch) p[k] = patch[k]; }); save(); return wait(true); },
    resetPassword: function (id, pw) { needAdmin(); db().profiles.filter(function (x) { return x.id === id; })[0]._pw = pw; save(); return wait(true); },
    setActive: function (id, on) { needAdmin(); db().profiles.filter(function (x) { return x.id === id; })[0].active = on; save(); return wait(true); },
    deleteStudent: function (id) { needAdmin(); var d = db(); d.profiles = d.profiles.filter(function (x) { return x.id !== id; }); d.attempts = d.attempts.filter(function (x) { return x.user_id !== id; }); d.views = d.views.filter(function (x) { return x.user_id !== id; }); save(); return wait(true); },

    listContentAdmin: function (sectionId) { needAdmin(); return wait(db().content.filter(function (c) { return !sectionId || c.section_id === sectionId; }).sort(function (a, b) { return a.sort - b.sort; })); },
    saveContent: function (it, file) {
      needAdmin(); var d = db();
      var row = d.content.filter(function (c) { return c.id === it.id; })[0];
      if (!row) { row = { id: uid(), sort: d.content.reduce(function (m, c) { return Math.max(m, c.sort); }, 0) + 1, created_at: new Date().toISOString() }; d.content.push(row); }
      ['section_id', 'kind', 'title', 'description', 'url', 'published'].forEach(function (k) { row[k] = it[k]; });
      if (file) row.file_path = '(demo) ' + file.name;
      save(); return wait(true);
    },
    deleteContent: function (id) { needAdmin(); var d = db(); d.content = d.content.filter(function (c) { return c.id !== id; }); save(); return wait(true); },
    listQuestionsAdmin: function () { needAdmin(); return wait(db().questions.slice()); },
    saveQuestion: function (q) {
      needAdmin(); var d = db(); var row = d.questions.filter(function (x) { return x.id === q.id; })[0];
      if (!row) { row = { id: uid() }; d.questions.push(row); }
      ['question', 'options', 'correct', 'explanation', 'published'].forEach(function (k) { row[k] = q[k]; }); row.bank = q.bank || 'zarate';
      save(); return wait(true);
    },
    importQuestions: function (list) {
      needAdmin(); var d = db();
      list.forEach(function (q) { d.questions.push({ id: uid(), question: q.question, options: q.options, correct: q.correct, explanation: q.explanation || '', published: q.published !== false, bank: q.bank || 'zarate' }); });
      save(); return wait(list.length);
    },
    listNews: function () { return wait((db().news || []).filter(function (n) { return n.published; }).sort(function (a, b) { return a.published_at < b.published_at ? 1 : -1; })); },
    listFavorites: function () { var d = db(); d.favs = d.favs || {}; return wait((d.favs[current] || []).slice()); },
    setFavorite: function (id, on) { var d = db(); d.favs = d.favs || {}; var l = (d.favs[current] || []).filter(function (x) { return x !== id; }); if (on) l.push(id); d.favs[current] = l; save(); return wait(true); },
    listNewsAdmin: function () { needAdmin(); return wait((db().news || []).filter(function (n) { return !n.dismissed; }).sort(function (a, b) { return (a.published === b.published ? 0 : a.published ? 1 : -1) || (a.published_at < b.published_at ? 1 : -1); })); },
    saveNews: function (n, file) {
      needAdmin(); var d = db(); d.news = d.news || []; var row = d.news.filter(function (x) { return x.id === n.id; })[0];
      if (!row) { row = { id: uid(), created_at: new Date().toISOString() }; d.news.push(row); }
      ['title', 'summary', 'area', 'kind', 'source_name', 'source_url', 'published_at', 'published', 'review', 'dismissed'].forEach(function (k) { row[k] = n[k]; });
      if (file) row.image_path = '(demo) ' + file.name;
      save(); return wait(true);
    },
    deleteNews: function (id) { needAdmin(); var d = db(); d.news = (d.news || []).filter(function (x) { return x.id !== id; }); save(); return wait(true); },
    deleteQuestion: function (id) { needAdmin(); var d = db(); d.questions = d.questions.filter(function (x) { return x.id !== id; }); save(); return wait(true); },
    dashboard: function () { needAdmin(); var d = db(); return wait({ students: d.profiles.filter(function (p) { return p.role === 'student'; }).map(pub), attempts: d.attempts.slice(), views: d.views.slice(), content: d.content.slice() }); },
    resetDemo: function () { mem = seed(); save(); return Promise.resolve(); }
  };
})();
