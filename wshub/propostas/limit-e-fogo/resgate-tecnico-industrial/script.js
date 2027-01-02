(() => {
  document.documentElement.classList.add('js');
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#main-nav');
  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!open));
      menuButton.setAttribute('aria-label', open ? 'Abrir menu' : 'Fechar menu');
      nav.classList.toggle('is-open', !open);
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Abrir menu');
    }));
  }

  const revealItems = Array.from(document.querySelectorAll('.reveal'));
  const motionVariants = ['up', 'left', 'scale', 'right', 'soft'];
  revealItems.forEach((item, index) => {
    if (!item.dataset.motion) {
      if (item.classList.contains('hero-copy')) item.dataset.motion = 'left';
      else if (item.classList.contains('hero-visual')) item.dataset.motion = 'scale';
      else item.dataset.motion = motionVariants[(index * 3 + Math.floor(index / 4)) % motionVariants.length];
    }
    item.style.transitionDelay = `${(index % 3) * 65}ms`;
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add('is-visible'));
  }

  // Linha do tempo: acende e preenche a trilha quando a seção entra na área visível.
  const timeline = document.querySelector('#process-timeline');
  if (timeline && 'IntersectionObserver' in window) {
    const timelineObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          timeline.classList.add('is-active');
          timelineObserver.unobserve(timeline);
        }
      });
    }, { threshold: 0.25 });
    timelineObserver.observe(timeline);
  } else if (timeline) {
    timeline.classList.add('is-active');
  }

  // O botão flutuante fica recolhido durante a rolagem e retorna quando a página para.
  const floatingWhatsApp = document.querySelector('.floating-whatsapp');
  let scrollStopTimer;
  window.addEventListener('scroll', () => {
    if (!floatingWhatsApp) return;
    floatingWhatsApp.classList.add('is-scrolling');
    window.clearTimeout(scrollStopTimer);
    scrollStopTimer = window.setTimeout(() => {
      floatingWhatsApp.classList.remove('is-scrolling');
    }, 280);
  }, { passive: true });

  // Cards flipáveis: apenas um permanece aberto por vez.
  const topicCards = Array.from(document.querySelectorAll('.topic-card'));
  topicCards.forEach(card => {
    card.addEventListener('click', () => {
      const wasOpen = card.classList.contains('is-open');
      topicCards.forEach(other => {
        other.classList.remove('is-open');
        other.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        card.classList.add('is-open');
        card.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // Galeria horizontal com navegação e indicador de progresso.
  const gallery = document.querySelector('#gallery-track');
  const progress = document.querySelector('#gallery-progress');
  const prev = document.querySelector('[data-gallery-prev]');
  const next = document.querySelector('[data-gallery-next]');
  const updateProgress = () => {
    if (!gallery || !progress) return;
    const max = gallery.scrollWidth - gallery.clientWidth;
    const ratio = max > 0 ? gallery.scrollLeft / max : 0;
    const visibleRatio = gallery.clientWidth / gallery.scrollWidth;
    progress.style.width = `${Math.max(visibleRatio * 100, Math.min(100, visibleRatio * 100 + ratio * (100 - visibleRatio * 100)))}%`;
  };
  if (gallery) {
    prev?.addEventListener('click', () => gallery.scrollBy({ left: -gallery.clientWidth * 0.78, behavior: 'smooth' }));
    next?.addEventListener('click', () => gallery.scrollBy({ left: gallery.clientWidth * 0.78, behavior: 'smooth' }));
    gallery.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();
  }

  // Formulário leve: prepara uma mensagem e continua no WhatsApp, sem armazenar dados no site.
  const form = document.querySelector('#quote-form');
  const feedback = document.querySelector('#form-feedback');
  form?.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const company = String(data.get('company') || '').trim();
    const city = String(data.get('city') || '').trim();
    const people = String(data.get('people') || '').trim();
    const message = String(data.get('message') || '').trim();
    if (!name || !company || !city) {
      if (feedback) feedback.textContent = 'Preencha seu nome, empresa e cidade para continuar.';
      return;
    }
    const lines = [
      'Olá! Vim do seu site da Limit é Fogo e gostaria de solicitar uma proposta para o treinamento de Resgate Técnico Industrial.',
      '', `Nome: ${name}`, `Empresa: ${company}`, `Cidade: ${city}`,
      people ? `Participantes: ${people}` : '',
      message ? `Necessidade: ${message}` : ''
    ].filter(Boolean);
    const url = `https://wa.me/5531988310690?text=${encodeURIComponent(lines.join('\n'))}`;
    if (feedback) feedback.textContent = 'Abrindo o WhatsApp com os dados preenchidos…';
    window.open(url, '_blank', 'noopener,noreferrer');
  });

  const year = document.querySelector('#current-year');
  if (year) year.textContent = new Date().getFullYear();
})();
