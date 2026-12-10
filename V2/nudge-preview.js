(() => {
  const panel = document.querySelector('.nudge-preview');
  if (!panel) return;

  const card = panel.closest('.work-object');
  const input = panel.querySelector('[data-nudge-input]');
  const question = panel.querySelector('.nudge-preview-result .nudge-preview-question');
  const thinking = panel.querySelector('.nudge-preview-thinking');
  const answer = panel.querySelector('.nudge-preview-answer');
  const prompt = panel.querySelector('.nudge-preview-prompt');
  const votes = [...panel.querySelectorAll('.nudge-preview-vote')];
  const sources = [...panel.querySelectorAll('.nudge-preview-sources [data-nudge-beat]')];
  const placeholder = input.textContent;
  const query = question.textContent.trim();
  const words = [];
  let controller;

  const text = answer.textContent.trim().split(/(\s+)/);
  answer.replaceChildren(...text.map((part, index) => {
    if (index % 2) return document.createTextNode(part);
    const word = document.createElement('span');
    word.setAttribute('data-nudge-word', '');
    word.textContent = part;
    words.push(word);
    return word;
  }));

  card.addEventListener('workpreviewstart', () => {
    if (controller) return;
    controller = new AbortController();
    play(controller.signal);
  });

  function resetPanel() {
    panel.removeAttribute('data-nudge-expanded');
    panel.style.removeProperty('--nudge-progress');
    panel.dataset.nudgePhase = 'idle';
    input.textContent = placeholder;
    thinking.hidden = true;
  }

  card.addEventListener('workpreviewend', () => {
    controller?.abort();
    resetPanel();
  });

  async function play(signal) {
    const animations = [];

    function pause(ms) {
      signal.throwIfAborted();
      return new Promise((resolve, reject) => {
        const finish = () => {
          signal.removeEventListener('abort', stop);
          resolve();
        };
        const stop = () => {
          clearTimeout(timer);
          reject(signal.reason);
        };
        const timer = setTimeout(finish, ms);
        signal.addEventListener('abort', stop, { once: true });
      });
    }

    function show(element) {
      element.setAttribute('data-nudge-show', '');
    }

    function setPhase(phase) {
      panel.dataset.nudgePhase = phase;
    }

    function animate(element, frames, options) {
      const animation = element.animate(frames, options);
      animations.push(animation);
      return animation;
    }

    try {
      resetPanel();
      panel.querySelectorAll('[data-nudge-show]').forEach(element => element.removeAttribute('data-nudge-show'));
      setPhase('ready');
      await pause(580);

      setPhase('typing');
      input.textContent = '';
      for (const character of query) {
        input.textContent += character;
        input.scrollLeft = input.scrollWidth;
        await pause(character === ' ' ? 57 : 31);
      }
      await pause(265);
      animate(input, [{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: 'forwards' });
      await pause(100);

      setPhase('thinking');
      panel.dataset.nudgeExpanded = 'answer';
      input.textContent = 'Ask another question…';
      animate(input, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'forwards' });
      show(question);
      thinking.hidden = false;
      animate(thinking, [{ opacity: 0, translate: '0 .5cqw' }, { opacity: 1, translate: '0' }], {
        duration: 225, easing: 'ease-out',
      });
      // Let the panel uncover the track before drawing its first segment.
      await pause(480);
      panel.style.setProperty('--nudge-progress', '.19');
      await pause(290);
      animate(thinking, [{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' });
      await pause(140);

      setPhase('answer');
      thinking.hidden = true;
      for (const [index, word] of words.entries()) {
        show(word);
        panel.style.setProperty('--nudge-progress', String(.19 + .81 * (index + 1) / words.length));
        await pause(/,$/.test(word.textContent) ? 92 : 51);
      }
      await pause(210);

      setPhase('feedback');
      panel.dataset.nudgeExpanded = 'details';
      await pause(150);
      show(prompt);
      await pause(75);
      show(votes[0]);
      await pause(60);
      show(votes[1]);
      await pause(185);

      setPhase('sources');
      for (const source of sources) {
        show(source);
        await pause(70);
      }
      await pause(510);
      animate(votes[0], [
        { transform: 'scale(1)' },
        { transform: 'scale(.94)', offset: .36, backgroundColor: '#b8e4bd' },
        { transform: 'scale(1)' },
      ], { duration: 300, easing: 'cubic-bezier(.22, 1, .36, 1)' });
      await pause(300);
      setPhase('complete');
    } catch (error) {
      if (!signal.aborted) {
        resetPanel();
        throw error;
      }
    } finally {
      controller = undefined;
      animations.forEach(animation => animation.cancel());
    }
    if (!signal.aborted) card.dispatchEvent(new Event('workpreviewcomplete', { bubbles: true }));
  }
})();
