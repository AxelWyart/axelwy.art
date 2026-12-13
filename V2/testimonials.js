(() => {
  const testimonials = document.querySelector('.testimonials');
  if (!testimonials) return;

  const slides = [...testimonials.querySelectorAll('.testimonial')];
  if (slides.length < 2) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let inView = false;
  let hovered = false;
  let timer;

  function show(index, leaving = null) {
    active = index;
    slides.forEach((slide, i) => {
      slide.inert = i !== index;
      slide.toggleAttribute('data-current', i === index);
      slide.toggleAttribute('data-leaving', i === leaving);
    });
  }

  function schedule() {
    clearTimeout(timer);
    if (reducedMotion.matches || !inView || hovered || document.hidden ||
        testimonials.contains(document.activeElement)) return;

    timer = setTimeout(() => {
      show((active + 1) % slides.length, active);
      schedule();
    }, 10000);
  }

  show(active);
  testimonials.setAttribute('data-ready', '');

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
  testimonials.addEventListener('focusin', schedule);
  testimonials.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', schedule);
})();
