/**
 * Project highlights (apple.com/environment's media-card gallery): one large
 * card at a time, moving on every 4s while it is on screen; the active dot
 * fills as the time runs. A swipe, a dot or the pause button (where there is one) takes over;
 * "Read more" opens the same story as the card in the row below.
 */
document.querySelectorAll('.highlights-gallery').forEach(function (g) {
  if (!g.querySelector('.gallery-item')) return;
  var thai = document.documentElement.lang === 'th';
  var nav = g.querySelector('.dotnav');
  if (!nav.children.length) {
    g.querySelectorAll('.gallery-item').forEach(function (slide, k) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'dotnav-item';
      dot.setAttribute('aria-label', (thai ? 'แสดงไฮไลต์ ' : 'Show highlight ') + (k + 1));
      dot.appendChild(document.createElement('span'));
      nav.appendChild(dot);
    });
  }
  var track = g.querySelector('.highlights-gallery-items');
  var slides = Array.prototype.slice.call(track.children);
  var dots = Array.prototype.slice.call(g.querySelectorAll('.dotnav-item'));
  var play = g.querySelector('.play-pause-button');
  var DUR = 4000, i = 0, playing = window.__still !== true, onScreen = false, timer = 0, auto = false;
  function paint() {
    dots.forEach(function (d, k) { d.classList.toggle('is-on', k === i); d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    // only the slide on show can be reached (as Apple's gallery does)
    slides.forEach(function (sl, k) { sl.inert = k !== i; });
    // restart the active dot's fill
    g.classList.remove('is-playing'); void g.offsetWidth;
    g.classList.toggle('is-playing', playing && onScreen);
    if (play) play.setAttribute('aria-label', playing ? (thai ? 'หยุดเล่นไฮไลต์' : 'Pause highlights') : (thai ? 'เล่นไฮไลต์' : 'Play highlights'));
  }
  function arm() {
    clearTimeout(timer);
    if (playing && onScreen && !document.hidden) timer = setTimeout(function () { go(i + 1, true); }, DUR);
  }
  function go(n, isAuto) {
    i = (n + slides.length) % slides.length;
    auto = !!isAuto;
    track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: 'smooth' });
    paint(); arm();
  }
  dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
  if (play) play.addEventListener('click', function () { playing = !playing; paint(); arm(); });
  // Only the pause button stops it. A finger that touches the gallery on
  // its way to scrolling the page must not (it used to, on phones); a swipe
  // through the cards just moves the clock to the card it lands on.
  var settle = 0;
  track.addEventListener('touchstart', function () { clearTimeout(timer); }, { passive: true });
  track.addEventListener('touchend', arm, { passive: true });
  track.addEventListener('touchcancel', arm, { passive: true });
  track.addEventListener('scroll', function () {
    clearTimeout(settle);
    settle = setTimeout(function () {
      var k = Math.round(track.scrollLeft / Math.max(1, slides[0].offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 0)));
      if (k !== i) { i = Math.max(0, Math.min(slides.length - 1, k)); paint(); arm(); }
    }, 120);
  }, { passive: true });
  g.addEventListener('click', function (e) {
    var b = e.target.closest('.caption-link[data-card]');
    if (!b) return;
    var card = document.querySelectorAll('#scroller .project-card')[+b.getAttribute('data-card')];
    var plus = card && card.querySelector('.card-more-button');
    if (plus) plus.click();
  });
  document.addEventListener('visibilitychange', arm);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { onScreen = en[en.length - 1].isIntersecting; paint(); arm(); }, { threshold: 0.5 }).observe(g);
    // the floating controls grow in as soon as any of the gallery is on screen
    new IntersectionObserver(function (en) {
      var inView = en[en.length - 1].isIntersecting;
      g.classList.toggle('is-inview', inView);
      if (inView) g.querySelectorAll('img[loading="lazy"]').forEach(function (img) { img.loading = 'eager'; });
    }, { threshold: 0 }).observe(g);
  }
  if (window.__still === true || !('IntersectionObserver' in window)) g.classList.add('is-inview');
  paint();
});
