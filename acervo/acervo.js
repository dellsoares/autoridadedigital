
(() => {
  'use strict';

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Dois carrosséis sincronizados, com a mesma entrada/saída vertical do hero da Home.
  const rotators = [
    document.querySelector('.ws-acervo-rotator-first'),
    document.querySelector('.ws-acervo-rotator-second')
  ].filter(Boolean);

  if (rotators.length === 2) {
    const wordSets = rotators.map(slot => (slot.dataset.words || '')
      .split('|').map(word => word.trim()).filter(Boolean));
    const total = Math.min(...wordSets.map(words => words.length));
    if (total > 1) {
      let current = 0;
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const rotate = () => {
        current = (current + 1) % total;
        rotators.forEach((slot, index) => {
          const previous = slot.querySelector('.ws-acervo-word.is-current');
          const next = document.createElement('span');
          next.className = 'ws-acervo-word is-entering';
          next.textContent = wordSets[index][current];
          slot.appendChild(next);
          if (previous) {
            previous.classList.remove('is-current');
            previous.classList.add('is-exiting');
          }
          if (reducedMotion) {
            next.classList.remove('is-entering');
            next.classList.add('is-current');
            previous?.remove();
          } else {
            requestAnimationFrame(() => requestAnimationFrame(() => {
              next.classList.add('is-current');
            }));
            window.setTimeout(() => previous?.remove(), 540);
          }
        });
      };
      if (!reducedMotion) window.setInterval(rotate, 3600);
    }
  }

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
