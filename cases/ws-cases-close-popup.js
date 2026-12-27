(() => {
  'use strict';

  if (window.__WS_CASES_CLOSE_POPUP__) return;
  window.__WS_CASES_CLOSE_POPUP__ = true;

  const CONTACT_URL = 'https://wendellsoares.jor.br/#contato';
  const ALLOWED_HOSTS = new Set(['wendellsoares.jor.br', 'www.wendellsoares.jor.br']);
  const CASES_PATH = '/cases';

  const style = document.createElement('style');
  style.textContent = `
    .wsc-case-exit-dialog {
      width: min(440px, calc(100vw - 32px));
      max-width: none;
      max-height: calc(100dvh - 32px);
      padding: 0;
      overflow: visible;
      border: 1px solid rgba(247, 198, 91, .42);
      border-radius: 16px;
      background: transparent;
      color: #fff;
      box-shadow: 0 28px 90px rgba(0, 0, 0, .58);
    }
    .wsc-case-exit-dialog::backdrop {
      background: rgba(3, 9, 22, .76);
      backdrop-filter: blur(7px);
      -webkit-backdrop-filter: blur(7px);
    }
    .wsc-case-exit-card {
      position: relative;
      padding: 34px 32px 30px;
      border-radius: inherit;
      background:
        radial-gradient(ellipse at 88% 0%, rgba(30, 200, 240, .16), transparent 48%),
        radial-gradient(ellipse at 0% 100%, rgba(247, 198, 91, .12), transparent 48%),
        linear-gradient(145deg, #102c50 0%, #0b1735 62%, #071026 100%);
      text-align: center;
    }
    .wsc-case-exit-close {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 32px;
      height: 32px;
      display: grid;
      place-items: center;
      border: 1px solid rgba(255,255,255,.2);
      border-radius: 8px;
      background: rgba(255,255,255,.06);
      color: #fff;
      font: 400 22px/1 system-ui, sans-serif;
      cursor: pointer;
    }
    .wsc-case-exit-kicker {
      display: block;
      margin-bottom: 13px;
      color: #f7c65b;
      font: 700 10px/1.3 Inter, system-ui, sans-serif;
      letter-spacing: .16em;
      text-transform: uppercase;
    }
    .wsc-case-exit-title {
      margin: 0;
      color: #fff;
      font: 800 clamp(22px, 4vw, 29px)/1.15 Inter, system-ui, sans-serif;
      letter-spacing: -.035em;
    }
    .wsc-case-exit-copy {
      margin: 10px 0 24px;
      color: rgba(235, 243, 255, .9);
      font: 500 17px/1.45 Inter, system-ui, sans-serif;
    }
    .wsc-case-exit-link {
      display: inline-flex;
      min-height: 46px;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 0 20px;
      border: 1px solid rgba(255,255,255,.28);
      border-radius: 9px;
      background: linear-gradient(135deg, #ffe39a 0%, #f7c65b 55%, #dca63a 100%);
      color: #0b1735 !important;
      font: 800 13px/1 Inter, system-ui, sans-serif;
      text-decoration: none !important;
      box-shadow: 0 10px 26px rgba(247,198,91,.2);
      transition: transform .18s ease, filter .18s ease;
    }
    .wsc-case-exit-link:hover {
      transform: translateY(-2px);
      filter: brightness(1.05);
    }
    @media (max-width: 520px) {
      .wsc-case-exit-card { padding: 32px 22px 24px; }
      .wsc-case-exit-copy { font-size: 15px; margin-bottom: 20px; }
      .wsc-case-exit-link { width: 100%; }
    }
    @media (prefers-reduced-motion: reduce) {
      .wsc-case-exit-link { transition: none; }
    }
  `;
  document.head.appendChild(style);

  const popup = document.createElement('dialog');
  popup.id = 'wsc-case-exit-dialog';
  popup.className = 'wsc-case-exit-dialog';
  popup.setAttribute('aria-labelledby', 'wsc-case-exit-title');
  popup.innerHTML = `
    <div class="wsc-case-exit-card">
      <button class="wsc-case-exit-close" type="button" aria-label="Fechar aviso">×</button>
      <span class="wsc-case-exit-kicker">WS / CASES</span>
      <h2 class="wsc-case-exit-title" id="wsc-case-exit-title">Gostou dos projetos?</h2>
      <p class="wsc-case-exit-copy">Personalize o seu.</p>
      <a class="wsc-case-exit-link" href="${CONTACT_URL}">Personalize o seu projeto <span aria-hidden="true">↗</span></a>
    </div>
  `;
  document.body.appendChild(popup);

  popup.querySelector('.wsc-case-exit-close').addEventListener('click', () => popup.close());
  popup.addEventListener('click', (event) => {
    if (event.target === popup) popup.close();
  });

  function isCasesUrl(rawUrl) {
    if (!rawUrl) return false;
    try {
      const url = new URL(rawUrl, window.location.href);
      const path = url.pathname.replace(/\/+$/, '') || '/';
      return ALLOWED_HOSTS.has(url.hostname.toLowerCase()) && path === CASES_PATH;
    } catch (_) {
      return false;
    }
  }

  // Captura antes que o código da página principal limpe o src do iframe.
  document.addEventListener('close', (event) => {
    const ownerDialog = event.target;
    if (!(ownerDialog instanceof HTMLDialogElement)) return;
    if (ownerDialog === popup) return;

    const frame = ownerDialog.querySelector('iframe');
    if (!frame) return;

    const currentSrc = frame.getAttribute('src') || frame.src;
    if (!isCasesUrl(currentSrc)) return;

    window.setTimeout(() => {
      if (!popup.open) {
        try {
          popup.showModal();
        } catch (_) {
          popup.setAttribute('open', '');
        }
      }
    }, 120);
  }, true);
})();
