const elliePreview = document.querySelector('.work-object--ellie');

if (elliePreview) {
  const content = elliePreview.querySelector('.ellie-content');
  const score = elliePreview.querySelector('[data-ellie-score]');
  const sweep = elliePreview.querySelector('[data-ellie-sweep]');
  const sheen = elliePreview.querySelector('.ellie-gauge-sheen');
  const elements = [...content.querySelectorAll('[data-ellie-enter]')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finalScore = Number(score.textContent);
  const revealEase = 'cubic-bezier(.22, 1, .36, 1)';
  let animations = [];
  let frame;
  let nextCycle;

  function setScore(progress) {
    const value = String(Math.round(finalScore * progress));
    if (score.textContent !== value) score.textContent = value;
    sweep.setAttribute('stroke-dashoffset', String(1 - progress));
  }

  function stopElliePreview() {
    clearTimeout(nextCycle);
    cancelAnimationFrame(frame);
    animations.forEach(animation => animation.cancel());
    animations = [];
    setScore(1);
  }

  function playElliePreview() {
    stopElliePreview();
    if (reducedMotion.matches || document.hidden || !elliePreview.hasAttribute('data-preview')) return;
    setScore(0);

    animations = elements.map(element => {
      const isCard = element.dataset.ellieKind === 'card';
      const transform = isCard ? 'translateY(7px) scale(.97)' : 'translateY(4px)';
      return element.animate(
        [{ opacity: 0, transform }, { opacity: 1, transform: 'none' }],
        { delay: Number(element.dataset.ellieEnter), duration: isCard ? 540 : 460, easing: revealEase, fill: 'backwards' },
      );
    });

    animations.push(sheen.animate([
      { opacity: 0, transform: 'translateX(0px)' },
      { opacity: .82, transform: 'translateX(315px)', offset: .36 },
      { opacity: .6, transform: 'translateX(650px)', offset: .72 },
      { opacity: 0, transform: 'translateX(930px)' },
    ], { delay: 95, duration: 1430, easing: 'ease-out' }));

    let startTime;
    function count(timestamp) {
      startTime ??= timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.max(0, Math.min(1, (elapsed - 90) / 1180));
      setScore(1 - (1 - progress) ** 3);
      if (progress < 1) frame = requestAnimationFrame(count);
    }
    frame = requestAnimationFrame(count);

    nextCycle = setTimeout(() => {
      animations.push(content.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 230, easing: 'ease-in-out', fill: 'forwards',
      }));
      nextCycle = setTimeout(playElliePreview, 250);
    }, 4750);
  }

  elliePreview.addEventListener('workpreviewstart', playElliePreview);
  elliePreview.addEventListener('workpreviewend', stopElliePreview);
  reducedMotion.addEventListener('change', stopElliePreview);
}
