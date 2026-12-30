/* YML Digital Solutions — Cookie consent and GA4 (Basic Consent Mode).
   - Loads gtag.js only after analytics consent is granted.
   - Stores a versioned preference in localStorage with a configurable review period.
   - Supports accepting, rejecting, and withdrawing consent from a persistent footer control.
   - Keeps advertising consent parameters denied. */

(() => {
  'use strict';

  const GA_MEASUREMENT_ID = 'G-EGPP5GH6D9';
  const STORAGE_KEY = 'yml_cookie_consent';
  const CONSENT_VERSION = 1;
  const CONSENT_MAX_AGE_DAYS = 180; /* Approximately six months; adjust here if needed. */
  const CONSENT_MAX_AGE_MS = CONSENT_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  const NOTICE_DELAY_MS = 3000;
  const GA_DISABLE_KEY = `ga-disable-${GA_MEASUREMENT_ID}`;
  const GA_SCRIPT_ID = 'yml-ga4-script';

  const panel = document.querySelector('[data-cookie-consent]');
  if (!panel) {
    return;
  }

  const preferencesTriggers = Array.from(document.querySelectorAll('[data-cookie-preferences]'));
  const choiceButtons = Array.from(panel.querySelectorAll('[data-consent-choice]'));
  const closeButton = panel.querySelector('[data-consent-close]');
  const statusElements = Array.from(panel.querySelectorAll('[data-consent-status]'));
  const titleElement = panel.querySelector('.cookie-consent__title');

  let gaLoaded = false;
  let currentPreference = null;
  let panelMode = 'notice';
  let returnFocusTo = null;
  let noticeTimerId = null;

  const cancelScheduledNotice = () => {
    if (noticeTimerId === null) {
      return;
    }
    window.clearTimeout(noticeTimerId);
    noticeTimerId = null;
  };

  const readStoredConsent = () => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }

      const stored = JSON.parse(raw);
      if (!stored || typeof stored !== 'object') {
        return null;
      }
      if (stored.version !== CONSENT_VERSION) {
        return null;
      }
      if (stored.analytics !== 'granted' && stored.analytics !== 'denied') {
        return null;
      }

      const updatedAt = Date.parse(stored.updatedAt);
      if (!Number.isFinite(updatedAt)) {
        return null;
      }
      if (Date.now() - updatedAt > CONSENT_MAX_AGE_MS) {
        return null;
      }

      return stored.analytics;
    } catch (error) {
      return null;
    }
  };

  const persistConsent = (value) => {
    const record = {
      version: CONSENT_VERSION,
      analytics: value,
      updatedAt: new Date().toISOString(),
    };

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
      return true;
    } catch (error) {
      return false;
    }
  };

  const loadAnalytics = () => {
    if (gaLoaded) {
      return;
    }
    gaLoaded = true;
    window[GA_DISABLE_KEY] = false;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };

    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID);

    if (document.getElementById(GA_SCRIPT_ID)) {
      return;
    }

    const script = document.createElement('script');
    script.id = GA_SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
    document.head.appendChild(script);
  };

  const deleteAnalyticsCookies = () => {
    const names = new Set(['_ga']);
    const idSuffix = GA_MEASUREMENT_ID.replace(/^G-/, '');
    names.add(`_ga_${GA_MEASUREMENT_ID}`);
    names.add(`_ga_${idSuffix}`);

    document.cookie.split(';').forEach((cookie) => {
      const name = cookie.split('=')[0].trim();
      if (name === '_ga' || name.startsWith('_ga_')) {
        names.add(name);
      }
    });

    const paths = new Set(['/']);
    const pathname = window.location.pathname || '/';
    const segments = pathname.split('/').filter(Boolean);
    segments.forEach((segment, index) => {
      paths.add(`/${segments.slice(0, index + 1).join('/')}/`);
    });
    const directoryPath = pathname.slice(0, pathname.lastIndexOf('/') + 1);
    if (directoryPath) {
      paths.add(directoryPath);
    }

    const host = window.location.hostname;
    const domains = [null];
    if (host && host !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(host) && !host.includes(':')) {
      domains.push(host, `.${host}`);
    }

    const expiration = 'expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0';
    names.forEach((name) => {
      paths.forEach((path) => {
        domains.forEach((domain) => {
          const domainAttribute = domain ? `; domain=${domain}` : '';
          document.cookie = `${name}=; ${expiration}; path=${path}${domainAttribute}`;
        });
      });
    });
  };

  const applyPreference = (value) => {
    const previousPreference = currentPreference;
    currentPreference = value;
    persistConsent(value);

    if (value === 'granted') {
      window[GA_DISABLE_KEY] = false;
      if (!gaLoaded) {
        loadAnalytics();
      } else if (previousPreference !== 'granted' && typeof window.gtag === 'function') {
        window.gtag('consent', 'update', {
          analytics_storage: 'granted',
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
        });
      }
    } else {
      window[GA_DISABLE_KEY] = true;
      if (gaLoaded && previousPreference !== 'denied' && typeof window.gtag === 'function') {
        window.gtag('consent', 'update', {
          analytics_storage: 'denied',
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
        });
      }
      deleteAnalyticsCookies();
    }
  };

  const syncPanelSpace = () => {
    if (panel.hidden) {
      document.body.classList.remove('cookie-consent-open');
      document.body.style.removeProperty('--consent-panel-space');
      return;
    }

    const panelHeight = Math.ceil(panel.getBoundingClientRect().height);
    document.body.classList.add('cookie-consent-open');
    document.body.style.setProperty('--consent-panel-space', `${panelHeight + 24}px`);
  };

  const setPanelMode = (mode) => {
    panelMode = mode;
    panel.dataset.mode = mode;

    const isPreferences = mode === 'preferences';
    if (closeButton) {
      closeButton.hidden = !isPreferences;
    }

    statusElements.forEach((element) => {
      const matches = isPreferences && element.dataset.consentStatus === currentPreference;
      element.hidden = !matches;
    });
  };

  const showPanel = (mode, trigger = null) => {
    cancelScheduledNotice();
    if (trigger) {
      returnFocusTo = trigger;
    }
    setPanelMode(mode);
    panel.hidden = false;
    syncPanelSpace();

    if ((mode === 'preferences' || trigger) && titleElement) {
      titleElement.focus({ preventScroll: true });
    }
  };

  const scheduleInitialNotice = () => {
    if (currentPreference || !panel.hidden || noticeTimerId !== null) {
      return;
    }
    noticeTimerId = window.setTimeout(() => {
      noticeTimerId = null;
      if (!currentPreference && panel.hidden) {
        showPanel('notice');
      }
    }, NOTICE_DELAY_MS);
  };

  const focusMainContent = () => {
    const main = document.querySelector('main');
    if (!main) {
      return;
    }
    if (!main.hasAttribute('tabindex')) {
      main.setAttribute('tabindex', '-1');
    }
    main.focus({ preventScroll: true });
  };

  const hidePanel = ({ restoreFocus = true } = {}) => {
    if (panel.hidden) {
      return;
    }

    panel.hidden = true;
    syncPanelSpace();

    const focusTarget = returnFocusTo;
    returnFocusTo = null;

    if (!restoreFocus) {
      return;
    }

    if (focusTarget && document.contains(focusTarget)) {
      focusTarget.focus({ preventScroll: true });
    } else {
      focusMainContent();
    }
  };

  choiceButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const choice = button.dataset.consentChoice;
      if (choice !== 'granted' && choice !== 'denied') {
        return;
      }

      applyPreference(choice);
      hidePanel();
    });
  });

  if (closeButton) {
    closeButton.addEventListener('click', () => {
      hidePanel();
    });
  }

  preferencesTriggers.forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      if (currentPreference) {
        showPanel('preferences', trigger);
      } else {
        showPanel('notice', trigger);
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || panel.hidden || panelMode !== 'preferences') {
      return;
    }
    event.preventDefault();
    hidePanel();
  });

  window.addEventListener('resize', syncPanelSpace);

  currentPreference = readStoredConsent();
  if (currentPreference === 'granted') {
    loadAnalytics();
  }

  if (currentPreference) {
    setPanelMode('preferences');
  } else if (document.readyState === 'complete') {
    scheduleInitialNotice();
  } else {
    window.addEventListener('load', scheduleInitialNotice, { once: true });
  }
})();
