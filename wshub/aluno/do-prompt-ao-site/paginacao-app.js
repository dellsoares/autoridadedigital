/* WS Hub · Paginação de aplicativo, sem alterações nos conteúdos ou nas regras de aprovação.
   Os elementos originais são movimentados entre telas, sem eliminar texto, atividades ou atributos.
   Apenas páginas de leitura são divididas; formulários permanecem íntegros. */
(()=>{'use strict';
const main=document.getElementById('conteudo');if(!main)return;
const indexByKey=new Map();
let formPage=0;
let observer, rebuilding=false, rawMarkup='', currentKey='', stage=null, pages=[], currentIndex=0, lessonMode=false, originalBar=null, workingContainer=null;
const reflowable=new Set(['DIV','SECTION','ARTICLE','ASIDE','UL','OL','BLOCKQUOTE','DETAILS','TABLE','TBODY','THEAD']);
const protectedTags=new Set(['BUTTON','INPUT','SELECT','TEXTAREA','LABEL','FORM','FIELDSET','FIGURE','IMG','A','PRE','SVG','IFRAME']);
const avoidSplit=['.visual-browser','.music-illustration','.analogia-wendell','.guided-intro','.prompt-controls','.download-panel','.infographic-card','.raio-item','.score-choice','.raio-heading','.raio-result','.final-flag','.top','.hero','.journey-card','.dp-no-split','.classify-row','.sequence-item','.library-tabs','.dp-feedback-form'];
function key(){const lesson=main.querySelector('.lesson-intro');if(lesson)return 'lesson|'+(lesson.querySelector('h1')?.textContent||location.hash||'')+'|'+(main.querySelector('.chapter-head .small-label')?.textContent||'');const lib=main.querySelector('.library-layout');if(lib)return 'library|'+(lib.querySelector('.library-tab.active')?.getAttribute('data-library')||'0');const final=main.querySelector('#dp-feedback-form');if(final)return 'final|feedback';return (location.hash||'home')+'|'+(main.querySelector('h1')?.textContent||'')}
function fit(page){return page.scrollHeight<=page.clientHeight+3}
function makePage(){const p=document.createElement('div');p.className='dp-screen';p.setAttribute('role','group');p.setAttribute('aria-label','Tela de conteúdo');workingContainer.appendChild(p);pages.push(p);return p}
function split(node){
 if(node.nodeType!==1||!reflowable.has(node.tagName)||avoidSplit.some(s=>node.matches(s)))return null;
 if(node.querySelector('form'))return null;
 if(node.tagName==='DETAILS')return node.querySelector('pre')?splitDetails(node):null;
 if(node.tagName==='TABLE')return null;
 // Separação somente em limites naturais: parágrafos, listas, cartões e critérios.
 const children=[...node.childNodes].filter(n=>n.nodeType===1||(n.nodeType===3&&n.textContent.trim()));
 if(children.length===1&&children[0].nodeType===1){
   const nested=split(children[0]);
   if(nested&&nested.length>1)return nested.map(piece=>{const shell=node.cloneNode(false);shell.appendChild(piece);return shell});
 }
 if(children.length<2)return null;
 // Nunca desmontar um contêiner se não houver pelo menos dois segmentos reais.
 if(children.length===2&&children[0]?.nodeType===1&&/^H[1-5]$/.test(children[0].tagName)){
   const candidate=children[1]?.nodeType===1&&children[1].tagName==='P'?splitInline(children[1],145):null;
   if(!candidate||candidate.length<2)return null;
 }
 if(node.matches('.modes,.journey,.score-grid,.light-inputs,.infographic-grid')){
   return children.map((child,i)=>{const shell=node.cloneNode(false);if(node.tagName==='OL')shell.start=(node.start||1)+i;shell.appendChild(child);return shell})
 }
 const result=[];let cursor=0;
 // Não deixa um título de cartão isolado numa tela vazia.
 if(children[0]?.nodeType===1&&/^H[1-5]$/.test(children[0].tagName)){
   const first=node.cloneNode(false),head=children[0],next=children[1];
   const fragments=next.nodeType===1&&next.tagName==='P'?splitInline(next,145):null;
   if(fragments&&fragments.length>1){first.append(head,fragments[0]);result.push(first);
     for(const frag of fragments.slice(1)){const shell=node.cloneNode(false);shell.append(frag);result.push(shell)}
   }else{first.append(head,next);result.push(first)}
   cursor=2;
 }
 for(let i=cursor;i<children.length;i++){
   const child=children[i];const fragments=child.nodeType===1&&child.tagName==='P'?splitInline(child,145):null;
   for(const bit of fragments||[child]){const shell=node.cloneNode(false);if(node.tagName==='OL')shell.start=(node.start||1)+i;shell.appendChild(bit);result.push(shell)}
 }
 return result.length>1?result:null;
}
function splitInline(node, maxChars=145){
 if(node.tagName!=='P'||node.querySelector('img,svg,button,input,select,textarea'))return null;
 const all=node.textContent||'';if(all.length<maxChars*1.3)return null;
 const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),nodes=[];let n;
 while((n=walker.nextNode()))nodes.push(n);
 if(!nodes.length)return null;
 const locate=offset=>{let remaining=offset;for(const textNode of nodes){const size=textNode.textContent.length;
   if(remaining<=size)return [textNode,remaining];remaining-=size}
   const last=nodes[nodes.length-1];return [last,last.textContent.length];};
 let start=0;const output=[];
 while(start<all.length){let end=Math.min(all.length,start+maxChars);
  if(end<all.length){const forward=all.indexOf(' ',end),back=all.lastIndexOf(' ',end);
   end=back>start+maxChars*.66?back+1:forward>0&&forward<end+25?forward+1:end}
  const range=document.createRange(),a=locate(start),b=locate(end);range.setStart(a[0],a[1]);range.setEnd(b[0],b[1]);
  const fragment=node.cloneNode(false);fragment.appendChild(range.cloneContents());
  output.push(fragment);start=end;
 }
 return output.length>1?output:null;
}
function splitDetails(details){
 const source=details.querySelector('pre'),summary=details.querySelector('summary');
 if(!source||!summary)return null;
 const chunks=splitLongPre(source);
 if(!chunks||chunks.length<2)return null;
 return chunks.map((chunk,i)=>{
  const wrapper=details.cloneNode(false);wrapper.open=true;
  wrapper.appendChild(i===0?summary:summary.cloneNode(true));wrapper.appendChild(chunk);
  return wrapper;
 });
}
function splitLongPre(node){
 if(node.tagName!=='PRE')return null;
 const lines=node.textContent.split('\n');
 if(lines.length<3)return null;
 const out=[];for(let i=0;i<lines.length;i+=5){const part=node.cloneNode(false);if(i)part.removeAttribute('id');part.textContent=lines.slice(i,i+5).join('\n')+(i+5<lines.length?'\n':'');out.push(part)}return out;
}
function splitTextBlock(node){
 if(!['P','LI'].includes(node.tagName)||node.children.length)return null;
 const words=(node.textContent||'').split(/(\s+)/);if(words.length<45)return null;
 const out=[];const size=52;for(let i=0;i<words.length;i+=size){const part=node.cloneNode(false);if(i)part.removeAttribute('id');part.textContent=words.slice(i,i+size).join('');out.push(part)}return out;
}
function appendNode(node,depth=0){
 if(node.nodeType===3&&!node.textContent.trim())return;
 let p=pages[pages.length-1];p.appendChild(node);
 if(fit(p))return;
 p.removeChild(node);
 if(p.childNodes.length&&depth<6){
   // Aproveita a área restante da tela antes de abrir outra: evita títulos isolados.
   const parts=split(node)||splitLongPre(node)||splitTextBlock(node);
   if(parts&&parts.length>1){for(const part of parts)appendNode(part,depth+1);return}
 }
 if(p.childNodes.length){p=makePage();p.appendChild(node);if(fit(p))return;p.removeChild(node)}
 if(depth<6){const parts=split(node)||splitLongPre(node)||splitTextBlock(node);
   if(parts&&parts.length>1){for(const part of parts)appendNode(part,depth+1);return}
 }
 // Em telas excepcionalmente pequenas ou cartões indivisíveis há rolagem interna, nunca na página inteira.
 p.appendChild(node);p.classList.add('dp-exception-scroll');makePage();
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
  if(next&&block.nodeType===1&&/^H[1-4]$/.test(block.tagName)&&pages[pages.length-1].childNodes.length){
    const testPage=pages[pages.length-1];testPage.append(block,next);
    const together=fit(testPage);testPage.removeChild(block);testPage.removeChild(next);
    if(!together)makePage();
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
