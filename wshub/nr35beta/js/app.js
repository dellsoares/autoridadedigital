(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const assetBase = 'https://wendellsoares.jor.br/wshub/propostas/limit-e-fogo/resgate-tecnico-industrial/assets/';
  const avatarBase = 'assets/avatars/';
  const allLessons = NR35.modules.flatMap(m => m.lessons.map(l => ({...l,module:m})));
  const totalLessons = allLessons.length;
  const storeKey = 'limit-nr35-demo-progress-v1';
  let completed = new Set();
  let currentLesson = NR35.modules[0].lessons[0].id;
  let currentView = 'inicio';
  let quizIndex = 0, quizChoice = null, quizScore = 0, quizFinished = false;
  let resourceOpen = null;

  try { completed = new Set(JSON.parse(localStorage.getItem(storeKey) || '[]')); } catch(e) { completed = new Set(); }

  function saveProgress(){
    try { localStorage.setItem(storeKey, JSON.stringify([...completed])); } catch(e) {}
    updateProgress();
  }
  function updateProgress(){
    const pct = Math.round((completed.size / totalLessons) * 100);
    $('#sidePercent').textContent = pct + '%';
    $('#sideCount').textContent = `${completed.size} de ${totalLessons} aulas`;
    $('#sideProgress').style.width = pct + '%';
    $$('.module-nav-item').forEach(el => {
      const id = el.dataset.module;
      const module = NR35.modules.find(m => m.id === id);
      const count = module.lessons.filter(l => completed.has(l.id)).length;
      const c = el.querySelector('.module-completion');
      if(c) c.textContent = `${count}/${module.lessons.length}`;
    });
  }
  function moduleForLesson(id){ return NR35.modules.find(m => m.lessons.some(l => l.id === id)); }
  function lessonById(id){ return allLessons.find(x => x.id === id); }
  function setActiveNav(view, lessonId){
    $$('.nav-link').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    $$('.lesson-nav').forEach(b => b.classList.toggle('active', b.dataset.lesson === lessonId));
    if(lessonId){ const mod = moduleForLesson(lessonId); const details = $(`details[data-module="${mod.id}"]`); if(details) details.open = true; }
  }
  function showView(view, title){
    currentView = view;
    $$('.view').forEach(v => v.classList.toggle('active', v.id === `view-${view}`));
    $('#topTitle').textContent = title || ({inicio:'NR-35 · Trabalho em altura',biblioteca:'Biblioteca técnica',avaliacao:'Revisão e avaliação',referencias:'Normas e referências',certificado:'Modelo visual de certificado'}[view] || 'NR-35 · Trabalho em altura');
    setActiveNav(view, view === 'aula' ? currentLesson : null);
    $('#main').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'smooth'});
    closeMobileMenu();
  }
  function renderNav(){
    const html = NR35.modules.map(m => {
      const count = m.lessons.filter(l => completed.has(l.id)).length;
      return `<details class="nav-module" data-module="${m.id}" open>
        <summary><span class="module-number">${m.number}</span><span class="module-summary-title">${m.title}</span><span class="module-open-badge">LIVRE</span><span class="module-completion">${count}/${m.lessons.length}</span></summary>
        <div class="nav-lessons">${m.lessons.map((l,i)=>`<button class="lesson-nav" data-lesson="${l.id}"><span class="lesson-nav-dot">${completed.has(l.id)?'✓':String(i+1).padStart(2,'0')}</span><span>${l.title}</span></button>`).join('')}</div>
      </details>`;
    }).join('');
    $('#moduleNav').innerHTML = html;
    updateProgress();
  }
  function renderHome(){
    const done = completed.size;
    const next = allLessons.find(l => !completed.has(l.id)) || allLessons[0];
    const cards = NR35.modules.map(m => {
      const count = m.lessons.filter(l => completed.has(l.id)).length;
      return `<article class="module-card" data-open-module="${m.id}" tabindex="0" role="button" aria-label="Abrir módulo ${m.title}">
        <div class="module-card-top"><img src="${assetBase}${m.image}" alt="Imagem de apoio do módulo ${m.title}" loading="lazy"><span>${m.number}</span><b class="module-open-badge">ACESSO LIVRE</b></div>
        <div class="module-card-body"><small>MÓDULO ${m.number} · ${m.lessons.length} AULAS</small><h3>${m.title}</h3><p>${m.short}</p><div class="module-card-foot"><span>${count} de ${m.lessons.length} marcadas</span><b>→</b></div></div>
      </article>`;
    }).join('');
    const resume = lessonById(next.id);
    $('#view-inicio').innerHTML = `
      <section class="hero">
        <div class="hero-bg"></div>
        <div class="hero-content"><span class="hero-kicker">FORMAÇÃO · SEGURANÇA DO TRABALHO</span><h1>TRABALHO EM<br><span>ALTURA</span></h1><p>Planejamento, prevenção e tomada de decisão para atividades com risco de queda. Aprenda a reconhecer perigos, compreender os sistemas de proteção e agir com responsabilidade.</p><div class="hero-actions"><button class="btn-primary" data-continue="${next.id}">Acessar conteúdo <b>→</b></button><button class="btn-ghost" data-view="biblioteca">Explorar biblioteca</button><div class="welcome-audio-wrap"><button class="welcome-audio-btn" type="button" data-play-welcome aria-label="Ouvir boas-vindas do Jônatas" aria-pressed="false"><span class="welcome-play-icon" aria-hidden="true">▶</span> Ouvir boas-vindas do Jônatas</button><span class="welcome-audio-status" id="welcomeAudioStatus" aria-live="polite">Uma mensagem rápida do Jônatas · 20 segundos</span></div></div></div>
        <div class="hero-stats"><div class="hero-stat"><strong>04</strong><span>Módulos</span></div><div class="hero-stat"><strong>16</strong><span>Aulas</span></div><div class="hero-stat"><strong>08</strong><span>Questões</span></div></div>
      </section>
      <div class="section-head"><div><span class="section-tag">SUA TRILHA</span><h2>Consulte por etapas</h2></div><p>Os módulos estão organizados em sequência didática, mas todos ficam disponíveis desde o primeiro acesso. Consulte qualquer etapa, aula ou material quando precisar.</p></div>
      <div class="module-grid">${cards}</div>
      <div class="home-lower">
        <section class="panel"><h3>Retome sua consulta</h3><div class="resume-row"><img class="resume-thumb" src="${assetBase}${resume.image}" alt="" loading="lazy"><div class="resume-copy"><small>${resume.module.number} · ${resume.module.title}</small><strong>${resume.title}</strong><p>${done} de ${totalLessons} aulas marcadas como concluídas · ${resume.duration}</p></div><button class="continue" data-continue="${next.id}">Continuar →</button></div></section>
        <section class="notice"><strong>Importante · material demonstrativo</strong>Este ambiente apresenta conteúdo de apoio à aprendizagem. Não substitui capacitação presencial, avaliação de aptidão, autorização formal, análise de risco, procedimentos da organização ou treinamento prático específico.</section>
      </div>
      <div class="dica-card"><div class="dica-avatar"><img class="jonatas-avatar" src="${avatarBase}jonatas-aponta-direita.webp" alt="Jônatas apontando para o conteúdo" loading="lazy"></div><div class="dica-copy"><small>LIMIT É FOGO · DICA EXTRA</small><h3>Segurança também se aprende por analogias.</h3><p>Ao longo das aulas, Jônatas aparece com observações rápidas para transformar conceitos técnicos em decisões mais fáceis de lembrar.</p><button data-open-dica>Ver uma dica →</button></div></div>
    `;
    syncWelcomeAudioButton();
  }
  function renderLesson(id){
    currentLesson = id;
    const item = lessonById(id);
    if(!item) return;
    const {module, ...lesson} = item;
    const index = allLessons.findIndex(l=>l.id===id);
    const prev = allLessons[index-1], next = allLessons[index+1];
    const done = completed.has(id);
    const avatarVariants = ['jonatas-aponta-direita.webp','jonatas-pensativo.webp','jonatas-indica.webp','jonatas-aponta-esquerda.webp','jonatas-positivo.webp'];
    const lessonAvatar = `${avatarBase}${avatarVariants[index % avatarVariants.length]}`;
    $('#view-aula').innerHTML = `
      <div class="page-heading"><div><span class="kicker">MÓDULO ${module.number} · ${module.title.toUpperCase()}</span><h1>${lesson.title}</h1><p>${lesson.intro}</p></div><span class="lesson-index">AULA ${String(index+1).padStart(2,'0')} / ${totalLessons}</span></div>
      <div class="lesson-layout"><div class="lesson-main">
        <div class="lesson-hero"><img src="${assetBase}${lesson.image}" alt="Imagem de apoio: ${lesson.title}" loading="lazy"><div class="lesson-hero-label"><small>CONTEÚDO DA AULA · ${lesson.duration.toUpperCase()}</small><h2>${lesson.title}</h2></div></div>
        <article class="lesson-content">${lesson.body}</article>
        <div class="lesson-bottom"><button class="btn-light" ${prev?`data-continue="${prev.id}"`:'disabled'}>← Aula anterior</button><span class="lesson-index">${done?'Aula concluída':'Marque a aula ao terminar'}</span><button class="btn-complete ${done?'done':''}" data-toggle-complete="${id}">${done?'✓ Concluída':'Marcar como concluída'}</button><button class="btn-next" ${next?`data-continue="${next.id}"`:'data-view="avaliacao"'}>${next?'Próxima aula →':'Ir para avaliação →'}</button></div>
      </div><aside class="lesson-aside">
        <section class="panel"><div class="lesson-progress"><span>Seu progresso</span><b>${Math.round(completed.size/totalLessons*100)}%</b></div><div class="progress-track"><span style="width:${completed.size/totalLessons*100}%"></span></div><p>${completed.size} aulas concluídas de ${totalLessons}. Seu progresso fica salvo neste navegador.</p></section>
        <section class="panel"><h3>Nesta aula</h3><ul class="lesson-checklist"><li>Identifique o conceito principal.</li><li>Relacione a regra com a atividade real.</li><li>Observe as condições impeditivas.</li><li>Confira os pontos de decisão.</li></ul></section>
        <div class="tip-box"><img class="jonatas-avatar" src="${lessonAvatar}" alt="Jônatas apresenta uma dica extra" loading="lazy"><div><small>DICA EXTRA</small><strong>Uma analogia para lembrar</strong><p>${lesson.tip}</p></div></div>
      </aside></div>`;
    $('#globalDica').textContent = lesson.tip;
    showView('aula', `Módulo ${module.number} · ${lesson.title}`);
    setActiveNav('aula', id);
  }
  function renderLibrary(){
    const cards = NR35.resources.map(r=>`<article class="resource-card"><div class="resource-icon">${r.icon}</div><small>${r.tag}</small><h3>${r.title}</h3><p>${r.desc}</p><button data-resource="${r.id}">Abrir material →</button></article>`).join('');
    const materials = [
      {icon:'◉',tag:'FERRAMENTA INTERATIVA',title:'Calculadora de ZLQ',desc:'Informe os parâmetros confirmados do talabarte, absorvedor, distância dorsal aos pés, margem e flecha dinâmica quando aplicável.',file:'Calculadora-ZLQ.html',action:'Abrir calculadora →',open:true},
      {icon:'✎',tag:'MODELO EDITÁVEL · WORD',title:'Modelo de APR / Análise de Risco',desc:'Documento editável com etapas da tarefa, perigos, controles, matriz de risco da organização, SPIQ, ZLQ e plano de emergência.',file:'Modelo-Editavel-APR-Analise-de-Risco-NR35.docx',action:'Baixar modelo (.docx)'},
      {icon:'✎',tag:'MODELO EDITÁVEL · WORD',title:'Modelo de Permissão de Trabalho',desc:'PT editável para atividades não rotineiras, com equipe, pré-requisitos, medidas, emergência, liberação e encerramento.',file:'Modelo-Editavel-PT-Permissao-de-Trabalho-NR35.docx',action:'Baixar modelo (.docx)'},
      {icon:'✓',tag:'CHECKLIST · CELULAR',title:'Checklist pré-uso de EPIs',desc:'Lista responsiva para preencher no celular, avaliar conformidade e imprimir ou salvar em PDF.',file:'Checklist-Inspecao-Pre-Uso-EPI.html',action:'Abrir checklist →',open:true},
      {icon:'✓',tag:'CHECKLIST · IMPRESSÃO',title:'Checklist pré-uso de EPIs — PDF',desc:'Versão para prancheta, com campos de identificação, conferência e registro de reprovação.',file:'Checklist-Inspecao-Pre-Uso-EPI.pdf',action:'Baixar checklist (.pdf)'},
      {icon:'↕',tag:'GUIA VISUAL · PDF',title:'Fator de queda: 0, 1 e 2',desc:'Guia ilustrado com posicionamento da ancoragem, leitura dos fatores e erros comuns de campo.',file:'Guia-Visual-Fator-de-Queda-0-1-2-NR35.pdf',action:'Baixar guia (.pdf)'},
      {icon:'⚠',tag:'EMERGÊNCIA · PDF',title:'Fluxograma pós-queda e emergência',desc:'Protocolo visual de acionamento, isolamento, resgate planejado, atendimento e preservação dos equipamentos.',file:'Fluxograma-Pos-Queda-e-Emergencia-NR35.pdf',action:'Baixar fluxograma (.pdf)'},
      {icon:'▦',tag:'MATRIZ TÉCNICA · PDF',title:'Escolha de SPIQ por atividade',desc:'Matriz comparativa para telhado, andaime, escada fixa, linhas de vida e plataforma elevatória.',file:'Matriz-Escolha-de-SPIQ-por-Atividade-NR35.pdf',action:'Baixar matriz (.pdf)'},
      {icon:'▦',tag:'PLANILHA EDITÁVEL',title:'Matriz de escolha de SPIQ — Excel',desc:'Tabela editável para análise, comparação e adaptação ao procedimento da organização.',file:'Matriz-Escolha-de-SPIQ-por-Atividade-NR35.xlsx',action:'Baixar planilha (.xlsx)'},
      {icon:'✓',tag:'SIMULADO · INTERATIVO',title:'Simulado comentado NR-35',desc:'23 questões com alternativas, feedback imediato, gabarito explicado e referência normativa.',file:'Simulado-Interativo-Comentado-NR35.html',action:'Fazer simulado →',open:true},
      {icon:'▤',tag:'SIMULADO · PDF',title:'Banco de questões comentadas',desc:'Versão para leitura e impressão, com 23 questões, gabaritos, justificativas e itens normativos.',file:'Simulado-Comentado-NR35-23-Questoes.pdf',action:'Baixar simulado (.pdf)'},
      {icon:'⌁',tag:'MATERIAL ORIGINAL · PDF',title:'Guia ilustrado de nós e ancoragens básicas',desc:'Material original enviado pela Limit é Fogo. Consultar como apoio visual; validar nós, resistência e ângulos no contexto do sistema, normas e fabricante.',file:'Guia-Ilustrado-Nos-e-Ancoragens-NR35.pdf',action:'Abrir guia original →',open:true}
    ].map(m=>`<article class="resource-card material-card"><div class="resource-icon">${m.icon}</div><small>${m.tag}</small><h3>${m.title}</h3><p>${m.desc}</p><a href="assets/biblioteca/${m.file}" ${m.open?'target="_blank" rel="noopener"':'download'}>${m.action}</a></article>`).join('');
    $('#view-biblioteca').innerHTML = `<div class="page-heading"><div><span class="kicker">ACERVO DE APOIO</span><h1>Biblioteca técnica</h1><p>Ferramentas de campo, modelos editáveis, guias visuais e materiais para revisão.</p></div></div><div class="library-toolbar"><label class="search-box"><input id="resourceSearch" type="search" placeholder="Buscar calculadora, APR, PT, checklist, fator de queda..." aria-label="Buscar materiais"></label></div><div class="library-grid" id="resourceGrid">${materials}${cards}</div><div id="resourceDetail"></div><div class="disclaimer"><strong>Uso responsável dos materiais</strong><p>Os arquivos são modelos de apoio e devem ser adaptados ao cenário real, aos procedimentos da organização, à análise de risco, ao projeto do sistema e às instruções dos fabricantes. A calculadora de ZLQ é limitada ao modelo simplificado indicado na própria ferramenta; não libera a atividade nem substitui cálculo de sistema, projeto ou validação técnica.</p></div>`;
    $('#resourceSearch').addEventListener('input', e=>{
      const q=e.target.value.toLocaleLowerCase('pt-BR');
      $$('.resource-card', $('#resourceGrid')).forEach(card=>card.hidden=!card.textContent.toLocaleLowerCase('pt-BR').includes(q));
    });
  }
  function openResource(id){
    const r=NR35.resources.find(x=>x.id===id); if(!r)return;
    resourceOpen=id;
    $('#resourceDetail').innerHTML=`<article class="resource-detail"><button class="resource-close" data-close-resource>Fechar ×</button><span class="section-tag">${r.tag}</span><h3>${r.title}</h3>${r.content}<button class="btn-primary" data-download-resource="${r.id}">Baixar este material (.txt) ↓</button></article>`;
    $('#resourceDetail').scrollIntoView({behavior:'smooth',block:'start'});
  }
  function downloadResource(id){
    const r=NR35.resources.find(x=>x.id===id); if(!r)return;
    const temp=document.createElement('div'); temp.innerHTML=r.content;
    const textContent=`${r.title}\n${'='.repeat(r.title.length)}\n\n${temp.innerText.replace(/\n{3,}/g,'\n\n')}\n\nMaterial demonstrativo de apoio. Consulte a NR-35 vigente e os procedimentos da organização.`;
    const blob=new Blob([textContent],{type:'text/plain;charset=utf-8'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`limit-nr35-${id}.txt`; a.click(); URL.revokeObjectURL(url);
  }
  function renderQuiz(){
    quizIndex=0;quizChoice=null;quizScore=0;quizFinished=false;
    drawQuiz();showView('avaliacao','Revisão e avaliação');
  }
  function drawQuiz(){
    const q=NR35.quiz[quizIndex];
    if(quizFinished){
      const pct=Math.round(quizScore/NR35.quiz.length*100);
      $('#view-avaliacao').innerHTML=`<div class="page-heading"><div><span class="kicker">REVISÃO FINAL</span><h1>Resultado da avaliação</h1><p>Confira seu desempenho e revise as aulas correspondentes às questões que exigem atenção.</p></div></div><div class="quiz-wrap"><section class="quiz-card"><span class="q-counter">AVALIAÇÃO CONCLUÍDA</span><h2>${pct>=75?'Boa revisão. Continue praticando.':'Hora de revisar alguns conceitos.'}</h2><div class="quiz-score">${quizScore}/${NR35.quiz.length}</div><p>Você acertou ${quizScore} de ${NR35.quiz.length} questões (${pct}%). Esta avaliação é demonstrativa e não gera certificado nem comprova capacitação.</p><div class="quiz-actions"><button class="btn-light" data-view="inicio">Voltar ao início</button><button class="btn-light" data-view="certificado">Ver modelo de certificado →</button><button class="btn-primary" data-restart-quiz>Refazer avaliação ↻</button></div></section><aside class="quiz-side"><h3>Próximo passo</h3><p>Use as aulas e a biblioteca para reforçar os pontos que ainda geram dúvida. Na prática, siga sempre os procedimentos da organização e as orientações de profissionais competentes.</p></aside></div>`;
      return;
    }
    $('#view-avaliacao').innerHTML=`<div class="page-heading"><div><span class="kicker">REVISÃO FINAL · ${NR35.quiz.length} QUESTÕES</span><h1>Teste seus conhecimentos</h1><p>Leia cada situação e selecione a alternativa mais adequada com base nos conceitos apresentados.</p></div></div><div class="quiz-wrap"><section class="quiz-card"><span class="q-counter">QUESTÃO ${quizIndex+1} DE ${NR35.quiz.length}</span><h2>${q.q}</h2><div class="quiz-options">${q.opts.map((o,i)=>`<button class="quiz-option ${quizChoice===i?'selected':''}" data-quiz-choice="${i}" ${quizChoice!==null?'disabled':''}><span class="letter">${String.fromCharCode(65+i)}</span><span>${o}</span></button>`).join('')}</div><div class="quiz-feedback ${quizChoice!==null?'show '+(quizChoice===q.correct?'good':'bad'):''}">${quizChoice!==null?`<strong>${quizChoice===q.correct?'Correto.':'Vamos revisar.'}</strong> ${q.why}`:''}</div><div class="quiz-actions"><button class="btn-light" data-view="inicio">Sair da avaliação</button><button class="btn-primary" ${quizChoice===null?'disabled':''} data-quiz-next>${quizIndex===NR35.quiz.length-1?'Ver resultado':'Próxima questão →'}</button></div></section><aside class="quiz-side"><h3>Seu desempenho</h3><div class="quiz-score">${quizScore}</div><p>Respostas corretas até agora.</p><div class="quiz-progress">${NR35.quiz.map((_,i)=>`<span class="${i<quizIndex?'done':''}"></span>`).join('')}</div><p>Esta revisão é uma ferramenta didática do protótipo. Não substitui avaliação formal prevista no processo de capacitação.</p></aside></div>`;
  }
  function chooseQuiz(i){
    if(quizChoice!==null)return;
    quizChoice=i;
    if(i===NR35.quiz[quizIndex].correct)quizScore++;
    drawQuiz();
  }
  function nextQuiz(){
    if(quizChoice===null)return;
    if(quizIndex<NR35.quiz.length-1){quizIndex++;quizChoice=null;drawQuiz();}
    else{quizFinished=true;drawQuiz();}
  }
  function renderCertificate(){
    $('#view-certificado').innerHTML = `
      <div class="page-heading">
        <div><span class="kicker">ENCERRAMENTO · MODELO VISUAL</span><h1>Modelo de certificado</h1>
        <p>Uma proposta visual para apresentar ao final do curso. É apenas uma demonstração de layout — não registra participação, aprovação ou capacitação.</p></div>
        <button class="btn-primary certificate-print" data-print-certificate>Imprimir modelo ↗</button>
      </div>
      <section class="certificate-stage">
        <article class="certificate" aria-label="Modelo visual demonstrativo de certificado">
          <div class="certificate-accent"></div>
          <div class="certificate-inner">
            <div class="certificate-top">
              <div class="certificate-brand"><span class="certificate-brand-mark">LF</span><div><strong>LIMIT É FOGO</strong><small>FORMAÇÃO E SEGURANÇA</small></div></div>
              <span class="certificate-model-tag">MODELO VISUAL</span>
            </div>
            <div class="certificate-rule"></div>
            <p class="certificate-overline">PROPOSTA DE APRESENTAÇÃO</p>
            <h2>CERTIFICADO</h2>
            <p class="certificate-subtitle">NR-35 · TRABALHO EM ALTURA</p>
            <div class="certificate-copy">
              <span>Este espaço seria destinado ao reconhecimento de</span>
              <strong class="certificate-name">NOME DO PARTICIPANTE</strong>
              <span>em uma formação relacionada a planejamento, prevenção e segurança nas atividades em altura.</span>
            </div>
            <div class="certificate-course-line"><span>CONTEÚDO DE REFERÊNCIA</span><strong>TRABALHO EM ALTURA</strong></div>
            <div class="certificate-bottom">
              <span>LIMIT É FOGO <i>·</i> PREPARAÇÃO QUE SE TREINA</span>
              <span>MODELO NÃO EMITIDO</span>
            </div>
          </div>
        </article>
      </section>
      <div class="certificate-note"><strong>Observação:</strong> este protótipo é um ambiente de consulta. O modelo não possui campos de emissão, assinatura, carga horária, validação ou registro e não substitui a capacitação exigida pela NR-35.</div>
    `;
    showView('certificado','Modelo visual de certificado');
  }

  function renderReferences(){
    $('#view-referencias').innerHTML=`<div class="page-heading"><div><span class="kicker">FONTES PRIMÁRIAS</span><h1>Normas e referências</h1><p>Consulte a redação oficial antes de aplicar qualquer orientação ao ambiente de trabalho. A legislação pode receber novas alterações.</p></div></div><div class="ref-list">
      <a class="ref-item" href="https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/nr-35-atualizada-2025-1.pdf" target="_blank" rel="noopener"><div><strong>NR-35 — texto consolidado disponibilizado pelo MTE</strong><small>Texto consolidado disponibilizado pelo MTE; consulte também as portarias posteriores de 2025 e 2026.</small></div><span>↗</span></a>
      <a class="ref-item" href="https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/seguranca-e-saude-no-trabalho/sst-portarias/2026-1/portaria-mte-no-1-259-alteracao-do-anexo-iii-da-nr-35.pdf/@@download/file" target="_blank" rel="noopener"><div><strong>Portaria MTE nº 1.259, de 15 de julho de 2026</strong><small>Treinamento presencial, escadas fixas verticais e regras de transição.</small></div><span>↗</span></a>
      <a class="ref-item" href="https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/seguranca-e-saude-no-trabalho/sst-portarias/2025/portaria-mte-no-1-680-aprova-o-anexo-escadas-nr-35.pdf/@@download/file" target="_blank" rel="noopener"><div><strong>Portaria MTE nº 1.680/2025</strong><small>Talabarte integrado com absorvedor, definição de ZLQ e Anexo III — Escadas de Uso Individual.</small></div><span>↗</span></a>
      <a class="ref-item" href="https://www.gov.br/trabalho-e-emprego/pt-br/noticias-e-conteudo/2026/setembro/trabalho-em-altura-veja-o-que-muda-nos-treinamentos-e-nas-escadas-fixas-verticais" target="_blank" rel="noopener"><div><strong>MTE — O que muda nos treinamentos e nas escadas fixas verticais</strong><small>Comunicado institucional de 2 de setembro de 2026.</small></div><span>↗</span></a>
      <a class="ref-item" href="https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/norma-regulamentadora-no-35-nr-35" target="_blank" rel="noopener"><div><strong>Página oficial da NR-35 no Ministério do Trabalho e Emprego</strong><small>Versão vigente, publicações e manuais de orientação.</small></div><span>↗</span></a>
      <a class="ref-item" href="https://wendellsoares.jor.br/wshub/propostas/limit-e-fogo/resgate-tecnico-industrial/" target="_blank" rel="noopener"><div><strong>Limit é Fogo — referência visual e registros de treinamento</strong><small>Fotografias e identidade visual utilizadas no protótipo.</small></div><span>↗</span></a>
    </div><div class="disclaimer"><strong>Material demonstrativo · não certificador</strong><p>Este protótipo apresenta conteúdo didático de apoio. Não é curso oficial concluído, não emite certificado, não comprova treinamento presencial, avaliação de aptidão ou autorização de trabalho em altura. A capacitação regulamentar exige atendimento à NR-35 e à NR-01, incluindo modalidade presencial conforme item 35.4.5, instrutores com proficiência comprovada e responsabilidade de profissional qualificado ou legalmente habilitado em segurança do trabalho. A aplicação deve ser validada por profissional competente e adequada aos riscos e procedimentos da organização.</p></div>`;
  }
  function openDica(){ $('#dicaPanel').hidden=false; }
  function syncWelcomeAudioButton(){
    const audio = $('#welcomeAudio');
    const button = $('[data-play-welcome]');
    const status = $('#welcomeAudioStatus');
    if(!audio || !button) return;
    const playing = !audio.paused && !audio.ended;
    if(playing){
      button.innerHTML = '<span class="welcome-play-icon" aria-hidden="true">Ⅱ</span> Pausar mensagem';
      button.setAttribute('aria-label','Pausar boas-vindas do Jônatas');
      button.setAttribute('aria-pressed','true');
      if(status) status.textContent = 'Reproduzindo a mensagem de boas-vindas…';
    } else if(audio.ended){
      button.innerHTML = '<span class="welcome-play-icon" aria-hidden="true">↻</span> Ouvir novamente';
      button.setAttribute('aria-label','Ouvir novamente as boas-vindas do Jônatas');
      button.setAttribute('aria-pressed','false');
      if(status) status.textContent = 'Mensagem concluída. Você pode ouvir novamente.';
    } else {
      button.innerHTML = '<span class="welcome-play-icon" aria-hidden="true">▶</span> Ouvir boas-vindas do Jônatas';
      button.setAttribute('aria-label','Ouvir boas-vindas do Jônatas');
      button.setAttribute('aria-pressed','false');
      if(status) status.textContent = 'Uma mensagem rápida do Jônatas · 20 segundos';
    }
  }
  function closeDica(){ $('#dicaPanel').hidden=true; }
  function closeMobileMenu(){ $('#sidebar').classList.remove('open');$('#mobileScrim').classList.remove('show');$('#mobileMenu').setAttribute('aria-expanded','false'); }
  function toggleComplete(id){
    if(completed.has(id))completed.delete(id);else completed.add(id);
    saveProgress();renderNav();renderHome();renderLesson(id);
  }

  document.addEventListener('click', e=>{
    const viewBtn=e.target.closest('[data-view]');
    if(viewBtn){const v=viewBtn.dataset.view;if(v==='avaliacao')renderQuiz();else if(v==='biblioteca'){renderLibrary();showView('biblioteca','Biblioteca técnica');}else if(v==='referencias'){renderReferences();showView('referencias','Normas e referências');}else if(v==='certificado'){renderCertificate();}else{renderHome();showView('inicio','NR-35 · Trabalho em altura');}return;}
    const lessonBtn=e.target.closest('[data-lesson]');
    if(lessonBtn){renderLesson(lessonBtn.dataset.lesson);return;}
    const continueBtn=e.target.closest('[data-continue]');
    if(continueBtn){renderLesson(continueBtn.dataset.continue);return;}
    const moduleCard=e.target.closest('[data-open-module]');
    if(moduleCard){const m=NR35.modules.find(x=>x.id===moduleCard.dataset.openModule);renderLesson(m.lessons[0].id);return;}
    const completeBtn=e.target.closest('[data-toggle-complete]');
    if(completeBtn){toggleComplete(completeBtn.dataset.toggleComplete);return;}
    const resourceBtn=e.target.closest('[data-resource]');
    if(resourceBtn){openResource(resourceBtn.dataset.resource);return;}
    const closeResource=e.target.closest('[data-close-resource]');
    if(closeResource){$('#resourceDetail').innerHTML='';resourceOpen=null;return;}
    const downloadBtn=e.target.closest('[data-download-resource]');
    if(downloadBtn){downloadResource(downloadBtn.dataset.downloadResource);return;}
    const choice=e.target.closest('[data-quiz-choice]');
    if(choice){chooseQuiz(Number(choice.dataset.quizChoice));return;}
    if(e.target.closest('[data-quiz-next]')){nextQuiz();return;}
    if(e.target.closest('[data-restart-quiz]')){renderQuiz();return;}
    const welcomeBtn = e.target.closest('[data-play-welcome]');
    if(welcomeBtn){
      const audio = $('#welcomeAudio');
      if(audio){
        if(audio.paused){
          if(audio.ended) audio.currentTime = 0;
          audio.play().then(syncWelcomeAudioButton).catch(()=>{
            const status = $('#welcomeAudioStatus');
            if(status) status.textContent = 'Não foi possível reproduzir o áudio. Tente novamente.';
          });
        } else {
          audio.pause();
        }
      }
      return;
    }
    if(e.target.closest('[data-open-dica]')){openDica();return;}
    if(e.target.closest('[data-print-certificate]')){window.print();return;}
  });
  $('#mobileMenu').addEventListener('click',()=>{const open=$('#sidebar').classList.toggle('open');$('#mobileScrim').classList.toggle('show',open);$('#mobileMenu').setAttribute('aria-expanded',String(open));});
  $('#mobileScrim').addEventListener('click',closeMobileMenu);
  $('#dicaFab').addEventListener('click',()=>$('#dicaPanel').hidden?openDica():closeDica());
  $('#closeDica').addEventListener('click',closeDica);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeDica();closeMobileMenu();}});

  const welcomeAudio = $('#welcomeAudio');
  if(welcomeAudio){
    ['play','pause','ended'].forEach(eventName => welcomeAudio.addEventListener(eventName, syncWelcomeAudioButton));
  }
  renderNav();renderHome();renderReferences();syncWelcomeAudioButton();
})();
