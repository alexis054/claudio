// Menú móvil accesible
(function () {
  var btn = document.querySelector('.nav-toggle');
  var nav = document.getElementById('menu');
  if (!btn || !nav) return;
  function set(open) {
    btn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  }
  btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
  });
})();

// Carrusel de trayectoria: botones anterior/siguiente; el deslizamiento táctil y las flechas del teclado funcionan solos.
(function () {
  var box = document.querySelector('.carousel'); if (!box) return;
  var track = box.querySelector('.track'), prev = document.querySelector('.car-btn[data-dir="-1"]'), next = document.querySelector('.car-btn[data-dir="1"]');
  function update() {
    var max = track.scrollWidth - track.clientWidth - 2;
    prev.disabled = track.scrollLeft <= 2; next.disabled = track.scrollLeft >= max;
    var both = track.scrollWidth <= track.clientWidth + 2;
    prev.parentNode.hidden = both;
  }
  function go(dir) {
    var card = track.querySelector('.hito'), step = (card ? card.getBoundingClientRect().width : track.clientWidth) + 16;
    track.scrollBy({ left: dir * step, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  // Tarjetas con varias fotos: contador 1/N que acompaña el deslizamiento
  Array.prototype.forEach.call(track.querySelectorAll('.hito-media[data-n]'), function (m) {
    var c = m.querySelector('.hito-count'); if (!c) return;
    m.addEventListener('scroll', function () { c.textContent = (Math.round(m.scrollLeft / m.clientWidth) + 1) + '/' + m.dataset.n; }, { passive: true });
  });
  prev.addEventListener('click', function () { go(-1); });
  next.addEventListener('click', function () { go(1); });
  track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

// Camioneta: se dispara una sola vez cuando entra en pantalla
(function () {
  var road = document.querySelector('.road'); if (!road) return;
  if (!('IntersectionObserver' in window)) { road.classList.add('is-in'); return; }
  var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { road.classList.add('is-in'); io.disconnect(); } }, { threshold: 0.4 });
  io.observe(road);
})();
