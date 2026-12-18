const WHATSAPP_NUMBER = '5531984688888';
const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open'); menuToggle.setAttribute('aria-expanded', 'false');
}));
const dateInput = document.getElementById('preferredDate');
const today = new Date();
const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0,10);
dateInput.min = localDate;
document.getElementById('bookingForm').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const name = String(data.get('name')).trim();
  const phone = String(data.get('phone')).trim();
  const date = String(data.get('date'));
  const [year, month, day] = date.split('-');
  const formattedDate = `${day}/${month}/${year}`;
  const message = [
    'Olá! Gostaria de solicitar um agendamento na Odonto Cachoeira.',
    '',
    `Nome: ${name}`,
    `Meu WhatsApp: ${phone}`,
    `Atendimento desejado: ${data.get('service')}`,
    `Data de preferência: ${formattedDate}`,
    `Período: ${data.get('period')}`,
    data.get('message') ? `Observação: ${String(data.get('message')).trim()}` : '',
    '',
    'Se possível, gostaria de confirmar a disponibilidade. Obrigado(a)!'
  ].filter(Boolean).join('\n');
  document.getElementById('formFeedback').textContent = 'Abrindo o WhatsApp com sua solicitação...';
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
});
