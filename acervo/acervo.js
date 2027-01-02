
(() => {
  'use strict';

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Dois carrosséis de palavras, seguindo a lógica do hero da Home.
  const firstRotator = document.querySelector('.ws-acervo-rotator-first');
  const secondRotator = document.querySelector('.ws-acervo-rotator-second');
  if (firstRotator && secondRotator && !reduceMotion) {
    const firstWords = (firstRotator.dataset.words || '').split('|').map(word => word.trim()).filter(Boolean);
    const secondWords = (secondRotator.dataset.words || '').split('|').map(word => word.trim()).filter(Boolean);
    const total = Math.min(firstWords.length, secondWords.length);
    if (total > 1) {
      let current = 0;
      window.setInterval(() => {
        firstRotator.classList.add('is-changing');
        secondRotator.classList.add('is-changing');
        window.setTimeout(() => {
          current = (current + 1) % total;
          firstRotator.textContent = firstWords[current];
          secondRotator.textContent = secondWords[current];
          firstRotator.classList.remove('is-changing');
          secondRotator.classList.remove('is-changing');
        }, 250);
      }, 3200);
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
