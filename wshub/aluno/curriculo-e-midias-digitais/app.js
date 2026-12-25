/* WS Hub · Currículo e mídias digitais para jovens · v3.0.0
   7 missões em 5 passos · visual e estrutura alinhados ao padrão WS Hub v3.0.0 ·
   analogias com reaproveitamento direto dos bonequinhos + 5 infográficos + rascunho contínuo. */
(()=>{'use strict';
const C=window.JOVENS_COURSE,R=window.JOVENS_ROTEIRO;
if(!C||!Array.isArray(C.modules)||!Array.isArray(R)||R.length!==7){
  document.body.textContent='Não foi possível carregar o conteúdo da formação.';
  return;
}

const TOTAL=C.modules.length;
const GROUPS=[
  {id:0,name:'Construção da identidade profissional',sub:'Identidade, competências e currículo',icon:'✧',range:[0,2]},
  {id:1,name:'Posicionamento e oportunidades',sub:'Conexões, reputação, candidaturas e plano de ação',icon:'◈',range:[3,6]}
];
const STEP_NAMES=['Entenda','Compare','Pratique','Aplique','Confira'];
const AVATAR_CIRCLE_SRC='/assets/major-h/major-h-avatar-160.webp';
const ANALOGY_BASE='/wshub/aluno/do-prompt-ao-site/assets/';
const MODES_TIP='Você não precisa criar contas em plataformas externas para concluir este curso. As anotações e o rascunho ficam salvos neste navegador; as conclusões das missões são registradas no WS Hub.';
const reviewLink='https://g.page/r/CT0vb5s-JIV1EAE/review';

const ANALOGIAS=window.JOVENS_ANALOGIAS;

const INFOGRAFICOS=[{"moduleIndex": 0, "tag": "Missão 1", "file": "infografico-01.webp", "title": "Os pilares da identidade digital"}, {"moduleIndex": 1, "tag": "Missão 2", "file": "infografico-02.webp", "title": "Competências e evidências"}, {"moduleIndex": 2, "tag": "Missão 3", "file": "infografico-03.webp", "title": "Anatomia de um currículo eficiente"}, {"moduleIndex": 3, "tag": "Missão 4", "file": "infografico-04.webp", "title": "Anatomia de um perfil profissional"}, {"moduleIndex": 5, "tag": "Missão 6", "file": "infografico-06.webp", "title": "O caminho até a primeira oportunidade"}];

let KEY='wshub:curriculo-e-midias-digitais:pendente';
const fresh=()=>({
  completed:{},stage:{},maxStage:{},guided:{},task:{},checks:{},
  quiz:{},passed:{},lastGrade:{},xpAwards:{},demoView:{},
  draftText:'',activeLibrary:0,focusGraphic:'',majorPresented:{},majorViewed:{},planDone:[]
});
let S=fresh(),route='inicio',previousRoute='inicio',active=0,timer=0,pendingExitHref='';
let majorOpen=false,majorActiveKey=null,majorSelectedKey=null,majorHistoryOpen=false,majorMode='dica';
let completedBusy=false,issueBusy=false,bootReady=false;

const $=(s,c=document)=>c.querySelector(s);
const $$=(s,c=document)=>[...c.querySelectorAll(s)];
const main=$('#conteudo');
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(_){}};
const count=()=>C.modules.filter((_,i)=>S.completed[i]).length;
const allowed=i=>i===0||!!S.completed[i-1];
const totalXP=()=>Object.values(S.xpAwards).reduce((n,v)=>n+(Number(v)||0),0);
const picture=i=>`assets/missao-${String(i+1).padStart(2,'0')}.webp`;
const groupCount=g=>{const [a,b]=g.range;let n=0;for(let i=a;i<=b;i++)if(S.completed[i])n++;return n;};
const groupTotal=g=>g.range[1]-g.range[0]+1;

function toast(text){
  const t=$('#toast');if(!t)return;
  t.textContent=text;t.classList.add('show');
  clearTimeout(timer);
  timer=setTimeout(()=>t.classList.remove('show'),3400);
}
function award(k,n){
  if(!S.xpAwards[k]){S.xpAwards[k]=n;save();header();toast(`✦ +${n} XP conquistados`);}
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
  const n=$('#rail');if(!n)return;
  n.classList.remove('open');
  const sh=$('#mobile-shade');if(sh)sh.hidden=true;
  const b=$('#menu-button');if(b)b.setAttribute('aria-expanded','false');
}

function renderNav(){
  const nav=$('#course-nav');if(!nav)return;
  let html='';
  for(const g of GROUPS){
    const [a,b]=g.range;
    html+=`<div class="nav-group"><div class="nav-group-name"><span>${g.icon} ${g.id+1} · ${esc(g.name)}</span><small>${groupCount(g)}/${groupTotal(g)}</small></div>`;
    for(let i=a;i<=b;i++){
      const m=C.modules[i],done=!!S.completed[i],lock=!allowed(i),on=route==='modulo-'+(i+1);
      html+=`<button type="button" class="navbtn ${on?'active':''} ${done?'done':''}" data-open-module="${i}" ${lock?'disabled title="Conclua a missão anterior"':''} ${on?'aria-current="step"':''}><span class="num">${done?'✓':lock?'🔒':String(i+1).padStart(2,'0')}</span><span class="navbtn-text">${esc(m.name)}<small>${done?'Concluída':lock?'Aguardando desbloqueio':`${m.mins} min · Disponível`}</small></span></button>`;
    }
    html+='</div>';
  }
  html+=`<div class="nav-extra">
    <button type="button" class="navbtn ${route==='inicio'?'active':''}" data-route="inicio"><span class="num">⌂</span><span class="navbtn-text">Apresentação da jornada<small>Mapa das 7 missões</small></span></button>
    <button type="button" class="navbtn ${route==='biblioteca'&&S.activeLibrary!==2?'active':''}" data-route="biblioteca"><span class="num">♧</span><span class="navbtn-text">Biblioteca do aluno<small>Ferramentas, modelos e guias</small></span></button>
    <button type="button" class="navbtn ${route==='biblioteca'&&S.activeLibrary===2?'active':''}" data-action="open-infographics"><span class="num">▣</span><span class="navbtn-text">Infográficos<small>Mapas visuais por missão</small></span></button>
    <button type="button" class="navbtn ${route==='certificado'?'active':''}" data-route="certificado" ${count()!==TOTAL?'disabled':''}><span class="num">★</span><span class="navbtn-text">Avaliação e certificado<small>${count()===TOTAL?'Disponível':'Após as 7 missões'}</small></span></button>
  </div>`;
  nav.innerHTML=html;
}

function header(){
  const n=count(),pct=Math.round(n/TOTAL*100);
  if($('#side-percent'))$('#side-percent').textContent=pct+'%';
  if($('#side-count'))$('#side-count').textContent=`${n} de ${TOTAL} missões`;
  if($('#side-bar'))$('#side-bar').style.width=pct+'%';
  if($('#side-xp'))$('#side-xp').textContent=`${totalXP()} XP · Sincronizado com o WS Hub.`;
  if($('#top-state'))$('#top-state').textContent=n===TOTAL?'Jornada concluída':`${n}/${TOTAL} missões`;
  $('.live')?.classList.toggle('finished',n===TOTAL);
  const back=$('#context-back');
  if(back){
    back.hidden=route!=='biblioteca';
    back.textContent=previousRoute.startsWith('modulo-')?'← Voltar à missão':'← Voltar ao curso';
  }
  renderNav();
}

function go(next,replace=false){
  if(next==='biblioteca'&&route!=='biblioteca')previousRoute=route;
  retireMajor(false);
  const h='#'+next;
  if(replace){history.replaceState(null,'',h);render();}
  else if(location.hash===h){render();}
  else location.hash=h;
  closeMenu();
  scrollToTop();
}

function scrollToTop(){
  const target=main.getBoundingClientRect().top+scrollY-75;
  window.scrollTo({top:Math.max(0,target),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}

function start(){
  const idx=C.modules.findIndex((_,i)=>!S.completed[i]);
  go('modulo-'+(Math.max(0,idx)+1));
}

function hero(){
  const n=count(),p=Math.round(n/TOTAL*100);
  main.innerHTML=`<div class="home-shell">
    <section class="hero">
      <div class="hero-content">
        <span class="kicker">WS Hub · Formação digital · ${C.duration} min</span>
        <h1>Currículo e <em>mídias digitais para jovens</em></h1>
        <p>${esc(C.tagline)}</p>
        <p><strong>Você não precisa ter experiência profissional para começar a construir sua carreira. Aprenda a reconhecer, demonstrar e comunicar o que já é capaz de fazer.</strong></p>
        <div class="hero-actions">
          <button type="button" class="btn btn-gold" data-action="start">${n?'Continuar minha jornada':'Começar minha jornada'} →</button>
          <button type="button" class="btn btn-ghost" data-route="biblioteca">Explorar biblioteca</button>
        </div>
      </div>
      <img src="assets/hero-original.webp" width="640" height="640" alt="Ilustração da formação de jovens" fetchpriority="high">
    </section>
    <div class="journey">
      ${GROUPS.map(g=>{
        const done=groupCount(g),tot=groupTotal(g);
        return `<article class="journey-card ${done===tot?'done':''}">
          <span class="journey-num">${g.icon} BLOCO ${g.id+1}</span>
          <h3>${esc(g.name)}</h3>
          <p>${esc(g.sub)}.</p>
          <small>${done} de ${tot} missões concluídas</small>
        </article>`;
      }).join('')}
    </div>
    <div class="major-inline">
      <img src="${AVATAR_CIRCLE_SRC}" alt="Avatar circular de orientação" onerror="this.hidden=true">
      <div>
        <p><strong>Antes de começar:</strong> ${esc(MODES_TIP)} (${p}% concluído · ${totalXP()} XP)</p>
        <button type="button" class="btn btn-ghost" data-route="biblioteca">Ver 9 ferramentas e prompts</button>
      </div>
    </div>
    <section class="mission-grid">
      ${C.modules.map((m,i)=>{
        const done=!!S.completed[i],lock=!allowed(i);
        return `<article class="mission-card ${done?'done':''}">
          <img src="${picture(i)}" alt="Ilustração da missão ${i+1}: ${esc(m.name)}" loading="lazy">
          <div class="mission-info">
            <div class="card-tags"><span>MISSÃO ${String(i+1).padStart(2,'0')}</span><span>${m.mins} MIN</span></div>
            <h3>${esc(m.name)}</h3>
            <p>${esc(m.short)}</p>
            <div class="card-footer">
              <span class="mission-status ${done?'ok':''}">${done?'✓ Concluída':lock?'🔒 Bloqueada':'● Disponível'}</span>
              <button type="button" class="btn btn-ghost" data-open-module="${i}" ${lock?'disabled':''}>${done?'Revisar':lock?'Aguarde':'Iniciar'} →</button>
            </div>
          </div>
        </article>`;
      }).join('')}
    </section>
  </div>`;
  showMajorFor(null);
}

function analogyBox(i){
  const a=ANALOGIAS[i];if(!a)return '';
  const graphic=INFOGRAFICOS.find(g=>g.moduleIndex===i);
  const imgSrc=ANALOGY_BASE+a.boneco;
  return `<aside class="analogia-destaque" aria-label="Analogia da missão">
    <div class="analogia-copy">
      <span class="small-label">Analogia para guardar</span>
      <p class="analogia-intro">${esc(a.intro)}</p>
      <ul class="analogia-pontos">${a.points.map(([t,p])=>`<li><strong>${esc(t)}:</strong> ${esc(p)}</li>`).join('')}</ul>
      ${graphic?`<button type="button" class="analogia-graphic-preview" data-infografico="${i}"><img src="assets/${esc(graphic.file)}" width="104" height="58" loading="lazy" alt="${esc(graphic.title)}"><span><b>${esc(graphic.title)}</b><small>Abrir na biblioteca →</small></span></button>`:''}
    </div>
    <figure class="analogia-figure"><img src="${esc(imgSrc)}" alt="Ilustração de apoio da missão ${i+1}" width="210" height="225" loading="lazy" decoding="async" onerror="this.closest('figure').hidden=true"></figure>
  </aside>`;
}

function moduleHeader(i,stage){
  const m=C.modules[i],r=R[i],ms=Number(S.maxStage[i]||0);
  return `<section class="lesson-intro">
    <div>
      <span class="kicker">MISSÃO ${i+1} DE ${TOTAL} · ${esc(r.kick)}</span>
      <h1>${esc(m.name)}</h1>
      <p class="lesson-goal">${esc(m.objective)}</p>
    </div>
    <div class="lesson-badges">
      <span class="lesson-step-count">Passo ${stage+1} de 5 · ${m.mins} min</span>
    </div>
  </section>
  <nav class="step-track" aria-label="Passos desta missão">
    ${STEP_NAMES.map((name,j)=>{
      const canJump=j<=ms||!!S.completed[i];
      return `<button type="button" class="step-pill ${j<stage?'done':j===stage?'active':''}" data-jump-step="${j}" ${canJump?'':'disabled'} aria-current="${j===stage?'step':'false'}"><span class="bar"></span><span>${j+1}. ${name}</span></button>`;
    }).join('')}
  </nav>`;
}

function actionBar(i,stage,{allow=true,text='Continuar',action='next',backLabel='Voltar'}={}){
  return `<div class="action-bar">
    <button type="button" class="btn btn-ghost" data-action="previous">← ${stage===0?'Mapa das missões':backLabel}</button>
    <button type="button" class="btn btn-gold" data-action="${action}" ${allow?'':'disabled'}>${text} →</button>
    <p>${stage<4?'Conclua este passo para avançar.':'Conclua o desafio para liberar a próxima missão.'}</p>
  </div>`;
}

function stepUnderstand(i){
  const r=R[i],m=C.modules[i];
  const graphic=INFOGRAFICOS.find(g=>g.moduleIndex===i);
  const extraGraphic=graphic?`<section class="white-card"><h3>Infográfico da missão: ${esc(graphic.title)}</h3><p>Mapa visual de apoio para revisar os pontos principais desta etapa.</p><a href="assets/${esc(graphic.file)}" target="_blank" rel="noopener noreferrer"><img class="inline-infographic" src="assets/${esc(graphic.file)}" width="1280" height="720" loading="lazy" alt="${esc(graphic.title)}"></a></section>`:'';
  return `<div class="chapter-head"><span class="small-label">1 · Entenda</span><strong>Situação e conceitos</strong></div>
  <div class="chapter-body">
    <div class="study-quote"><p><strong>Caso de Lia:</strong> ${esc(r.scene)}</p></div>
    ${analogyBox(i)}
    <section class="notice highlight"><strong>Pergunta central desta missão</strong><p>${esc(r.problem)} — <em>${esc(r.learning)}</em></p></section>
    <div class="concept-grid">
      ${r.concepts.map((c,j)=>`<article class="concept"><span class="concept-num">0${j+1}</span><h3>${c.title}</h3><p>${c.text}</p></article>`).join('')}
    </div>
    ${m.lessons.map(ls=>`<section class="white-card"><h3>${esc(ls.heading)}</h3>${ls.html}</section>`).join('')}
    ${extraGraphic}
    ${actionBar(i,0,{allow:true,text:'Ver comparação prática'})}
  </div>`;
}

function stepCompare(i){
  const r=R[i],m=C.modules[i],view=S.demoView[i]||'before',after=view==='after';
  const toolMap=i===4?`<section class="white-card"><h3>Ferramentas por função</h3><p>Compare para que serve cada ferramenta sem precisar criar conta em todas.</p><div class="mini-tool-grid">${C.tools.map(t=>`<div><strong>${esc(t.name)}</strong><small>${esc(t.purpose)}</small><p>${esc(t.why)}</p></div>`).join('')}</div><button type="button" class="btn btn-ghost" data-route="biblioteca">Abrir biblioteca completa das ferramentas →</button></section>`:'';
  return `<div class="chapter-head"><span class="small-label">2 · Compare</span><strong>Antes e depois</strong></div>
  <div class="chapter-body">
    <h2>${esc(r.demo.title)}</h2>
    <div class="demo">
      <div class="demo-tabs">
        <button type="button" class="${!after?'selected':''}" data-action="demo" data-view="before">1 · Primeiro impulso</button>
        <button type="button" class="${after?'selected':''}" data-action="demo" data-view="after">2 · Versão pensada</button>
      </div>
      <div class="demo-body ${after?'improved':'impulse'}">
        <div class="demo-status">${after?'✓ ESCOLHA MELHORADA':'✕ ESCOLHA INICIAL OU COM RISCO'}</div>
        <blockquote>${esc(after?r.demo.after:r.demo.before)}</blockquote>
      </div>
      ${after?`<div class="why-card"><strong>Por que essa versão funciona melhor?</strong><p>${esc(r.demo.why)}</p></div>`:'<p class="demo-nudge">Clique em <strong>“2 · Versão pensada”</strong> para liberar o próximo passo.</p>'}
    </div>
    ${m.lessons[1]?`<section class="white-card"><h3>${esc(m.lessons[1].heading)}</h3>${m.lessons[1].html}</section>`:''}
    ${toolMap}
    ${actionBar(i,1,{allow:after,text:'Ir para o treino guiado'})}
  </div>`;
}

function stepGuided(i){
  const r=R[i],ans=S.guided[i]||{};
  const qIdx=Math.min(Number(S.guided['idx-'+i]||0),r.guided.length-1);
  const allDone=r.guided.every((q,j)=>Number(ans[j])===q.answer);
  let body='';
  if(allDone){
    body=`<div class="feedback success">✓ Você concluiu todas as ${r.guided.length} decisões desta missão.</div>
      <button type="button" class="btn btn-ghost" data-action="reset-guided">Refazer decisões</button>`;
  }else{
    const q=r.guided[qIdx],picked=ans[qIdx],isOk=picked===q.answer;
    body=`<div class="step-counter-row"><p class="quiz-label">${esc(q.question)}</p><span class="step-counter-pill">Decisão ${qIdx+1} de ${r.guided.length}</span></div>
      <div class="tactile-options">${q.options.map((o,k)=>`<button type="button" class="tactile-btn ${picked===k?(k===q.answer?'good':'bad'):''}" data-action="guided" data-question="${qIdx}" data-option="${k}">${String.fromCharCode(65+k)} · ${esc(o)}</button>`).join('')}</div>
      ${picked!==undefined?`<div class="feedback ${isOk?'success':'warning'}" role="status">${isOk?'✓ '+esc(q.feedback):'↻ '+esc(q.wrong)}</div>`:''}
      ${isOk&&qIdx+1<r.guided.length?`<button type="button" class="btn btn-gold" data-action="next-guided">Próxima decisão →</button>`:''}`;
  }
  return `<div class="chapter-head"><span class="small-label">3 · Pratique</span><strong>Treino guiado (uma decisão por vez)</strong></div>
  <div class="chapter-body">
    <section class="checkpoint">${body}</section>
    ${actionBar(i,2,{allow:allDone,text:'Ir para o laboratório'})}
  </div>`;
}

const el=id=>document.getElementById(id), val=id=>el(id)?.value.trim()||'',escapeHTML=esc,notify=toast;
let currentResumeText='',currentEmailText='',currentHeadline='';
function resumeLab(){return `<section class="white-card career-lab" id="lab-cv"><span class="small-label">LABORATÓRIO 01</span><h2>Monte um currículo de teste</h2><p>Preencha os campos principais, gere a prévia e salve pelo navegador. Use dados fictícios durante os exercícios, se preferir.</p><div class="form-grid" id="cvFields"><label class="field">Nome<input id="cvName" autocomplete="off" placeholder="Ex.: Ana Costa" maxlength="80"></label><label class="field">Cidade / UF<input id="cvCity" autocomplete="off" placeholder="Ex.: Belo Horizonte / MG" maxlength="80"></label><label class="field">E-mail de contato<input id="cvEmail" type="email" autocomplete="off" placeholder="Ex.: ana@email.com" maxlength="120"></label><label class="field">Objetivo profissional<input id="cvGoal" autocomplete="off" placeholder="Ex.: Jovem Aprendiz — Administração" maxlength="125"></label><label class="field">Escolaridade<input id="cvSchool" autocomplete="off" placeholder="Ex.: 2º ano do ensino médio" maxlength="150"></label><label class="field">Previsão de conclusão<input id="cvGrad" autocomplete="off" placeholder="Ex.: 2027" maxlength="25"></label><label class="field wide">Habilidades (separe por vírgula)<textarea id="cvSkills" placeholder="Ex.: planilhas, organização, inglês básico" maxlength="400"></textarea></label><label class="field wide">Projetos e experiências reais<textarea id="cvProjects" placeholder="Ex.: Organizei a comunicação de um evento na escola" maxlength="700"></textarea></label></div><p class="privacy-tip">🔒 Os campos acima não são enviados a nenhuma plataforma nem salvos no progresso do curso. Preencha apenas o necessário.</p><div class="button-row"><button class="btn btn-gold" data-action="cv-build">Atualizar prévia</button><button class="btn btn-ghost" data-action="cv-print">Imprimir / salvar PDF</button><button class="btn btn-ghost" data-action="cv-copy">Copiar texto</button></div><div class="cv-preview" id="cvPreview"><span class="cv-placeholder">A prévia do seu currículo vai aparecer aqui. Experimente começar com dados fictícios.</span></div></section>`}
function headlineLab(){return `<section class="white-card career-lab" id="lab-headline"><span class="small-label">LABORATÓRIO 02</span><h2>Seu título de perfil em 20 segundos</h2><p>Escolha uma área e escreva um interesse. Você não precisa ter cargo profissional.</p><div class="form-grid"><label class="field">Momento atual<select id="profileStage"><option value="Estudante do ensino médio">Estudante do ensino médio</option><option value="Estudante de curso técnico">Estudante de curso técnico</option><option value="Em busca da primeira oportunidade">Em busca da primeira oportunidade</option></select></label><label class="field">Interesse profissional<select id="profileArea"><option>Tecnologia</option><option>Atendimento e vendas</option><option>Administração</option><option>Design e comunicação</option><option>Logística</option><option>Saúde e cuidado</option><option>Outra área em descoberta</option></select></label></div><div class="button-row" style="margin-top:14px"><button class="btn btn-gold" data-action="headline-build">Gerar meu título</button><button class="btn btn-ghost" data-action="headline-copy">Copiar título</button></div><div class="cv-preview" id="headlinePreview" style="min-height:80px"><span class="cv-placeholder">Seu título vai aparecer aqui.</span></div></section>`}
function emailLab(){return `<section class="white-card career-lab" id="lab-email"><span class="small-label">LABORATÓRIO 03</span><h2>Simulador de candidatura</h2><p>Veja como muda a mensagem quando você informa o nome da vaga e uma experiência real.</p><div class="form-grid"><label class="field">Nome usado no exemplo<input id="emailName" autocomplete="off" placeholder="Ex.: Lucas" maxlength="65"></label><label class="field">Nome da vaga<input id="emailRole" autocomplete="off" placeholder="Ex.: Jovem Aprendiz" maxlength="85"></label><label class="field wide">Uma experiência ou interesse verdadeiro<input id="emailSkill" autocomplete="off" placeholder="Ex.: organização de projetos escolares" maxlength="145"></label></div><p class="privacy-tip">Use dados fictícios. O simulador funciona só nesta página.</p><div class="button-row"><button class="btn btn-gold" data-action="email-build">Gerar exemplo</button><button class="btn btn-ghost" data-action="email-copy">Copiar mensagem</button></div><div class="cv-preview" id="emailPreview" style="min-height:140px"><span class="cv-placeholder">A mensagem de exemplo aparecerá aqui.</span></div></section>`}
function planLab(){return `<section class="white-card career-lab" id="plan"><span class="small-label">PLANO PRÁTICO</span><h2>7 dias. 7 pequenas ações.</h2><p>Você pode marcar em qualquer ordem. Não é uma corrida!</p><div class="plan-grid">${C.days.map(([n,title,description],i)=>`<label class="plan-day ${(S.planDone||[]).includes(i)?'checked':''}"><input type="checkbox" data-plan="${i}" ${(S.planDone||[]).includes(i)?'checked':''}><span><b>Dia ${n} — ${title}</b><small>${description}</small></span></label>`).join('')}</div><p class="small muted" id="planProgress" style="margin-top:12px">${(S.planDone||[]).length} de 7 ações marcadas</p></section>`}
function cvText(){const obj={name:val('cvName')||'Nome e sobrenome',city:val('cvCity'),email:val('cvEmail'),goal:val('cvGoal')||'Primeira oportunidade profissional',school:val('cvSchool'),grad:val('cvGrad'),skills:val('cvSkills'),projects:val('cvProjects')};return `${obj.name.toUpperCase()}\n${[obj.city,obj.email].filter(Boolean).join(' • ')}\n\nOBJETIVO\n${obj.goal}\n\nFORMAÇÃO\n${obj.school||'Escola / etapa de ensino'}${obj.grad?' — previsão de conclusão: '+obj.grad:''}\n\nHABILIDADES\n${obj.skills||'Descreva suas habilidades reais'}\n\nPROJETOS E EXPERIÊNCIAS\n${obj.projects||'Inclua projetos escolares, cursos ou ações relevantes'}`}
function updateResume(){currentResumeText=cvText();const wrap=el('cvPreview');if(!wrap)return;const [header,contact,...parts]=currentResumeText.split('\n');const rest=parts.join('\n');const sections=rest.trim().split(/\n\n/);wrap.innerHTML=`<strong>${escapeHTML(header)}</strong><p>${escapeHTML(contact)}</p>`+sections.map(chunk=>{const lines=chunk.split('\n');return `<h3>${escapeHTML(lines[0])}</h3><p>${escapeHTML(lines.slice(1).join('\n'))}</p>`}).join('');notify('Prévia atualizada. Revise antes de salvar.')}
function copy(text){if(!text){notify('Primeiro, gere o exemplo.');return}if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).then(()=>notify('Texto copiado!')).catch(()=>fallbackCopy(text))}else fallbackCopy(text)}
function fallbackCopy(text){const ta=document.createElement('textarea');ta.value=text;document.body.append(ta);ta.select();try{document.execCommand('copy');notify('Texto copiado!')}catch(_e){notify('Selecione o texto no exemplo e copie manualmente.')}ta.remove()}
function printResume(){if(!val('cvName')){notify('Inclua pelo menos um nome (pode ser fictício) antes de salvar.');return}updateResume();const printWindow=window.open('','_blank');if(!printWindow){notify('O navegador bloqueou a janela. Permita pop-ups para imprimir.');return}const safe=currentResumeText.split('\n').map(line=>escapeHTML(line)).join('<br>');printWindow.document.open();printWindow.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Meu currículo</title><style>body{font:13px/1.55 Arial,sans-serif;color:#1d2734;margin:26mm auto;max-width:160mm;padding:0 12mm}h1{font-size:21px;margin:0 0 4mm}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere} @media print{body{margin:15mm auto;padding:0}} </style></head><body><pre>${safe}</pre><script>window.onload=()=>window.print()<\/script></body></html>`);printWindow.document.close()}
function buildHeadline(){currentHeadline=`${val('profileStage')} | Interesse em ${val('profileArea')}`;el('headlinePreview').textContent=currentHeadline;notify('Seu título está pronto para revisão!')}
function buildEmail(){const name=val('emailName')||'Seu nome';const role=val('emailRole')||'Jovem Aprendiz';const skill=val('emailSkill')||'projetos escolares e desenvolvimento de novas habilidades';currentEmailText=`Assunto: Candidatura — ${role} — ${name}\n\nOlá, equipe de recrutamento!\n\nSou estudante e gostaria de me candidatar à oportunidade de ${role}. Tenho interesse em aprender e já participei de atividades relacionadas a ${skill}.\n\nEncaminho meu currículo em PDF para avaliação. Agradeço pela atenção.\n\nAtenciosamente,\n${name}`;el('emailPreview').textContent=currentEmailText;notify('Mensagem gerada. Personalize-a para a vaga.')}
function careerLab(i){return i===2?resumeLab():i===3?headlineLab():i===5?emailLab():i===6?planLab():'';}
function stepLab(i){
  const m=C.modules[i],task=S.task[i]||'',checks=S.checks[i]||[];
  const allChecks=m.task.criteria.every((_,j)=>!!checks[j]);
  const ready=task.trim().length>=100&&allChecks;
  return `<div class="chapter-head"><span class="small-label">4 · Aplique</span><strong>Laboratório e prompt</strong></div>
  <div class="chapter-body">
    <section class="white-card"><h3>${esc(m.task.title)}</h3><p>${esc(m.task.brief)}</p></section>
    ${careerLab(i)}
    <section class="prompt-card">
      <span class="small-label">Prompt de apoio · ${esc(m.prompt.label)}</span>
      <h3>Modelo para testar e adaptar</h3>
      <p><strong>Por que funciona:</strong> ${esc(m.prompt.reason)}</p>
      <details class="prompt-details" open>
        <summary>Ver prompt completo</summary>
        <pre id="lab-prompt-text">${esc(m.prompt.text)}</pre>
      </details>
      <div class="prompt-controls">
        <button type="button" class="btn btn-gold" data-action="copy-prompt" data-index="${i}">⧉ Copiar prompt</button>
        <button type="button" class="btn btn-ghost" data-action="send-lab-draft">+ Enviar para rascunho</button>
      </div>
    </section>
    <section class="checkpoint">
      <h3>Sua resposta no laboratório</h3>
      <p>Use dados fictícios ou autorizados. Não cole senhas, CPF, telefone ou dados privados de terceiros.</p>
      <div class="input-row">
        <label for="taskInput">Escreva sua solução com suas palavras (mínimo de 100 caracteres)</label>
        <textarea id="taskInput" class="form-control" maxlength="5000" placeholder="Explique sua decisão e como vai conferir o resultado...">${esc(task)}</textarea>
      </div>
      <p class="mini-info" id="taskStatus">${task.trim().length} caracteres · ${checks.filter(Boolean).length}/${m.task.criteria.length} conferências marcadas</p>
      <div class="check-list">
        ${m.task.criteria.map((c,j)=>`<label class="check-line"><input type="checkbox" data-check="${j}" ${checks[j]?'checked':''}><span>${esc(c)}</span></label>`).join('')}
      </div>
    </section>
    ${actionBar(i,3,{allow:ready,text:'Ir para o desafio final'})}
  </div>`;
}

function stepQuiz(i){
  const m=C.modules[i],r=R[i],ans=S.quiz[i]||{},grade=S.lastGrade[i],ok=!!S.passed[i];
  const minScore=Math.ceil(m.questions.length*.7);
  return `<div class="chapter-head"><span class="small-label">5 · Confira</span><strong>Desafio de decisões</strong></div>
  <div class="chapter-body">
    <p class="lesson-goal">Responda às situações abaixo e clique em conferir. É preciso acertar pelo menos <strong>${minScore} de ${m.questions.length}</strong> para liberar a conclusão desta missão no WS Hub.</p>
    <div class="quiz-grid">
      ${m.questions.map((q,j)=>`<fieldset class="quiz-question"><legend><small>SITUAÇÃO ${j+1}</small>${esc(q.q)}</legend>${q.opts.map((v,k)=>`<label class="quiz-answer"><input type="radio" name="q${j}" value="${k}" ${ans[j]===k?'checked':''}><span>${esc(v)}</span></label>`).join('')}</fieldset>`).join('')}
    </div>
    ${grade?`<div class="feedback ${grade.ok?'success':'warning'}" role="status"><strong>${grade.ok?'✓ Aprovado no desafio!':'↻ Continue tentando'} (${grade.score}/${m.questions.length})</strong><p style="margin-top:8px">${m.questions.map((q,j)=>`<strong>${j+1}.</strong> ${esc(q.why)}`).join(' · ')}</p></div>`:''}
    <section class="white-card">
      <h3>O que fica desta missão</h3>
      <ul class="didactic-list">${m.recap.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
      <p class="didactic-note">Próximo passo: ${esc(r.connects)}</p>
    </section>
    <div class="action-bar">
      <button type="button" class="btn btn-ghost" data-action="previous">← Voltar ao laboratório</button>
      <button type="button" class="btn btn-gold" data-action="complete">${S.completed[i]?(i===6?'Ir para conclusão':'Próxima missão'):'Concluir missão no WS Hub'} →</button>
    </div>
  </div>`;
}

function renderModule(i){
  if(!allowed(i)){go('inicio',true);return;}
  active=i;
  const stage=Math.min(4,Math.max(0,Number(S.stage[i]??0)));
  const builders=[stepUnderstand,stepCompare,stepGuided,stepLab,stepQuiz];
  main.innerHTML=moduleHeader(i,stage)+`<article class="chapter-card">${builders[stage](i)}</article>`;
  showMajorFor(i);
  save();
}

/* Painel circular de orientação e rascunho contínuo */
function retireMajor(markViewed=false){
  const panel=$('#wma-panel'),launch=$('#major-launch'),aside=$('#ws-major-aluno');
  if(markViewed&&majorActiveKey!==null){S.majorViewed[majorActiveKey]=true;save();}
  majorOpen=false;majorActiveKey=null;majorSelectedKey=null;majorHistoryOpen=false;
  if(panel)panel.hidden=true;
  if(launch)launch.setAttribute('aria-expanded','false');
  if(aside)aside.hidden=true;
}

function majorContent(key,mode){
  const idx=Number(key);
  const m=C.modules[idx]||C.modules[0],r=R[idx]||R[0],a=ANALOGIAS[idx]||ANALOGIAS[0];
  if(mode==='desafio'){
    return {label:`Orientação · Missão ${idx+1}`,title:m.name,text:`${r.problem}\n\nAntes de avançar, pense em como você aplicaria isso na escola ou no trabalho.`};
  }
  if(mode==='conclusao'){
    const list=(m.task?.criteria||[]).map(x=>'• '+x).join('\n');
    return {label:`Checklist · Missão ${idx+1}`,title:m.name,text:`${list||'Confira sua resposta e os dados de privacidade.'}\n\nAcerte pelo menos ${Math.ceil(m.questions.length*.7)}/${m.questions.length} no desafio final.`};
  }
  return {label:`Dica · Missão ${idx+1}`,title:m.name,text:a.intro+'\n\n'+a.points.map(([t,p])=>`• ${t}: ${p}`).join('\n')};
}

function updateMajorContent(){
  if(majorActiveKey===null)return;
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
  const sel=majorSelectedKey!==null?majorSelectedKey:majorActiveKey;
  const content=majorContent(sel,majorMode);
  if($('#major-label'))$('#major-label').textContent=content.label;
  if($('#major-title'))$('#major-title').textContent=content.title;
  if($('#major-message'))$('#major-message').textContent=content.text;
  const actions=$('#major-history-actions'),history=$('#major-history-list');
  const currentIdx=Number(majorActiveKey);
  if(actions){
    actions.hidden=currentIdx<=0;
    const histBtn=actions.querySelector('[data-major-history]');
    if(histBtn)histBtn.setAttribute('aria-expanded',String(majorHistoryOpen));
    const curBtn=actions.querySelector('[data-major-current]');
    if(curBtn)curBtn.hidden=currentIdx<=0||Number(sel)===currentIdx;
  }
  if(history){
    history.hidden=currentIdx<=0||!majorHistoryOpen;
    if(!history.hidden){
      history.innerHTML=C.modules.slice(0,currentIdx).map((mod,k)=>`<button type="button" data-major-module="${k}">Missão ${k+1} · ${esc(mod.name)}</button>`).join('');
    }
  }
}

function startMajor(mode='dica'){
  if(majorActiveKey===null)majorActiveKey=active;
  majorOpen=true;majorMode=mode;majorSelectedKey=majorActiveKey;majorHistoryOpen=false;
  updateMajorContent();
  const panel=$('#wma-panel'),launch=$('#major-launch');
  if(panel)panel.hidden=false;
  if(launch)launch.setAttribute('aria-expanded','true');
}

function closeMajor(markViewed=true){
  if(!majorOpen)return;
  if(markViewed&&majorActiveKey!==null){S.majorViewed[majorActiveKey]=true;save();}
  majorOpen=false;
  const panel=$('#wma-panel'),launch=$('#major-launch');
  if(panel)panel.hidden=true;
  if(launch)launch.setAttribute('aria-expanded','false');
}

function showMajorFor(idx){
  const aside=$('#ws-major-aluno');if(!aside)return;
  if(route!=='biblioteca'&&!route.startsWith('modulo-')){retireMajor(false);return;}
  if(route==='biblioteca'){
    majorActiveKey=active;
    if(majorSelectedKey===null)majorSelectedKey=active;
  }else{
    const targetIdx=Number(idx);
    if(majorActiveKey!==targetIdx){
      majorActiveKey=targetIdx;majorSelectedKey=targetIdx;
      if(majorMode!=='rascunho')majorMode='dica';
      majorHistoryOpen=false;
    }
  }
  if(!S.majorPresented[majorActiveKey]){S.majorPresented[majorActiveKey]=true;save();}
  aside.hidden=false;
  if($('#wma-panel'))$('#wma-panel').hidden=!majorOpen;
  updateMajorContent();
}

function appendModuleToDraft(idx){
  const m=C.modules[idx];if(!m)return;
  const note=String(S.task[idx]||'').trim();
  const block=`[Missão ${idx+1} · ${m.name}]\nPrompt: ${m.prompt.text}\n${note?`Laboratório: ${note}\n`:''}`.trim();
  S.draftText=(S.draftText?S.draftText.trim()+'\n\n':'')+block+'\n';
  save();
  const area=$('#major-draft-area');
  if(area)area.value=S.draftText;
  toast('Conteúdo da missão adicionado ao rascunho.');
}

function setStage(n){
  const max=Number(S.maxStage[active]||0);
  const dest=Math.max(0,Math.min(4,n));
  if(dest>max&&!S.completed[active])return;
  S.stage[active]=dest;
  save();
  renderModule(active);
  scrollToTop();
}

function progressNext(){
  const n=Number(S.stage[active]||0);
  if(n===1&&S.demoView[active]!=='after'){toast('Compare a versão pensada antes de avançar.');return;}
  if(n===2&&!R[active].guided.every((q,j)=>Number((S.guided[active]||{})[j])===q.answer)){toast('Conclua as decisões do treino guiado.');return;}
  if(n===3){
    const val=$('#taskInput')?.value.trim()||'';
    const checks=$$('input[data-check]').map(x=>x.checked);
    if(val.length<100){toast('Escreva ao menos 100 caracteres no laboratório.');$('#taskInput')?.focus();return;}
    if(checks.some(x=>!x)){toast('Marque todas as conferências do laboratório.');return;}
    S.task[active]=val;S.checks[active]=checks;
    award('lab-'+active,40);save();
  }
  if(n>=4)return;
  S.maxStage[active]=Math.max(Number(S.maxStage[active]||0),n+1);
  setStage(n+1);
}

function gradeQuiz(){
  const qs=C.modules[active].questions,ans=S.quiz[active]||{};
  if(qs.some((_,j)=>ans[j]===undefined)){toast('Responda a todas as perguntas do desafio.');return;}
  const score=qs.reduce((s,q,j)=>s+(Number(ans[j])===q.a?1:0),0);
  const ok=score>=Math.ceil(qs.length*.7);
  S.lastGrade[active]={score,ok};
  if(ok){S.passed[active]=true;award('quiz-'+active,40);}
  save();
  renderModule(active);
  scrollToTop();
}

async function completeMission(){
  if(completedBusy)return;
  const qs=C.modules[active].questions,ans=S.quiz[active]||{};
  if(!S.passed[active]){
    if(qs.some((_,j)=>ans[j]===undefined)){toast('Responda ao desafio antes de concluir.');return;}
    const score=qs.reduce((s,q,j)=>s+(Number(ans[j])===q.a?1:0),0);
    const ok=score>=Math.ceil(qs.length*.7);
    S.lastGrade[active]={score,ok};
    if(!ok){save();renderModule(active);toast('Confira as explicações e tente novamente.');return;}
    S.passed[active]=true;award('quiz-'+active,40);save();
  }
  if(!S.completed[active]){
    completedBusy=true;
    const btn=$('[data-action="complete"]');
    if(btn){btn.disabled=true;btn.textContent='Registrando no WS Hub…';}
    try{
      await window.WSCurriculo.saveModule(active);
      const confirmed=(window.WSCurriculo.status.student?.aulasConcluidas||[]).some(n=>Number(n)===active);
      if(!confirmed)throw Error('O servidor não confirmou a conclusão.');
      S.completed[active]=true;award('complete-'+active,50);save();header();
      toast('✓ Missão concluída e registrada no WS Hub.');
    }catch(err){
      toast(err.message||'Não foi possível registrar a conclusão.');
      if(btn){btn.disabled=false;btn.textContent='Tentar registrar novamente →';}
      completedBusy=false;return;
    }
    completedBusy=false;
  }
  if(active+1<TOTAL)go('modulo-'+(active+2));
  else go('certificado');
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

function renderLibrary(){
  const tabs=['9 ferramentas','Prompts da jornada','Infográficos','Leituras e fontes','Dicas e analogias'];
  const a=Math.min(4,Math.max(0,S.activeLibrary));
  let content='';
  if(a===0){
    content=`<section class="library-entry"><h2>9 ferramentas por função</h2><p>Escolha pelo problema, não pela marca. Você não precisa criar conta em nenhuma delas para concluir o curso.</p></section>
    <div class="tools-grid">${C.tools.map((t,i)=>`<article class="tool-card"><span class="tool-num">${String(i+1).padStart(2,'0')}</span><h3>${esc(t.name)}</h3><div class="tool-use">${esc(t.purpose)}</div><p><strong>Por que entrou:</strong> ${esc(t.why)}</p><p class="tool-caution"><strong>Atenção:</strong> ${esc(t.care)}</p><a href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">Abrir site oficial ↗</a></article>`).join('')}</div>`;
  }else if(a===1){
    const allTxt=C.modules.map((m,i)=>`MISSÃO ${i+1} · ${m.name}\n${m.prompt.label}\n${m.prompt.text}\n`).join('\n---\n\n');
    content=`<div class="download-panel"><div><strong>7 prompts da formação</strong><p>Baixe todos os prompts em um único arquivo de texto.</p></div><button type="button" class="btn btn-gold" data-action="download-prompts">Baixar prompts (.txt)</button></div>
    <section class="finish-card"><h2>Prompts por missão</h2>${C.modules.map((m,i)=>`<details class="prompt-details" open="${i===0}"><summary>Missão ${i+1} · ${esc(m.prompt.label)} (${esc(m.name)})</summary><pre>${esc(m.prompt.text)}</pre><p style="padding:0 15px 10px" class="mini-info"><strong>Por que funciona:</strong> ${esc(m.prompt.reason)}</p><div style="padding:0 15px 14px"><button type="button" class="btn btn-ghost" data-copy-prompt="${i}">Copiar prompt</button></div></details>`).join('')}</section>`;
    window.__IA_ALL_PROMPTS__=allTxt;
  }else if(a===2){
    const lastReached=Math.max(Number(active||0),...C.modules.map((_,i)=>S.completed[i]?i:-1));
    const available=INFOGRAFICOS.filter(g=>g.moduleIndex<=lastReached);
    const ordered=available.slice().sort((x,y)=>(x.moduleIndex===Number(S.focusGraphic)?-1:y.moduleIndex===Number(S.focusGraphic)?1:x.moduleIndex-y.moduleIndex));
    content=`<section class="library-entry"><h2>Biblioteca de infográficos</h2><p>Os infográficos são liberados conforme você avança nas missões.</p></section>
    ${ordered.length?`<div class="infographic-grid">${ordered.map(g=>`<article class="infographic-card"><a href="assets/${esc(g.file)}" target="_blank" rel="noopener noreferrer"><img src="assets/${esc(g.file)}" loading="lazy" width="1280" height="720" alt="${esc(g.title)}"></a><div class="infographic-info"><span>${esc(g.tag)}</span><h3>${esc(g.title)}</h3><a href="assets/${esc(g.file)}" target="_blank" rel="noopener noreferrer">Ampliar infográfico</a></div></article>`).join('')}</div>`:'<div class="notice"><strong>O primeiro infográfico é da missão 1.</strong><p>Acesse a missão 1 para visualizar e liberar os mapas seguintes.</p></div>'}`;
  }else if(a===3){
    content=`<section class="library-entry"><h2>Leituras e fontes oficiais</h2><p>Materiais de referência sobre carreira, privacidade e oportunidades.</p></section>
    <div class="refs-grid">${C.refs.map(ref=>`<a href="${esc(ref.url)}" class="ref-card" target="_blank" rel="noopener noreferrer"><strong>${esc(ref.name)}</strong><span>${esc(ref.desc)}</span><small>Abrir fonte ↗</small></a>`).join('')}</div>`;
  }else{
    const maxIdx=Math.max(active,...C.modules.map((_,i)=>S.completed[i]?i:-1));
    content=`<section class="library-entry"><h2>Dicas e analogias</h2><p>Resumo das analogias das missões liberadas até o momento.</p><div class="major-library-list">${C.modules.filter((_,i)=>i<=maxIdx).map((mod,i)=>{const an=ANALOGIAS[i];return `<article class="major-library-item"><img src="${AVATAR_CIRCLE_SRC}" alt="" onerror="this.hidden=true"><div><strong>Missão ${i+1} · ${esc(mod.name)}</strong><p>${esc(an?.intro||'')}</p></div></article>`;}).join('')}</div></section>`;
  }
  main.innerHTML=`<header class="resource-head"><span class="kicker">ACERVO PERMANENTE · WS HUB</span><h1>Biblioteca do aluno</h1><p>Ferramentas, prompts, infográficos, fontes e analogias da formação de jovens.</p></header>
  <div class="library-layout"><nav class="library-tabs" aria-label="Seções da biblioteca">${tabs.map((t,i)=>`<button type="button" class="library-tab ${i===a?'active':''}" data-library="${i}" ${i===a?'aria-current="page"':''}>${i+1}. ${esc(t)}</button>`).join('')}</nav><div>${content}</div></div>`;
  showMajorFor(active);
}

const FEEDBACK=[
  ['A formação ajudou você a compreender o tema?',['Muito','Em parte','Pouco']],
  ['Os exemplos servem para a sua rotina?',['Sim','Em parte','Não']],
  ['Como foi a clareza do material?',['Excelente','Adequada','Pode melhorar']],
  ['Quando pretende colocar algo em prática?',['Imediatamente','Em breve','Ainda não sei']]
];

function certificate(){
  if(count()!==TOTAL){
    const next=C.modules.findIndex((_,i)=>!S.completed[i]);
    main.innerHTML=`<header class="resource-head"><h1>Conclusão ainda bloqueada</h1><p>Conclua todas as ${TOTAL} missões para liberar a avaliação e o certificado.</p></header><button type="button" class="btn btn-gold" data-open-module="${next>=0?next:0}">Continuar minha jornada →</button>`;
    showMajorFor(null);
    return;
  }
  const state=window.WSCurriculo.status,student=state.student||{};
  if(state.masterPreview){main.innerHTML='<header class="resource-head"><span class="kicker">WS Hub · Prévia administrativa</span><h1>Revisão Master da formação</h1><p>Modo de revisão: conteúdo liberado para consulta. Esta prévia não registra avaliação, não altera matrícula real e não emite certificado.</p></header><section class="finish-card"><h2>Ambiente Master</h2><p>Use a navegação do curso para revisar as missões e os materiais.</p></section>';showMajorFor(null);return;}
  let html=`<header class="resource-head"><span class="kicker">CONCLUSÃO · WS HUB</span><h1>Você concluiu a jornada!</h1><p>Seu progresso de ${TOTAL}/${TOTAL} missões foi confirmado no WS Hub.</p></header>
  <div class="completion-bars">${GROUPS.map(g=>`<article><strong>${groupCount(g)}/${groupTotal(g)}</strong><span>${esc(g.name)}</span></article>`).join('')}<article><strong>${totalXP()} XP</strong><span>Pontos acumulados</span></article><article><strong>7/7</strong><span>Missões concluídas</span></article></div>
  <div class="final-flag"><span class="star">★</span><div><strong>Conclusão registrada pelo WS Hub</strong><br>Participante: <strong>${esc(student.nome||'participante')}</strong></div></div>`;

  if(!state.feedbackConcluido){
    html+=`<section class="finish-card"><span class="small-label">Avaliação final</span><h2>Como foi sua experiência?</h2><p>Responda às cinco perguntas para liberar a emissão do certificado.</p><form id="ws-curriculo-feedback" class="dp-feedback-form">${FEEDBACK.map(([q,opts],i)=>`<fieldset><legend>${i+1}. ${esc(q)}</legend>${opts.map(o=>`<label><input type="radio" name="f${i}" value="${esc(o)}" required> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}<fieldset><legend>5. De 1 a 10, que nota você dá a esta formação?</legend><div class="dp-scores">${Array.from({length:10},(_,i)=>`<label><input type="radio" name="nota" value="${i+1}" required> ${i+1}</label>`).join('')}</div></fieldset><button type="submit" class="btn btn-gold">Enviar avaliação ao WS Hub</button></form><p role="alert" id="curriculo-feedback-error" class="feedback warning" hidden></p></section>`;
  }else{
    html+=`<section class="google-review-card"><span class="small-label">Convite opcional</span><h2>Quer deixar sua opinião no Google?</h2><p>Se a formação ajudou você, uma avaliação sincera no Perfil da Empresa no Google ajuda outras pessoas a conhecerem o trabalho.</p><div class="review-actions"><a class="btn btn-gold" href="${esc(reviewLink)}" target="_blank" rel="noopener noreferrer">Avaliar no Google ↗</a><button type="button" class="btn btn-ghost" data-action="skip-review">Ir para o certificado →</button></div></section>
    <section class="finish-card" id="certificado-oficial"><h2>Seu certificado oficial</h2><p>Avaliação registrada. Gere ou reimprima o certificado oficial em PDF.</p><button type="button" class="btn btn-gold" data-action="print-cert">${state.certificadoEmitido?'Reimprimir certificado oficial (PDF)':'Gerar certificado oficial (PDF)'}</button><p role="alert" id="curriculo-cert-error" class="feedback warning" hidden></p></section>`;
  }
  main.innerHTML=html+planLab();
  showMajorFor(null);
}

async function emitOfficial(){
  if(issueBusy)return;issueBusy=true;
  const b=$('[data-action="print-cert"]');if(b){b.disabled=true;b.textContent='Preparando certificado…';}
  try{await window.WSCurriculo.emitirCertificado();toast('Certificado emitido pelo WS Hub.');certificate();}
  catch(err){const out=$('#curriculo-cert-error');if(out){out.hidden=false;out.textContent=err.message||'Não foi possível emitir o certificado.';}if(b){b.disabled=false;b.textContent='Tentar novamente';}}
  finally{issueBusy=false;}
}

async function submitFeedback(ev){
  ev.preventDefault();if(issueBusy)return;
  const form=ev.target,answers=FEEDBACK.map((_,i)=>form.querySelector(`input[name="f${i}"]:checked`)?.value||'');
  const score=Number(form.querySelector('input[name="nota"]:checked')?.value||0);
  if(answers.some(x=>!x)||score<1||score>10){toast('Responda às cinco perguntas da avaliação.');return;}
  issueBusy=true;
  const b=form.querySelector('button[type="submit"]');if(b){b.disabled=true;b.textContent='Enviando avaliação…';}
  try{await window.WSCurriculo.feedback(answers,score);toast('Avaliação registrada.');certificate();}
  catch(err){const out=$('#curriculo-feedback-error');if(out){out.hidden=false;out.textContent=err.message||'Não foi possível registrar a avaliação.';}if(b){b.disabled=false;b.textContent='Tentar novamente';}}
  finally{issueBusy=false;}
}

function render(){
  header();
  const h=location.hash.replace(/^#/,'')||'inicio';
  if(/^modulo-[1-7]$/.test(h)){
    const i=Number(h.split('-')[1])-1;
    if(!allowed(i)){go('inicio',true);return;}
    route=h;renderModule(i);
  }else if(h==='biblioteca'||h==='acervo'){
    route='biblioteca';renderLibrary();
  }else if(h==='certificado'){
    route='certificado';certificate();
  }else{
    route='inicio';hero();
  }
}

function onClick(ev){
  const exitLink=ev.target.closest('a[data-confirm-exit]');
  if(exitLink){ev.preventDefault();askExit(exitLink.href);return;}
  const el=ev.target.closest('button');if(!el||el.disabled)return;
  if(el.id==='ws-exit-cancel'){cancelExit();return;}
  if(el.id==='ws-exit-confirm'){const href=pendingExitHref||'/wshub/';cancelExit();location.href=href;return;}
  if(el.id==='menu-button'){const open=$('#rail').classList.toggle('open');$('#mobile-shade').hidden=!open;el.setAttribute('aria-expanded',String(open));return;}
  if(el.id==='library-top'){go('biblioteca');return;}
  if(el.id==='context-back'){go(previousRoute||'inicio');return;}
  if(el.id==='major-launch'){majorOpen?closeMajor(true):startMajor(majorMode);return;}
  if(el.classList.contains('wma-close')){closeMajor(true);return;}
  if(el.dataset.majorMode){majorMode=el.dataset.majorMode;updateMajorContent();return;}
  if(el.dataset.majorHistory!==undefined){majorHistoryOpen=!majorHistoryOpen;updateMajorContent();return;}
  if(el.dataset.majorCurrent!==undefined){majorSelectedKey=majorActiveKey;majorHistoryOpen=false;majorMode='dica';updateMajorContent();return;}
  if(el.dataset.majorModule!==undefined){
    const cur=Number(majorActiveKey),idx=Number(el.dataset.majorModule);
    if(idx>=0&&idx<cur){majorSelectedKey=idx;majorMode='dica';majorHistoryOpen=false;updateMajorContent();}
    return;
  }
  if(el.dataset.draftAppend!==undefined){appendModuleToDraft(active);return;}
  if(el.dataset.draftCopy!==undefined){copyText(S.draftText||'').then(ok=>toast(ok?'Rascunho copiado.':'Nada para copiar.'));return;}
  if(el.dataset.draftDownload!==undefined){downloadText('rascunho-carreira.txt',S.draftText||'');toast('Rascunho baixado.');return;}
  if(el.dataset.draftClear!==undefined){if(confirm('Limpar todo o rascunho contínuo?')){S.draftText='';save();const a=$('#major-draft-area');if(a)a.value='';toast('Rascunho limpo.');}return;}
  if(el.dataset.openModule!==undefined){go('modulo-'+(Number(el.dataset.openModule)+1));return;}
  if(el.dataset.jumpStep!==undefined){setStage(Number(el.dataset.jumpStep));return;}
  if(el.dataset.library!==undefined){S.activeLibrary=Number(el.dataset.library);save();renderLibrary();scrollToTop();return;}
  if(el.dataset.infografico!==undefined){S.focusGraphic=el.dataset.infografico;S.activeLibrary=2;save();go('biblioteca');return;}
  if(el.dataset.copyPrompt!==undefined){const i=Number(el.dataset.copyPrompt);copyText(C.modules[i]?.prompt.text||'').then(ok=>toast(ok?'Prompt copiado.':'Selecione para copiar.'));return;}
  if(el.dataset.route){go(el.dataset.route);return;}

  const act=el.dataset.action;if(!act)return;
  switch(act){
    case 'copy-prompt':copyText(C.modules[active].prompt.text).then(ok=>toast(ok?'Modelo copiado.':'Selecione para copiar.'));break;
    case 'cv-build':updateResume();break;
    case 'cv-print':printResume();break;
    case 'cv-copy':updateResume();copy(currentResumeText);break;
    case 'headline-build':buildHeadline();break;
    case 'headline-copy':buildHeadline();copy(currentHeadline);break;
    case 'email-build':buildEmail();break;
    case 'email-copy':buildEmail();copy(currentEmailText);break;
    case 'start':start();break;
    case 'open-infographics':S.activeLibrary=2;save();go('biblioteca');break;
    case 'next':progressNext();break;
    case 'previous':setStage(Number(S.stage[active]||0)-1);break;
    case 'demo':S.demoView[active]=el.dataset.view;save();renderModule(active);break;
    case 'guided':{
      const j=Number(el.dataset.question),k=Number(el.dataset.option);
      S.guided[active]??={};S.guided[active][j]=k;
      if(k===R[active].guided[j].answer){
        if(j+1<R[active].guided.length)S.guided['idx-'+active]=j+1;
        if(R[active].guided.every((q,idx)=>Number(S.guided[active][idx])===q.answer))award('guided-'+active,20);
      }
      save();renderModule(active);break;
    }
    case 'next-guided':{
      const cur=Number(S.guided['idx-'+active]||0);
      S.guided['idx-'+active]=Math.min(R[active].guided.length-1,cur+1);
      save();renderModule(active);break;
    }
    case 'reset-guided':
      delete S.guided[active];delete S.guided['idx-'+active];
      save();renderModule(active);break;
    case 'send-lab-draft':
      if($('#taskInput')){S.task[active]=$('#taskInput').value;save();}
      appendModuleToDraft(active);startMajor('rascunho');break;
    case 'complete':completeMission();break;
    case 'skip-review':document.getElementById('certificado-oficial')?.scrollIntoView({behavior:'smooth',block:'start'});break;
    case 'download-prompts':downloadText('Modelos_de_Carreira.txt',window.__IA_ALL_PROMPTS__||'');break;
    case 'print-cert':emitOfficial();break;
  }
}

function onInput(ev){
  if(ev.target.id==='major-draft-area'){S.draftText=ev.target.value;save();return;}
  if(ev.target.id==='taskInput'){
    S.task[active]=ev.target.value;save();
    const st=$('#taskStatus'),c=$$('input[data-check]:checked').length,tot=C.modules[active]?.task.criteria.length||3;
    if(st)st.textContent=`${ev.target.value.trim().length} caracteres · ${c}/${tot} conferências marcadas`;
    const nextBtn=$('[data-action="next"]');
    if(nextBtn)nextBtn.disabled=!(ev.target.value.trim().length>=100&&c===tot);
  }
}

function onChange(ev){
  if(ev.target.matches('input[data-plan]')){S.planDone??=[];const i=Number(ev.target.dataset.plan);S.planDone=S.planDone.filter(x=>x!==i);if(ev.target.checked)S.planDone.push(i);save();ev.target.closest('label').classList.toggle('checked',ev.target.checked);const p=el('planProgress');if(p)p.textContent=`${S.planDone.length} de 7 ações marcadas`;return;}
  if(ev.target.matches('input[data-check]')){
    S.checks[active]=$$('input[data-check]').map(x=>x.checked);save();
    const val=$('#taskInput')?.value.trim()||S.task[active]?.trim()||'';
    const c=S.checks[active].filter(Boolean).length,tot=C.modules[active]?.task.criteria.length||3;
    const st=$('#taskStatus');if(st)st.textContent=`${val.length} caracteres · ${c}/${tot} conferências marcadas`;
    const nextBtn=$('[data-action="next"]');if(nextBtn)nextBtn.disabled=!(val.length>=100&&c===tot);
  }else if(ev.target.matches('input[name^="q"]')){
    S.quiz[active]??={};S.quiz[active][Number(ev.target.name.slice(1))]=Number(ev.target.value);
    delete S.lastGrade[active];if(!S.completed[active])delete S.passed[active];save();
  }
}

document.addEventListener('click',onClick);
document.addEventListener('submit',e=>{if(e.target.id==='ws-curriculo-feedback')submitFeedback(e);});

document.addEventListener('input',onInput);
document.addEventListener('change',onChange);
$('#mobile-shade')?.addEventListener('click',closeMenu);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&majorOpen)closeMajor(true);});
document.addEventListener('click',e=>{if(majorOpen&&!$('#ws-major-aluno')?.contains(e.target))closeMajor(true);},true);
window.addEventListener('hashchange',()=>{if(bootReady){render();scrollToTop();}});
if($('#year'))$('#year').textContent=String(new Date().getFullYear());

function hashUser(v){let h=2166136261;for(const c of String(v||'')){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(36);}

main.innerHTML='<section class="resource-head"><h1>Verificando sua inscrição…</h1><p>Conectando ao WS Hub para recuperar seu progresso.</p></section>';
(window.WSCurriculo?.ready||Promise.reject(Error('Integração de acesso indisponível.'))).then(({student})=>{
  KEY='wshub:curriculo-e-midias-digitais:v3:'+window.WSCurriculo.slug+':'+hashUser(String(student.email||student.id||student.nome||'aluno').trim().toLowerCase());
  try{S={...fresh(),...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch(_){S=fresh();}
  S.completed={};
  for(const idx of student.aulasConcluidas||[]){
    const i=Number(idx);
    if(Number.isInteger(i)&&i>=0&&i<TOTAL){
      S.completed[i]=true;S.passed[i]=true;S.maxStage[i]=4;
      for(const [label,pts] of [['guided',20],['lab',40],['quiz',40],['complete',50]])S.xpAwards[label+'-'+i]=pts;
    }
  }
  save();bootReady=true;render();
}).catch(err=>{
  main.innerHTML='<section class="resource-head"><h1>Não foi possível abrir sua formação</h1><p id="curriculo-boot-error"></p><a class="btn btn-gold" href="/wshub/aluno/?ref=curriculo-e-midias-digitais">Voltar ao portal do aluno</a></section>';
  const out=$('#curriculo-boot-error');if(out)out.textContent=err.message||'Não foi possível confirmar sua inscrição.';
});
})();