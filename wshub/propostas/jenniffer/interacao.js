(() => {
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const key='ws-proposta-jenniffer-v1'; const phone='5531983073854';
const fields=$$('input[name], #email, #note, textarea[id^="note-"]');
const getRadio=name=>$(`input[name="${name}"]:checked`)?.value||'';
function save(){try{localStorage.setItem(key,JSON.stringify(fields.map(x=>x.type==='radio'?x.checked:x.value)))}catch(e){}}
function refresh(){let n=0; $$('.jl-option').forEach((el,i)=>{const v=getRadio('front-'+i);if(v)n++; const note=el.querySelector('.jl-front-note');if(note)note.hidden=!v||v==='Faz sentido'||v==='Não preciso';}); const t=`${n} de 4 possibilidades avaliadas`;$('#progress-label').textContent=t;$('#review-summary').textContent=t;$('#progress').value=n;}
try{const a=JSON.parse(localStorage.getItem(key)||'null'); if(Array.isArray(a)&&a.length===fields.length)fields.forEach((x,i)=>{if(x.type==='radio')x.checked=!!a[i];else x.value=String(a[i]||'')});}catch(e){} refresh();fields.forEach(x=>{x.addEventListener('input',()=>{refresh();save()});x.addEventListener('change',()=>{refresh();save()})});
function makeMessage(){let a=['Olá, Wendell! Vi a apresentação do meu novo site.'];let i=getRadio('interest');if(i)a.push('Minha preferência: '+i);let e=$('#email').value.trim();if(e)a.push('E-mail para contato: '+e);let options=[];$$('.jl-option').forEach((el,j)=>{let v=getRadio('front-'+j),n=$('#note-'+j).value.trim();if(v)options.push(el.querySelector('h3').textContent+': '+v+(n?' — '+n:''))});if(options.length)a.push('Minhas ideias:\n'+options.map(s=>'• '+s).join('\n'));let payment=getRadio('payment');if(payment&&i!=='Quero apenas receber o site gratuito')a.push('Preferência de pagamento (se eu contratar): '+payment);let n=$('#note').value.trim();if(n)a.push('Feedback / dúvidas: '+n);return a.join('\n\n');}
function openDialog(d){if(typeof d.showModal==='function'){if(!d.open)d.showModal()}else d.setAttribute('open','')}
function closeDialog(d){if(typeof d.close==='function')d.close();else d.removeAttribute('open')}
$('#preview').addEventListener('click',()=>{if(!$('#email').reportValidity())return;const message=makeMessage();$('#md-message-preview').textContent=message;$('#md-send').href='https://wa.me/'+phone+'?text='+encodeURIComponent(message);openDialog($('#md-summary-dialog'))});
const reviewDialog=$('#jl-review-dialog');
$('#jl-review-trigger').addEventListener('click',e=>{e.preventDefault();openDialog(reviewDialog)});
reviewDialog.querySelector('.jl-review-go').addEventListener('click',()=>closeDialog(reviewDialog));
$$('[data-close]').forEach(x=>x.addEventListener('click',()=>closeDialog(document.getElementById(x.dataset.close))));
$('#clear').addEventListener('click',()=>{if(!window.confirm('Limpar todas as suas respostas neste navegador?'))return;fields.forEach(x=>{if(x.type==='radio')x.checked=false;else x.value=''});try{localStorage.removeItem(key)}catch(e){}refresh()});
$('#pdf-action').addEventListener('click',()=>window.print());
const welcome=$('#md-welcome');function markWelcome(){try{sessionStorage.setItem(key+'-welcome','1')}catch(e){}}$$('[data-welcome-close]').forEach(x=>x.addEventListener('click',()=>{markWelcome();closeDialog(welcome)}));welcome.addEventListener('cancel',markWelcome);try{if(!sessionStorage.getItem(key+'-welcome'))openDialog(welcome)}catch(e){}
// Cards interativos, acessíveis por mouse, toque e teclado.
$$('.jl-flip').forEach(card=>{card.addEventListener('click',()=>{const open=card.getAttribute('aria-expanded')!=='true';card.setAttribute('aria-expanded',String(open));card.querySelector('.jl-flip-front').setAttribute('aria-hidden',String(open));card.querySelector('.jl-flip-back').setAttribute('aria-hidden',String(!open));if(card.classList.contains('jl-price-card')&&open)$('#jl-payment-reveal').open=true;});});
// Abrir condições se uma preferência de pagamento foi restaurada.
if(getRadio('payment'))$('#jl-payment-reveal').open=true;
})();
