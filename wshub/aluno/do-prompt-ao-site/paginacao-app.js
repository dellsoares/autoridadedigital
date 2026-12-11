/* WS Hub · Definitivo v2.7, paginação semântica, retorno contextual, avatares e acervo.
   Paginação por sentido, com rolagem pontual e regras de aprovação preservadas.
   Os elementos originais são movimentados entre telas, sem eliminar texto, atividades ou atributos.
   Atividades, formulários, critérios e perguntas permanecem sempre íntegros. */
(()=>{'use strict';
const main=document.getElementById('conteudo');if(!main)return;
const indexByKey=new Map();
let formPage=0;
let previousContext=null;
let observer, rebuilding=false, rawMarkup='', currentKey='', stage=null, pages=[], currentIndex=0, lessonMode=false, originalBar=null, workingContainer=null;
/* v2.6: divisão por unidade de sentido, nunca pelo número de caracteres.
   Uma questão + opções + resposta, um título + explicação e todos os campos de
   uma mesma atividade são indivisíveis. Se faltar altura, rola A TELA, não
   desmonta a atividade nem força uma quebra de texto no meio da frase. */
const safeGroups=new Set(['section-stack','journey']);
const helperBack=document.createElement('button');helperBack.id='dp-context-back';helperBack.type='button';helperBack.className='dp-context-back';helperBack.hidden=true;helperBack.textContent='← Visão geral';document.querySelector('.top-right')?.prepend(helperBack);
function key(){const lesson=main.querySelector('.lesson-intro');if(lesson)return 'lesson|'+(lesson.querySelector('h1')?.textContent||location.hash||'')+'|'+(main.querySelector('.chapter-head .small-label')?.textContent||'');const lib=main.querySelector('.library-layout');if(lib)return 'library|'+(lib.querySelector('.library-tab.active')?.getAttribute('data-library')||'0');const final=main.querySelector('#dp-feedback-form');if(final)return 'final|feedback';return (location.hash||'home')+'|'+(main.querySelector('h1')?.textContent||'')}
function enhanceVisuals(){
 // O cabeçalho, a imagem e o convite são UMA única unidade clicável.
 const panel=main.querySelector('.illustrations-intro');
 if(panel){
  const title=panel.querySelector('h2'),button=panel.querySelector('button[data-action="open-infographics"]');
  if(title&&button){button.classList.add('dp-visual-cta');button.textContent='Explorar infográficos e avatares →';title.after(button)}
  const graphic=panel.querySelector('img');
  if(graphic&&!graphic.closest('button'))graphic.setAttribute('title','Conheça os infográficos desta formação');
 }
}
function renderBackControls(){
 const library=!!main.querySelector('.library-layout'),lesson=!!main.querySelector('.lesson-intro');
 helperBack.hidden=!(library||lesson);
 helperBack.textContent=library?(previousContext?.hash?.startsWith('#aula-')?'← Voltar à aula':'← Voltar ao curso'):'← Visão geral';
 const header=main.querySelector('.resource-head');
 if(library&&header&&!header.querySelector('#dp-library-return')){
  const b=document.createElement('button');b.id='dp-library-return';b.type='button';b.className='dp-library-return';b.textContent=helperBack.textContent;header.prepend(b);
 }
}
function enhanceLessonAvatar(){
 const header=main.querySelector('.lesson-intro');if(!header||header.querySelector('.dp-avatar-lead'))return;
 const m=/^#aula-([1-3])-([1-5])$/.exec(location.hash);if(!m)return;
 const img=document.createElement('img');img.className='dp-avatar-lead';img.src='assets/wendell-analogia-'+m[1]+'-'+m[2]+'.webp';img.alt='Avatar ilustrado do instrutor nesta aula';img.width=110;img.height=110;img.loading='eager';header.append(img);
}
function fit(page){return page.scrollHeight<=page.clientHeight+3}
function makePage(){const p=document.createElement('div');p.className='dp-screen';p.setAttribute('role','group');p.setAttribute('aria-label','Tela de conteúdo');workingContainer.appendChild(p);pages.push(p);return p}
function safeSections(node){
 // Apenas conjuntos de itens INDEPENDENTES: nunca form, checkpoint, white-card,
 // questionário, parágrafo, citação, figura, título, lista ou bloco Q&A.
 if(node.nodeType!==1||![...node.classList].some(c=>safeGroups.has(c)))return null;
 if(node.querySelector('input,select,textarea,form,[data-choice],[data-classify]'))return null;
 const items=[...node.children];if(items.length<2)return null;
 if(node.classList.contains('section-stack')&&!items.every(x=>x.matches('.white-card')))return null;
 if(node.classList.contains('journey')&&!items.every(x=>x.matches('.journey-card')))return null;
 return items.map((item,i)=>{const wrap=node.cloneNode(false);if(i)wrap.removeAttribute('id');wrap.append(item);return wrap});
}
function addAtomic(node){
 if(node.nodeType===3&&!node.textContent.trim())return;
 let page=pages[pages.length-1];page.append(node);
 if(fit(page))return;
 // Um bloco completo nunca é cortado: teste na próxima tela e mantenha-o
 // inteiro, mesmo que seja preciso rolar um pouco para lê-lo ou preenchê-lo.
 page.removeChild(node);
 if(page.childNodes.length)page=makePage();
 page.append(node);
 if(!fit(page))page.classList.add('dp-exception-scroll');
}
function appendNode(node){
 if(node.nodeType===3&&!node.textContent.trim())return;
 const segments=safeSections(node);
 // Grupos de cartões independentes podem passar para telas diferentes, mas
 // CADA cartão, com seu título e sua explicação, sempre permanece junto.
 if(segments){segments.forEach(addAtomic);return}
 addAtomic(node);
}
function addTogether(nodes){
 // O título viaja junto com o primeiro conteúdo, sem página com apenas título.
 let page=pages[pages.length-1];nodes.forEach(n=>page.append(n));
 if(fit(page))return;
 nodes.forEach(n=>page.removeChild(n));
 if(page.childNodes.length)page=makePage();
 nodes.forEach(n=>page.append(n));
 if(!fit(page))page.classList.add('dp-exception-scroll');
}
function tidyPages(){while(pages.length>1&&pages[pages.length-1].childNodes.length===0){pages.pop().remove()}}
function pagerButtons(){const bar=document.createElement('div');bar.className='dp-turnbar';bar.innerHTML='<div class="dp-screen-count" aria-live="polite"></div><div class="action-bar dp-nextbar"><button class="btn btn-ghost" type="button" data-dp-back>← Voltar</button><button class="btn btn-gold" type="button" data-dp-next>Próxima tela →</button></div>';
 return bar;
}
function show(index){if(!stage)return;const i=Math.min(Math.max(0,index),pages.length-1);currentIndex=i;indexByKey.set(currentKey,i);pages.forEach((p,n)=>{p.hidden=n!==i;p.setAttribute('aria-hidden',String(n!==i));p.scrollTop=0});
 const count=stage.querySelector('.dp-screen-count');count.textContent=pages.length>1?`Tela ${i+1} de ${pages.length}`:'';
 const nav=stage.querySelector('.dp-nextbar');const last=i===pages.length-1;
 nav.hidden=last&&!!originalBar;
 if(originalBar){originalBar.hidden=!last}
 const back=nav.querySelector('[data-dp-back]');back.disabled=!lessonMode&&i===0;
 const next=nav.querySelector('[data-dp-next]');next.textContent=i===pages.length-1?'Concluído':'Próxima tela →';next.disabled=last;
 if(lessonMode){const countStep=main.querySelector('.lesson-step-count');if(countStep){countStep.setAttribute('title',pages.length>1?`Tela ${i+1} de ${pages.length} deste momento`:'')}}
}
function mountBlocks(host,blocks,originalAction,asLesson){
 lessonMode=asLesson;originalBar=originalAction;pages=[];
 stage=document.createElement('div');stage.className='dp-stage';
 const viewport=document.createElement('div');viewport.className='dp-viewport';viewport.setAttribute('aria-label','Conteúdo da tela atual');
 const nav=pagerButtons();stage.append(viewport,nav);host.replaceChildren(stage);
 if(originalBar){originalBar.classList.add('dp-original-actions');nav.append(originalBar)}
 workingContainer=viewport;
 // Altura da primeira tela efetivamente disponível, já descontadas barras superior e inferior.
 makePage();
 for(let i=0;i<blocks.length;i++){
  const block=blocks[i],next=blocks[i+1];
  if(!next){appendNode(block);continue}
  const heading=block.nodeType===1&&/^H[1-4]$/.test(block.tagName);
  // Materiais de apoio e os campos de um checkpoint formam um único sentido.
  const guidedCheckpoint=lessonMode&&block.nodeType===1&&next.nodeType===1&&
    block.matches('.white-card')&&next.matches('.checkpoint');
  const visualIntro=!lessonMode&&block?.nodeType===1&&next?.nodeType===1&&
    block.matches('.notice')&&next.matches('.illustrations-intro');
  if(heading||guidedCheckpoint||visualIntro){
   const pieces=safeSections(next);
   if(pieces){addTogether([block,pieces[0]]);pieces.slice(1).forEach(addAtomic)}
   else addTogether([block,next]);
   i++;continue;
  }
  appendNode(block);
 }
 tidyPages();show(indexByKey.get(currentKey)||0);
}
function setupFeedbackPages(){
 const form=main.querySelector('#dp-feedback-form');if(!form)return;
 const sets=[...form.querySelectorAll('fieldset')];if(sets.length!==5)return;
 formPage=0;
 const submit=form.querySelector('[type="submit"]');
 const nav=document.createElement('div');nav.className='dp-form-nav';
 nav.innerHTML='<p class="dp-form-progress" aria-live="polite"></p><div class="action-bar"><button type="button" class="btn btn-ghost" data-dp-form-back>← Anterior</button><button type="button" class="btn btn-gold" data-dp-form-next>Próxima pergunta →</button></div>';
 form.insertBefore(nav,submit);
 function draw(){
  sets.forEach((field,i)=>field.hidden=i!==formPage);
  nav.querySelector('.dp-form-progress').textContent=`Pergunta ${formPage+1} de 5`;
  nav.querySelector('[data-dp-form-back]').disabled=formPage===0;
  nav.querySelector('[data-dp-form-next]').hidden=formPage===sets.length-1;
  submit.hidden=formPage!==sets.length-1;
 }
 form._dpDraw=draw;draw();
}
function build(){
 if(!main.firstElementChild||main.querySelector('.dp-stage'))return;
 enhanceVisuals();enhanceLessonAvatar();renderBackControls();
 currentKey=key();lessonMode=!!main.querySelector('.lesson-intro');
 main.classList.toggle('dp-app-lesson',lessonMode);main.classList.toggle('dp-app-library',!!main.querySelector('.library-layout'));main.classList.toggle('dp-app-generic',!lessonMode&&!main.querySelector('.library-layout'));
 if(lessonMode){
  const article=main.querySelector('.chapter-card'),body=article?.querySelector('.chapter-body');if(!body)return;
  const bar=body.querySelector(':scope > .action-bar');if(!bar)return;
  const blocks=[...body.childNodes].filter(n=>n!==bar);bar.remove();mountBlocks(body,blocks,bar,true);return;
 }
 const library=main.querySelector('.library-layout');if(library){
  const container=library.children[1];if(!container)return;
  const blocks=[...container.childNodes];mountBlocks(container,blocks,null,false);return;
 }
 // Na conclusão, os cinco grupos do questionário viram cinco telas, sem desmontar o formulário.
 setupFeedbackPages();
 // Na apresentação e na conclusão, cada seção original entra no fluxo de telas.
 const blocks=[...main.childNodes];mountBlocks(main,blocks,null,false);
}
function apply(){if(rebuilding)return;rebuilding=true;observer?.disconnect();try{rawMarkup=main.innerHTML;build()}catch(err){console.error('Paginação de telas:',err);main.innerHTML=rawMarkup}finally{observer?.observe(main,{childList:true});rebuilding=false}}
observer=new MutationObserver(records=>{if(records.some(r=>r.target===main))requestAnimationFrame(apply)});
observer.observe(main,{childList:true});
// Adaptação a largura/altura sem criar scroll vertical da página (inclusive rotação mobile).
let lastWidth=innerWidth,lastHeight=innerHeight;
window.addEventListener('resize',()=>{if(Math.abs(innerWidth-lastWidth)<3&&Math.abs(innerHeight-lastHeight)<3)return;lastWidth=innerWidth;lastHeight=innerHeight;if(!stage||!rawMarkup)return;observer.disconnect();main.innerHTML=rawMarkup;apply()},{passive:true});
document.addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(button && (button.id==='dp-context-back'||button.id==='dp-library-return')){
  e.preventDefault();e.stopImmediatePropagation();
  if(button.id==='dp-context-back'&&!main.querySelector('.library-layout')){location.hash='#home';return}
  location.hash=previousContext?.hash||'#home';return;
 }
 // Registra de qual aula/tela a pessoa entrou no acervo (sem alterar o progresso).
 if(button && (button.id==='library-top'||button.dataset.route==='library'||
   button.dataset.action==='open-infographics'||button.dataset.action==='open-modes-library'||
   button.dataset.infografico!==undefined)){
  if(!main.querySelector('.library-layout'))previousContext={hash:location.hash||'#home',key:currentKey,page:currentIndex};
 }
 const graphic=e.target.closest('.illustrations-intro img, .illustrations-intro .small-label');
 if(graphic){const open=graphic.closest('.illustrations-intro')?.querySelector('button[data-action="open-infographics"]');if(open){e.preventDefault();open.click();return}}
 const f=e.target.closest('button[data-dp-form-next],button[data-dp-form-back]');
 if(f){e.preventDefault();e.stopImmediatePropagation();const form=main.querySelector('#dp-feedback-form');const sets=[...form.querySelectorAll('fieldset')];
   if(f.hasAttribute('data-dp-form-next')){
     if(!sets[formPage].querySelector('input:checked')){const alert=sets[formPage].querySelector('input');alert?.focus();return}
     formPage=Math.min(sets.length-1,formPage+1);
   }else formPage=Math.max(0,formPage-1);
   form._dpDraw?.();return;
 }
 const b=e.target.closest('button[data-dp-next],button[data-dp-back]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(b.hasAttribute('data-dp-next')){if(currentIndex<pages.length-1)show(currentIndex+1)}
 else if(currentIndex>0)show(currentIndex-1);else if(lessonMode){main.querySelector('.dp-original-actions [data-action="previous"]')?.click()}
},{capture:true});
window.DP_APP_PAGINACAO={get status(){return {route:currentKey,pages:pages.length,current:currentIndex+1}},irPara:show};
})();
