(() => {
  const panel = document.querySelector('.air-france-preview');
  if (!panel) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return;

  const conversation = panel.querySelector('.air-france-conversation');
  const draft = panel.querySelector('.air-france-draft');
  const send = panel.querySelector('.air-france-send');
  const thinking = panel.querySelector('.air-france-thinking');
  const steps = Object.fromEntries([...panel.querySelectorAll('[data-chat-step]')]
    .map(step => [step.dataset.chatStep, step]));
  const flightDetails = [...steps.flight.querySelectorAll('[data-flight-detail]')];
  const placeholder = draft.textContent;
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  let controller;

  const visibility = new IntersectionObserver(([entry]) => {
    if (controller) {
      if (entry.intersectionRatio < .2) controller.abort();
    } else if (entry.intersectionRatio >= .68 && !document.hidden && !reducedMotion.matches) {
      controller = new AbortController();
      play(controller.signal);
    }
  }, { threshold: [.2, .68] });

  visibility.observe(panel);

  async function play(signal) {
    const animations = [];
    const interrupt = () => {
      if (document.hidden || reducedMotion.matches) controller.abort();
    };
    document.addEventListener('visibilitychange', interrupt);
    reducedMotion.addEventListener('change', interrupt);

    async function pause(ms) {
      signal.throwIfAborted();
      await new Promise(resolve => {
        const finish = () => {
          clearTimeout(timer);
          signal.removeEventListener('abort', finish);
          resolve();
        };
        const timer = setTimeout(finish, ms);
        signal.addEventListener('abort', finish, { once: true });
      });
      signal.throwIfAborted();
    }

    function animate(element, frames, options) {
      const animation = element.animate(frames, { easing, ...options });
      animations.push(animation);
      return animation;
    }

    function makeVisible(element) {
      element.setAttribute('data-chat-visible', '');
    }

    function reveal(element, { from = 'translateY(.72cqw)', duration = 300, delay = 0 } = {}) {
      makeVisible(element);
      animate(element, [{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], {
        duration, delay, fill: 'backwards',
      });
    }

    async function receiveMessage(message) {
      const y = 100 * message.offsetTop / conversation.clientWidth;
      conversation.style.setProperty('--air-thinking-top', y + 'cqw');
      thinking.hidden = false;
      animate(thinking, [{ opacity: 0, translate: '0 .6cqw' }, { opacity: 1, translate: '0' }], { duration: 210 });
      await pause(760);

      // Expand the reply from the typing bubble's footprint so they read as one surface.
      const copy = message.querySelector('.air-france-message-copy');
      const right = Math.max(0, message.offsetWidth - thinking.offsetWidth);
      const bottom = Math.max(0, message.offsetHeight - thinking.offsetHeight);
      const radius = getComputedStyle(message).borderTopLeftRadius;
      makeVisible(message);
      animate(message, [
        { clipPath: `inset(0 ${right}px ${bottom}px 0 round ${radius})` },
        { clipPath: `inset(0 round ${radius})` },
      ], { duration: 365 });
      animate(copy, [
        { opacity: 0, translate: '0 .45cqw' }, { opacity: 1, translate: '0' },
      ], { duration: 230, delay: 82, fill: 'backwards' });
      const dissolve = animate(thinking, [{ opacity: 1 }, { opacity: 0 }], { duration: 190, fill: 'forwards' });
      await pause(190);
      thinking.hidden = true;
      dissolve.cancel();
      await pause(195);
    }

    async function composeMessage(message) {
      const copy = message.querySelector('.air-france-message-copy');
      const text = Array.from(copy.childNodes, node =>
        node.nodeName === 'BR' ? ' ' : node.textContent).join('').trim();
      const cadence = [28, 24, 35, 29, 21, 33, 25];
      draft.textContent = '';
      panel.setAttribute('data-composing', '');
      for (const [index, character] of Array.from(text).entries()) {
        await pause(character === ' ' ? 42 : character === ',' ? 72 : cadence[index % cadence.length]);
        draft.textContent += character;
        draft.scrollLeft = draft.scrollWidth;
      }

      await pause(190);
      animate(send, [
        { transform: 'scale(1)' },
        { transform: 'scale(.9)', offset: .36 },
        { transform: 'scale(1)' },
      ], { duration: 195 });
      const clearDraft = animate(draft, [
        { opacity: 1 }, { opacity: 0, translate: '0 -.35cqw' },
      ], { duration: 138, fill: 'forwards' });
      await pause(62);
      reveal(message, { from: 'translate(1.05cqw, 3.8cqw) scale(.978)', duration: 385 });
      await pause(76);
      panel.removeAttribute('data-composing');
      draft.textContent = placeholder;
      clearDraft.cancel();
      animate(draft, [{ opacity: 0 }, { opacity: 1 }], { duration: 185 });
    }

    function presentFlight() {
      const flight = steps.flight;
      const radius = getComputedStyle(flight).borderTopLeftRadius;
      makeVisible(flight);
      animate(flight, [
        { opacity: 0, clipPath: `inset(0 0 24% round ${radius})`, translate: '0 1.15cqw' },
        { opacity: 1, clipPath: `inset(0 round ${radius})`, translate: '0' },
      ], { duration: 420 });
      const delays = [50, 105, 105, 168, 205];
      flightDetails.forEach((detail, index) => reveal(detail, { duration: 260, delay: delays[index] }));
    }

    try {
      panel.dataset.chatPhase = 'intro';
      const clearing = Object.values(steps).filter(step => step !== steps.greeting).map(step =>
        animate(step, [{ opacity: 1 }, { opacity: 0 }], { duration: 210, fill: 'forwards' }));
      await pause(210);
      makeVisible(steps.greeting);
      panel.setAttribute('data-chat-playing', '');
      clearing.forEach(animation => animation.cancel());
      await pause(350);

      panel.dataset.chatPhase = 'composing';
      await composeMessage(steps.sent);
      await pause(465);

      panel.dataset.chatPhase = 'reply';
      await receiveMessage(steps.question);
      await pause(105);

      panel.dataset.chatPhase = 'flight';
      presentFlight();
      await pause(1250);

      panel.dataset.chatPhase = 'confirmation';
      const accept = steps.flight.querySelector('.air-france-flight-action');
      animate(accept, [
        { transform: 'scale(1)' },
        { transform: 'scale(.984)', offset: .42, filter: 'brightness(.91)' },
        { transform: 'scale(1)' },
      ], { duration: 230 });
      await pause(128);
      reveal(steps.confirmation, { from: 'translate(.9cqw, 1.55cqw) scale(.985)', duration: 365 });
      await pause(420);
      reveal(steps.typing, { duration: 315 });
      await pause(1560);
    } catch (error) {
      if (!signal.aborted) throw error;
    } finally {
      visibility.disconnect();
      document.removeEventListener('visibilitychange', interrupt);
      reducedMotion.removeEventListener('change', interrupt);
      animations.forEach(animation => animation.cancel());
      panel.removeAttribute('data-chat-playing');
      panel.removeAttribute('data-composing');
      panel.dataset.chatPhase = 'complete';
      panel.querySelectorAll('[data-chat-visible]').forEach(step => step.removeAttribute('data-chat-visible'));
      thinking.hidden = true;
      conversation.style.removeProperty('--air-thinking-top');
      draft.textContent = placeholder;
    }
  }
})();
