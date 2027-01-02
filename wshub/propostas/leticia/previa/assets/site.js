(function(){
'use strict';
let controller=null,observer=null;
function initSite(){
 if(controller)controller.abort(); if(observer)observer.disconnect();
 controller=new AbortController(); const sig=controller.signal;
 const nav=document.querySelector('.main-nav'),toggle=document.querySelector('.menu-toggle'),drop=document.querySelector('.dropdown-toggle'),mega=document.querySelector('.mega');
 const closeDrop=()=>{if(drop&&mega){drop.setAttribute('aria-expanded','false');mega.hidden=true;}};
 const closeNav=()=>{if(nav&&toggle){nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');}closeDrop();};
 if(toggle&&nav)toggle.addEventListener('click',()=>{const opened=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(opened));if(!opened)closeDrop();},{signal:sig});
 if(drop&&mega)drop.addEventListener('click',()=>{const opened=drop.getAttribute('aria-expanded')==='true';drop.setAttribute('aria-expanded',String(!opened));mega.hidden=opened;},{signal:sig});
 document.addEventListener('click',e=>{if(drop&&!e.target.closest('.dropdown'))closeDrop();if(nav&&e.target.closest('.main-nav a'))closeNav();if(nav&&nav.classList.contains('open')&&!e.target.closest('.site-header'))closeNav();},{signal:sig});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const open=drop?.getAttribute('aria-expanded')==='true';closeNav();if(open)drop.focus();else toggle?.focus();}},{signal:sig});
 // A linha da TCC mantém apenas uma explicação aberta; as etapas são tecláveis.
 document.querySelectorAll('.tcc-timeline').forEach(timeline=>{
   const buttons=Array.from(timeline.querySelectorAll('.timeline-step'));
   const hint=timeline.querySelector('.timeline-hint');
   buttons.forEach(button=>button.addEventListener('click',()=>{
     const wasOpen=button.getAttribute('aria-expanded')==='true';
     buttons.forEach(item=>{
       const expanded=item===button&&!wasOpen;
       item.setAttribute('aria-expanded',String(expanded));
       const panel=document.getElementById(item.getAttribute('aria-controls'));
       if(panel)panel.hidden=!expanded;
     });
     if(hint)hint.hidden=!wasOpen;
   },{signal:sig}));
 });
 // Cards viram de forma independente, mas somente um fica aberto por grupo.
 document.querySelectorAll('.flip-group').forEach(group=>{
   const cards=Array.from(group.querySelectorAll('.flip-card'));
   const setOpen=(card,open)=>{
     card.setAttribute('aria-expanded',String(open));
     card.querySelector('.flip-front')?.setAttribute('aria-hidden',String(open));
     card.querySelector('.flip-back')?.setAttribute('aria-hidden',String(!open));
     if(open)card.setAttribute('aria-describedby',card.getAttribute('aria-controls'));
     else card.removeAttribute('aria-describedby');
   };
   cards.forEach(card=>{
     setOpen(card,false);
     card.addEventListener('click',()=>{
       const wasOpen=card.getAttribute('aria-expanded')==='true';
       cards.forEach(item=>setOpen(item,item===card&&!wasOpen));
     },{signal:sig});
   });
 });
 // O exercício de reflexão é educativo e mantém respostas apenas em memória.
 // Não calcula escores, interpreta sintomas, transmite informações ou realiza avaliação clínica.
 document.querySelectorAll('[data-quiz]').forEach(quiz=>{
   const groups=[
     {title:'Pensamentos',prompt:'Escolha uma situação recente. O que passou pela sua mente? Haveria outra forma de olhar para ela?',items:[
       {label:'Perceber a autocobrança',question:'Com que frequência você percebe a autocobrança nas situações do dia a dia?'},
       {label:'Considerar outras explicações',question:'Com que frequência você considera diferentes explicações quando algo não sai como esperava?'},
       {label:'Notar preocupações antecipadas',question:'Com que frequência você percebe quando está antecipando preocupações sobre algo que ainda não aconteceu?'}
     ]},
     {title:'Emoções',prompt:'Que emoção você reconhece hoje? Em que contexto ela apareceu e do que você talvez precise neste momento?',items:[
       {label:'Nomear seus sentimentos',question:'Com que frequência você consegue nomear o que está sentindo?'},
       {label:'Reconhecer a necessidade de pausa',question:'Com que frequência você percebe quando precisa de um momento para si?'},
       {label:'Perceber o contexto das emoções',question:'Com que frequência você percebe a relação entre o que sente e o que está acontecendo ao seu redor?'}
     ]},
     {title:'Comportamentos',prompt:'Em uma situação do dia a dia, que atitude você costuma tomar? Existe uma pequena alternativa que gostaria de experimentar, se fizer sentido para você?',items:[
       {label:'Reservar tempo para si',question:'Com que frequência você reserva tempo para atividades que fazem sentido para você?'},
       {label:'Expressar necessidades ou limites',question:'Com que frequência você consegue expressar uma necessidade ou estabelecer um limite quando precisa?'},
       {label:'Observar suas próprias reações',question:'Com que frequência você percebe como costuma agir diante de uma situação desafiadora?'}
     ]}
   ];
   const items=groups.flatMap(group=>group.items.map(item=>({...item,dimension:group.title})));
   const labels=['Raramente ou nunca','Às vezes','Frequentemente','Quase sempre'];
   const find=selector=>quiz.querySelector(selector);
   const startView=find('.quiz-start'),questionView=find('.quiz-question'),resultView=find('.quiz-result');
   const start=find('.quiz-start-button'),prev=find('.quiz-back'),next=find('.quiz-next'),skip=find('.quiz-skip'),review=find('.quiz-review'),reset=find('.quiz-reset');
   const title=find('.quiz-prompt'),dimension=find('.quiz-dimension'),count=find('.quiz-count'),progress=find('.quiz-progress'),summary=find('.quiz-summary'),resultTitle=find('.quiz-result-title');
   const radios=Array.from(quiz.querySelectorAll('.quiz-options input[type=radio]'));
   let answers=Array(items.length).fill(null),index=0;
   const show=view=>{startView.hidden=view!=='start';questionView.hidden=view!=='question';resultView.hidden=view!=='result';};
   const focusAt=el=>{el.focus({preventScroll:true});const rect=el.getBoundingClientRect?.();if(rect&&(rect.top<115||rect.bottom>window.innerHeight))el.scrollIntoView({block:'start'});};
   const unlockNext=()=>{
     next.disabled=!Number.isInteger(answers[index]);
     next.innerHTML=index===items.length-1?'Ver minha reflexão <span class="arrow" aria-hidden="true">→</span>':'Continuar <span class="arrow" aria-hidden="true">→</span>';
   };
   function renderQuestion(focus=true){
     show('question');
     const item=items[index];
     title.textContent=item.question;dimension.textContent=item.dimension;count.textContent='Pergunta '+(index+1)+' de '+items.length;
     progress.value=index+1;progress.max=items.length;
     radios.forEach(r=>{r.checked=Number.isInteger(answers[index])&&Number(r.value)===answers[index];});
     prev.disabled=false;
     unlockNext();
     if(focus)focusAt(title);
   }
   function renderResult(){
     show('result');
     summary.replaceChildren();
     let cursor=0;
     const make=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
     groups.forEach(group=>{
       const article=make('article');article.className='quiz-summary-card';
       article.append(make('h4',group.title));
       const list=make('ul');let answered=0;
       group.items.forEach(item=>{
         const answer=answers[cursor++];
         if(!Number.isInteger(answer))return;
         const row=make('li');row.append(make('span',item.label),make('strong',labels[answer]));list.append(row);answered++;
       });
       if(answered)article.append(list);
       else article.append(make('p','Você preferiu deixar estas perguntas em aberto. Tudo bem.'));
       const reflection=make('p');
       reflection.append(make('strong','Para continuar refletindo: '),document.createTextNode(group.prompt));
       article.append(reflection);summary.append(article);
     });
     focusAt(resultTitle);
   }
   function advance(){
     if(index===items.length-1)renderResult();
     else{index++;renderQuestion();}
   }
   function clearAndRestart(focus=true){
     answers=Array(items.length).fill(null);index=0;summary.replaceChildren();radios.forEach(r=>{r.checked=false;});show('start');if(focus)focusAt(start);
   }
   start.disabled=false;
   start.addEventListener('click',()=>{index=0;renderQuestion();},{signal:sig});
   radios.forEach(r=>r.addEventListener('change',()=>{if(r.checked){answers[index]=Number(r.value);unlockNext();}},{signal:sig}));
   next.addEventListener('click',()=>{if(Number.isInteger(answers[index]))advance();},{signal:sig});
   skip.addEventListener('click',()=>{answers[index]=null;advance();},{signal:sig});
   prev.addEventListener('click',()=>{if(index>0){index--;renderQuestion();}else{show('start');start.focus({preventScroll:true});}},{signal:sig});
   review.addEventListener('click',()=>{index=0;renderQuestion();},{signal:sig});
   reset.addEventListener('click',()=>clearAndRestart(),{signal:sig});
   window.addEventListener?.('pagehide',()=>clearAndRestart(false),{signal:sig});
   sig.addEventListener('abort',()=>{answers.fill(null);summary.replaceChildren();radios.forEach(r=>{r.checked=false;});},{once:true});
 });
 const forms=document.querySelectorAll('.appointment-form');
 forms.forEach(form=>{
   form.querySelector('button[type=submit]').disabled=false;
   const preview=form.querySelector('.message-preview'), output=form.querySelector('.message-output'), send=form.querySelector('.send-button'), change=form.querySelector('.change-button'), input=form.querySelector('[name="nome"]');
   function update(e){
     e.preventDefault(); if(!form.reportValidity())return;
     const d=new FormData(form), name=String(d.get('nome')||'').trim();
     if(!name){input.setCustomValidity('Informe como prefere ser chamada.');input.reportValidity();return;}input.setCustomValidity('');
     const parts=['Olá, Letícia! Meu nome é '+name+'.','Gostaria de saber mais sobre o atendimento psicológico.','Modalidade: '+d.get('modalidade')+'.','Melhor período: '+d.get('periodo')+'.'];
     if(d.get('objetivo'))parts.push('Interesse: '+d.get('objetivo')+'.');
     parts.push('Conheci seu trabalho pelo site. Obrigada!');
     const message=parts.join('\n');preview.textContent=message;send.href='https://wa.me/5531994228211?text='+encodeURIComponent(message);
     output.hidden=false;form.querySelector('.form-fields').hidden=true;send.focus();
   }
   input.addEventListener('input',()=>input.setCustomValidity(''),{signal:sig});
   form.addEventListener('submit',update,{signal:sig});
   change.addEventListener('click',()=>{output.hidden=true;form.querySelector('.form-fields').hidden=false;input.focus();},{signal:sig});
 });
 if('IntersectionObserver'in window&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
   document.documentElement.classList.add('js');
   observer=new IntersectionObserver(entries=>entries.forEach(en=>{if(en.isIntersecting){en.target.classList.add('is-visible');observer.unobserve(en.target);}}),{threshold:.045,rootMargin:'0px 0px 40px 0px'});
   document.querySelectorAll('.reveal').forEach(el=>{if(el.getBoundingClientRect().top<window.innerHeight)el.classList.add('is-visible');else observer.observe(el);});
 }else document.documentElement.classList.remove('js');
}
window.initLeticiaSite=initSite;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initSite,{once:true});else initSite();
})();
