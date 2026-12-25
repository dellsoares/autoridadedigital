/* WS Hub · Do prompt ao site · v3.0.0
   17 aulas em 4 etapas · mobile first expansivo · sem "Rever analogia" ·
   avatar circular (com rascunho contínuo) · itens obrigatórios um por vez ·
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
  answers:{},published:false,current:0,step:0,welcomeSeen:false,recapHeard:false,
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
const groupById=id=>GROUPS.find(g=>g.id===id)||GROUPS[0];

let route='home',previousRoute='home',majorOpen=false,majorActiveKey=null,majorSelectedKey=null,majorHistoryOpen=false,majorMode='dica',toastTimer=0,pendingExitHref='',recapMaxTime=0;

const recapDlg=$('#ws-recap-dialog'),recapAudio=$('#ws-recap-audio'),recapBtn=$('#ws-recap-continue');
if(recapDlg){
  recapDlg.addEventListener('cancel',e=>{if(!S.recapHeard)e.preventDefault();});
}
if(recapAudio){
  recapAudio.addEventListener('timeupdate',()=>{if(!recapAudio.seeking&&recapAudio.currentTime>recapMaxTime)recapMaxTime=recapAudio.currentTime;});
  recapAudio.addEventListener('seeking',()=>{if(!S.recapHeard&&recapAudio.currentTime>recapMaxTime+1)recapAudio.currentTime=recapMaxTime;});
  recapAudio.addEventListener('ended',()=>{S.recapHeard=true;save();if(recapBtn)recapBtn.disabled=false;});
}

function openRecap(){
  if(S.recapHeard||!recapDlg||!recapAudio||!recapBtn)return;
  recapBtn.disabled=true;
  recapMaxTime=0;
  try{if(!recapDlg.open)recapDlg.showModal()}catch(_){recapDlg.setAttribute('open','')}
}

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
    <button type="button" class="navbtn ${route==='final'?'active':''}" data-route="final" ${completed()!==TOTAL?'disabled':''}><span class="num">★</span><span class="navbtn-text">Avaliação e certificado<small>${completed()===TOTAL?'Disponível':'Após as 17 aulas'}</small></span></button>
  </div>`;
  nav.innerHTML=html;
}

function navigate(where){
  if(where==='library'&&route!=='library')previousRoute=route;
  retireMajor(false);
  route=where;
  closeMenu();
  history.replaceState(null,'',where==='lesson'?`#aula-${currentLesson().id.replace('.','-')}`:`#${where}`);
  render();
  scrollToTop();
}

function scrollToTop(){
  const target=main.getBoundingClientRect().top+scrollY-75;
  window.scrollTo({top:Math.max(0,target),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}

/* Analogias das 17 aulas */
const ANALOGIAS={
  '0.1':{intro:'Conversar com a IA é como explicar uma encomenda para um assistente atento.',points:[['Contexto','Diga para quem o projeto existe e o que ele faz.'],['Simplicidade','Frases diretas funcionam melhor do que jargões técnicos.'],['Limites','Avise o que não pode ser inventado.'],['Decisão','A IA rascunha; você escolhe e aprova.']]},
  '0.2':{intro:'Antes de abrir a partitura na mesa, separe o que vai para o palco e o que fica no cofre.',points:[['Público','Serviços, bairro, diferenciais e contato autorizado podem ir para a página.'],['Privado','Senhas, CPF, dados de clientes e documentos internos nunca entram no chat.'],['Projeto','Você pode usar um projeto próprio ou um dos modelos de treino.'],['Tranquilidade','Privacidade simples evita dor de cabeça depois.']]},
  '1.1':{intro:'Antes de subir ao palco, escolha o repertório.',points:[['Público','Quem vai visitar e quais dúvidas essa pessoa tem?'],['Objetivo','Qual ação principal a página precisa incentivar?'],['Conteúdo','Use apenas informações confirmadas.'],['Direção','Com esse roteiro claro, a IA entrega algo útil já na primeira versão.']]},
  '1.2':{intro:'Criar um site é como produzir um show.',points:[['HTML','O mapa do palco: organiza títulos, textos, imagens e botões.'],['CSS','A iluminação e o visual: define cores, fontes e espaçamentos.'],['JavaScript','A equipe técnica: responde aos cliques e abre o FAQ.'],['Domínio e hospedagem','O endereço no convite e o lugar onde o site fica no ar.']]},
  '1.3':{intro:'Um prompt funciona como o roteiro entregue à banda.',points:[['Pedido vago','“Faça um site bonito” gera resultado genérico.'],['Briefing','Informe público, serviços reais, diferencial e ação desejada.'],['Limites','Deixe claro o que não pode ser inventado.'],['Direção','Peça opções antes do código e escolha a que combina com o projeto.']]},
  '1.4':{intro:'A primeira versão do site é como uma gravação de ensaio.',points:[['Ouça tudo','Abra o arquivo index.html no navegador.'],['Confira','Teste títulos, botões, FAQ e leitura no celular.'],['Valide fatos','Retire qualquer promessa ou número sem prova.'],['Registre','Use o Raio-X para saber exatamente o que melhorar depois.']]},
  '1.5':{intro:'Quando uma nota sai fora do tom, ninguém joga a música inteira fora.',points:[['Backup','Salve uma cópia antes de pedir alterações.'],['Foco','Corrija um problema específico por vez.'],['Preservação','Peça para manter intacto tudo o que já funciona.'],['Teste','Verifique a correção no navegador antes de seguir.']]},
  '1.6':{intro:'Um arranjo pronto não substitui a identidade do projeto.',points:[['Voz própria','Troque clichês por fatos verificáveis.'],['Visual','Evite excesso de efeitos e cartões idênticos.'],['Autenticidade','Leia em voz alta para ver se soa natural.'],['Entrega','Você sai desta etapa com seu primeiro site pronto.']]},
  '2.1':{intro:'Para apresentar seu show, as pessoas precisam encontrar o endereço.',points:[['Hospedagem','O lugar que mantém os arquivos acessíveis na internet.'],['Domínio','O endereço personalizado divulgado ao público.'],['DNS','Liga o nome do domínio à hospedagem correta.'],['Começo','Um endereço gratuito da plataforma já basta para publicar.']]},
  '2.2':{intro:'Antes de fechar um contrato, ninguém olha só o valor da entrada.',points:[['Promoção','O preço inicial costuma valer apenas no primeiro ano.'],['Renovação','Confira o custo recorrente e possíveis adicionais.'],['Limites','Veja cancelamento e titularidade do domínio.'],['Gratuito','Se a faixa gratuita atende bem, comece por ela.']]},
  '2.3':{intro:'O GitHub funciona como um estúdio que guarda as versões do projeto.',points:[['Repositório','Organiza index.html e imagens em um só lugar.'],['Versões','Permite recuperar o estado anterior se algo quebrar.'],['Segurança','Nunca envie senhas ou dados sigilosos.'],['Backup','Guardar cópia antes de alterar evita retrabalho.']]},
  '2.4':{intro:'Publicar um site é abrir as portas da casa de shows.',points:[['Local','No computador, só você vê o arquivo.'],['Online','A publicação gera um link público acessível de qualquer aparelho.'],['Teste real','Abra em janela anônima e no celular.'],['WhatsApp','Teste o botão de contato como se fosse um cliente.']]},
  '2.5':{intro:'SEO é como um bom cartaz: ajuda a entender o que está em cartaz.',points:[['Título e descrição','Mostram claramente o tema da página.'],['Imagens','Use texto alternativo descritivo nas fotos.'],['Prévia','Confira como o link aparece ao compartilhar.'],['Limite','Ajuda buscadores a entender, mas não garante primeira posição.']]},
  '3.1':{intro:'Uma boa iluminação destaca o refrão; luzes demais atrapalham.',points:[['Propósito','Use transições curtas para orientar o olhar.'],['Leveza','Movimento não pode atrasar leitura nem atrapalhar cliques.'],['Acessibilidade','Respeite a preferência por redução de movimento.'],['Teste','Confira se a navegação segue confortável no celular.']]},
  '3.2':{intro:'Uma imagem pesada demora a carregar e atrapalha quem está no celular.',points:[['Dimensão','Use o tamanho necessário para o espaço na tela.'],['Formato','WebP costuma reduzir bastante o peso mantendo nitidez.'],['Backup','Guarde os arquivos originais antes de converter.'],['Equilíbrio','Compare visualmente antes e depois de comprimir.']]},
  '3.3':{intro:'Um widget convida o visitante a participar e decidir mais rápido.',points:[['Utilidade','Resolva uma dúvida real identificada no briefing.'],['Navegador','Funciona em HTML, CSS e JS sem precisar de servidor.'],['Privacidade','Sem coleta de dados sensíveis nem cadastros complexos.'],['Teste','Valide pelo menos dois cenários diferentes.']]},
  '3.4':{intro:'Antes da estreia, a equipe faz a passagem de som completa.',points:[['Backup','Salve a versão estável antes de integrar o widget.'],['Integração','Adicione a novidade sem quebrar FAQ, menu ou contato.'],['Diagnóstico','Observe desempenho, acessibilidade, boas práticas e SEO.'],['Evolução','Corrija o que faz sentido e publique a versão atualizada.']]}
};

const INFOGRAFICOS=[
  {lesson:'1.2',file:'infografico-1-2-mapa-musical.webp',title:'O mapa musical da criação de sites'},
  {lesson:'1.3',file:'infografico-1-3-do-briefing-ao-prompt.webp',title:'Do briefing ao prompt — o roteiro do show'},
  {lesson:'1.4',file:'infografico-1-4-do-chat-ao-index.webp',title:'Do chat ao primeiro index.html — cinco passos'},
  {lesson:'2.1',file:'infografico-2-1-endereco-dns.webp',title:'O caminho até seu site: domínio, DNS e hospedagem'},
  {lesson:'2.3',file:'infografico-2-3-github.webp',title:'GitHub: o estúdio das versões'},
  {lesson:'2.5',file:'infografico-2-5-seo.webp',title:'SEO: o cartaz do seu show'},
  {lesson:'3.2',file:'infografico-3-2-imagens-leves.webp',title:'Imagens leves: show mais ágil'},
  {lesson:'3.4',file:'infografico-3-4-lighthouse.webp',title:'Passagem de som: análise técnica do seu site'}
];

function intro(){
  const next=LESSONS.findIndex((l,i)=>allowed(i)&&!S.completed[l.id]);
  return `<div class="home-shell">
    <section class="hero">
      <div class="hero-content">
        <span class="kicker">WS Hub · Formação prática · 100% online</span>
        <h1>Do prompt <em>ao site</em></h1>
        <p>${esc(D.course.subtitle)}</p>
        <p><strong>${esc(D.course.tagline)}</strong></p>
        <div class="hero-actions">
          <button type="button" class="btn btn-gold" data-open-lesson="${next>=0?next:0}">${completed()?'Continuar minha jornada':'Começar minha jornada'} →</button>
          <button type="button" class="btn btn-ghost" data-route="library">Abrir biblioteca</button>
        </div>
      </div>
      <img src="assets/do-prompt-ao-site-identidade.webp" width="640" height="640" alt="Identidade visual de Do prompt ao site" fetchpriority="high">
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
        <p><strong>Dica antes de começar:</strong> ${esc(MODES_TIP)}</p>
        <button type="button" class="btn btn-ghost" data-action="open-modes-library">Entender grátis e Turbo</button>
      </div>
    </div>
    <aside class="notice">
      <strong>Como funciona a jornada?</strong>
      <p>Cada aula tem 5 passos rápidos. Você interage, salva suas decisões no rascunho contínuo e conclui o checkpoint para liberar a próxima aula. Seu progresso é sincronizado automaticamente com o WS Hub.</p>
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
    <div class="lesson-badges">
      <span class="lesson-step-count">Passo ${n+1} de 5</span>
    </div>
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
  const asset=l.avatar||`assets/wendell-analogia-${l.id.replace('.','-')}.webp`;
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
  '0.1':{type:'choice',question:'Qual pedido costuma gerar uma resposta mais útil para começar?',items:['Faça um texto incrível e moderno de vendas para meu negócio.','Preciso de 3 sugestões curtas de título para uma confeitaria artesanal de bairro, em português simples e sem inventar prêmios.'],correct:1,why:'O segundo dá contexto claro, público e limites, evitando frases genéricas.'},
  '0.2':{type:'classify_step',question:'Classifique cada item antes de colar no chat de IA.',items:[['Descrição dos serviços e bairro atendido','Pode usar','São informações públicas do projeto e ajudam a montar a página.'],['Senha do seu e-mail ou painel de hospedagem','Não colar na IA','Senhas e credenciais nunca devem ser compartilhadas em chats.'],['Lista com CPF e telefone privado de clientes','Não colar na IA','Dados pessoais de terceiros precisam ser protegidos pela LGPD.'],['Link público do WhatsApp comercial autorizado','Pode usar','É um canal autorizado que o visitante vai usar na página.']],options:['Pode usar','Não colar na IA']},
  '1.1':{type:'classify_step',question:'Classifique cada frase um item por vez.',items:[['Atendimento de segunda a sábado, confirmado pelo proprietário','Fato confirmado','Foi validado diretamente com a fonte real.'],['Somos o melhor salão do bairro','Não utilizar','Afirmação de superioridade sem comprovação.'],['Talvez ofereça agendamento online','Ideia a pesquisar','“Talvez” indica dado que ainda precisa ser confirmado.']],options:['Fato confirmado','Ideia a pesquisar','Não utilizar']},
  '1.2':{type:'hotspots',question:'Descubra as partes de uma página: toque nos quatro pontos.',items:[['Título','HTML','Organiza a estrutura e o conteúdo.'],['Cor do botão','CSS','Define aparência, cores e apresentação.'],['FAQ abre e fecha','JavaScript','Responde às ações de quem navega.'],['Endereço','Domínio','Ajuda as pessoas a encontrarem a página.']]},
  '1.3':{type:'choice',question:'Qual pedido pode produzir uma página menos genérica?',items:['Faça um site premium.','Crie uma página clara para [projeto], com [público], [serviços confirmados], [diferencial] e [ação].'],correct:1,why:'O segundo inclui objetivo, público, fatos confirmados e ação desejada.'},
  '1.4':{type:'hotspots',question:'Conheça os elementos da primeira versão. Toque em cada área.',items:[['Título','HTML','Diz claramente o que o projeto oferece.'],['Ação','CTA','Conduz o visitante ao contato ou ação principal.'],['FAQ','Acordeão','Responde dúvidas reais ao clicar.'],['Celular','Responsivo','Garante boa leitura em telas pequenas.']]},
  '1.5':{type:'choice',question:'O botão de WhatsApp parou de abrir. Qual pedido protege o restante do seu site?',items:['O site ficou ruim, refaça tudo do zero com outro visual.','Corrija apenas o link do botão de WhatsApp para https://wa.me/55DDDNUMERO, preservando cores, textos e FAQ.'],correct:1,why:'Pedidos cirúrgicos corrigem o problema sem apagar o que já funciona.'},
  '1.6':{type:'choice',question:'Qual texto informa mais e pode ser comprovado?',items:['Transformamos sonhos em experiências únicas.','Cortes masculinos com agendamento pelo WhatsApp e atendimento no bairro [confirmado].'],correct:1,why:'Troca clichês por serviço real, canal de contato e localização verificável.'},
  '2.1':{type:'choice',question:'O que é necessário para colocar uma landing page simples na internet?',items:['Comprar obrigatoriamente um domínio e um servidor.','Utilizar uma hospedagem gratuita de páginas estáticas com subdomínio da plataforma.'],correct:1,why:'Você pode publicar gratuitamente usando o endereço fornecido pela hospedagem.'},
  '2.2':{type:'choice',question:'Uma oferta anuncia R$ 5 no primeiro ano e R$ 260 na renovação. O que fazer?',items:['Comprar imediatamente porque R$ 5 é muito barato.','Avaliar custo de renovação, adicionais, cancelamento e a alternativa gratuita.'],correct:1,why:'A renovação faz parte do custo real de qualquer serviço digital.'},
  '2.3':{type:'choice',question:'Qual é a função principal de um repositório GitHub?',items:['Guardar os arquivos e acompanhar versões do projeto.','Comprar e registrar domínios próprios.'],correct:0,why:'Repositórios organizam arquivos e histórico de alterações.'},
  '2.4':{type:'order',question:'Toque nas ações na ordem correta de publicação.',items:['Separe os arquivos','Envie','Publique','Abra a URL','Teste','Registre']},
  '2.5':{type:'choice',question:'Criar sitemap e metadados garante aparecer em primeiro lugar no Google?',items:['Sim, o buscador sempre dá prioridade.','Não. Eles ajudam na compreensão, mas não garantem indexação nem posição.'],correct:1,why:'SEO técnico básico prepara a página; posicionamento contínuo exige outra estratégia.'},
  '3.1':{type:'choice',question:'Qual tipo de movimento melhora a experiência do visitante?',items:['Elementos piscando e botões que se movem na tela.','Transições discretas que orientam sem atrapalhar leitura nem cliques.'],correct:1,why:'Microinterações devem servir à leitura e respeitar prefers-reduced-motion.'},
  '3.2':{type:'choice',question:'Duas versões da mesma imagem parecem igualmente nítidas no tamanho real. Qual escolher?',items:['A versão mais pesada com resolução excessiva.','A versão mais leve com dimensões adequadas ao espaço na tela.'],correct:1,why:'O ideal é equilibrar nitidez e velocidade de carregamento no celular.'},
  '3.3':{type:'choice',question:'Qual widget combina melhor com este primeiro curso?',items:['Um simulador simples ou montador de mensagem que roda direto no navegador.','Um cadastro com coleta de dados bancários e banco de dados.'],correct:0,why:'O widget deve ajudar o visitante sem coletar dados sensíveis nem exigir servidor.'},
  '3.4':{type:'choice',question:'O botão antigo parou de funcionar após adicionar o widget. Qual o melhor caminho?',items:['Apagar tudo e reconstruir a página inteira.','Comparar com o backup, identificar o conflito e corrigir apenas o necessário.'],correct:1,why:'Manter backup permite corrigir falhas pontuais sem perder o que já estava certo.'}
};

function discoveryStep(l){
  const spec=discoverySpec[l.id];
  const passed=!!S.discovery[l.id];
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
    const idx=Number(S.answers['cs-idx-'+l.id]||0);
    const doneCount=Math.min(idx,spec.items.length);
    if(passed||idx>=spec.items.length){
      w=`<p class="quiz-label">${esc(spec.question)}</p>
      <div class="feedback success">✓ Todos os ${spec.items.length} itens foram classificados corretamente.</div>
      <button type="button" class="btn btn-ghost" data-action="reset-classify-step">Refazer atividade</button>`;
    }else{
      const [stmt,,hint]=spec.items[idx];
      const fb=S.answers['cs-fb-'+l.id]||'';
      const lastPicked=S.answers['cs-pick-'+l.id]||'';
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
  <div class="chapter-body">
    <section class="checkpoint">${w}</section>
    ${actionBar(l,{allow:passed,text:'Seguir para a prática'})}
  </div>`;
}

function practiceStep(l){
  const toolLink=l.id==='3.2'?'<aside class="notice highlight"><strong>Ferramenta gratuita: WS Tools</strong><p>Para converter e comprimir imagens no navegador, acesse <a href="https://wstools.site/" target="_blank" rel="noopener noreferrer">wstools.site</a>.</p></aside>':'';
  const practical=S.practical[l.id]||'';
  let parts=sectionMarkup(l,false);
  if(!parts)parts=`<section class="white-card"><h3>Aplique ao seu projeto</h3>${l.opening_html||''}</section>`;
  return `<div class="chapter-head"><span class="small-label">3 · Pratique</span><strong>Ação no seu projeto</strong></div>
  <div class="chapter-body">
    ${l.id==='1.4'?'<div class="guided-intro"><strong>Meta desta aula: abrir sua primeira versão no navegador.</strong><p>Publicar na internet vem na Etapa 2.</p></div>':''}
    ${parts}
    ${toolLink}
    <section class="checkpoint">
      <h3>Registre sua prática</h3>
      <p>Anote o que você testou, escolheu ou decidiu nesta aula. Você também pode puxar essa nota para o rascunho contínuo no botão circular.</p>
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
      <p>Substitua os trechos entre colchetes pelas informações reais do seu projeto e revise o resultado antes de usar.</p>
      <details class="prompt-details" open>
        <summary>Ver prompt completo</summary>
        <pre id="prompt-text">${esc(l.prompt)}</pre>
      </details>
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

function inputField(id,label,placeholder='',kind='text'){
  const val=S.checkpoints[currentLesson().id]?.[id]||'';
  return `<div class="input-row"><label for="cp-${id}">${esc(label)}</label><input class="form-control" id="cp-${id}" data-cp="${id}" type="${kind}" autocomplete="off" placeholder="${esc(placeholder)}" value="${esc(val)}"></div>`;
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
  '0.1':{checks:[['tested','Fiz meu primeiro teste em uma IA gratuita'],['human','Entendi que a revisão e a decisão final são minhas']]},
  '0.2':{select:[['mode','Qual projeto você vai usar no curso?',[['proprio','Meu próprio projeto ou negócio autorizado'],['modelo','Um dos 3 projetos-modelo de treino']],null]],checks:[['privacy','Confirmo que não enviarei senhas nem dados privados de terceiros à IA']]},
  '1.1':{fields:[['project','Projeto'],['audience','Público'],['action','Ação principal']],checks:[['permission','Tenho informações próprias ou autorização para usar materiais de terceiros']]},
  '1.2':{select:[['html','O que organiza a estrutura?',[['HTML','HTML'],['CSS','CSS'],['JavaScript','JavaScript']],'HTML'],['css','O que define aparência?',[['CSS','CSS'],['HTML','HTML'],['JavaScript','JavaScript']],'CSS'],['js','O que responde às interações?',[['JavaScript','JavaScript'],['HTML','HTML'],['CSS','CSS']],'JavaScript']]},
  '1.3':{fields:[['direction','Direção visual escolhida'],['different','O que será diferente de um site genérico?'],['avoid','O que você vai evitar?']]},
  '1.4':{checks:[['open','Abri o index.html no navegador'],['button','Testei o botão principal'],['faq','Abri e fechei o FAQ'],['facts','Conferi que não há informações inventadas'],['mobile','Testei a leitura no celular']]},
  '1.5':{checks:[['backup','Guardei uma cópia anterior do index.html'],['surgical','Pedi um ajuste específico sem refazer tudo'],['tested','Testei a correção no navegador']]},
  '1.6':{fields:[['dec1','Primeira decisão própria'],['dec2','Segunda decisão própria'],['dec3','Terceira decisão própria']],checks:[['functional','Tenho um index.html funcional e revisado']]},
  '2.1':{select:[['domain','Preciso comprar domínio para publicar minha primeira landing page?',[['nao','Não'],['sim','Sim']],'nao']]},
  '2.2':{checks:[['renew','Conferir renovação'],['addons','Conferir adicionais'],['limits','Conferir limites'],['cancel','Conferir cancelamento'],['owner','Conferir titularidade']]},
  '2.3':{checks:[['backup','Tenho uma cópia recuperável do meu index.html'],['assets','Sei onde minhas imagens estão guardadas']]},
  '2.4':{fields:[['url','URL pública do site (https://)']],checks:[['anonymous','Testei em janela anônima ou outro dispositivo'],['links','Testei links, imagens, botão e FAQ'],['mobile','Testei no celular']],allowFallback:true},
  '2.5':{select:[['sitemap','Criar sitemap garante aparecer em primeiro lugar?',[['false','Falso'],['true','Verdadeiro']],'false'],['blog','Site com blog frequente exige outra estratégia?',[['true','Verdadeiro'],['false','Falso']],'true']]},
  '3.1':{fields:[['effect1','Primeiro efeito e justificativa'],['effect2','Segundo efeito e justificativa']],checks:[['reduced','Testei movimento reduzido'],['clicks','Todos os cliques continuam funcionando']]},
  '3.2':{fields:[['before','Peso original da imagem (KB)'],['after','Peso final da imagem (KB)']],checks:[['quality','Conferi que a qualidade visual continua boa']]},
  '3.3':{fields:[['problem','Problema do visitante'],['widget','Widget escolhido'],['data','Dados reais utilizados']],checks:[['two-tests','Testei pelo menos dois resultados possíveis']]},
  '3.4':{fields:[['updated','URL atualizada (https://)']],checks:[['widget','Widget funciona em duas situações'],['optimized','Ao menos uma imagem está otimizada'],['backup','Guardei a versão anterior'],['tests','Testei celular e teclado']]}
};

const RAIO_CRITERIA=[
  'O título representa fielmente o projeto?',
  'Os textos são claros e verdadeiros?',
  'A organização facilita encontrar as informações?',
  'Os botões e os links funcionam?',
  'O FAQ responde a dúvidas reais e abre corretamente?',
  'A página se adapta bem ao celular?',
  'As informações de contato estão corretas?'
];
const LIGHT_CRITERIA=[['performance','Desempenho'],['accessibility','Acessibilidade'],['best','Boas práticas'],['seo','SEO']];
const reviewLink='https://g.page/r/CT0vb5s-JIV1EAE/review';

function avgRating(obj,count){
  const vals=Array.from({length:count},(_,i)=>Number(obj?.[i]));
  return vals.every(x=>Number.isInteger(x)&&x>=1&&x<=10)?vals.reduce((a,b)=>a+b,0)/count:null;
}
function createImprovePrompt(rating){
  const weak=RAIO_CRITERIA.map((t,i)=>({text:t,score:Number(rating?.[i])})).filter(x=>Number.isFinite(x.score)&&x.score<=7).sort((a,b)=>a.score-b.score);
  const chosen=weak.length?weak:RAIO_CRITERIA.map((text,i)=>({text,score:Number(rating?.[i])})).sort((a,b)=>a.score-b.score).slice(0,3);
  return `Estou melhorando minha primeira landing page em index.html. Identifiquei estes pontos:\n${chosen.map(x=>`- ${x.text} (nota ${x.score}/10)`).join('\n')}\n\nFaça apenas os ajustes necessários para corrigir esses itens, preservando o que já funciona e meu conteúdo real. Não invente dados nem depoimentos. Explique brevemente o que vai mudar e devolva o index.html completo.\n\nCódigo atual: [COLE AQUI SEU INDEX.HTML]`;
}
function raioXPanel(){
  const rx=S.raioX||(S.raioX={before:{},after:{},saved:false,phase:'before'});
  const phase=rx.phase==='after'?'after':'before',values=rx[phase]||{};
  const mean=avgRating(values,7),firstMean=avgRating(rx.before,7);
  let html=`<section class="raio-panel" aria-labelledby="raio-title">
    <span class="small-label">Autoavaliação · Aula 1.4</span>
    <h3 id="raio-title">Raio-X do meu primeiro site</h3>
    <p>Abra o seu <code>index.html</code> e dê notas de 1 a 10 para cada critério.</p>
    <div class="raio-heading"><strong>${phase==='before'?'Primeira avaliação':'Depois dos ajustes'}</strong><span>${mean===null?'Avalie os 7 itens':`Média: ${mean.toFixed(1).replace('.',',')} / 10`}</span></div>`;
  RAIO_CRITERIA.forEach((crit,i)=>{
    html+=`<div class="raio-item"><div class="raio-title"><strong>${i+1}. ${esc(crit)}</strong><span>${values[i]||'—'}/10</span></div><div class="score-grid">${Array.from({length:10},(_,n)=>`<button type="button" class="score-choice ${Number(values[i])===n+1?'active':''}" data-raio-item="${i}" data-raio-rating="${n+1}">${n+1}</button>`).join('')}</div></div>`;
  });
  if(mean!==null){
    html+=`<div class="raio-result"><strong>Média: ${mean.toFixed(1).replace('.',',')} / 10</strong><p>${mean<6?'Há ajustes importantes para fazer na próxima aula.':mean<8?'Bom começo! Já dá para polir os pontos mais baixos.':'Ótimo ponto de partida.'}</p></div>`;
  }
  if(!rx.saved){
    html+=`<button type="button" class="btn btn-gold" data-action="save-raio" ${mean===null?'disabled':''}>Guardar minha primeira avaliação</button>`;
  }else{
    html+=`<div class="raio-comparison"><strong>Primeira nota:</strong> ${firstMean===null?'—':firstMean.toFixed(1).replace('.',',')}/10${phase==='after'&&mean!==null?` · <strong>Após ajustes:</strong> ${mean.toFixed(1).replace('.',',')}/10`:''}</div>
    <button type="button" class="btn btn-ghost" data-action="start-raio-again">${phase==='before'?'Avaliar novamente após melhorar':'Refazer segunda avaliação'}</button>
    <div class="improve-prompt"><h4>Prompt para melhorar as menores notas</h4><pre>${esc(createImprovePrompt(phase==='after'&&mean!==null?values:rx.before))}</pre><button type="button" class="btn btn-gold" data-action="copy-raio-prompt">Copiar prompt de melhoria</button></div>`;
  }
  return html+'</section>';
}

function lighthousePrompt(scores){
  const bad=LIGHT_CRITERIA.filter(([k])=>Number(scores?.[k])<80).map(([k,label])=>`${label}: ${scores[k]}/100`);
  return `Analise meu relatório técnico com foco nestes pontos:\n${bad.length?bad.map(t=>'- '+t).join('\n'):'- Sugira melhorias pontuais preservando o que já funciona.'}\n\nExplique de forma simples, preserve layout e conteúdo reais e devolva o index.html completo.\n\nRelatório: [COLE AS RECOMENDAÇÕES]\nCódigo: [COLE SEU INDEX.HTML]`;
}
function lightValid(scores){return LIGHT_CRITERIA.every(([k])=>scores?.[k]!==''&&scores?.[k]!==undefined&&Number.isInteger(Number(scores[k]))&&Number(scores[k])>=0&&Number(scores[k])<=100)}
function lighthousePanel(){
  const light=S.lighthouse||(S.lighthouse={before:{},after:{},error:'',phase:'before',saved:false});
  const phase=light.phase==='after'?'after':'before',scores=light[phase]||{},before=light.before||{};
  let html=`<section class="lighthouse-panel" aria-labelledby="light-title">
    <span class="small-label">Diagnóstico técnico · Aula 3.4</span>
    <h3 id="light-title">Como seu site se saiu nos bastidores?</h3>
    <p>Teste sua URL pública em <a href="https://wendellsoares.jor.br/widgets/" target="_blank" rel="noopener noreferrer"><strong>wendellsoares.jor.br/widgets/</strong></a> e registre as 4 notas abaixo (0 a 100).</p>
    <div class="raio-heading"><strong>${phase==='before'?'Primeiro diagnóstico':'Depois das melhorias'}</strong><span>Notas de 0 a 100</span></div>
    <div class="light-inputs">${LIGHT_CRITERIA.map(([k,label])=>`<label><strong>${esc(label)}</strong><input type="number" inputmode="numeric" min="0" max="100" step="1" data-light-score="${k}" value="${esc(scores[k]??'')}" placeholder="0 a 100"></label>`).join('')}</div>`;
  if(!light.saved){
    html+=`<button class="btn btn-gold" data-action="save-light" type="button">Guardar primeiro diagnóstico</button>`;
  }else{
    if(phase==='after')html+=`<button type="button" class="btn btn-gold" data-action="save-light">Guardar comparação</button>`;
    html+=`<div class="improve-prompt"><h4>Prompt de melhorias técnicas</h4><pre>${esc(lighthousePrompt(phase==='after'&&lightValid(scores)?scores:before))}</pre><button class="btn btn-gold" data-action="copy-light-prompt" type="button">Copiar prompt</button></div>
    <button class="btn btn-ghost" data-action="light-after" type="button">${phase==='before'?'Comparar após ajustes':'Atualizar segunda medição'}</button>`;
    if(phase==='after'&&lightValid(scores)){
      html+=`<div class="light-compare"><strong>Antes e depois:</strong><ul class="didactic-list">${LIGHT_CRITERIA.map(([k,label])=>`<li>${label}: ${Number(before[k])} → ${Number(scores[k])} (${Number(scores[k])-Number(before[k])>=0?'+':''}${Number(scores[k])-Number(before[k])})</li>`).join('')}</ul></div>`;
    }
  }
  html+=`<div class="input-row"><label for="light-error">Não conseguiu testar agora? Descreva o motivo (opcional se preencheu as notas)</label><textarea id="light-error" data-light-error class="form-control" rows="2" placeholder="Ex.: site ainda sem URL pública ou ferramenta indisponível.">${esc(light.error||'')}</textarea></div></section>`;
  return html;
}

function checkpointStep(l){
  const spec=checkpointSpecs[l.id]||{};
  const msg=S.answers['checkpoint-error-'+l.id]||'';
  const f=(spec.fields||[]).map(([id,t])=>inputField(id,t)).join('');
  const sels=(spec.select||[]).map(([id,label,options])=>selectField(id,label,options)).join('');
  const cks=(spec.checks||[]).map(([id,label])=>checkItem(id,label)).join('');
  const fallback=spec.allowFallback?`<div class="input-row"><label for="cp-unavailable">Se a plataforma estiver indisponível, registre o erro real</label><textarea id="cp-unavailable" data-cp="unavailable" class="form-control" rows="2" placeholder="Descreva a mensagem de erro.">${esc(S.checkpoints[l.id]?.unavailable||'')}</textarea></div>`:'';
  const hasTool=l.id==='1.4'||l.id==='3.4';
  const tab=hasTool?(S.subtab[l.id]||'tool'):'check';
  const toolLabel=l.id==='1.4'?'1. Raio-X do site':'1. Diagnóstico técnico';
  const subtabs=hasTool?`<div class="subtab-bar"><button type="button" class="subtab-btn ${tab==='tool'?'active':''}" data-subtab="tool">${toolLabel}</button><button type="button" class="subtab-btn ${tab==='check'?'active':''}" data-subtab="check">2. Checklist de conclusão</button></div>`:'';
  const toolHtml=l.id==='1.4'?raioXPanel():l.id==='3.4'?lighthousePanel():'';
  const checkHtml=`<div class="white-card"><h3>${esc(l.checkpoint_title||'Checkpoint')}</h3>${l.checkpoint_html||''}</div>
    <section class="checkpoint"><h3>Registre sua confirmação</h3>${f}${sels}${cks?`<div class="check-list">${cks}</div>`:''}${fallback}${msg?`<div role="alert" class="feedback warning">${esc(msg)}</div>`:''}${S.completed[l.id]?'<div class="feedback success">✓ Aula concluída e sincronizada com o WS Hub.</div>':''}</section>`;
  return `<div class="chapter-head"><span class="small-label">5 · Confira</span><strong>Concluir e liberar próxima aula</strong></div>
  <div class="chapter-body">
    ${subtabs}
    ${!hasTool||tab==='tool'?toolHtml:''}
    ${!hasTool||tab==='check'?checkHtml:''}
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
  showMajorFor(l);
  save();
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
  S.current=i;
  S.step=S.completed[LESSONS[i].id]?0:Math.min(S.step,maxStep(LESSONS[i]));
  save();
  navigate('lesson');
}

function nextStep(){
  const l=currentLesson();
  if(S.step>=4)return;
  const ready=[true,!!S.discovery[l.id],String(S.practical[l.id]||'').trim().length>=12,!!S.promptDone[l.id]][S.step];
  if(!ready){notify('Conclua a atividade desta tela antes de avançar.');return;}
  S.maxStep[l.id]=Math.max(maxStep(l),S.step+1);
  S.step++;
  save();
  renderLesson();
  scrollToTop();
}

function previousStep(){
  if(S.step===0){navigate('home');return;}
  S.step=Math.max(0,S.step-1);
  save();
  renderLesson();
  scrollToTop();
}

/* Painel circular de orientação + rascunho contínuo */
function retireMajor(markViewed=false){
  const panel=$('#wma-panel'),launch=$('#major-launch'),aside=$('#ws-major-aluno');
  if(markViewed&&majorActiveKey){S.majorViewed[majorActiveKey]=true;save();}
  majorOpen=false;majorActiveKey=null;majorSelectedKey=null;majorHistoryOpen=false;
  if(panel)panel.hidden=true;
  if(launch)launch.setAttribute('aria-expanded','false');
  if(aside)aside.hidden=true;
}

function majorContent(key,mode){
  const l=LESSONS.find(x=>x.id===key)||currentLesson();
  if(!l)return {label:'Orientação',title:'Do prompt ao site',text:MODES_TIP};
  if(mode==='desafio'){
    const spec=discoverySpec[l.id];
    return {label:'Desafio da aula',title:l.full_title,text:(spec?.question||'Conclua a atividade interativa desta aula.')+'\n\nVocê pode tentar quantas vezes precisar.'};
  }
  if(mode==='conclusao'){
    const spec=checkpointSpecs[l.id];
    const tasks=(spec?.checks||[]).map(x=>'• '+x[1]);
    return {label:'Checklist de conclusão',title:l.full_title,text:(tasks.length?tasks.join('\n'):'Preencha os campos do checkpoint.')+'\n\nDepois clique em concluir para registrar no WS Hub.'};
  }
  return {label:'Dica desta aula',title:l.full_title,text:l.major||'Revise cada etapa com calma antes de avançar.'};
}

function updateMajorContent(){
  if(!majorActiveKey)return;
  const isDraft=majorMode==='rascunho';
  const guideView=$('#major-guide-view'),draftView=$('#major-draft-view');
  if(guideView)guideView.hidden=isDraft;
  if(draftView)draftView.hidden=!isDraft;
  $$('#ws-major-aluno [data-major-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.majorMode===majorMode)));
  if(isDraft){
    const area=$('#major-draft-area');
    if(area&&area.value!==S.draftText)area.value=S.draftText||'';
    return;
  }
  const content=majorContent(majorSelectedKey||majorActiveKey,majorMode);
  if($('#major-label'))$('#major-label').textContent=content.label;
  if($('#major-title'))$('#major-title').textContent=content.title;
  if($('#major-message'))$('#major-message').textContent=content.text;
  const actions=$('#major-history-actions'),history=$('#major-history-list');
  const lessonIndex=LESSONS.findIndex(x=>x.id===majorActiveKey);
  const hasPrevious=lessonIndex>0;
  if(actions){
    actions.hidden=!hasPrevious;
    const histBtn=actions.querySelector('[data-major-history]');
    if(histBtn)histBtn.setAttribute('aria-expanded',String(majorHistoryOpen));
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
  const panel=$('#wma-panel'),launch=$('#major-launch');
  if(panel)panel.hidden=false;
  if(launch)launch.setAttribute('aria-expanded','true');
}

function closeMajor(markViewed=true){
  if(!majorOpen)return;
  if(markViewed&&majorActiveKey){S.majorViewed[majorActiveKey]=true;save();}
  majorOpen=false;
  const panel=$('#wma-panel'),launch=$('#major-launch');
  if(panel)panel.hidden=true;
  if(launch)launch.setAttribute('aria-expanded','false');
}

function showMajorFor(l){
  const aside=$('#ws-major-aluno');if(!aside)return;
  const key=route==='lesson'&&l?l.id:null;
  if(!key){retireMajor(false);return;}
  if(majorActiveKey!==key){
    majorActiveKey=key;majorSelectedKey=key;
    if(majorMode!=='rascunho')majorMode='dica';
    majorHistoryOpen=false;
  }
  if(!S.majorPresented[key]){S.majorPresented[key]=true;save();}
  aside.hidden=false;
  if($('#wma-panel'))$('#wma-panel').hidden=!majorOpen;
  updateMajorContent();
}

function appendCurrentLessonToDraft(){
  const l=currentLesson();
  const note=String(S.practical[l.id]||'').trim();
  const cp=S.checkpoints[l.id]||{};
  const cpLines=Object.entries(cp).filter(([,v])=>typeof v==='string'&&v.trim()).map(([k,v])=>`- ${k}: ${v.trim()}`);
  const block=`\n[${l.full_title}]\n${note?`Prática: ${note}\n`:''}${cpLines.length?cpLines.join('\n')+'\n':''}`.trim();
  S.draftText=(S.draftText?S.draftText.trim()+'\n\n':'')+block+'\n';
  save();
  const area=$('#major-draft-area');
  if(area)area.value=S.draftText;
  notify('Anotações da aula adicionadas ao rascunho.');
}

function validateCheckpoint(l){
  const spec=checkpointSpecs[l.id]||{},cp=S.checkpoints[l.id]||{};
  const lightFallback=l.id==='3.4'&&String(S.lighthouse?.error||'').trim().length>=15;
  const missing=(spec.fields||[]).filter(([id])=>!((l.id==='2.4'&&id==='url'&&String(cp.unavailable||'').trim().length>=15)||(l.id==='3.4'&&id==='updated'&&lightFallback))&&String(cp[id]||'').trim().length<3);
  if(missing.length){S.answers['checkpoint-error-'+l.id]='Preencha os campos com informações específicas antes de avançar.';return false;}
  if(!lightFallback&&(spec.checks||[]).some(([id])=>!cp[id])){S.answers['checkpoint-error-'+l.id]='Assinale todos os itens do checklist para confirmar.';return false;}
  for(const [id,_,__,correct] of spec.select||[]){
    if(!cp[id]||(correct!==null&&cp[id]!==correct)){S.answers['checkpoint-error-'+l.id]='Revise sua seleção antes de concluir esta aula.';return false;}
  }
  if(l.id==='2.4'){
    const valid=/^https:\/\/\S+\.[^\s]+/i.test(cp.url||'');
    const err=String(cp.unavailable||'').trim().length>=15;
    if(!valid&&!err){S.answers['checkpoint-error-'+l.id]='Informe uma URL pública válida (https://) ou descreva o erro real.';return false;}
    S.published=valid;
  }
  if(l.id==='3.4'&&!lightFallback&&!/^https:\/\/\S+\.[^\s]+/i.test(cp.updated||'')){S.answers['checkpoint-error-'+l.id]='Informe o endereço público atualizado começando com https://.';return false;}
  if(l.id==='1.4'&&!S.raioX?.saved){S.subtab['1.4']='tool';S.answers['checkpoint-error-'+l.id]='Preencha os 7 critérios do Raio-X e clique em guardar antes de concluir.';return false;}
  if(l.id==='3.4'&&!S.lighthouse?.saved&&!lightFallback){S.subtab['3.4']='tool';S.answers['checkpoint-error-'+l.id]='Guarde as 4 notas do diagnóstico ou descreva por que não conseguiu testar.';return false;}
  if(l.id==='3.2'){
    const original=Number(String(cp.before||'').replace(',','.'));
    const final=Number(String(cp.after||'').replace(',','.'));
    if(!original||!final||original<=final){S.answers['checkpoint-error-'+l.id]='Informe pesos válidos em KB com a versão final mais leve.';return false;}
  }
  delete S.answers['checkpoint-error-'+l.id];
  return true;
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
      await window.WSDP.saveModule(idx);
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
  {title:'Identifique as lacunas do meu briefing',text:'Examine este briefing: [COLE O BRIEFING]. Liste informações importantes ainda não confirmadas para uma landing page real. Separe o que preciso perguntar ao responsável, o que posso verificar gratuitamente e o que devo retirar até ter prova. Não invente respostas.'},
  {title:'Verifique as afirmações da minha página',text:'Compare este texto de landing page: [TEXTO] com as fontes confirmadas: [DADOS]. Classifique cada promessa como confirmada, imprecisa ou não comprovada e indique o que corrigir.'},
  {title:'Compare referências sem copiar',text:'Analise estas referências: [REFERÊNCIAS]. Identifique bons padrões de clareza e contraste e sugira uma direção original para meu briefing: [BRIEFING], sem copiar textos nem layout.'},
  {title:'Crie um FAQ em acordeão com perguntas reais',text:'Com base nestas dúvidas reais: [PERGUNTAS E RESPOSTAS], crie um FAQ em acordeão acessível em HTML, CSS e JavaScript simples, preservando o restante da página.'},
  {title:'Corrija meu botão sem alterar o site',text:'O botão [DESCREVA] não funciona como esperado. Destino correto: [URL OU WHATSAPP]. Corrija apenas esse ponto preservando o restante e devolva o index.html completo.'},
  {title:'Melhore a leitura no celular',text:'Revise a versão mobile deste index.html: [CÓDIGO]. Corrija textos cortados, larguras fixas e botões pequenos sem mudar textos nem identidade visual.'},
  {title:'Revisão básica de acessibilidade',text:'Revise títulos, contraste, textos alternativos, foco visível, navegação por teclado e prefers-reduced-motion no meu index.html sem alterar a identidade visual.'},
  {title:'Investigue um erro de publicação',text:'Publiquei minha landing page e apareceu este erro: [MENSAGEM EXATA]. Arquivos: [LISTA]. Oriente uma checagem por vez sem mandar refazer o site.'}
];

function renderLibrary(){
  const tabs=['Biblioteca de prompts','Como tirar a cara de IA','Glossário','Grátis ou pago?','Primeiros socorros','Acervo de dicas','Infográficos'];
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
    content=`<section class="library-entry"><h2>Biblioteca de infográficos</h2><p>Os mapas visuais são liberados conforme você chega em cada aula.</p></section>${ordered.length?`<div class="infographic-grid">${ordered.map(g=>`<article class="infographic-card"><a href="assets/${esc(g.file)}" target="_blank" rel="noopener noreferrer"><img src="assets/${esc(g.file)}" loading="lazy" width="1280" height="720" alt="${esc(g.title)}"></a><div class="infographic-info"><span>Aula ${esc(g.lesson)}</span><h3>${esc(g.title)}</h3><a href="assets/${esc(g.file)}" target="_blank" rel="noopener noreferrer">Ampliar infográfico</a></div></article>`).join('')}</div>`:'<div class="notice"><strong>O primeiro infográfico é liberado na aula 1.2.</strong><p>Continue sua jornada para desbloquear os mapas visuais.</p></div>'}`;
  }
  if(a===0){
    content+=`<div class="download-panel"><div><strong>${TOTAL} prompts das aulas + 8 extras</strong><p>Baixe todos em um único arquivo de texto.</p></div><button type="button" class="btn btn-gold" data-action="download-prompts">Baixar prompts (.txt)</button></div>
    <section class="finish-card"><h2>Prompts das aulas</h2>${LESSONS.map(l=>`<details class="prompt-details"><summary>${esc(l.prompt_title)} · ${esc(l.title)}</summary><pre>${esc(l.prompt)}</pre><div style="padding:12px"><button type="button" class="btn btn-ghost" data-copy-library="${esc(l.id)}">Copiar prompt</button></div></details>`).join('')}</section>
    <section class="finish-card"><h2>Prompts complementares</h2>${EXTRA_PROMPTS.map((p,i)=>`<details class="prompt-details"><summary>Extra ${i+1} · ${esc(p.title)}</summary><pre>${esc(p.text)}</pre><div style="padding:12px"><button type="button" class="btn btn-ghost" data-copy-extra="${i}">Copiar prompt</button></div></details>`).join('')}</section>`;
  }
  if(a===3){
    content=`<div class="library-mode-guide"><strong>Modo gratuito e modo Turbo</strong><p>${esc(MODES_TIP)}</p></div>`+content;
  }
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
    showMajorFor(null);
    return;
  }
  const st=window.WSDP.status,student=st.student||{};
  if(st.masterPreview){main.innerHTML='<header class="resource-head"><span class="kicker">WS Hub · Prévia administrativa</span><h1>Revisão Master da formação</h1><p>Conteúdo liberado para consulta. Esta prévia não registra avaliação, não altera matrícula real e não emite certificado.</p></header><section class="finish-card"><h2>Ambiente Master</h2><p>Use a navegação do curso para revisar as aulas, atividades e materiais.</p></section>';showMajorFor(null);return;}
  let content=`<header class="resource-head"><span class="kicker">CONCLUSÃO · WS HUB</span><h1>Você chegou até aqui!</h1><p>Responda à avaliação rápida para liberar seu certificado oficial.</p></header>
  <div class="completion-bars">${GROUPS.map(g=>`<article><strong>${countGroup(g.id)}/${totalGroup(g.id)}</strong><span>${esc(g.name)}</span></article>`).join('')}</div>
  <div class="final-flag"><span class="star">★</span><div><strong>Jornada concluída (${TOTAL}/${TOTAL} aulas).</strong><br>${S.published?'Meu primeiro site · Meu site no ar · Meu site evoluiu':'Meu primeiro site · publicação a retomar · Meu site evoluiu'}</div></div>`;
  if(!st.feedbackConcluido){
    content+=`<section class="finish-card"><span class="small-label">Antes do certificado</span><h2>Como foi sua experiência?</h2><form id="dp-feedback-form" class="dp-feedback-form">${COURSE_FEEDBACK.map(([q,opts],i)=>`<fieldset><legend>${i+1}. ${esc(q)}</legend>${opts.map(opt=>`<label><input type="radio" name="f${i}" value="${esc(opt)}" required> ${esc(opt)}</label>`).join('')}</fieldset>`).join('')}<fieldset><legend>5. De 1 a 10, que nota você dá para esta formação?</legend><div class="dp-scores">${Array.from({length:10},(_,i)=>`<label><input type="radio" name="nota" value="${i+1}" required> ${i+1}</label>`).join('')}</div></fieldset><button class="btn btn-gold" type="submit">Enviar avaliação ao WS Hub</button></form><p role="alert" id="dp-feedback-error" class="feedback warning" hidden></p></section>`;
  }else{
    content+=`<section class="google-review-card"><span class="small-label">Convite opcional</span><h2>Quer deixar sua opinião no Google?</h2><p>Se o curso ajudou você, uma avaliação sincera no Perfil da Empresa no Google ajuda outras pessoas a encontrarem novas formações gratuitas.</p><div class="review-actions"><a class="btn btn-gold" href="${esc(reviewLink)}" target="_blank" rel="noopener noreferrer">Avaliar no Google ↗</a><button type="button" class="btn btn-ghost" data-action="skip-review">Ir para o certificado →</button></div></section>
    <section class="finish-card" id="certificado-oficial"><h2>Seu certificado oficial</h2><p>Feedback registrado. Emita agora o certificado de <strong>${esc(student.nome||'participante')}</strong>.</p><button type="button" class="btn btn-gold" data-action="print-cert">${st.certificadoEmitido?'Reimprimir certificado oficial (PDF)':'Gerar certificado oficial (PDF)'}</button><p role="alert" id="dp-cert-error" class="feedback warning" hidden></p></section>`;
  }
  main.innerHTML=content;
  showMajorFor(null);
  openRecap();
}

async function sendFeedback(e){
  e.preventDefault();if(feedbackBusy)return;
  const form=e.target,answers=COURSE_FEEDBACK.map((_,i)=>form.querySelector('input[name="f'+i+'"]:checked')?.value),score=Number(form.querySelector('input[name="nota"]:checked')?.value||0);
  if(answers.some(x=>!x)||!Number.isInteger(score)||score<1||score>10){notify('Responda às cinco perguntas.');return;}
  feedbackBusy=true;
  const button=form.querySelector('[type="submit"]');button.disabled=true;button.textContent='Enviando avaliação…';
  try{await window.WSDP.feedback(answers,score);notify('Avaliação recebida no WS Hub.');renderFinal();}
  catch(err){const out=$('#dp-feedback-error');if(out){out.hidden=false;out.textContent=err.message||'Não foi possível enviar.';}button.disabled=false;button.textContent='Tentar novamente';}
  finally{feedbackBusy=false;}
}

async function printCert(){
  if(certificateBusy)return;certificateBusy=true;
  const b=$('[data-action="print-cert"]');if(b){b.disabled=true;b.textContent='Preparando certificado…';}
  try{await window.WSDP.emitirCertificado();notify('Certificado emitido pelo WS Hub.');renderFinal();}
  catch(err){const out=$('#dp-cert-error');if(out){out.hidden=false;out.textContent=err.message||'Falha ao emitir certificado.';}if(b){b.disabled=false;b.textContent='Tentar novamente';}}
  finally{certificateBusy=false;}
}

function checkHash(){
  const hash=location.hash.slice(1);
  if(/^aula-[0-3]-[1-6]$/.test(hash)){
    const index=LESSONS.findIndex(l=>'aula-'+l.id.replace('.','-')===hash);
    if(index>=0&&allowed(index)){S.current=index;route='lesson';return;}
  }
  route=['home','library','final'].includes(hash)?hash:'home';
}

function welcome(){
  const modal=$('#ws-ia-boas-vindas');
  if(S.welcomeSeen||!modal)return;
  try{modal.showModal()}catch(_){modal.setAttribute('open','')}
  modal.addEventListener('cancel',e=>e.preventDefault());
}

function onClick(ev){
  const exitLink=ev.target.closest('a[data-confirm-exit]');
  if(exitLink){ev.preventDefault();askExit(exitLink.href);return;}
  const el=ev.target.closest('button');if(!el)return;
  if(el.id==='welcome-start'){S.welcomeSeen=true;save();$('#ws-ia-boas-vindas')?.close();return;}
  if(el.id==='ws-recap-continue'){if(!S.recapHeard)return;if(recapAudio)recapAudio.pause();recapDlg?.close();return;}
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
  if(el.dataset.draftDownload!==undefined){downloadText('rascunho-do-prompt-ao-site.txt',S.draftText||'');notify('Rascunho baixado.');return;}
  if(el.dataset.draftClear!==undefined){if(confirm('Limpar todo o rascunho contínuo?')){S.draftText='';save();const area=$('#major-draft-area');if(area)area.value='';notify('Rascunho limpo.');}return;}
  if(el.dataset.jumpStep!==undefined){
    const target=Number(el.dataset.jumpStep),l=currentLesson();
    if(target>=0&&target<=4&&(target<=maxStep(l)||S.completed[l.id])){S.step=target;save();renderLesson();scrollToTop();}
    return;
  }
  if(el.dataset.subtab){S.subtab[currentLesson().id]=el.dataset.subtab;save();renderLesson();return;}
  if(el.dataset.route){navigate(el.dataset.route);return;}
  if(el.dataset.openLesson!==undefined){openLesson(Number(el.dataset.openLesson));return;}
  if(el.dataset.infografico!==undefined){S.focusGraphic=el.dataset.infografico;S.activeLibrary=6;save();navigate('library');return;}
  if(el.dataset.library!==undefined){S.activeLibrary=Number(el.dataset.library);save();renderLibrary();scrollToTop();return;}
  if(el.dataset.copyLibrary){const l=LESSONS.find(x=>x.id===el.dataset.copyLibrary);if(l)copyText(l.prompt).then(ok=>notify(ok?'Prompt copiado.':'Selecione para copiar.'));return;}
  if(el.dataset.copyExtra!==undefined){const x=EXTRA_PROMPTS[Number(el.dataset.copyExtra)];if(x)copyText(x.text).then(ok=>notify(ok?'Prompt complementar copiado.':'Selecione para copiar.'));return;}
  if(el.dataset.raioItem!==undefined){
    if(route!=='lesson'||currentLesson().id!=='1.4'||S.step!==4)return;
    S.raioX??={before:{},after:{},saved:false,phase:'before'};
    const phase=S.raioX.phase==='after'?'after':'before',i=Number(el.dataset.raioItem),rating=Number(el.dataset.raioRating);
    if(i>=0&&i<RAIO_CRITERIA.length&&rating>=1&&rating<=10){S.raioX[phase]??={};S.raioX[phase][i]=rating;save();renderLesson();}
    return;
  }
  if(el.dataset.choice!==undefined){
    const l=currentLesson(),spec=discoverySpec[l.id],a=Number(el.dataset.choice);
    S.answers['d-'+l.id]=a;S.discovery[l.id]=a===spec.correct;save();renderLesson();return;
  }
  if(el.dataset.hotspot!==undefined){
    const l=currentLesson(),spec=discoverySpec[l.id],a=Number(el.dataset.hotspot),key='vis-'+l.id;
    const visited=S.answers[key]||[];if(!visited.includes(a))visited.push(a);
    S.answers[key]=visited;if(visited.length===spec.items.length)S.discovery[l.id]=true;
    save();renderLesson();return;
  }
  if(el.dataset.classifyStep!==undefined){
    const l=currentLesson(),spec=discoverySpec[l.id],idx=Number(S.answers['cs-idx-'+l.id]||0);
    const picked=el.dataset.classifyStep,[,correct]=spec.items[idx]||[];
    if(picked===correct){
      S.answers['cs-idx-'+l.id]=idx+1;
      delete S.answers['cs-fb-'+l.id];delete S.answers['cs-pick-'+l.id];
      if(idx+1>=spec.items.length)S.discovery[l.id]=true;
    }else{
      S.answers['cs-pick-'+l.id]=picked;
      S.answers['cs-fb-'+l.id]='Ainda não é essa categoria.';
    }
    save();renderLesson();return;
  }
  if(el.dataset.seq!==undefined){
    const l=currentLesson(),spec=discoverySpec[l.id],a=Number(el.dataset.seq),key='seq-'+l.id;
    const seq=S.answers[key]||[];
    if(a===seq.length){
      seq.push(a);S.answers[key]=seq;
      if(seq.length===spec.items.length){S.discovery[l.id]=true;S.answers['seq-feedback-'+l.id]='Sequência correta!';}
      else delete S.answers['seq-feedback-'+l.id];
    }else{
      S.answers['seq-feedback-'+l.id]='Esse passo vem depois. Tente o próximo da ordem.';
    }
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
    case 'save-raio':if(avgRating(S.raioX.before,7)!==null){S.raioX.saved=true;S.subtab['1.4']='check';save();renderLesson();notify('Raio-X salvo.');}break;
    case 'start-raio-again':S.raioX.phase='after';save();renderLesson();break;
    case 'copy-raio-prompt':copyText(createImprovePrompt(S.raioX?.phase==='after'&&avgRating(S.raioX.after,7)!==null?S.raioX.after:S.raioX.before)).then(ok=>notify(ok?'Prompt copiado.':'Selecione para copiar.'));break;
    case 'save-light':{const scores=S.lighthouse?.[S.lighthouse.phase==='after'?'after':'before'];if(!lightValid(scores)){notify('Preencha as 4 notas entre 0 e 100.');break;}S.lighthouse.saved=true;S.subtab['3.4']='check';save();renderLesson();notify('Diagnóstico salvo.');break;}
    case 'light-after':S.lighthouse.phase='after';save();renderLesson();break;
    case 'copy-light-prompt':copyText(lighthousePrompt(S.lighthouse?.phase==='after'&&lightValid(S.lighthouse.after)?S.lighthouse.after:S.lighthouse.before)).then(ok=>notify(ok?'Prompt copiado.':'Selecione para copiar.'));break;
    case 'complete-checkpoint':completeCheckpoint();break;
    case 'skip-review':document.getElementById('certificado-oficial')?.scrollIntoView({behavior:'smooth',block:'start'});break;
    case 'download-prompts':downloadText('Do_prompt_ao_site_prompts.txt',LESSONS.map(x=>`${x.prompt_title}\n${x.prompt}\n`).concat(EXTRA_PROMPTS.map((x,i)=>`Extra ${i+1} · ${x.title}\n${x.text}\n`)).join('\n---\n\n'));break;
    case 'print-cert':printCert();break;
  }
}

function onInput(ev){
  if(ev.target.id==='major-draft-area'){S.draftText=ev.target.value;save();return;}
  const l=currentLesson();if(!l)return;
  if(ev.target.dataset.lightScore!==undefined&&l.id==='3.4'){
    S.lighthouse??={before:{},after:{},error:'',phase:'before',saved:false};
    const phase=S.lighthouse.phase==='after'?'after':'before';
    S.lighthouse[phase]??={};S.lighthouse[phase][ev.target.dataset.lightScore]=ev.target.value;save();return;
  }
  if(ev.target.dataset.lightError!==undefined&&l.id==='3.4'){S.lighthouse.error=ev.target.value;save();return;}
  if(ev.target.id==='practical-note'){
    S.practical[l.id]=ev.target.value;save();
    const b=$('[data-action="next-step"]');if(b)b.disabled=ev.target.value.trim().length<12;return;
  }
  if(ev.target.dataset.cp){
    S.checkpoints[l.id]??={};
    S.checkpoints[l.id][ev.target.dataset.cp]=ev.target.type==='checkbox'?ev.target.checked:ev.target.value;
    save();
  }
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
window.WSDP.ready.then(({student})=>{
  KEY='wshub:do-prompt-ao-site:aluno:v3:'+keyHash(String(student.id||student.email||student.nome||'aluno').trim().toLowerCase());
  const restored=(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(_){return {}}})();
  const remoteCount=Array.isArray(student.aulasConcluidas)?student.aulasConcluidas.length:0;
  const localCount=Object.values(restored.completed||{}).filter(Boolean).length;
  const restartDetected=localCount>remoteCount;
  S=restartDetected?{...defaultState(),notes:restored.notes||{},draftText:restored.draftText||''}:{...defaultState(),...restored};
  S.majorViewed=(S.majorViewed&&typeof S.majorViewed==='object')?S.majorViewed:{};
  S.majorPresented=(S.majorPresented&&typeof S.majorPresented==='object')?S.majorPresented:{};
  S.subtab=(S.subtab&&typeof S.subtab==='object')?S.subtab:{};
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
  main.innerHTML='<section class="resource-head"><h1>Não foi possível abrir a formação</h1><p id="dp-boot-error"></p><a class="btn btn-gold" href="/wshub/aluno/?ref=do-prompt-ao-site">Voltar ao login</a></section>';
  const out=$('#dp-boot-error');if(out)out.textContent=err.message||'Confirme a inscrição e a configuração online no WS Hub.';
});
})();