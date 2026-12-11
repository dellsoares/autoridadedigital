/* WS Hub · Do prompt ao site · v3.0.0
   17 aulas em 4 etapas · mobile first expansivo · sem "Rever analogia" ·
   Major H sempre em círculo (com rascunho contínuo) · itens obrigatórios um por vez ·
   modal de confirmação ao sair do curso. */
(()=>{'use strict';
const D=window.DP_DADOS;
if(!D||!Array.isArray(D.lessons)){document.body.textContent='Não foi possível carregar dados.js.';return;}

const LESSONS=D.lessons,TOTAL=LESSONS.length;
const GROUPS=[
  {id:0,name:'Aquecimento',sub:'Primeiros passos com IA e segurança',icon:'✧'},
  {id:1,name:'Criar',sub:'Da pesquisa ao primeiro site',icon:'◈'},
  {id:2,name:'Publicar',sub:'Do arquivo ao link público',icon:'◎'},
  {id:3,name:'Evoluir',sub:'Do site à interação',icon:'✦'}
];
const AVATAR_CIRCLE_SRC='/assets/major-h/major-h-avatar-160.webp';
const STEP_NAMES=['Entenda','Descubra','Pratique','Use o prompt','Confira'];
const MODES_TIP='O curso funciona 100% no modo gratuito. O modo Turbo é apenas uma sugestão opcional para quem já paga alguma ferramenta de IA — pagar não substitui pesquisa nem revisão.';

let KEY='wshub:do-prompt-ao-site:progresso:v3';
const defaultState=()=>({
  completed:{},maxStep:{},discovery:{},practical:{},promptDone:{},
  notes:{},draftText:'',checkpoints:{},majorViewed:{},majorPresented:{},
  answers:{},published:false,current:0,step:0,welcomeSeen:false,
  activeLibrary:0,focusGraphic:'',subtab:{},
  raioX:{before:{},after:{},saved:false,phase:'before'},
  lighthouse:{before:{},after:{},error:'',phase:'before',saved:false}
});
let S=defaultState();
try{const old=JSON.parse(localStorage.getItem(KEY)||'null');if(old&&typeof old==='object')S={...S,...old}}catch(_){}

const $=(q,root=document)=>root.querySelector(q);
const $$=(q,root=document)=>[...root.querySelectorAll(q)];
const main=$('#conteudo');
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(_){}};
const completed=()=>LESSONS.filter(l=>S.completed[l.id]).length;
const allowed=i=>i===0||LESSONS.slice(0,i).every(l=>!!S.completed[l.id]);
const currentLesson=()=>LESSONS[Math.max(0,Math.min(S.current,TOTAL-1))];
const maxStep=l=>Number(S.maxStep[l.id]||0);
const countGroup=g=>LESSONS.filter(l=>l.group===g&&S.completed[l.id]).length;
const totalGroup=g=>LESSONS.filter(l=>l.group===g).length;

let route='home',previousRoute='home',majorOpen=false,majorActiveKey=null,majorSelectedKey=null,majorHistoryOpen=false,majorMode='dica',toastTimer=0,pendingExitHref='',feedbackPage=0;

function notify(msg){
  const el=$('#toast');if(!el)return;
  el.textContent=msg;el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el.classList.remove('show'),3000);
}

/* Modal nativo de saída segura */
function askExit(href){
  const dlg=$('#ws-exit-dialog');
  if(!dlg){location.href=href;return;}
  pendingExitHref=href;
  closeMenu();
  try{if(!dlg.open)dlg.showModal()}catch(_){dlg.setAttribute('open','')}
}
function cancelExit(){
  pendingExitHref='';
  const dlg=$('#ws-exit-dialog');
  if(dlg&&dlg.open)dlg.close();
}

function closeMenu(){
  const rail=$('#rail');if(!rail)return;
  rail.classList.remove('open');
  const shade=$('#mobile-shade');if(shade)shade.hidden=true;
  const btn=$('#menu-button');if(btn)btn.setAttribute('aria-expanded','false');
}

function header(){
  const n=completed(),pct=TOTAL?Math.round(n/TOTAL*100):0;
  if($('#side-percent'))$('#side-percent').textContent=pct+'%';
  if($('#side-count'))$('#side-count').textContent=`${n} de${TOTAL} aulas`;
  if($('#side-bar'))$('#side-bar').style.width=pct+'%';
  if($('#top-state'))$('#top-state').textContent=n===TOTAL?'Trilha concluída':`${n}/${TOTAL} aulas`;
  $('.live')?.classList.toggle('finished',n===TOTAL);
  const back=$('#context-back');
  if(back){
    back.hidden=route!=='library';
    back.textContent=previousRoute==='lesson'?'← Voltar à aula':'← Voltar ao curso';
  }
  renderNav();
}

function renderNav(){
  const nav=$('#course-nav');if(!nav)return;
  let html='';
  for(const g of GROUPS){
    const list=LESSONS.map((l,idx)=>({l,idx})).filter(x=>x.l.group===g.id);
    html+=`<div class="nav-group"><div class="nav-group-name"><span>${g.icon} ${g.id} ·${esc(g.name)}</span><small>${countGroup(g.id)}/${list.length}</small></div>`;
    for(const item of list){
      const l=item.l,idx=item.idx,locked=!allowed(idx),isActive=route==='lesson'&&S.current===idx;
      html+=`<button type="button" class="navbtn ${isActive?'active':''} ${S.completed[l.id]?'done':''}" data-open-lesson="${idx}" ${locked?'disabled title="Conclua as aulas anteriores"':''} ${isActive?'aria-current="step"':''}><span class="num">${S.completed[l.id]?'✓':locked?'🔒':esc(l.id)}</span><span class="navbtn-text">${esc(l.title)}<small>${S.completed[l.id]?'Concluída':locked?'Aguardando desbloqueio':`Etapa ${g.id}`}</small></span></button>`;
    }
    html+='</div>';
  }
  html+=`<div class="nav-extra">
    <button type="button" class="navbtn ${route==='home'?'active':''}" data-