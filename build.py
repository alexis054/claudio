# Genera las páginas públicas (MPA) con encabezado y pie compartidos.
import html, pathlib, urllib.parse
ROOT = pathlib.Path(__file__).parent

CFG = dict(
    name="Escuela de Conductores Claudio",
    wa_number="5493487290003",
    phone_display="(03487) 29-0003",
    contact_name="Claudio González",
    contact_role="Analista en Seguridad Vial (UTN)",
    instagram="https://www.instagram.com/escueladeconductoresclaudio/",
    facebook="https://www.facebook.com/p/Escuela-de-conductores-Claudio-100063590979763/",
    domain="https://escueladeconductoresclaudio.com.ar",
    # Enlace para dejar reseña en Google. Si lo dejás vacío se abre la búsqueda del lugar en Google Maps.
    # Cuando tengas el enlace corto de tu ficha ("Pedir reseñas" en Google Business Profile), pegalo acá.
    google_review_url="",
)
GOOGLE_URL = CFG["google_review_url"] or "https://www.google.com/maps/search/?api=1&query=" + urllib.parse.quote("Escuela de Conductores Claudio Zárate")
WA = "https://wa.me/%s?text=%s" % (CFG["wa_number"], "Hola%2C%20quiero%20m%C3%A1s%20informaci%C3%B3n%20sobre%20los%20cursos%20de%20manejo.")

ICON = dict(
 wa='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.5A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.1.89.9-3.02-.2-.31A8.2 8.2 0 1 1 12.04 20.1Zm4.5-6.15c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.56.12-.16.25-.64.8-.78.97-.14.16-.29.18-.54.06a6.7 6.7 0 0 1-3.32-2.9c-.25-.43.25-.4.72-1.33.08-.16.04-.31-.02-.43-.06-.12-.56-1.35-.77-1.85-.2-.48-.4-.42-.56-.42h-.47c-.16 0-.43.06-.66.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.55c.12.16 1.73 2.64 4.2 3.7 1.55.67 2.16.73 2.94.61.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.14-1.17-.06-.1-.23-.16-.47-.28Z"/></svg>',
 car='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 16h14M4 16v-4l2-5h12l2 5v4M4 16v2h3v-2M17 16v2h3v-2"/><circle cx="8" cy="13" r=".8"/><circle cx="16" cy="13" r=".8"/></svg>',
 book='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z"/><path d="M19 19v2H6"/></svg>',
 key='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3M14 9l2 2"/></svg>',
 shield='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 4.5 3.2 7.8 8 9 4.8-1.2 8-4.5 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg>',
 star='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9L12 2.5Z"/></svg>',
 ig='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" style="width:1.25rem;height:1.25rem"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
 fb='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="width:1.25rem;height:1.25rem"><path d="M13.5 21v-7.5H16l.5-3h-3V8.6c0-.9.3-1.6 1.6-1.6h1.5V4.3c-.3 0-1.2-.1-2.2-.1-2.3 0-3.9 1.4-3.9 4v2.3H7.9v3h2.6V21h3Z"/></svg>',
)

NAV = [("examen.html","Cómo rendir"),("faq.html","Preguntas"),("contacto.html","Contacto")]

def head(title, desc, page):
    return f'''<!doctype html>
<html lang="es-AR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#101010">
<link rel="canonical" href="{CFG['domain']}/{'' if page=='index.html' else page}">
<link rel="icon" type="image/png" href="assets/favicon.png">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:image" content="{CFG['domain']}/assets/logo.png">
<meta property="og:locale" content="es_AR">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@500;600;700;800&family=Lilita+One&display=swap">
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/base.css">
<link rel="stylesheet" href="css/site.css">
</head>
<body>
<a class="skip-link" href="#contenido">Saltar al contenido</a>
'''

def header(page):
    items = "".join(
        f'<li><a href="{h}"{" aria-current=\"page\"" if h==page else ""}>{t}</a></li>' for h,t in NAV)
    return f'''<header class="site-header">
  <div class="container">
    <a class="brand" href="index.html" aria-label="{CFG['name']}, inicio">
      <img src="assets/logo-320.png" alt="" width="46" height="46">
      <span><small>Escuela de conductores</small>Claudio</span>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="menu"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>Menú</button>
    <nav class="site-nav" id="menu" aria-label="Principal">
      <ul>{items}</ul>
      <a class="btn btn-primary" href="campus/index.html">Campus virtual</a>
    </nav>
  </div>
</header>
<main id="contenido" tabindex="-1">
'''

def footer():
    return f'''</main>
<a class="wa-float" href="{WA}" target="_blank" rel="noopener"><span>WhatsApp</span>{ICON['wa']}<span class="visually-hidden"> (se abre en otra pestaña)</span></a>
<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div>
        <div class="footer-brand"><img src="assets/logo-320.png" alt="" width="72" height="72"><p>Escuela de Conductores Claudio.<br>Zárate y Campana, Buenos Aires.<br>Clases de 8 a 20 h.</p></div>
      </div>
      <nav aria-label="Secundario">
        <h2>Sitio</h2>
        <ul>
          <li><a href="examen.html">Cómo rendir el examen</a></li>
          <li><a href="faq.html">Preguntas frecuentes</a></li>
          <li><a href="campus/index.html">Campus virtual</a></li>
        </ul>
      </nav>
      <div>
        <h2>Seguinos</h2>
        <ul>
          <li><a href="{CFG['instagram']}" target="_blank" rel="noopener">{ICON['ig']}&nbsp;Instagram</a></li>
          <li><a href="{CFG['facebook']}" target="_blank" rel="noopener">{ICON['fb']}&nbsp;Facebook</a></li>
          <li><a href="{GOOGLE_URL}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="width:1.25rem;height:1.25rem"><path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9L12 2.5Z"/></svg>&nbsp;Calificanos en Google</a></li>
        </ul>
      </div>
    </div>
    <p class="footer-legal">Miembro de la Asociación Bonaerense de Escuelas de Conductores. © 2026 Escuela de Conductores Claudio.</p>
  </div>
</footer>
<script src="js/site.js" defer></script>
</body>
</html>
'''

def page(fname, title, desc, body):
    (ROOT/fname).write_text(head(title, desc, fname) + header(fname) + body + footer(), encoding="utf-8")

wa_btn = f'<a class="btn btn-whatsapp" href="{WA}" target="_blank" rel="noopener">{ICON["wa"]}Consultar por WhatsApp<span class="visually-hidden"> (se abre en otra pestaña)</span></a>'

# ---------- INICIO ----------
# Hitos de la trayectoria, en orden cronológico. Para agregar uno, sumá un bloque dict(...).
# "fotos": archivos de assets/hitos/ (poné 1 o varias; si hay varias se desliza dentro de la tarjeta).
# "foco" (opcional): qué parte de la foto queda visible si se recorta, por ejemplo "50% 30%".
HITOS = [
    dict(fecha="1994", titulo="Nuestros primeros pasos", texto="Empezamos a formar conductores responsables en Zárate. Más de tres décadas después, seguimos con la misma vocación.", fotos=["h19", "h16"], foco="50% 40%"),
    dict(fecha="Septiembre de 2010", titulo="Encuentro de escuelas en San Nicolás", texto="Primeros pasos de la Asociación Bonaerense de Escuelas de Conductores (ABEC) para impulsar una educación vial más profesional.", fotos=["h7"]),
    dict(fecha="6 de septiembre de 2011", titulo="Primer Encuentro Nacional de Escuelas de Conductores", texto="Organizado por ABEC en Vicente López, junto a la Dirección Provincial de Política y Seguridad Vial, para formar y matricular nuevos instructores.", fotos=["h24", "h21", "h1"]),
    dict(fecha="Septiembre de 2011", titulo="IV Encuentro de Concentradores Estadísticos de Seguridad Vial", texto="Jornada de la ANSV sobre siniestralidad vial y conductas de riesgo: cinturón, casco y celular al conducir.", fotos=["h15"]),
    dict(fecha="Noviembre de 2011", titulo="V Encuentro Iberoamericano CICEFOV", texto="En Rosario, bajo el lema «El formador vial, pilar fundamental para salvar vidas».", fotos=["h10", "h2"]),
    dict(fecha="9 de julio de 2012", titulo="Tercer Encuentro Bonaerense de Escuelas de Conductores", texto="En Mar del Plata, con representantes de distintas localidades, entre ellas Zárate.", fotos=["h25"]),
    dict(fecha="Septiembre de 2012", titulo="Reunión con la Dirección Provincial de Política y Seguridad Vial", texto="Participamos en el proceso de regulación de las escuelas de conductores y de matriculación de instructores.", fotos=["h3"]),
    dict(fecha="2012", titulo="Nuestra flota", texto="Los autos de la escuela en 2012.", fotos=["h23"]),
    dict(fecha="Mayo de 2013", titulo="III Encuentro Iberoamericano y del Caribe sobre Seguridad Vial", texto="Espacio de intercambio entre organismos públicos y referentes del sector para promover la prevención vial.", fotos=["h8"]),
    dict(fecha="Noviembre de 2013", titulo="Conferencia IRTAD-OISEVI", texto="En Buenos Aires, sobre el uso de datos para mejorar las políticas de seguridad vial. En la foto, Claudio con Felipe Rodríguez Laguens (ANSV).", fotos=["h9"]),
    dict(fecha="2015", titulo="Expo Zárate", texto="Con stand propio, para dar a conocer nuestros servicios y acercarnos a la comunidad y a otras instituciones de la ciudad.", fotos=["h13", "h12", "h20"]),
    dict(fecha="Noviembre de 2015", titulo="IX Encuentro Iberoamericano CICEFOV", texto="En Brasilia, el 18 y 19 de noviembre, con el acompañamiento del DENATRAN y la Confederación Nacional del Transporte.", fotos=["h17"]),
    dict(fecha="Octubre de 2016", titulo="Cursos de Educación Vial", texto="Empezamos a dictar los cursos teóricos obligatorios, con certificación de la Agencia Nacional de Seguridad Vial.", fotos=["h22", "h11", "h18"]),
    dict(fecha="Noviembre de 2016", titulo="Simuladores en la Expo Conocimiento", texto="Llevamos los simuladores de manejo al Centro de Gestión del Conocimiento de Zárate, en una muestra sobre el futuro de los jóvenes.", fotos=["h14"]),
    dict(fecha="Mayo de 2017", titulo="Jornada RSE Vial 3", texto="En UCES, Buenos Aires: el rol de las empresas en reducir la siniestralidad vial y promover una movilidad más segura.", fotos=["h6", "h4"]),
    dict(fecha="Mayo de 2017", titulo="III Congreso Latinoamericano de Seguridad y Formación Vial", texto="Organizado por ALACI en Santiago del Estero, para actualizar conocimientos y formar mejor a los nuevos conductores.", fotos=["h5"]),
]
def hito(h):
    n = len(h["fotos"]); e = html.escape
    foco = f' style="object-position:{h["foco"]}"' if h.get("foco") else ""
    imgs = "".join(f'<img class="hito-img" src="assets/hitos/{f}.webp" alt="{e(h["titulo"])}{f" (foto {i+1} de {n})" if n>1 else ""}" loading="lazy" width="1400" height="1050"{foco}>' for i, f in enumerate(h["fotos"]))
    nav = f'<span class="hito-count" aria-hidden="true">1/{n}</span>' if n > 1 else ""
    hint = f'<p class="hito-hint">{n} fotos: deslizá para verlas</p>' if n > 1 else ""
    media = f'<div class="hito-media" data-n="{n}">{imgs}{nav}</div>'
    return f'<li class="hito" tabindex="-1">{media}<div class="hito-body"><span class="year">{e(h["fecha"])}</span><h3>{e(h["titulo"])}</h3><p>{e(h["texto"])}</p></div></li>'
hitos_html = "".join(hito(h) for h in HITOS)

page("index.html", "Escuela de Conductores Claudio | Clases de manejo en Zárate y Campana desde 1994",
 "Clases de manejo en autos doble comando en Zárate. Formamos conductores desde 1994. Campus virtual para alumnos y alquiler de vehículo para el examen.",
 f'''<section class="hero">
  <div class="container">
    <div>
      <p class="hero-eyebrow">Desde 1994 en Zárate</p>
      <h1>Más de 30 años enseñando a manejar</h1>
      <p class="lead">Clases prácticas en autos doble comando, con instructores que forman conductores desde 1994.</p>
      <div class="hero-actions">
        {wa_btn}
        <a class="btn btn-outline" href="#cursos">Ver los cursos</a>
      </div>
    </div>
    <img class="hero-logo" src="assets/logo.png" alt="Logo de la Escuela de Conductores Claudio: un volante con el nombre de la escuela" width="384" height="384">
  </div>
</section>
<hr class="road-line">

<section class="section" id="clases" aria-labelledby="clases-t">
  <div class="container grid" style="gap:var(--space-6)">
    <div class="section-head" style="margin:0"><h2 id="clases-t">Clases prácticas</h2><p style="margin-top:var(--space-3);font-size:var(--text-lg)">Todas las clases son en autos doble comando, en calle y con tránsito real. Horario de <strong>8 a 20 h</strong>, que coordinás con la escuela.</p></div>
    <div class="grid grid-2" style="gap:var(--space-6);align-items:start">
      <div>
        <h3 class="h-sub">Qué practicás</h3>
        <ul class="checklist" style="margin-top:var(--space-4)">
          <li>Maniobras de estacionamiento</li>
          <li>Cruce de esquinas</li>
          <li>Manejo en tránsito</li>
          <li>Y otras situaciones que la conducción habitual exige</li>
        </ul>
      </div>
      <div class="card">
        <span class="icon">{ICON['car']}</span>
        <h3>Contamos con doble comando</h3>
        <p>Esto quiere decir que tanto el alumno como el instructor tienen acceso a los comandos del vehículo, lo que permite corregir errores a tiempo y aprender con más seguridad.</p>
      </div>
    </div>
  </div>
</section>

<section class="section section-alt" aria-labelledby="beneficios">
  <div class="container">
    <div class="section-head"><h2 id="beneficios">Qué incluye estudiar con nosotros</h2></div>
    <div class="grid grid-3">
      <article class="card"><span class="icon">{ICON['book']}</span><h3>Campus virtual</h3><p>Acceso permanente a material teórico, complementario a las clases, y a una sección de mecánica básica para el mantenimiento diario del auto.</p></article>
      <article class="card"><span class="icon">{ICON['key']}</span><h3>Vehículo para el examen</h3><p>Alquilamos el auto para que rindas el examen práctico en el que practicaste.</p></article>
      <article class="card"><span class="icon">{ICON['shield']}</span><h3>Instructores matriculados</h3><p>Nuestros instructores son experimentados y están matriculados.</p></article>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="trayectoria">
  <div class="container">
    <div class="section-head carousel-head"><h2 id="trayectoria">Nuestra trayectoria</h2>
      <div class="carousel-controls" aria-hidden="false">
        <button class="car-btn" type="button" data-dir="-1" aria-label="Hito anterior" disabled><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg></button>
        <button class="car-btn" type="button" data-dir="1" aria-label="Hito siguiente"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>
      </div>
    </div>
    <div class="carousel" role="region" aria-roledescription="carrusel" aria-label="Hitos de la trayectoria de la escuela">
      <ol class="track" tabindex="0">{hitos_html}</ol>
    </div>
  </div>
</section>

<div class="road" aria-hidden="true"><img class="road-truck" src="assets/camioneta.png" alt="" width="452" height="200" loading="lazy"></div>

<section class="section section-alt" id="cursos" aria-labelledby="cursos-t">
  <div class="container">
    <div class="section-head"><h2 id="cursos-t">Elegí tu curso</h2></div>
    <div class="courses">
      <article class="course is-compact" id="curso-6">
        <p class="course-count">6<small>clases</small></p>
        <div><h3>Para alumnos con experiencia</h3>
        <p>Si ya manejás y necesitás pulir técnica, ganar seguridad en el tránsito y prepararte para el examen.</p></div>
        <a class="btn btn-outline" href="{WA}" target="_blank" rel="noopener">Consultar<span class="visually-hidden"> el curso de 6 clases por WhatsApp (se abre en otra pestaña)</span></a>
      </article>
      <article class="course is-compact is-featured" id="curso-10">
        <p class="course-count" style="color:var(--color-text)">10<small>clases</small></p>
        <div><h3>Para alumnos sin experiencia</h3>
        <p>Si nunca manejaste. Vas de los controles básicos del auto hasta circular por la ciudad.</p></div>
        <a class="btn btn-outline" href="{WA}" target="_blank" rel="noopener">Consultar<span class="visually-hidden"> el curso de 10 clases por WhatsApp (se abre en otra pestaña)</span></a>
      </article>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="resena">
  <div class="container review">
    <span class="icon-big">{ICON['star']}</span>
    <div><h2 id="resena" style="font-size:var(--text-xl)">¿Aprendiste a manejar con nosotros?</h2><p style="margin-top:var(--space-2)">Tu opinión en Google ayuda a que más personas nos encuentren y nos conozcan.</p></div>
    <a class="btn btn-primary" href="{GOOGLE_URL}" target="_blank" rel="noopener">{ICON['star']}Calificanos en Google<span class="visually-hidden"> (se abre en otra pestaña)</span></a>
  </div>
</section>

<section class="section section-inverse" aria-labelledby="cta">
  <div class="container grid grid-2" style="align-items:center">
    <div><h2 id="cta">Consultá e inscribite</h2><p style="margin-top:var(--space-3);color:#D6D4CF">Hablá con Claudio González. También podés pedir una clase de prueba.</p></div>
    <div class="contact-actions">{wa_btn}<a class="btn btn-outline" style="color:#fff;border-color:#fff" href="contacto.html">Ver contacto</a></div>
  </div>
</section>
''')

# ---------- CLASES (la información ahora está en la portada; esta página solo redirige) ----------
(ROOT/"clases.html").write_text(f'''<!doctype html>
<html lang="es-AR"><head><meta charset="utf-8"><title>Clases y cursos | Escuela de Conductores Claudio</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="0; url=index.html#clases">
<link rel="canonical" href="{CFG['domain']}/">
<meta name="robots" content="noindex"></head>
<body><p>Esta información está ahora en la <a href="index.html#clases">página principal</a>.</p></body></html>
''', encoding="utf-8")

# ---------- EXAMEN ----------
page("examen.html", "Cómo anotarse al examen de conducir | Escuela de Conductores Claudio",
 "Pasos para obtener la licencia de conducir por primera vez en la provincia de Buenos Aires: curso de educación vial, turno, psicofísico, examen teórico y práctico.",
 f'''<section class="page-title"><div class="container"><h1>Cómo rendir el examen de conducir</h1><p>El trámite se hace en el Centro Emisor de Licencias de tu municipio.</p></div></section>
<hr class="road-line">
<section class="section" aria-labelledby="pasos">
  <div class="container">
    <div class="section-head"><h2 id="pasos">Primera licencia, paso a paso</h2></div>
    <ol class="steps">
      <li><div><h3>Curso de educación vial</h3><p>Es obligatorio para quienes sacan la licencia por primera vez. Te dan una constancia de asistencia.</p></div></li>
      <li><div><h3>Sacá turno en el Centro Emisor</h3><p>Corresponde al municipio que figura en el domicilio de tu DNI. Antes verificá que no tengas infracciones de tránsito impagas y pagá el CENAT.</p></div></li>
      <li><div><h3>Examen psicofísico</h3><p>Se rinde en el Centro Emisor el día del turno.</p></div></li>
      <li><div><h3>Examen teórico</h3><p>Evalúa los contenidos del curso de educación vial. Es eliminatorio. En el campus tenés autocuestionarios para practicar.</p></div></li>
      <li><div><h3>Examen práctico</h3><p>Una prueba de manejo que evalúa tu idoneidad conductiva: maniobras, estacionamiento y reacción ante imprevistos.</p></div></li>
    </ol>
    <div class="note" style="margin-top:var(--space-6);max-width:48rem">
      <p>Si sos de <strong>Zárate</strong>, podés sacar el turno y obtener más información en el siguiente enlace: <a href="https://zarate.gob.ar/licencias-de-conducir/" target="_blank" rel="noopener">zarate.gob.ar/licencias-de-conducir<span class="visually-hidden"> (se abre en otra pestaña)</span></a>.</p>
      <p style="margin-top:var(--space-3)">Si sos de <strong>Campana</strong>, podés sacar el turno y obtener más información en el siguiente enlace: <a href="https://transito.campana.gob.ar" target="_blank" rel="noopener">transito.campana.gob.ar<span class="visually-hidden"> (se abre en otra pestaña)</span></a>.</p>
    </div>
  </div>
</section>

<section class="section section-alt" aria-labelledby="requisitos">
  <div class="container grid grid-2" style="gap:var(--space-7)">
    <div>
      <h2 id="requisitos">Antes de ir</h2>
      <ul class="checklist" style="margin-top:var(--space-5)">
        <li>DNI con domicilio en el municipio donde tramitás</li>
        <li>Comprobante de pago del CENAT</li>
        <li>Libre deuda de infracciones</li>
        <li>Con 17 años: autorización de ambos padres, certificada ante Juez de Paz o escribano</li>
      </ul>
    </div>
    <div class="note">
      <p><strong>Licencia de principiante.</strong> Tu primera licencia tiene condición de principiante durante 6 meses.</p>
      <p style="margin-top:var(--space-3)">Los requisitos y costos los fija cada municipio. Confirmalos en el Centro Emisor antes de ir. Fuente: <a href="https://www.gba.gob.ar/seguridadvial/licencias_de_conducir" target="_blank" rel="noopener">Seguridad Vial, Provincia de Buenos Aires<span class="visually-hidden"> (se abre en otra pestaña)</span></a>.</p>
    </div>
  </div>
</section>

<section class="section section-inverse" aria-labelledby="alquiler">
  <div class="container grid grid-2" style="align-items:center">
    <div><h2 id="alquiler">Alquilamos el vehículo para el examen</h2><p style="margin-top:var(--space-3);color:#D6D4CF">Rendí con un auto que ya manejaste en las clases.</p></div>
    <div class="contact-actions">{wa_btn}</div>
  </div>
</section>
''')

# ---------- FAQ ----------
FAQ = [
 ("¿Puedo pagar el curso de 6 clases y pasarme después al de 10 abonando la diferencia?", "<strong>No.</strong> Cada curso se contrata de forma independiente. Si dudás cuál te corresponde, consultanos antes de inscribirte."),
 ("¿Puedo ir acompañado a las clases?", "<strong>No.</strong> Un acompañante genera distracciones y le quita atención al alumno y al instructor."),
 ("¿Con 6 clases ya puedo salir a manejar solo?", "<strong>Depende.</strong> Influyen tu experiencia previa y tu estado de ánimo. El instructor te dice cuándo estás listo."),
 ("¿Las clases pueden ser en un lugar cerrado?", "<strong>No.</strong> Para aprender a manejar necesitás interactuar con otros vehículos, y eso solo pasa en la calle."),
 ("¿Al terminar el curso me entregan el registro?", "<strong>No.</strong> La licencia solo la emiten los centros emisores de licencias, que dependen de los municipios. La escuela te prepara para rendir el examen ahí."),
 ("¿A qué edad puedo empezar a practicar?", "<strong>6 meses antes de cumplir 17 años.</strong>"),
 ("¿Puedo tomar una clase de prueba?", "<strong>Sí</strong>, pero antes contactanos por más información."),
 ("¿Puedo cancelar el curso una vez iniciado?", "<strong>No.</strong> Una vez comenzado, el curso no tiene cancelación."),
]
items = "".join(f'<details><summary>{q}</summary><div class="answer"><p>{a}</p></div></details>' for q,a in FAQ)
import json
ld = json.dumps({"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a.replace("<strong>","").replace("</strong>","")}} for q,a in FAQ]}, ensure_ascii=False)
page("faq.html", "Preguntas frecuentes | Escuela de Conductores Claudio",
 "Respuestas sobre los cursos de manejo: cambio de curso, acompañantes, edad mínima, clase de prueba, cancelación y licencia.",
 f'''<section class="page-title"><div class="container"><h1>Preguntas frecuentes</h1></div></section>
<hr class="road-line">
<section class="section">
  <div class="container"><div class="faq" style="max-width:48rem">{items}</div>
  <div class="contact-actions" style="margin-top:var(--space-6)">{wa_btn}</div></div>
</section>
<script type="application/ld+json">{ld}</script>
''')

# ---------- CONTACTO ----------
page("contacto.html", "Contacto e inscripción | Escuela de Conductores Claudio",
 "Escribinos por WhatsApp para consultas e inscripción a los cursos de manejo. Claudio González, analista en seguridad vial.",
 f'''<section class="page-title"><div class="container"><h1>Contacto e inscripción</h1><p>Escribinos para consultar por los cursos, pedir una clase de prueba o inscribirte.</p></div></section>
<hr class="road-line">
<section class="section">
  <div class="container grid grid-2" style="gap:var(--space-7);align-items:start">
    <div class="contact-card">
      <dl>
        <div><dt>Contacto</dt><dd>{CFG['contact_name']}<small>{CFG['contact_role']}</small></dd></div>
        <div><dt>Teléfono / WhatsApp</dt><dd>{CFG['phone_display']}</dd></div>
        <div><dt>Horario de clases</dt><dd>De 8 a 20 h</dd></div>
        <div><dt>Ciudades</dt><dd>Zárate y Campana, Buenos Aires</dd></div>
      </dl>
      <div class="contact-actions">{wa_btn}</div>
    </div>
    <div class="card">
      <h2 style="font-size:var(--text-xl)">¿Ya sos alumno?</h2>
      <p>Ingresá al campus con el usuario y la contraseña que te dio la escuela.</p>
      <a class="btn btn-primary" style="align-self:flex-start" href="campus/index.html">Ir al campus virtual</a>
      <hr style="border:0;border-top:1px solid var(--color-border);width:100%;margin:var(--space-2) 0">
      <p><strong>Redes</strong></p>
      <div class="contact-actions"><a class="btn btn-ghost" href="{CFG['instagram']}" target="_blank" rel="noopener">{ICON['ig']}Instagram</a><a class="btn btn-ghost" href="{CFG['facebook']}" target="_blank" rel="noopener">{ICON['fb']}Facebook</a></div>
    </div>
  </div>
</section>
''')

print("páginas generadas")
