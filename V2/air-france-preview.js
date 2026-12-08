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

    function reveal(element, { from = 'translateY(.95cqw) scale(.975)', duration = 280 } = {}) {
      element.setAttribute('data-chat-visible', '');
      animate(element, [{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], { duration });
    }

    async function simulateTyping(nextMessage, duration) {
      const y = 100 * nextMessage.offsetTop / conversation.clientWidth;
      conversation.style.setProperty('--air-thinking-top', y + 'cqw');
      thinking.hidden = false;
      animate(thinking, [{ opacity: 0, transform: 'translateY(.75cqw)' }, { opacity: 1, transform: 'none' }], { duration: 170 });
      await pause(duration);
      animate(thinking, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
      await pause(120);
      thinking.hidden = true;
      // The next typing bubble uses the same element and starts fully visible.
      thinking.getAnimations().filter(animation => animation.playState === 'finished')
        .forEach(animation => animation.cancel());
    }

    async function composeMessage(message) {
      const text = Array.from(message.childNodes, node =>
        node.nodeName === 'BR' ? ' ' : node.textContent).join('').trim();
      draft.textContent = '';
      panel.setAttribute('data-composing', '');
      for (const [index, character] of Array.from(text).entries()) {
        await pause(character === ' ' ? 35 : 18 + index % 4 * 3);
        draft.textContent += character;
        draft.scrollLeft = draft.scrollWidth;
      }
      await pause(160);
      animate(send, [{ transform: 'scale(1)' }, { transform: 'scale(.82)', offset: .44 }, { transform: 'scale(1)' }], { duration: 150 });
      await pause(85);
      panel.removeAttribute('data-composing');
      draft.textContent = placeholder;
      reveal(message, { from: 'translate(1.3cqw, 1.8cqw) scale(.96)' });
    }

    try {
      panel.dataset.chatPhase = 'intro';
      const clearing = Object.values(steps).map(step =>
        animate(step, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }));
      await pause(180);
      panel.setAttribute('data-chat-playing', '');
      clearing.forEach(animation => animation.cancel());

      await simulateTyping(steps.greeting, 450);
      reveal(steps.greeting);
      await pause(410);

      panel.dataset.chatPhase = 'composing';
      await composeMessage(steps.sent);
      await pause(360);
      await simulateTyping(steps.question, 680);
      reveal(steps.question);
      await pause(230);

      panel.dataset.chatPhase = 'flight';
      reveal(steps.flight, { from: 'translateY(1.5cqw) scale(.976)', duration: 340 });
      for (const row of flightDetails) {
        reveal(row, { from: 'translateY(.8cqw)', duration: 210 });
        await pause(68);
      }
      await pause(850);

      panel.dataset.chatPhase = 'confirmation';
      const accept = flightDetails[3];
      animate(accept, [{ transform: 'scale(1)' }, { transform: 'scale(.969)', offset: .44 }, { transform: 'scale(1)' }], { duration: 180 });
      await pause(180);
      reveal(steps.confirmation, { from: 'translate(1.3cqw, 1.3cqw) scale(.96)' });
      await pause(350);
      reveal(steps.typing);
      await pause(1070);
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
