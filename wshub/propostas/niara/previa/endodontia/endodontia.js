(() => {
 const button=document.querySelector('.menu-toggle'), menu=document.querySelector('#menu');
 button.addEventListener('click',()=>{const open=menu.classList.toggle('open');button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'Fechar menu':'Abrir menu')});
 menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.classList.remove('open');button.setAttribute('aria-expanded','false');button.setAttribute('aria-label','Abrir menu')}));
 const form=document.getElementById('bookingForm'), date=document.getElementById('date'), feedback=document.getElementById('formFeedback');
 const today=new Date();date.min=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
 form.addEventListener('submit',e=>{
   e.preventDefault();if(!form.reportValidity())return;
   const data=new FormData(form),[y,m,d]=String(data.get('date')).split('-');
   const message=['Olá! Gostaria de solicitar uma consulta sobre Endodontia / tratamento de canal na Odonto Cachoeira.','Nome: '+String(data.get('name')).trim(),'Data desejada: '+d+'/'+m+'/'+y,'Período: '+data.get('period'),'Gostaria de confirmar a disponibilidade.'].join('\n');
   feedback.textContent='Abrindo o WhatsApp para você conferir e enviar a mensagem.';
   window.open('https://wa.me/5531984688888?text='+encodeURIComponent(message),'_blank','noopener,noreferrer');
 });
})();
