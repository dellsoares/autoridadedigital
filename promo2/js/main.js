(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reveal alternando direções e repetindo quando a pessoa volta a rolar a página.
  const revealItems = [...document.querySelectorAll('.reveal')];
  const directions = ['from-left', 'from-right', 'from-bottom', 'from-top', 'scale-in'];
  revealItems.forEach((item, index) => item.classList.add(directions[index % directions.length]));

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

  // Reproduz o comportamento do vídeo na página /musicos: começa sem áudio.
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
})();
