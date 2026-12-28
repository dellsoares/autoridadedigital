(() => {
  'use strict';

  const tabs = [...document.querySelectorAll('[data-case]')];
  const chooseTab = (id, focus = false, updateHash = false) => {
    tabs.forEach(tab => {
      const selected = tab.dataset.case === id;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(`case-${tab.dataset.case}`);
      if (panel) panel.hidden = !selected;
      if (selected && focus) tab.focus();
    });
    if (updateHash && tabs.some(tab => tab.dataset.case === id)) {
      history.replaceState(null, '', `${location.pathname}${location.search}#case-${id}`);
    }
  };
  const openCaseFromHash = () => {
    const match = /^#case-(.+)$/.exec(location.hash);
    if (!match || !tabs.some(tab => tab.dataset.case === match[1])) return;
    chooseTab(match[1]);
    window.setTimeout(() => {
      document.getElementById(`case-${match[1]}`)?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start'
      });
    }, 80);
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => chooseTab(tab.dataset.case, false, true));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 :
        (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      chooseTab(tabs[next].dataset.case, true, true);
    });
  });
  window.addEventListener('hashchange', openCaseFromHash);
  openCaseFromHash();

  const range = document.getElementById('comparison-range');
  if (range) range.addEventListener('input', () => {
    range.closest('.case-comparator')?.style.setProperty('--split', `${range.value}%`);
  });

  const mobileSlides = [...document.querySelectorAll('.authority-mobile-slide')];
  const counter = document.getElementById('authority-counter');
  const mobileCarousel = document.querySelector('.authority-mobile-carousel');
  let slideIndex = 0;
  let paused = false;
  const setSlide = index => {
    if (!mobileSlides.length) return;
    slideIndex = (index + mobileSlides.length) % mobileSlides.length;
    mobileSlides.forEach((slide, i) => { slide.hidden = i !== slideIndex; });
    if (counter) counter.textContent = `${String(slideIndex + 1).padStart(2, '0')} / ${String(mobileSlides.length).padStart(2, '0')}`;
  };
  document.getElementById('authority-prev')?.addEventListener('click', () => setSlide(slideIndex - 1));
  document.getElementById('authority-next')?.addEventListener('click', () => setSlide(slideIndex + 1));
  mobileCarousel?.addEventListener('pointerenter', () => { paused = true; });
  mobileCarousel?.addEventListener('pointerleave', () => { paused = false; });
  mobileCarousel?.addEventListener('focusin', () => { paused = true; });
  mobileCarousel?.addEventListener('focusout', () => { paused = false; });
  if (mobileSlides.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.setInterval(() => {
      const contentPanel = document.getElementById('case-conteudos');
      const isMobile = matchMedia('(max-width:700px)').matches;
      if (contentPanel && !contentPanel.hidden && isMobile && !document.hidden && !paused) setSlide(slideIndex + 1);
    }, 4800);
  }

  document.querySelectorAll('[data-gallery]').forEach(gallery => {
    const slides = [...gallery.querySelectorAll('[data-gallery-slide]')];
    const dots = [...gallery.querySelectorAll('[data-gallery-dot]')];
    const galleryCounter = gallery.querySelector('[data-gallery-index]');
    const caption = gallery.querySelector('[data-gallery-caption]');
    if (!slides.length) return;
    let active = 0;
    const goTo = index => {
      active = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.hidden = i !== active;
        slide.setAttribute('aria-hidden', i !== active ? 'true' : 'false');
        slide.querySelector('a')?.setAttribute('tabindex', i === active ? '0' : '-1');
      });
      dots.forEach((dot, i) => dot.setAttribute('aria-current', i === active ? 'true' : 'false'));
      if (galleryCounter) galleryCounter.textContent = `${String(active + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
      if (caption) caption.textContent = slides[active]?.dataset.caption || '';
    };
    gallery.querySelector('[data-gallery-prev]')?.addEventListener('click', () => goTo(active - 1));
    gallery.querySelector('[data-gallery-next]')?.addEventListener('click', () => goTo(active + 1));
    dots.forEach((dot, i) => dot.addEventListener('click', () => goTo(i)));
    gallery.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); goTo(active - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); goTo(active + 1); }
    });
    let startX = null;
    gallery.addEventListener('touchstart', event => { startX = event.touches[0]?.clientX ?? null; }, {passive:true});
    gallery.addEventListener('touchend', event => {
      if (startX === null) return;
      const endX = event.changedTouches[0]?.clientX ?? startX;
      const delta = endX - startX;
      if (Math.abs(delta) > 45) goTo(active + (delta < 0 ? 1 : -1));
      startX = null;
    }, {passive:true});
    goTo(0);
  });

  const layer = document.getElementById('case-lightbox');
  const picture = document.getElementById('case-lightbox-img');
  const caption = document.getElementById('case-lightbox-caption');
  const closeButton = document.getElementById('case-lightbox-close');
  let lastFocused = null;
  const closeLightbox = () => {
    if (!layer || layer.hidden) return;
    layer.hidden = true;
    document.body.classList.remove('lightbox-open');
    picture?.removeAttribute('src');
    lastFocused?.focus();
  };
  const showLightbox = trigger => {
    const src = trigger.getAttribute('href') || trigger.querySelector('img')?.getAttribute('src');
    if (!src || !layer || !picture) return;
    const image = trigger.querySelector('img');
    lastFocused = trigger;
    picture.setAttribute('src', src);
    picture.alt = image?.alt || 'Imagem ampliada do projeto';
    if (caption) caption.textContent = trigger.closest('figure')?.querySelector('figcaption:not(.visually-hidden)')?.textContent?.trim() || trigger.closest('figure')?.dataset.caption || image?.alt || '';
    layer.hidden = false;
    document.body.classList.add('lightbox-open');
    closeButton?.focus();
  };
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-case-lightbox]');
    if (trigger) { event.preventDefault(); showLightbox(trigger); return; }
    if (event.target === layer || event.target.closest('#case-lightbox-close')) closeLightbox();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && layer && !layer.hidden) { event.preventDefault(); closeLightbox(); }
    if (event.key === 'Tab' && layer && !layer.hidden) { event.preventDefault(); closeButton?.focus(); }
  });
})();
