const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 });
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('.main-nav');
if (menuToggle && mainNav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
  });
  mainNav.querySelectorAll('a:not([data-future-link])').forEach((link) => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Abrir menu');
    });
  });
}

// Os itens do cabeçalho que representam seções futuras permanecem visíveis, sem navegação nesta versão.
document.querySelectorAll('[data-future-link]').forEach((link) => {
  link.addEventListener('click', (event) => event.preventDefault());
});

// Accordion exclusivo: ao abrir um público, os demais são recolhidos.
const audienceDetails = [...document.querySelectorAll('.audience-accordion details')];
audienceDetails.forEach((item) => {
  item.addEventListener('toggle', () => {
    if (item.open) {
      audienceDetails.forEach((other) => {
        if (other !== item) other.open = false;
      });
    }
  });
});

// Selo WS abre uma janela discreta com acesso à landing page completa.
const landingDialog = document.querySelector('#landing-dialog');
const landingTrigger = document.querySelector('.ws-landing-trigger');
const dialogClose = document.querySelector('.dialog-close');
if (landingDialog && landingTrigger) {
  landingTrigger.addEventListener('click', () => {
    if (typeof landingDialog.showModal === 'function') landingDialog.showModal();
  });
}
if (landingDialog && dialogClose) {
  dialogClose.addEventListener('click', () => landingDialog.close());
  landingDialog.addEventListener('click', (event) => {
    if (event.target === landingDialog) landingDialog.close();
  });
}
