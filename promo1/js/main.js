(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Entradas alternadas e repetidas ao percorrer a página.
  const revealItems = [...document.querySelectorAll('.reveal')];
  const directions = ['from-left', 'from-right', 'from-bottom', 'from-top', 'scale-in'];

  revealItems.forEach((item, index) => {
    const requested = item.dataset.direction;
    if (requested === 'left') item.classList.add('from-left');
    else if (requested === 'right') item.classList.add('from-right');
    else item.classList.add(directions[index % directions.length]);
  });

  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('is-visible');
        else entry.target.classList.remove('is-visible');
      });
    }, { threshold: 0.08, rootMargin: '-6% 0px -6% 0px' });

    revealItems.forEach(item => revealObserver.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add('is-visible'));
  }

  // Cards: somente um aberto por vez; clicar novamente fecha o mesmo card.
  const flipCards = [...document.querySelectorAll('.flip-card')];

  flipCards.forEach(card => {
    card.addEventListener('click', () => {
      const shouldOpen = !card.classList.contains('is-open');

      flipCards.forEach(other => {
        other.classList.remove('is-open');
        other.setAttribute('aria-expanded', 'false');
        const title = other.querySelector('.flip-front strong')?.textContent || 'Card';
        other.setAttribute('aria-label', title + '. Toque para saber mais.');
        other.querySelector('.flip-front')?.setAttribute('aria-hidden', 'false');
        other.querySelector('.flip-back')?.setAttribute('aria-hidden', 'true');
      });

      if (shouldOpen) {
        card.classList.add('is-open');
        card.setAttribute('aria-expanded', 'true');
        const title = card.querySelector('.flip-front strong')?.textContent || 'Card';
        card.setAttribute('aria-label', title + '. Toque para voltar.');
        card.querySelector('.flip-front')?.setAttribute('aria-hidden', 'true');
        card.querySelector('.flip-back')?.setAttribute('aria-hidden', 'false');
      }
    });
  });

  // WhatsApp flutuante: desaparece enquanto a página rola e retorna ao parar.
  const floatingWhatsApp = document.querySelector('.whatsapp-float');

  if (floatingWhatsApp) {
    let scrollStopTimer = null;

    window.addEventListener('scroll', () => {
      floatingWhatsApp.classList.add('is-scrolling');
      window.clearTimeout(scrollStopTimer);

      scrollStopTimer = window.setTimeout(() => {
        floatingWhatsApp.classList.remove('is-scrolling');
      }, 260);
    }, { passive: true });
  }
})();
