(() => {
  const measurementId = 'G-T9N4GJZYSN';
  const disableKey = 'ga-disable-' + measurementId;
  const ownerKey = 'axelwy.analytics-off.v1';
  const consentKey = 'axelwy.analytics-consent.v1';
  const page = new URL(location.href);
  const preference = page.searchParams.get('analytics');
  const production = ['www.axelwy.art', 'axelwy.art'].includes(page.hostname);
  const preview = page.hostname.endsWith('.vercel.app');
  let ownerExcluded = preference === 'off';

  function readPreference(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  if (preference === 'off' || preference === 'on') {
    try {
      if (preference === 'off') localStorage.setItem(ownerKey, 'true');
      else localStorage.removeItem(ownerKey);
      page.searchParams.delete('analytics');
      history.replaceState(history.state, '', page.href);
    } catch { /* The off link still covers this visit when storage is unavailable. */ }
  }

  ownerExcluded ||= readPreference(ownerKey) === 'true';
  const isOwnerExcluded = () => ownerExcluded || readPreference(ownerKey) === 'true';
  const googleDisabled = () => isOwnerExcluded() || readPreference(consentKey) === 'denied';
  window[disableKey] = googleDisabled();

  if (isOwnerExcluded() || (!production && !preview)) return;

  window.addEventListener('storage', event => {
    if (event.key === ownerKey || event.key === consentKey || event.key === null) {
      window[disableKey] = googleDisabled();
    }
  });

  function loadScript(src) {
    const script = document.createElement('script');
    script.async = true;
    script.src = src;
    document.head.append(script);
  }

  window.va ||= function () { (window.vaq ||= []).push(arguments); };
  window.va('beforeSend', event => isOwnerExcluded() ? null : event);
  loadScript('/_vercel/insights/script.js');

  if (googleDisabled()) return;

  window.dataLayer ||= [];
  window.gtag ||= function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  });
  // GA4 attributes the session from these keys on page_location. Everything else stays off the hit.
  const campaignKeys = new Set([
    'utm_id',
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_source_platform',
    'utm_term',
    'utm_content',
    'utm_creative_format',
    'utm_marketing_tactic',
    'gclid',
    'gclsrc',
    'dclid',
    'gbraid',
    'wbraid',
    'gad_source',
    'srsltid'
  ]);

  function campaignLocation() {
    const kept = new URLSearchParams();
    for (const [key, value] of new URL(location.href).searchParams) {
      const name = key.toLowerCase();
      if (value && campaignKeys.has(name) && !kept.has(name)) kept.append(name, value);
    }
    const query = kept.toString();
    return location.origin + location.pathname + (query ? '?' + query : '');
  }

  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: campaignLocation()
  });

  // Preview interactions stay inspectable in the local queue without reaching GA4.
  if (production) loadScript('https://www.googletagmanager.com/gtag/js?id=' + measurementId);

  function track(name, parameters = {}) {
    if (window[disableKey] || googleDisabled()) return;
    window.gtag('event', name, { page_path: location.pathname, ...parameters });
  }

  function caseSlug(path) {
    return path.match(/^\/work\/([a-z-]+)(?:\.html)?\/?$/)?.[1];
  }

  function trackCase(event, path, presentation) {
    const name = caseSlug(path);
    if (name) track(event, { case_study: name, presentation });
  }

  window.portfolioAnalytics = { trackCase };
  trackCase('case_study_view', location.pathname, 'page');

  const locations = [
    ['.work-carousel', 'featured_projects'],
    ['.site-menu', 'site_menu'],
    ['.experience-pagination', 'case_pagination'],
    ['.experience-contact', 'case_contact'],
    ['.experience-article', 'case_study'],
    ['.identity', 'home_intro'],
    ['[aria-labelledby="work-heading"]', 'work_list'],
    ['[aria-labelledby="clients-heading"]', 'clients'],
    ['[aria-labelledby="elsewhere-heading"]', 'elsewhere'],
    ['.about-page', 'about'],
    ['.services-page', 'services'],
    ['.about', 'home_about'],
    ['footer', 'footer']
  ];
  const networks = {
    'x.com': 'x', 'twitter.com': 'x', 'instagram.com': 'instagram', 'linkedin.com': 'linkedin'
  };

  function placement(element) {
    return locations.find(([selector]) => element.closest(selector))?.[1] || 'page';
  }

  function trackLink(link) {
    const url = new URL(link.href);
    const context = { placement: placement(link) };

    if (url.protocol === 'mailto:') {
      track('email_click', context);
    } else if (url.hostname === 'calendar.notion.so' && url.pathname.startsWith('/meet/')) {
      track('booking_link_click', context);
    } else if (url.origin === location.origin) {
      const name = caseSlug(url.pathname);
      if (name) {
        const project = link.dataset.analyticsProject;
        track('case_study_click', { ...context, case_study: name, ...(project && { project }) });
      } else if (link.matches('.avatar-link, .about-more, .entry-available')) {
        track('cta_click', { ...context, destination: url.pathname });
      } else if (url.pathname !== location.pathname || link.matches('.site-menu a, .experience-back')) {
        track('navigation_click', { ...context, destination: url.pathname });
      }
    } else if (url.protocol === 'https:' || url.protocol === 'http:') {
      const domain = url.hostname.replace(/^www\./, '');
      const network = link.relList.contains('me') && networks[domain];
      if (network) track('social_click', { ...context, network });
      else track('outbound_click', {
        ...context,
        link_domain: domain,
        link_type: link.matches('.collaborator-link') ? 'collaborator' : 'external'
      });
    }
  }

  function trackControl(button) {
    const context = { placement: placement(button) };
    if (button.matches('.visual-trigger')) {
      track('gallery_open', context);
    } else if (button.matches('.site-menu-toggle')) {
      track('menu_toggle', { ...context, state: button.getAttribute('aria-expanded') === 'true' ? 'open' : 'closed' });
    } else if (button.matches('.about-orbit-toggle, .footer-wave')) {
      track('animation_toggle', {
        ...context, animation_name: button.matches('.footer-wave') ? 'footer_wave' : 'photo_orbit'
      });
    }
  }

  function handleActivation(event) {
    if (!(event.target instanceof Element) || (event.type === 'auxclick' && event.button !== 1)) return;
    const link = event.target.closest('a[href]');
    if (link) trackLink(link);
    else if (event.type === 'click') {
      const button = event.target.closest('button');
      if (button) trackControl(button);
    }
  }

  // Bubbled clicks exclude releases that the carousel has suppressed after a drag.
  document.addEventListener('click', handleActivation);
  document.addEventListener('auxclick', handleActivation);

  const carousel = document.querySelector('.work-carousel-track');
  if (carousel) {
    carousel.addEventListener('scroll', () => track('carousel_browse'), { passive: true, once: true });
    const previewed = new Set();
    carousel.addEventListener('workpreviewstart', event => {
      if (event.detail?.autoplay) return;
      const project = event.target.dataset.analyticsProject;
      if (!project || previewed.has(project)) return;
      previewed.add(project);
      track('carousel_preview', { project });
    }, true);
  }
})();
