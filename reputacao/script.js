/* Funções locais da landing: o menu e a privacidade continuam no JS global. */
(() => {
  'use strict';
  const dialog = document.getElementById('rep-image-dialog');
  const opener = document.querySelector('[data-open-case-image]');
  const closer = document.querySelector('[data-close-case-image]');
  if (dialog && opener && closer && typeof dialog.showModal === 'function') {
    opener.addEventListener('click', () => { if (!dialog.open) dialog.showModal(); });
    closer.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => opener.focus());
  }
  const form = document.getElementById('rep-contact-form');
  const status = document.getElementById('rep-form-status');
  if (!form || !status || !window.fetch) return;
  form.addEventListener('submit', async e => {
    if (!form.reportValidity()) return;
    e.preventDefault();
    const button = form.querySelector('[type=submit]');
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = 'Enviando solicitação…';
    try {
      const response = await fetch(form.action, {method: 'POST', body: new FormData(form), headers: {'Accept':'application/json'}});
      if (!response.ok) throw new Error('Falha de envio');
      form.reset();
      status.textContent = 'Solicitação enviada. Obrigado pelo contato.';
    } catch (e) {
      status.textContent = 'Não foi possível enviar. Confira sua conexão e tente novamente.';
    } finally { button.disabled = false; }
  });
})();



/* Giro dos cards: clique para revelar o texto e novo clique para retornar. */
(() => {
  const cards = document.querySelectorAll('.ws-reputation-page main .rep-flip-card');
  cards.forEach(card => {
    const front = card.querySelector('.rep-flip-front');
    const back = card.querySelector('.rep-flip-back');
    const title = card.querySelector('.rep-flip-title')?.textContent.trim() || 'Card';
    if (!front || !back) return;

    const setFlipped = flipped => {
      card.classList.toggle('is-flipped', flipped);
      card.setAttribute('aria-expanded', String(flipped));
      card.setAttribute('aria-label', `${title}. ${flipped ? 'Voltar ao título.' : 'Mostrar explicação.'}`);
      front.setAttribute('aria-hidden', String(flipped));
      back.setAttribute('aria-hidden', String(!flipped));
    };

    setFlipped(false);
    card.addEventListener('click', () => setFlipped(!card.classList.contains('is-flipped')));
  });
})();

/* Entradas ao rolar, independentes do script da home. */
(() => {
  const page = document.querySelector('.ws-reputation-page');
  if (!page || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = [...page.querySelectorAll('main .rep-section-intro, main .rep-case-heading, main .rep-context-card, main .rep-audience-layout > *, main .rep-front-card, main .rep-option-card, main .rep-method-grid > article, main .rep-case-layout > *, main .rep-limits-layout > *, main .rep-law-card, main .rep-faq-layout > *, main .rep-contact-layout > *')];
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({target, isIntersecting}) => {
      if (!isIntersecting) return;
      target.classList.add('rep-visible');
      observer.unobserve(target);
    });
  }, {threshold: .06});
  targets.forEach((el, i) => {
    el.classList.add('rep-reveal');
    if (el.parentElement.matches('.rep-case-layout,.rep-limits-layout,.rep-faq-layout,.rep-contact-layout,.rep-audience-layout,.rep-fronts-grid')) el.dataset.repMotion = el === el.parentElement.firstElementChild ? 'left' : 'right';
    el.style.transitionDelay = `${Math.min([...el.parentElement.children].indexOf(el), 3) * 75}ms`;
    observer.observe(el);
  });
  page.classList.add('rep-motion-ready');
  document.addEventListener('focusin', event => {
    event.target.closest('.rep-reveal')?.classList.add('rep-visible');
  });
})();
