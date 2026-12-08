(() => {
  const measurementId = 'G-T9N4GJZYSN';
  const disableKey = 'ga-disable-' + measurementId;

  // Honor declines recorded by the previous analytics prompt.
  try {
    if (localStorage.getItem('axelwy.analytics-consent.v1') === 'denied') return;
  } catch { /* Storage access is optional. */ }

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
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

  document.addEventListener('click', event => {
    if (window[disableKey]) return;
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

})();
