(() => {
  const openButton = document.getElementById('moonCasesOpen');
  const dialog = document.getElementById('wsCasesFrame');
  const closeButton = document.getElementById('wsCasesFrameClose');
  const frame = document.getElementById('wsCasesFrameIframe');
  if (!openButton || !dialog || !closeButton || !frame) return;

  const casesUrl = 'https://wendellsoares.jor.br/cases';

  function openCasesFrame() {
    if (dialog.open) return;
    frame.src = casesUrl;
    dialog.showModal();
    closeButton.focus({ preventScroll: true });
  }

  function closeCasesFrame() {
    if (dialog.open) dialog.close();
  }

  openButton.addEventListener('click', openCasesFrame);
  closeButton.addEventListener('click', closeCasesFrame);

  dialog.addEventListener('close', () => {
    frame.src = 'about:blank';
    openButton.focus({ preventScroll: true });
  });
})();