// Configuración del campus. Editar antes de publicar.
window.CAMPUS_CONFIG = {
  // Enlace de Neocita para anotarse a la próxima clase. Pegar acá la URL real.
  neocitaUrl: "",
  // IMPORTANTE: poner en false al publicar. Muestra la cuenta de prueba en el login.
  demo: true,
  // Horas de duración de la sesión.
  sessionHours: 8,
  // Usuarios de PRUEBA. En producción la validación debe hacerse en un servidor (ver LEEME.md).
  // La contraseña se compara contra su hash SHA-256 (demo: alumno / claudio2026).
  users: [
    { user: "alumno", name: "Alumno de prueba", hash: "fa2c62ed6c719bd51156c161584815c4412ddeaf88a3ad6440b785bad3ffd262" }
  ]
};
