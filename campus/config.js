// Configuración del campus y del panel de administración.
window.CAMPUS_CONFIG = {
  // Datos de Supabase (Project Settings → API). Si están vacíos, el sitio funciona en MODO DEMO
  // con datos de ejemplo guardados en el navegador. Ver GUIA-PUBLICACION.md.
  supabaseUrl: "",
  supabaseAnonKey: "",
  // Dominio "interno" para convertir el usuario del alumno en un email (no recibe correos).
  emailDomain: "alumnos.escueladeconductoresclaudio.com",
  // Enlace de Neocita para anotarse a la próxima clase.
  neocitaUrl: "",
  // Solo modo demo: muestra las cuentas de prueba en el login. Se ignora con Supabase.
  demoHints: true,
  sessionHours: 8
};
