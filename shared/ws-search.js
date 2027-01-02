(()=>{'use strict';
if(document.querySelector('ws-site-search'))return;
const actions=document.querySelector('.header-actions');
if(!actions)return;
const host=document.createElement('ws-site-search');
host.className='header-search-trigger';
const contact=actions.querySelector('.header-contact');
actions.insertBefore(host,contact||actions.firstChild);
const root=host.attachShadow({mode:'open'});
const magnifier='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>';
root.innerHTML=`<style>
:host{all:initial;display:block;position:relative;flex:0 0 44px;width:44px;height:44px;z-index:150;font:15px/1.45 Inter,"Avenir Next",Avenir,Arial,sans-serif;color:#f8f7f2}
*{box-sizing:border-box}
button,input,a{font:inherit}
button{cursor:pointer}
button:focus-visible,input:focus-visible,a:focus-visible{outline:2px solid #F7C65B;outline-offset:3px}
#launch{width:44px;height:44px;display:grid;place-items:center;color:#F7C65B;background:#0b203a;border:1px solid rgba(247,198,91,.72);border-radius:4px;box-shadow:0 4px 16px #0005;padding:0;transition:color .18s ease,border-color .18s ease,background .18s ease}
#launch:hover,#launch:focus-visible{color:#fff;border-color:#fff;background:#102744}
#panel{position:absolute;top:calc(100% + 13px);right:0;bottom:auto;left:auto;width:min(440px,calc(100vw - 36px));max-height:min(75vh,560px);max-height:min(75dvh,560px);overflow:auto;background:#0b203a;border:1px solid rgba(247,198,91,.72);border-radius:10px;box-shadow:0 12px 40px #0009;padding:16px;z-index:160}
#panel[hidden],[hidden]{display:none!important}
.heading,.tabs,.controls{display:flex;align-items:center;gap:8px}
.heading{justify-content:space-between;margin-bottom:12px}
.heading strong{font-size:16px;color:#F7C65B}
#close{padding:3px 10px;font-size:22px;line-height:1.25;color:#F7C65B;background:#132b48;border:1px solid #ffffff28;border-radius:4px}
#close:hover{color:#fff}
.tabs button{flex:1;font-size:13px;color:#F7C65B;background:#132b48;border:1px solid #ffffff28;border-radius:4px;padding:9px 10px}
.tabs button[aria-pressed=true]{background:#F7C65B;border-color:#F7C65B;color:#10233c;font-weight:800}
input{width:100%;padding:12px;margin:12px 0 8px;color:#fff;background:#08182c;border:1px solid #8290a4;border-radius:4px}
input::placeholder{color:#acb7c6}
.controls button{font-size:13px;padding:6px 9px;color:#F7C65B;background:#132b48;border:1px solid #ffffff28;border-radius:4px}
#status{font-size:13px;color:#c5d0df;margin:8px 0}
#results{display:grid;gap:7px}
a.result{display:block;padding:10px;color:#f8f7f2;text-decoration:none;border:1px solid #ffffff25;border-radius:7px;background:#132b48}
a.result:hover{border-color:#F7C65B}
a.result strong{display:block;color:#F7C65B;font-size:14px}
a.result span{display:block;font-size:12px;color:#d0dae5;margin-top:4px;overflow-wrap:anywhere}
@media(max-width:480px){#panel{right:-46px;width:calc(100vw - 32px);padding:12px}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}
</style>
<button id="launch" type="button" aria-label="Abrir pesquisa" aria-expanded="false" aria-controls="panel" title="Pesquisar">${magnifier}</button>
<section id="panel" aria-label="Pesquisa" hidden>
  <div class="heading"><strong>Pesquisar</strong><button id="close" type="button" aria-label="Fechar pesquisa">×</button></div>
  <div class="tabs" role="group" aria-label="Escopo da pesquisa"><button id="site" type="button" aria-pressed="true">Todo o site</button><button id="page" type="button" aria-pressed="false">Nesta página</button></div>
  <input id="query" type="search" autocomplete="off" aria-label="Termo de pesquisa" placeholder="O que você procura?">
  <div id="controls" class="controls" hidden><button id="prev" type="button">Anterior</button><button id="next" type="button">Próximo</button></div>
  <div id="status" role="status" aria-live="polite">Digite pelo menos 2 caracteres.</div>
  <div id="results"></div>
</section>`;
const $=id=>root.getElementById(id),launch=$('launch'),panel=$('panel'),q=$('query'),status=$('status'),results=$('results');
let mode='site',indexPromise,marks=[],current=-1,timer,seq=0;
const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR');
const css=document.createElement('style');
css.textContent='::highlight(ws-search-match){background:#F7C65B;color:#101c30}::highlight(ws-search-current){background:#ff9e45;color:#101c30}mark[data-ws-search-mark]{background:#F7C65B!important;color:#101c30!important}mark[data-ws-search-mark].ws-current{background:#ff9e45!important}';
document.head.append(css);
const native=!!(window.CSS&&CSS.highlights&&window.Highlight);
function clear(){
  if(native){CSS.highlights.delete('ws-search-match');CSS.highlights.delete('ws-search-current')}
  else for(const m of marks){if(m.isConnected)m.replaceWith(document.createTextNode(m.textContent));}
  marks=[];current=-1;
}
function navigate(step){
  if(!marks.length)return;
  current=(current+step+marks.length)%marks.length;
  const m=marks[current];
  if(native){CSS.highlights.set('ws-search-current',new Highlight(m));m.startContainer.parentElement?.scrollIntoView({block:'center',behavior:'instant'});}
  else{marks.forEach(el=>el.classList.remove('ws-current'));m.classList.add('ws-current');m.scrollIntoView({block:'center',behavior:'instant'});}
  status.textContent=`${current+1} de ${marks.length} ocorrências`+(marks.length===500?' (limite de 500)':'');
}
function local(query){
  clear();
  const needle=normalize(query);
  if(!needle){status.textContent='Digite um termo válido.';return;}
  const scope=document.querySelector('main,[role="main"]')||document.body;
  const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT,{acceptNode(n){
    const p=n.parentElement;
    if(!p||!n.textContent.trim()||p.closest('script,style,noscript,template,textarea,input,select,button,[hidden],[aria-hidden="true"],ws-site-search,nav,header,footer,[contenteditable="true"]')||!p.getClientRects().length||getComputedStyle(p).visibility==='hidden')return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }});
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){
    if(marks.length>=500)break;
    const text=node.textContent;let folded='',map=[];
    for(let i=0;i<text.length;){const ch=String.fromCodePoint(text.codePointAt(i));const f=normalize(ch);for(let j=0;j<f.length;j++)map.push([i,i+ch.length]);folded+=f;i+=ch.length;}
    let pos=0,found=[];
    while((pos=folded.indexOf(needle,pos))!==-1&&marks.length+found.length<500){found.push([map[pos][0],map[pos+needle.length-1][1]]);pos+=needle.length;}
    if(!found.length)continue;
    if(native){for(const [a,b] of found){const r=new Range();r.setStart(node,a);r.setEnd(node,b);marks.push(r);}}
    else{const frag=document.createDocumentFragment();let last=0;for(const [a,b] of found){frag.append(text.slice(last,a));const m=document.createElement('mark');m.dataset.wsSearchMark='';m.textContent=text.slice(a,b);frag.append(m);marks.push(m);last=b;}frag.append(text.slice(last));node.replaceWith(frag);}
  }
  if(native&&marks.length)CSS.highlights.set('ws-search-match',new Highlight(...marks));
  if(marks.length)navigate(1);else status.textContent='Nenhuma ocorrência visível nesta página.';
}
async function global(query,token){
  status.textContent='Pesquisando…';
  try{
    indexPromise??=fetch('/shared/ws-search-index.json',{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error();return r.json()}).catch(e=>{indexPromise=null;throw e});
    const data=await indexPromise;
    if(token!==seq||mode!=='site')return;
    const words=normalize(query).split(/\s+/).filter(Boolean),phrase=normalize(query),found=[];
    for(const item of data){
      const t=normalize(item.title),d=normalize(item.description),b=normalize(item.text);
      if(!words.every(w=>t.includes(w)||d.includes(w)||b.includes(w)))continue;
      let score=0;for(const w of words)score+=(t.includes(w)?10:0)+(d.includes(w)?5:0)+(b.includes(w)?1:0);
      score+=(t.includes(phrase)?20:0)+(b.includes(phrase)?3:0);found.push({item,score});
    }
    found.sort((a,b)=>b.score-a.score||a.item.title.localeCompare(b.item.title,'pt-BR'));
    status.textContent=found.length?`${found.length} resultado(s)${found.length>20?' • exibindo os 20 mais relevantes':''}`:'Nenhum resultado encontrado.';
    for(const {item} of found.slice(0,20)){
      if(!item.url.startsWith('/')||item.url.startsWith('//'))continue;
      const a=document.createElement('a');a.className='result';a.href=item.url;
      const title=document.createElement('strong');title.textContent=item.title;
      const detail=document.createElement('span');const at=normalize(item.text).indexOf(words[0]);
      detail.textContent=at>=0?`${at>35?'…':''}${item.text.slice(Math.max(0,at-35),at+120)}…`:(item.description||item.url);
      a.append(title,detail);results.append(a);
    }
  }catch{if(token===seq)status.textContent='Pesquisa global indisponível. Tente novamente ou pesquise nesta página.';}
}
function search(){
  const token=++seq;clearTimeout(timer);clear();results.replaceChildren();
  const value=q.value.trim();
  if(value.length<2){status.textContent='Digite pelo menos 2 caracteres.';return;}
  if(mode==='page')local(value);else global(value,token);
}
function setMode(value){mode=value;$('site').setAttribute('aria-pressed',String(value==='site'));$('page').setAttribute('aria-pressed',String(value==='page'));$('controls').hidden=value!=='page';search();q.focus();}
function open(){panel.hidden=false;launch.setAttribute('aria-expanded','true');q.focus();}
function close(){panel.hidden=true;launch.setAttribute('aria-expanded','false');clearTimeout(timer);++seq;clear();results.replaceChildren();q.value='';status.textContent='Digite pelo menos 2 caracteres.';launch.focus();}
launch.addEventListener('click',()=>panel.hidden?open():close());
$('close').addEventListener('click',close);
$('site').addEventListener('click',()=>setMode('site'));
$('page').addEventListener('click',()=>setMode('page'));
q.addEventListener('input',()=>{++seq;clearTimeout(timer);timer=setTimeout(search,180)});
$('next').addEventListener('click',()=>navigate(1));
$('prev').addEventListener('click',()=>navigate(-1));
root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}else if(e.key==='Enter'&&e.target===q&&mode==='page'){e.preventDefault();navigate(e.shiftKey?-1:1)}});
})();
