/* Campanha de indicação Bunker — página /musicos/ */
(() => {
  'use strict';

  const PARAM_NAME = 'origem';
  const CAMPAIGN_NAME = 'bunker';
  const STORAGE = {
    active: 'ws_bunker_referral_active',
    welcomeSeen: 'ws_bunker_welcome_seen',
    couponSeen: 'ws_bunker_coupon_seen',
    redeemed: 'ws_bunker_coupon_redeemed'
  };
  const WHATSAPP_NUMBER = '5531983073854';
  const WHATSAPP_MESSAGE = 'Sou indicação do Bunker. E tenho interesse no site e no brinde. Podemos conversar?';

  const store = {
    get(key) {
      try { return window.sessionStorage.getItem(key); }
      catch (_) { return null; }
    },
    set(key, value) {
      try { window.sessionStorage.setItem(key, value); }
      catch (_) { /* A campanha continua funcionando sem armazenamento. */ }
    }
  };

  const params = new URLSearchParams(window.location.search);
  const cameFromBunker = (params.get(PARAM_NAME) || '').trim().toLowerCase() === CAMPAIGN_NAME;
  if (cameFromBunker) store.set(STORAGE.active, '1');

  const campaignIsActive = cameFromBunker || store.get(STORAGE.active) === '1';
  if (!campaignIsActive) return;

  const markup = `
    <div class="ws-bunker-overlay" id="ws-bunker-overlay" hidden>
      <section class="ws-bunker-dialog" id="ws-bunker-welcome" role="dialog" aria-modal="true" aria-labelledby="ws-bunker-welcome-title" aria-describedby="ws-bunker-welcome-copy" hidden>
        <button class="ws-bunker-close" type="button" data-ws-bunker-close aria-label="Fechar aviso">×</button>
        <p class="ws-bunker-kicker"><span></span> INDICAÇÃO ESPECIAL · BUNKER</p>
        <h2 id="ws-bunker-welcome-title">Você veio da melhor indicação.</h2>
        <p id="ws-bunker-welcome-copy">Antes de decidir, lembre-se de informar o código <strong>BUNKER</strong> e você terá um brinde extra à sua escolha. Para garantir, basta chegar ao final da página.</p>
        <button class="ws-bunker-primary" type="button" data-ws-bunker-continue>Continuar conhecendo <span aria-hidden="true">↗</span></button>
        <p class="ws-bunker-footnote">Sua indicação será reconhecida nesta visita.</p>
      </section>

      <section class="ws-bunker-dialog" id="ws-bunker-coupon" role="dialog" aria-modal="true" aria-labelledby="ws-bunker-coupon-title" aria-describedby="ws-bunker-coupon-copy" hidden>
        <button class="ws-bunker-close" type="button" data-ws-bunker-close aria-label="Fechar cupom">×</button>
        <p class="ws-bunker-kicker"><span></span> SUA INDICAÇÃO BUNKER</p>
        <h2 id="ws-bunker-coupon-title">Seu brinde começa aqui.</h2>
        <p id="ws-bunker-coupon-copy">Digite o código que estava no cartaz para confirmar sua indicação e continuar a conversa pelo WhatsApp.</p>
        <form class="ws-bunker-form" id="ws-bunker-form" novalidate>
          <label for="ws-bunker-code">Seu cupom</label>
          <input id="ws-bunker-code" name="cupom" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" placeholder="Digite seu cupom" aria-describedby="ws-bunker-error" required>
          <p class="ws-bunker-error" id="ws-bunker-error" role="alert" aria-live="polite"></p>
          <button class="ws-bunker-primary" type="submit">Seguir para o WhatsApp <span aria-hidden="true">↗</span></button>
        </form>
        <p class="ws-bunker-footnote">Código de indicação: BUNKER</p>
      </section>
    </div>
    <button class="ws-bunker-reopen" id="ws-bunker-reopen" type="button" hidden>✦ Cupom Bunker</button>
  `;

  document.body.insertAdjacentHTML('beforeend', markup);

  const overlay = document.getElementById('ws-bunker-overlay');
  const welcomeDialog = document.getElementById('ws-bunker-welcome');
  const couponDialog = document.getElementById('ws-bunker-coupon');
  const reopenButton = document.getElementById('ws-bunker-reopen');
  const couponForm = document.getElementById('ws-bunker-form');
  const couponInput = document.getElementById('ws-bunker-code');
  const couponError = document.getElementById('ws-bunker-error');
  let activeDialog = null;
  let lastFocusedElement = null;
  let welcomeDismissed = store.get(STORAGE.welcomeSeen) === '1';
  let couponWasShown = store.get(STORAGE.couponSeen) === '1';

  function showReopenButton() {
    if (store.get(STORAGE.redeemed) !== '1') reopenButton.hidden = false;
  }

  function openDialog(dialog) {
    if (!dialog) return;
    lastFocusedElement = document.activeElement;
    welcomeDialog.hidden = dialog !== welcomeDialog;
    couponDialog.hidden = dialog !== couponDialog;
    activeDialog = dialog;
    overlay.hidden = false;
    document.body.classList.add('ws-bunker-lock');
    window.setTimeout(() => {
      const firstControl = dialog.querySelector('input, button');
      if (firstControl) firstControl.focus();
    }, 40);
  }

  function closeDialog() {
    if (overlay.hidden) return;
    const wasCoupon = activeDialog === couponDialog;
    const wasWelcome = activeDialog === welcomeDialog;
    overlay.hidden = true;
    welcomeDialog.hidden = true;
    couponDialog.hidden = true;
    document.body.classList.remove('ws-bunker-lock');
    activeDialog = null;
    if (wasWelcome) {
      welcomeDismissed = true;
      store.set(STORAGE.welcomeSeen, '1');
    }
    if (wasCoupon) showReopenButton();
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') lastFocusedElement.focus();
    if (wasWelcome) window.setTimeout(checkPageEnd, 0);
  }

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay || event.target.closest('[data-ws-bunker-close]')) closeDialog();
  });

  welcomeDialog.querySelector('[data-ws-bunker-continue]').addEventListener('click', () => {
    welcomeDismissed = true;
    store.set(STORAGE.welcomeSeen, '1');
    closeDialog();
    checkPageEnd();
  });

  document.addEventListener('keydown', (event) => {
    if (!activeDialog) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeDialog();
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = Array.from(activeDialog.querySelectorAll('button:not([disabled]), input:not([disabled])'));
    if (!controls.length) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  function isNearPageEnd() {
    const root = document.documentElement;
    const threshold = Math.max(140, window.innerHeight * 0.1);
    return window.scrollY + window.innerHeight >= root.scrollHeight - threshold;
  }

  function checkPageEnd() {
    if (!welcomeDismissed || couponWasShown || activeDialog || !isNearPageEnd()) return;
    couponWasShown = true;
    store.set(STORAGE.couponSeen, '1');
    reopenButton.hidden = true;
    openDialog(couponDialog);
  }

  window.addEventListener('scroll', checkPageEnd, { passive: true });
  window.addEventListener('resize', checkPageEnd);
  window.addEventListener('load', checkPageEnd, { once: true });

  reopenButton.addEventListener('click', () => {
    couponError.textContent = '';
    openDialog(couponDialog);
  });

  couponInput.addEventListener('input', () => {
    if (couponError.textContent) couponError.textContent = '';
  });

  couponForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const enteredCode = couponInput.value.trim().toUpperCase();
    if (enteredCode !== 'BUNKER') {
      couponError.textContent = 'Esse cupom não confere. Verifique o código informado no cartaz.';
      couponInput.setAttribute('aria-invalid', 'true');
      couponInput.focus();
      return;
    }
    couponInput.removeAttribute('aria-invalid');
    couponError.textContent = '';
    store.set(STORAGE.redeemed, '1');
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;
    window.location.assign(whatsappUrl);
  });

  if (couponWasShown && store.get(STORAGE.redeemed) !== '1') showReopenButton();

  if (!welcomeDismissed) {
    store.set(STORAGE.welcomeSeen, '1');
    window.setTimeout(() => {
      openDialog(welcomeDialog);
    }, 450);
  }
})();
