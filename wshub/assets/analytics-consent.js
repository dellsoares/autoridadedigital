
/* WS Hub — Consentimento compartilhado GA4 */
(() => {
  'use strict';

  if (window.WSHubConsent) return;
  window.WSHubConsent = true;

  const path = location.pathname.replace(/index\.html$/, '');

  if (!['/wshub/', '/wshub/cursos/'].includes(path)) return;

  function init() {
    const analytics = window.WSAnalytics;
    if (!analytics) return;

    const style = document.createElement('style');

    style.textContent = `
      #ws-consent {
        position: fixed;
        bottom: 16px;
        left: 16px;
        z-index: 9999;
        width: min(350px, calc(100vw - 32px));
        box-sizing: border-box;
        padding: 18px;
        background: #061a34;
        color: #f5f8ff;
        border: 1px solid #cba753;
        border-radius: 14px;
        box-shadow: 0 8px 32px #0005;
        font-family: inherit;
        font-size: 13px;
        line-height: 1.6;
      }

      #ws-consent[hidden] {
        display: none !important;
      }

      #ws-consent strong {
        color: #ffcf70;
        font-size: 15px;
      }

      #ws-consent p {
        margin: 10px 0 14px;
        color: #d5e4f2;
      }

      .ws-consent-actions {
        display: flex;
        gap: 8px;
      }

      #ws-consent button {
        flex: 1;
        padding: 10px;
        border: 1px solid #cba753;
        border-radius: 8px;
        cursor: pointer;
        font: inherit;
        font-weight: 600;
      }

      #ws-consent-accept {
        background: #ffcf70;
        color: #061a34;
      }

      #ws-consent-reject {
        background: transparent;
        color: #f5f8ff;
      }

      #ws-consent-settings {
        display: block;
        margin: 12px auto;
        padding: 4px 8px;
        background: transparent;
        border: 0;
        color: inherit;
        font: inherit;
        font-size: 12px;
        text-decoration: underline;
        cursor: pointer;
      }

      #ws-consent button:focus-visible,
      #ws-consent-settings:focus-visible {
        outline: 2px solid #ffcf70;
        outline-offset: 3px;
      }
    `;

    document.head.appendChild(style);

    const banner = document.createElement('section');

    banner.id = 'ws-consent';
    banner.setAttribute('aria-label', 'Privacidade e cookies');

    banner.innerHTML = `
      <strong>Privacidade e cookies</strong>
      <p>
        Utilizamos cookies opcionais do Google Analytics
        para entender como o WS Hub é utilizado e melhorar
        sua experiência. Você pode recusar sem perder
        acesso ao conteúdo.
      </p>
      <div class="ws-consent-actions">
        <button type="button" id="ws-consent-reject">
          Recusar
        </button>
        <button type="button" id="ws-consent-accept">
          Aceitar análise
        </button>
      </div>
    `;

    banner.hidden = analytics.status() !== null;

    document.body.appendChild(banner);

    const settings = document.createElement('button');

    settings.type = 'button';
    settings.id = 'ws-consent-settings';
    settings.textContent = 'Privacidade e cookies';

    const footer = document.querySelector('footer');

    (footer || document.body).appendChild(settings);

    banner.querySelector('#ws-consent-accept')
      .addEventListener('click', () => {
        analytics.accept();
        banner.hidden = true;
        settings.focus();
      });

    banner.querySelector('#ws-consent-reject')
      .addEventListener('click', () => {
        analytics.reject();
        banner.hidden = true;
        settings.focus();
      });

    settings.addEventListener('click', () => {
      banner.hidden = false;
      banner.querySelector('#ws-consent-reject').focus();
    });
  }

  function start() {
    if (window.WSAnalytics) {
      init();
      return;
    }

    const script = document.createElement('script');
    script.src = '/shared/analytics.js';
    script.onload = init;
    document.head.appendChild(script);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, {
      once: true
    });
  } else {
    start();
  }
})();
