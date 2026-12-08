(() => {
  const measurementId = 'G-T9N4GJZYSN';
  const preferenceKey = 'axelwy.analytics-consent.v1';
  const disableKey = 'ga-disable-' + measurementId;
  let enabled = false;

  function readPreference() {
    try { return localStorage.getItem(preferenceKey); }
    catch { return null; }
  }

  function savePreference(value) {
    try { localStorage.setItem(preferenceKey, value); }
    catch { /* The choice still applies on this page. */ }
  }

  function enableAnalytics() {
    if (enabled) return;
    enabled = true;
    window[disableKey] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.append(script);
  }

  function removeAnalyticsCookies() {
    for (const entry of document.cookie.split(';')) {
      const name = entry.trim().split('=')[0];
      if (!/^_ga(?:_[A-Za-z0-9]+)?$/.test(name)) continue;
      for (const domain of ['', '; Domain=axelwy.art', '; Domain=' + location.hostname]) {
        document.cookie = name + '=; Max-Age=0; Path=/' + domain;
      }
    }
  }

  const panel = document.createElement('section');
  panel.className = 'analytics-consent';
  panel.id = 'analytics-consent';
  panel.setAttribute('aria-label', 'Analytics preferences');
  panel.hidden = true;
  panel.innerHTML = '<p>Allow optional Google Analytics cookies to help me understand visits and contact clicks?</p><div><button type="button" data-choice="denied">Decline</button><button type="button" data-choice="granted">Allow analytics</button></div>';
  document.body.append(panel);

  const preferences = document.createElement('button');
  preferences.type = 'button';
  preferences.className = 'analytics-preferences';
  preferences.textContent = 'Analytics preferences';
  preferences.setAttribute('aria-controls', panel.id);
  preferences.setAttribute('aria-expanded', 'false');
  (document.querySelector('footer') || document.body).append(preferences);

  function showPreferences(show) {
    panel.hidden = !show;
    preferences.setAttribute('aria-expanded', String(show));
  }

  preferences.addEventListener('click', () => {
    showPreferences(panel.hidden);
    if (!panel.hidden) panel.querySelector('button').focus();
  });

  panel.addEventListener('click', event => {
    const choice = event.target.closest('button[data-choice]')?.dataset.choice;
    if (!choice) return;
    savePreference(choice);
    showPreferences(false);
    preferences.focus({ preventScroll: true });
    if (choice === 'granted') enableAnalytics();
    else {
      window[disableKey] = true;
      removeAnalyticsCookies();
      if (enabled) location.reload();
    }
  });

  document.addEventListener('click', event => {
    if (!enabled || window[disableKey]) return;
    const link = event.target.closest('a[href]');
    if (!link) return;
    const url = new URL(link.href);
    if (url.protocol === 'mailto:' && url.pathname === 'hey@axelwy.art') {
      window.gtag('event', 'email_click');
    } else if (url.origin === 'https://calendar.notion.so' && url.pathname === '/meet/axel-2f1t285t/design') {
      window.gtag('event', 'booking_link_click');
    } else if (url.origin === location.origin && /^\/work\/[a-z-]+$/.test(url.pathname)) {
      window.gtag('event', 'case_study_click', { case_study: url.pathname.split('/').pop() });
    }
  }, { capture: true });

  const choice = readPreference();
  if (choice === 'granted') enableAnalytics();
  else if (choice !== 'denied') showPreferences(true);
})();
