(() => {
  const carousel = document.querySelector('.work-carousel');
  if (!carousel) return;

  const track = carousel.querySelector('.work-carousel-track');
  const page = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mindsay = track.querySelector('.mindsay-flow-demo');
  if (mindsay && !reduceMotion.matches) {
    const card = mindsay.closest('.work-object');
    const builderArtwork = mindsay.previousElementSibling;
    const visibility = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      visibility.disconnect();
      if (reduceMotion.matches) return;

      const styles = document.createElement('link');
      styles.rel = 'stylesheet';
      styles.href = '/V2/mindsay-flow/scene.css';
      const stylesheetReady = new Promise((resolve, reject) => {
        styles.addEventListener('load', resolve, { once: true });
        styles.addEventListener('error', reject, { once: true });
      });
      document.head.append(styles);
      try {
        const [scene] = await Promise.all([
          import('/V2/mindsay-flow/scene.js'),
          stylesheetReady,
          builderArtwork.decode(),
        ]);
        if (!reduceMotion.matches) scene.mountMindsayFlow(mindsay);
      } catch {
        styles.remove();
      }
    }, { threshold: .6 });
    visibility.observe(card);
  }

  let gesture;
  let suppressClick = false;
  let hovered;
  let tiltFrame;

  function clearTilt() {
    cancelAnimationFrame(tiltFrame);
    if (!hovered) return;
    hovered.style.removeProperty('--pointer-pitch');
    hovered.style.removeProperty('--pointer-yaw');
    hovered.style.removeProperty('--glint-x');
    if (!hovered.matches(':focus-visible')) hovered.removeAttribute('data-preview');
    hovered = undefined;
  }

  track.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || gesture?.dragging) return;

    const object = event.target.closest('.work-object');
    if (!object) {
      clearTilt();
      return;
    }
    if (object !== hovered) {
      clearTilt();
      hovered = object;
      hovered.setAttribute('data-preview', '');
    }
    if (reduceMotion.matches) return;
    cancelAnimationFrame(tiltFrame);
    tiltFrame = requestAnimationFrame(() => {
      const bounds = object.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, 2 * (event.clientX - bounds.left) / bounds.width - 1));
      const y = Math.max(-1, Math.min(1, 2 * (event.clientY - bounds.top) / bounds.height - 1));
      object.style.setProperty('--pointer-pitch', (-1.6 * y) + 'deg');
      object.style.setProperty('--pointer-yaw', (2.4 * x) + 'deg');
      object.style.setProperty('--glint-x', (15 * x) + '%');
    });
  }, { passive: true });

  track.addEventListener('pointerleave', clearTilt);
  track.addEventListener('scroll', () => {
    if (hovered) clearTilt();
  }, { passive: true });
  track.addEventListener('focusin', event => {
    if (event.target.matches('.work-object:focus-visible')) event.target.setAttribute('data-preview', '');
  });
  track.addEventListener('focusout', event => {
    if (event.target !== hovered) event.target.removeAttribute('data-preview');
  });

  function fitViewport() {
    carousel.style.setProperty('--work-viewport', page.clientWidth + 'px');
  }

  new ResizeObserver(fitViewport).observe(page);
  fitViewport();

  track.addEventListener('keydown', event => {
    if (event.target !== track || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const step = track.clientWidth * .6;
    const offsets = {
      ArrowLeft: track.scrollLeft - step,
      ArrowRight: track.scrollLeft + step,
      Home: 0,
      End: track.scrollWidth,
    };
    if (!Object.hasOwn(offsets, event.key)) return;

    event.preventDefault();
    track.scrollTo({ left: offsets[event.key], behavior: 'instant' });
  });

  track.addEventListener('dragstart', event => event.preventDefault());

  track.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary) return;
    track.scrollTo({ left: track.scrollLeft, behavior: 'instant' });
    gesture = {
      id: event.pointerId,
      startX: event.clientX,
      left: track.scrollLeft,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      dragging: false,
    };
  });

  window.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;

    const delta = event.clientX - gesture.startX;
    if (!gesture.dragging) {
      if (Math.abs(delta) < 6) return;
      clearTilt();
      gesture.dragging = true;
      suppressClick = true;
      track.setPointerCapture(event.pointerId);
      track.classList.add('is-dragging');
    }

    const elapsed = event.timeStamp - gesture.lastTime;
    if (elapsed > 0) {
      const currentVelocity = (gesture.lastX - event.clientX) / elapsed;
      gesture.velocity = .4 * gesture.velocity + .6 * currentVelocity;
    }
    gesture.lastTime = event.timeStamp;
    gesture.lastX = event.clientX;
    track.scrollLeft = gesture.left - delta;
    if (!reduceMotion.matches) {
      const bank = Math.max(-2, Math.min(2, gesture.velocity * -.85));
      track.style.setProperty('--rail-bank', bank + 'deg');
    }
    event.preventDefault();
  });

  function endDrag(event) {
    if (gesture?.id !== event.pointerId) return;

    const { dragging, lastTime, velocity } = gesture;
    gesture = undefined;
    track.classList.remove('is-dragging');
    track.style.removeProperty('--rail-bank');
    if (!dragging || event.type !== 'pointerup' || reduceMotion.matches || event.timeStamp - lastTime > 85) return;

    // Project the release velocity into a short coast and let native scrolling clamp to the ends.
    const maxCoast = track.clientWidth * .42;
    const coast = Math.max(-maxCoast, Math.min(velocity * 156, maxCoast));
    if (Math.abs(coast) > 14) track.scrollBy({ left: coast, behavior: 'smooth' });
  }

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  track.addEventListener('lostpointercapture', endDrag);
  track.addEventListener('click', event => {
    if (!suppressClick || !event.detail) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
})();
