
/* WS Hub — Privacidade e consentimento GA4 */
(() => {
  'use strict';

  const script = document.createElement('script');
  script.src = '/shared/analytics.js';

  script.onload = () => {
    const analytics = window.WSAnalytics;
    if (!analytics) return;

    const banner = document.getElementById('privacy-notice');
    const more = document.getElementById('privacy-more');
    const details = document.getElementById('privacy-details');
    const accept = document.getElementById('privacy-ack');
    const reopen = document.getElementById('privacy-reopen');

    if (!banner || !accept) return;

    const paragraph = banner.querySelector('p');

    if (paragraph) {
      paragraph.textContent =
        'Utilizamos cookies opcionais de análise para entender como nosso site é utilizado e melhorar sua experiência. Você pode aceitar ou recusar sem perder acesso ao conteúdo.';
    }

    accept.textContent = 'Aceitar análise';

    const reject = document.createElement('button');
    reject.type = 'button';
    reject.id = 'privacy-reject';
    reject.className = 'privacy-more';
    reject.textContent = 'Recusar';
    accept.before(reject);

    if (details) {
      details.appendChild(document.createTextNode(
        ' Quando autorizado, utilizamos o Google Analytics para medir acessos e interações. Não ativamos recursos de publicidade. Você pode alterar sua escolha a qualquer momento.'
      ));
    }

    banner.hidden = analytics.status() !== null;

    accept.addEventListener('click', () => {
      analytics.accept();
      banner.hidden = true;
    });

    reject.addEventListener('click', () => {
      analytics.reject();
      banner.hidden = true;
    });

    more?.addEventListener('click', () => {
      if (!details) return;

      details.hidden = !details.hidden;
      more.setAttribute(
        'aria-expanded',
        String(!details.hidden)
      );
    });

    reopen?.addEventListener('click', () => {
      banner.hidden = false;
      accept.focus();
    });
  };

  document.head.appendChild(script);
})();
