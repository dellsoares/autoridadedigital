
(() => {
  'use strict';

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Cada linha gira em seu próprio ritmo e em uma direção diferente.
  // Uma trava curta impede que as duas transições aconteçam ao mesmo tempo.
  let rotationInProgress = false;

  const rotatorConfigs = [
    {
      selector: '.ws-acervo-rotator-first',
      interval: 4600,
      initialDelay: 4200,
      exitDuration: 250,
      enterDuration: 520
    },
    {
      selector: '.ws-acervo-rotator-second',
      interval: 6400,
      initialDelay: 2100,
      exitDuration: 300,
      enterDuration: 600
    }
  ];

  const startRotator = config => {
    const slot = document.querySelector(config.selector);
    if (!slot) return;

    const words = (slot.dataset.words || '')
      .split('|').map(word => word.trim()).filter(Boolean);
    if (words.length < 2) return;

    const initialWord = slot.querySelector('.ws-acervo-word.is-current')?.textContent?.trim();
    let currentIndex = Math.max(0, words.indexOf(initialWord));

    const rotate = () => {
      if (reduceMotion) return;
      if (rotationInProgress) {
        window.setTimeout(rotate, 300);
        return;
      }

      rotationInProgress = true;
      const previous = slot.querySelector('.ws-acervo-word.is-current');
      const nextIndex = (currentIndex + 1) % words.length;

      if (previous) previous.classList.add('is-exiting');

      window.setTimeout(() => {
        previous?.remove();

        const next = document.createElement('span');
        next.className = 'ws-acervo-word is-entering';
        next.textContent = words[nextIndex];
        slot.appendChild(next);

        window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
          next.classList.remove('is-entering');
          next.classList.add('is-current');
          currentIndex = nextIndex;

          window.setTimeout(() => {
            rotationInProgress = false;
          }, config.enterDuration);
        }));
      }, config.exitDuration);
    };

    window.setTimeout(() => {
      rotate();
      window.setInterval(rotate, config.interval);
    }, config.initialDelay);
  };

  rotatorConfigs.forEach(startRotator);

  // Busca e filtros locais do catálogo.
  const searchInput = document.getElementById('acervo-search');
  const clearSearch = document.getElementById('acervo-search-clear');
  const filterButtons = [...document.querySelectorAll('.ws-acervo-category[data-category]')];
  const resourceCards = [...document.querySelectorAll('.ws-acervo-resource-card')];
  const emptyState = document.getElementById('acervo-empty');
  const resetButton = document.getElementById('acervo-reset');
  const countValue = document.getElementById('acervo-count-value');
  const countLabel = document.getElementById('acervo-count-label');

  let activeCategory = 'todos';
  let searchTerm = '';

  const normalize = value => String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim();

  const renderCatalog = () => {
    let visible = 0;

    resourceCards.forEach(card => {
      const categories = (card.dataset.categories || '').split(/\s+/).filter(Boolean);
      const searchable = normalize(`${card.dataset.search || ''} ${card.textContent}`);
      const categoryMatches = activeCategory === 'todos' || categories.includes(activeCategory);
      const searchMatches = !searchTerm || searchable.includes(searchTerm);
      const show = categoryMatches && searchMatches;
      card.hidden = !show;
      if (show) visible += 1;
    });

    if (emptyState) emptyState.hidden = visible > 0;
    if (countValue) countValue.textContent = String(visible).padStart(2, '0');
    if (countLabel) countLabel.textContent = visible === 1 ? 'MATERIAL DISPONÍVEL' : 'MATERIAIS DISPONÍVEIS';
    if (clearSearch) clearSearch.hidden = !searchTerm;
  };

  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.category || 'todos';
      filterButtons.forEach(item => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      renderCatalog();
      document.getElementById('catalogo-title')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  searchInput?.addEventListener('input', () => {
    searchTerm = normalize(searchInput.value);
    renderCatalog();
  });

  const resetCatalog = () => {
    activeCategory = 'todos';
    searchTerm = '';
    if (searchInput) searchInput.value = '';
    filterButtons.forEach(button => {
      const active = button.dataset.category === 'todos';
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    renderCatalog();
  };

  clearSearch?.addEventListener('click', () => {
    if (searchInput) {
      searchInput.value = '';
      searchTerm = '';
      searchInput.focus();
    }
    renderCatalog();
  });

  resetButton?.addEventListener('click', resetCatalog);

  renderCatalog();
})();
