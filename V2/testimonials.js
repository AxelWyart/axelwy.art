(() => {
  const testimonials = document.querySelector('.testimonials');
  if (!testimonials) return;

  const quotes = testimonials.querySelector('.testimonials-quotes');
  const slides = [...quotes.querySelectorAll('.testimonial')];
  const controls = testimonials.querySelector('.testimonials-controls');
  const dots = [...controls.querySelectorAll('.testimonial-dot')];
  const playback = controls.querySelector('.testimonials-playback');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let playing = !reducedMotion.matches;
  let inView = false;
  let hovered = false;
  let timer;

  function schedule() {
    clearTimeout(timer);
    if (!playing || !inView || hovered || document.hidden) return;
    timer = setTimeout(() => {
      show((active + 1) % slides.length);
      schedule();
    }, 8500);
  }

  function show(index) {
    active = index;
    slides.forEach((slide, i) => {
      slide.inert = i !== index;
      slide.toggleAttribute('data-current', i === index);
      if (i === index) dots[i].setAttribute('aria-current', 'true');
      else dots[i].removeAttribute('aria-current');
    });
  }

  function setPlaying(next) {
    playing = next;
    playback.toggleAttribute('data-paused', !playing);
    playback.setAttribute('aria-label', playing ? 'Pause testimonials' : 'Play testimonials');
    quotes.setAttribute('aria-live', playing ? 'off' : 'polite');
    schedule();
  }

  show(active);
  setPlaying(playing);
  testimonials.setAttribute('data-ready', '');
  controls.hidden = false;

  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .5;
    schedule();
  }, { threshold: .5 }).observe(testimonials);

  testimonials.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    hovered = true;
    schedule();
  });
  testimonials.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    hovered = false;
    schedule();
  });
  testimonials.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible')) setPlaying(false);
  });

  playback.addEventListener('click', () => setPlaying(!playing));
  dots.forEach((dot, index) => dot.addEventListener('click', () => {
    setPlaying(false);
    show(index);
  }));
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) setPlaying(false);
  });
})();
