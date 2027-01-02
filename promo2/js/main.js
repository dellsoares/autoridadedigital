(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reveals entram de lados alternados e reaparecem quando a página é percorrida.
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

  // Flip cards: apenas um aberto por vez; clicar no mesmo fecha o card.
  const flipCards = [...document.querySelectorAll('.flip-card')];
  flipCards.forEach(card => {
    card.addEventListener('click', () => {
      const shouldOpen = !card.classList.contains('is-open');

      flipCards.forEach(other => {
        other.classList.remove('is-open');
        other.setAttribute('aria-expanded', 'false');
        other.setAttribute('aria-label', other.querySelector('.flip-front strong')?.textContent + '. Toque para saber mais.');
        const front = other.querySelector('.flip-front');
        const back = other.querySelector('.flip-back');
        if (front) front.setAttribute('aria-hidden', 'false');
        if (back) back.setAttribute('aria-hidden', 'true');
      });

      if (shouldOpen) {
        card.classList.add('is-open');
        card.setAttribute('aria-expanded', 'true');
        card.setAttribute('aria-label', card.querySelector('.flip-front strong')?.textContent + '. Toque para voltar.');
        const front = card.querySelector('.flip-front');
        const back = card.querySelector('.flip-back');
        if (front) front.setAttribute('aria-hidden', 'true');
        if (back) back.setAttribute('aria-hidden', 'false');
      }
    });
  });

  // Depoimento do Ció: começa sem áudio; o botão permite ativar/silenciar.
  const video = document.getElementById('cio-video');
  const audioToggle = document.getElementById('audio-toggle');
  if (video && audioToggle) {
    const label = audioToggle.querySelector('.audio-label');
    audioToggle.addEventListener('click', () => {
      video.muted = !video.muted;
      const audioOn = !video.muted;
      audioToggle.setAttribute('aria-pressed', String(audioOn));
      audioToggle.setAttribute('aria-label', audioOn ? 'Silenciar áudio do vídeo' : 'Ativar áudio do vídeo');
      if (label) label.textContent = audioOn ? 'Silenciar áudio' : 'Ativar áudio';
      if (audioOn && video.paused) video.play().catch(() => {});
    });
  }

  // WhatsApp flutuante: some durante a rolagem e reaparece quando ela termina.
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
