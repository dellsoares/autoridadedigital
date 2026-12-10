/* WS Hub · Do prompt ao site · v2.1.1
   Inclui: remoção de "Rever analogia", itens de 1.2 (2 de 6) um por vez,
   lembrete de análise passo a passo + rascunho contínuo no painel circular,
   e correção da digitação no passo 3 de 5 ("Pratique"). */
(()=>{'use strict';
const D=window.DP_DADOS;if(!D){document.body.textContent='Não foi possível carregar dados.js.';return;}
const LESSONS=D.lessons,TOTAL=LESSONS.length,GROUPS=[{id:1,name:'Criar',sub:'Da pesquisa ao primeiro site',icon:'◈'},{id:2,name:'Publicar',sub:'Do arquivo ao link público',icon:'◎'},{id:3,name:'Evoluir',sub:'Do site à interação',icon:'✦'}];
const AVATAR_CIRCLE_SRC='/assets/major-h/major-h-avatar-160.webp';
let KEY='wshub:do-prompt-ao-site:progresso:v1';
const defaultState=()=>({completed:{},maxStep:{},discovery:{},practical:{},promptDone:{},notes:{},draftText:'',checkpoints:{},majorViewed:{},majorPresented:{},failed:{},answers:{},published:false,current:0,step:0,welcomeSeen:false,finalQuiz:{},finalPassed:false,feedback:null,activeLibrary:0,raioX:{before:{},after:{},saved:false,phase:'before'},lighthouse:{before:{},after:{},draft:{},error:'',phase:'before',saved:false},reviewDismissed:false});
let S=defaultState();
try{const old=JSON.parse(localStorage.getItem(KEY)||'null');if(old&&typeof old==='object')S={...S,...old}}catch(_){}
const $=(q,root=document)=>root.querySelector(q),$$=(q,root=document)=>[...root.querySelectorAll(q)],main=$('#conteudo');
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(_){}};
const completed=()=>LESSONS.filter(l=>S.completed[l.id]).length;
const allowed=i=>i===0||LESSONS.slice(0,i).every(l=>!!S.completed[l.id]);
const currentLesson=()=>LESSONS[Math.max(0,Math.min(S.current,TOTAL-1))];
const maxStep=l=>Number(S.maxStep[l.id]||0);
const countGroup=g=>LESSONS.filter(l=>l.group===g&&S.completed[l.id]).length;
const xpPoints=()=>completed()*100+Object.values(S.discovery||{}).filter(Boolean).length*25+Object.values(S.promptDone||{}).filter(Boolean).length*25;
let route='home',majorOpen=false,majorContext='lesson',majorActiveKey=null,majorSelectedKey=null,majorHistoryOpen=false,majorMode='dica',toastTimer=0;
const MODES_TIP='Existem dois caminhos, mas só um objetivo: criar seu site. No modo gratuito você usa ferramentas sem assinatura, divide tarefas grandes em pedidos menores e aproveita melhor seus limites. No modo Turbo, quem já possui uma ferramenta paga pode utilizar recursos e limites adicionais, quando disponíveis. É como ensaiar com o equipamento que você tem ou com uma mesa de som mais completa: a qualidade da música continua dependendo de você. Você não precisa comprar nada, não precisa escolher um modo fixo e pode alternar entre as orientações em qualquer aula.';

function notify(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3000)}

function header(){
 const n=completed(),percent=Math.round(n/TOTAL*100);
 $('#side-percent').textContent=percent+'%';
 $('#side-count').textContent=`${n} de ${TOTAL} aulas · ${xpPoints()} XP`;
 $('#side-bar').style.width=percent+'%';
 $('#top-state').textContent=n===TOTAL?'Trilha concluída':`${n}/${TOTAL} · ${xpPoints()} XP`;
 $('.live').classList.toggle('finished',n===TOTAL);
 renderNav();
}

function closeMenu(){const rail=$('#rail');rail.classList.remove('open');$('#mobile-shade').hidden=true;$('#menu-button').setAttribute('aria-expanded','false')}

function renderNav(){
 let html='';
 for(const g of GROUPS){
  const list=LESSONS.map((l,i)=>({l,i})).filter(o=>o.l.group===g.id);
  html+=`<div class="nav-group"><div class="nav-group-name"><span>${g.icon} ${g.id.toString().padStart(2,'0')} · ${g.name}</span><small>${countGroup(g.id)}/${list.length}</small></div>`;
  for(const {l,i} of list){
   const locked=!allowed(i);
   html+=`<button type="button" class="navbtn ${route==='lesson'&&S.current===i?'active':''} ${S.completed[l.id]?'done':''}" data-open-lesson="${i}" ${locked?'disabled title="Conclua as aulas anteriores"':''} ${route==='lesson'&&S.current===i?'aria-current="step"':''}><span class="num">${S.completed[l.id]?'✓':locked?'🔒':l.id}</span><span class="navbtn-text">${esc(l.title)}<small>${S.completed[l.id]?'Concluída':locked?'Aguardando desbloqueio':`Etapa ${g.id}`}</small></span></button>`;
  }
  html+='</div>';
 }
 html+=`<div class="nav-extra"><button class="navbtn ${route==='library'&&S.activeLibrary!==6?'active':''}" data-route="library"><span class="num">♧</span><span class="navbtn-text">Biblioteca do aluno<small>Prompts, guias, acervo visual</small></span></button><button class="navbtn ${route==='library'&&S.activeLibrary===6?'active':''}" data-action="open-infographics"><span class="num">▣</span><span class="navbtn-text">Infográficos<small>Ilustrações liberadas por aula</small></span></button><button class="navbtn ${route==='final'?'active':''}" data-route="final" ${completed()!==TOTAL?'disabled':''}><span class="num">★</span><span class="navbtn-text">Avaliação e feedback<small>${completed()===TOTAL?'Disponível':'Após as 14 aulas'}</small></span></button><button class="navbtn ${route==='home'?'active':''}" data-route="home"><span class="num">⌂</span><span class="navbtn-text">Apresentação do curso<small>Mapa da jornada</small></span></button></div>`;
 $('#course-nav').innerHTML=html;
}

function navigate(where){retireMajor(false);route=where;closeMenu();history.replaceState(null,'',where==='lesson'?`#aula-${currentLesson().id.replace('.','-')}`:`#${where}`);render();scrollToTop()}
function scrollToTop(){const target=main.getBoundingClientRect().top+scrollY-75;window.scrollTo({top:Math.max(0,target),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}

function intro(){
 const next=LESSONS.findIndex((l,i)=>allowed(i)&&!S.completed[l.id]);
 return `<section class="hero"><div class="hero-content"><span class="kicker">WS Hub · Formação prática · ${xpPoints()} XP</span><h1>Do prompt <em>ao site</em></h1><p>${esc(D.course.subtitle)}</p><p><strong>${esc(D.course.tagline)}</strong></p><div class="hero-actions"><button class="btn btn-gold" data-open-lesson="${next>=0?next:0}">${completed()?'Continuar minha jornada':'Começar minha jornada'} →</button><button class="btn btn-ghost" data-route="library">Conhecer a biblioteca</button></div></div><img src="assets/do-prompt-ao-site-identidade.webp" width="640" height="640" alt="Identidade de Do prompt ao site" fetchpriority="high"></section><aside class="notice"><strong>Quer enviar seu projeto passo a passo depois?</strong><p>Salve suas etapas e anotações no bloco circular e envie seu projeto passo a passo depois para eu analisar.</p></aside><h2 class="section-title">Uma construção, três etapas</h2><div class="journey">${GROUPS.map(g=>`<article class="journey-card ${countGroup(g.id)===LESSONS.filter(l=>l.group===g.id).length?'done':''}"><span class="journey-num">${g.icon} ETAPA ${String(g.id).padStart(2,'0')}</span><h3>${g.name}</h3><p>${g.sub}. ${g.id===1?'Pesquisar informações reais, escrever um bom briefing e construir uma landing page.':g.id===2?'Entender hospedagem, domínio e repositórios para colocar a página no ar.':'Dar movimento, otimizar imagens e criar um widget útil ao mesmo site.'}</p><small>${countGroup(g.id)} de ${LESSONS.filter(l=>l.group===g.id).length} aulas concluídas</small></article>`).join('')}</div><section class="mode-intro" aria-labelledby="mode-intro-title"><div class="mode-intro-head"><span class="small-label">Antes de começar</span><h2 id="mode-intro-title">Dois caminhos. O mesmo projeto.</h2><p>O curso funciona por completo sem assinaturas. Quando uma ferramenta oferecer mais recursos numa versão paga, você verá a alternativa Turbo — sem perder o caminho gratuito.</p></div><div class="modes"><article class="mode"><span class="mode-chip">Comece por aqui</span><h3>Modo gratuito</h3><p>O melhor resultado possível usando recursos grátis. Divida pedidos longos em etapas, confira as respostas e use hospedagem gratuita. <strong>É a rota principal de todas as aulas.</strong></p></article><article class="mode"><span class="mode-chip">Se já tiver acesso</span><h3>Modo Turbo · Opcional</h3><p>Para quem já utiliza uma ferramenta paga: aproveite limites maiores, recursos extras e fluxos mais integrados, quando disponíveis. <strong>Pagar não substitui pesquisa nem revisão.</strong></p></article></div><div class="mode-intro-foot"><span>Não é preciso escolher ou ativar um modo: você pode consultar os dois em cada aula.</span><button type="button" class="btn btn-ghost" data-action="open-modes-library">Entender grátis e Turbo na biblioteca</button></div></section><aside class="notice"><strong>Como funciona a jornada?</strong><p>O conteúdo surge em pequenas telas. Você experimenta, registra sua decisão, responde ao desafio e só então libera o próximo passo. Pode voltar para rever e seu progresso fica guardado neste navegador.</p></aside><section class="illustrations-intro"><div><span class="small-label">RECURSOS VISUAIS DO CURSO</span><h2>Uma analogia e um avatar em cada aula</h2><p>São 14 analogias explicadas por Wendell, com 14 poses diferentes do avatar pixel art. Os infográficos surgem conforme você aprende: o primeiro é liberado na aula 1.2.</p><button type="button" class="btn btn-ghost" data-action="open-infographics">Abrir biblioteca de infográficos</button></div><img src="assets/wendell-analogia-1-1.webp" width="150" height="172" alt="Avatar pixel art do instrutor, com a mão levantada" loading="lazy"></section>`;
}

function lessonHeader(l){
 const n=Math.max(0,Math.min(4,S.step)),names=['Entenda','Descubra','Pratique','Use o prompt','Confira'];
 const art=INFOGRAFICOS.find(g=>g.lesson===l.id);
 const mentor=n>0?`<div class="lesson-mentor" aria-label="Material ilustrado desta aula"><img src="assets/wendell-analogia-${l.id.replace('.','-')}.webp" width="70" height="78" alt="Avatar pixel art do instrutor desta aula" decoding="async"><div><span>Wendell explica · Aula ${esc(l.id)}</span>${art?`<button type="button" data-infografico="${esc(l.id)}">Ver infográfico na biblioteca</button>`:''}</div></div>`:'';
 return `<section class="lesson-intro"><div><span class="kicker">${GROUPS[l.group-1].icon} ETAPA ${String(l.group).padStart(2,'0')} · ${GROUPS[l.group-1].name} · ${esc(l.id)}</span><h1>${esc(l.title)}</h1><p>Uma ideia de cada vez, sem pular a prática.</p></div><span class="lesson-step-count">${n+1} de 5 · ${names[n]}</span></section><div class="step-track" role="progressbar" aria-valuemin="1" aria-valuemax="5" aria-valuenow="${n+1}" aria-label="Progresso na aula">${names.map((_,i)=>`<span class="step-tick ${i<n?'done':i===n?'active':''}" title="${names[i]}"></span>`).join('')}</div>${mentor}`;
}

function actionBar(l,{allow=false,text='Continuar',action='next-step',hint=''}={}){
 const defaultHint=S.step<4?'Conclua a ação desta tela para avançar.':'Uma ação concreta libera a próxima aula.';
 return `<div class="action-bar"><button class="btn btn-ghost" data-action="previous">← ${S.step===0?'Mapa do curso':'Voltar'}</button><button class="btn btn-gold" data-action="${action}" ${allow?'':'disabled'}>${text} →</button><p data-action-hint>${esc(hint||defaultHint)}</p></div>`;
}

function sectionMarkup(l,onlyExplain=false){
 const parts=l.sections||[];
 const selected=onlyExplain?parts.filter(p=>/explica/i.test(p.title)):parts.filter(p=>!/explica/i.test(p.title));
 return selected.map(p=>`<section class="white-card"><h3>${esc(p.title)}</h3>${p.html}</section>`).join('');
}

const ANALOGIAS={"1.1":{"intro":"Antes de subir ao palco, escolha o repertório.","points":[["Público","Quem vai assistir e quais dúvidas essa pessoa tem?"],["Objetivo","O que você quer que o visitante compreenda ou faça?"],["Conteúdo","Use informações confirmadas, como um repertório realmente ensaiado."],["Direção","Com esse roteiro claro, a IA consegue montar a primeira versão."]]},"1.2":{"intro":"Criar um site é como produzir um show.","points":[["HTML","É o mapa do palco: define onde ficam títulos, imagens, botões e seções."],["CSS","É a direção de arte: escolhe cores, fontes, iluminação e disposição visual."],["JavaScript","É a equipe técnica: responde a cliques e faz o FAQ abrir e fechar."],["Site","É o show completo, a experiência que o público encontra."],["Domínio","É o endereço divulgado nos cartazes e ingressos."],["Hospedagem","É a casa de shows que mantém os arquivos acessíveis na internet."],["Para estrear","Você pode usar o endereço gratuito de uma plataforma. O domínio próprio pode vir depois."]]},"1.3":{"intro":"Um prompt funciona como o roteiro entregue à banda.","points":[["Pedido vago","“Faça um show bonito” pode produzir qualquer resultado."],["Briefing","Informe público, objetivo, serviços reais e ação desejada."],["Limites","Diga o que não pode ser inventado nem publicado."],["Boa direção","Peça arquivos completos e explique como avaliar a primeira versão."]]},"1.4":{"intro":"A primeira versão do site é como uma gravação de ensaio.","points":[["Ouça tudo","Abra o arquivo no navegador e veja o resultado inteiro."],["Corrija a execução","Revise título, textos, botões, FAQ e uso no celular."],["Confira os fatos","Não publique depoimentos, números ou fotos sem autorização."],["Só então avance","A primeira tentativa é um ponto de partida, não o show definitivo."]]},"1.5":{"intro":"Um arranjo pronto não substitui a identidade de uma banda.","points":[["Voz própria","Troque frases genéricas por informações reais sobre o projeto."],["Estilo","Escolha fontes, cores e imagens que combinem com a proposta."],["Sem excesso","Evite animações e efeitos que disputem atenção com o conteúdo."],["Resultado","Uma página reconhecível, útil e diferente de um modelo qualquer."]]},"2.1":{"intro":"Para apresentar seu show, as pessoas precisam encontrar o endereço.","points":[["Hospedagem","É a casa de shows que guarda os arquivos do site."],["Domínio","É o endereço que aparece no convite."],["DNS","Liga o nome do domínio ao lugar onde o site está hospedado."],["Começo possível","Uma plataforma pode oferecer hospedagem e endereço gratuitos."]]},"2.2":{"intro":"Antes de fechar um show, ninguém olha só o cachê anunciado.","points":[["Preço inicial","Uma promoção pode durar apenas o primeiro período."],["Custo real","Confira renovação, adicionais, limites e cancelamento."],["Comparação","Avalie o que cada plano entrega, e não apenas o preço."],["Sem pressa","Se o gratuito atende ao projeto, você pode começar por ele."]]},"2.3":{"intro":"O GitHub funciona como um estúdio que guarda as gravações do projeto.","points":[["Repositório","Organiza os arquivos do site em um só lugar."],["Commit","Registra uma versão e o que foi alterado."],["Histórico","Permite comparar o que mudou e recuperar uma versão anterior."],["Cuidado","Antes de grandes mudanças, salve a versão que já funciona."]]},"2.4":{"intro":"Publicar um site é abrir as portas da casa de shows.","points":[["No computador","O arquivo é um ensaio que só você vê."],["Na internet","Uma publicação oferece um endereço acessível ao público."],["Passagem de som","Teste o link sem fazer login, os botões, imagens e o celular."],["Se falhar","Revise a publicação e corrija os arquivos sem apagar a versão boa."]]},"2.5":{"intro":"SEO é como um bom cartaz: ajuda o público a entender o show.","points":[["Título claro","Mostra de que trata a página."],["Descrição útil","Apresenta o que a pessoa encontrará, sem promessas falsas."],["Conteúdo confiável","Responde dúvidas reais e mantém informações verificáveis."],["Limite importante","SEO ajuda os buscadores, mas não garante primeiro lugar."]]},"3.1":{"intro":"Uma boa iluminação destaca o refrão; luzes demais atrapalham.","points":[["Movimento com função","Use transições curtas para orientar o olhar."],["Sem distração","Evite efeitos que prejudiquem a leitura ou o clique."],["Acessibilidade","Respeite pessoas que preferem reduzir animações."],["Teste","Veja se o site continua fácil de usar no celular."]]},"3.2":{"intro":"Uma gravação enorme demora a chegar; uma imagem pesada também.","points":[["Tamanho","Use dimensões adequadas para o espaço onde aparece."],["Formato","WebP pode reduzir o peso sem destruir a imagem."],["Compressão","Compare a versão original e a otimizada visualmente."],["Escolha","O melhor arquivo equilibra nitidez, peso e velocidade."]]},"3.3":{"intro":"Num show, pedir uma música só funciona se a equipe atender.","points":[["Função","Um widget precisa resolver uma necessidade concreta."],["Interação","Pode calcular, receber uma resposta ou abrir uma consulta."],["Teste","Confira entradas corretas, erros e comportamento no celular."],["Simplicidade","Não instale recursos que apenas enfeitam e complicam a página."]]},"3.4":{"intro":"Antes de um show, a equipe faz a passagem de som.","points":[["Primeiro","Guarde a versão estável do site."],["Depois","Confira imagens, links, botões e telas pequenas."],["Diagnóstico","Use uma análise técnica para observar desempenho, acessibilidade, boas práticas e SEO."],["Melhoria","Corrija os problemas relevantes, teste novamente e compare as notas."],["Lembrete","Uma nota alta ajuda a orientar melhorias, mas não garante posição no Google."]]}};
const INFOGRAFICOS=[{"lesson":"1.2","file":"infografico-1-2-mapa-musical.webp","title":"O mapa musical da criação de sites"},{"lesson":"1.3","file":"infografico-1-3-do-briefing-ao-prompt.webp","title":"Do briefing ao prompt — o roteiro do show"},{"lesson":"1.4","file":"infografico-1-4-do-chat-ao-index.webp","title":"Do chat ao primeiro index.html — cinco passos"},{"lesson":"2.1","file":"infografico-2-1-endereco-dns.webp","title":"O caminho até seu site: domínio, DNS e hospedagem"},{"lesson":"2.3","file":"infografico-2-3-github.webp","title":"GitHub: o estúdio das versões"},{"lesson":"2.5","file":"infografico-2-5-seo.webp","title":"SEO: o cartaz do seu show"},{"lesson":"3.2","file":"infografico-3-2-imagens-leves.webp","title":"Imagens leves: show mais ágil"},{"lesson":"3.4","file":"infografico-3-4-lighthouse.webp","title":"Passagem de som: análise técnica do seu site"}];

function stageVisual(l){
 const a=ANALOGIAS[l.id];if(!a)return '';
 const asset=`assets/wendell-analogia-${l.id.replace('.','-')}.webp`;
 const graphic=INFOGRAFICOS.find(g=>g.lesson===l.id);
 return `<aside class="music-illustration analogia-wendell" aria-label="Uma analogia para guardar, por Wendell Soares"><div class="analogia-copy"><span class="small-label">Uma analogia para guardar</span><p class="analogia-intro">${esc(a.intro)}</p><ul class="analogia-pontos">${a.points.map(([t,p])=>`<li><strong>${esc(t)}:</strong> ${esc(p)}</li>`).join('')}</ul>${graphic?`<button type="button" class="analogia-graphic-preview" data-infografico="${esc(l.id)}" aria-label="Abrir ${esc(graphic.title)} na biblioteca"><img src="assets/${esc(graphic.file)}" width="120" height="68" loading="lazy" alt="Prévia do infográfico ${esc(graphic.title)}"><span><b>Infográfico desta aula</b><small>Ver na biblioteca →</small></span></button>`:''}<span class="analogia-signature">Wendell Soares explica</span></div><figure class="analogia-figure"><img src="${asset}" alt="Avatar pixel art do instrutor Wendell Soares" width="300" height="300" loading="lazy" decoding="async"></figure></aside>`;
}

function openingStep(l){
 const reminder=l.id==='1.1'?'<aside class="notice"><strong>Quer enviar seu projeto passo a passo depois?</strong><p>Salve suas etapas e anotações no bloco circular e envie seu projeto passo a passo depois para eu analisar.</p></aside>':'';
 return `<div class="chapter-head"><span class="small-label">1 · Entenda</span><strong>O que você vai aprender</strong></div><div class="chapter-body"><h2>${esc(l.title)}</h2>${reminder}<div class="study-quote">${l.opening_html||''}</div>${stageVisual(l)}<div class="section-stack">${sectionMarkup(l,true)||`<section class="white-card"><h3>O ponto principal</h3>${l.opening_html}</section>`}</div>${actionBar(l,{allow:true,text:'Entendi, quero experimentar'})}</div>`;
}

const discoverySpec={
'1.1':{type:'classify',question:'Separe informação confirmada, ideia a pesquisar e afirmação sem prova.',items:[['Atendimento de segunda a sábado, confirmado pelo proprietário','Fato confirmado'],['Somos o melhor salão do bairro','Não utilizar'],['Talvez ofereça agendamento','Ideia a pesquisar']],options:['Fato confirmado','Ideia a pesquisar','Não utilizar']},
'1.2':{type:'hotspots',question:'Descubra as partes de uma página: toque nos quatro pontos.',items:[['Título','HTML','O HTML organiza a estrutura e o conteúdo.'],['Cor do botão','CSS','O CSS define aparência, cores e apresentação.'],['FAQ abre e fecha','JavaScript','O JavaScript responde às interações.'],['Endereço','Domínio','O endereço ajuda a pessoa a encontrar a página.']]},
'1.3':{type:'choice',question:'Qual pedido pode produzir uma página menos genérica?',items:['Faça um site premium.','Crie uma página clara para [projeto], com [público], [serviços confirmados], [diferencial] e [ação].'],correct:1,why:'O segundo inclui objetivo, público, fatos e ação; oferece mais contexto para a IA.'},
'1.4':{type:'hotspots',question:'Conheça os elementos da primeira versão. Toque em cada área.',items:[['Título','HTML','O título diz claramente o que a página oferece.'],['Ação','CTA','O botão conduz o visitante à ação principal.'],['FAQ','Acordeão','As perguntas abrem e fecham ao clicar.'],['Celular','Responsivo','A página precisa funcionar em telas pequenas.']]},
'1.5':{type:'choice',question:'Qual texto é mais específico e verificável?',items:['Transformamos sonhos em experiências únicas.','Cortes masculinos com agendamento pelo WhatsApp e atendimento no bairro [confirmado].'],correct:1,why:'O segundo descreve serviço, canal e região; cada dado ainda precisa ser confirmado.'},
'2.1':{type:'choice',question:'O que é necessário para colocar uma landing page simples na internet?',items:['Comprar obrigatoriamente um domínio e um servidor.','Utilizar uma hospedagem de páginas estáticas com endereço gratuito.'],correct:1,why:'Você pode publicar com o subdomínio fornecido pela plataforma.'},
'2.2':{type:'choice',question:'Uma oferta diz R$ 5 no primeiro ano e R$ 260 na renovação. O que fazer?',items:['Comprar agora: R$ 5 prova que é mais barato.','Comparar custo de renovação, condições, adicionais e a alternativa gratuita.'],correct:1,why:'Os valores do exemplo são fictícios. A renovação faz parte do custo real.'},
'2.3':{type:'choice',question:'Qual é a função principal de um repositório GitHub?',items:['Guardar os arquivos e acompanhar versões do projeto.','Comprar e registrar domínios próprios.'],correct:0,why:'Repositórios organizam código e histórico de alterações; são diferentes de domínio e hospedagem.'},
'2.4':{type:'order',question:'Toque nas ações na ordem da publicação.',items:['Separe os arquivos','Envie','Publique','Abra a URL','Teste','Registre']},
'2.5':{type:'choice',question:'Sitemap e metadados garantem primeiras posições no Google?',items:['Sim, o buscador sempre dá prioridade.','Não. Eles ajudam na compreensão, mas não garantem indexação ou posição.'],correct:1,why:'Preparação básica e estratégia de posicionamento são trabalhos diferentes.'},
'3.1':{type:'choice',question:'Qual movimento melhora a experiência?',items:['Elementos piscando, botões que se movem e longas esperas.','Transições discretas que orientam sem atrapalhar a leitura ou o clique.'],correct:1,why:'A animação deve servir à mensagem e respeitar a preferência por movimento reduzido.'},
'3.2':{type:'choice',question:'Duas versões da mesma imagem parecem igualmente boas no tamanho real. Qual escolher?',items:['A de resolução excessiva, mesmo com peso muito maior.','A versão menor que mantém qualidade perceptível e dimensões adequadas.'],correct:1,why:'O objetivo é equilíbrio entre qualidade e peso, sem sacrificar o resultado visual.'},
'3.3':{type:'choice',question:'Qual widget combina melhor com um salão de beleza?',items:['Um simulador simples de serviços com informações reais.','Um cadastro bancário obrigatório para ver os preços.'],correct:0,why:'O recurso deve ajudar o visitante, sem exigir coleta sensível ou servidor neste curso.'},
'3.4':{type:'choice',question:'O botão antigo parou de funcionar após adicionar o widget. O que fazer?',items:['Reconstruir a página inteira imediatamente.','Comparar com a versão anterior, identificar o conflito e corrigir apenas o necessário.'],correct:1,why:'Preservar a versão estável facilita corrigir problemas sem perder recursos.'}
};

function discoveryStep(l){
 const spec=discoverySpec[l.id];const passed=!!S.discovery[l.id];
 const dyn=l.dynamic?`<section class="white-card"><h3>Dinâmica proposta no roteiro</h3>${l.dynamic_html}</section>`:'';
 let w='';
 if(spec.type==='choice'){
  w=`<p class="quiz-label">${esc(spec.question)}</p><div class="choice-grid">${spec.items.map((v,i)=>`<button class="choice ${S.answers['d-'+l.id]===i?(i===spec.correct?'good':'bad'):''}" data-choice="${i}" data-correct="${spec.correct}" type="button"><strong>${String.fromCharCode(65+i)}</strong><span>${esc(v)}</span></button>`).join('')}</div>${S.answers['d-'+l.id]!==undefined?`<div class="feedback ${passed?'success':'warning'}" role="status">${passed?'✓ Correto (+25 XP). ':'Tente novamente. '}${esc(spec.why)}</div>`:''}`;
 }else if(spec.type==='hotspots'){
  const visited=S.answers['vis-'+l.id]||[];
  w=`<p class="quiz-label">${esc(spec.question)}</p><div class="card-grid">${spec.items.map(([label,term,text],i)=>`<button class="choice ${visited.includes(i)?'good':''}" data-hotspot="${i}" type="button"><strong>${esc(label)} ${visited.includes(i)?'✓':'+'}</strong><span>${visited.includes(i)?esc(term+' — '+text):'Toque para revelar a função'}</span></button>`).join('')}</div><p class="mini-info">${visited.length} de ${spec.items.length} elementos descobertos.</p>`;
 }else if(spec.type==='classify'){
  const selected=S.answers['class-'+l.id]||{};const attempted=!!S.answers['class-attempted-'+l.id];
  const hints=['Essa informação foi confirmada diretamente com o responsável?','Uma afirmação de superioridade precisa de prova verificável.','A palavra “talvez” indica algo que ainda precisa ser investigado.'];
  w=`<p class="quiz-label">${esc(spec.question)}</p><div class="classify-list">${spec.items.map(([text,correct],i)=>`<div class="classify-row ${attempted&&selected[i]!==correct?'needs-review':attempted?'is-correct':''}"><p>${esc(text)}${attempted&&selected[i]!==correct?`<small class="classify-hint">${hints[i]}</small>`:attempted?'<small class="classify-ok">✓ Classificação correta</small>':''}</p><select aria-label="Classificação do cartão ${i+1}" data-classify="${i}"><option value="">Escolha a categoria</option>${spec.options.map(o=>`<option value="${esc(o)}" ${selected[i]===o?'selected':''}>${esc(o)}</option>`).join('')}</select></div>`).join('')}</div><button class="btn btn-ghost" data-action="grade-class" type="button">Conferir classificação</button>${S.answers['class-feedback-'+l.id]?`<div class="feedback ${passed?'success':'warning'}">${S.answers['class-feedback-'+l.id]}</div>`:''}`;
 }else if(spec.type==='order'){
  const sequence=S.answers['seq-'+l.id]||[];
  w=`<p class="quiz-label">${esc(spec.question)}</p><div class="sequence"><div class="sequence-queue">${spec.items.map((v,i)=>`<button type="button" class="sequence-item" data-seq="${i}" ${sequence.includes(i)?'disabled':''}>${esc(v)}</button>`).join('')}</div><div class="sequence-result">${sequence.length?sequence.map(i=>`<span class="sequence-pill">${esc(spec.items[i])}</span>`).join(''):'<span class="mini-info">A sequência aparece aqui.</span>'}</div><button type="button" class="btn btn-ghost" data-action="reset-seq">Recomeçar sequência</button>${S.answers['seq-feedback-'+l.id]?`<div class="feedback ${passed?'success':'warning'}">${S.answers['seq-feedback-'+l.id]}</div>`:''}</div>`;
 }
 return `<div class="chapter-head"><span class="small-label">2 · Descubra</span><strong>Aprenda interagindo</strong></div><div class="chapter-body"><h2>Entenda na prática</h2>${dyn}<section class="checkpoint">${w}</section>${actionBar(l,{allow:passed,text:'Seguir para minha prática'})}</div>`;
}

function practiceStep(l){
 const toolLink=l.id==='3.2'?'<aside class="notice"><strong>Ferramenta recomendada: WS Tools</strong><p>Para converter e comprimir imagens gratuitamente, acesse <a href="https://wstools.site/" target="_blank" rel="noopener noreferrer">wstools.site</a>.</p></aside>':'';
 const practical=String(S.practical[l.id]||'');
 const chars=practical.trim().length;
 const ok=chars>=12;
 let parts=sectionMarkup(l,false);
 if(!parts)parts=`<section class="white-card"><h3>Aplique ao seu projeto</h3>${l.opening_html}</section>`;
 const hint=ok?'Pronto para avançar ao prompt.':`Digite ao menos 12 caracteres (${chars}/12) para liberar o botão.`;
 return `<div class="chapter-head"><span class="small-label">3 · Pratique</span><strong>Sua decisão faz diferença</strong></div><div class="chapter-body"><h2>Agora é com você</h2>${l.id==='1.4'?'<div class="guided-intro"><strong>Antes de salvar, escolha sua IA e prepare o pedido.</strong><p>O resultado esperado é uma página que funciona no seu computador. Publicar é uma etapa posterior.</p></div>':''}${parts}${toolLink}<section class="checkpoint"><h3>Registre sua prática</h3><p>Escreva uma observação específica sobre o que você pesquisou, testou ou decidiu. Esse registro ajuda a construir um projeto que não seja genérico.</p><div class="input-row"><label for="practical-note">Minha anotação nesta aula</label><textarea id="practical-note" class="form-control" rows="4" placeholder="O que fiz, comparei ou decidi?">${esc(practical)}</textarea></div><p class="mini-info" id="practical-counter">${chars}/12 caracteres mínimos · Salvo automaticamente neste navegador.</p></section>${actionBar(l,{allow:ok,text:'Ir para o prompt',hint})}</div>`;
}

function promptStep(l){
 const copied=!!S.promptDone[l.id];
 return `<div class="chapter-head"><span class="small-label">4 · Use o prompt</span><strong>Gratuito primeiro, Turbo opcional</strong></div><div class="chapter-body"><h2>Peça com intenção</h2><section class="prompt-card"><span class="small-label">Prompt ${esc(l.id)} · Texto aprovado</span><h3>${esc(l.prompt_title)}</h3><p>Leia o pedido, adapte os campos entre colchetes e confira o resultado antes de usá-lo no seu projeto.</p><details class="prompt-details" open><summary>Ver prompt completo</summary><pre id="prompt-text">${esc(l.prompt)}</pre></details><div class="prompt-controls"><button class="btn btn-gold" type="button" data-action="copy-prompt">⧉ Copiar prompt</button><button class="btn btn-ghost" type="button" data-action="mark-prompt">Já adaptei ou utilizei o prompt</button></div></section><p class="mode-reminder"><strong>Qual devo seguir?</strong> Comece pelo gratuito. Turbo é apenas uma sugestão para quem já usa um plano pago — não muda a atividade nem a nota. Veja a explicação completa na biblioteca.</p><div class="modes"><section class="mode"><span class="mode-chip">Comece por aqui</span><h3>Modo gratuito</h3>${l.free_html||''}</section><section class="mode"><span class="mode-chip">Se já tiver acesso</span><h3>Modo Turbo · Opcional</h3>${l.turbo_html||''}</section></div>${copied?'<div class="feedback success">✓ Etapa do prompt concluída (+25 XP). A revisão do resultado ainda depende de você.</div>':''}${actionBar(l,{allow:copied,text:'Ir para a conferência'})}</div>`;
}

function inputField(id,label,placeholder='',kind='text'){const val=S.checkpoints[currentLesson().id]?.[id]||'';return `<div class="input-row"><label for="cp-${id}">${esc(label)}</label><input class="form-control" id="cp-${id}" data-cp="${id}" type="${kind}" autocomplete="off" placeholder="${esc(placeholder)}" value="${esc(val)}"></div>`}
function checkItem(id,label){const yes=!!S.checkpoints[currentLesson().id]?.[id];return `<label class="check-line"><input type="checkbox" data-cp="${id}" ${yes?'checked':''}><span>${esc(label)}</span></label>`}
function selectField(id,label,options){const val=S.checkpoints[currentLesson().id]?.[id]||'';return `<div class="input-row"><label for="cp-${id}">${esc(label)}</label><select class="form-control" data-cp="${id}" id="cp-${id}"><option value="">Escolha</option>${options.map(([v,t])=>`<option value="${esc(v)}" ${val===v?'selected':''}>${esc(t)}</option>`).join('')}</select></div>`}

const checkpointSpecs={
'1.1':{fields:[['project','Projeto'],['audience','Público'],['action','Ação principal']],checks:[['permission','Tenho informações próprias ou autorização para usar materiais de terceiros.']]},
'1.2':{singleBySingle:true,select:[['html','O que organiza a estrutura?',[['HTML','HTML'],['CSS','CSS'],['JavaScript','JavaScript']],'HTML'],['css','O que define aparência?',[['CSS','CSS'],['HTML','HTML'],['JavaScript','JavaScript']],'CSS'],['js','O que responde às interações?',[['JavaScript','JavaScript'],['HTML','HTML'],['CSS','CSS']],'JavaScript']]},
'1.3':{fields:[['direction','Direção visual escolhida'],['different','O que será diferente de um site genérico?'],['avoid','O que você vai evitar?']]},
'1.4':{checks:[['open','Abri o index.html no navegador'],['button','Testei o botão principal'],['faq','Abri e fechei o FAQ'],['facts','Conferi as informações publicadas'],['mobile','Li o conteúdo no celular']]},
'1.5':{fields:[['dec1','Primeira decisão própria'],['dec2','Segunda decisão própria'],['dec3','Terceira decisão própria']],checks:[['functional','Tenho um index.html funcional']]},
'2.1':{select:[['domain','Preciso comprar domínio para publicar minha primeira landing page?',[['nao','Não'],['sim','Sim']],'nao']]},
'2.2':{checks:[['renew','Conferir renovação'],['addons','Conferir adicionais'],['limits','Conferir limites'],['cancel','Conferir cancelamento'],['owner','Conferir titularidade']]},
'2.3':{checks:[['backup','Tenho uma cópia recuperável do meu index.html'],['assets','Sei onde minhas imagens estão guardadas']]},
'2.4':{fields:[['url','URL pública do site (https://)']],checks:[['anonymous','Testei em janela anônima ou outro dispositivo'],['links','Testei links, imagens, botão e FAQ'],['mobile','Testei no celular']],allowFallback:true},
'2.5':{select:[['sitemap','Criar sitemap garante aparecer em primeiro lugar?',[['false','Falso'],['true','Verdadeiro']],'false'],['blog','Site com blog frequente exige outra estratégia?',[['true','Verdadeiro'],['false','Falso']],'true']]},
'3.1':{fields:[['effect1','Primeiro efeito e sua justificativa'],['effect2','Segundo efeito e sua justificativa']],checks:[['reduced','Testei movimento reduzido'],['clicks','Todos os cliques continuam funcionando']]},
'3.2':{fields:[['before','Peso original da imagem (KB)'],['after','Peso final da imagem (KB)']],checks:[['quality','Conferi que a qualidade visual continua boa']]},
'3.3':{fields:[['problem','Problema do visitante'],['widget','Widget escolhido'],['data','Dados reais que vou utilizar']],checks:[['two-tests','Testei pelo menos dois resultados possíveis']]},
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
 const chosen=(weak.length?weak:RAIO_CRITERIA.map((text,i)=>({text,score:Number(rating?.[i])})).sort((a,b)=>a.score-b.score).slice(0,3));
 return `Estou melhorando minha primeira landing page, construída em index.html. Vou enviar o código completo a seguir. Reavaliei a página e identifiquei estes pontos: \n${chosen.map(x=>`- ${x.text} Minha nota: ${x.score}/10`).join('\n')}\nFaça apenas as alterações necessárias para corrigir esses itens. Preserve as partes que já funcionam, meu conteúdo real e a identidade visual. Não invente fatos, fotos, depoimentos nem dados comerciais. Antes de alterar, explique brevemente o que fará; depois devolva o arquivo index.html completo, pronto para substituir o anterior, com uma lista simples de testes.\n\nMeu arquivo atual: [COLE AQUI O CÓDIGO HTML COMPLETO]`;
}

function raioXPanel(){
 const rx=S.raioX||(S.raioX={before:{},after:{},saved:false,phase:'before'});
 const phase=rx.phase==='after'?'after':'before',values=rx[phase]||{};
 const mean=avgRating(values,7);const firstMean=avgRating(rx.before,7);
 let html=`<section class="raio-panel" aria-labelledby="raio-title"><span class="small-label">Atividade interativa · Aula 1.4</span><h3 id="raio-title">Raio-X do meu primeiro site</h3><p>Abra a página que criou e dê notas de 1 a 10, com sinceridade. Este é um diagnóstico pessoal, não uma prova.</p><div class="raio-heading"><strong>${phase==='before'?'Minha primeira avaliação':'Depois dos ajustes'}</strong><span>${mean===null?'Avalie os sete critérios':`Média: ${mean.toFixed(1).replace('.',',')} / 10`}</span></div>`;
 RAIO_CRITERIA.forEach((crit,i)=>{html+=`<div class="raio-item"><div class="raio-title"><strong>${i+1}. ${esc(crit)}</strong><span>${values[i]||'—'}/10</span></div><div class="score-grid" role="group" aria-label="Nota para ${esc(crit)}">${Array.from({length:10},(_,n)=>`<button type="button" class="score-choice ${Number(values[i])===n+1?'active':''}" aria-pressed="${Number(values[i])===n+1}" data-raio-item="${i}" data-raio-rating="${n+1}">${n+1}</button>`).join('')}</div></div>`});
 if(mean!==null){html+=`<div class="raio-result"><strong>Seu resultado: ${mean.toFixed(1).replace('.',',')} / 10</strong><p>${mean<6?'Seu primeiro site precisa de ajustes importantes.':mean<8?'Bom começo! Há pontos claros para melhorar.':'Ótimo ponto de partida. Continue testando antes de publicar.'}</p><p><small>É uma autoavaliação da versão atual, não uma medida técnica nem garantia de qualidade.</small></p></div>`}
 if(!rx.saved){html+=`<button type="button" class="btn btn-gold" data-action="save-raio" ${mean===null?'disabled':''}>Guardar minha primeira avaliação</button>`}
 else{html+=`<div class="raio-comparison"><strong>Primeira nota:</strong> ${firstMean===null?'—':firstMean.toFixed(1).replace('.',',')}/10`+(phase==='after'&&mean!==null?` · <strong>Após os ajustes:</strong> ${mean.toFixed(1).replace('.',',')}/10`:'')+`</div><button type="button" class="btn btn-ghost" data-action="start-raio-again">${phase==='before'?'Avaliar novamente após melhorar':'Refazer a avaliação depois das melhorias'}</button>`}
 if(rx.saved){html+=`<div class="improve-prompt"><h4>Peça à IA para melhorar o que recebeu a menor nota</h4><p>Copie este pedido e envie junto com seu código. Faça uma cópia do arquivo antes de substituí-lo.</p><pre>${esc(createImprovePrompt(phase==='after'&&mean!==null?values:rx.before))}</pre><button type="button" class="btn btn-gold" data-action="copy-raio-prompt">Copiar prompt de melhoria</button></div>`}
 return html+'</section>';
}

function lighthousePrompt(scores){
 const bad=LIGHT_CRITERIA.filter(([key])=>Number(scores?.[key])<80).map(([key,label])=>`${label}: ${scores[key]}/100`);
 return `Analise o meu relatório de auditoria do site, com foco nos itens abaixo:\n${bad.length?bad.map(t=>'- '+t).join('\n'):'- Revise oportunidades de melhoria sem alterar o que já funciona.'}\n\nExplique cada ponto de forma simples, priorizando problemas reais. Faça somente as mudanças que eu autorizar; preserve o HTML, o design, o conteúdo e os recursos já funcionais. Não prometa nota 100, primeiro lugar no Google nem resultados que não possa demonstrar. Depois entregue o arquivo index.html completo e indique como testar novamente.\n\nRelatório: [COLE AS RECOMENDAÇÕES DA FERRAMENTA]\nCódigo: [COLE SEU ARQUIVO HTML ATUAL]`;
}

function lightValid(scores){return LIGHT_CRITERIA.every(([k])=>Number.isInteger(Number(scores?.[k]))&&scores?.[k]!==''&&scores?.[k]!==undefined&&Number(scores[k])>=0&&Number(scores[k])<=100)}

function lighthousePanel(){
 const light=S.lighthouse||(S.lighthouse={before:{},after:{},draft:{},error:'',phase:'before',saved:false});
 const phase=light.phase==='after'?'after':'before';const scores=light[phase]||{},before=light.before||{};
 let html=`<section class="lighthouse-panel" aria-labelledby="light-title"><span class="small-label">Diagnóstico do projeto · Aula 3.4</span><h3 id="light-title">E aí, como será que seu site se saiu?</h3><p>Você criou, corrigiu e publicou. Agora chegou a hora de descobrir como ele se comporta nos bastidores.</p><ol class="didactic-list"><li>Copie a <strong>URL pública</strong> do seu site, começando com <code>https://</code>.</li><li>Abra a <a href="https://wendellsoares.jor.br/widgets/" target="_blank" rel="noopener noreferrer"><strong>Central de ferramentas do Wendell</strong></a> e escolha o diagnóstico de desempenho do site.</li><li>Cole o endereço na ferramenta e inicie a análise. Se a página apresentar recursos diferentes, procure a opção relacionada ao Lighthouse/avaliação técnica.</li><li>Registre as quatro notas abaixo. Se não conseguir executar agora, descreva o que aconteceu, sem inventar uma pontuação.</li></ol><p><a class="btn btn-gold light-external" href="https://wendellsoares.jor.br/widgets/" target="_blank" rel="noopener noreferrer">Testar meu site na central de ferramentas ↗</a></p><div class="raio-heading"><strong>${phase==='before'?'Meu primeiro diagnóstico':'Depois das melhorias'}</strong><span>Notas de 0 a 100</span></div><div class="light-inputs">`;
 LIGHT_CRITERIA.forEach(([k,label])=>{html+=`<label><strong>${esc(label)}</strong><input type="number" inputmode="numeric" min="0" max="100" step="1" data-light-score="${k}" value="${esc(scores[k]??'')}" placeholder="0 a 100" /></label>`});
 html+='</div>';
 if(!light.saved){html+=`<button class="btn btn-gold" data-action="save-light" type="button">Guardar meu primeiro diagnóstico</button>`}
 else{if(phase==='after')html+=`<button type="button" class="btn btn-gold" data-action="save-light">Guardar comparação após melhorias</button>`;html+=`<p class="light-note">Primeira medição registrada. Use os números para escolher o que revisar; nota alta não garante posição no Google.</p><div class="improve-prompt"><h4>Transforme o resultado em melhorias</h4><pre>${esc(lighthousePrompt(phase==='after'&&lightValid(scores)?scores:before))}</pre><button class="btn btn-gold" data-action="copy-light-prompt" type="button">Copiar prompt de melhorias</button></div><button class="btn btn-ghost" data-action="light-after" type="button">${phase==='before'?'Fazer um novo teste e comparar':'Atualizar minha segunda avaliação'}</button>`;
 if(phase==='after'&&lightValid(scores)){html+=`<div class="light-compare"><strong>Antes e depois:</strong><ul class="didactic-list">${LIGHT_CRITERIA.map(([k,label])=>`<li>${label}: ${Number(before[k])} → ${Number(scores[k])} (${Number(scores[k])-Number(before[k])>=0?'+':''}${Number(scores[k])-Number(before[k])})</li>`).join('')}</ul><p>As diferenças são orientativas; confira também as recomendações do relatório.</p></div>`}
 }
 html+=`<div class="input-row"><label for="light-error">Não conseguiu testar? Descreva o impedimento real (opcional se registrou as notas)</label><textarea id="light-error" data-light-error class="form-control" rows="2" placeholder="Ex.: o site ainda não tem URL pública, a análise falhou ou a ferramenta está indisponível.">${esc(light.error||'')}</textarea></div><p class="mini-info">O diagnóstico fica neste navegador. O certificado não depende de alcançar uma pontuação mínima.</p></section>`;
 return html;
}

function checkpointStep(l){
 const spec=checkpointSpecs[l.id],msg=S.answers['checkpoint-error-'+l.id]||'';
 const f=(spec.fields||[]).map(([id,t])=>inputField(id,t)).join('');
 let sels='';
 if(spec.singleBySingle&&Array.isArray(spec.select)){
  const list=spec.select;
  let activeIdx=list.findIndex(([id,_,_,correct])=>(S.checkpoints[l.id]?.[id]||'')!==correct);
  if(activeIdx<0)activeIdx=list.length-1;
  const [id,label,options]=list[activeIdx];
  const confirmed=list.slice(0,activeIdx).map(([k,lbl])=>`<span class="sequence-pill">✓ ${esc(lbl)}: ${esc(S.checkpoints[l.id]?.[k]||'')}</span>`).join('');
  sels=`<p class="mini-info">Item obrigatório ${activeIdx+1} de ${list.length} — confirme um por vez para seguir.</p>${confirmed?`<div class="sequence-result">${confirmed}</div>`:''}${selectField(id,label,options)}<div class="prompt-controls"><button class="btn btn-ghost" type="button" data-action="confirm-single-item">Confirmar item ${activeIdx+1} de ${list.length}</button></div>`;
 }else{
  sels=(spec.select||[]).map(([id,label,options])=>selectField(id,label,options)).join('');
 }
 const cks=(spec.checks||[]).map(([id,label])=>checkItem(id,label)).join('');
 const fallback=spec.allowFallback?`<div class="input-row"><label for="cp-unavailable">Se a plataforma estiver indisponível, registre o erro real (sem conquistar “Meu site no ar” ainda)</label><textarea id="cp-unavailable" data-cp="unavailable" class="form-control" rows="2" placeholder="Descreva a mensagem de erro e o que tentou.">${esc(S.checkpoints[l.id]?.unavailable||'')}</textarea></div>`:'';
 return `<div class="chapter-head"><span class="small-label">5 · Confira</span><strong>Conclua a ação (+100 XP)</strong></div><div class="chapter-body"><h2>Seu checkpoint</h2>${l.id==='1.4'?raioXPanel():l.id==='3.4'?lighthousePanel():''}<div class="white-card"><h3>${esc(l.checkpoint_title)}</h3>${l.checkpoint_html}</div><section class="checkpoint"><h3>Registre a evidência</h3>${f}${sels}${cks?`<div class="check-list">${cks}</div>`:''}${fallback}${msg?`<div role="alert" class="feedback warning">${esc(msg)}</div>`:''}${S.completed[l.id]?'<div class="feedback success">✓ Checkpoint concluído (+100 XP).</div>':''}</section><div class="action-bar"><button class="btn btn-ghost" data-action="previous">← Voltar</button><button class="btn btn-gold" data-action="complete-checkpoint">${S.completed[l.id]?'Continuar para a próxima aula':'Concluir aula e desbloquear'} →</button></div></div>`;
}

function renderLesson(){const l=currentLesson();S.step=Math.min(S.step,maxStep(l));const builders=[openingStep,discoveryStep,practiceStep,promptStep,checkpointStep];main.innerHTML=lessonHeader(l)+`<article class="chapter-card">${builders[S.step](l)}</article>`;showMajorFor(l);save()}
function render(){header();if(route==='home'){main.innerHTML=intro();showMajorFor(null)}else if(route==='lesson')renderLesson();else if(route==='library')renderLibrary();else if(route==='final')renderFinal();else{main.innerHTML=intro();showMajorFor(null)}}
function openLesson(i){if(!Number.isInteger(i)||i<0||i>=TOTAL||!allowed(i)){notify('Conclua a aula anterior para desbloquear.');return}S.current=i;S.step=Math.min(S.step,maxStep(LESSONS[i]));S.step=S.completed[LESSONS[i].id]?0:S.step;save();navigate('lesson')}
function nextStep(){const l=currentLesson();if(S.step>=4)return;const ready=[true,!!S.discovery[l.id],String(S.practical[l.id]||'').trim().length>=12,!!S.promptDone[l.id]][S.step];if(!ready){notify('Conclua a atividade desta página antes de avançar.');return}retireMajor(false);S.maxStep[l.id]=Math.max(maxStep(l),S.step+1);S.step++;save();render();scrollToTop()}
function previousStep(){if(S.step===0){navigate('home');return}retireMajor(false);S.step=Math.max(0,S.step-1);save();render();scrollToTop()}

function retireMajor(markViewed=false){
 const panel=$('#wma-panel'),launch=$('#major-launch');
 if(markViewed&&majorActiveKey){S.majorViewed[majorActiveKey]=true;save()}
 majorOpen=false;majorActiveKey=null;majorSelectedKey=null;majorHistoryOpen=false;
 if(panel)panel.hidden=true;
 if(launch)launch.setAttribute('aria-expanded','false');
 const aside=$('#ws-major-aluno');if(aside)aside.hidden=true;
}

function ensureDraftBox(){
 const content=$('#ws-major-aluno .wma-content');
 if(!content||content.querySelector('.major-draft-box'))return;
 const box=document.createElement('section');
 box.className='major-draft-box';
 box.setAttribute('aria-label','Bloco contínuo de rascunho');
 box.innerHTML=`<div class="major-draft-head"><label for="major-draft-area">Rascunho contínuo (salvo automaticamente)</label><button type="button" data-draft-append>+ Etapa</button></div><textarea id="major-draft-area" class="major-draft-area" rows="5" placeholder="Escreva ou cole aqui suas respostas, prompts e etapas para enviar depois para análise..."></textarea><div class="major-draft-foot"><button type="button" data-draft-copy>Copiar rascunho</button><button type="button" data-draft-clear>Limpar</button></div>`;
 content.appendChild(box);
 const ta=box.querySelector('#major-draft-area');
 if(ta)ta.value=String(S.draftText||'');
}

function majorContent(key,mode){
 if(key==='__modes')return {label:'Antes de começar',title:'Modo gratuito e modo Turbo',text:MODES_TIP};
 const l=LESSONS.find(x=>x.id===key);if(!l)return {label:'Dica desta etapa',title:'Sua formação',text:''};
 if(mode==='desafio'){
  const spec=discoverySpec[l.id];
  return {label:'Experimente',title:l.full_title,text:(spec?.question||'Resolva a atividade desta aula.')+'\n\nExperimente responder na própria atividade. Você pode tentar novamente sem penalidade.'};
 }
 if(mode==='conclusao'){
  const spec=checkpointSpecs[l.id];
  const tasks=(spec?.checks||[]).slice(0,3).map(x=>'• '+x[1]);
  const text=tasks.length?tasks.join('\n'):'Confira sua prática e registre uma evidência específica do que fez.';
  return {label:'Antes de avançar',title:spec?.title||l.full_title,text:text+'\n\nDepois, preencha o checkpoint na tela da aula.'};
 }
 return {label:'Dica desta aula',title:l.full_title,text:l.major||'Confira as informações e registre sua decisão antes de avançar.'};
}

function updateMajorContent(){
 if(!majorActiveKey)return;
 ensureDraftBox();
 const content=majorContent(majorSelectedKey||majorActiveKey,majorMode);
 $('#major-label').textContent=content.label;
 $('#major-title').textContent=content.title;
 $('#major-message').textContent=content.text;
 const ta=$('#major-draft-area');
 if(ta&&document.activeElement!==ta)ta.value=String(S.draftText||'');
 $$('#ws-major-aluno [data-major-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.majorMode===majorMode)));
 $('#major-mode-actions').hidden=majorActiveKey==='__modes';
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

function startMajor(){
 if(!majorActiveKey)return;
 majorOpen=true;majorMode='dica';majorSelectedKey=majorActiveKey;majorHistoryOpen=false;updateMajorContent();
 $('#wma-panel').hidden=false;
 $('#major-launch').setAttribute('aria-expanded','true');
 $('.wma-close').focus();
}

function closeMajor(markViewed=true){
 if(!majorOpen)return;
 if(markViewed&&majorActiveKey){S.majorViewed[majorActiveKey]=true;save()}
 majorOpen=false;
 $('#wma-panel').hidden=true;
 $('#major-launch').setAttribute('aria-expanded','false');
 if(majorActiveKey==='__modes'){retireMajor(false)}
 else $('#major-launch').focus({preventScroll:true});
}

function showMajorFor(l){
 const key=route==='home'?'__modes':route==='lesson'&&l?l.id:null;
 const aside=$('#ws-major-aluno');
 if(!key){retireMajor(false);return}
 if(key==='__modes'&&S.majorPresented[key]&&majorActiveKey!==key){retireMajor(false);return}
 if(majorActiveKey!==key){
  retireMajor(false);
  majorActiveKey=key;majorSelectedKey=key;majorMode='dica';majorHistoryOpen=false;
 }
 if(!S.majorPresented[key]){S.majorPresented[key]=true;save()}
 majorContext=key==='__modes'?'modes':'lesson';
 aside.hidden=false;
 $('#wma-panel').hidden=!majorOpen;
 updateMajorContent();
}

function gradeDiscovery(l){
 const spec=discoverySpec[l.id];
 if(spec.type==='classify'){
  const vals=S.answers['class-'+l.id]||{};
  let ok=spec.items.every(([_,correct],i)=>vals[i]===correct);
  S.discovery[l.id]=ok;S.answers['class-attempted-'+l.id]=true;
  const missing=spec.items.filter((_,i)=>!vals[i]).length;
  S.answers['class-feedback-'+l.id]=ok?'Classificações corretas (+25 XP). Você reconheceu o que pode ser usado.':missing?'Escolha uma categoria para cada cartão. Depois, confira novamente. Você pode mudar suas respostas livremente.':'Confira as orientações abaixo dos cartões destacados e tente de novo. Você pode corrigir sem perder sua aula.';
  save();renderLesson();
 }
}

function confirmSingleCheckpointItem(l){
 const spec=checkpointSpecs[l.id];
 if(!spec?.singleBySingle||!Array.isArray(spec.select))return;
 const cp=S.checkpoints[l.id]||(S.checkpoints[l.id]={});
 const idx=spec.select.findIndex(([id,_,_,correct])=>cp[id]!==correct);
 if(idx<0){notify('Todos os itens obrigatórios já foram confirmados.');return}
 const [id,,_,correct]=spec.select[idx];
 if(cp[id]!==correct){
  S.answers['checkpoint-error-'+l.id]='Escolha a opção correta para este item antes de confirmar.';
  save();renderLesson();return;
 }
 delete S.answers['checkpoint-error-'+l.id];
 save();renderLesson();
 notify(`Item ${idx+1} de ${spec.select.length} confirmado.`);
}

function validateCheckpoint(l){
 const spec=checkpointSpecs[l.id],cp=S.checkpoints[l.id]||{};
 const lightFallback=l.id==='3.4'&&String(S.lighthouse?.error||'').trim().length>=15;
 const missing=(spec.fields||[]).filter(([id])=>!((l.id==='2.4'&&id==='url'&&String(cp.unavailable||'').trim().length>=15)||(l.id==='3.4'&&id==='updated'&&lightFallback))&&String(cp[id]||'').trim().length<3);
 if(missing.length){S.answers['checkpoint-error-'+l.id]='Preencha os campos com informações específicas antes de avançar.';return false}
 if(!lightFallback&&(spec.checks||[]).some(([id])=>!cp[id])){S.answers['checkpoint-error-'+l.id]='Confira as atividades e assinale todos os itens realizados.';return false}
 for(const [id,_,__,correct] of spec.select||[]){if(cp[id]!==correct){S.answers['checkpoint-error-'+l.id]='Uma das respostas ainda não está correta. Revise a explicação e tente novamente.';return false}}
 if(l.id==='2.4'){const valid=/^https:\/\/\S+\.[^\s]+/i.test(cp.url||'');const err=String(cp.unavailable||'').trim().length>=15;if(!valid&&!err){S.answers['checkpoint-error-'+l.id]='Informe uma URL pública válida ou descreva o erro real para retomar depois.';return false}S.published=valid;}
 if(l.id==='3.4'&&!lightFallback&&!/^https:\/\/\S+\.[^\s]+/i.test(cp.updated||'')){S.answers['checkpoint-error-'+l.id]='Registre o endereço público atualizado começando com https://.';return false}
 if(l.id==='1.4'&&!S.raioX?.saved){S.answers['checkpoint-error-'+l.id]='Preencha os sete critérios do Raio-X e guarde sua primeira avaliação antes de concluir esta aula.';return false}
 if(l.id==='3.4'&&!S.lighthouse?.saved&&!lightFallback){S.answers['checkpoint-error-'+l.id]='Guarde as quatro notas do diagnóstico ou explique por que não conseguiu fazer o teste.';return false}
 if(l.id==='3.2'){const original=Number(String(cp.before||'').replace(',','.'));const final=Number(String(cp.after||'').replace(',','.'));if(!original||!final||original<=final){S.answers['checkpoint-error-'+l.id]='Informe pesos positivos em KB e uma versão final mais leve.';return false}}
 delete S.answers['checkpoint-error-'+l.id];return true;
}

let checkpointBusy=false;
async function completeCheckpoint(){
 const l=currentLesson();if(checkpointBusy)return;
 if(!S.completed[l.id]){
  if(!validateCheckpoint(l)){save();renderLesson();return}
  checkpointBusy=true;
  const button=$('[data-action="complete-checkpoint"]');if(button){button.disabled=true;button.textContent='Registrando conclusão…'}
  try{
   const idx=LESSONS.findIndex(x=>x.id===l.id);
   await window.WSDP.saveModule(idx);
   S.completed[l.id]=true;save();notify('Aula concluída (+100 XP) e registrada no WS Hub.');
  }catch(err){S.answers['checkpoint-error-'+l.id]=err.message||'Não foi possível registrar a conclusão.';save();renderLesson();return}
  finally{checkpointBusy=false}
 }
 const next=S.current+1;if(next<TOTAL)openLesson(next);else navigate('final');
}

function downloadText(filename,text){const blob=new Blob([text],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
async function copyText(s){try{await navigator.clipboard.writeText(s);return true}catch(_){const t=document.createElement('textarea');t.value=s;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();let ok=document.execCommand('copy');t.remove();return ok}}

const EXTRA_PROMPTS=[
{title:'Identifique as lacunas do meu briefing',text:'Examine este briefing: [COLE O BRIEFING]. Liste informações importantes ainda não confirmadas para uma landing page real. Separe o que preciso perguntar ao responsável, o que posso verificar gratuitamente e o que devo retirar até ter prova. Não invente respostas. Entregue uma lista curta e priorizada.'},
{title:'Verifique as afirmações da minha página',text:'Compare este texto de landing page: [TEXTO] com as fontes e informações confirmadas: [DADOS E FONTES]. Classifique cada promessa como confirmada, imprecisa, não comprovada ou inadequada. Indique trechos a corrigir e perguntas para o responsável. Não crie depoimentos nem dados ausentes.'},
{title:'Compare referências sem copiar',text:'Analise as três referências que vou descrever ou enviar: [REFERÊNCIAS]. Identifique padrões úteis de navegação, contraste, conteúdo e CTA. Explique o que não devo copiar. Sugira uma direção original baseada no meu briefing: [BRIEFING], sem reproduzir textos, marcas, imagens ou a composição exata de terceiros.'},
{title:'Crie um FAQ em acordeão com perguntas reais',text:'Usando as dúvidas reais listadas pelo responsável: [PERGUNTAS E RESPOSTAS CONFIRMADAS], crie um FAQ em acordeão acessível, responsivo e leve, que funcione em HTML, CSS e JavaScript simples. Não invente respostas. Preserve as demais seções e entregue o arquivo completo alterado, explicando como testar com teclado e no celular.'},
{title:'Corrija meu botão sem alterar o site',text:'O botão [DESCREVA] não funciona como esperado. Vou fornecer o HTML e o destino correto: [URL OU CONTATO]. Identifique a causa, explique de forma simples, faça somente a correção necessária e preserve estilos, textos, FAQ e demais botões. Entregue o arquivo completo e diga como testar no computador e no celular.'},
{title:'Melhore a leitura no celular',text:'Revise a adaptação mobile desta landing page: [CÓDIGO]. Procure textos cortados, larguras fixas, botões pequenos, imagens pesadas, quebras ruins e conteúdo fora da tela. Primeiro liste os problemas e as correções propostas. Depois da minha aprovação, entregue o arquivo completo sem mudar os textos, o estilo ou a identidade do negócio.'},
{title:'Faça uma revisão básica de acessibilidade',text:'Analise o HTML/CSS/JavaScript da minha landing page para conferir títulos, contraste, rótulos, textos alternativos, foco visível, uso do teclado, links compreensíveis e preferência por movimento reduzido. Separe problemas graves de melhorias opcionais. Não altere a identidade nem a estrutura sem minha aprovação. Entregue os arquivos completos corrigidos e testes manuais.'},
{title:'Investigue um erro de publicação',text:'Publiquei uma landing page estática e ocorreu este erro: [MENSAGEM EXATA]. Os arquivos são: [LISTA E ESTRUTURA]. Oriente uma verificação de cada vez: index.html na raiz, pastas, nomes, maiúsculas/minúsculas, caminhos relativos e links. Não invente a causa nem mande reconstruir tudo. Informe o que testar e como guardar a versão anterior.'}
];

function renderLibrary(){
 const tabs=['Biblioteca de prompts','Como tirar a cara de IA','Glossário','Grátis ou pago?','Primeiros socorros','Acervo visual das etapas','Infográficos'];
 const a=Math.min(6,Math.max(0,S.activeLibrary));
 const lib=D.library[a];
 let content=a<5?`<section class="library-entry"><h2>${esc(lib.title)}</h2>${lib.html}</section>`:`<section class="library-entry"><h2>Acervo visual das etapas</h2><p>As orientações são liberadas conforme você avança. Você pode rever as anteriores quando quiser.</p><div class="major-library-list">${LESSONS.filter((l,i)=>i<=Math.max(S.current,...LESSONS.map((x,j)=>S.completed[x.id]?j:-1))).map(l=>`<article class="major-library-item"><img src="${AVATAR_CIRCLE_SRC}" alt="" onerror="this.style.display='none'"><strong>${esc(l.full_title)}</strong><small> · ${S.majorViewed[l.id]?'Consultada':S.majorPresented[l.id]?'Apresentada na aula':'Disponível para consulta'}</small><p>${esc(l.major||'')}</p></article>`).join('')}</div></section>`;
 if(a===6){
  const lastReached=Math.max(Number(S.current||0),...LESSONS.map((x,i)=>S.completed[x.id]?i:-1));
  const available=INFOGRAFICOS.filter(g=>LESSONS.findIndex(l=>l.id===g.lesson)<=lastReached);
  const ordered=available.slice().sort((x,y)=>(x.lesson===S.focusGraphic?-1:y.lesson===S.focusGraphic?1:LESSONS.findIndex(l=>l.id===x.lesson)-LESSONS.findIndex(l=>l.id===y.lesson)));
  content=`<section class="library-entry"><h2>Biblioteca de infográficos</h2><p>Os mapas visuais são adicionados automaticamente à medida que você avança. Abra cada imagem para examiná-la em tamanho maior; as anteriores continuam disponíveis para revisão.</p></section><div class="infographic-grid">${ordered.map(g=>`<article class="infographic-card"><a href="assets/${esc(g.file)}" target="_blank" rel="noopener noreferrer" aria-label="Ampliar ${esc(g.title)}"><img src="assets/${esc(g.file)}" loading="lazy" decoding="async" width="1280" height="720" alt="Infográfico ${esc(g.title)}"></a><div class="infographic-info"><span>Aula ${esc(g.lesson)}</span><h3>${esc(g.title)}</h3><a href="assets/${esc(g.file)}" target="_blank" rel="noopener noreferrer">Ampliar infográfico</a></div></article>`).join('')}</div>`;
 }
 if(a===0){
  content+=`<div class="download-panel"><div><strong>14 prompts completos do roteiro</strong><p>Os prompts principais ficam nas aulas, com botões de copiar. Também podem ser levados num arquivo de texto.</p></div><button class="btn btn-gold" data-action="download-prompts">Baixar 22 prompts</button></div><section class="finish-card" style="margin-top:16px"><h2>Prompts das aulas</h2>${LESSONS.map(l=>`<details class="prompt-details" style="margin:8px 0"><summary>${esc(l.prompt_title)} · ${esc(l.title)}</summary><pre>${esc(l.prompt)}</pre><div style="padding:12px"><button class="btn btn-ghost" data-copy-library="${esc(l.id)}">Copiar este prompt</button></div></details>`).join('')}</section><section class="finish-card" style="margin-top:16px"><h2>Oito prompts complementares</h2><p>Fichas extras para problemas que aparecem durante a prática, sem substituir as decisões do aluno.</p>${EXTRA_PROMPTS.map((p,i)=>`<details class="prompt-details" style="margin:8px 0"><summary>Extra ${i+1} · ${esc(p.title)}</summary><pre>${esc(p.text)}</pre><div style="padding:12px"><button class="btn btn-ghost" data-copy-extra="${i}">Copiar este prompt</button></div></details>`).join('')}</section>`;
 }
 if(a===3){content=`<div class="library-mode-guide"><strong>Como usar os dois modos</strong><p>O modo gratuito é o padrão e permite concluir toda a formação. O modo Turbo reúne alternativas opcionais para quem já paga alguma ferramenta e pode aproveitar recursos adicionais. Não são turmas diferentes, não é obrigatório escolher um e pagar não garante resultado melhor.</p><p>${esc(MODES_TIP)}</p></div>`+content;}
 if(a===2){content+=`<div class="notice"><strong>Aprenda os nomes no momento em que precisar.</strong><p>O glossário não é uma prova de memorização. Use-o para compreender o que aparece na prática.</p></div>`}
 if(a===4){content+=`<div class="notice"><strong>Vai testar uma correção?</strong><p>Faça antes uma cópia de segurança dos arquivos que funcionam. Não envie senhas nem tokens para a IA.</p></div>`}
 main.innerHTML=`<header class="resource-head"><span class="kicker">ACERVO PERMANENTE · WS HUB</span><h1>Biblioteca do aluno</h1><p>Prompts, infográficos, glossário, guias de apoio e dicas visuais liberadas ao longo das aulas.</p></header><div class="library-layout"><nav class="library-tabs" aria-label="Seções da biblioteca">${tabs.map((t,i)=>`<button class="library-tab ${i===a?'active':''}" data-library="${i}" ${i===a?'aria-current="page"':''}>${i+1}. ${esc(t)}</button>`).join('')}</nav><div>${content}</div></div>`;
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
 if(completed()!==TOTAL){main.innerHTML=`<header class="resource-head"><h1>Seu último ato ainda não começou</h1><p>Conclua as 14 aulas para liberar a avaliação de satisfação.</p></header><button class="btn btn-gold" data-open-lesson="${LESSONS.findIndex(l=>!S.completed[l.id])}">Continuar minha jornada</button>`;return}
 const st=window.WSDP.status,student=st.student||{};
 let content=`<header class="resource-head"><span class="kicker">CONCLUSÃO · WS HUB · ${xpPoints()} XP</span><h1>Você chegou até aqui!</h1><p>Antes do certificado, quero conhecer sua experiência com esta formação. Não é prova: sua opinião ajuda a melhorar os próximos cursos.</p></header><div class="completion-bars">${GROUPS.map(g=>`<article><strong>${countGroup(g.id)}/${LESSONS.filter(l=>l.group===g.id).length}</strong><span>${g.name}</span></article>`).join('')}</div>`;
 content+=`<div class="final-flag"><span class="star">★</span><div><strong>As três conquistas fazem parte do percurso.</strong><br>${S.published?'Meu primeiro site · Meu site no ar · Meu site evoluiu':'Meu primeiro site · publicação a retomar · Meu site evoluiu'}</div></div>`;
 if(!st.feedbackConcluido){
  content+=`<section class="finish-card"><span class="small-label">Antes de emitir seu certificado</span><h2>Como foi sua experiência?</h2><p>São cinco respostas rápidas (quatro escolhas e uma nota de 1 a 10). Sua resposta é enviada ao WS Hub.</p><form id="dp-feedback-form" class="dp-feedback-form">${COURSE_FEEDBACK.map(([q,options],i)=>`<fieldset><legend>${i+1}. ${esc(q)}</legend>${options.map(opt=>`<label><input type="radio" name="f${i}" value="${esc(opt)}" required> ${esc(opt)}</label>`).join('')}</fieldset>`).join('')}<fieldset><legend>5. De 1 a 10, que nota você dá a esta formação?</legend><div class="dp-scores">${Array.from({length:10},(_,i)=>`<label><input type="radio" name="nota" value="${i+1}" required> ${i+1}</label>`).join('')}</div></fieldset><button class="btn btn-gold" type="submit">Enviar avaliação ao WS Hub</button></form><p role="alert" id="dp-feedback-error" class="feedback warning" hidden></p></section>`;
 }else{
  content+=`<section class="google-review-card"><span class="small-label">Um pedido pessoal do instrutor</span><h2>Antes de terminar, um pedido meu</h2><p>Este curso foi criado para compartilhar conhecimento de forma gratuita e acessível. E quero continuar desenvolvendo outras formações como esta.</p><p>Se você puder dedicar mais um minutinho para contar como foi sua experiência no <strong>Perfil da Empresa no Google</strong>, isso terá um significado especial para mim. Uma avaliação sincera, acompanhada de um comentário, ajuda outras pessoas a conhecerem meu trabalho e me incentiva a continuar criando.</p><p><strong>Obrigado por fazer parte dessa jornada!</strong></p>${reviewLink?`<a class="btn btn-gold" href="${esc(reviewLink)}" target="_blank" rel="noopener noreferrer">Deixar minha avaliação no Google ↗</a>`:''}<div class="review-actions"><button type="button" class="btn btn-ghost" data-action="skip-review">Continuar para meu certificado →</button></div><p class="mini-info">Este convite é opcional. Sua avaliação no Google não interfere no certificado e não precisa ser positiva.</p></section>`;
  content+=`<section class="finish-card" id="certificado-oficial"><h2>Seu certificado oficial</h2><p>O feedback foi recebido no painel. Agora você pode emitir o certificado de <strong>${esc(student.nome||'participante')}</strong>, validado pelo WS Hub.</p><button class="btn btn-gold" data-action="print-cert">${st.certificadoEmitido?'Reimprimir certificado oficial (PDF)':'Gerar certificado oficial (PDF)'}</button><p role="alert" id="dp-cert-error" class="feedback warning" hidden></p></section>`;
 }
 main.innerHTML=content;showMajorFor(null);
}

async function sendFeedback(e){
 e.preventDefault();if(feedbackBusy)return;
 const form=e.target,answers=COURSE_FEEDBACK.map((_,i)=>form.querySelector('input[name="f'+i+'"]:checked')?.value),score=Number(form.querySelector('input[name="nota"]:checked')?.value||0);
 if(answers.some(x=>!x)||!Number.isInteger(score)||score<1||score>10){notify('Responda às quatro perguntas e escolha uma nota de 1 a 10.');return}
 feedbackBusy=true;const button=form.querySelector('[type="submit"]');button.disabled=true;button.textContent='Enviando avaliação…';
 try{await window.WSDP.feedback(answers,score);notify('Feedback recebido no painel WS Hub.');renderFinal()}
 catch(err){const out=$('#dp-feedback-error');if(out){out.hidden=false;out.textContent=err.message||'Não foi possível enviar sua avaliação.'};button.disabled=false;button.textContent='Tentar enviar novamente'}
 finally{feedbackBusy=false}
}

async function printCert(){
 if(certificateBusy)return;certificateBusy=true;
 const b=$('[data-action="print-cert"]');if(b){b.disabled=true;b.textContent='Preparando certificado…'}
 try{await window.WSDP.emitirCertificado();notify('Certificado emitido pelo WS Hub.');renderFinal()}
 catch(err){const out=$('#dp-cert-error');if(out){out.hidden=false;out.textContent=err.message||'Falha ao emitir certificado.'};if(b){b.disabled=false;b.textContent='Tentar novamente'}}
 finally{certificateBusy=false}
}

function checkHash(){const hash=location.hash.slice(1);if(/^aula-[1-3]-[1-5]$/.test(hash)){const index=LESSONS.findIndex(l=>'aula-'+l.id.replace('.','-')===hash);if(index>=0&&allowed(index)){S.current=index;route='lesson';return}}route=['home','library','final'].includes(hash)?hash:'home'}
function welcome(){const modal=$('#ws-ia-boas-vindas');if(S.welcomeSeen||!modal)return;try{modal.showModal()}catch(_){modal.setAttribute('open','')}modal.addEventListener('cancel',e=>e.preventDefault())}

function onClick(ev){
 const el=ev.target.closest('button');if(!el)return;
 if(el.hasAttribute('data-draft-append')){
  const l=route==='lesson'?currentLesson():null;
  const snippet=l?`\n[${l.full_title} · ${String(S.practical[l.id]||'').trim()||String(S.draftText||'').trim()}]`:'\n[Anotação da jornada]';
  S.draftText=String(S.draftText||'').trim()?String(S.draftText||'')+snippet:snippet.trim();
  const ta=$('#major-draft-area');if(ta)ta.value=S.draftText;
  save();notify('Registro adicionado ao rascunho.');return;
 }
 if(el.hasAttribute('data-draft-copy')){
  copyText(String(S.draftText||'')).then(ok=>notify(ok?'Rascunho copiado.':'Não foi possível copiar o rascunho.'));return;
 }
 if(el.hasAttribute('data-draft-clear')){
  S.draftText='';const ta=$('#major-draft-area');if(ta)ta.value='';
  save();notify('Rascunho limpo.');return;
 }
 if(el.id==='welcome-start'){S.welcomeSeen=true;save();$('#ws-ia-boas-vindas').close();return}
 if(el.id==='menu-button'){const open=$('#rail').classList.toggle('open');$('#mobile-shade').hidden=!open;el.setAttribute('aria-expanded',String(open));return}
 if(el.id==='library-top'){save();navigate('library');return}
 if(el.id==='major-launch'){startMajor();return}
 if(el.classList.contains('wma-close')){closeMajor(true);return}
 if(el.dataset.majorMode){majorMode=el.dataset.majorMode;updateMajorContent();return}
 if(el.dataset.majorHistory!==undefined){majorHistoryOpen=!majorHistoryOpen;updateMajorContent();return}
 if(el.dataset.majorCurrent!==undefined){majorSelectedKey=majorActiveKey;majorHistoryOpen=false;majorMode='dica';updateMajorContent();return}
 if(el.dataset.majorLesson!==undefined){
  const currentIdx=LESSONS.findIndex(x=>x.id===majorActiveKey);
  const idx=LESSONS.findIndex(x=>x.id===el.dataset.majorLesson);
  if(currentIdx>0&&idx>=0&&idx<currentIdx){majorSelectedKey=LESSONS[idx].id;majorMode='dica';majorHistoryOpen=false;updateMajorContent()}
  return;
 }
 if(el.dataset.action==='open-modes-library'){S.activeLibrary=3;save();navigate('library');return}
 if(el.dataset.route){navigate(el.dataset.route);return}
 if(el.dataset.raioItem!==undefined){
  if(route!=='lesson'||currentLesson().id!=='1.4'||S.step!==4)return;
  S.raioX??={before:{},after:{},saved:false,phase:'before'};
  const phase=S.raioX.phase==='after'?'after':'before';const i=Number(el.dataset.raioItem),rating=Number(el.dataset.raioRating);
  if(i>=0&&i<RAIO_CRITERIA.length&&rating>=1&&rating<=10){S.raioX[phase]??={};S.raioX[phase][i]=rating;save();renderLesson()}
  return;
 }
 if(el.dataset.openLesson!==undefined){openLesson(Number(el.dataset.openLesson));return}
 if(el.dataset.infografico!==undefined){S.focusGraphic=el.dataset.infografico;S.activeLibrary=6;save();navigate('library');scrollToTop();return}
 if(el.dataset.library!==undefined){S.activeLibrary=Number(el.dataset.library);save();renderLibrary();scrollToTop();return}
 if(el.dataset.copyLibrary){const l=LESSONS.find(x=>x.id===el.dataset.copyLibrary);if(l)copyText(l.prompt).then(ok=>notify(ok?'Prompt copiado.':'Selecione o texto para copiar.'));return}
 if(el.dataset.copyExtra!==undefined){const x=EXTRA_PROMPTS[Number(el.dataset.copyExtra)];if(x)copyText(x.text).then(ok=>notify(ok?'Prompt complementar copiado.':'Selecione o texto para copiar.'));return}
 if(el.dataset.choice!==undefined){const l=currentLesson(),spec=discoverySpec[l.id],a=Number(el.dataset.choice);S.answers['d-'+l.id]=a;S.discovery[l.id]=a===spec.correct;save();renderLesson();return}
 if(el.dataset.hotspot!==undefined){const l=currentLesson(),spec=discoverySpec[l.id],a=Number(el.dataset.hotspot),key='vis-'+l.id;const visited=S.answers[key]||[];if(!visited.includes(a))visited.push(a);if(visited.length===spec.items.length)S.discovery[l.id]=true;save();renderLesson();return}
 if(el.dataset.seq!==undefined){const l=currentLesson(),spec=discoverySpec[l.id],a=Number(el.dataset.seq),key='seq-'+l.id;const seq=S.answers[key]||[];if(a===seq.length){seq.push(a);S.answers[key]=seq;if(seq.length===spec.items.length){S.discovery[l.id]=true;S.answers['seq-feedback-'+l.id]='Sequência correta (+25 XP). Você passou pelas etapas de publicação.'}}else S.answers['seq-feedback-'+l.id]='Essa ação está fora da ordem. Confira o passo anterior.';save();renderLesson();return}
 const act=el.dataset.action;if(!act)return;
 if(act==='open-infographics'){S.activeLibrary=6;save();navigate('library');return}
 const l=currentLesson();
 switch(act){
  case 'confirm-single-item':confirmSingleCheckpointItem(l);break;
  case 'previous':previousStep();break;
  case 'skip-review':document.getElementById('certificado-oficial')?.scrollIntoView({behavior:'smooth',block:'start'});break;
  case 'save-raio':if(avgRating(S.raioX.before,7)!==null){S.raioX.saved=true;save();renderLesson();notify('Sua primeira avaliação foi registrada.')}else notify('Avalie todos os critérios primeiro.');break;
  case 'start-raio-again':S.raioX.phase='after';save();renderLesson();break;
  case 'copy-raio-prompt':copyText(createImprovePrompt(S.raioX?.phase==='after'&&avgRating(S.raioX.after,7)!==null?S.raioX.after:S.raioX.before)).then(ok=>notify(ok?'Prompt copiado.':'Não foi possível copiar automaticamente.'));break;
  case 'save-light':{const scores=S.lighthouse?.[S.lighthouse.phase==='after'?'after':'before'];if(!lightValid(scores)){notify('Registre as quatro notas entre 0 e 100.');break}S.lighthouse.saved=true;save();renderLesson();notify('Seu diagnóstico foi registrado.');break}
  case 'light-after':S.lighthouse.phase='after';save();renderLesson();break;
  case 'copy-light-prompt':copyText(lighthousePrompt(S.lighthouse?.phase==='after'&&lightValid(S.lighthouse.after)?S.lighthouse.after:S.lighthouse.before)).then(ok=>notify(ok?'Prompt copiado.':'Não foi possível copiar.'));break;
  case 'next-step':nextStep();break;
  case 'grade-class':gradeDiscovery(l);break;
  case 'reset-seq':delete S.answers['seq-'+l.id];delete S.answers['seq-feedback-'+l.id];S.discovery[l.id]=false;save();renderLesson();break;
  case 'copy-prompt':copyText(l.prompt).then(ok=>{if(ok){S.promptDone[l.id]=true;save();renderLesson();notify('Prompt copiado (+25 XP).')}else notify('Não foi possível copiar automaticamente. Use a seleção do texto.')});break;
  case 'mark-prompt':S.promptDone[l.id]=true;save();renderLesson();break;
  case 'complete-checkpoint':completeCheckpoint();break;
  case 'download-prompts':downloadText('Do_prompt_ao_site_22_prompts.txt',LESSONS.map(l=>`${l.prompt_title}\n${l.prompt}\n`).concat(EXTRA_PROMPTS.map((x,i)=>`Extra ${i+1} · ${x.title}\n${x.text}\n`)).join('\n---\n\n'));break;
  case 'print-cert':printCert();break;
 }
}

function onInput(ev){
 if(ev.target.id==='major-draft-area'){S.draftText=ev.target.value;save();return}
 const l=currentLesson();if(!l)return;
 if(ev.target.dataset.lightScore!==undefined&&l.id==='3.4'){S.lighthouse??={before:{},after:{},error:'',phase:'before',saved:false};const phase=S.lighthouse.phase==='after'?'after':'before';S.lighthouse[phase]??={};S.lighthouse[phase][ev.target.dataset.lightScore]=ev.target.value;save();return}
 if(ev.target.dataset.lightError!==undefined&&l.id==='3.4'){S.lighthouse.error=ev.target.value;save();return}
 if(ev.target.id==='practical-note'){
  const val=ev.target.value;
  S.practical[l.id]=val;
  if(!String(S.draftText||'').trim()||String(S.draftText||'').includes(`[${l.full_title}`)){
   S.draftText=val;
  }
  save();
  const chars=val.trim().length;
  const ok=chars>=12;
  const b=$('[data-action="next-step"]');if(b)b.disabled=!ok;
  const counter=$('#practical-counter');if(counter)counter.textContent=`${chars}/12 caracteres mínimos · Salvo automaticamente neste navegador.`;
  const hint=$('[data-action-hint]');if(hint)hint.textContent=ok?'Pronto para avançar ao prompt.':`Digite ao menos 12 caracteres (${chars}/12) para liberar o botão.`;
  return;
 }
 if(ev.target.dataset.cp){S.checkpoints[l.id]??={};S.checkpoints[l.id][ev.target.dataset.cp]=ev.target.type==='checkbox'?ev.target.checked:ev.target.value;save()}
}

function onChange(ev){
 const l=currentLesson();if(!l)return;
 if(ev.target.dataset.classify!==undefined){
  const key='class-'+l.id;S.answers[key]??={};S.answers[key][ev.target.dataset.classify]=ev.target.value;
  S.answers['class-attempted-'+l.id]=false;delete S.answers['class-feedback-'+l.id];S.discovery[l.id]=false;save();
  const alert=$('.classify-list')?.parentElement?.querySelector('.feedback');if(alert)alert.remove();
  $$('.classify-row').forEach(row=>{row.classList.remove('needs-review','is-correct');const hint=row.querySelector('.classify-hint,.classify-ok');if(hint)hint.remove()});
  const next=$('[data-action="next-step"]');if(next)next.disabled=true;
 }
 if(ev.target.dataset.cp)onInput(ev);
}

document.addEventListener('error',e=>{
 const img=e.target;if(!(img instanceof HTMLImageElement))return;
 const src=img.getAttribute('src')||'';
 if(!/assets\/(wendell-analogia-|infografico-)/.test(src))return;
 if(img.parentElement?.querySelector('.asset-alert'))return;
 const note=document.createElement('small');note.className='asset-alert';note.textContent='Esta ilustração não carregou. Confirme se a pasta assets foi publicada junto com o curso.';
 img.insertAdjacentElement('afterend',note);
},true);

document.addEventListener('submit',e=>{if(e.target.id==='dp-feedback-form')sendFeedback(e)});
document.addEventListener('click',onClick);
document.addEventListener('input',onInput);
document.addEventListener('change',onChange);
$('#mobile-shade').addEventListener('click',closeMenu);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&majorOpen)closeMajor(true)});
document.addEventListener('click',e=>{if(majorOpen&&!$('#ws-major-aluno').contains(e.target))closeMajor(true)},true);
window.addEventListener('hashchange',()=>{checkHash();render()});

function keyHash(v){let h=2166136261;for(const c of String(v||'')){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
main.innerHTML='<section class="resource-head"><h1>Verificando sua inscrição…</h1><p>Recuperando o progresso no WS Hub.</p></section>';
window.WSDP.ready.then(({student})=>{
 KEY='wshub:do-prompt-ao-site:aluno:v2:'+keyHash(String(student.id||student.email||student.nome||'aluno').trim().toLowerCase());
 const restored=(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(_){return {}}})();
 const remoteCount=Array.isArray(student.aulasConcluidas)?student.aulasConcluidas.length:0;
 const localCount=Object.values(restored.completed||{}).filter(Boolean).length;
 const restartDetected=localCount>remoteCount;
 S=restartDetected?{...defaultState(),notes:restored.notes||{},draftText:restored.draftText||''}:{...defaultState(),...restored};
 S.majorViewed=(S.majorViewed&&typeof S.majorViewed==='object'&&!Array.isArray(S.majorViewed))?S.majorViewed:{};
 S.majorPresented=(S.majorPresented&&typeof S.majorPresented==='object'&&!Array.isArray(S.majorPresented))?S.majorPresented:{};
 S.completed={};
 for(const index of student.aulasConcluidas||[]){const i=Number(index);if(Number.isInteger(i)&&i>=0&&i<TOTAL){S.completed[LESSONS[i].id]=true;S.maxStep[LESSONS[i].id]=4}}
 const first=LESSONS.findIndex(l=>!S.completed[l.id]);if(first>=0&&S.current>first)S.current=first;
 if(restartDetected){S.current=0;S.step=0;history.replaceState(null,'','#aula-1-1')}
 save();checkHash();render();welcome();
}).catch(err=>{
 main.innerHTML='<section class="resource-head"><h1>Não foi possível abrir a formação</h1><p id="dp-boot-error"></p><a class="btn btn-gold" href="/wshub/aluno/?ref=do-prompt-ao-site">Voltar ao login</a></section>';
 $('#dp-boot-error').textContent=err.message||'Confirme a inscrição e a configuração online no WS Hub.';
});
})();