(() => {
  const panel = document.querySelector('.air-france-preview');
  if (!panel) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const thread = panel.querySelector('.air-france-thread');
  const avatar = panel.querySelector('.air-france-bot-avatar');
  const draft = panel.querySelector('.air-france-draft');
  const send = panel.querySelector('.air-france-send');
  const thinking = panel.querySelector('.air-france-thinking');
  const thinkingLabel = thinking.querySelector('.air-france-thinking-label');
  const steps = Object.fromEntries([...panel.querySelectorAll('[data-chat-step]')]
    .map(step => [step.dataset.chatStep, step]));
  const flightDetails = [...steps.flight.querySelectorAll('[data-flight-detail]')];
  const reportDetails = [...steps.report.querySelectorAll('[data-report-detail]')];
  const placeholder = draft.textContent;
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  let controller;
  let avatarTarget = steps.greeting;
  let scrollFrame;

  function positionAvatar(from, progress = 1) {
    const inset = thread.clientWidth * .04;
    const max = thread.clientHeight - avatar.offsetHeight - inset;
    const y = avatarTarget.offsetTop + avatarTarget.offsetHeight - avatar.offsetHeight - thread.scrollTop;
    const aligned = Math.max(inset, Math.min(max, y));
    const top = from === undefined ? aligned : from + (aligned - from) * progress;
    avatar.style.setProperty('--air-avatar-y', top + 'px');
  }

  function scrollToReply(target, { instant = false } = {}) {
    cancelAnimationFrame(scrollFrame);
    const start = thread.scrollTop;
    const needed = target.offsetTop + target.offsetHeight + thread.clientWidth * .053 - thread.clientHeight;
    const end = Math.min(thread.scrollHeight - thread.clientHeight, Math.max(start, needed));
    if (instant) {
      panel.setAttribute('data-thread-scrolling', '');
      thread.scrollTop = end;
      positionAvatar();
      panel.removeAttribute('data-thread-scrolling');
      return;
    }
    if (end <= start + 1) {
      panel.removeAttribute('data-thread-scrolling');
      positionAvatar();
      return;
    }

    const avatarStart = new DOMMatrixReadOnly(getComputedStyle(avatar).transform).m42;
    panel.setAttribute('data-thread-scrolling', '');
    const started = performance.now();
    const update = now => {
      const elapsed = Math.min(1, (now - started) / 530);
      const progress = 1 - (1 - elapsed) ** 3;
      thread.scrollTop = start + (end - start) * progress;
      positionAvatar(avatarStart, progress);
      if (elapsed < 1) scrollFrame = requestAnimationFrame(update);
      else panel.removeAttribute('data-thread-scrolling');
    };
    scrollFrame = requestAnimationFrame(update);
  }

  function showReportPoster() {
    panel.setAttribute('data-thread-ready', '');
    avatarTarget = steps.report;
    scrollToReply(steps.report, { instant: true });
  }

  const card = panel.closest('.work-object');
  showReportPoster();

  new ResizeObserver(([entry]) => {
    if (!panel.hasAttribute('data-composing')) return;
    const lineHeight = parseFloat(getComputedStyle(draft).lineHeight);
    const growth = Math.max(0, entry.contentRect.height - lineHeight);
    panel.style.setProperty('--air-compose-growth', growth + 'px');
  }).observe(draft);

  new ResizeObserver(() => {
    if (!controller) showReportPoster();
    else if (!panel.hasAttribute('data-thread-scrolling')) positionAvatar();
  }).observe(thread);

  card.addEventListener('workpreviewstart', () => {
    if (reducedMotion.matches || controller) return;
    controller = new AbortController();
    play(controller.signal);
  });
  card.addEventListener('workpreviewend', () => controller?.abort());

  async function play(signal) {
    const animations = [];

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

    async function receiveMessage(message, { label, wait, phase }) {
      panel.dataset.chatPhase = 'thinking';
      thinkingLabel.textContent = label;
      const y = 100 * message.offsetTop / thread.clientWidth;
      thread.style.setProperty('--air-thinking-top', y + 'cqw');
      thinking.hidden = false;
      avatarTarget = thinking;
      scrollToReply(thinking);
      animate(thinking, [{ opacity: 0, translate: '0 .6cqw' }, { opacity: 1, translate: '0' }], { duration: 240 });
      await pause(wait);
      panel.dataset.chatPhase = phase;

      // Expand the reply from the typing bubble's footprint so they read as one surface.
      const copy = message.querySelector('.air-france-message-copy');
      const right = Math.max(0, message.offsetWidth - thinking.offsetWidth);
      const bottom = Math.max(0, message.offsetHeight - thinking.offsetHeight);
      const radius = getComputedStyle(message).borderTopLeftRadius;
      makeVisible(message);
      avatarTarget = message;
      scrollToReply(message);
      animate(message, [
        { clipPath: `inset(0 ${right}px ${bottom}px 0 round ${radius})` },
        { clipPath: `inset(0 round ${radius})` },
      ], { duration: 435 });
      animate(copy, [
        { opacity: 0, translate: '0 .45cqw' }, { opacity: 1, translate: '0' },
      ], { duration: 270, delay: 96, fill: 'backwards' });
      const dissolve = animate(thinking, [{ opacity: 1 }, { opacity: 0 }], { duration: 215, fill: 'forwards' });
      await pause(215);
      thinking.hidden = true;
      dissolve.cancel();
      await pause(230);
    }

    async function composeMessage(message) {
      const copy = message.querySelector('.air-france-message-copy');
      const text = Array.from(copy.childNodes, node =>
        node.nodeName === 'BR' ? '\n' : node.textContent).join('').trim();
      const cadence = [33, 28, 45, 37, 30, 42, 34];
      const pauses = { '\n': 165, ' ': 52, ',': 102 };
      draft.textContent = '';
      panel.setAttribute('data-composing', '');
      for (const [index, character] of Array.from(text).entries()) {
        await pause(pauses[character] ?? cadence[index % cadence.length]);
        draft.textContent += character;
      }

      await pause(245);
      animate(send, [
        { transform: 'scale(1)' },
        { transform: 'scale(.9)', offset: .36 },
        { transform: 'scale(1)' },
      ], { duration: 195 });
      const clearDraft = animate(draft, [
        { opacity: 1 }, { opacity: 0, translate: '0 -.35cqw' },
      ], { duration: 138, fill: 'forwards' });
      await pause(62);
      reveal(message, { from: 'translate(1.05cqw, 3.8cqw) scale(.978)', duration: 430 });
      await pause(76);
      panel.removeAttribute('data-composing');
      panel.style.removeProperty('--air-compose-growth');
      draft.textContent = placeholder;
      clearDraft.cancel();
      animate(draft, [{ opacity: 0 }, { opacity: 1 }], { duration: 185 });
    }

    function presentCard(card, details) {
      makeVisible(card);
      avatarTarget = card;
      scrollToReply(card);
      animate(card, [
        { opacity: 0, transform: 'translateY(2.2cqw) scale(.99)' },
        { opacity: 1, transform: 'none' },
      ], { duration: 460 });
      details.forEach((detail, index) => {
        reveal(detail, { duration: 290, delay: 48 + index * 36 });
      });
    }

    try {
      panel.dataset.chatPhase = 'intro';
      const priorThread = [thread, avatar].map(element => animate(element, [
        { opacity: 1 }, { opacity: 0 },
      ], { duration: 135, fill: 'forwards' }));
      await pause(135);

      makeVisible(steps.greeting);
      panel.setAttribute('data-chat-playing', '');
      panel.setAttribute('data-thread-scrolling', '');
      thread.scrollTop = 0;
      avatarTarget = steps.greeting;
      positionAvatar();
      // Commit the starting position while the avatar is hidden.
      getComputedStyle(avatar).transform;
      panel.removeAttribute('data-thread-scrolling');
      priorThread.forEach(animation => animation.cancel());
      [thread, avatar].forEach(element => animate(element, [
        { opacity: 0 }, { opacity: 1 },
      ], { duration: 240 }));
      await pause(270);

      panel.dataset.chatPhase = 'composing';
      await composeMessage(steps.sent);
      await pause(455);

      await receiveMessage(steps.question, {
        label: 'Checking your flights',
        wait: 1280,
        phase: 'reply',
      });
      await pause(160);

      panel.dataset.chatPhase = 'flight';
      presentCard(steps.flight, flightDetails);
      await pause(1280);

      panel.dataset.chatPhase = 'confirmation';
      const accept = steps.flight.querySelector('.air-france-flight-action');
      animate(accept, [
        { transform: 'scale(1)' },
        { transform: 'scale(.984)', offset: .42, filter: 'brightness(.91)' },
        { transform: 'scale(1)' },
      ], { duration: 230 });
      await pause(128);
      reveal(steps.confirmation, { from: 'translate(.9cqw, 1.55cqw) scale(.985)', duration: 365 });
      scrollToReply(steps.confirmation);
      await pause(510);

      await receiveMessage(steps.tracking, {
        label: 'Opening a baggage report',
        wait: 1460,
        phase: 'tracking-reply',
      });
      await pause(160);
      panel.dataset.chatPhase = 'report';
      presentCard(steps.report, reportDetails);
      await pause(1500);
    } catch (error) {
      if (!signal.aborted) throw error;
    } finally {
      controller = undefined;
      animations.forEach(animation => animation.cancel());
      panel.removeAttribute('data-chat-playing');
      panel.removeAttribute('data-composing');
      panel.style.removeProperty('--air-compose-growth');
      panel.dataset.chatPhase = 'complete';
      panel.querySelectorAll('[data-chat-visible]').forEach(step => step.removeAttribute('data-chat-visible'));
      thinking.hidden = true;
      thread.style.removeProperty('--air-thinking-top');
      draft.textContent = placeholder;
      showReportPoster();
    }
  }
})();
