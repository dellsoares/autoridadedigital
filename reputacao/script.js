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
