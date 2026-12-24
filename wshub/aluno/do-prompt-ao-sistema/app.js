/* WS Hub · Do prompt ao sistema · v1.0.0
   12 aulas em 4 etapas · mobile first expansivo · avatar circular com rascunho contínuo ·
   itens obrigatórios um por vez · modal de confirmação ao sair do curso. */
(()=>{'use strict';
const D=window.DPS_DADOS;
if(!D||!Array.isArray(D.lessons)){document.body.textContent='Não foi possível carregar dados.js.';return;}

const LESSONS=D.lessons,TOTAL=LESSONS.length;
const GROUPS=[
  {id:0,name:'Aquecimento',sub:'Do chat solto à rotina segura',icon:'✧'},
  {id:1,name:'Base e contexto',sub:'Mapa, fontes limpas e regras',icon:'◈'},
  {id:2,name:'Assistentes e fluxos',sub:'Especialistas, cadernos e revisão',icon:'◎'},
  {id:3,name:'Automação e controle',sub:'Conexões sem código e governança',icon:'✦'}
];
const AVATAR_CIRCLE_SRC='/assets/major-h/major-h-avatar-160.webp';
const STEP_NAMES=['Entenda','Descubra','Pratique','Use o prompt','Confira'];
const MODES_TIP='O curso funciona 100% no modo gratuito. O modo Turbo é apenas uma opção para quem já assina alguma ferramenta — pagar não substitui base limpa nem revisão humana.';

let KEY='wshub:do-prompt-ao-sistema:progresso:v1';
const defaultState=()=>({
  completed:{},maxStep:{},discovery:{},practical:{},promptDone:{},
  notes:{},draftText:'',checkpoints:{},majorViewed:{},majorPresented:{},
  answers:{},current:0,step:0,welcomeSeen:false,activeLibrary:0,focusGraphic:''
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
const groupById=id=>GROUPS.find(g=>g.id===id)||GROUPS[0];

let route='home',previousRoute='home',majorOpen=false,majorActiveKey=null,majorSelectedKey=null,majorHistoryOpen=false,majorMode='dica',toastTimer=0,pendingExitHref='';

function notify(msg){
  const el=$('#toast');if(!el)return;
  el.textContent=msg;el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el.classList.remove('show'),3000);
}

function askExit(href){
  const dlg=$('#ws-exit-dialog');
  if(!dlg){location.href=href;return;}
  pendingExitHref=href;closeMenu();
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
  if($('#side-count'))$('#side-count').textContent=`${n} de ${TOTAL} aulas`;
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
    html+=`<div class="nav-group"><div class="nav-group-name"><span>${g.icon} ${g.id} · ${esc(g.name)}</span><small>${countGroup(g.id)}/${list.length}</small></div>`;
    for(const item of list){
      const l=item.l,idx=item.idx,locked=!allowed(idx),isActive=route==='lesson'&&S.current===idx;
      html+=`<button type="button" class="navbtn ${isActive?'active':''} ${S.completed[l.id]?'done':''}" data-open-lesson="${idx}" ${locked?'disabled title="Conclua as aulas anteriores"':''} ${isActive?'aria-current="step"':''}><span class="num">${S.completed[l.id]?'✓':locked?'🔒':esc(l.id)}</span><span class="navbtn-text">${esc(l.title)}<small>${S.completed[l.id]?'Concluída':locked?'Aguardando desbloqueio':`Etapa ${g.id}`}</small></span></button>`;
    }
    html+='</div>';
  }
  html+=`<div class="nav-extra">
    <button type="button" class="navbtn ${route==='home'?'active':''}" data-route="home"><span class="num">⌂</span><span class="navbtn-text">Apresentação do curso<small>Mapa das 4 etapas</small></span></button>
    <button type="button" class="navbtn ${route==='library'&&S.activeLibrary!==6?'active':''}" data-route="library"><span class="num">♧</span><span class="navbtn-text">Biblioteca do aluno<small>Prompts, guias e dicas</small></span></button>
    <button type="button" class="navbtn ${route==='library'&&S.activeLibrary===6?'active':''}" data-action="open-infographics"><span class="num">▣</span><span class="navbtn-text">Infográficos<small>Mapas liberados por aula</small></span></button>
    <button type="button" class="navbtn ${route==='final'?'active':''}" data-route="final" ${completed()!==TOTAL?'disabled':''}><span class="num">★</span><span class="navbtn-text">Avaliação e certificado<small>${completed()===TOTAL?'Disponível':'Após as 12 aulas'}</small></span></button>
  </div>`;
  nav.innerHTML=html;
}

function navigate(where){
  if(where==='library'&&route!=='library')previousRoute=route;
  retireMajor(false);route=where;closeMenu();
  history.replaceState(null,'',where==='lesson'?`#aula-${currentLesson().id.replace('.','-')}`:`#${where}`);
  render();scrollToTop();
}
function scrollToTop(){
  const target=main.getBoundingClientRect().top+scrollY-75;
  window.scrollTo({top:Math.max(0,target),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}

const ANALOGIAS={
  '0.1':{intro:'Improvisar funciona uma vez; um sistema é o arranjo que se repete com qualidade.',points:[['Chat avulso','Você explica tudo do zero a cada conversa.'],['Sistema','Contexto, regras e formato ficam prontos.'],['Previsibilidade','Menos retrabalho e menos respostas genéricas.'],['Controle','A IA rascunha; você aprova.']]},
  '0.2':{intro:'Separe o que vai para o palco do que fica trancado no cofre.',points:[['Seguro','Serviços, FAQ público, tom de voz e regras gerais.'],['Privado','CPF, senhas, dados bancários e prontuários ficam fora.'],['Anonimização','Troque nomes reais por marcadores como [CLIENTE].'],['Foco','Escolha uma única rotina para começar.']]},
  '1.1':{intro:'Antes de ligar os cabos, desenhe o mapa do palco.',points:[['Entrada','O que dispara ou chega para a tarefa.'],['Consulta','Quais fatos reais precisam ser checados.'],['Saída','O formato exato que você quer receber.'],['Simplicidade','Mapeie em 1 página antes de automatizar.']]},
  '1.2':{intro:'A base de conhecimento é a partitura oficial na estante.',points:[['Fonte única','Reúna fatos confirmados em um arquivo limpo.'],['Sem invenção','Se não está na base, a IA avisa em vez de chutar.'],['Higiene','Retire dados desatualizados ou contraditórios.'],['Formato','Arquivos .txt ou .md leves funcionam em qualquer lugar.']]},
  '1.3':{intro:'Boas regras definem o que fazer — e principalmente o que não fazer.',points:[['Papel','Quem o assistente é e para quem responde.'],['Tom','Direto, humano e sem clichês publicitários.'],['Limites','Proíba promessas e números sem prova.'],['Padrão','Exija sempre a mesma estrutura de saída.']]},
  '2.1':{intro:'Treine um integrante fixo para uma função clara.',points:[['Especialista','Um assistente focado rende mais que um faz-tudo.'],['Memória fixa','Instruções e base anexadas uma única vez.'],['Gratuito','Skills no Gemini ou Projetos no Claude já resolvem.'],['Teste','Valide antes de colocar na rotina.']]},
  '2.2':{intro:'Quando a resposta precisa de prova, aponte a página exata.',points:[['Fonte fechada','O caderno responde só pelo que você subiu.'],['Citações','Clique no número para conferir o trecho original.'],['Cruzar arquivos','Ideal para manuais, catálogos e FAQs longos.'],['Confiança','Reduz drasticamente invenções.']]},
  '2.3':{intro:'Separar gravação, mixagem e revisão evita atropelo.',points:[['Triagem','Primeiro entenda e classifique o pedido.'],['Rascunho','Depois gere o texto usando a base.'],['Revisão','Rode um checklist curto antes de aprovar.'],['Qualidade','Etapas curtas erram muito menos.']]},
  '2.4':{intro:'Descubra o chiado na passagem de som, não no show.',points:[['Fora do escopo','Teste perguntas que não estão na base.'],['Pressão','Teste pedidos de prazo ou desconto inexistente.'],['Ajuste na raiz','Corrija a regra no manual, não só no chat.'],['Evolução','Cada erro vira melhoria permanente.']]},
  '3.1':{intro:'Automação é uma fila de dominós controlada por você.',points:[['Gatilho','O evento que inicia o fluxo.'],['Filtro','A trava que decide se segue ou para.'],['Ação da IA','Processa a entrada com prompt curto.'],['Rascunho','Entrega pronta para sua aprovação final.']]},
  '3.2':{intro:'O pedido entra de um lado e o rascunho aparece pronto do outro.',points:[['Entrada real','Formulário, planilha ou e-mail.'],['Variáveis','Passe só o texto necessário para a IA.'],['Destino seguro','Planilha ou pasta de rascunhos.'],['Teste fictício','Valide antes de ligar no público.']]},
  '3.3':{intro:'O sistema acelera o caminho e espera o seu sinal verde.',points:[['Humano no comando','Aprovação obrigatória antes de enviar.'],['Limites','Defina teto de uso e alertas.'],['Manutenção','10 minutos por semana mantêm a base viva.'],['Responsabilidade','A assinatura final é sempre sua.']]}
};

const INFOGRAFICOS=[
  {lesson:'1.1',file:'infografico-1-1-chat-vs-sistema.webp',title:'Do pedido solto ao sistema repetível'},
  {lesson:'1.2',file:'infografico-1-2-base-de-conhecimento.webp',title:'Anatomia da base de conhecimento (RAG prático)'},
  {lesson:'2.1',file:'infografico-2-1-anatomia-do-assistente.webp',title:'A anatomia de um assistente especialista'},
  {lesson:'2.3',file:'infografico-2-3-fluxo-encadeado.webp',title:'Fluxo encadeado de IA (cadeia de execução)'},
  {lesson:'3.1',file:'infografico-3-1-gatilho-filtro-acao.webp',title:'Anatomia da automação sem código (no-code)'},
  {lesson:'3.3',file:'infografico-3-3-governanca-e-revisao.webp',title:'Governança e controle: o sistema seguro'}
];

function intro(){
  const next=LESSONS.findIndex((l,i)=>allowed(i)&&!S.completed[l.id]);
  return `<div class="home-shell">
    <section class="hero">
      <div class="hero-content">
        <span class="kicker">WS Hub · Formação prática · 100% online</span>
        <h1>Do prompt <em>ao sistema</em></h1>
        <p>${esc(D.course.subtitle)}</p>
        <p><strong>${esc(D.course.tagline)}</strong></p>
        <div class="hero-actions">
          <button type="button" class="btn btn-gold" data-open-lesson="${next>=0?next:0}">${completed()?'Continuar minha jornada':'Começar minha jornada'} →</button>
          <button type="button" class="btn btn-ghost" data-route="library">Abrir biblioteca</button>
        </div>
      </div>
      <img src="assets/do-prompt-ao-sistema-identidade.webp" width="640" height="640" alt="Identidade visual de Do prompt ao sistema" fetchpriority="high">
    </section>
    <div class="journey">
      ${GROUPS.map(g=>{
        const done=countGroup(g.id),tot=totalGroup(g.id);
        return `<article class="journey-card ${done===tot&&tot>0?'done':''}">
          <span class="journey-num">${g.icon} ETAPA ${g.id}</span>
          <h3>${esc(g.name)}</h3>
          <p>${esc(g.sub)}.</p>
          <small>${done} de ${tot} aulas concluídas</small>
        </article>`;
      }).join('')}
    </div>
    <div class="major-inline">
      <img src="${AVATAR_CIRCLE_SRC}" alt="Avatar circular de orientação" onerror="this.hidden=true">
      <div>
        <p><strong>Antes de começar:</strong> ${esc(D.course.prereq)} ${esc(MODES_TIP)}</p>
        <button type="button" class="btn btn-ghost" data-action="open-modes-library">Entender grátis e Turbo</button>
      </div>
    </div>
    <aside class="notice">
      <strong>Como funciona a jornada?</strong>
      <p>Cada aula tem 5 passos rápidos. Você interage, salva suas regras no rascunho contínuo e conclui o checkpoint para liberar a próxima aula. Seu progresso é sincronizado automaticamente com o WS Hub.</p>
    </aside>
  </div>`;
}

function lessonHeader(l){
  const n=Math.max(0,Math.min(4,S.step)),ms=maxStep(l),g=groupById(l.group);
  return `<section class="lesson-intro">
    <div>
      <span class="kicker">ETAPA ${g.id} · ${esc(g.name)} · AULA ${esc(l.id)}</span>
      <h1>${esc(l.title)}</h1>
      <p class="lesson-goal">${esc(l.goal||'')}</p>
    </div>
    <div class="lesson-badges"><span class="lesson-step-count">Passo ${n+1} de 5</span></div>
  </section>
  <nav class="step-track" aria-label="Passos desta aula">
    ${STEP_NAMES.map((name,i)=>{
      const canJump=i<=ms||S.completed[l.id];
      return `<button type="button" class="step-pill ${i<n?'done':i===n?'active':''}" data-jump-step="${i}" ${canJump?'':'disabled'} aria-current="${i===n?'step':'false'}"><span class="bar"></span><span>${i+1}. ${name}</span></button>`;
    }).join('')}
  </nav>`;
}

function actionBar(l,{allow=false,text='Continuar',action='next-step'}={}){
  return `<div class="action-bar">
    <button type="button" class="btn btn-ghost" data-action="previous">← ${S.step===0?'Mapa do curso':'Voltar'}</button>
    <button type="button" class="btn btn-gold" data-action="${action}" ${allow?'':'disabled'}>${text} →</button>
    <p>${S.step<4?'Conclua esta tela para avançar.':'Conclua a verificação para liberar a próxima aula.'}</p>
  </div>`;
}

function sectionMarkup(l,onlyExplain=false){
  const parts=l.sections||[];
  const selected=onlyExplain?parts.filter(p=>/explica/i.test(p.title)):parts.filter(p=>!/explica/i.test(p.title));
  return selected.map(p=>`<section class="white-card"><h3>${esc(p.title)}</h3>${p.html}</section>`).join('');
}

function stageVisual(l){
  const a=ANALOGIAS[l.id];if(!a)return '';
  const asset=l.avatar||'assets/wendell-analogia-1-1.webp';
  const graphic=INFOGRAFICOS.find(g=>g.lesson===l.id);
  return `<aside class="analogia-destaque" aria-label="Analogia da aula">
    <div class="analogia-copy">
      <span class="small-label">Analogia para guardar</span>
      <p class="analogia-intro">${esc(a.intro)}</p>
      <ul class="analogia-pontos">${a.points.map(([t,p])=>`<li><strong>${esc(t)}:</strong> ${esc(p)}</li>`).join('')}</ul>
      ${graphic?`<button type="button" class="analogia-graphic-preview" data-infografico="${esc(l.id)}"><img src="assets/${esc(graphic.file)}" width="104" height="58" loading="lazy" alt="${esc(graphic.title)}"><span><b>Infográfico desta aula</b><small>Abrir na biblioteca →</small></span></button>`:''}
    </div>
    <figure class="analogia-figure"><img src="${esc(asset)}" alt="Ilustração da aula ${esc(l.id)}" width="210" height="225" loading="lazy" decoding="async"></figure>
  </aside>`;
}

function openingStep(l){
  return `<div class="chapter-head"><span class="small-label">1 · Entenda</span><strong>Conceito essencial</strong></div>
  <div class="chapter-body">
    <div class="study-quote">${l.opening_html||''}</div>
    ${stageVisual(l)}
    <div class="section-stack">${sectionMarkup(l,true)||`<section class="white-card"><h3>O ponto principal</h3>${l.opening_html||''}</section>`}</div>
    ${actionBar(l,{allow:true,text:'Entendi, quero experimentar'})}
  </div>`;
}

const discoverySpec={
  '0.1':{type:'choice',question:'Qual abordagem gera resultados mais consistentes em tarefas repetitivas?',items:['Explicar tudo do zero em um chat novo toda semana.','Montar um assistente com base de fatos, regras fixas e formato de saída.'],correct:1,why:'Sistemas preservam contexto e regras, evitando improviso a cada execução.'},
  '0.2':{type:'classify_step',question:'Classifique cada item antes de colocar na base de conhecimento.',items:[['Política pública de prazos e horários do serviço','Pode usar','São dados públicos do negócio e orientam respostas corretas.'],['Planilha com CPF e endereço residencial de clientes','Não colar na IA','Dados pessoais sensíveis devem ser protegidos pela LGPD.'],['FAQ aprovado com dúvidas reais de visitantes','Pode usar','Ajuda o assistente a responder sem inventar informações.']],options:['Pode usar','Não colar na IA']},
  '1.1':{type:'choice',question:'O que deve vir primeiro antes de escolher uma ferramenta de automação?',items:['Assinar um plano pago com vários conectores.','Mapear entrada, fonte de consulta, saída esperada e ponto de revisão humana.'],correct:1,why:'Sem mapear o processo, a automação apenas acelera falhas.'},
  '1.2':{type:'choice',question:'O que o assistente deve fazer quando uma pergunta não está na base de conhecimento?',items:['Completar a resposta com algo que pareça provável.','Informar claramente que o dado não consta na base e encaminhar para confirmação humana.'],correct:1,why:'Regra de fonte fechada evita promessas falsas e alucinações.'},
  '1.3':{type:'hotspots',question:'Descubra os 4 blocos de uma boa instrução de sistema.',items:[['Papel','Função','Define quem o assistente é e qual tarefa executa.'],['Fonte','Verdade','Indica que ele só deve consultar os arquivos anexados.'],['Limites','Proibições','Bloqueia clichês, invenções e promessas sem prova.'],['Formato','Saída','Padroniza tamanho, estrutura e próximos passos.']]},
  '2.1':{type:'choice',question:'Qual estratégia costuma funcionar melhor ao criar assistentes?',items:['Criar um único assistente para fazer vendas, jurídico, financeiro e suporte.','Criar um assistente especialista focado em uma rotina específica.'],correct:1,why:'Assistentes focados seguem regras com muito mais precisão.'},
  '2.2':{type:'choice',question:'Qual é a principal vantagem de um caderno de fontes como o NotebookLM?',items:['Criar textos sem precisar de nenhum documento.','Responder ancorado nos arquivos enviados, com citações clicáveis do trecho original.'],correct:1,why:'As citações permitem auditar rapidamente se a informação está correta.'},
  '2.3':{type:'order',question:'Toque nas etapas de um fluxo encadeado na ordem correta.',items:['Entrada','Triagem','Rascunho','Revisão automática','Aprovação humana']},
  '2.4':{type:'choice',question:'O assistente errou uma resposta durante o teste. Qual a correção mais duradoura?',items:['Corrigir apenas na conversa atual e encerrar.','Ajustar a regra na instrução de sistema ou atualizar a base e testar novamente.'],correct:1,why:'Ajustar na instrução ou na base evita que o erro volte a acontecer.'},
  '3.1':{type:'hotspots',question:'Toque nos 4 blocos de uma automação sem código.',items:[['Gatilho','Evento inicial','Dispara o fluxo (ex.: novo formulário enviado).'],['Filtro','Condição','Verifica se o item atende às regras antes de seguir.'],['Ação da IA','Processamento','Classifica e prepara o rascunho no padrão.'],['Entrega','Controle','Salva na planilha ou rascunho para aval humano.']]},
  '3.2':{type:'choice',question:'Qual é o destino mais seguro para a primeira automação conectada a um formulário?',items:['Enviar e-mail automático direto ao cliente sem leitura.','Salvar o rascunho em uma planilha ou pasta de rascunhos para revisão humana.'],correct:1,why:'Criar rascunhos acelera o trabalho mantendo controle total de qualidade.'},
  '3.3':{type:'choice',question:'Por que um sistema com IA precisa de manutenção semanal rápida?',items:['Porque preços, prazos e serviços mudam e a base precisa continuar fiel à realidade.','Porque a ferramenta apaga seus arquivos toda sexta-feira.'],correct:0,why:'Base desatualizada faz até o melhor assistente responder errado.'}
};

function discoveryStep(l){
  const spec=discoverySpec[l.id],passed=!!S.discovery[l.id];
  let w='';
  if(spec.type==='choice'){
    const chosen=S.answers['d-'+l.id];
    w=`<p class="quiz-label">${esc(spec.question)}</p>
    <div class="choice-grid">${spec.items.map((v,i)=>`<button class="choice ${chosen===i?(i===spec.correct?'good':'bad'):''}" data-choice="${i}" type="button"><strong>Opção ${String.fromCharCode(65+i)}</strong><span>${esc(v)}</span></button>`).join('')}</div>
    ${chosen!==undefined?`<div class="feedback ${passed?'success':'warning'}" role="status">${passed?'✓ Correto. ':'Tente novamente. '}${esc(spec.why)}</div>`:''}`;
  }else if(spec.type==='hotspots'){
    const visited=S.answers['vis-'+l.id]||[];
    w=`<p class="quiz-label">${esc(spec.question)}</p>
    <div class="card-grid">${spec.items.map(([label,term,text],i)=>`<button class="choice ${visited.includes(i)?'good':''}" data-hotspot="${i}" type="button"><strong>${esc(label)} ${visited.includes(i)?'✓':'+'}</strong><span>${visited.includes(i)?esc(term+' — '+text):'Toque para revelar'}</span></button>`).join('')}</div>
    <p class="mini-info">${visited.length} de ${spec.items.length} revelados.</p>`;
  }else if(spec.type==='classify_step'){
    const idx=Number(S.answers['cs-idx-'+l.id]||0),doneCount=Math.min(idx,spec.items.length);
    if(passed||idx>=spec.items.length){
      w=`<p class="quiz-label">${esc(spec.question)}</p><div class="feedback success">✓ Todos os ${spec.items.length} itens foram classificados corretamente.</div><button type="button" class="btn btn-ghost" data-action="reset-classify-step">Refazer atividade</button>`;
    }else{
      const [stmt,,hint]=spec.items[idx],fb=S.answers['cs-fb-'+l.id]||'',lastPicked=S.answers['cs-pick-'+l.id]||'';
      w=`<div class="step-counter-row"><p class="quiz-label">${esc(spec.question)}</p><span class="step-counter-pill">Item ${doneCount+1} de ${spec.items.length}</span></div>
      <div class="card-statement">${esc(stmt)}</div>
      <div class="tactile-options">${spec.options.map(opt=>`<button type="button" class="tactile-btn ${lastPicked===opt?'bad':''}" data-classify-step="${esc(opt)}">${esc(opt)}</button>`).join('')}</div>
      ${fb?`<div class="feedback warning" role="status">${esc(fb)} ${esc(hint)}</div>`:''}`;
    }
  }else if(spec.type==='order'){
    const seq=S.answers['seq-'+l.id]||[];
    w=`<p class="quiz-label">${esc(spec.question)}</p>
    <div class="sequence">
      <div class="sequence-queue">${spec.items.map((v,i)=>`<button type="button" class="sequence-item" data-seq="${i}" ${seq.includes(i)?'disabled':''}>${esc(v)}</button>`).join('')}</div>
      <div class="sequence-result">${seq.length?seq.map(i=>`<span class="sequence-pill">${esc(spec.items[i])}</span>`).join(''):'<span class="mini-info">Toque nos passos acima na ordem certa.</span>'}</div>
      <button type="button" class="btn btn-ghost" data-action="reset-seq">Recomeçar sequência</button>
      ${S.answers['seq-feedback-'+l.id]?`<div class="feedback ${passed?'success':'warning'}">${esc(S.answers['seq-feedback-'+l.id])}</div>`:''}
    </div>`;
  }
  return `<div class="chapter-head"><span class="small-label">2 · Descubra</span><strong>Interação rápida</strong></div>
  <div class="chapter-body"><section class="checkpoint">${w}</section>${actionBar(l,{allow:passed,text:'Seguir para a prática'})}</div>`;
}

function practiceStep(l){
  const practical=S.practical[l.id]||'';
  let parts=sectionMarkup(l,false);
  if(!parts)parts=`<section class="white-card"><h3>Aplique ao seu processo</h3>${l.opening_html||''}</section>`;
  return `<div class="chapter-head"><span class="small-label">3 · Pratique</span><strong>Ação na sua rotina</strong></div>
  <div class="chapter-body">
    ${parts}
    <section class="checkpoint">
      <h3>Registre sua prática</h3>
      <p>Anote o que você mapeou, configurou ou testou nesta aula. Você pode enviar direto para o rascunho contínuo no botão circular.</p>
      <div class="input-row">
        <label for="practical-note">Minha anotação nesta aula</label>
        <textarea id="practical-note" class="form-control" rows="4" placeholder="Escreva sua decisão ou resultado...">${esc(practical)}</textarea>
      </div>
      <div class="practice-meta">
        <p class="mini-info">Mínimo de 12 caracteres. Salvo automaticamente.</p>
        <button type="button" class="btn btn-ghost" data-action="send-note-draft">+ Enviar para rascunho</button>
      </div>
    </section>
    ${actionBar(l,{allow:practical.trim().length>=12,text:'Ir para o prompt'})}
  </div>`;
}

function promptStep(l){
  const copied=!!S.promptDone[l.id];
  return `<div class="chapter-head"><span class="small-label">4 · Use o prompt</span><strong>Gratuito primeiro, Turbo opcional</strong></div>
  <div class="chapter-body">
    <section class="prompt-card">
      <span class="small-label">Prompt ${esc(l.id)}</span>
      <h3>${esc(l.prompt_title)}</h3>
      <p>Substitua os trechos entre colchetes pelas informações reais da sua rotina e revise o resultado antes de usar.</p>
      <details class="prompt-details" open><summary>Ver prompt completo</summary><pre id="prompt-text">${esc(l.prompt)}</pre></details>
      <div class="prompt-controls">
        <button class="btn btn-gold" type="button" data-action="copy-prompt">⧉ Copiar prompt</button>
        <button class="btn btn-ghost" type="button" data-action="mark-prompt">Já utilizei ou adaptei</button>
      </div>
    </section>
    <div class="modes">
      <section class="mode"><span class="mode-chip">Rota principal</span><h3>Modo gratuito</h3>${l.free_html||''}</section>
      <section class="mode"><span class="mode-chip">Opcional</span><h3>Modo Turbo</h3>${l.turbo_html||''}</section>
    </div>
    <p class="mode-reminder">${esc(MODES_TIP)}</p>
    ${copied?'<div class="feedback success">✓ Etapa do prompt registrada.</div>':''}
    ${actionBar(l,{allow:copied,text:'Ir para a conferência'})}
  </div>`;
}

function inputField(id,label,placeholder=''){
  const val=S.checkpoints[currentLesson().id]?.[id]||'';
  return `<div class="input-row"><label for="cp-${id}">${esc(label)}</label><input class="form-control" id="cp-${id}" data-cp="${id}" type="text" autocomplete="off" placeholder="${esc(placeholder)}" value="${esc(val)}"></div>`;
}
function checkItem(id,label){
  const yes=!!S.checkpoints[currentLesson().id]?.[id];
  return `<label class="check-line"><input type="checkbox" data-cp="${id}" ${yes?'checked':''}><span>${esc(label)}</span></label>`;
}
function selectField(id,label,options){
  const val=S.checkpoints[currentLesson().id]?.[id]||'';
  return `<div class="input-row"><label for="cp-${id}">${esc(label)}</label><select class="form-control" data-cp="${id}" id="cp-${id}"><option value="">Escolha</option>${options.map(([v,t])=>`<option value="${esc(v)}" ${val===v?'selected':''}>${esc(t)}</option>`).join('')}</select></div>`;
}

const checkpointSpecs={
  '0.1':{checks:[['task','Identifiquei a tarefa repetitiva que vou trabalhar'],['diff','Entendi a diferença entre pedido avulso e sistema']]},
  '0.2':{select:[['mode','Qual processo você vai usar no curso?',[['proprio','Uma rotina real do meu trabalho/negócio'],['modelo','Um dos 3 modelos de treino']],null]],checks:[['lgpd','Confirmo que não enviarei senhas nem dados privados de terceiros à IA']]},
  '1.1':{fields:[['entrada','Entrada da rotina'],['fonte','Fonte de consulta'],['saida','Formato da saída esperada']]},
  '1.2':{checks:[['limpo','Montei meu arquivo-base apenas com fatos confirmados'],['sem_inven','Incluí a regra de avisar quando faltar informação']]},
  '1.3':{fields:[['papel','Papel do assistente'],['proibicao','Uma proibição clara'],['formato','Formato fixo de entrega']]},
  '2.1':{checks:[['criado','Configurei meu assistente especialista'],['testado','Rodei o primeiro teste com base anexada']]},
  '2.2':{checks:[['caderno','Testei uma consulta em fonte fechada'],['citacao','Conferi a citação no trecho original']]},
  '2.3':{checks:[['etapas','Dividi a tarefa em entrada, rascunho e revisão'],['revisao','Apliquei o checklist de revisão automática']]},
  '2.4':{fields:[['erro','Cenário difícil testado'],['ajuste','Ajuste feito na instrução ou base']]},
  '3.1':{select:[['gatilho','O que inicia uma automação?',[['Gatilho','Gatilho'],['Filtro','Filtro'],['Entrega','Entrega']],'Gatilho'],['filtro','O que decide se o fluxo segue ou para?',[['Filtro','Filtro'],['Gatilho','Gatilho'],['Entrega','Entrega']],'Filtro']]},
  '3.2':{fields:[['entrada_auto','Entrada escolhida (formulário, planilha ou e-mail)'],['destino_auto','Onde o rascunho é salvo']],checks:[['ficticio','Testei com um exemplo fictício controlado']]},
  '3.3':{checks:[['humano','Mantive aprovação humana antes de envios externos'],['privacidade','Revisei higiene de dados e limites de uso'],['semanal','Defini minha rotina semanal de manutenção']]}
};

function checkpointStep(l){
  const spec=checkpointSpecs[l.id]||{},msg=S.answers['checkpoint-error-'+l.id]||'';
  const f=(spec.fields||[]).map(([id,t])=>inputField(id,t)).join('');
  const sels=(spec.select||[]).map(([id,label,options])=>selectField(id,label,options)).join('');
  const cks=(spec.checks||[]).map(([id,label])=>checkItem(id,label)).join('');
  return `<div class="chapter-head"><span class="small-label">5 · Confira</span><strong>Concluir e liberar próxima aula</strong></div>
  <div class="chapter-body">
    <div class="white-card"><h3>${esc(l.checkpoint_title||'Checkpoint')}</h3>${l.checkpoint_html||''}</div>
    <section class="checkpoint"><h3>Registre sua confirmação</h3>${f}${sels}${cks?`<div class="check-list">${cks}</div>`:''}${msg?`<div role="alert" class="feedback warning">${esc(msg)}</div>`:''}${S.completed[l.id]?'<div class="feedback success">✓ Aula concluída e sincronizada com o WS Hub.</div>':''}</section>
    <div class="action-bar">
      <button type="button" class="btn btn-ghost" data-action="previous">← Voltar</button>
      <button type="button" class="btn btn-gold" data-action="complete-checkpoint">${S.completed[l.id]?'Ir para a próxima aula':'Concluir aula e desbloquear'} →</button>
    </div>
  </div>`;
}

function renderLesson(){
  const l=currentLesson();
  S.step=Math.min(S.step,S.completed[l.id]?4:maxStep(l));
  const builders=[openingStep,discoveryStep,practiceStep,promptStep,checkpointStep];
  main.innerHTML=lessonHeader(l)+`<article class="chapter-card">${builders[S.step](l)}</article>`;
  showMajorFor(l);save();
}

function render(){
  header();
  if(route==='home'){main.innerHTML=intro();showMajorFor(null);}
  else if(route==='lesson')renderLesson();
  else if(route==='library')renderLibrary();
  else if(route==='final')renderFinal();
  else{main.innerHTML=intro();showMajorFor(null);}
}

function openLesson(i){
  if(!Number.isInteger(i)||i<0||i>=TOTAL||!allowed(i)){notify('Conclua a aula anterior para desbloquear.');return;}
  S.current=i;S.step=S.completed[LESSONS[i].id]?0:Math.min(S.step,maxStep(LESSONS[i]));
  save();navigate('lesson');
}

function nextStep(){
  const l=currentLesson();if(S.step>=4)return;
  const ready=[true,!!S.discovery[l.id],String(S.practical[l.id]||'').trim().length>=12,!!S.promptDone[l.id]][S.step];
  if(!ready){notify('Conclua a atividade desta tela antes de avançar.');return;}
  S.maxStep[l.id]=Math.max(maxStep(l),S.step+1);S.step++;save();renderLesson();scrollToTop();
}
function previousStep(){
  if(S.step===0){navigate('home');return;}
  S.step=Math.max(0,S.step-1);save();renderLesson();scrollToTop();
}

function retireMajor(markViewed=false){
  const panel=$('#wma-panel'),launch=$('#major-launch'),aside=$('#ws-major-aluno');
  if(markViewed&&majorActiveKey){S.majorViewed[majorActiveKey]=true;save();}
  majorOpen=false;majorActiveKey=null;majorSelectedKey=null;majorHistoryOpen=false;
  if(panel)panel.hidden=true;if(launch)launch.setAttribute('aria-expanded','false');if(aside)aside.hidden=true;
}

function majorContent(key,mode){
  const l=LESSONS.find(x=>x.id===key)||currentLesson();
  if(!l)return {label:'Orientação',title:'Do prompt ao sistema',text:MODES_TIP};
  if(mode==='desafio'){
    const spec=discoverySpec[l.id];
    return {label:'Desafio da aula',title:l.full_title,text:(spec?.question||'Conclua a atividade interativa desta aula.')+'\n\nVocê pode tentar quantas vezes precisar.'};
  }
  if(mode==='conclusao'){
    const spec=checkpointSpecs[l.id],tasks=(spec?.checks||[]).map(x=>'• '+x[1]);
    return {label:'Checklist de conclusão',title:l.full_title,text:(tasks.length?tasks.join('\n'):'Preencha os campos do checkpoint.')+'\n\nDepois clique em concluir para registrar no WS Hub.'};
  }
  return {label:'Dica desta aula',title:l.full_title,text:l.major||'Revise cada etapa com calma antes de avançar.'};
}

function updateMajorContent(){
  if(!majorActiveKey)return;
  const isDraft=majorMode==='rascunho';
  if($('#major-guide-view'))$('#major-guide-view').hidden=isDraft;
  if($('#major-draft-view'))$('#major-draft-view').hidden=!isDraft;
  $$('#ws-major-aluno [data-major-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.majorMode===majorMode)));
  if(isDraft){const area=$('#major-draft-area');if(area&&area.value!==S.draftText)area.value=S.draftText||'';return;}
  const content=majorContent(majorSelectedKey||majorActiveKey,majorMode);
  if($('#major-label'))$('#major-label').textContent=content.label;
  if($('#major-title'))$('#major-title').textContent=content.title;
  if($('#major-message'))$('#major-message').textContent=content.text;
  const actions=$('#major-history-actions'),history=$('#major-history-list');
  const lessonIndex=LESSONS.findIndex(x=>x.id===majorActiveKey),hasPrevious=lessonIndex>0;
  if(actions){
    actions.hidden=!hasPrevious;
    actions.querySelector('[data-major-history]')?.setAttribute('aria-expanded',String(majorHistoryOpen));
    const currentBtn=actions.querySelector('[data-major-current]');
    if(currentBtn)currentBtn.hidden=!hasPrevious||majorSelectedKey===majorActiveKey;
  }
  if(history){
    history.hidden=!hasPrevious||!majorHistoryOpen;
    if(!history.hidden)history.innerHTML=LESSONS.slice(0,lessonIndex).map(x=>`<button type="button" data-major-lesson="${esc(x.id)}">Aula ${esc(x.id)} · ${esc(x.title)}</button>`).join('');
  }
}

function startMajor(mode='dica'){
  if(!majorActiveKey)majorActiveKey=currentLesson().id;
  majorOpen=true;majorMode=mode;majorSelectedKey=majorActiveKey;majorHistoryOpen=false;
  updateMajorContent();
  if($('#wma-panel'))$('#wma-panel').hidden=false;
  if($('#major-launch'))$('#major-launch').setAttribute('aria-expanded','true');
}
function closeMajor(markViewed=true){
  if(!majorOpen)return;
  if(markViewed&&majorActiveKey){S.majorViewed[majorActiveKey]=true;save();}
  majorOpen=false;
  if($('#wma-panel'))$('#wma-panel').hidden=true;
  if($('#major-launch'))$('#major-launch').setAttribute('aria-expanded','false');
}
function showMajorFor(l){
  const aside=$('#ws-major-aluno');if(!aside)return;
  const key=route==='lesson'&&l?l.id:null;
  if(!key){retireMajor(false);return;}
  if(majorActiveKey!==key){majorActiveKey=key;majorSelectedKey=key;if(majorMode!=='rascunho')majorMode='dica';majorHistoryOpen=false;}
  if(!S.majorPresented[key]){S.majorPresented[key]=true;save();}
  aside.hidden=false;if($('#wma-panel'))$('#wma-panel').hidden=!majorOpen;updateMajorContent();
}

function appendCurrentLessonToDraft(){
  const l=currentLesson(),note=String(S.practical[l.id]||'').trim(),cp=S.checkpoints[l.id]||{};
  const cpLines=Object.entries(cp).filter(([,v])=>typeof v==='string'&&v.trim()).map(([k,v])=>`- ${k}: ${v.trim()}`);
  const block=`\n[${l.full_title}]\n${note?`Prática: ${note}\n`:''}${cpLines.length?cpLines.join('\n')+'\n':''}`.trim();
  S.draftText=(S.draftText?S.draftText.trim()+'\n\n':'')+block+'\n';save();
  const area=$('#major-draft-area');if(area)area.value=S.draftText;
  notify('Anotações da aula adicionadas ao rascunho.');
}

function validateCheckpoint(l){
  const spec=checkpointSpecs[l.id]||{},cp=S.checkpoints[l.id]||{};
  if((spec.fields||[]).some(([id])=>String(cp[id]||'').trim().length<3)){S.answers['checkpoint-error-'+l.id]='Preencha os campos com informações específicas antes de avançar.';return false;}
  if((spec.checks||[]).some(([id])=>!cp[id])){S.answers['checkpoint-error-'+l.id]='Assinale todos os itens do checklist para confirmar.';return false;}
  for(const [id,_,__,correct] of spec.select||[]){
    if(!cp[id]||(correct!==null&&cp[id]!==correct)){S.answers['checkpoint-error-'+l.id]='Revise sua seleção antes de concluir esta aula.';return false;}
  }
  delete S.answers['checkpoint-error-'+l.id];return true;
}

let checkpointBusy=false;
async function completeCheckpoint(){
  const l=currentLesson();if(checkpointBusy)return;
  if(!S.completed[l.id]){
    if(!validateCheckpoint(l)){save();renderLesson();return;}
    checkpointBusy=true;
    const button=$('[data-action="complete-checkpoint"]');
    if(button){button.disabled=true;button.textContent='Registrando conclusão…';}
    try{
      const idx=LESSONS.findIndex(x=>x.id===l.id);
      await window.WSDPS.saveModule(idx);
      S.completed[l.id]=true;save();notify('Aula concluída e registrada no WS Hub.');
    }catch(err){
      S.answers['checkpoint-error-'+l.id]=err.message||'Não foi possível registrar a conclusão.';
      save();renderLesson();return;
    }finally{checkpointBusy=false;}
  }
  const next=S.current+1;
  if(next<TOTAL)openLesson(next);else navigate('final');
}

function downloadText(filename,text){
  const blob=new Blob([text],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
async function copyText(s){
  try{await navigator.clipboard.writeText(s);return true;}
  catch(_){const t=document.createElement('textarea');t.value=s;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();return ok;}
}

const EXTRA_PROMPTS=[
  {title:'Auditar base de conhecimento desatualizada',text:'Leia minha base de conhecimento abaixo e marque trechos que mencionam datas antigas, promessas vagas ou informações que precisam de revisão periódica: [COLE A BASE].'},
  {title:'Criar 5 perguntas-teste difíceis para o assistente',text:'Com base neste manual de assistente: [COLE O MANUAL], crie 5 perguntas difíceis (incluindo 2 fora do escopo) para eu testar se ele inventa informações.'},
  {title:'Simplificar resposta longa de automação',text:'Reescreva este modelo de saída para caber em no máximo 4 linhas no WhatsApp, mantendo tom humano e um próximo passo claro: [COLE O MODELO].'},
  {title:'Documentar um fluxo para outra pessoa operar',text:'Transforme este passo a passo da minha automação em um guia de 1 página para que outra pessoa da equipe consiga pausar, testar e atualizar sem quebrar nada: [COLE O FLUXO].'}
];

const reviewLink='https://g.page/r/CT0vb5s-JIV1EAE/review';

function renderLibrary(){
  const tabs=['Biblioteca de prompts','Evitar alucinações','Glossário','Grátis ou pago?','Primeiros socorros','Acervo de dicas','Infográficos'];
  const a=Math.min(6,Math.max(0,S.activeLibrary));
  const lib=D.library[Math.min(a,D.library.length-1)];
  let content='';
  if(a<5){
    content=`<section class="library-entry"><h2>${esc(lib.title)}</h2>${lib.html}</section>`;
  }else if(a===5){
    const maxIdx=Math.max(S.current,...LESSONS.map((x,j)=>S.completed[x.id]?j:-1));
    content=`<section class="library-entry"><h2>Acervo de dicas das aulas</h2><p>As orientações liberadas conforme seu avanço ficam reunidas aqui.</p><div class="major-library-list">${LESSONS.filter((_,i)=>i<=maxIdx).map(l=>`<article class="major-library-item"><img src="${AVATAR_CIRCLE_SRC}" alt="" onerror="this.hidden=true"><div><strong>${esc(l.full_title)}</strong><p>${esc(l.major||'')}</p></div></article>`).join('')}</div></section>`;
  }else{
    const lastReached=Math.max(Number(S.current||0),...LESSONS.map((x,i)=>S.completed[x.id]?i:-1));
    const available=INFOGRAFICOS.filter(g=>LESSONS.findIndex(l=>l.id===g.lesson)<=lastReached);
    const ordered=available.slice().sort((x,y)=>(x.lesson===S.focusGraphic?-1:y.lesson===S.focusGraphic?1:LESSONS.findIndex(l=>l.id===x.lesson)-LESSONS.findIndex(l=>l.id===y.lesson)));
    content=`<section class="library-entry"><h2>Biblioteca de infográficos</h2><p>Os mapas visuais são liberados conforme você chega em cada aula.</p></section>${ordered.length?`<div class="infographic-grid">${ordered.map(g=>`<article class="infographic-card"><a href="assets/${esc(g.file)}" target="_blank" rel="noopener noreferrer"><img src="assets/${esc(g.file)}" loading="lazy" width="1280" height="720" alt="${esc(g.title)}"></a><div class="infographic-info"><span>Aula ${esc(g.lesson)}</span><h3>${esc(g.title)}</h3><a href="assets/${esc(g.file)}" target="_blank" rel="noopener noreferrer">Ampliar infográfico</a></div></article>`).join('')}</div>`:'<div class="notice"><strong>O primeiro infográfico é liberado na aula 1.1.</strong><p>Continue sua jornada para desbloquear os mapas visuais.</p></div>'}`;
  }
  if(a===0){
    content+=`<div class="download-panel"><div><strong>${TOTAL} prompts das aulas + 4 extras</strong><p>Baixe todos em um único arquivo de texto.</p></div><button type="button" class="btn btn-gold" data-action="download-prompts">Baixar prompts (.txt)</button></div>
    <section class="finish-card"><h2>Prompts das aulas</h2>${LESSONS.map(l=>`<details class="prompt-details"><summary>${esc(l.prompt_title)} · ${esc(l.title)}</summary><pre>${esc(l.prompt)}</pre><div style="padding:12px"><button type="button" class="btn btn-ghost" data-copy-library="${esc(l.id)}">Copiar prompt</button></div></details>`).join('')}</section>
    <section class="finish-card"><h2>Prompts complementares</h2>${EXTRA_PROMPTS.map((p,i)=>`<details class="prompt-details"><summary>Extra ${i+1} · ${esc(p.title)}</summary><pre>${esc(p.text)}</pre><div style="padding:12px"><button type="button" class="btn btn-ghost" data-copy-extra="${i}">Copiar prompt</button></div></details>`).join('')}</section>`;
  }
  if(a===3)content=`<div class="library-mode-guide"><strong>Modo gratuito e modo Turbo</strong><p>${esc(MODES_TIP)}</p></div>`+content;
  main.innerHTML=`<header class="resource-head"><span class="kicker">ACERVO PERMANENTE · WS HUB</span><h1>Biblioteca do aluno</h1><p>Prompts, guias, glossário, dicas e infográficos liberados ao longo do curso.</p></header>
  <div class="library-layout"><nav class="library-tabs" aria-label="Seções da biblioteca">${tabs.map((t,i)=>`<button type="button" class="library-tab ${i===a?'active':''}" data-library="${i}" ${i===a?'aria-current="page"':''}>${i+1}. ${esc(t)}</button>`).join('')}</nav><div>${content}</div></div>`;
  showMajorFor(null);
}

const COURSE_FEEDBACK=[
  ['A formação ajudou você a compreender o tema?',['Muito','Em parte','Pouco']],
  ['Os exemplos servem para a sua rotina?',['Sim','Em parte','Não']],
  ['Como foi a clareza do material?',['Excelente','Adequada','Pode melhorar']],
  ['Quando pretende colocar algo em prática?',['Imediatamente','Em breve','Ainda não sei']]
];
let feedbackBusy=false,certificateBusy=false;

function renderFinal(){
  if(completed()!==TOTAL){
    main.innerHTML=`<header class="resource-head"><h1>Conclusão ainda bloqueada</h1><p>Conclua todas as ${TOTAL} aulas para liberar a avaliação e o certificado.</p></header><button type="button" class="btn btn-gold" data-open-lesson="${LESSONS.findIndex(l=>!S.completed[l.id])}">Continuar minha jornada</button>`;
    showMajorFor(null);return;
  }
  const st=window.WSDPS.status,student=st.student||{};
  if(st.masterPreview){main.innerHTML='<header class="resource-head"><span class="kicker">WS Hub · Prévia administrativa</span><h1>Revisão Master da formação</h1><p>Conteúdo liberado para consulta. Esta prévia não registra avaliação, não altera matrícula real e não emite certificado.</p></header><section class="finish-card"><h2>Ambiente Master</h2><p>Use a navegação do curso para revisar as aulas, atividades e materiais.</p></section>';showMajorFor(null);return;}
  let content=`<header class="resource-head"><span class="kicker">CONCLUSÃO · WS HUB</span><h1>Você chegou até aqui!</h1><p>Responda à avaliação rápida para liberar seu certificado oficial.</p></header>
  <div class="completion-bars">${GROUPS.map(g=>`<article><strong>${countGroup(g.id)}/${totalGroup(g.id)}</strong><span>${esc(g.name)}</span></article>`).join('')}</div>
  <div class="final-flag"><span class="star">★</span><div><strong>Jornada concluída (${TOTAL}/${TOTAL} aulas).</strong><br>Base pronta · Assistente validado · Sistema no ar</div></div>`;
  if(!st.feedbackConcluido){
    content+=`<section class="finish-card"><span class="small-label">Antes do certificado</span><h2>Como foi sua experiência?</h2><form id="dp-feedback-form" class="dp-feedback-form">${COURSE_FEEDBACK.map(([q,opts],i)=>`<fieldset><legend>${i+1}. ${esc(q)}</legend>${opts.map(opt=>`<label><input type="radio" name="f${i}" value="${esc(opt)}" required> ${esc(opt)}</label>`).join('')}</fieldset>`).join('')}<fieldset><legend>5. De 1 a 10, que nota você dá para esta formação?</legend><div class="dp-scores">${Array.from({length:10},(_,i)=>`<label><input type="radio" name="nota" value="${i+1}" required> ${i+1}</label>`).join('')}</div></fieldset><button class="btn btn-gold" type="submit">Enviar avaliação ao WS Hub</button></form><p role="alert" id="dp-feedback-error" class="feedback warning" hidden></p></section>`;
  }else{
    content+=`<section class="google-review-card"><span class="small-label">Convite opcional</span><h2>Quer deixar sua opinião no Google?</h2><p>Se o curso ajudou você, uma avaliação sincera ajuda outras pessoas a encontrarem novas formações do WS Hub.</p><div class="review-actions"><a class="btn btn-gold" href="${esc(reviewLink)}" target="_blank" rel="noopener noreferrer">Avaliar no Google ↗</a><button type="button" class="btn btn-ghost" data-action="skip-review">Ir para o certificado →</button></div></section>
    <section class="finish-card" id="certificado-oficial"><h2>Seu certificado oficial</h2><p>Feedback registrado. Emita agora o certificado de <strong>${esc(student.nome||'participante')}</strong>.</p><button type="button" class="btn btn-gold" data-action="print-cert">${st.certificadoEmitido?'Reimprimir certificado oficial (PDF)':'Gerar certificado oficial (PDF)'}</button><p role="alert" id="dp-cert-error" class="feedback warning" hidden></p></section>`;
  }
  main.innerHTML=content;showMajorFor(null);
}

async function sendFeedback(e){
  e.preventDefault();if(feedbackBusy)return;
  const form=e.target,answers=COURSE_FEEDBACK.map((_,i)=>form.querySelector('input[name="f'+i+'"]:checked')?.value),score=Number(form.querySelector('input[name="nota"]:checked')?.value||0);
  if(answers.some(x=>!x)||!Number.isInteger(score)||score<1||score>10){notify('Responda às cinco perguntas.');return;}
  feedbackBusy=true;const button=form.querySelector('[type="submit"]');button.disabled=true;button.textContent='Enviando avaliação…';
  try{await window.WSDPS.feedback(answers,score);notify('Avaliação recebida no WS Hub.');renderFinal();}
  catch(err){const out=$('#dp-feedback-error');if(out){out.hidden=false;out.textContent=err.message||'Não foi possível enviar.';}button.disabled=false;button.textContent='Tentar novamente';}
  finally{feedbackBusy=false;}
}

async function printCert(){
  if(certificateBusy)return;certificateBusy=true;
  const b=$('[data-action="print-cert"]');if(b){b.disabled=true;b.textContent='Preparando certificado…';}
  try{await window.WSDPS.emitirCertificado();notify('Certificado emitido pelo WS Hub.');renderFinal();}
  catch(err){const out=$('#dp-cert-error');if(out){out.hidden=false;out.textContent=err.message||'Falha ao emitir certificado.';}if(b){b.disabled=false;b.textContent='Tentar novamente';}}
  finally{certificateBusy=false;}
}

function checkHash(){
  const hash=location.hash.slice(1);
  if(/^aula-[0-3]-[1-4]$/.test(hash)){
    const index=LESSONS.findIndex(l=>'aula-'+l.id.replace('.','-')===hash);
    if(index>=0&&allowed(index)){S.current=index;route='lesson';return;}
  }
  route=['home','library','final'].includes(hash)?hash:'home';
}

function welcome(){
  const modal=$('#ws-ia-boas-vindas');if(S.welcomeSeen||!modal)return;
  try{modal.showModal()}catch(_){modal.setAttribute('open','')}
  modal.addEventListener('cancel',e=>e.preventDefault());
}

function onClick(ev){
  const exitLink=ev.target.closest('a[data-confirm-exit]');
  if(exitLink){ev.preventDefault();askExit(exitLink.href);return;}
  const el=ev.target.closest('button');if(!el)return;
  if(el.id==='welcome-start'){S.welcomeSeen=true;save();$('#ws-ia-boas-vindas')?.close();return;}
  if(el.id==='ws-exit-cancel'){cancelExit();return;}
  if(el.id==='ws-exit-confirm'){const href=pendingExitHref||'/wshub/';cancelExit();location.href=href;return;}
  if(el.id==='menu-button'){const open=$('#rail').classList.toggle('open');$('#mobile-shade').hidden=!open;el.setAttribute('aria-expanded',String(open));return;}
  if(el.id==='library-top'){navigate('library');return;}
  if(el.id==='context-back'){navigate(previousRoute==='lesson'?'lesson':'home');return;}
  if(el.id==='major-launch'){majorOpen?closeMajor(true):startMajor(majorMode);return;}
  if(el.classList.contains('wma-close')){closeMajor(true);return;}
  if(el.dataset.majorMode){majorMode=el.dataset.majorMode;updateMajorContent();return;}
  if(el.dataset.majorHistory!==undefined){majorHistoryOpen=!majorHistoryOpen;updateMajorContent();return;}
  if(el.dataset.majorCurrent!==undefined){majorSelectedKey=majorActiveKey;majorHistoryOpen=false;majorMode='dica';updateMajorContent();return;}
  if(el.dataset.majorLesson!==undefined){
    const currentIdx=LESSONS.findIndex(x=>x.id===majorActiveKey),idx=LESSONS.findIndex(x=>x.id===el.dataset.majorLesson);
    if(currentIdx>0&&idx>=0&&idx<currentIdx){majorSelectedKey=LESSONS[idx].id;majorMode='dica';majorHistoryOpen=false;updateMajorContent();}
    return;
  }
  if(el.dataset.draftAppend!==undefined){appendCurrentLessonToDraft();return;}
  if(el.dataset.draftCopy!==undefined){copyText(S.draftText||'').then(ok=>notify(ok?'Rascunho copiado.':'Nada para copiar.'));return;}
  if(el.dataset.draftDownload!==undefined){downloadText('rascunho-do-prompt-ao-sistema.txt',S.draftText||'');notify('Rascunho baixado.');return;}
  if(el.dataset.draftClear!==undefined){if(confirm('Limpar todo o rascunho contínuo?')){S.draftText='';save();const area=$('#major-draft-area');if(area)area.value='';notify('Rascunho limpo.');}return;}
  if(el.dataset.jumpStep!==undefined){
    const target=Number(el.dataset.jumpStep),l=currentLesson();
    if(target>=0&&target<=4&&(target<=maxStep(l)||S.completed[l.id])){S.step=target;save();renderLesson();scrollToTop();}
    return;
  }
  if(el.dataset.route){navigate(el.dataset.route);return;}
  if(el.dataset.openLesson!==undefined){openLesson(Number(el.dataset.openLesson));return;}
  if(el.dataset.infografico!==undefined){S.focusGraphic=el.dataset.infografico;S.activeLibrary=6;save();navigate('library');return;}
  if(el.dataset.library!==undefined){S.activeLibrary=Number(el.dataset.library);save();renderLibrary();scrollToTop();return;}
  if(el.dataset.copyLibrary){const l=LESSONS.find(x=>x.id===el.dataset.copyLibrary);if(l)copyText(l.prompt).then(ok=>notify(ok?'Prompt copiado.':'Selecione para copiar.'));return;}
  if(el.dataset.copyExtra!==undefined){const x=EXTRA_PROMPTS[Number(el.dataset.copyExtra)];if(x)copyText(x.text).then(ok=>notify(ok?'Prompt complementar copiado.':'Selecione para copiar.'));return;}
  if(el.dataset.choice!==undefined){const l=currentLesson(),spec=discoverySpec[l.id],a=Number(el.dataset.choice);S.answers['d-'+l.id]=a;S.discovery[l.id]=a===spec.correct;save();renderLesson();return;}
  if(el.dataset.hotspot!==undefined){const l=currentLesson(),spec=discoverySpec[l.id],a=Number(el.dataset.hotspot),key='vis-'+l.id,visited=S.answers[key]||[];if(!visited.includes(a))visited.push(a);S.answers[key]=visited;if(visited.length===spec.items.length)S.discovery[l.id]=true;save();renderLesson();return;}
  if(el.dataset.classifyStep!==undefined){
    const l=currentLesson(),spec=discoverySpec[l.id],idx=Number(S.answers['cs-idx-'+l.id]||0),picked=el.dataset.classifyStep,[,correct]=spec.items[idx]||[];
    if(picked===correct){S.answers['cs-idx-'+l.id]=idx+1;delete S.answers['cs-fb-'+l.id];delete S.answers['cs-pick-'+l.id];if(idx+1>=spec.items.length)S.discovery[l.id]=true;}
    else{S.answers['cs-pick-'+l.id]=picked;S.answers['cs-fb-'+l.id]='Ainda não é essa categoria.';}
    save();renderLesson();return;
  }
  if(el.dataset.seq!==undefined){
    const l=currentLesson(),spec=discoverySpec[l.id],a=Number(el.dataset.seq),key='seq-'+l.id,seq=S.answers[key]||[];
    if(a===seq.length){seq.push(a);S.answers[key]=seq;if(seq.length===spec.items.length){S.discovery[l.id]=true;S.answers['seq-feedback-'+l.id]='Sequência correta!';}else delete S.answers['seq-feedback-'+l.id];}
    else{S.answers['seq-feedback-'+l.id]='Esse passo vem depois. Tente o próximo da ordem.';}
    save();renderLesson();return;
  }
  const act=el.dataset.action;if(!act)return;
  const l=currentLesson();
  switch(act){
    case 'open-modes-library':S.activeLibrary=3;save();navigate('library');break;
    case 'open-infographics':S.activeLibrary=6;save();navigate('library');break;
    case 'previous':previousStep();break;
    case 'next-step':nextStep();break;
    case 'send-note-draft':appendCurrentLessonToDraft();startMajor('rascunho');break;
    case 'reset-classify-step':S.answers['cs-idx-'+l.id]=0;delete S.answers['cs-fb-'+l.id];delete S.answers['cs-pick-'+l.id];S.discovery[l.id]=false;save();renderLesson();break;
    case 'reset-seq':delete S.answers['seq-'+l.id];delete S.answers['seq-feedback-'+l.id];S.discovery[l.id]=false;save();renderLesson();break;
    case 'copy-prompt':copyText(l.prompt).then(ok=>{if(ok){S.promptDone[l.id]=true;save();renderLesson();notify('Prompt copiado.');}else notify('Selecione o texto para copiar.');});break;
    case 'mark-prompt':S.promptDone[l.id]=true;save();renderLesson();break;
    case 'complete-checkpoint':completeCheckpoint();break;
    case 'skip-review':document.getElementById('certificado-oficial')?.scrollIntoView({behavior:'smooth',block:'start'});break;
    case 'download-prompts':downloadText('Do_prompt_ao_sistema_prompts.txt',LESSONS.map(x=>`${x.prompt_title}\n${x.prompt}\n`).concat(EXTRA_PROMPTS.map((x,i)=>`Extra ${i+1} · ${x.title}\n${x.text}\n`)).join('\n---\n\n'));break;
    case 'print-cert':printCert();break;
  }
}

function onInput(ev){
  if(ev.target.id==='major-draft-area'){S.draftText=ev.target.value;save();return;}
  const l=currentLesson();if(!l)return;
  if(ev.target.id==='practical-note'){S.practical[l.id]=ev.target.value;save();const b=$('[data-action="next-step"]');if(b)b.disabled=ev.target.value.trim().length<12;return;}
  if(ev.target.dataset.cp){S.checkpoints[l.id]??={};S.checkpoints[l.id][ev.target.dataset.cp]=ev.target.type==='checkbox'?ev.target.checked:ev.target.value;save();}
}

document.addEventListener('submit',e=>{if(e.target.id==='dp-feedback-form')sendFeedback(e);});
document.addEventListener('click',onClick);
document.addEventListener('input',onInput);
document.addEventListener('change',onInput);
$('#mobile-shade')?.addEventListener('click',closeMenu);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&majorOpen)closeMajor(true);});
document.addEventListener('click',e=>{if(majorOpen&&!$('#ws-major-aluno')?.contains(e.target))closeMajor(true);},true);
window.addEventListener('hashchange',()=>{checkHash();render();});

function keyHash(v){let h=2166136261;for(const c of String(v||'')){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}

main.innerHTML='<section class="resource-head"><h1>Verificando sua inscrição…</h1><p>Recuperando o progresso no WS Hub.</p></section>';
window.WSDPS.ready.then(({student})=>{
  KEY='wshub:do-prompt-ao-sistema:aluno:v1:'+keyHash(String(student.id||student.email||student.nome||'aluno').trim().toLowerCase());
  const restored=(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(_){return {}}})();
  const remoteCount=Array.isArray(student.aulasConcluidas)?student.aulasConcluidas.length:0;
  const localCount=Object.values(restored.completed||{}).filter(Boolean).length;
  const restartDetected=localCount>remoteCount;
  S=restartDetected?{...defaultState(),notes:restored.notes||{},draftText:restored.draftText||''}:{...defaultState(),...restored};
  S.majorViewed=(S.majorViewed&&typeof S.majorViewed==='object')?S.majorViewed:{};
  S.majorPresented=(S.majorPresented&&typeof S.majorPresented==='object')?S.majorPresented:{};
  S.completed={};
  for(const index of student.aulasConcluidas||[]){
    const i=Number(index);
    if(Number.isInteger(i)&&i>=0&&i<TOTAL){S.completed[LESSONS[i].id]=true;S.maxStep[LESSONS[i].id]=4;}
  }
  const first=LESSONS.findIndex(l=>!S.completed[l.id]);
  if(first>=0&&S.current>first)S.current=first;
  if(restartDetected){S.current=0;S.step=0;history.replaceState(null,'','#aula-0-1');}
  save();checkHash();render();welcome();
}).catch(err=>{
  main.innerHTML='<section class="resource-head"><h1>Não foi possível abrir a formação</h1><p id="dp-boot-error"></p><a class="btn btn-gold" href="/wshub/aluno/?ref=do-prompt-ao-sistema">Voltar ao login</a></section>';
  const out=$('#dp-boot-error');if(out)out.textContent=err.message||'Confirme a inscrição e a configuração online no WS Hub.';
});
})();