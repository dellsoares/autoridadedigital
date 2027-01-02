/* WS Hub · Autoridade Digital na Comunicação Política · versão 5.1.0. Conteúdo e fluxo pedagógico preservados; horários do laboratório alinhados ao cronograma oficial. */

(()=>{'use strict';const d=window.WSHUB_POLITICA_DADOS;const $=s=>document.querySelector(s),icon=n=>`<svg class="icon" aria-hidden="true"><use href="#icon-${n}"></use></svg>`;
const wsV39=window.WSHUB_POLITICA_V39;const B=d.blocks,keys=['inicio','rede','posicionamento','conteudo','gestao','cronograma','biblioteca','fontes','final','experiencias','lab-01','lab-02','lab-03','lab-04'];const titleMap={inicio:'Visão geral',rede:'A política mudou de endereço',posicionamento:'Identidade e percepção',conteudo:'Conteúdo com propósito',gestao:'Gestão e confiança',cronograma:'Roteiro dos dois dias',biblioteca:'Kit de ferramentas',fontes:'Fontes e referências',final:'Laboratório de contingências',experiencias:'Experiências complementares','lab-01':'Diagnóstico digital','lab-02':'Mensuração digital','lab-03':'Auditoria de redes sociais','lab-04':'Gestão de gabinete'};
const STORAGE='wshub:politica:aluno:v39';const MASTER_STORAGE='wshub:politica:master-review:v38';let masterView=false,reviewOpen=false,masterNotes={};try{masterNotes=JSON.parse(localStorage.getItem(MASTER_STORAGE)||'{}')||{}}catch(_){};const OLD_STORAGE='wshub:politica:preview:v38-migrated-not-used';let st={started:false,unlocked:0,visited:{},answered:{},screens:{},tab:'modelos',micro:{},notes:{},checklist:{},editorial:{},reviews:{}};try{st={...st,...JSON.parse(localStorage.getItem(STORAGE)||localStorage.getItem(OLD_STORAGE)||'{}')};st.micro=st.micro||{};st.notes=st.notes||{};st.checklist=st.checklist||{};st.editorial=st.editorial||{}}catch(_){}
st.reviews=st.reviews||{};st.viral=st.viral||{idx:0,answers:{},shown:{}};
st.subpages=st.subpages||{};st.maxSubpages=st.maxSubpages||{};st.maxScreens=st.maxScreens||{};
st.majorSeen=st.majorSeen||{};st.majorAnnounced=!!st.majorAnnounced;
let current='inicio',previewMinutes=0,masterPreview=false,masterPreviewMode='student',majorOpen=false,majorActiveKey='',majorSelectedKey='',majorHistoryOpen=false,majorMode='dica',majorDraftText='',toastTimeout;
const tokenForDraft=(()=>{try{return sessionStorage.getItem('wshub:curso:autoridade-digital:token')||localStorage.getItem('wshub:aluno:autoridade-digital:token')||''}catch(_){return ''}})();
const draftHash=(v)=>{let h=2166136261;for(const c of String(v)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
const draftOwner=tokenForDraft?draftHash(tokenForDraft):((window.parent!==window||window.opener)?'master-preview':'local-preview');
const MAJOR_DRAFT_KEY='wshub:politica:rascunho:v1:'+draftOwner;
try{majorDraftText=localStorage.getItem(MAJOR_DRAFT_KEY)||''}catch(_){}
const ANALOGIAS=window.WSHUB_POLITICA_ANALOGIAS||{};
let clockState={durationMs:1200000,remainingMs:1200000,running:false,deadline:null};
try{clockState={...clockState,...JSON.parse(localStorage.getItem('wshub:politica:master-clock:v1')||'{}')}}catch(_){}
let clockTickHandle=null;
// A revisão livre MASTER nunca desbloqueia atividades da simulação do aluno.
const PREVIEW_STUDENT_STORAGE='wshub:politica:master-student-preview:v1';
const PROFILE_FIELDS=['started','unlocked','visited','answered','screens','subpages','maxSubpages','maxScreens','micro','viral','notes','checklist','editorial','reviews','tab','caseReveal','majorSeen','majorAnnounced','welcomeSeen','labNotices'];
function emptyProfile(){return {started:false,unlocked:0,visited:{},answered:{},screens:{},subpages:{},maxSubpages:{},maxScreens:{},micro:{},viral:{idx:0,answers:{},shown:{}},notes:{},checklist:{},editorial:{},reviews:{},tab:'modelos',caseReveal:false,majorSeen:{},majorAnnounced:false,welcomeSeen:false,labNotices:{}}}
function profileSnapshot(){const v={};for(const k of PROFILE_FIELDS){if(st[k]!==undefined)v[k]=JSON.parse(JSON.stringify(st[k]))}return v}
function restoreProfile(p){const v={...emptyProfile(),...(p||{})};for(const k of PROFILE_FIELDS)st[k]=JSON.parse(JSON.stringify(v[k]));}
st.masterProgress=st.masterProgress||profileSnapshot();
st.studentProgress=st.studentProgress||emptyProfile();
restoreProfile(st.studentProgress);
const loadPreviewStudent=()=>{try{return {...emptyProfile(),...(JSON.parse(localStorage.getItem(PREVIEW_STUDENT_STORAGE)||'{}')||{})}}catch(_){return emptyProfile()}};
const save=()=>{const snap=profileSnapshot();try{if(masterPreview&&!masterView){localStorage.setItem(PREVIEW_STUDENT_STORAGE,JSON.stringify(snap));return;}st[masterView?'masterProgress':'studentProgress']=snap;localStorage.setItem(STORAGE,JSON.stringify(st))}catch(_){}};
function switchMode(){save();masterView=!masterView;restoreProfile(masterPreview?(masterView?st.masterProgress:loadPreviewStudent()):st[masterView?'masterProgress':'studentProgress']);current='inicio';majorOpen=false;reviewOpen=false;save();window.location.hash='#inicio';render();window.scrollTo(0,0);}

function saveMasterNotes(){try{localStorage.setItem(MASTER_STORAGE,JSON.stringify(masterNotes))}catch(_){}}
function masterReviewKey(){const b=B.find(x=>x.id===current);return b?`${b.id}:etapa-${Number(st.screens[b.id]||0)+1}:tela-${Number(st.subpages[microKey(b,Number(st.screens[b.id]||0))]||0)+1}`:current==='biblioteca'?`biblioteca:${st.tab||'modelos'}`:current;}
function masterReviewLabel(){const b=B.find(x=>x.id===current);if(!b)return titleMap[current]||current;const n=Number(st.screens[b.id]||0);return `Bloco ${B.indexOf(b)+1} · ${n<b.lessons.length?'Etapa '+(n+1)+' · Tela '+(Number(st.subpages[microKey(b,n)]||0)+1)+' — '+b.lessons[n].title:'Checkpoint'};` .replace(/;$/,'');}
function updateMasterReview(){const toggle=$('#masterToggle');if(!toggle)return;toggle.textContent=masterView?'🔓 MASTER · LIVRE (REVISÃO)':'👤 Visão do aluno';$('#masterToolbar').hidden=!masterView;$('#masterReviewPanel').hidden=!masterView||!reviewOpen;
 if(!masterView||!reviewOpen)return;const key=masterReviewKey(),rec=masterNotes[key]||{};$('#masterReviewContext').textContent=masterReviewLabel();$('#masterReviewText').value=rec.note||'';
 document.querySelectorAll('[data-master-status]').forEach(x=>x.classList.toggle('selected',x.dataset.masterStatus===rec.status));
 const all=Object.values(masterNotes),approved=all.filter(x=>x.status==='aprovado').length,fix=all.filter(x=>x.status==='ajustar').length;$('#masterReviewSummary').textContent=`${approved} telas aprovadas · ${fix} marcadas para ajuste · ${Object.keys(masterNotes).length} itens registrados`;}
function masterNextScreen(){
 const b=B.find(x=>x.id===current);
 if(b){advanceCourse(1);return}
 const order=['inicio',...B.map(x=>x.id),'final','biblioteca','cronograma','fontes'];
 const i=order.indexOf(current);navigate(order[(i+1)%order.length]);
}
function exportMasterReview(){const lines=['REVISÃO DA PRÉVIA DO CURSO — MASTER (TESTE)','Autoridade Digital na Comunicação Política','Data da exportação: '+new Date().toLocaleString('pt-BR'),'Arquivo local: V3.9 MASTER — não representa credenciais reais',''];
 const entries=Object.entries(masterNotes).filter(([,v])=>v.status||v.note?.trim());entries.sort(([a],[b])=>a.localeCompare(b,'pt-BR'));
 for(const [k,v] of entries){lines.push('SEÇÃO: '+k,'STATUS: '+(v.status||'sem avaliação'),'OBSERVAÇÕES: '+(v.note?.trim()||'(nenhuma)'),'');}
 if(!entries.length)lines.push('Ainda não há observações registradas.');
 downloadPlain(lines.join('\n'),'REVISAO_MASTER_WS_HUB_V3_8.txt','text/plain;charset=utf-8');toast('Relatório de revisão exportado.');}
function toast(t){const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.hidden=true,3500)}
function progress(){return B.reduce((n,b)=>n+(st.visited[b.id]?.length||0),0)}
function navigate(k){
 window.WSHUB_LAB_UI?.remember(current,k);
 closeMajor(false);closeMobileMenu();
 current=keys.includes(k)?k:'inicio';window.location.hash='#'+current;
 render();window.scrollTo(0,0);
}
function nav(){const map=[['inicio','Mapa geral'],...B.map((b,i)=>[b.id,'Bloco '+(i+1)]),['final','Encerramento']];$('#navigation').innerHTML=map.map(([id,label])=>{let b=B.find(x=>x.id===id),index=B.indexOf(b);return `<button type="button" class="navbtn ${current===id?'active':''}" data-nav="${id}"><span class="num">${b?index+1:id==='final'?'5':'⌂'}</span><span>${label}<small>${titleMap[id]}</small></span></button>`}).join('');$('#othernav').innerHTML=[['cronograma','Cronograma'],['biblioteca','Ferramentas e modelos'],['experiencias','Experiências complementares'],['fontes','Referências verificadas']].map(([id,label])=>`<button type="button" class="navbtn ${current===id?'active':''}" data-nav="${id}"><span class="num">↗</span><span>${label}</span></button>`).join('');$('#live').classList.toggle('started',true);$('#liveLabel').textContent=masterView?'Prévia MASTER · leitura livre':'Acesso conforme calendário';const done=masterView?B.length:B.filter(b=>!!st.answered[b.id]).length,pct=Math.round(done/B.length*100);if($('#side-percent'))$('#side-percent').textContent=pct+'%';if($('#side-count'))$('#side-count').textContent=done+' de '+B.length+' checkpoints';if($('#side-bar'))$('#side-bar').style.width=pct+'%';}

function hero(){return `<div class="hero"><div class="heroText"><div class="eyebrow">Formação presencial · WS Hub</div><h1>Autoridade digital na <em>comunicação política</em></h1><p>Uma imersão para assessorias que querem tornar a atuação política visível, compreendida e reconhecida no ambiente digital.</p><div class="chips"><span class="chip">${icon('clock')} 15 horas</span><span class="chip">${icon('network')} 4 blocos</span><span class="chip">${icon('shield')} Contingências reais ao final</span></div></div><img class="hero-visual" src="assets/visuais/ilustracao-01.webp" width="480" height="360" alt="Ilustração de comunicação pública, documentos e conexões digitais" fetchpriority="high"></div>`}
function home(){const done=masterView?B.length:Object.keys(st.answered).length,microDone=masterView?19:Object.keys(st.micro||{}).filter(k=>st.micro[k]).length,parts=B.map((b,i)=>`<article class="blockcard"><span class="watermark">0${i+1}</span><div class="meta">${b.day} · ${b.time}</div><h3>${b.title}</h3><p>${b.subtitle}</p><button type="button" data-nav="${b.id}" class="action small">${st.answered[b.id]?'Revisar conteúdo':'Entrar no bloco'}</button></article>`).join('');return `${hero()}${masterView?`<div class="panel" style="margin:17px 0;border-color:#b98d44;background:#112b46"><div class="minihead" style="color:#f6cd7a">PRÉVIA ADMINISTRATIVA · MASTER</div><h3>Visualização integral da formação</h3><p>Você está visualizando o curso pelo MASTER do WS Hub. Todas as etapas, materiais e atividades estão disponíveis para revisão. Esta prévia não altera o progresso dos participantes.</p></div>`:''}<div class="ribbon"><article><strong>01 · Ser encontrado</strong><span>Existir além do feed: fontes, busca e documentação pública.</span></article><article><strong>02 · Ser compreendido</strong><span>Explicar ações e decisões com contexto e evidências.</span></article><article><strong>03 · Ser reconhecido</strong><span>Coerência entre atuação pública e percepção externa.</span></article></div><div class="two"><div class="panel"><div class="minihead">Acesso à formação</div><h3>Liberação programada pelo WS Hub</h3><p>O acesso ao conteúdo segue a modalidade presencial, a aprovação da inscrição e as datas configuradas na área de inscrições do WS Hub. A abertura e o encerramento ocorrem automaticamente, sem comando manual do instrutor.</p><div class="timerbar"><strong>Importante:</strong> a janela de acesso é administrada no painel de inscrições. O curso não simula nem altera essa liberação localmente.</div></div><div class="panel soft"><div class="minihead">Passaporte profissional</div><h3>Quatro competências, quatro conquistas</h3><div class="timeline">${B.map((b,i)=>`<article><span><strong>${st.answered[b.id]||masterView?'✓':'○'} ${b.medal}</strong><br><small>Checkpoint do bloco ${i+1}</small></span><span style="color:${st.answered[b.id]||masterView?'#93e0c3':'#cbd8e5'}">${st.answered[b.id]||masterView?'Conquistado':'Pendente'}</span></article>`).join('')}</div><p style="font-size:11px;margin-top:15px">Conquistas registram ações de aprendizagem. Não representam avaliação de políticos nem aprovação pública.</p></div></div><div class="sectionHeading"><div><div class="eyebrow">Programa completo</div><h2>Uma jornada de decisões, não de rolagem infinita</h2></div></div><div class="gridblocks">${parts}</div><div class="pending" style="margin-top:17px"><h3>Laboratório final · 2 horas · caso real documentado</h3><p>A bancada de análise combina situações fictícias e documentos reais. O material já inclui publicações reais, casos documentados e simulações fictícias para treino.</p><button class="action secondary small" data-nav="final">Ver estrutura do laboratório</button></div><div class="ws-v39-note"><strong>Novidade V3.9:</strong> oficina de indicação para Instagram, cinco casos de repercussão e planilha de acompanhamento do mandato. A revisão MASTER dispensa travas de tempo, avanço e checkpoints — neste acesso de revisão.</div><div class="wb-home"><strong>Acervo aplicável · V3.9</strong><p>Registre o aprendizado nos exercícios e organize até quatro semanas de pautas verificáveis.</p><button type="button" class="action small" data-open-workbook="1">Abrir meu caderno de exercícios</button></div>`}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function rich(text,lesson){
 let value=esc(text),hits=0;
 const terms=[...(lesson?.highlights||[])].filter(x=>String(x).trim().length>3).sort((a,b)=>b.length-a.length);
 for(const term of terms){if(hits>=3)break;
  const needle=esc(term),position=value.toLocaleLowerCase('pt-BR').indexOf(needle.toLocaleLowerCase('pt-BR'));
  if(position<0)continue;
  const match=value.slice(position,position+needle.length);
  // Evita negritar dentro de uma tag já inserida.
  if(value.slice(Math.max(0,position-24),position).includes('<strong'))continue;
  value=value.slice(0,position)+'<strong class="keyphrase">'+match+'</strong>'+value.slice(position+needle.length);hits++;
 }
 if(lesson?.forceBoldSources){value=value.replace(/\bfontes\b/gi,m=>'<strong class="keyphrase">'+m+'</strong>')}return value;
}


function extraDownload(kind){const file=wsV39.downloads[kind];if(!file)return;const a=document.createElement('a');a.href=file.href;a.download=file.name;a.rel='noopener';document.body.append(a);a.click();a.remove();toast('Material baixado.');}
function viralLesson(){const cases=wsV39.cases;st.viral=st.viral||{idx:0,answers:{},shown:{}};const n=Math.min(Math.max(0,st.viral.idx||0),cases.length-1);const c=cases[n],a=(st.viral.answers||{})[n]||{},revealed=!!st.viral.shown?.[n];const rText=['Responder publicamente','Apurar e reavaliar antes de publicar','Monitorar sem amplificar'];const labels=['A','B','C'];
return `<section class="viralbox" aria-label="Laboratório de repercussão simulada"><span class="viral-kicker">LABORATÓRIO · 5 situações fictícias · sem pontuação</span><h3>Viralizou. E agora?</h3><div class="viral-progress">${cases.map((x,i)=>`<i class="${i<n?'past':i===n?'now':''}"></i>`).join('')}</div><div class="viral-flex"><div class="viral-photo" role="img" aria-label="Publicação fictícia simulada: ${esc(c.brief)}" data-kind="${c.imageKind}"><div class="viral-user"><span class="viral-dot">●</span>@perfil_simulado · sem pessoa real</div><span class="viral-fake">PUBLICAÇÃO SIMULADA · CASO 0${n+1}</span><strong>${esc(c.brief)}</strong><small>${esc(c.post)}</small><span class="viral-stamp">SIMULAÇÃO</span></div><div><span class="viral-kicker">CENÁRIO 0${n+1} DE 05</span><h4>${esc(c.title)}</h4><p>${esc(c.story)}</p><b>Você responderia? Por quê?</b><div class="viral-options">${rText.map((txt,i)=>`<button type="button" data-viral-choice="${i}" aria-pressed="${a.choice===i?'true':'false'}">${labels[i]}. ${txt}</button>`).join('')}</div><label for="viral-rationale">Escreva a justificativa da decisão (para comparar depois):</label><textarea class="viral-why" id="viral-rationale" placeholder="Quais fatos você verificaria? O que poderia melhorar ou piorar com uma resposta?">${esc(a.why||'')}</textarea><div class="viral-cta">${!revealed?`<button type="button" data-viral-show="1" ${a.choice===undefined?'disabled':''}>Conferir orientação →</button>`:`<button type="button" data-viral-next="1">${n===cases.length-1?'Recomeçar cinco casos':'Próxima situação →'}</button>`}${masterView?'<button type="button" data-viral-show="1">🔓 Ver orientação (MASTER)</button>':''}</div>${revealed?`<div class="viral-result"><strong>Orientação mais recomendada</strong><p>${esc(c.opinion)}</p><p>${esc(c.answers[c.correct].text)}</p><p>${esc(c.lesson)}</p><small>A indicação é editorial e depende da situação real. Sua justificativa foi preservada nesta prévia.</small></div>`:''}</div></div><div class="viral-footnote">A situação e o post ilustrado são fictícios. Atividade adaptada do quiz “Viralizou. E agora?”, fornecido para o curso. Não gera notas ou ranking.</div><div class="ws-v39-downloads"><button type="button" data-download-extra="guia">⬇ Guia: quando responder, avaliar ou não ampliar (PDF)</button><button type="button" data-download-extra="quiz">⬇ Quiz complementar — 7 casos (HTML)</button></div></section>`;
}

function microKey(b,n){return b.id+':'+n}
function deepStudy(b,l,n){
 const key=microKey(b,n),done=!!st.micro[key],note=st.notes[key]||'',question=l.micro;
 const picture=B.indexOf(b);
 return `<div class="study-full">
  <div class="study-heading"><div class="eyebrow">Aprofundamento · material de consulta</div><h3>Entenda, compare e decida</h3><p>O texto abaixo desenvolve o tema do encontro. Para a aplicação ao vivo, acompanhe a orientação do instrutor e registre uma decisão sua.</p></div>
  <div class="study-text">${l.deep.map((p,i)=>`<p>${rich(p,l)}</p>`).join('')}</div>
  <div class="worked"><span class="small-label">Exemplo resolvido · situação hipotética</span><p>${rich(l.worked,l)}</p></div>
  <div class="study-steps"><h4>${icon('list')} Procedimento aplicável à assessoria</h4><ol>${l.steps.map(x=>`<li>${rich(x,l)}</li>`).join('')}</ol></div>
  ${b.id==='rede'&&n===0?`<div class="ws-v39-note"><strong>Exercício prático:</strong> a indicação nº 132/2026 é inteiramente fictícia. Produza um card + legenda; compare com a solução demonstrada acima. <b>O que ainda depende da Prefeitura?</b></div>`:''}
  ${b.id==='rede'&&n===1?viralLesson():''}
  ${b.id==='rede'&&n===2?`<div class="ws-v39-note"><strong>Levantamento no SIGLA:</strong> salve cada página pública com <b>Ctrl+S</b>, peça à IA a organização inicial e confira os dados com as fontes originais. <a href="https://cmop.mg.gov.br/" target="_blank" rel="noopener noreferrer">Abrir portal oficial da Câmara</a>. O passo a passo completo está no material de apoio.</div><div class="ws-v39-downloads"><button type="button" data-download-extra="planilha">⬇ Baixar planilha de ações do mandato (.xlsx)</button></div>`:''}
  ${Number.isInteger(l.promptRef)?`<aside class="major-prompt" aria-label="Prompt sugerido pelo Major H">
   <div class="major-prompt-title"><span class="major-symbol"><img src="assets/major-h/major-h-avatar-160.webp" alt="Major H" loading="lazy" width="43" height="43" onerror="this.hidden=true"></span><div><span class="small-label">Major H · Dica aplicada desta etapa</span><h4>${esc(d.prompts[l.promptRef].name)}</h4></div></div>
   <p>Um <strong>modelo de prompt pronto para adaptar</strong> à sua situação. Use somente informações públicas e faça <strong>conferência humana</strong> antes de qualquer publicação.</p>
   <details ${l.promptRequired?'open':''}><summary>Ver o prompt completo e o exemplo de uso</summary><pre>${esc(d.prompts[l.promptRef].text)}</pre></details>
   <div class="major-actions"><button type="button" class="action small" data-copy-prompt="${l.promptRef}">Copiar prompt</button><button type="button" class="action secondary small" data-open-prompt="${l.promptRef}">Abrir modelo</button><button type="button" class="action ghost small" data-open-library="prompts">Ver biblioteca para download →</button></div>
  </aside>`:''}
  <div class="study-decision"><div class="small-label">Decisão de campo · 1 por etapa</div><h4>${esc(question.q)}</h4>
   <div class="study-choices">${question.options.map((v,j)=>`<button type="button" data-micro="${j}" class="${done&&question.correct===j?'chosen':''}" ${done?'disabled':''}>${String.fromCharCode(65+j)}. ${esc(v)}</button>`).join('')}</div>
   <div class="study-result" role="status" aria-live="polite">${done?'✓ Decisão registrada. '+esc(question.explain):'Escolha a resposta mais adequada e confira a fundamentação antes de avançar.'}</div>
  </div>
  <div class="study-takeaway"><strong>${icon('check')} A ideia para levar</strong><p>${rich(l.takeaway,l)}</p></div>
  <div class="study-notes"><label for="study-note">Meu registro de aplicação (opcional)</label><p>Como essa ideia poderia qualificar uma tarefa real da sua equipe? Não anote dados sigilosos ou pessoais.</p><textarea id="study-note" data-note="${key}" rows="3" placeholder="Escreva uma decisão, uma dúvida ou uma ação que você poderia aplicar na rotina…">${esc(note)}</textarea><small>Registrado somente neste navegador nesta prévia, não no WS Hub.</small></div>
 </div>`;
}
function lessonCards(l){const arr=[['Conceito','file',l.concept],['Por que importa','target',l.why],['Fundamento e evidência','search',l.proof],['Aplicação prática','edit',l.do],['Limites','shield',l.limit]];return `<div class="case"><strong>Cena de trabalho · exemplo didático</strong><p>${rich(l.scene,l)}</p></div><div class="lesson-grid">${arr.map(([t,ic,tx],i)=>`<article class="lesson-item ${i===3?'full':''}"><h4>${icon(ic)} ${t}</h4><p>${rich(tx,l)}</p></article>`).join('')}</div>`}
function wendellAnalogyCard(b,n){
 const x=ANALOGIAS[`${b.id}:${n}`];if(!x)return '';
 return `<aside class="wendell-analogy" aria-label="Analogia visual de Wendell Soares"><div class="wendell-analogy-copy"><span class="small-label">ANALOGIA DO WENDELL · ${esc(x.title)}</span><p>${esc(x.intro)}</p><ul>${x.points.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></div><figure><img src="assets/analogias/${esc(x.image)}" alt="Ilustração de Wendell Soares para a analogia: ${esc(x.title)}" width="170" height="190" loading="lazy" decoding="async"></figure></aside>`;
}

// V3.7 — Da técnica à prática no gabinete (até 2 min da síntese já prevista; sem carga horária extra).
const transferenciaGabinete = [
 {etapa:'01 · Ser encontrado',titulo:'Mostre o problema pelos olhos de quem está fora',
  situacao:'O parlamentar acredita que já é facilmente encontrado e que sua atuação está clara.',
  acao:'Peça que ele busque o próprio nome como um cidadão que ainda não o conhece. Cronometre 30 segundos: a informação essencial aparece com fonte e contexto?',
  frase:'“Antes de ampliar as publicações, podemos conferir o que uma pessoa encontra quando procura seu trabalho?”'},
 {etapa:'02 · Ser compreendido',titulo:'Troque a mudança definitiva por um teste pequeno',
  situacao:'Há resistência a alterar estilo, temas ou rotina do gabinete.',
  acao:'Proponha uma experiência de 14 dias com UMA abordagem diferente, um objetivo definido e indicadores pertinentes. Compare o aprendizado, não apenas curtidas.',
  frase:'“Não precisamos mudar tudo. Podemos testar duas semanas e decidir com base no que aprendermos.”'},
 {etapa:'03 · Publicar com propósito',titulo:'Apresente duas soluções, não apenas uma crítica',
  situacao:'O vereador pediu uma publicação centrada em número de requerimento ou em autopromoção.',
  acao:'Prepare lado a lado o texto solicitado e uma versão voltada à dúvida do cidadão. Preserve os mesmos fatos e deixe o protocolo como referência, não como manchete.',
  frase:'“Qual dessas duas versões ajuda melhor o morador a entender o problema, a providência e o próximo passo?”'},
 {etapa:'04 · Gestão e confiança',titulo:'Combine o processo antes da crise',
  situacao:'Notas e esclarecimentos travam porque ninguém definiu quem verifica e quem aprova.',
  acao:'Proponha um acordo de uma página: responsáveis pela checagem, aprovação, contato de urgência e regras para divulgar apenas o que foi confirmado.',
  frase:'“Se a imprensa ligar hoje, quem verifica, quem responde e quanto tempo temos para dar um retorno responsável?”'}
];
function gabineteTransferencia(b,i){
 const x=transferenciaGabinete[i];if(!x)return '';
 return `<section class="gabinete-transfer" aria-label="Da técnica à prática no gabinete">
 <div class="gabinete-tag">FECHAMENTO DO BLOCO · aplicação rápida no gabinete</div>
 <h3>Da técnica à prática no gabinete</h3><p class="gabinete-sub">Como apresentar ao parlamentar a importância de aplicar o que você aprendeu.</p>
 <strong class="gabinete-title">${x.etapa} · ${x.titulo}</strong>
 <div class="gabinete-cols"><p><b>Situação:</b> ${x.situacao}</p><p><b>Uma ação possível:</b> ${x.acao}</p></div>
 <p class="gabinete-frase"><b>Como apresentar:</b> “${x.frase.slice(1,-1)}”</p>
 <div class="gabinete-foot">Síntese final da etapa · sem atividade adicional ou ampliação das 15 horas.</div>
 </section>`;
}
// V4.0: uma tela por vez. O avanço libera a próxima tela e só depois o exercício.
const stageNames=['Situação e conceito','Por que importa','Aplicação no gabinete','Aprofundamento','Oficina aplicada','Decisão de campo','Da técnica à prática'];
function stageId(b,n){return microKey(b,n)}
function stageCount(b,n){return n===b.lessons.length-1?7:6}
function stageNumber(b,n){return Math.max(0,Math.min(Number(st.subpages[stageId(b,n)]||0),stageCount(b,n)-1))}
function lessonStage(b,l,n,step){
 const id=stageId(b,n),done=!!st.micro[id],note=st.notes[id]||'',q=l.micro;
 if(step===0)return `<div class="stage-slim"><figure class="lesson-illustration art-block-${B.indexOf(b)}"><div><span>BLOCO ${String(B.indexOf(b)+1).padStart(2,'0')}</span><strong>${esc(l.title)}</strong></div></figure>
 <div class="case"><strong>Cena de trabalho · exemplo didático</strong><p>${rich(l.scene,l)}</p></div>
 <article class="lesson-item"><h4>${icon('file')} Conceito central</h4><p>${rich(l.concept,l)}</p></article>${wendellAnalogyCard(b,n)}</div>`;
 if(step===1)return `<div class="stage-slim"><div class="lesson-grid"><article class="lesson-item"><h4>${icon('target')} Por que importa</h4><p>${rich(l.why,l)}</p></article><article class="lesson-item"><h4>${icon('search')} Fundamento e evidência</h4><p>${rich(l.proof,l)}</p></article></div></div>`;
 if(step===2)return `<div class="stage-slim"><div class="lesson-grid"><article class="lesson-item"><h4>${icon('edit')} Aplicação prática</h4><p>${rich(l.do,l)}</p></article><article class="lesson-item"><h4>${icon('shield')} Limites e cuidados</h4><p>${rich(l.limit,l)}</p></article></div></div>`;
 if(step===3)return `<div class="stage-slim"><div class="study-heading"><h3>Entenda, compare e decida</h3><p>Aprofunde os critérios antes de aplicar ao trabalho parlamentar.</p></div><div class="study-text">${l.deep.map(p=>`<p>${rich(p,l)}</p>`).join('')}</div><div class="worked"><span class="small-label">Exemplo resolvido · situação hipotética</span><p>${rich(l.worked,l)}</p></div></div>`;
 if(step===4)return `<div class="stage-slim"><div class="study-steps"><h4>${icon('list')} Procedimento aplicável à assessoria</h4><ol>${l.steps.map(x=>`<li>${rich(x,l)}</li>`).join('')}</ol></div>
 ${b.id==='rede'&&n===0?`<div class="ws-v39-note"><strong>Exercício prático:</strong> a indicação nº 132/2026 é inteiramente fictícia. Produza um card + legenda; compare com a solução demonstrada acima. <b>O que ainda depende da Prefeitura?</b></div>`:''}
 ${b.id==='rede'&&n===1?viralLesson():''}
 ${b.id==='rede'&&n===2?`<div class="ws-v39-note"><strong>Levantamento no SIGLA:</strong> salve cada página pública com <b>Ctrl+S</b>, peça à IA a organização inicial e confira os dados com as fontes originais. <a href="https://cmop.mg.gov.br/" target="_blank" rel="noopener noreferrer">Abrir portal oficial da Câmara</a>.</div><div class="ws-v39-downloads"><button type="button" data-download-extra="planilha">⬇ Baixar planilha de ações do mandato (.xlsx)</button></div>`:''}
 ${b.id==='conteudo'&&n===b.lessons.length-1?`<div class="review-tools" style="margin-top:18px"><div><h4>Estudos reais para leitura crítica</h4><p><strong>Sucesso, datas comemorativas e pedidos do gabinete.</strong> Compare conteúdos reais e proponha melhorias sem confundir solicitações e resultados.</p></div><button class="action" type="button" data-open-posts="1">Abrir publicações reais</button></div><div class="review-tools" style="margin-top:16px"><div><h4>Atividade complementar · análise de publicações</h4><p>Dois exemplos fictícios para conferir estágio, fonte e utilidade antes de publicar.</p></div><div class="review-tools-actions"><button type="button" data-nav="final">Abrir bancada de análise</button></div></div>`:''}
 <p class="stage-hint">${Number.isInteger(l.promptRef)&&!st.majorSeen[b.id+':'+n+':prompt']?'O Major H tem uma dica e um prompt para esta oficina. Toque no avatar circular para consultar.':'Confira as fontes e os procedimentos antes de avançar.'}</p></div>`;
 if(step===5)return `<div class="stage-slim"><div class="study-decision"><div class="small-label">Decisão de campo · exercício desta etapa</div><h4>${esc(q.q)}</h4><div class="study-choices">${q.options.map((v,j)=>`<button type="button" data-micro="${j}" class="${done&&q.correct===j?'chosen':''}" ${done?'disabled':''}>${String.fromCharCode(65+j)}. ${esc(v)}</button>`).join('')}</div><div class="study-result" role="status" aria-live="polite">${done?'✓ Decisão registrada. '+esc(q.explain):'Escolha a resposta mais adequada e confira a fundamentação antes de avançar.'}</div></div>
 <div class="study-takeaway"><strong>${icon('check')} A ideia para levar</strong><p>${rich(l.takeaway,l)}</p></div><div class="study-notes"><label for="study-note">Meu registro de aplicação (opcional)</label><p>Como aplicar esta ideia no gabinete? Não anote dados sigilosos ou pessoais.</p><textarea id="study-note" data-note="${id}" rows="3" placeholder="Uma decisão, uma dúvida ou uma próxima ação…">${esc(note)}</textarea></div></div>`;
 return `<div class="stage-slim">${gabineteTransferencia(b,B.indexOf(b))}</div>`;
}
function advanceCourse(direction){
 const b=B.find(x=>x.id===current);if(!b)return;
 const n=Math.max(0,Math.min(Number(st.screens[b.id]||0),b.lessons.length));
 if(n===b.lessons.length){if(direction<0){st.screens[b.id]=n-1;st.subpages[stageId(b,n-1)]=stageCount(b,n-1)-1;save();render()}else navigate('inicio');window.scrollTo(0,0);return}
 const id=stageId(b,n),step=stageNumber(b,n),last=stageCount(b,n)-1;
 if(direction<0){
  if(step>0)st.subpages[id]=step-1;
  else if(n>0){st.screens[b.id]=n-1;st.subpages[stageId(b,n-1)]=stageCount(b,n-1)-1}
  else{navigate('inicio');return}
 }else if(step<last){
  
  
  st.subpages[id]=step+1;
  st.maxSubpages[id]=Math.max(st.maxSubpages[id]||0,step+1);
 }else{
  
  if(!st.visited[b.id])st.visited[b.id]=[];
  if(!st.visited[b.id].includes(n))st.visited[b.id].push(n);
  st.screens[b.id]=n+1;
  st.maxScreens[b.id]=Math.max(st.maxScreens[b.id]||0,n+1);
 }
 closeMajor(false);save();render();window.scrollTo(0,0);
 if(direction>0&&step===last)window.WSHUB_LAB_UI?.notice(b.id,n,st,save,navigate);
}
function moduleView(){
 const b=B.find(x=>x.id===current),i=B.indexOf(b),n=Math.max(0,Math.min(Number(st.screens[b.id]||0),b.lessons.length)),isQuiz=n===b.lessons.length;
 const l=isQuiz?null:b.lessons[n],step=isQuiz?0:stageNumber(b,n),total=isQuiz?1:stageCount(b,n);
 const maxAllowed=b.lessons.length;
 const navSteps=b.lessons.map((_,j)=>`<button type="button" title="Etapa ${j+1}" data-screen="${j}" class="${n===j?'active':''}" >${j+1}</button>`).join('');
 return `<div class="eyebrow">${b.day} · ${b.time} · Bloco ${i+1}/4</div><div class="sectionHeading"><div><h2 style="font-size:clamp(25px,3.6vw,42px)">${esc(b.title)}</h2></div></div>
 <div class="panel stage-panel"><div class="stage-toolbar"><div class="stage-intro"><span class="stage-eyebrow">${isQuiz?'Checkpoint':'ETAPA '+String(n+1).padStart(2,'0')+' DE '+b.lessons.length}</span><span class="stage-status">${st.answered[b.id]?'✓ Concluído':isQuiz?'Avaliação de encerramento':'Aprendizagem em etapas'}</span></div><div class="lessonnav" aria-label="Navegar pelas etapas do bloco">${navSteps}<button type="button" class="${isQuiz?'active':''}" data-screen="${b.lessons.length}" >✓</button></div></div>
 ${isQuiz?quiz(b):`<div class="stage-screen" aria-live="polite"><h3 class="lesson-title">${esc(l.title)}</h3><div class="stage-progress-head"><span>${stageNames[step]}</span><strong>Tela ${step+1} de ${total}</strong></div><div class="stage-progress" role="progressbar" aria-label="Progresso da etapa" aria-valuenow="${step+1}" aria-valuemin="1" aria-valuemax="${total}"><span style="width:${((step+1)/total)*100}%"></span></div>${lessonStage(b,l,n,step)}</div>`}
 <div class="pager stage-pager"><button type="button" class="action secondary" data-page="previous">← ${isQuiz?'Última tela':n===0&&step===0?'Mapa geral':'Voltar'}</button>
 ${isQuiz?`<button type="button" class="action secondary" data-nav="inicio">Voltar ao mapa</button>`:`<button type="button" class="action" data-page="next" >${step<total-1?'Próxima tela →':n===b.lessons.length-1?'Ir ao checkpoint →':'Próxima etapa →'}</button>`}</div></div>`;
}

function quiz(b){const q=b.question,correct=st.answered[b.id];return `<div class="lesson-header">CHECKPOINT · CONQUISTA PROFISSIONAL</div><h3 class="lesson-title">${b.medal}</h3><div class="question"><div class="minihead">Decisão aplicada</div><h3>${q.q}</h3><div class="options">${q.options.map((x,j)=>`<button type="button" data-answer="${j}" ${correct?'disabled':''}>${String.fromCharCode(65+j)}. ${x}</button>`).join('')}</div><div id="qresult" class="result" role="status">${correct?'✓ Checkpoint já concluído. '+q.explain:'Escolha uma alternativa e veja a fundamentação.'}</div></div>`}
function libraryAccessible(tab){return true;}
function library(){
let what=st.tab;
 const visible=masterView?null:new Set(['modelos','prompts','ferramentas','wikidata','cuidados','caderno','calendario','implementacao','publicacoes','guia','resposta','planilha'].filter(libraryAccessible));
 if(!masterView&&visible.size===0)return `<div class="panel stage-locked"><h2>Biblioteca liberada por etapas</h2><p>Os materiais e exercícios aparecerão aqui conforme a formação avançar. Complete a primeira oficina do curso para iniciar o acervo.</p><button type="button" class="action" data-nav="rede">Voltar à formação →</button></div>`;
 if(!masterView&&!visible.has(what))what=Array.from(visible)[0];
const tabs=[['modelos','Modelos práticos'],['prompts','Biblioteca de prompts'],['ferramentas','Mapa de ferramentas'],['wikidata','Wikidata ilustrada'],['cuidados','10 cuidados'],['caderno','Caderno de exercícios'],['calendario','Calendário editorial'],['implementacao','Plano de 30 dias'],['publicacoes','Publicações reais'],['guia','Guia · 8 tipos'],['resposta','Quando responder?'],['planilha','Planilha do mandato']];
let panel='';
if(what==='resposta')panel='<div class="ws-v39-note"><h3>Quando um político vira assunto</h3><p>Guia de 9 páginas com decisões de responder, avaliar ou não amplificar, e sete situações de repercussão para treino. As medidas são orientações editoriais, não parecer jurídico.</p><div class="ws-v39-downloads"><button data-download-extra="guia">Baixar guia PDF</button><button data-download-extra="quiz">Baixar quiz HTML (7 casos)</button></div></div>';
else if(what==='planilha')panel='<div class="ws-v39-note"><h3>Planilha de ações do mandato</h3><p>Uma aba vazia para o gabinete, painel de acompanhamento e exemplos fictícios separados. Fonte oficial, estágio, resposta e próxima providência orientam a produção de posts úteis para o cidadão.</p><div class="ws-v39-downloads"><button data-download-extra="planilha">Baixar planilha .xlsx</button></div></div>';
else if(what==='modelos')panel=`<div class="cardlist">${d.materials.map((m,i)=>`<article class="resource"><div class="meta">${esc(m.group)}</div><h3>${icon(m.icon)} ${esc(m.title)}</h3><p>${esc(m.desc)}</p><button class="action secondary small" data-template="${i}">Abrir modelo completo</button></article>`).join('')}</div>`;
else if(what==='prompts')panel=`<div class="library-download"><div><strong>${d.prompts.length} prompts prontos para personalizar</strong><p>Biblioteca completa com instruções, campos de adaptação e revisão humana. Pode ser guardada e consultada offline.</p></div><button type="button" class="action" id="download-prompts">↓ Baixar biblioteca completa (.md)</button></div><div class="cardlist">${d.prompts.map((p,i)=>`<article class="resource"><div class="meta">${esc(p.tag)}</div><h3>${esc(p.name)}</h3><p>${esc(p.text.slice(0,140))}…</p><button class="action secondary small" data-prompt="${i}">Abrir e copiar prompt</button></article>`).join('')}</div>`;
else if(what==='ferramentas')panel=`<div class="tool-index">${d.toolkit.map((x,i)=>`<article class="tool-card"><div class="tool-counter">${String(i+1).padStart(2,'0')}</div><h3>${esc(x.name)}</h3><div class="small-label">${esc(x.need)}</div><p><b>Aplicação:</b> ${esc(x.use)}</p><p><b>Limite:</b> ${esc(x.limits)}</p>${x.url.startsWith('#')?`<span class="muted">Disponível no próprio material</span>`:`<a href="${x.url}" target="_blank" rel="noopener">Consultar site oficial ↗</a>`}</article>`).join('')}</div>`;
else if(what==='wikidata')panel=`<div class="panel"><div class="minihead">Guia de decisão · edição responsável, não promoção</div><h3>Antes de clicar em “Criar item”, passe por oito verificações</h3><p>Um item na Wikidata depende de critérios próprios, fontes e regras de comunidade. Esta seção é um roteiro introdutório, não uma garantia de aceitação.</p><div class="wiki-steps">${d.wikidataSteps.map(([t,desc])=>`<article><span>◈</span><div><h4>${esc(t)}</h4><p>${esc(desc)}</p></div></article>`).join('')}</div><div class="case"><strong>Verificações obrigatórias</strong><p><a href="https://www.wikidata.org/wiki/Wikidata:Notability/pt-br" target="_blank" rel="noopener">Notoriedade</a> · <a href="https://www.wikidata.org/wiki/Wikidata:Conflict_of_interest" target="_blank" rel="noopener">Conflito de interesses</a> · <a href="https://www.wikidata.org/wiki/Wikidata:Disclosure_of_paid_editing" target="_blank" rel="noopener">Edição remunerada</a></p></div></div>`;
else if(what==='cuidados')panel=`<div class="care-grid">${d.care.map((x,i)=>`<article class="care-card"><div class="care-num">${String(i+1).padStart(2,'0')}</div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></article>`).join('')}</div>`;
else if(what==='publicacoes')panel=realPostsStudy();
else if(what==='guia')panel=guideHtml();
else if(what==='caderno')panel=workbookView();
else if(what==='calendario')panel=calendarView();
else panel=`<div class="panel"><div class="minihead">Quatro sprints depois da imersão</div><h3>Plano de 30 dias · aplicação verificável</h3><div class="wiki-steps"><article><span>01</span><div><h4>Semana 1 · Mapear</h4><p>Registrar busca, fontes originais, lacunas de documentação e correções prioritárias.</p></div></article><article><span>02</span><div><h4>Semana 2 · Orientar</h4><p>Definir eixo de atuação, filtro editorial e fluxo de aprovação.</p></div></article><article><span>03</span><div><h4>Semana 3 · Produzir</h4><p>Preparar duas pautas úteis com briefing, checagem e versões acessíveis.</p></div></article><article><span>04</span><div><h4>Semana 4 · Aprender</h4><p>Comparar indicadores por objetivo, registrar aprendizados e decidir o próximo teste.</p></div></article></div><div class="wb-actions"><button class="action secondary" data-template="5">Abrir checklist de 30 dias</button><button type="button" class="action" data-tab="calendario">Organizar calendário de quatro semanas</button></div></div>`;
return `<div class="sectionHeading"><div><div class="eyebrow">Acervo profissional · disponível para consulta</div><h2>Materiais para aplicar, não apenas guardar</h2><p>Modelos, prompts e ferramentas são pontos de partida. Cada recomendação explicita sua finalidade e suas limitações.</p></div></div><div class="tabrow">${tabs.map(([id,title])=>`<button data-tab="${id}" class="${id===what?'active':''}">${title}</button>`).join('')}</div>${panel}<div class="timerbar">O material é de consulta. Registros locais feitos na prévia não são sincronizados com o WS Hub; a versão definitiva dependerá da implementação do controle por turma.</div>`;
}
// V3.4 · Caderno e calendário: sem conexão externa; arquivos gerados no dispositivo.
const workbookSections=[
 {id:'escuta',periodo:'DIA 01 · TARDE',title:'01 · Escuta e percepção pública',intro:'Transforme o que ouviu em perguntas úteis. Uma conversa exploratória não é uma pesquisa eleitoral.',fields:[
  ['publico','Contexto da escuta','Onde aconteceu, qual era a situação e como houve adesão voluntária?'],
  ['percepcoes','Percepções observadas','Registre impressões recorrentes sem identificar pessoas.'],
  ['hipoteses','Hipóteses, não conclusões','Que hipótese merece investigação com outras evidências?'],
  ['limites','Limites da observação','O que essa escuta não permite afirmar?']
 ]},
 {id:'presenca',periodo:'DIA 01 · TARDE',title:'02 · Presença digital com evidências',intro:'Um diagnóstico prático deve encontrar fontes, lacunas e próximos passos — não apenas contar publicações.',fields:[
  ['busca','O que a busca revela','Registre termos pesquisados, links públicos e datas de consulta.'],
  ['fonte','Fonte original e rastreabilidade','Qual documento oficial sustenta a principal informação?'],
  ['lacuna','Lacuna prioritária','O que o cidadão ainda não consegue descobrir ou entender?'],
  ['acao','Primeira melhoria viável','Defina uma ação verificável e um responsável.']
 ]},
 {id:'pauta',periodo:'DIA 02 · MANHÃ',title:'03 · Uma pauta principal, quatro formatos',intro:'Escolha uma pauta de interesse público e traduza o mesmo fato sem mudar sua substância.',fields:[
  ['tema','Pauta e utilidade pública','Qual pergunta real do cidadão a pauta responde?'],
  ['fatos','Fato, estágio e fonte','Diferencie solicitação, decisão, execução e resultado, conforme cabível.'],
  ['formatos','Quatro versões coerentes','Descreva carrossel, vídeo, texto explicativo e mensagem curta.'],
  ['validacao','Revisão humana e acessibilidade','Quem verifica os dados? Quais recursos de acessibilidade serão usados?']
 ],promptRef:21},
 {id:'gestao',periodo:'DIA 02 · TARDE',title:'04 · Publicação responsável e fluxo',intro:'Organize o caminho da proposta ao atendimento, com responsabilização editorial e proteção de dados.',fields:[
  ['entrada','Como a pauta chega','Qual é a origem do documento, demanda ou informação?'],
  ['aprovacao','Quem verifica e aprova','Indique papéis, fonte de confirmação e revisão final.'],
  ['atendimento','Como responder ao cidadão','Defina canal adequado, retorno verificável e limites do que pode ser divulgado.'],
  ['aprendizado','Métrica com significado','Que resultado revelará compreensão ou serviço prestado, além de curtidas?']
 ],promptRef:23}
];
const publishChecklist=[
 'O fato está separado da opinião e da alegação?',
 'Data, estágio e fonte original estão identificados?',
 'A competência de cada órgão ou agente está atribuída corretamente?',
 'O texto é útil a quem não conhece a pauta?',
 'Foi feita a revisão humana de dados e de resultados de IA?',
 'A publicação está acessível (legenda, descrição e legibilidade)?',
 'O uso de dados pessoais tem finalidade e base apropriadas?',
 'Há responsável pela aprovação e pelo acompanhamento?'
];
const calendarWeeks=[
 ['Semana 1 · Mapear','Diagnóstico de presença e documentação'],
 ['Semana 1 · Mapear','Resposta a uma dúvida pública frequente'],
 ['Semana 2 · Orientar','Pauta principal com fonte original'],
 ['Semana 2 · Orientar','Explicação sobre estágio de uma ação'],
 ['Semana 3 · Produzir','Conteúdo informativo em formato acessível'],
 ['Semana 3 · Produzir','Perguntas e respostas com evidências'],
 ['Semana 4 · Aprender','Atualização verificável de uma pauta'],
 ['Semana 4 · Aprender','Balanço do aprendizado e próximo teste']
];
function workbookView(){
 const checked=publishChecklist.filter((_,i)=>!!st.checklist[i]).length;
 return `<div class="wb-intro"><div><div class="small-label">Atividades do participante · preenchimento privado</div><h3>Caderno de aplicação da imersão</h3><p>Quatro exercícios conectados aos encontros. Use situações genéricas ou dados públicos; não insira identificadores pessoais nem informações sigilosas.</p></div><button type="button" data-download-workbook="1" class="action">Baixar meu caderno (.md)</button></div>
 ${workbookSections.map(s=>`<section class="wb-section"><div class="wb-head"><span class="small-label">${s.periodo}</span><h3>${s.title}</h3><p>${s.intro}</p></div><div class="wb-grid">${s.fields.map(([id,label,guide])=>`<div class="wb-field"><label for="wb-${s.id}-${id}">${label}</label><p>${guide}</p><textarea id="wb-${s.id}-${id}" rows="3" data-note="wb_${s.id}_${id}" placeholder="Seu registro de aprendizagem…">${esc(st.notes['wb_'+s.id+'_'+id]||'')}</textarea></div>`).join('')}</div>${Number.isInteger(s.promptRef)?`<div class="wb-prompt"><strong>Major H · modelo para usar IA com conferência</strong><p>${esc(d.prompts[s.promptRef].name)}. Nunca forneça dados privados ao modelo; valide a resposta nas fontes originais.</p><button type="button" class="action small" data-copy-prompt="${s.promptRef}">Copiar prompt aplicável</button></div>`:''}</section>`).join('')}
 <section class="wb-section"><div class="wb-head"><span class="small-label">REVISÃO FINAL · COMPROMISSO EDITORIAL</span><h3>Checklist antes de publicar</h3><p>Marque apenas o que foi conferido. A decisão final permanece com a equipe responsável.</p></div><div class="wb-checklist">${publishChecklist.map((q,i)=>`<label class="wb-check"><input type="checkbox" data-checklist="${i}" ${st.checklist[i]?'checked':''}><span>${esc(q)}</span></label>`).join('')}</div><p class="wb-count">${checked} de ${publishChecklist.length} verificações marcadas.</p><div class="wb-actions"><button type="button" class="action" data-download-workbook="1">Baixar caderno e checklist (.md)</button><button type="button" class="action secondary" data-tab="calendario">Abrir calendário editorial</button></div></section>
 <p class="wb-privacy">Rascunhos salvos somente no navegador. O arquivo baixado fica sob responsabilidade do participante; nenhum conteúdo é enviado automaticamente ao instrutor.</p>`;
}
function workbookMarkdown(){
 const lines=['# Caderno de aplicação — Autoridade Digital na Comunicação Política','','WS Hub · uso individual · material de estudo, sem certificação automática','','> Rascunho produzido pelo participante. Não inclua informações sigilosas ou dados pessoais.',''];
 workbookSections.forEach(s=>{lines.push('---','','## '+s.title,'',s.intro,'');s.fields.forEach(([id,label])=>{lines.push('### '+label,'',String(st.notes['wb_'+s.id+'_'+id]||'Não preenchido').trim()||'Não preenchido','')});});
 lines.push('---','','## Checklist de publicação','');publishChecklist.forEach((q,i)=>lines.push((st.checklist[i]?'- [x] ':'- [ ] ')+q));
 lines.push('','## Observação','Todas as atividades exigem validação humana; hipóteses não equivalem a pesquisas ou fatos.','');return lines.join('\n');
}
function downloadPlain(textValue,fileName,mime){
 const blob=new Blob([textValue],{type:mime||'text/plain;charset=utf-8'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=fileName;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);
}
function calendarView(){
 return `<div class="wb-intro"><div><div class="small-label">Planejamento após a imersão · quatro semanas</div><h3>Calendário editorial com responsabilidade</h3><p>Oito espaços de planejamento, com foco em <strong>uma pauta principal</strong>, utilidade pública e fontes verificáveis. As sugestões são editáveis: não são um calendário obrigatório.</p></div><button type="button" data-download-calendar="1" class="action">Exportar calendário (.csv)</button></div>
 <div class="cal-grid">${calendarWeeks.map(([week,hint],i)=>{const record=st.editorial[i]||{};return `<section class="cal-card"><div class="cal-label"><span>${week}</span><strong>Proposta ${i+1}</strong></div><p class="cal-hint">${hint}</p><div class="cal-fields">
 <label>Pauta / pergunta do cidadão<input type="text" data-editorial="${i}:tema" value="${esc(record.tema||'')}" placeholder="Ex.: como consultar um serviço…"></label>
 <label>Fonte pública verificável<input type="text" data-editorial="${i}:fonte" value="${esc(record.fonte||'')}" placeholder="Documento, link e data…"></label>
 <label>Formato e objetivo<input type="text" data-editorial="${i}:formato" value="${esc(record.formato||'')}" placeholder="Explicação, vídeo legendado, FAQ…"></label>
 <label>Responsável pela conferência<input type="text" data-editorial="${i}:revisor" value="${esc(record.revisor||'')}" placeholder="Função ou equipe…"></label>
 <label>Status<select data-editorial="${i}:status"><option value="rascunho" ${record.status==='rascunho'||!record.status?'selected':''}>Rascunho</option><option value="apuracao" ${record.status==='apuracao'?'selected':''}>Em apuração</option><option value="revisao" ${record.status==='revisao'?'selected':''}>Em revisão</option><option value="pronto" ${record.status==='pronto'?'selected':''}>Pronto para aprovação</option></select></label></div></section>`}).join('')}</div>
 <div class="wb-actions"><button type="button" data-download-calendar="1" class="action">Baixar meu calendário (.csv)</button><button type="button" class="action secondary" data-tab="caderno">Voltar ao caderno</button></div><p class="wb-privacy">O calendário não agenda nem publica posts. As informações ficam somente neste navegador até serem exportadas.</p>`;
}
function csvSafe(x){let s=String(x??'');if(/^[\s]*[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
function downloadCalendar(){const status={rascunho:'Rascunho',apuracao:'Em apuração',revisao:'Em revisão',pronto:'Pronto para aprovação'};const rows=[['Semana','Proposta','Pauta','Fonte pública','Formato e objetivo','Responsável pela conferência','Status']];calendarWeeks.forEach(([week,hint],i)=>{const x=st.editorial[i]||{};rows.push([week,hint,x.tema||'',x.fonte||'',x.formato||'',x.revisor||'',status[x.status]||'Rascunho'])});downloadPlain('\uFEFF'+rows.map(row=>row.map(csvSafe).join(';')).join('\r\n'),'Calendario_Editorial_30_Dias_WS_Hub.csv','text/csv;charset=utf-8');toast('Calendário exportado para CSV.');}

function sched(){const byDay=day=>d.schedule.filter(x=>x[0]===day);return `<div class="sectionHeading"><div><div class="eyebrow">Roteiro para orientação · sujeita a condução ao vivo</div><h2>15 horas, dois dias, um percurso</h2><p>O almoço de 13h às 14h fica fora das janelas. Os lembretes de movimento são orientações e não reduzem a carga horária certificada aprovada.</p></div></div>${['Dia 1','Dia 2'].map(day=>`<div class="panel" style="margin-bottom:17px"><h3>${day} · ${day==='Dia 1'?'09h–13h / 14h–18h':'09h–13h / 14h–17h'}</h3><div class="tablewide"><table class="schedule"><thead><tr><th>Início</th><th>Fim</th><th>Atividade</th></tr></thead><tbody>${byDay(day).map(x=>`<tr class="${x[1]>='15:00'&&day==='Dia 2'?'finalrow':''}"><td>${x[1]}</td><td>${x[2]}</td><td>${x[3]}</td></tr>`).join('')}</tbody></table></div></div>`).join('')}<div class="timerbar">Bem-estar: lembrete suave após cerca de 20 minutos para beber água; após cerca de 45 minutos, convite para mudar de posição. Não obriga o aluno a abandonar a atividade.</div>`}

function labField(key,title,guide,placeholder){return `<div class="lab-field"><label for="lab-${key}">${title}</label><p>${guide}</p><textarea id="lab-${key}" data-note="lab_${key}" rows="4" placeholder="${placeholder}">${esc(st.notes['lab_'+key]||'')}</textarea></div>`}
function labSheet(){return `<section class="lab-sheet" aria-label="Ficha prática do laboratório"><div class="eyebrow" style="color:#926715">Exercício orientado · registro individual</div><h3>Ficha de diagnóstico e resposta</h3><p>Preencha a partir do caso apresentado pelo instrutor. Separe <strong style="color:#153553">fatos confirmados</strong> de <strong style="color:#153553">alegações</strong> e <strong style="color:#153553">informações ainda desconhecidas</strong>. Esta ficha não atribui acontecimentos a ninguém e não publica respostas automaticamente.</p><div class="lab-grid">${labField('identificacao','01 · Identificação e fontes','Qual episódio, data e fontes originais estão sendo analisados?','Identificação, data, links e documentos…')}${labField('confirmado','02 · O que está comprovado?','Registre somente afirmações com evidência disponível e identificável.','Fatos sustentados por documentos ou registros…')}${labField('alegacoes','03 · Alegações e lacunas','Quais versões ainda não foram verificadas? O que precisa ser apurado?','Alegações, perguntas abertas e verificações necessárias…')}${labField('riscos','04 · Prioridades e riscos','Quais riscos justificam resposta, consulta jurídica ou silêncio provisório?','Riscos, urgência, pessoas afetadas e ordem de prioridades…')}${labField('resposta','05 · Decisão e comunicação','Defina responsável, revisão humana, canal, prazo e proposta de resposta.','Ação, responsável, fonte, validação e rascunho da resposta…')}${labField('aprendizados','06 · Comparação e aprendizado','Depois da exposição dos fatos, confronte a decisão com o que ocorreu.','O que foi acertado, o que corrigir e lições para a rotina…')}</div><div class="lab-footer"><small>Rascunho salvo automaticamente <strong style="color:#153553">somente neste navegador</strong>. Não inclua informações sigilosas, pessoais ou não públicas. A certificação continua vinculada à participação e validação do instrutor.</small><button type="button" id="download-lab" class="lab-download">Baixar minha ficha (.txt)</button></div></section>`}
function downloadLab(){const fields=[['Identificação e fontes','identificacao'],['Fatos comprovados','confirmado'],['Alegações e lacunas','alegacoes'],['Prioridades e riscos','riscos'],['Decisão e comunicação','resposta'],['Comparação e aprendizado','aprendizados']];const txt=['AUTORIDADE DIGITAL NA COMUNICAÇÃO POLÍTICA','Laboratório de contingências · ficha individual','Registro individual do aluno: conferir os fatos antes de publicar','',...fields.flatMap(([name,key])=>[name,st.notes['lab_'+key]||'(não preenchido)',''])].join('\n');const blob=new Blob([txt],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='Ficha_Laboratorio_Contingencias_WS_Hub.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Ficha individual pronta para download.');}


// V3.5 · Casos e posts inventados expressamente para treino: NÃO são acontecimentos históricos.
const reviewCollections={
 posts:[
  {label:'Publicação simulada 01',title:'Um pedido foi apresentado. Já é resultado?',
   post:'“Conquistamos a iluminação da praça. Mais segurança garantida para todos!”',
   evidence:'O material de apoio contém apenas uma indicação protocolada ao órgão responsável. Não há confirmação de execução nem de prazo.',
   question:'Qual ajuste é indispensável antes de publicar?',
   choices:['Manter “conquistamos”, porque chama atenção.','Informar que o pedido foi protocolado, com data, órgão e fonte; não prometer execução.','Retirar a data e publicar somente uma fotografia da praça.'],
   answer:1,explanation:'Indicação ou requerimento não equivale a serviço executado. A comunicação responsável distingue pedido, encaminhamento, decisão e entrega.'},
  {label:'Publicação simulada 02',title:'Informação de serviço sem rastreabilidade',
   post:'“Atendimento em novo horário a partir de segunda. Compartilhe com todos!”',
   evidence:'O texto não informa qual serviço, data completa, órgão responsável ou link do comunicado. A fonte original não foi juntada.',
   question:'O que transforma a mensagem em conteúdo útil ao cidadão?',
   choices:['Adicionar serviço, local, data completa, horários, órgão e link oficial após confirmação.','Usar mais hashtags e um título mais chamativo.','Repostar rapidamente e deixar as dúvidas para os comentários.'],
   answer:0,explanation:'A utilidade depende de dados claros, acessíveis e verificáveis. Alcance não compensa ausência de informações essenciais.'}
 ],
 crises:[
  {label:'Caso fictício 01',title:'Vídeo curto de uma sessão circula sem contexto',
   post:'Um vídeo de 12 segundos viraliza atribuindo uma decisão definitiva à Câmara. A gravação integral ainda não foi consultada.',
   evidence:'Existe um recorte circulando, mas a fala completa, a data da sessão e o estágio do procedimento não foram checados.',
   question:'Qual é a primeira resposta profissional?',
   choices:['Rebater imediatamente com um post dizendo que é mentira.','Publicar uma acusação contra quem compartilhou o vídeo.','Preservar o registro, buscar a sessão integral e a ata, identificar lacunas e só então esclarecer o que for comprovável.'],
   answer:2,explanation:'Um recorte não prova o significado de uma fala nem a etapa de uma decisão. O diagnóstico deve preceder a resposta.'},
  {label:'Caso fictício 02',title:'Projeto anunciado como lei em vigor',
   post:'Uma postagem da equipe afirma que uma proposta “já é lei”, mas o documento apresentado mostra somente protocolo do projeto.',
   evidence:'O número de protocolo é conhecido; não foram juntados registros de votação final, sanção, promulgação ou publicação oficial.',
   question:'Como corrigir a informação sem criar uma nova imprecisão?',
   choices:['Excluir o comentário de quem questionou e não falar mais.','Retificar publicamente o estágio da proposta, apontar a fonte e só afirmar vigência após consultar os registros oficiais.','Afirmar que todo projeto protocolado se transforma automaticamente em lei.'],
   answer:1,explanation:'Transparência exige correção visível, estágio certo e documentação. Protocolo, aprovação e vigência são situações diferentes.'},
  {label:'Caso fictício 03',title:'Fotografia antiga reaparece como entrega recente',
   post:'Uma imagem sem data circula com a legenda “obra concluída nesta semana”. A equipe não sabe quando a fotografia foi feita.',
   evidence:'Não foi apresentada comprovação de data, local exato, conclusão da obra ou órgão executor.',
   question:'O que fazer antes de endossar ou desmentir a postagem?',
   choices:['Conferir o registro original, cronologia e documentos do órgão; comunicar apenas aquilo que conseguir confirmar.','Repetir a imagem para que mais pessoas participem do debate.','Atribuir automaticamente má-fé a quem publicou a fotografia.'],
   answer:0,explanation:'Contexto e cronologia devem ser conferidos em registros de origem; hipóteses sobre intenção não são evidências.'}
 ]
};
function reviewCard(group,r,i){
 const key=group+'_'+i,selected=st.reviews[key],done=selected===r.answer;
 return `<article class="review-card">
  <div class="review-card-head"><span class="review-type">${esc(r.label)} · ${done?'✓ Conferido':'Em análise'}</span><h4>${esc(r.title)}</h4></div>
  <blockquote class="review-sample">${esc(r.post)}</blockquote>
  <div class="review-context"><strong>Material disponível no exercício:</strong> ${esc(r.evidence)}</div>
  <div class="review-body"><p class="review-question">${esc(r.question)}</p>
   <div class="review-choices">${r.choices.map((x,j)=>`<button type="button" class="review-choice ${selected===j?'is-selected':''} ${done&&j===r.answer?'is-correct':''}" data-review="${group}:${i}:${j}" ${done?'disabled':''}>${String.fromCharCode(65+j)}. ${esc(x)}</button>`).join('')}</div>
   <div class="review-feedback ${done?'is-right':selected!==undefined?'is-retry':''}" role="status" aria-live="polite">${done?'<strong>✓ Decisão fundamentada.</strong> '+esc(r.explanation):selected!==undefined?'<strong>Revise a escolha.</strong> '+esc(r.explanation)+' Selecione outra alternativa.':'Compare o enunciado com a evidência. Escolha uma resposta para ver a fundamentação.'}</div>
  </div>
 </article>`;
}
function reviewWorkshop(){
 const total=reviewCollections.posts.length+reviewCollections.crises.length;
 const completed=Object.entries(st.reviews||{}).filter(([key,value])=>{const [group,index]=key.split('_');return !!reviewCollections[group]&&reviewCollections[group][Number(index)]?.answer===value}).length;
 return `<section class="review-area" aria-label="Laboratório didático de análise de publicações e contingências">
  <div class="review-disclaimer"><strong>Exercícios fictícios — sem atribuição a pessoas reais.</strong> Os textos abaixo foram criados exclusivamente para treinamento. Não representam publicações, fatos ou crises ocorridos. O estudo real está disponível acima. Esta área contém apenas simulações opcionais, sem vínculo com agentes públicos.</div>
  <div class="review-kicker">Bloco 3 · leitura crítica da comunicação</div>
  <h3>Do post ao fato: o que a publicação realmente permite afirmar?</h3>
  <p class="review-intro">Leia o texto simulado, confira o documento de apoio descrito e identifique o ajuste editorial mais responsável. <strong>Uma afirmação precisa respeitar a etapa documental.</strong></p>
  <div class="review-grid">${reviewCollections.posts.map((r,i)=>reviewCard('posts',r,i)).join('')}</div>
  <div class="review-kicker">Encerramento · laboratório de contingências</div>
  <h3>Três situações para treinar diagnóstico antes da resposta</h3>
  <p class="review-intro">Em cada situação, pratique a sequência <strong>registro → verificação → decisão → comunicação → aprendizado</strong>. Depois use a ficha do laboratório para construir sua resposta.</p>
  <div class="review-grid">${reviewCollections.crises.map((r,i)=>reviewCard('crises',r,i)).join('')}</div>
  <div class="review-tools"><div><div class="small-label">Major H · prompts aplicáveis</div><h4>Da leitura crítica à revisão humana</h4><p>${completed} de ${total} decisões didáticas concluídas. O Major H sugere modelos de prompt; <strong>não verifica fontes por conta própria</strong> e não substitui a análise editorial.</p></div><div class="review-tools-actions"><button type="button" data-copy-prompt="28">Copiar prompt · análise de posts</button><button type="button" data-copy-prompt="26">Copiar prompt · contingência</button></div></div>
 </section>`;
}


// WS Hub V3.6 | Conteúdo real e acervo de 8 formatos.
const caseMedia=window.WSHUB_POLITICA_MEDIA;
const safeHref=u=>/^https:\/\//.test(u||'')?u:'#';
const caseImage=(file,alt)=>`<img loading="lazy" src="${caseMedia[file]}" alt="${esc(alt||file)}">`;
const caseImageGallery=(files,alt)=>`<div class="rc-images ${files.length===1?'single':''}">${files.map((f,i)=>caseImage(f,`${alt} · imagem ${i+1}`)).join('')}</div>`;
function realPostCard(p){
 const m=p.metrics?`<div class="rc-metrics">${Object.entries(p.metrics).map(([k,v])=>`<span><b>${esc(k)}:</b> ${esc(v)}</span>`).join('')}</div>`:'';
 return `<article class="rc-card"><div class="rc-meta">${esc(p.format)} · ${esc(p.date)}</div><h4>${esc(p.title)}</h4>${caseImageGallery(p.imgs,p.title)}${m}<p>${esc(p.context)}</p><div class="rc-q"><strong>Para discutir:</strong> ${esc(p.ask)}</div>${p.caption?`<details><summary>Consultar legenda da publicação</summary><p>${esc(p.caption)}</p></details>`:''}${p.url?`<a href="${safeHref(p.url)}" target="_blank" rel="noopener noreferrer">Abrir publicação original no Instagram ↗</a>`:'<span class="rc-note">Fonte: captura enviada para o exercício; link não informado. Não pressupor conteúdo que não aparece na imagem.</span>'}</article>`
}
function realPostsStudy(){
 const success=d.realPosts.filter(x=>x.category==='Publicações de sucesso');
 const generic=d.realPosts.filter(x=>x.category==='Datas e publicações genéricas');
 const numbered=d.realPosts.filter(x=>x.category==='Pedidos e acompanhamento');
 return `<section class="rc-section" aria-label="Análise de publicações reais"><div class="eyebrow">Bloco 3 · laboratório de posts reais</div><h3>O que o post comunica — e o que comprova?</h3><p>Publicações de gabinetes de Ouro Preto. Observe a peça, o interesse público, o contexto e as perguntas que a comunicação deixa abertas.</p>
 <div class="rc-intro"><strong>Critério pedagógico:</strong> exemplo real não é julgamento definitivo sobre um mandato. As imagens isoladas não demonstram toda a atuação do parlamentar. Não confunda <strong>post protocolado</strong>, <strong>pedido encaminhado</strong> e <strong>resultado entregue</strong>. Métricas mLabs referem-se apenas ao levantamento fornecido pelo instrutor.</div>
 <h3>01 · Conexão com o público</h3><p>Dois conteúdos destacados no levantamento da mLabs de novembro de 2026. A ordem no relatório é contextual e não comprova causalidade.</p><div class="rc-grid">${success.map(realPostCard).join('')}</div>
 <details class="rc-card" style="margin-top:13px"><summary style="color:#f4c365">Ver captura do levantamento mLabs (fonte das métricas)</summary>${caseImageGallery(['mlapbs.jpg'],'Tabela fornecida pelo instrutor, mLabs')}</details>
 <h3 style="margin-top:30px">02 · Uma data pode ter contexto — ou só uma arte</h3><p>Compare duas peças de Consciência Negra e uma peça de Natal. Aqui o exercício é avaliar <strong>o conteúdo da publicação</strong>, não inferir a ausência de ações do mandato.</p><div class="rc-grid">${generic.map(realPostCard).join('')}</div>
 <h3 style="margin-top:30px">03 · Número de protocolo não é entrega</h3><p>Três peças sobre requerimento, representação e indicação: o documento ajuda a verificar, mas deve estar a serviço de uma dúvida real do cidadão.</p><div class="rc-grid">${numbered.map(realPostCard).join('')}</div>
 <div class="ws-v36-lead"><strong>Atividade curta:</strong> reescreva o título de uma peça sem destacar o protocolo. Inclua problema, local, providência solicitada, órgão responsável, estágio atual, link para o documento e próximo acompanhamento. <strong>Não anuncie conclusão quando houver apenas solicitação.</strong></div></section>`;
}
function guideHtml(){return `<div class="guide-header"><div class="eyebrow">Acervo · guia de referência</div><h3>Checklist de comunicação política</h3><p><strong>8 tipos de publicação e 80 critérios:</strong> cinco elementos a inserir e cinco erros a evitar, por situação. Destinado às equipes de gabinete e de comunicação de mandatos.</p><p><strong>Três perguntas:</strong> O que aconteceu? O que comprova? Qual é o interesse público?</p><div class="ws-v36-actionbar"><button class="action" type="button" data-download-guide="1">↓ Baixar guia para consulta offline (.html)</button><button class="action secondary" type="button" data-nav="final">Voltar ao laboratório de crise</button></div><small>Material educativo; não substitui análise jurídica, especialmente em denúncias, publicidade e períodos eleitorais.</small></div><div class="guide-items">${d.communicationGuide.map((g,i)=>`<details class="guide-entry" ${i===0?'open':''}><summary>${String(i+1).padStart(2,'0')} · ${esc(g.title)}</summary><div class="guide-content"><p>${esc(g.desc)}</p><div class="guide-two"><div><strong>✓ Cinco elementos indispensáveis</strong><ol>${g.must.map(x=>`<li><b>${esc(x.label)}:</b> ${esc(x.detail)}</li>`).join('')}</ol></div><div class="avoid"><strong>× Cinco erros a evitar</strong><ol>${g.avoid.map(x=>`<li><b>${esc(x.label)}:</b> ${esc(x.detail)}</li>`).join('')}</ol></div></div></div></details>`).join('')}</div>`}
function downloadGuide(){
 const style=`body{background:#07172b;color:#eaf4ff;font:16px/1.65 system-ui;max-width:1080px;padding:28px;margin:auto}a{color:#6adff1}.header{border:1px solid #d7ab57;border-radius:18px;padding:25px;background:#0c2b49}h1{color:#f4c365;font-size:clamp(28px,4vw,42px)}section{border:1px solid #476582;border-radius:14px;margin:25px 0;padding:24px;background:#102d4b}h2{color:#f4c365}div.cols{display:grid;grid-template-columns:1fr 1fr;gap:17px}article{padding:16px;color:#17324c;background:#f6f9fc;border-radius:11px}li{margin:10px 0}small{color:#b6c9d9}@media(max-width:700px){div.cols{grid-template-columns:1fr}}@media print{body{background:#fff;color:#102d4b}section{background:#fff;break-inside:avoid}.header{background:#fff}h1,h2{color:#153c61}}`;
 const body=d.communicationGuide.map((g,i)=>`<section><h2>${String(i+1).padStart(2,'0')} · ${esc(g.title)}</h2><p>${esc(g.desc)}</p><div class="cols"><article><h3>✓ Elementos indispensáveis</h3><ol>${g.must.map(x=>`<li><b>${esc(x.label)}:</b> ${esc(x.detail)}</li>`).join('')}</ol></article><article><h3>× Erros a evitar</h3><ol>${g.avoid.map(x=>`<li><b>${esc(x.label)}:</b> ${esc(x.detail)}</li>`).join('')}</ol></article></div></section>`).join('');
 const file=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Guia · 8 tipos de publicação | WS Hub</title><style>${style}</style><div class="header"><small>WS Hub · Material adicional · Autoridade Digital na Comunicação Política</small><h1>Checklist de comunicação política</h1><p>8 tipos de publicação · 80 critérios</p><p><b>O que aconteceu? O que comprova? Qual é o interesse público?</b></p><p>Use como referência educativa, com verificação humana e avaliação jurídica quando necessária.</p></div>${body}<footer>WS Hub · Material complementar · Consulta offline.</footer></html>`;
 downloadPlain(file,'Guia_8_Tipos_Publicacao_WS_Hub.html','text/html;charset=utf-8');toast('Guia offline pronto para download.');
}
const caseLilianText='Venho a público me manifestar sobre o episódio ocorrido na Câmara Municipal de Ouro Preto, quando fui impedida de participar de uma reunião realizada na presidência da Casa, mesmo tendo sido chamada pelo diretor da Câmara. Atitudes que excluem mulheres de espaços políticos não podem ser naturalizadas nem silenciadas. Isso é violência política de gênero, uma realidade que ainda limita a atuação de muitas mulheres na vida pública.\n\nMisoginia não é apenas discurso de ódio; ela também se revela em gestos que desvalorizam, isolam ou silenciam as mulheres. E é nosso dever combatê-la com coragem e responsabilidade. Reafirmo meu compromisso com a ética, a transparência e a igualdade de acesso aos processos desta Casa Legislativa. Não me calarei diante de nenhuma forma de violência contra a mulher, seja ela física, moral, psicológica ou institucional.\n\nTambém deixo claro que estou aberta ao diálogo, caso o vereador envolvido reconheça o erro e queira, com humildade, aprender e pedir desculpas a todas as mulheres que aqui represento. A tendência, infelizmente, é inverter os papéis e fazer a vítima parecer culpada. Precisamos romper com esse padrão.\n\nNosso mandato é coletivo, e seguimos firmes na luta por uma política mais justa, democrática e comprometida com o respeito. Atitudes como essa não cabem mais nos dias de hoje e precisam ser enfrentadas com seriedade por toda a sociedade.';
const caseVantuirText=`Na data de 26 de junho de 2025 , de forma não-oficial e em conformidade com minhas funções de vereador e presidente da Câmara, convidei, em minha sala, alguns vereadores para uma reunião a fim de tratar de assuntos diversos, habituais e recorrentes em quaisquer atividades parlamentares.

Por um equívoco de interpretação sobre o motivo da reunião, a vereadora Lilian França atribuiu a sua ausência entre os convidados como um procedimento de machismo e misoginia. Contudo, reafirmo que o caráter da reunião não condiz com nenhuma infração do Regimento Interno, uma vez que, como agente político, é absolutamente normal a ocorrência de eventos dessa natureza entre parlamentares alinhados dentro de um mesmo propósito ou alianças políticas.

Sendo assim, pontuo minha posição com tranquilidade sobre não haver qualquer obrigatoriedade em convidar todos os vereadores para conversas extraoficiais referentes a articulações políticas.
Esse é um procedimento que não se relaciona com as acusações proferidas a mim, seja por motivo de omissão ou qualquer violência de gênero.

Transformar uma situação comum do ambiente político em ataque pessoal, e que questiona a minha idoneidade como político, vai contra a minha atuação ao longo de todos esses anos.
Como político – e como homem – também aprendo todo dia como dizer, agir e defender de modo correto as questões referentes à igualdade de gênero.

Peço desculpas sobre qualquer fala mal interpretada durante a reunião. Entretanto, não abro mão de me posicionar firmemente quando as divergências políticas estão totalmente distantes das acusações feitas contra mim. Aproveito para agradecer o apoio de outros vereadores, inclusive os que também não foram convidados para a referida reunião e entenderam que se tratava de uma atividade comum dentro da rotina de vereança.

Respeitosamente, reafirmo meu compromisso com um mandato transparente, eficiente e com total foco no povo ouro-pretano.

Vereador Vantuir – Presidente da Câmara de Ouro Preto`;
function crisisReal(){const unlocked=!!st.caseReveal;
 return `<section class="case-stage" aria-label="Estudo de caso de comunicação de crise"><div class="eyebrow">Caso real · Ouro Preto · junho e julho de 2025</div><h3>Uma crise, duas versões, duas respostas</h3><p><strong>Questão pública:</strong> após um episódio relacionado a uma reunião de vereadores, Lílian França relatou que havia sido impedida de participar e classificou a conduta como misoginia; Vantuir contestou a interpretação e afirmou tratar-se de encontro político informal. O exercício <strong>não conclui quem tem razão</strong>.</p><div class="case-links"><a href="https://www.instagram.com/reels/DLpVkiCMBkw/" target="_blank" rel="noopener">Reportagem em Reels ↗</a><a href="https://www.itatiaia.com.br/noticias/vereadora-acusa-presidente-da-camara-de-misoginia/" target="_blank" rel="noopener">Cobertura Itatiaia · 03/07/2025 ↗</a><a href="https://jornalgeraes.com.br/ouro-preto-lilian-franca-publica-nota-apos-discussao-com-vantuir/" target="_blank" rel="noopener">Cobertura da manifestação de Lílian ↗</a><a href="https://jornaloespeto.com.br/2025/07/03/presidente-da-camara-de-ouro-preto-vereador-vantuir-divulga-nota-sobre-discussao-com-vereadora-lilian-franca/" target="_blank" rel="noopener">Publicação da nota de Vantuir ↗</a></div>
 ${caseImageGallery(['SaveClip.App_514966913_18278734852261754_6401546425126759598_n.jpg'],'Capa da reportagem de 02/07/2025')}
 <div class="case-two" style="margin-top:13px"><article><h4>O que Lílian afirma</h4><p>Ela diz que foi chamada por um diretor da Câmara e, ao chegar ao encontro, não pôde participar. Entende que a exclusão configura discriminação de gênero.</p></article><article><h4>O que Vantuir sustenta</h4><p>Ele diz que o encontro foi informal, entre parlamentares convidados para articulação política, sem obrigação de participação de todos; contesta a acusação de misoginia.</p></article></div>
 <div class="case-flag"><strong>Critério obrigatório:</strong> identificar alegações como versões das partes, separar evidências de interpretação e evitar conclusões jurídicas não demonstradas.</div>
 <h4>Etapa 1 · Verificar antes de responder</h4><p>Quais fatos estão documentados? Quem convocou a reunião? Qual o caráter do encontro? Há registro original das falas, regras aplicáveis e testemunhos? O que ainda precisa ser checado?</p>
 <h4>Etapa 2 · Você escreveria o quê?</h4><p>Após ouvir as análises da turma, formule <strong>três elementos indispensáveis</strong> para cada nota. Justifique por que cada um importa. A revelação das publicações reais será mediada pelo instrutor.</p>
 <div class="case-fields"><div><label for="case_lilian">Três elementos da nota de repúdio de Lílian</label><textarea id="case_lilian" data-note="case_lilian" placeholder="1. …&#10;2. …&#10;3. …">${esc(st.notes.case_lilian||'')}</textarea></div><div><label for="case_vantuir">Três elementos da nota de esclarecimento de Vantuir</label><textarea id="case_vantuir" data-note="case_vantuir" placeholder="1. …&#10;2. …&#10;3. …">${esc(st.notes.case_vantuir||'')}</textarea></div></div>
 <div class="ws-v36-actionbar"><button type="button" class="action secondary" data-download-case="1">Baixar meus seis critérios (.txt)</button><button type="button" class="action" data-reveal-real="1">${unlocked?'Notas disponíveis abaixo':'Revelar notas após a análise coletiva'}</button></div>
 ${unlocked?`<div class="case-reveal"><h3>Etapa 3 · Compare com os textos que circularam</h3><p>Leia as duas manifestações integrais, marque quais critérios definidos pela turma foram contemplados e o que faltou. Avalie as escolhas comunicacionais, não a pessoa. <strong>Estas notas expressam posições das partes.</strong></p><h4>Nota de Lílian França · carrossel original</h4><div class="case-images">${['lilian 1.jpg','lilian2.jpg','lilian3.jpg'].map((x,i)=>caseImage(x,`Nota original de Lílian, imagem ${i+1}`)).join('')}</div><div class="case-links"><a href="https://www.instagram.com/p/DLn6ytsRDFY/?img_index=1" target="_blank" rel="noopener">Abrir publicação original de Lílian ↗</a></div><details><summary>Ler transcrição de apoio (formatação normalizada)</summary><p style="white-space:pre-wrap">${esc(caseLilianText)}</p></details><h4 style="margin-top:22px">Nota de Vantuir · reprodução gráfica didática</h4><div class="case-flag"><strong>Atenção:</strong> as três imagens abaixo foram <strong>recriadas para uso didático</strong> a partir do texto fornecido, não são capturas de sua publicação original. Para citação literal, use a transcrição e a reprodução jornalística.</div><div class="case-images">${['pronunciamento_de_vantuir.png','posicionamento_sobre_articulações_políticas.png','nota_de_esclarecimento_de_vantuir.png'].map((x,i)=>caseImage(x,`Recriação editorial da nota de Vantuir, página ${i+1}`)).join('')}</div><div class="case-links"><a href="https://jornaloespeto.com.br/2025/07/03/presidente-da-camara-de-ouro-preto-vereador-vantuir-divulga-nota-sobre-discussao-com-vereadora-lilian-franca/" target="_blank" rel="noopener">Consultar reprodução jornalística da nota de Vantuir ↗</a></div><details><summary>Texto integral fornecido pelo instrutor (fonte textual)</summary><p style="white-space:pre-wrap">${esc(caseVantuirText)}</p></details><p><strong>Discussão final:</strong> cada nota descreve suficientemente o fato? Distingue versão e prova? Demonstra respeito, indica providências e evita agravar a controvérsia? O que você alteraria hoje, com os mesmos elementos disponíveis à época?</p><button class="action secondary" data-hide-real="1">Ocultar notas e reiniciar a demonstração</button></div>`:''}
  <div class="case-major-note"><small>Depois da revelação, o Major H poderá orientar onde consultar os critérios adicionais.</small></div></section>`}
function downloadCase(){downloadPlain('ESTUDO DE CASO · LÍLIAN FRANÇA × VANTUIR\nTrês elementos da nota de repúdio:\n'+(st.notes.case_lilian||'Não preenchido')+'\n\nTrês elementos da nota de esclarecimento:\n'+(st.notes.case_vantuir||'Não preenchido')+'\n\nUse apenas informações públicas verificadas.','Criterios_Alunos_Caso_Lilian_Vantuir.txt','text/plain;charset=utf-8');}

function finalLab(){return `<div class="eyebrow">DIA 02 · 15h–17h · 2 horas reservadas</div><div class="sectionHeading"><div><h2>Laboratório de contingência e resposta pública</h2><p>Um caso real para analisar dois posicionamentos, formular critérios e comparar as respostas, sem tomar partido.</p></div></div><div class="flow-steps"><article><b>01 · 15h–15h20</b><p>Contexto, reportagem e identificação de fontes.</p></article><article><b>02 · 15h20–15h45</b><p>Fatos, versões, riscos e lacunas.</p></article><article><b>03 · 15h45–16h20</b><p>Três critérios para cada nota; discussão coletiva.</p></article><article><b>04 · 16h20–16h45</b><p>Revelação das notas e comparação técnica.</p></article><article><b>05 · 16h45–17h</b><p>Aprendizados, próximos passos e ponte com o acervo.</p></article></div>${crisisReal()}<details class="case-stage"><summary style="font-weight:750;color:#f4c365;cursor:pointer">Exercícios fictícios opcionais · banco de treinamento</summary><p>Os cenários simulados da V3.5 foram preservados para uso futuro. Eles <strong>não representam acontecimentos reais</strong> e não fazem parte da atividade principal de duas horas.</p>${reviewWorkshop()}</details>${labSheet()}`}

function sources(){return `<div class="sectionHeading"><div><div class="eyebrow">Documentação técnica</div><h2>Fontes antes de afirmações</h2><p>Prioridade para fontes oficiais e políticas atuais. Verifique o texto em vigor ao aplicar o conteúdo.</p></div></div><div class="cardlist">${d.references.map(([title,url,desc])=>`<article class="resource sources"><h3>${title}</h3><p>${desc}</p><a href="${url}" target="_blank" rel="noopener">Consultar fonte ↗</a></article>`).join('')}</div><div class="timerbar">A orientação jurídica é introdutória. Regras de propaganda, IA e proteção de dados podem ter requisitos específicos e atualizações.</div>`}
function promptMarkdown(){
 const lines=['# BIBLIOTECA DE PROMPTS','## Autoridade Digital na Comunicação Política · WS Hub','','Material complementar: use fontes verificáveis; não exponha informações sigilosas; submeta resultados à revisão humana.','Preencha os campos entre colchetes e revise as respostas antes de publicar.',''];
 d.prompts.forEach((p,i)=>{lines.push('---','','### '+String(i+1).padStart(2,'0')+'. '+p.name,'**Área:** '+p.tag,'','```text',p.text,'```','')});
 return lines.join('\n');
}
function downloadPrompts(){
 const blob=new Blob([promptMarkdown()],{type:'text/markdown;charset=utf-8'});
 const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download='Biblioteca_de_Prompts_Autoridade_Digital_WS_Hub.md';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('Biblioteca de prompts pronta para download.');
}
async function copyPrompt(index){const p=d.prompts[index];if(!p)return;try{await navigator.clipboard.writeText(p.text);toast('Prompt copiado: personalize os campos antes de usar.')}catch(_){showTemplate(p,'prompt')}}
function showTemplate(obj,type){
 const name=type==='prompt'?obj.name:obj.title,txt=type==='prompt'?obj.text:obj.body;
 const w=window.open('','_blank');
 if(!w){if(navigator.clipboard)navigator.clipboard.writeText(txt).then(()=>toast('Modelo copiado!')).catch(()=>toast('Permita abrir uma janela para ver o modelo.'));return}
 w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Material complementar</title><style>body{margin:35px auto;max-width:750px;padding:20px;color:#172944;font:16px/1.65 system-ui}h1{font-size:26px}pre{font:14px/1.7 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;border:1px solid #becfda;padding:25px;border-radius:8px}@media print{button{display:none}}</style></head><body><h1 id="title"></h1><p>WS Hub · Autoridade Digital na Comunicação Política</p><pre id="body"></pre><button type="button" id="copy">Copiar conteúdo</button> <button type="button" id="print">Imprimir</button></body></html>`);
 w.document.querySelector('#title').textContent=name;w.document.querySelector('#body').textContent=txt;w.document.close();
 w.document.querySelector('#copy').onclick=()=>{w.navigator.clipboard?.writeText(txt).then(()=>toast('Texto copiado!')).catch(()=>{})};
 w.document.querySelector('#print').onclick=()=>w.print();
}
function render(){nav();document.querySelectorAll('.view').forEach(x=>x.hidden=true);if(window.WSHUB_LAB_UI?.isRoute(current)){const el=$('#view-experiencias');el.hidden=false;closeMajor(false);const root=$('#ws-major-aluno');if(root)root.hidden=true;window.WSHUB_LAB_UI.render(el,current,{navigate,render});updateMasterReview();return;}window.WSHUB_LAB_UI?.leave();const id=['rede','posicionamento','conteudo','gestao'].includes(current)?'module':({inicio:'home',biblioteca:'library',cronograma:'schedule',fontes:'sources'}[current]||current);let el=$('#view-'+id);if(!el){current='inicio';el=$('#view-home')}el.hidden=false;el.innerHTML=current==='inicio'?home():id==='module'?moduleView():id==='library'?library():id==='schedule'?sched():id==='final'?finalLab():sources();renderMajor();updateMasterReview();}
function allCourseLessons(){return B.flatMap(b=>b.lessons.map((lesson,index)=>({b,lesson,index,key:`${b.id}:${index}`})));}
function currentMajorContext(){
 const b=B.find(x=>x.id===current);
 if(b){const n=Number(st.screens[b.id]||0);if(n>=b.lessons.length)return null;const lesson=b.lessons[n];return {key:`${b.id}:${n}`,b,lesson,index:n,hint:lesson.takeaway||lesson.why||lesson.concept};}
 if(current==='final')return {key:'final:lab',hint:'No laboratório, primeiro organize fatos, fontes, lacunas e riscos. Só depois defina a resposta e os próximos passos.'};
 return null;
}
function majorLessonFor(key){return allCourseLessons().find(x=>x.key===key)||null;}
function majorContentFor(key,mode){
 const item=majorLessonFor(key);if(!item)return {label:'Orientação',title:'Laboratório de contingências',text:'Organize os fatos conhecidos, identifique o que ainda precisa ser confirmado e registre as decisões antes de formular uma resposta.'};
 const l=item.lesson;
 if(mode==='desafio')return {label:'Desafio da aula',title:l.title,text:(l.micro?.q||'Qual decisão editorial você tomaria nesta situação?')+'\n\nRegistre sua justificativa e confira se ela respeita as fontes, o contexto e os limites apresentados.'};
 if(mode==='conclusao')return {label:'Checklist da aula',title:l.title,text:(l.steps||[]).map((x,i)=>`${i+1}. ${x}`).join('\n')+'\n\nConfira se você distinguiu fatos, hipóteses e próximos passos.'};
 return {label:'Dica desta aula',title:l.title,text:l.takeaway||l.why||l.concept||'Revise os fundamentos e as fontes antes de avançar.'};
}
function saveMajorDraft(){try{localStorage.setItem(MAJOR_DRAFT_KEY,majorDraftText)}catch(_){}}
function updateMajorContent(){
 const isDraft=majorMode==='rascunho';$('#major-guide-view').hidden=isDraft;$('#major-draft-view').hidden=!isDraft;
 document.querySelectorAll('#ws-major-aluno [data-major-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.majorMode===majorMode)));
 if(isDraft){const area=$('#major-draft-area');if(area&&area.value!==majorDraftText)area.value=majorDraftText;return;}
 const item=majorLessonFor(majorSelectedKey||majorActiveKey),ctx=currentMajorContext();
 const content=majorContentFor(majorSelectedKey||majorActiveKey,majorMode);
 $('#major-label').textContent=content.label;$('#major-title').textContent=content.title;$('#major-message').textContent=content.text;
 $('#major-head-title').textContent=item?`Aula ${item.index+1} · ${item.lesson.title}`:'Laboratório de contingências';
 const promptBox=$('#major-prompt');promptBox.innerHTML='';
 if(item&&Number.isInteger(item.lesson.promptRef)){const p=d.prompts[item.lesson.promptRef];if(p)promptBox.innerHTML=`<div class="wma-prompt"><strong>${esc(p.name)}</strong><pre>${esc(p.text)}</pre><button type="button" data-copy-prompt="${item.lesson.promptRef}">Copiar prompt</button></div>`;}
 const actions=$('#major-history-actions'),history=$('#major-history-list');
 const all=allCourseLessons(),activeIndex=all.findIndex(x=>x.key===majorActiveKey),hasPrevious=activeIndex>0;
 actions.hidden=!hasPrevious;actions.querySelector('[data-major-history]')?.setAttribute('aria-expanded',String(majorHistoryOpen));
 const currentBtn=actions.querySelector('[data-major-current]');if(currentBtn)currentBtn.hidden=!hasPrevious||majorSelectedKey===majorActiveKey;
 history.hidden=!hasPrevious||!majorHistoryOpen;
 if(!history.hidden)history.innerHTML=all.slice(0,activeIndex).map(x=>`<button type="button" data-major-lesson="${esc(x.key)}">${esc(x.b.title)} · ${esc(x.lesson.title)}</button>`).join('');
}
function renderMajor(){
 const root=$('#ws-major-aluno'),panel=$('#wma-panel'),launch=$('#major-launch');if(!root||!panel||!launch)return;
 const ctx=currentMajorContext();const show=!!ctx&&current!=='inicio';root.hidden=!show;
 if(!show){closeMajor(false);return;}
 if(majorActiveKey!==ctx.key){majorActiveKey=ctx.key;majorSelectedKey=ctx.key;if(majorMode!=='rascunho')majorMode='dica';majorHistoryOpen=false;}
 panel.hidden=!majorOpen;launch.setAttribute('aria-expanded',String(majorOpen));
 if(majorOpen)updateMajorContent();
}
function startMajor(mode='dica'){const ctx=currentMajorContext();if(!ctx)return;majorActiveKey=ctx.key;majorSelectedKey=ctx.key;majorMode=mode;majorHistoryOpen=false;majorOpen=true;renderMajor();}
function closeMajor(){majorOpen=false;const panel=$('#wma-panel'),launch=$('#major-launch');if(panel)panel.hidden=true;if(launch)launch.setAttribute('aria-expanded','false');}
function appendCurrentLessonToDraft(){
 const item=majorLessonFor(majorActiveKey);if(!item){toast('Abra uma aula para puxar o conteúdo.');return;}
 const l=item.lesson,id=stageId(item.b,item.index),note=String(st.notes[id]||'').trim();
 const block=[`[${item.b.title} · ${l.title}]`,`Ideia central: ${l.takeaway||l.concept||''}`,note?`Meu registro de aplicação: ${note}`:''].filter(Boolean).join('\n');
 majorDraftText=(majorDraftText?majorDraftText.trim()+'\n\n':'')+block+'\n';saveMajorDraft();const area=$('#major-draft-area');if(area)area.value=majorDraftText;toast('Conteúdo da aula adicionado ao rascunho.');
}
function downloadMajorDraft(){const blob=new Blob([majorDraftText||''],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='rascunho-autoridade-digital.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}

function saveClock(){try{localStorage.setItem('wshub:politica:master-clock:v1',JSON.stringify(clockState))}catch(_){}}
function clockRemaining(){return clockState.running&&clockState.deadline?Math.max(0,clockState.deadline-Date.now()):Math.max(0,clockState.remainingMs||0)}
function fmtClock(ms){const sec=Math.ceil(ms/1000),m=Math.floor(sec/60),s=sec%60;return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')}
function updateClock(){const display=$('#master-clock-display');if(!display)return;const left=clockRemaining();display.textContent=fmtClock(left);if(clockState.running&&left<=0){clockState.running=false;clockState.deadline=null;clockState.remainingMs=0;saveClock();toast('Tempo da atividade encerrado.');} }
function setMasterPreview(active,mode='review'){
 if(!active)return;
 masterPreview=true;masterPreviewMode=mode==='student'?'student':'review';masterView=masterPreviewMode==='review';window.WSHUB_MASTER_PREVIEW=true;window.WSHUB_MASTER_PREVIEW_MODE=masterPreviewMode;
 restoreProfile(masterView?st.masterProgress:loadPreviewStudent());
 document.documentElement.classList.remove('ws-course-locked');
 const gate=$('#ws-course-access');if(gate){gate.hidden=true;gate.setAttribute('aria-hidden','true');}
 const root=$('#master-clock-root');if(root)root.hidden=!masterView;
 render();
}
window.addEventListener('message',ev=>{
 const baseOrigin=(()=>{try{return new URL(document.baseURI).origin}catch(_){return location.origin}})();
 const fromMasterFrame=window.parent!==window&&ev.source===window.parent&&ev.origin===baseOrigin;
 const fromTrustedOpener=!!window.opener&&ev.source===window.opener&&ev.origin===location.origin;
 if((fromMasterFrame||fromTrustedOpener)&&ev.data&&ev.data.type==='WSHUB_MASTER_PREVIEW'&&ev.data.enabled===true&&(!ev.data.slug||ev.data.slug==='autoridade-digital'))setMasterPreview(true,ev.data.mode||'review');
});
window.addEventListener('wshub:master-preview',ev=>{if(ev.detail?.slug==='autoridade-digital')setMasterPreview(true,ev.detail.mode||'review')});
if(window.WSHUB_MASTER_PREVIEW===true)setMasterPreview(true,window.WSHUB_MASTER_PREVIEW_MODE||'review');
try{
 const masterHost=window.parent!==window?window.parent:window.opener;
 if(masterHost)masterHost.postMessage({type:'WSHUB_COURSE_READY',slug:'autoridade-digital'},window.parent!==window?'*':location.origin);
}catch(_){}
function startClock(){let mins=Number($('#master-clock-minutes')?.value||20);mins=Math.max(1,Math.min(240,mins));clockState.durationMs=mins*60000;if(!clockState.running){if(clockState.remainingMs<=0||clockState.remainingMs>clockState.durationMs)clockState.remainingMs=clockState.durationMs;clockState.deadline=Date.now()+clockState.remainingMs;clockState.running=true;saveClock();}updateClock();}
function pauseClock(){if(clockState.running){clockState.remainingMs=clockRemaining();clockState.running=false;clockState.deadline=null;saveClock();updateClock();}}
function resetClock(){let mins=Number($('#master-clock-minutes')?.value||20);mins=Math.max(1,Math.min(240,mins));clockState.durationMs=mins*60000;clockState.remainingMs=clockState.durationMs;clockState.running=false;clockState.deadline=null;saveClock();updateClock();}
if(!clockTickHandle)clockTickHandle=setInterval(updateClock,250);
function closeMobileMenu(){const rail=$('#rail'),btn=$('#mobilemenu'),dim=$('#menu-dim');if(!rail||!btn)return;rail.classList.remove('open');btn.textContent='☰';btn.setAttribute('aria-label','Abrir menu');btn.setAttribute('aria-expanded','false');if(dim)dim.hidden=true;document.body.classList.remove('menu-open')}
function toggleMobileMenu(){const rail=$('#rail'),btn=$('#mobilemenu'),dim=$('#menu-dim');const opened=rail.classList.toggle('open');btn.textContent=opened?'✕':'☰';btn.setAttribute('aria-label',opened?'Fechar menu':'Abrir menu');btn.setAttribute('aria-expanded',String(opened));if(dim)dim.hidden=!opened;document.body.classList.toggle('menu-open',opened)}

document.addEventListener('click',e=>{if(majorOpen&&!e.target.closest('#ws-major-aluno'))closeMajor();},true);
window.addEventListener('hashchange',()=>{const k=location.hash.slice(1);if(k&&k!==current)navigate(k)});
document.addEventListener('click',ev=>{if(ev.target.id==='menu-dim'){closeMobileMenu();return}let navBtn=ev.target.closest('[data-nav]');if(navBtn){ev.preventDefault();navigate(navBtn.dataset.nav);return}let action=ev.target.closest('button');if(!action)return;
 if(action.id==='masterToggle'){switchMode();toast(masterView?'Modo MASTER de teste ativado':'Visão do aluno: navegação livre após o acesso');return;}
 if(action.id==='masterReviewOpen'){reviewOpen=!reviewOpen;updateMasterReview();return;}
 if(action.id==='masterReviewClose'){reviewOpen=false;updateMasterReview();return;}
 if(action.dataset.masterStatus!==undefined){const key=masterReviewKey();const rec=masterNotes[key]||{};rec.status=action.dataset.masterStatus==='pendente'?'':action.dataset.masterStatus;masterNotes[key]=rec;saveMasterNotes();updateMasterReview();return;}
 if(action.id==='masterReviewExport'){exportMasterReview();return;}
 if(action.id==='masterReviewNext'){masterNextScreen();return;}
 if(action.id==='mobilemenu'){toggleMobileMenu();return}
 if(action.id==='major-launch'){majorOpen?closeMajor():startMajor(majorMode);return;}
 if(action.classList.contains('wma-close')){closeMajor();return;}
 if(action.dataset.majorMode){majorMode=action.dataset.majorMode;updateMajorContent();return;}
 if(action.dataset.majorHistory!==undefined){majorHistoryOpen=!majorHistoryOpen;updateMajorContent();return;}
 if(action.dataset.majorCurrent!==undefined){majorSelectedKey=majorActiveKey;majorHistoryOpen=false;majorMode='dica';updateMajorContent();return;}
 if(action.dataset.majorLesson!==undefined){majorSelectedKey=action.dataset.majorLesson;majorMode='dica';majorHistoryOpen=false;updateMajorContent();return;}
 if(action.dataset.draftAppend!==undefined){appendCurrentLessonToDraft();return;}
 if(action.dataset.draftCopy!==undefined){navigator.clipboard?.writeText(majorDraftText||'').then(()=>toast('Rascunho copiado.')).catch(()=>toast('Não foi possível copiar automaticamente.'));return;}
 if(action.dataset.draftDownload!==undefined){downloadMajorDraft();toast('Rascunho baixado.');return;}
 if(action.dataset.draftClear!==undefined){if(confirm('Limpar todo o rascunho contínuo?')){majorDraftText='';saveMajorDraft();const area=$('#major-draft-area');if(area)area.value='';toast('Rascunho limpo.');}return;}
 if(action.id==='master-clock-launch'){const panel=$('#master-clock-panel');panel.hidden=!panel.hidden;action.setAttribute('aria-expanded',String(!panel.hidden));updateClock();return;}
 if(action.id==='master-clock-close'){const panel=$('#master-clock-panel');panel.hidden=true;$('#master-clock-launch').setAttribute('aria-expanded','false');return;}
 if(action.id==='master-clock-start'){startClock();return;}
 if(action.id==='master-clock-pause'){pauseClock();return;}
 if(action.id==='master-clock-reset'){resetClock();return;}
 if(action.dataset.downloadExtra!==undefined){extraDownload(action.dataset.downloadExtra);return;}
 if(action.dataset.viralChoice!==undefined){const n=st.viral.idx||0;st.viral.answers[n]=st.viral.answers[n]||{};st.viral.answers[n].choice=Number(action.dataset.viralChoice);save();const y=window.scrollY;render();window.scrollTo(0,y);return;}
 if(action.dataset.viralShow!==undefined){const n=st.viral.idx||0;if(!masterView&&st.viral.answers[n]?.choice===undefined){toast('Marque sua decisão antes de conferir a orientação.');return;}st.viral.shown[n]=true;save();const y=window.scrollY;render();window.scrollTo(0,y);return;}
 if(action.dataset.viralNext!==undefined){const n=st.viral.idx||0;st.viral.idx=n>=wsV39.cases.length-1?0:n+1;save();const y=window.scrollY;render();window.scrollTo(0,y);return;}
 if(action.dataset.page){advanceCourse(action.dataset.page==='next'?1:-1);return}
 if(action.dataset.micro!==undefined){const b=B.find(x=>x.id===current),n=Number(st.screens[b.id]||0),m=b.lessons[n]?.micro;if(!m)return;const picked=Number(action.dataset.micro),result=$('.study-result');if(picked===m.correct){st.micro[microKey(b,n)]=true;save();toast('✓ Decisão fundamentada registrada.');render();window.scrollTo({top:0,behavior:'instant'});}else{result.textContent='Esta opção não é a mais adequada. '+m.explain+' Escolha novamente.';action.disabled=true;action.classList.add('bad');}return}
 if(action.dataset.answer!==undefined){const b=B.find(x=>x.id===current),answer=Number(action.dataset.answer),r=$('#qresult');if(answer===b.question.correct){st.answered[b.id]=true;save();r.textContent='✓ Checkpoint conquistado. '+b.question.explain;r.style.border='1px solid #5dbe9a';toast('Conquista: '+b.medal);render()}else{r.textContent='Revise o fundamento: '+b.question.explain+' Tente novamente.';r.style.border='1px solid #dca286';action.classList.add('bad');action.disabled=true}return}
 if(action.dataset.openWorkbook){st.tab='caderno';save();navigate('biblioteca');return}
  if(action.dataset.tab){if(!libraryAccessible(action.dataset.tab)){toast('Este material ainda não foi liberado.');return}st.tab=action.dataset.tab;save();render();return}
 if(action.dataset.downloadWorkbook!==undefined){downloadPlain(workbookMarkdown(),'Caderno_de_Exercicios_Autoridade_Digital_WS_Hub.md','text/markdown;charset=utf-8');toast('Seu caderno foi exportado.');return}
  if(action.dataset.downloadCalendar!==undefined){downloadCalendar();return}
  if(action.dataset.review){const [group,ix,choice]=action.dataset.review.split(':');const item=reviewCollections[group]?.[Number(ix)];if(!item)return;st.reviews[group+'_'+ix]=Number(choice);save();const ypos=window.scrollY;render();window.scrollTo(0,ypos);return}
 if(action.dataset.openPosts!==undefined){st.tab='publicacoes';save();navigate('biblioteca');return}
 if(action.dataset.openGuide!==undefined){st.tab='guia';save();navigate('biblioteca');return}
 if(action.dataset.downloadGuide!==undefined){downloadGuide();return}
 if(action.dataset.downloadCase!==undefined){downloadCase();return}
 if(action.dataset.revealReal!==undefined){st.caseReveal=true;save();const y=window.scrollY;render();window.scrollTo(0,y);return}
 if(action.dataset.hideReal!==undefined){st.caseReveal=false;save();render();return}
 if(action.id==='download-lab'){downloadLab();return}
 if(action.id==='download-prompts'){downloadPrompts();return}
 if(action.dataset.copyPrompt!==undefined){copyPrompt(Number(action.dataset.copyPrompt));return}
 if(action.dataset.openPrompt!==undefined){showTemplate(d.prompts[Number(action.dataset.openPrompt)],'prompt');return}
 if(action.dataset.openLibrary){if(!libraryAccessible('prompts')){toast('Biblioteca de prompts ainda não liberada.');return}st.tab='prompts';save();navigate('biblioteca');return}
 if(action.dataset.template!==undefined){showTemplate(d.materials[Number(action.dataset.template)],'template');return}
 if(action.dataset.prompt!==undefined){showTemplate(d.prompts[Number(action.dataset.prompt)],'prompt');return}
 if(action.dataset.screen!==undefined){const b=B.find(x=>x.id===current),x=Number(action.dataset.screen),allowed=Number(st.maxScreens[b.id]||0);if(Number.isInteger(x)&&x>=0&&x<=b.lessons.length){closeMajor(false);st.screens[b.id]=x;save();render();window.scrollTo(0,0)}else toast('Etapa inválida.');return}
});
document.addEventListener('input',ev=>{
 if(ev.target.id==='major-draft-area'){majorDraftText=ev.target.value;saveMajorDraft();return;}
 if(ev.target.id==='viral-rationale'){const n=st.viral.idx||0;st.viral.answers[n]=st.viral.answers[n]||{};st.viral.answers[n].why=ev.target.value;save();return;}
 if(ev.target.id==='masterReviewText'){const key=masterReviewKey();const rec=masterNotes[key]||{};rec.note=ev.target.value;masterNotes[key]=rec;saveMasterNotes();return;}
  if(ev.target.matches('[data-note]')){st.notes[ev.target.dataset.note]=ev.target.value;save();}
  if(ev.target.matches('[data-editorial]')){const [row,field]=ev.target.dataset.editorial.split(':');st.editorial[row]=st.editorial[row]||{};st.editorial[row][field]=ev.target.value;save();}
 });
 document.addEventListener('change',ev=>{
  if(ev.target.matches('[data-checklist]')){st.checklist[ev.target.dataset.checklist]=ev.target.checked;save();const p=document.querySelector('.wb-count');if(p)p.textContent=Object.values(st.checklist).filter(Boolean).length+' de '+publishChecklist.length+' verificações marcadas.';}
  if(ev.target.matches('select[data-editorial]')){const [row,field]=ev.target.dataset.editorial.split(':');st.editorial[row]=st.editorial[row]||{};st.editorial[row][field]=ev.target.value;save();}
 });
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){if(majorOpen)closeMajor();closeMobileMenu()}});
// Lembretes discretos e optativos; só enquanto a prévia estiver aberta e ativa.
setInterval(()=>{if(st.started){previewMinutes++;if(previewMinutes%20===0)toast('Pausa rápida: que tal beber água?');if(previewMinutes%45===0)toast('Momento de mudar de posição e alongar um pouco.')}},60000);
navigate(location.hash.slice(1)||'inicio');updateClock();
// A autorização continua exclusivamente no mecanismo de acesso original.
const welcomeAfterAccess=()=>{if(!document.documentElement.classList.contains('ws-course-locked'))window.WSHUB_LAB_UI?.welcome(st,save);};
const welcomeObserver=new MutationObserver(welcomeAfterAccess);welcomeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
setTimeout(welcomeAfterAccess,150);
})();

