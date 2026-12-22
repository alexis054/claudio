// Configuración del campus y del panel de administración.
window.CAMPUS_CONFIG = {
  // Datos de Supabase (Project Settings → API). Si están vacíos, el sitio funciona en MODO DEMO
  // con datos de ejemplo guardados en el navegador. Ver GUIA-PUBLICACION.md.
  supabaseUrl: "https://auxjuygypkfqrsrnbcmi.supabase.co/rest/v1/",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF1eGp1eWd5cGtmcXJzcm5iY21pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5MDgxODcsImV4cCI6MjExMzQ4NDE4N30.3aXwrvTQDIZFrlaiRemt-UnoaaiJ-zJEi0WSeAydtpY",
  // Dominio "interno" para convertir el usuario del alumno en un email (no recibe correos).
  emailDomain: "alumnos.escueladeconductoresclaudio.com",
  // Enlace de Neocita para anotarse a la próxima clase.
  neocitaUrl: "https://www.neocita.com/claudioescueladeconductores.",
  // Solo modo demo: muestra las cuentas de prueba en el login. Se ignora con Supabase.
  demoHints: false,
  sessionHours: 8
};
