
/* WS Analytics — Google Analytics 4 */
(() => {
  'use strict';

  const ID = 'G-JK7BDEG0QK';
  const KEY = 'ws_analytics_consent_v1';

  if (window.WSAnalytics) return;

  // Restringe o monitoramento às páginas públicas.
  if (/^\/wshub\/(admin|aluno|certificado|inscricao|convite|lab)(\/|$)/i.test(location.pathname)) return;

  if (location.hostname !== 'wendellsoares.jor.br') return;

  let loaded = false;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };

  window['ga-disable-' + ID] = true;

  function getConsent() {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  }

  function loadAnalytics() {
    if (loaded) return;

    loaded = true;
    window['ga-disable-' + ID] = false;

    gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });

    gtag('consent', 'update', {
      analytics_storage: 'granted'
    });

    gtag('js', new Date());

    gtag('config', ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname
    });

    const script = document.createElement('script');
    script.async = true;
    script.src =
      'https://www.googletagmanager.com/gtag/js?id=' + ID;

    document.head.appendChild(script);
  }

  function setConsent(accepted) {
    try {
      localStorage.setItem(
        KEY,
        accepted ? 'granted' : 'denied'
      );
    } catch {}

    if (accepted) {
      window['ga-disable-' + ID] = false;

      if (loaded) {
        gtag('consent', 'update', {
          analytics_storage: 'granted'
        });
      } else {
        loadAnalytics();
      }
    } else {
      window['ga-disable-' + ID] = true;

      if (loaded) {
        gtag('consent', 'update', {
          analytics_storage: 'denied'
        });
      }

      document.cookie.split(';').forEach(cookie => {
        const name = cookie.split('=')[0].trim();

        if (/^_ga(?:_|$)/.test(name)) {
          document.cookie =
            name + '=; Max-Age=0; path=/';
          document.cookie =
            name + '=; Max-Age=0; path=/; domain=.wendellsoares.jor.br';
        }
      });
    }
  }

  window.WSAnalytics = {
    accept: () => setConsent(true),
    reject: () => setConsent(false),
    status: getConsent,

    event(name, parameters = {}) {
      if (loaded && getConsent() === 'granted') {
        gtag('event', name, parameters);
      }
    }
  };

  if (getConsent() === 'granted') {
    loadAnalytics();
  }
})();
