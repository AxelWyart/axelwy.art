(() => {
  const carousel = document.querySelector('.work-carousel');
  if (!carousel) return;

  const track = carousel.querySelector('.work-carousel-track');
  const page = document.documentElement;
  let gesture;
  let suppressClick = false;

  function fitViewport() {
    carousel.style.setProperty('--work-viewport', page.clientWidth + 'px');
  }

  new ResizeObserver(fitViewport).observe(page);
  fitViewport();

  track.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary) return;
    gesture = { id: event.pointerId, x: event.clientX, left: track.scrollLeft };
    suppressClick = false;
  });

  window.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;

    const delta = event.clientX - gesture.x;
    if (!suppressClick) {
      if (Math.abs(delta) < 6) return;
      suppressClick = true;
      track.setPointerCapture(event.pointerId);
      track.classList.add('is-dragging');
    }

    event.preventDefault();
    track.scrollLeft = gesture.left - delta;
  });

  function endDrag(event) {
    if (gesture?.id !== event.pointerId) return;
    gesture = undefined;
    track.classList.remove('is-dragging');
  }

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  track.addEventListener('lostpointercapture', endDrag);
  track.addEventListener('click', event => {
    if (!suppressClick || !event.detail || event.pointerType !== 'mouse') return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
})();
