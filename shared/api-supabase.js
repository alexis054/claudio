// Conexión real con Supabase. Misma interfaz que api-demo.js.
(function () {
  'use strict';
  var C = window.CAMPUS_CONFIG, BUCKET = 'campus-files';
  var sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true } });
  function fail(e) { var m = (e && (e.message || e.error_description)) || 'Error inesperado.'; return Promise.reject(new Error(m)); }
  function ok(res) { return res.error ? fail(res.error) : res.data; }
  function safeName(n) { return n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-'); }

  function profile() {
    return sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session; if (!s) return null;
      return sb.from('profiles').select('*').eq('id', s.user.id).single().then(function (p) { return p.error ? null : p.data; });
    });
  }
  function fn(body) {
    return sb.functions.invoke('admin-users', { body: body }).then(function (r) {
      if (r.error) {
        var ctx = r.error.context; if (ctx && ctx.json) return ctx.json().then(function (j) { return fail(new Error(j.error || r.error.message)); }, function () { return fail(r.error); });
        return fail(r.error);
      }
      if (r.data && r.data.error) return fail(new Error(r.data.error));
      return r.data;
    });
  }

  function withImages(rows) {
    var paths = rows.filter(function (r) { return r.image_path; }).map(function (r) { return r.image_path; });
    if (!paths.length) return rows;
    return sb.storage.from(BUCKET).createSignedUrls(paths, 3600).then(function (r) {
      var m = {}; (r.data || []).forEach(function (x) { if (x.signedUrl) m[x.path] = x.signedUrl; });
      rows.forEach(function (x) { x.image_url = m[x.image_path] || null; });
      return rows;
    });
  }

  window.API = {
    mode: 'supabase', hints: [],
    signIn: function (id, pw) {
      id = id.trim().toLowerCase();
      var email = id.indexOf('@') > -1 ? id : id + '@' + C.emailDomain;
      return sb.auth.signInWithPassword({ email: email, password: pw }).then(function (r) {
        if (r.error) return fail(new Error('Usuario o contraseña incorrectos. Revisá los datos que te dio la escuela.'));
        return profile().then(function (p) {
          if (!p || !p.active) return sb.auth.signOut().then(function () { return fail(new Error('Tu cuenta está desactivada. Consultá en la escuela.')); });
          return p;
        });
      });
    },
    getSession: function () { return profile().then(function (p) { return p && p.active ? p : null; }); },
    signOut: function () { return sb.auth.signOut().then(function () {}); },
    changePassword: function (current, next) {
      return sb.auth.getSession().then(function (r) {
        var ses = r.data && r.data.session; if (!ses) return fail(new Error('Tu sesión venció. Volvé a ingresar.'));
        return sb.auth.signInWithPassword({ email: ses.user.email, password: current }).then(function (x) {
          if (x.error) return fail(new Error('La contraseña actual no es correcta.'));
          return sb.auth.updateUser({ password: next }).then(function (u) { return u.error ? fail(u.error) : true; });
        });
      });
    },
    touch: function () { return sb.rpc('touch_last_seen').then(function () {}); },

    listSections: function () { return sb.from('sections').select('*').order('sort').order('created_at').then(function (r) {
      var all = ok(r); return Promise.resolve(all).then(function (l) { return l.filter(function (x) { return !x.parent_id || l.some(function (p) { return p.id === x.parent_id; }); }); }); }); },
    saveSection: function (x) {
      var row = { title: x.title, published: !!x.published };
      if (x.id) { if (x.layout) row.layout = x.layout; return sb.from('sections').update(row).eq('id', x.id).then(function (r) { if (r.error) return fail(r.error); return true; }); }
      row.parent_id = x.parent_id || null; row.layout = x.parent_id ? (x.layout || 'archivos') : 'archivos';
      var q = sb.from('sections').select('sort');
      q = x.parent_id ? q.eq('parent_id', x.parent_id) : q.is('parent_id', null);
      return q.order('sort', { ascending: false }).limit(1).then(function (r) {
        row.sort = (r.data && r.data[0] ? r.data[0].sort : 0) + 1;
        return sb.from('sections').insert(row).then(function (r2) { if (r2.error) return fail(r2.error); return true; });
      });
    },
    deleteSection: function (id) { return sb.from('sections').delete().eq('id', id).then(function (r) { if (r.error) return fail(r.error); return true; }); },
    moveSection: function (id, dir) {
      return sb.from('sections').select('id,parent_id,sort,created_at').then(function (r) {
        if (r.error) return fail(r.error);
        var me = r.data.filter(function (s) { return s.id === id; })[0];
        var sib = r.data.filter(function (s) { return (s.parent_id || null) === (me.parent_id || null); }).sort(function (a, b) { return a.sort - b.sort || (a.created_at < b.created_at ? -1 : 1); });
        var i = sib.indexOf(sib.filter(function (s) { return s.id === id; })[0]), j = i + dir; if (j < 0 || j >= sib.length) return true;
        sib.splice(j, 0, sib.splice(i, 1)[0]);
        return Promise.all(sib.map(function (s, k) { return sb.from('sections').update({ sort: k + 1 }).eq('id', s.id); })).then(function (rs) { rs.forEach(function (x) { if (x.error) throw x.error; }); return true; }).catch(fail);
      });
    },
    listContent: function (sectionId) { return sb.from('content_items').select('*').eq('section_id', sectionId).eq('published', true).order('sort').order('created_at').then(ok); },
    mediaUrl: function (item) {
      if (item.url) return Promise.resolve(item.url);
      if (!item.file_path) return Promise.resolve(null);
      return sb.storage.from(BUCKET).createSignedUrl(item.file_path, 3600).then(function (r) { return r.error ? fail(r.error) : r.data.signedUrl; });
    },
    openItem: function (item) {
      sb.from('content_views').insert({ item_id: item.id }).then(function () {});
      return this.mediaUrl(item);
    },
    listQuestions: function () { return sb.from('quiz_questions').select('*').eq('published', true).order('created_at').then(ok); },
    saveAttempt: function (score, total, extra) {
      var row = { score: score, total: total };
      if (extra) { row.mode = extra.mode; row.bank = extra.bank; row.passed = extra.passed; row.seconds = extra.seconds; }
      return sb.from('quiz_attempts').insert(row).then(function (r) { if (r.error) return fail(r.error); });
    },
    listSimAttempts: function () {
      return sb.auth.getSession().then(function (r) {
        var uid = r.data.session && r.data.session.user.id; if (!uid) return [];
        return sb.from('quiz_attempts').select('*').eq('user_id', uid).eq('mode', 'simulacro').order('created_at', { ascending: false }).limit(6).then(function (x) { return x.error ? [] : x.data; });
      });
    },

    listStudents: function () { return sb.from('profiles').select('*').eq('role', 'student').order('full_name').then(ok); },
    createStudent: function (s) { return fn({ action: 'create', username: s.username, password: s.password, full_name: s.full_name, course: s.course, phone: s.phone || '', municipality: s.municipality || 'zarate' }); },
    updateStudent: function (id, patch) { return sb.from('profiles').update(patch).eq('id', id).then(function (r) { if (r.error) return fail(r.error); return true; }); },
    resetPassword: function (id, pw) { return fn({ action: 'reset_password', id: id, password: pw }); },
    setActive: function (id, on) { return fn({ action: 'set_active', id: id, active: on }); },
    deleteStudent: function (id) { return fn({ action: 'delete', id: id }); },

    listContentAdmin: function (sectionId) { var q = sb.from('content_items').select('*'); if (sectionId) q = q.eq('section_id', sectionId); return q.order('sort').order('created_at').then(ok); },
    saveContent: function (it, file) {
      var up = Promise.resolve(it.file_path || null);
      if (file) {
        var path = it.section_id + '/' + Date.now() + '-' + safeName(file.name);
        up = sb.storage.from(BUCKET).upload(path, file, { upsert: false }).then(function (r) { return r.error ? fail(r.error) : path; });
      }
      return up.then(function (path) {
        var row = { section_id: it.section_id, kind: it.kind, title: it.title, description: it.description || '', url: it.url || null, file_path: path, published: !!it.published };
        var q = it.id ? sb.from('content_items').update(row).eq('id', it.id) : sb.from('content_items').insert(row);
        return q.then(function (r) { if (r.error) return fail(r.error); return true; });
      });
    },
    deleteContent: function (id) { return sb.from('content_items').delete().eq('id', id).then(function (r) { if (r.error) return fail(r.error); return true; }); },
    listQuestionsAdmin: function () { return sb.from('quiz_questions').select('*').order('created_at').then(ok); },
    saveQuestion: function (q) {
      var row = { question: q.question, options: q.options, correct: q.correct, explanation: q.explanation || '', published: !!q.published, bank: q.bank || 'zarate' };
      var r = q.id ? sb.from('quiz_questions').update(row).eq('id', q.id) : sb.from('quiz_questions').insert(row);
      return r.then(function (x) { if (x.error) return fail(x.error); return true; });
    },
    importQuestions: function (list) {
      var rows = list.map(function (q) { return { question: q.question, options: q.options, correct: q.correct, explanation: q.explanation || '', published: q.published !== false, bank: q.bank || 'zarate' }; });
      var chain = Promise.resolve(0);
      for (var i = 0; i < rows.length; i += 200) (function (chunk) {
        chain = chain.then(function (n) { return sb.from('quiz_questions').insert(chunk).then(function (r) { return r.error ? fail(r.error) : n + chunk.length; }); });
      })(rows.slice(i, i + 200));
      return chain;
    },
    listNews: function () {
      return sb.from('news').select('*').eq('published', true).order('published_at', { ascending: false }).limit(60).then(ok).then(withImages);
    },
    listFavorites: function () { return sb.from('news_favorites').select('news_id').then(ok).then(function (r) { return r.map(function (x) { return x.news_id; }); }); },
    setFavorite: function (newsId, on) {
      var q = on ? sb.from('news_favorites').insert({ news_id: newsId }) : sb.from('news_favorites').delete().eq('news_id', newsId);
      return q.then(function (r) { if (r.error && !/duplicate/i.test(r.error.message)) return fail(r.error); return true; });
    },
    listNewsAdmin: function () { return sb.from('news').select('*').eq('dismissed', false).order('published', { ascending: true }).order('published_at', { ascending: false }).order('created_at', { ascending: false }).then(ok).then(withImages); },
    saveNews: function (n, file) {
      var up = Promise.resolve(n.image_path || null);
      if (file) {
        var path = 'news/' + Date.now() + '-' + safeName(file.name);
        up = sb.storage.from(BUCKET).upload(path, file, { upsert: false }).then(function (r) { return r.error ? fail(r.error) : path; });
      }
      return up.then(function (path) {
        var row = { title: n.title, summary: n.summary, area: n.area, kind: n.kind || '', source_name: n.source_name || '', source_url: n.source_url || '', published_at: n.published_at, published: !!n.published, review: !!n.review, dismissed: !!n.dismissed, image_path: path };
        var r = n.id ? sb.from('news').update(row).eq('id', n.id) : sb.from('news').insert(row);
        return r.then(function (x) { if (x.error) return fail(x.error); return true; });
      });
    },
    deleteNews: function (id) { return sb.from('news').delete().eq('id', id).then(function (r) { if (r.error) return fail(r.error); return true; }); },
    deleteQuestion: function (id) { return sb.from('quiz_questions').delete().eq('id', id).then(function (r) { if (r.error) return fail(r.error); return true; }); },
    dashboard: function () {
      return Promise.all([
        sb.from('profiles').select('*').eq('role', 'student'),
        sb.from('quiz_attempts').select('*'),
        sb.from('content_views').select('*'),
        sb.from('content_items').select('*')
      ]).then(function (r) { r.forEach(function (x) { if (x.error) throw x.error; }); return { students: r[0].data, attempts: r[1].data, views: r[2].data, content: r[3].data }; }).catch(fail);
    }
  };
})();
