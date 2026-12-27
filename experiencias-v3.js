(() => {
  const device = document.querySelector('[data-retro-device]');
  if (!device) return;

  const start = device.querySelector('[data-retro-start]');
  const menu = device.querySelector('[data-retro-menu]');
  if (!start || !menu) return;

  start.addEventListener('click', () => {
    device.classList.add('is-menu');
    start.hidden = true;
    menu.hidden = false;
    const firstOption = menu.querySelector('[data-experience-open]');
    if (firstOption) firstOption.focus({ preventScroll: true });
  });
})();