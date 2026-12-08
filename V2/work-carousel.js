(() => {
  const carousel = document.querySelector('.work-carousel');
  if (!carousel) return;

  const track = carousel.querySelector('.work-carousel-track');
  const controls = carousel.querySelector('.work-carousel-controls');
  const previous = carousel.querySelector('[data-carousel-prev]');
  const next = carousel.querySelector('[data-carousel-next]');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let pendingStop;

  function stops() {
    const start = track.firstElementChild.offsetLeft;
    const end = track.scrollWidth - track.clientWidth;
    return [...new Set([...track.children].map(card => Math.min(card.offsetLeft - start, end)))];
  }

  function updateControls() {
    const end = track.scrollWidth - track.clientWidth;
    previous.setAttribute('aria-disabled', track.scrollLeft <= 1);
    next.setAttribute('aria-disabled', track.scrollLeft >= end - 1);
  }

  function move(direction, event) {
    const positions = stops();
    const current = pendingStop ?? track.scrollLeft;
    const destination = direction > 0
      ? positions.find(stop => stop > current + 1)
      : positions.findLast(stop => stop < current - 1);
    if (destination === undefined) return;

    const behavior = reduceMotion.matches || event.detail === 0 ? 'instant' : 'smooth';
    pendingStop = behavior === 'smooth' ? destination : undefined;
    track.scrollTo({ left: destination, behavior });
  }

  previous.addEventListener('click', event => move(-1, event));
  next.addEventListener('click', event => move(1, event));
  track.addEventListener('scroll', updateControls, { passive: true });
  track.addEventListener('scrollend', () => { pendingStop = undefined; });
  track.addEventListener('pointerdown', () => { pendingStop = undefined; }, { passive: true });
  track.addEventListener('wheel', () => { pendingStop = undefined; }, { passive: true });
  new ResizeObserver(() => {
    pendingStop = undefined;
    updateControls();
  }).observe(track);
  updateControls();
  controls.hidden = false;
})();
