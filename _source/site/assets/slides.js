/* Previous and Next for the slides, and the count beside them */
(() => {
  const deck = document.querySelector('.deck'), slides = [...deck.children], at = document.querySelector('[data-at]');
  const buttons = [...document.querySelectorAll('[data-go]')], calm = matchMedia('(prefers-reduced-motion: reduce)');
  const now = () => Math.round(deck.scrollLeft / (slides[1].offsetLeft - slides[0].offsetLeft));
  const show = () => {
    const i = now();
    at.textContent = `${i + 1} of ${slides.length}`;
    buttons.forEach((b) => (b.disabled = b.dataset.go < 0 ? i === 0 : i === slides.length - 1));
  };
  const go = (d) => {
    const to = slides[Math.max(0, Math.min(slides.length - 1, now() + d))];
    deck.scrollTo({ left: to.offsetLeft - slides[0].offsetLeft, behavior: calm.matches ? 'auto' : 'smooth' });
  };
  buttons.forEach((b) => { b.hidden = false; b.addEventListener('click', () => go(+b.dataset.go)); });
  deck.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); go(d); }
  });
  deck.addEventListener('scroll', show, { passive: true });
  addEventListener('resize', show);
  show();
})();
