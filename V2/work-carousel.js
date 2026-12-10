(() => {
  const carousel = document.querySelector('.work-carousel');
  if (!carousel) return;

  const track = carousel.querySelector('.work-carousel-track');
  const page = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobileAutoplay = matchMedia('(max-width: 620px), (hover: none) and (pointer: coarse)');
  const mindsay = track.querySelector('.mindsay-flow-demo');
  if (mindsay) {
    const card = mindsay.closest('.work-object');
    let sceneReady;
    let dispose;

    function loadScene() {
      const styles = document.createElement('link');
      styles.rel = 'stylesheet';
      styles.href = '/V2/mindsay-flow/scene.css?v=aligned-drop';
      const stylesheetReady = new Promise((resolve, reject) => {
        styles.addEventListener('load', resolve, { once: true });
        styles.addEventListener('error', reject, { once: true });
      });
      document.head.append(styles);
      return Promise.all([
        import('/V2/mindsay-flow/scene.js?v=aligned-drop'),
        stylesheetReady,
      ]).catch(error => {
        styles.remove();
        sceneReady = undefined;
        throw error;
      });
    }

    card.addEventListener('workpreviewstart', async () => {
      try {
        const [scene] = await (sceneReady ??= loadScene());
        if (!dispose && card.hasAttribute('data-preview') && !reduceMotion.matches && !document.hidden) {
          dispose = scene.mountMindsayFlow(mindsay);
        }
      } catch {
        // The builder remains visible if its walkthrough cannot load.
      }
    });
    card.addEventListener('workpreviewend', () => {
      dispose?.();
      dispose = undefined;
    });
  }

  const tooltip = document.createElement('span');
  tooltip.className = 'work-object-tooltip work-cursor-tooltip';
  tooltip.setAttribute('aria-hidden', 'true');
  document.body.append(tooltip);

  let gesture;
  let suppressClick = false;
  let hovered;
  let hoverFrame;
  let previewTimer;
  let autoplayCard;
  let autoplayTimer;
  const visibility = new Map();
  const minimumVisibility = .55;

  function scheduleAutoplay(delay) {
    clearTimeout(autoplayTimer);
    autoplayTimer = setTimeout(() => {
      autoplayCard?.dispatchEvent(new CustomEvent('workpreviewstart', { detail: { autoplay: true } }));
    }, delay);
  }

  function syncAutoplay() {
    let next;
    if (mobileAutoplay.matches && !reduceMotion.matches && !document.hidden &&
        !page.classList.contains('experience-open')) {
      for (const [card, ratio] of visibility) {
        if (ratio >= minimumVisibility && (!next || ratio > visibility.get(next))) next = card;
      }
    }

    if (next === autoplayCard) return;
    clearTimeout(autoplayTimer);
    if (autoplayCard) {
      autoplayCard.removeAttribute('data-preview');
      autoplayCard.dispatchEvent(new Event('workpreviewend'));
    }

    autoplayCard = next;
    if (autoplayCard) {
      autoplayCard.setAttribute('data-preview', '');
      scheduleAutoplay(400);
    }
  }

  const autoplayObserver = new IntersectionObserver(entries => {
    for (const entry of entries) visibility.set(entry.target, entry.intersectionRatio);
    syncAutoplay();
  }, { threshold: [minimumVisibility, .75, .9, 1] });
  track.querySelectorAll('[data-work-animated]').forEach(card => autoplayObserver.observe(card));

  track.addEventListener('workpreviewcomplete', event => {
    if (event.target === autoplayCard) scheduleAutoplay(1200);
  });

  function clearTilt() {
    cancelAnimationFrame(hoverFrame);
    clearTimeout(previewTimer);
    tooltip.removeAttribute('data-visible');
    if (!hovered) return;
    hovered.style.removeProperty('--pointer-pitch');
    hovered.style.removeProperty('--pointer-yaw');
    hovered.style.removeProperty('--glint-x');
    hovered.removeAttribute('data-preview');
    if (!hovered.matches(':focus-visible')) hovered.removeAttribute('data-tooltip-dismissed');
    hovered.dispatchEvent(new Event('workpreviewend'));
    hovered = undefined;
  }

  function updateHover(event) {
    if (mobileAutoplay.matches || event.pointerType !== 'mouse' || gesture?.dragging) return;

    const object = event.target.closest('.work-object');
    if (object === hovered) return object;
    clearTilt();
    if (!object) return;
    hovered = object;
    const label = object.querySelector('.work-object-tooltip').cloneNode(true);
    tooltip.replaceChildren(...label.childNodes);
    object.setAttribute('data-preview', '');
    previewTimer = setTimeout(() => {
      if (!reduceMotion.matches && !document.hidden) {
        object.dispatchEvent(new Event('workpreviewstart'));
      }
    }, 170);
    return object;
  }

  function updatePointer(event) {
    const object = updateHover(event);
    if (!object) return;
    cancelAnimationFrame(hoverFrame);
    hoverFrame = requestAnimationFrame(() => {
      const { clientX, clientY } = event;
      if (!object.hasAttribute('data-tooltip-dismissed')) {
        const gutter = 8;
        const offset = 18;
        const limitX = page.clientWidth - tooltip.offsetWidth - gutter;
        const right = clientX + offset;
        const x = right <= limitX ? right : Math.max(gutter, clientX - tooltip.offsetWidth - offset);
        const y = Math.max(gutter, Math.min(clientY - 5, page.clientHeight - tooltip.offsetHeight - gutter));
        tooltip.style.setProperty('--work-tip-x', x + 'px');
        tooltip.style.setProperty('--work-tip-y', y + 'px');
        tooltip.setAttribute('data-visible', '');
      }

      if (reduceMotion.matches) return;
      const bounds = object.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, 2 * (clientX - bounds.left) / bounds.width - 1));
      const y = Math.max(-1, Math.min(1, 2 * (clientY - bounds.top) / bounds.height - 1));
      object.style.setProperty('--pointer-pitch', (-1.6 * y) + 'deg');
      object.style.setProperty('--pointer-yaw', (2.4 * x) + 'deg');
      object.style.setProperty('--glint-x', (15 * x) + '%');
    });
  }

  track.addEventListener('pointerover', updatePointer, { passive: true });
  track.addEventListener('pointermove', updatePointer, { passive: true });

  track.addEventListener('pointerleave', clearTilt);
  track.addEventListener('scroll', clearTilt, { passive: true });
  for (const preference of [mobileAutoplay, reduceMotion]) {
    preference.addEventListener('change', () => {
      clearTilt();
      syncAutoplay();
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTilt();
    syncAutoplay();
  });
  document.addEventListener('experience:toggle', syncAutoplay);
  track.addEventListener('focusout', event => {
    if (event.target !== hovered) event.target.removeAttribute('data-tooltip-dismissed');
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    tooltip.removeAttribute('data-visible');
    hovered?.setAttribute('data-tooltip-dismissed', '');
    track.querySelector('.work-object:focus-visible')?.setAttribute('data-tooltip-dismissed', '');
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
    event.preventDefault();
  });

  function endDrag(event) {
    if (gesture?.id !== event.pointerId) return;

    const { dragging, lastTime, velocity } = gesture;
    gesture = undefined;
    track.classList.remove('is-dragging');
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
