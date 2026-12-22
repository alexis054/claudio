// Elige la implementación: Supabase si hay credenciales; si no, modo demo.
(function () {
  var C = window.CAMPUS_CONFIG || {};
  var tags = (C.supabaseUrl && C.supabaseAnonKey)
    ? ['../vendor/supabase.js', '../shared/api-supabase.js']
    : ['../shared/api-demo.js'];
  tags.forEach(function (s) { document.write('<script src="' + s + '"><\/script>'); });
})();
