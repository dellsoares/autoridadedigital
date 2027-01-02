const WHATSAPP_NUMBER = '5531984688888';
const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
if (menuToggle && nav) {
  menuToggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    if (window.innerWidth <= 680) {
      nav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  }));
}
const dateInput = document.getElementById('preferredDate');
if (dateInput) {
  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0,10);
  dateInput.min = localDate;
}
const bookingForm = document.getElementById('bookingForm');
if (bookingForm) bookingForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!bookingForm.reportValidity()) return;
  const data = new FormData(bookingForm);
  const [year, month, day] = String(data.get('date')).split('-');
  const message = [
    'Olá! Gostaria de solicitar um agendamento na Odonto Cachoeira.', '',
    `Nome: ${String(data.get('name')).trim()}`,
    `Meu WhatsApp: ${String(data.get('phone')).trim()}`,
    `Atendimento desejado: ${data.get('service')}`,
    `Data de preferência: ${day}/${month}/${year}`,
    `Período: ${data.get('period')}`,
    data.get('message') ? `Observação: ${String(data.get('message')).trim()}` : '', '',
    'Se possível, gostaria de confirmar a disponibilidade. Obrigado(a)!'
  ].filter(Boolean).join('\n');
  const feedback = document.getElementById('formFeedback');
  if (feedback) feedback.textContent = 'Abrindo o WhatsApp com sua solicitação...';
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
});

// Galeria com visualização ampliada (lightbox)
const galleryFigures = [...document.querySelectorAll('.gallery figure')];
const lightbox = document.getElementById('galleryLightbox');
if (lightbox && galleryFigures.length) {
  const lightboxImage = lightbox.querySelector('img');
  const caption = lightbox.querySelector('.lightbox-caption');
  let currentImage = 0;
  const showImage = index => {
    currentImage = (index + galleryFigures.length) % galleryFigures.length;
    const figure = galleryFigures[currentImage];
    const img = figure.querySelector('img');
    lightboxImage.src = img.src;
    lightboxImage.alt = img.alt;
    caption.textContent = figure.querySelector('figcaption')?.innerText || img.alt;
  };
  const openLightbox = index => {
    showImage(index);
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };
  const closeLightbox = () => {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };
  galleryFigures.forEach((figure, index) => {
    figure.addEventListener('click', () => openLightbox(index));
    figure.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openLightbox(index); }
    });
  });
  lightbox.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
  lightbox.querySelector('.lightbox-prev').addEventListener('click', () => showImage(currentImage - 1));
  lightbox.querySelector('.lightbox-next').addEventListener('click', () => showImage(currentImage + 1));
  lightbox.addEventListener('click', event => { if (event.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', event => {
    if (!lightbox.classList.contains('open')) return;
    if (event.key === 'Escape') closeLightbox();
    if (event.key === 'ArrowLeft') showImage(currentImage - 1);
    if (event.key === 'ArrowRight') showImage(currentImage + 1);
  });
}


// Movimento de entrada suave ao longo de toda a página.
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) return;
  document.body.classList.add('has-motion');
  const revealTargets = document.querySelectorAll(
    'main > section:not(.hero), .section-kicker, .intro-grid > *, .intro-stats > div, .specialty-card, .professional-photo, .professional-copy > *, .space-heading > *, .gallery figure, .appointment > *, .future > *, .faq-grid > *, .contact > *, .footer > *'
  );
  revealTargets.forEach((el, index) => {
    el.classList.add('reveal');
    if (el.matches('.professional-photo,.intro-grid > :first-child,.space-heading > :first-child')) el.classList.add('from-left');
    if (el.matches('.professional-copy,.intro-grid > :last-child,.space-heading > :last-child')) el.classList.add('from-right');
    const siblingIndex = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    el.style.setProperty('--reveal-delay', `${Math.min(siblingIndex * 90, 360)}ms`);
  });
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, {threshold: 0.12, rootMargin: '0px 0px -35px 0px'});
  revealTargets.forEach(el => observer.observe(el));
})();
