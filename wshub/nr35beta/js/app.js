/* LIMIT É FOGO · NR-35 beta · experiência de aprendizagem em etapas
   Conteúdo integral preservado, navegação livre, checkpoints opcionais e mobile-first. */
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const assetBase = 'https://wendellsoares.jor.br/wshub/propostas/limit-e-fogo/resgate-tecnico-industrial/assets/';
  const avatarBase = 'assets/avatars/';
  const allLessons = NR35.modules.flatMap(module => module.lessons.map(lesson => ({ ...lesson, module })));
  const totalLessons = allLessons.length;
  const storeKey = 'limit-nr35-demo-progress-v1';
  const stepNames = ['Entenda', 'Explore', 'Decida', 'Aplique', 'Confira'];
  const stepDescriptions = [
    'O conceito essencial desta aula.',
    'Os elementos que precisam ser observados.',
    'A decisão técnica diante do cenário.',
    'A aplicação prática do conteúdo.',
    'Um checkpoint rápido para revisar.'
  ];

  const checkpoints = {
    a1: { q: 'Quando uma atividade entra no critério de aplicação da NR-35?', opts: ['Sempre que o trabalhador estiver acima de 1 metro.', 'Quando houver diferença de nível acima de 2 metros e risco de queda.', 'Somente quando a atividade ocorrer em telhados.'], correct: 1, why: 'O critério apresentado combina diferença de nível superior a 2,0 metros em relação ao nível inferior e existência de risco de queda.' },
    a2: { q: 'Qual alternativa representa uma responsabilidade da organização?', opts: ['Transferir toda a prevenção ao trabalhador.', 'Assegurar análise de risco, medidas de prevenção e autorização aplicável.', 'Permitir que cada equipe escolha seu próprio procedimento.'], correct: 1, why: 'A organização deve estruturar as medidas de prevenção, avaliar o cenário, definir responsabilidades e assegurar que o serviço só comece após a adoção dos controles necessários.' },
    a3: { q: 'Quais condições precisam estar alinhadas para a autorização?', opts: ['Experiência, rapidez e disponibilidade.', 'Uso de EPI, tempo de serviço e indicação do colega.', 'Capacitação, aptidão e autorização formal.'], correct: 2, why: 'A aula diferencia três condições: capacitação, aptidão de saúde e autorização formal da organização.' },
    a4: { q: 'Surge uma condição de risco não prevista que não pode ser neutralizada imediatamente. Qual é a conduta?', opts: ['Concluir rapidamente a tarefa.', 'Suspender o trabalho, comunicar e reavaliar antes de liberar novamente.', 'Trocar o EPI por outro sem revisar a análise.'], correct: 1, why: 'A condição exige suspensão, comunicação e nova avaliação. Pressa ou improviso não substituem o controle do risco.' },
    a5: { q: 'Qual é a ordem da hierarquia de prevenção apresentada na aula?', opts: ['Evitar o trabalho em altura; eliminar o risco de queda; minimizar as consequências.', 'Escolher o SPIQ; emitir a PT; avaliar o local.', 'Usar EPI; sinalizar; avaliar se existe alternativa.'], correct: 0, why: 'A hierarquia começa pela possibilidade de evitar o trabalho em altura. Se isso não for possível, busca eliminar o risco de queda e, depois, minimizar suas consequências.' },
    a6: { q: 'O que torna uma Análise de Risco útil?', opts: ['Repetir um formulário padrão sem observar o local.', 'Descrever a tarefa e o cenário reais, incluindo entorno, controles, clima e emergência.', 'Considerar apenas o equipamento que será utilizado.'], correct: 1, why: 'A AR precisa refletir a tarefa e as condições reais. Deve considerar o local, o entorno, os sistemas de proteção, as interferências e a resposta a emergências.' },
    a7: { q: 'Em qual situação a aula indica a necessidade de Permissão de Trabalho?', opts: ['Em atividade não rotineira, previamente autorizada.', 'Em qualquer atividade rotineira, sem exceção.', 'Somente depois de uma ocorrência.'], correct: 0, why: 'A aula diferencia atividades rotineiras, tratadas por procedimento operacional, e atividades não rotineiras, previamente autorizadas por PT.' },
    a8: { q: 'O que deve acontecer quando o clima ou o entorno mudam e alteram o risco?', opts: ['Manter a liberação original sem nova verificação.', 'A equipe deve compensar a mudança trabalhando mais rápido.', 'Reavaliar as condições e revisar as medidas antes de continuar.'], correct: 2, why: 'Condições ambientais, superfícies, circulação e atividades simultâneas fazem parte do cenário. Mudanças relevantes exigem reavaliação.' },
    a9: { q: 'Como deve ser escolhida a solução de proteção contra quedas?', opts: ['Pelo equipamento mais conhecido pela equipe.', 'Pela análise de risco, finalidade da tarefa e condições reais do local.', 'Sempre pelo sistema individual, independentemente do cenário.'], correct: 1, why: 'A seleção do SPQ, SPCQ ou SPIQ depende da análise de risco, da atividade e das condições do local.' },
    a10: { q: 'O que deve orientar a seleção dos componentes do SPIQ?', opts: ['Compatibilidade entre componentes, tarefa, usuário e limitações do fabricante.', 'Apenas o preço e a disponibilidade do equipamento.', 'A aparência externa dos componentes.'], correct: 0, why: 'Os componentes precisam funcionar como um sistema compatível e ser selecionados conforme a tarefa, a análise de risco e as instruções do fabricante.' },
    a11: { q: 'É aceitável escolher uma tubulação ou guarda-corpo como ancoragem apenas por parecer resistente?', opts: ['Sim, se estiver próximo do local de trabalho.', 'Sim, desde que o trabalhador tenha experiência.', 'Não. A adequação precisa de avaliação técnica e documentação aplicável.'], correct: 2, why: 'A aparência não comprova capacidade. O sistema de ancoragem deve ser avaliado conforme estrutura, forças, finalidade, documentação e responsabilidade técnica aplicável.' },
    a12: { q: 'Qual é a conduta diante de um componente do SPIQ com defeito ou que sofreu impacto de queda?', opts: ['Continuar usando se o defeito parecer pequeno.', 'Retirar de uso e seguir os critérios técnicos, normativos e do fabricante.', 'Reparar improvisadamente no local.'], correct: 1, why: 'Elementos com defeitos, degradação ou deformações devem ser retirados de uso. Componentes submetidos a impacto de queda seguem os critérios de inutilização e descarte indicados na norma e pelo fabricante.' },
    a13: { q: 'O que deve orientar a análise de risco para uso de escadas?', opts: ['Finalidade, frequência, características da escada, tarefa e condições reais de uso.', 'Somente a altura total da escada.', 'A experiência do trabalhador, sem necessidade de avaliar o ambiente.'], correct: 0, why: 'A análise precisa considerar a finalidade da escada, as condições de uso, a tarefa, o ambiente e as medidas de prevenção aplicáveis.' },
    a14: { q: 'O que precisa estar previsto no planejamento de emergência?', opts: ['Apenas um telefone para chamar ajuda.', 'Equipe, recursos, tempo estimado, técnicas apropriadas e redução do tempo de suspensão inerte.', 'Somente o equipamento de proteção individual do trabalhador.'], correct: 1, why: 'A resposta a emergências deve ser planejada para o cenário, com equipe, recursos, técnicas e meios para reduzir o tempo de suspensão inerte.' },
    a15: { q: 'No caso da cobertura após chuva, qual é a decisão mais adequada?', opts: ['Iniciar porque a equipe já conhece o prédio.', 'Caminhar com cuidado sobre a parte translúcida.', 'Não liberar até verificar as condições, revisar os controles e eliminar condições impeditivas.'], correct: 2, why: 'A programação e a familiaridade com o local não substituem a verificação atual. A atividade só pode ser considerada após avaliação e implementação dos controles.' },
    a16: { q: 'Qual deve ser o critério para liberar a atividade?', opts: ['Confirmar requisitos, documentação, equipe, sistemas e condições reais; suspender se houver risco não controlado.', 'Liberar se a equipe estiver com pressa e os EPIs estiverem disponíveis.', 'Liberar primeiro e completar os registros depois.'], correct: 0, why: 'A liberação depende da verificação integrada. Requisito essencial não atendido ou risco não controlado impede o início ou exige suspensão.' }
  };

  let completed = new Set();
  let stepByLesson = {};
  let visitedSteps = {};
  let answers = {};
  let practiceChecks = {};
  let notes = {};
  let lastLesson = allLessons[0]?.id || '';
  let currentLesson = lastLesson;
  let currentView = 'inicio';
  let quizIndex = 0, quizChoice = null, quizScore = 0, quizFinished = false;
  let toastTimer = 0;

  try {
    const saved = JSON.parse(localStorage.getItem(storeKey) || 'null');
    if (Array.isArray(saved)) {
      completed = new Set(saved);
    } else if (saved && typeof saved === 'object') {
      completed = new Set(Array.isArray(saved.completed) ? saved.completed : []);
      stepByLesson = saved.stepByLesson || {};
      visitedSteps = saved.visitedSteps || {};
      answers = saved.answers || {};
      practiceChecks = saved.practiceChecks || {};
      notes = saved.notes || {};
      lastLesson = saved.lastLesson || lastLesson;
    }
  } catch (_) {}

  function saveProgress() {
    try {
      localStorage.setItem(storeKey, JSON.stringify({
        completed: [...completed], stepByLesson, visitedSteps, answers,
        practiceChecks, notes, lastLesson
      }));
    } catch (_) {}
    updateProgress();
  }

  function countVisitedSteps() {
    return Object.values(visitedSteps).reduce((sum, list) => sum + (Array.isArray(list) ? new Set(list).size : 0), 0);
  }

  function getPoints() {
    const correct = Object.entries(answers).filter(([id, choice]) => checkpoints[id] && Number(choice) === checkpoints[id].correct).length;
    return completed.size * 50 + countVisitedSteps() * 10 + correct * 15;
  }

  function updateProgress() {
    const pct = Math.round((completed.size / totalLessons) * 100);
    const percent = $('#sidePercent');
    if (percent) percent.textContent = pct + '%';
    const count = $('#sideCount');
    if (count) count.textContent = `${completed.size} de ${totalLessons} aulas`;
    const bar = $('#sideProgress');
    if (bar) bar.style.width = pct + '%';
    const points = $('#topPoints');
    if (points) points.textContent = `${getPoints()} XP`;
    const topProgress = $('#topProgress');
    if (topProgress) topProgress.textContent = `${completed.size}/${totalLessons} aulas`;
    $$('.nav-module').forEach(el => {
      const module = NR35.modules.find(item => item.id === el.dataset.module);
      if (!module) return;
      const done = module.lessons.filter(lesson => completed.has(lesson.id)).length;
      const target = el.querySelector('.module-completion');
      if (target) target.textContent = `${done}/${module.lessons.length}`;
    });
  }

  function moduleForLesson(id) { return NR35.modules.find(module => module.lessons.some(lesson => lesson.id === id)); }
  function lessonById(id) { return allLessons.find(item => item.id === id); }

  function setActiveNav(view, lessonId) {
    $$('.nav-link').forEach(button => button.classList.toggle('active', button.dataset.view === view));
    $$('.lesson-nav').forEach(button => button.classList.toggle('active', button.dataset.lesson === lessonId));
    if (lessonId) {
      const module = moduleForLesson(lessonId);
      const details = module ? $(`details[data-module="${module.id}"]`) : null;
      if (details) details.open = true;
    }
  }

  function showView(view, title) {
    currentView = view;
    $$('.view').forEach(section => section.classList.toggle('active', section.id === `view-${view}`));
    const titles = {
      inicio: 'NR-35 · Trabalho em altura',
      aula: 'Trilha de aprendizagem',
      biblioteca: 'Biblioteca técnica',
      avaliacao: 'Revisão e avaliação',
      referencias: 'Normas e referências',
      certificado: 'Modelo visual de certificado'
    };
    $('#topTitle').textContent = title || titles[view] || titles.inicio;
    setActiveNav(view, view === 'aula' ? currentLesson : null);
    $('#main').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    closeMobileMenu();
  }

  function renderNav() {
    const html = NR35.modules.map(module => {
      const done = module.lessons.filter(lesson => completed.has(lesson.id)).length;
      return `<details class="nav-module" data-module="${module.id}" open>
        <summary><span class="module-number">${module.number}</span><span class="module-summary-title">${module.title}</span><span class="module-open-badge">LIVRE</span><span class="module-completion">${done}/${module.lessons.length}</span></summary>
        <div class="nav-lessons">${module.lessons.map((lesson, index) => `
          <button type="button" class="lesson-nav ${completed.has(lesson.id) ? 'done' : ''}" data-lesson="${lesson.id}" aria-label="Abrir aula ${lesson.title}">
            <span class="lesson-nav-dot">${completed.has(lesson.id) ? '✓' : String(index + 1).padStart(2, '0')}</span>
            <span class="lesson-nav-copy">${lesson.title}<small>${completed.has(lesson.id) ? 'Concluída' : 'Acesso livre'}</small></span>
          </button>`).join('')}</div>
      </details>`;
    }).join('');
    $('#moduleNav').innerHTML = html;
    updateProgress();
  }

  function notify(message) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function renderHome() {
    const done = completed.size;
    const resume = lessonById(lastLesson) || allLessons.find(item => !completed.has(item.id)) || allLessons[0];
    const cards = NR35.modules.map(module => {
      const count = module.lessons.filter(lesson => completed.has(lesson.id)).length;
      const pct = Math.round(count / module.lessons.length * 100);
      return `<article class="module-card" data-open-module="${module.id}" tabindex="0" role="button" aria-label="Abrir módulo ${module.title}">
        <div class="module-card-top"><img src="${assetBase}${module.image}" alt="Imagem de apoio do módulo ${module.title}" loading="lazy" onerror="this.style.display='none'"><span>${module.number}</span><b class="module-open-badge">ACESSO LIVRE</b></div>
        <div class="module-card-body"><small>MÓDULO ${module.number} · ${module.lessons.length} AULAS</small><h3>${module.title}</h3><p>${module.short}</p>
          <div class="module-card-progress"><span style="width:${pct}%"></span></div>
          <div class="module-card-foot"><span>${count} de ${module.lessons.length} concluídas</span><b>→</b></div></div>
      </article>`;
    }).join('');
    const visited = countVisitedSteps();
    $('#view-inicio').innerHTML = `
      <section class="hero">
        <div class="hero-bg"></div>
        <div class="hero-content"><span class="hero-kicker">FORMAÇÃO · SEGURANÇA DO TRABALHO</span>
          <h1>TRABALHO EM<br><span>ALTURA</span></h1>
          <p>Planejamento, prevenção e tomada de decisão para atividades com risco de queda. Aprenda a reconhecer perigos, compreender os sistemas de proteção e agir com responsabilidade.</p>
          <div class="hero-actions">
            <button class="btn-primary" data-continue="${resume.id}">Retomar aprendizagem <b>→</b></button>
            <button class="btn-ghost" data-view="biblioteca">Explorar biblioteca</button>
            <button class="btn-ghost intro-replay" data-replay-intro>Rever apresentação</button>
          </div>
        </div>
        <div class="hero-stats"><div class="hero-stat"><strong>04</strong><span>Módulos</span></div><div class="hero-stat"><strong>16</strong><span>Aulas</span></div><div class="hero-stat"><strong>05</strong><span>Passos por aula</span></div></div>
      </section>
      <section class="journey-overview">
        <div class="journey-overview-head"><div><span class="section-tag">SUA JORNADA</span><h2>Aprenda por etapas</h2></div><span class="free-access">16 aulas liberadas</span></div>
        <p>Avance passo a passo ou abra diretamente qualquer aula, módulo ou material. Nenhuma etapa fica bloqueada nesta versão de consulta.</p>
        <div class="journey-metrics"><div><strong>${done}/${totalLessons}</strong><span>Aulas concluídas</span></div><div><strong>${visited}/80</strong><span>Etapas visitadas</span></div><div><strong>${getPoints()}</strong><span>Pontos acumulados</span></div></div>
      </section>
      <div class="section-head"><div><span class="section-tag">TRILHA DE APRENDIZAGEM</span><h2>Escolha um módulo</h2></div><p>Os conteúdos seguem uma sequência didática, mas permanecem totalmente abertos para consulta e revisão.</p></div>
      <div class="module-grid">${cards}</div>
      <div class="home-lower">
        <section class="panel"><h3>Retome de onde parou</h3><div class="resume-row"><img class="resume-thumb" src="${assetBase}${resume.image}" alt="" loading="lazy"><div class="resume-copy"><small>${resume.module.number} · ${resume.module.title}</small><strong>${resume.title}</strong><p>Passo ${(Number(stepByLesson[resume.id]) || 0) + 1} de 5 · ${resume.duration}</p></div><button class="continue" data-continue="${resume.id}">Continuar →</button></div></section>
        <section class="notice"><strong>Importante · material demonstrativo</strong>Este ambiente apresenta conteúdo de apoio à aprendizagem. Não substitui capacitação presencial, avaliação de aptidão, autorização formal, análise de risco, procedimentos da organização ou treinamento prático específico.</section>
      </div>
      <div class="dica-card"><div class="dica-avatar"><img class="jonatas-avatar" src="${avatarBase}jonatas-aponta-direita.webp" alt="Jônatas apontando para o conteúdo" loading="lazy"></div><div class="dica-copy"><small>LIMIT É FOGO · DICA EXTRA</small><h3>Segurança também se aprende por analogias.</h3><p>Ao longo das aulas, Jônatas aparece com observações rápidas para transformar conceitos técnicos em decisões mais fáceis de lembrar.</p></div></div>
    `;
    updateProgress();
  }

  function extractSections(body) {
    const holder = document.createElement('div');
    holder.innerHTML = body || '';
    const sections = [];
    let current = null;
    let opening = '';
    [...holder.childNodes].forEach(node => {
      if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'H3') {
        if (current) sections.push(current);
        current = { title: node.textContent.trim(), html: node.outerHTML };
      } else {
        const markup = node.nodeType === Node.ELEMENT_NODE ? node.outerHTML : node.textContent;
        if (current) current.html += markup;
        else opening += markup;
      }
    });
    if (current) sections.push(current);
    if (opening.trim()) sections.unshift({ title: 'Contexto essencial', html: opening });
    return sections;
  }

  function practiceMarkup(lesson) {
    const checks = [
      'Conferi a tarefa e as condições reais do local.',
      'Identifiquei as medidas de prevenção e os limites do procedimento.',
      'Sei quando interromper a atividade e a quem comunicar.'
    ];
    const saved = Array.isArray(practiceChecks[lesson.id]) ? practiceChecks[lesson.id] : [];
    const done = checks.filter((_, index) => saved.includes(index)).length;
    return `<section class="practice-card">
      <div class="practice-card-head"><span class="stage-symbol">04</span><div><small>MISSÃO DE CAMPO</small><h3>Transforme o conteúdo em verificação</h3></div><span class="practice-count">${done}/3</span></div>
      <p>Use esta lista como exercício de raciocínio. A aplicação real depende da análise do cenário, dos procedimentos da organização e da orientação técnica competente.</p>
      <div class="practice-checks">${checks.map((label, index) => `<label class="practice-check"><input type="checkbox" data-practice-check="${index}" ${saved.includes(index) ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div>
      <label class="practice-note-label" for="practiceNote">Anotação de revisão (salva neste navegador)</label>
      <textarea id="practiceNote" class="practice-note" data-practice-note="${lesson.id}" rows="3" placeholder="Registre uma observação ou dúvida desta aula...">${escapeHTML(notes[lesson.id] || '')}</textarea>
      <div class="practice-card-foot"><span>Checklist opcional · não libera nem bloqueia aulas</span><b>${done === 3 ? 'Etapa revisada ✓' : 'Marque os pontos conferidos'}</b></div>
    </section>`;
  }

  function decisionMarkup(lesson) {
    const avatarVariants = ['jonatas-pensativo.webp', 'jonatas-indica.webp', 'jonatas-aponta-esquerda.webp'];
    const index = allLessons.findIndex(item => item.id === lesson.id);
    const avatar = `${avatarBase}${avatarVariants[index % avatarVariants.length]}`;
    return `<section class="decision-card">
      <div class="decision-avatar"><img src="${avatar}" alt="Jônatas apresenta uma dica de aplicação" loading="lazy"></div>
      <div class="decision-copy"><span class="section-tag">DICA EXTRA · JÔNATAS</span><h3>Leve esta ideia para o cenário real</h3><p>${lesson.tip}</p><small>Antes de decidir, observe o contexto, confirme os controles e respeite os limites de sua autorização.</small></div>
    </section>`;
  }

  function checkpointMarkup(lesson) {
    const question = checkpoints[lesson.id] || {
      q: 'Qual deve ser a prioridade quando houver dúvida sobre a segurança da atividade?',
      opts: ['Interromper e buscar avaliação técnica antes de iniciar ou continuar.', 'Improvisar uma solução para não atrasar o serviço.', 'Prosseguir se o trabalhador tiver experiência.'],
      correct: 0,
      why: 'A atividade depende de condições avaliadas e controles implementados. Dúvidas ou riscos não controlados exigem avaliação antes da liberação.'
    };
    const selected = answers[lesson.id] === undefined ? null : Number(answers[lesson.id]);
    const correct = selected !== null && selected === question.correct;
    return `<section class="checkpoint-card">
      <div class="checkpoint-head"><span class="stage-symbol">05</span><div><small>CHECKPOINT · ${lesson.id.toUpperCase()}</small><h3>Confira o que ficou desta aula</h3></div><span class="checkpoint-points">+15 XP</span></div>
      <p class="checkpoint-question">${question.q}</p>
      <div class="checkpoint-options">${question.opts.map((option, index) => `<button type="button" class="checkpoint-option ${selected === index ? (correct ? 'correct' : 'incorrect') : ''}" data-checkpoint-choice="${index}" ${selected !== null ? 'disabled' : ''}><span>${String.fromCharCode(65 + index)}</span>${option}</button>`).join('')}</div>
      ${selected !== null ? `<div class="checkpoint-feedback ${correct ? 'success' : 'review'}"><strong>${correct ? 'Boa! Resposta correta.' : 'Vale revisar este ponto.'}</strong><p>${question.why}</p>${!correct ? '<button type="button" class="checkpoint-retry" data-checkpoint-retry>Refazer checkpoint</button>' : '<span class="checkpoint-earned">Checkpoint concluído</span>'}</div>` : '<p class="checkpoint-hint">Escolha uma alternativa para receber o feedback imediato. Você pode continuar a qualquer momento.</p>'}
    </section>`;
  }

  function stageMarkup(lesson, sections, step) {
    const section = sections[step];
    if (step < sections.length && step < 4) {
      return `<article class="stage-content">${section.html}</article>${step === 1 ? `<div class="stage-callout"><strong>Observe:</strong> não memorize apenas a regra. Relacione o conteúdo com a tarefa, o ambiente e as condições reais de execução.</div>` : ''}${step === 3 ? practiceMarkup(lesson) : ''}`;
    }
    if (step === 2) return `${decisionMarkup(lesson)}${sections.slice(2, 3).map(item => `<article class="stage-content">${item.html}</article>`).join('')}`;
    if (step === 3) return `${sections.slice(3).map(item => `<article class="stage-content">${item.html}</article>`).join('')}${practiceMarkup(lesson)}`;
    return `${sections.slice(4).map(item => `<article class="stage-content">${item.html}</article>`).join('')}${checkpointMarkup(lesson)}`;
  }

  function renderLesson(id) {
    const item = lessonById(id);
    if (!item) return;
    currentLesson = id;
    lastLesson = id;
    const index = allLessons.findIndex(lesson => lesson.id === id);
    const previous = allLessons[index - 1];
    const next = allLessons[index + 1];
    const step = Math.max(0, Math.min(4, Number(stepByLesson[id]) || 0));
    stepByLesson[id] = step;
    if (!Array.isArray(visitedSteps[id])) visitedSteps[id] = [];
    if (!visitedSteps[id].includes(step)) visitedSteps[id].push(step);
    const sections = extractSections(item.body);
    const done = completed.has(id);
    const pct = Math.round((completed.size / totalLessons) * 100);
    const lessonAvatar = `${avatarBase}${['jonatas-aponta-direita.webp', 'jonatas-pensativo.webp', 'jonatas-indica.webp', 'jonatas-aponta-esquerda.webp', 'jonatas-positivo.webp'][index % 5]}`;
    const stepTrack = stepNames.map((name, stepIndex) => `
      <button type="button" class="step-pill ${visitedSteps[id].includes(stepIndex) && stepIndex !== step ? 'done' : ''} ${stepIndex === step ? 'active' : ''}" data-step="${stepIndex}" aria-current="${stepIndex === step ? 'step' : 'false'}" aria-label="Abrir passo ${stepIndex + 1}: ${name}">
        <span class="bar"></span><span>${stepIndex + 1}. ${name}</span>
      </button>`).join('');
    const previousAction = step > 0
      ? '<button type="button" class="btn-light" data-action="previous-step">← Voltar</button>'
      : '<button type="button" class="btn-light" data-action="course-map">← Mapa do curso</button>';
    const nextAction = step < 4
      ? `<button type="button" class="btn-primary" data-action="next-step">Próximo passo <b>→</b></button>`
      : `${done ? '<button type="button" class="btn-complete done" disabled>✓ Aula concluída</button>' : '<button type="button" class="btn-complete" data-action="complete-lesson">Marcar aula concluída</button>'}${next ? `<button type="button" class="btn-next" data-continue="${next.id}">Próxima aula →</button>` : '<button type="button" class="btn-next" data-view="avaliacao">Ir para revisão →</button>'}`;

    $('#view-aula').innerHTML = `
      <div class="lesson-intro">
        <div><span class="kicker">MÓDULO ${item.module.number} · ${item.module.title.toUpperCase()} · AULA ${String(index + 1).padStart(2, '0')}</span><h1>${item.title}</h1><p>${item.intro}</p></div>
        <span class="lesson-index">AULA ${String(index + 1).padStart(2, '0')} / ${totalLessons}</span>
      </div>
      <div class="lesson-journey-bar">
        <div class="lesson-journey-meta"><span>Jornada desta aula</span><strong>Passo ${step + 1} de 5</strong></div>
        <nav class="step-track" aria-label="Passos desta aula">${stepTrack}</nav>
      </div>
      <div class="lesson-layout lesson-layout-app">
        <div class="lesson-main">
          <div class="lesson-hero lesson-hero-compact"><img src="${assetBase}${item.image}" alt="Imagem de apoio: ${item.title}" loading="lazy" onerror="this.style.display='none'"><div class="lesson-hero-label"><small>${step + 1} · ${stepNames[step].toUpperCase()} · ${item.duration.toUpperCase()}</small><h2>${stepNames[step]}</h2><p>${stepDescriptions[step]}</p></div><span class="lesson-hero-number">${String(step + 1).padStart(2, '0')}</span></div>
          <section class="stage-panel" aria-live="polite"><div class="stage-panel-head"><div><span class="section-tag">ETAPA ${step + 1} · ${stepNames[step].toUpperCase()}</span><h2>${step === 4 ? 'Feche o ciclo de aprendizagem' : step === 3 ? 'Aplique ao contexto de trabalho' : step === 2 ? 'Pense na decisão correta' : step === 1 ? 'Explore os pontos importantes' : 'Comece pelo fundamento'}</h2></div><span class="stage-status">${done ? 'AULA CONCLUÍDA ✓' : 'ACESSO LIVRE'}</span></div>
            <div class="stage-panel-body">${stageMarkup(item, sections, step)}</div>
            <div class="stage-action-bar">${previousAction}<span class="stage-action-progress">${visitedSteps[id].length}/5 etapas visitadas</span>${nextAction}</div>
          </section>
        </div>
        <aside class="lesson-aside lesson-aside-app">
          <section class="panel lesson-progress-panel"><div class="lesson-progress"><span>Progresso geral</span><b>${pct}%</b></div><div class="progress-track"><span style="width:${pct}%"></span></div><p>${completed.size} de ${totalLessons} aulas concluídas. Seu avanço fica salvo neste navegador.</p><div class="lesson-xp-line"><strong>${getPoints()} XP</strong><span>pontos de aprendizagem</span></div></section>
          <section class="panel lesson-map-panel"><h3>Mapa desta aula</h3><div class="mini-step-list">${stepNames.map((name, stepIndex) => `<button type="button" class="mini-step ${stepIndex === step ? 'current' : ''} ${visitedSteps[id].includes(stepIndex) ? 'seen' : ''}" data-step="${stepIndex}"><span>${visitedSteps[id].includes(stepIndex) ? '✓' : String(stepIndex + 1).padStart(2, '0')}</span><b>${name}</b><small>${stepDescriptions[stepIndex]}</small></button>`).join('')}</div><p class="free-note">Todos os passos e aulas estão liberados para consulta.</p></section>
          <div class="tip-box tip-box-app"><img class="jonatas-avatar" src="${lessonAvatar}" alt="Jônatas apresenta uma dica extra" loading="lazy"><div><small>DICA DE JÔNATAS</small><strong>Guarde esta ideia</strong><p>${item.tip}</p></div></div>
        </aside>
      </div>`;

    $('#globalDica').textContent = item.tip;
    saveProgress();
    showView('aula', `Módulo ${item.module.number} · ${item.title}`);
    setActiveNav('aula', id);
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  }

  function renderLibrary() {
    const cards = NR35.resources.map(resource => `<article class="resource-card"><div class="resource-icon">${resource.icon}</div><small>${resource.tag}</small><h3>${resource.title}</h3><p>${resource.desc}</p><button type="button" data-resource="${resource.id}">Abrir material →</button></article>`).join('');
    const materials = [
      { icon: '◉', tag: 'FERRAMENTA INTERATIVA', title: 'Calculadora de ZLQ', desc: 'Informe os parâmetros confirmados do talabarte, absorvedor, distância dorsal aos pés, margem e flecha dinâmica quando aplicável.', file: 'Calculadora-ZLQ.html', action: 'Abrir calculadora →', open: true },
      { icon: '✎', tag: 'MODELO EDITÁVEL · WORD', title: 'Modelo de APR / Análise de Risco', desc: 'Documento editável com etapas da tarefa, perigos, controles, matriz de risco da organização, SPIQ, ZLQ e plano de emergência.', file: 'Modelo-Editavel-APR-Analise-de-Risco-NR35.docx', action: 'Baixar modelo (.docx)' },
      { icon: '✎', tag: 'MODELO EDITÁVEL · WORD', title: 'Modelo de Permissão de Trabalho', desc: 'PT editável para atividades não rotineiras, com equipe, pré-requisitos, medidas, emergência, liberação e encerramento.', file: 'Modelo-Editavel-PT-Permissao-de-Trabalho-NR35.docx', action: 'Baixar modelo (.docx)' },
      { icon: '✓', tag: 'CHECKLIST · CELULAR', title: 'Checklist pré-uso de EPIs', desc: 'Lista responsiva para preencher no celular, avaliar conformidade e imprimir ou salvar em PDF.', file: 'Checklist-Inspecao-Pre-Uso-EPI.html', action: 'Abrir checklist →', open: true },
      { icon: '✓', tag: 'CHECKLIST · IMPRESSÃO', title: 'Checklist pré-uso de EPIs — PDF', desc: 'Versão para prancheta, com campos de identificação, conferência e registro de reprovação.', file: 'Checklist-Inspecao-Pre-Uso-EPI.pdf', action: 'Baixar checklist (.pdf)' },
      { icon: '↕', tag: 'GUIA VISUAL · PDF', title: 'Fator de queda: 0, 1 e 2', desc: 'Guia ilustrado com posicionamento da ancoragem, leitura dos fatores e erros comuns de campo.', file: 'Guia-Visual-Fator-de-Queda-0-1-2-NR35.pdf', action: 'Baixar guia (.pdf)' },
      { icon: '⚠', tag: 'EMERGÊNCIA · PDF', title: 'Fluxograma pós-queda e emergência', desc: 'Protocolo visual de acionamento, isolamento, resgate planejado, atendimento e preservação dos equipamentos.', file: 'Fluxograma-Pos-Queda-e-Emergencia-NR35.pdf', action: 'Baixar fluxograma (.pdf)' },
      { icon: '▦', tag: 'MATRIZ TÉCNICA · PDF', title: 'Escolha de SPIQ por atividade', desc: 'Matriz comparativa para telhado, andaime, escada fixa, linhas de vida e plataforma elevatória.', file: 'Matriz-Escolha-de-SPIQ-por-Atividade-NR35.pdf', action: 'Baixar matriz (.pdf)' },
      { icon: '▦', tag: 'PLANILHA EDITÁVEL', title: 'Matriz de escolha de SPIQ — Excel', desc: 'Tabela editável para análise, comparação e adaptação ao procedimento da organização.', file: 'Matriz-Escolha-de-SPIQ-por-Atividade-NR35.xlsx', action: 'Baixar planilha (.xlsx)' },
      { icon: '✓', tag: 'SIMULADO · INTERATIVO', title: 'Simulado comentado NR-35', desc: '23 questões com alternativas, feedback imediato, gabarito explicado e referência normativa.', file: 'Simulado-Interativo-Comentado-NR35.html', action: 'Fazer simulado →', open: true },
      { icon: '▤', tag: 'SIMULADO · PDF', title: 'Banco de questões comentadas', desc: 'Versão para leitura e impressão, com 23 questões, gabaritos, justificativas e itens normativos.', file: 'Simulado-Comentado-NR35-23-Questoes.pdf', action: 'Baixar simulado (.pdf)' },
      { icon: '⌁', tag: 'MATERIAL ORIGINAL · PDF', title: 'Guia ilustrado de nós e ancoragens básicas', desc: 'Material original enviado pela Limit é Fogo. Consultar como apoio visual; validar nós, resistência e ângulos no contexto do sistema, normas e fabricante.', file: 'Guia-Ilustrado-Nos-e-Ancoragens-NR35.pdf', action: 'Abrir guia original →', open: true }
    ].map(material => `<article class="resource-card material-card"><div class="resource-icon">${material.icon}</div><small>${material.tag}</small><h3>${material.title}</h3><p>${material.desc}</p><a href="assets/biblioteca/${material.file}" ${material.open ? 'target="_blank" rel="noopener"' : 'download'}>${material.action}</a></article>`).join('');

    $('#view-biblioteca').innerHTML = `<div class="page-heading"><div><span class="kicker">ACERVO DE APOIO</span><h1>Biblioteca técnica</h1><p>Ferramentas de campo, modelos editáveis, guias visuais e materiais para revisão.</p></div></div><div class="library-toolbar"><label class="search-box"><input id="resourceSearch" type="search" placeholder="Buscar calculadora, APR, PT, checklist, fator de queda..." aria-label="Buscar materiais"></label></div><div class="library-grid" id="resourceGrid">${materials}${cards}</div><div id="resourceDetail"></div><div class="disclaimer"><strong>Uso responsável dos materiais</strong><p>Os arquivos são modelos de apoio e devem ser adaptados ao cenário real, aos procedimentos da organização, à análise de risco, ao projeto do sistema e às instruções dos fabricantes. A calculadora de ZLQ é limitada ao modelo simplificado indicado na própria ferramenta; não libera a atividade nem substitui cálculo de sistema, projeto ou validação técnica.</p></div>`;
    $('#resourceSearch').addEventListener('input', event => {
      const query = event.target.value.toLocaleLowerCase('pt-BR');
      $$('.resource-card', $('#resourceGrid')).forEach(card => { card.hidden = !card.textContent.toLocaleLowerCase('pt-BR').includes(query); });
    });
  }

  function openResource(id) {
    const resource = NR35.resources.find(item => item.id === id);
    if (!resource) return;
    $('#resourceDetail').innerHTML = `<article class="resource-detail"><button type="button" class="resource-close" data-close-resource>Fechar ×</button><span class="section-tag">${resource.tag}</span><h3>${resource.title}</h3>${resource.content}<button type="button" class="btn-primary" data-download-resource="${resource.id}">Baixar este material (.txt) ↓</button></article>`;
    $('#resourceDetail').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function downloadResource(id) {
    const resource = NR35.resources.find(item => item.id === id);
    if (!resource) return;
    const temp = document.createElement('div');
    temp.innerHTML = resource.content;
    const textContent = `${resource.title}\n${'='.repeat(resource.title.length)}\n\n${temp.innerText.replace(/\n{3,}/g, '\n\n')}\n\nMaterial demonstrativo de apoio. Consulte a NR-35 vigente e os procedimentos da organização.`;
    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `limit-nr35-${id}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function renderQuiz() {
    quizIndex = 0;
    quizChoice = null;
    quizScore = 0;
    quizFinished = false;
    drawQuiz();
    showView('avaliacao', 'Revisão e avaliação');
  }

  function drawQuiz() {
    const question = NR35.quiz[quizIndex];
    if (quizFinished) {
      const percent = Math.round(quizScore / NR35.quiz.length * 100);
      $('#view-avaliacao').innerHTML = `<div class="page-heading"><div><span class="kicker">REVISÃO FINAL</span><h1>Resultado da avaliação</h1><p>Confira seu desempenho e revise as aulas correspondentes às questões que exigem atenção.</p></div></div><div class="quiz-wrap"><section class="quiz-card"><span class="q-counter">AVALIAÇÃO CONCLUÍDA</span><h2>${percent >= 75 ? 'Boa revisão. Continue praticando.' : 'Hora de revisar alguns conceitos.'}</h2><div class="quiz-score">${quizScore}/${NR35.quiz.length}</div><p>Você acertou ${quizScore} de ${NR35.quiz.length} questões (${percent}%). Esta avaliação é demonstrativa e não gera certificado nem comprova capacitação.</p><div class="quiz-actions"><button type="button" class="btn-light" data-view="inicio">Voltar ao início</button><button type="button" class="btn-light" data-view="certificado">Ver modelo de certificado →</button><button type="button" class="btn-primary" data-restart-quiz>Refazer avaliação ↻</button></div></section><aside class="quiz-side"><h3>Próximo passo</h3><p>Use as aulas e a biblioteca para reforçar os pontos que ainda geram dúvida. Na prática, siga sempre os procedimentos da organização e as orientações de profissionais competentes.</p></aside></div>`;
      return;
    }
    $('#view-avaliacao').innerHTML = `<div class="page-heading"><div><span class="kicker">REVISÃO FINAL · ${NR35.quiz.length} QUESTÕES</span><h1>Teste seus conhecimentos</h1><p>Leia cada situação e selecione a alternativa mais adequada com base nos conceitos apresentados.</p></div></div><div class="quiz-wrap"><section class="quiz-card"><span class="q-counter">QUESTÃO ${quizIndex + 1} DE ${NR35.quiz.length}</span><h2>${question.q}</h2><div class="quiz-options">${question.opts.map((option, index) => `<button type="button" class="quiz-option ${quizChoice === index ? 'selected' : ''}" data-quiz-choice="${index}" ${quizChoice !== null ? 'disabled' : ''}><span class="letter">${String.fromCharCode(65 + index)}</span><span>${option}</span></button>`).join('')}</div><div class="quiz-feedback ${quizChoice !== null ? 'show ' + (quizChoice === question.correct ? 'good' : 'bad') : ''}">${quizChoice !== null ? `<strong>${quizChoice === question.correct ? 'Correto.' : 'Vamos revisar.'}</strong> ${question.why}` : ''}</div><div class="quiz-actions"><button type="button" class="btn-light" data-view="inicio">Sair da avaliação</button><button type="button" class="btn-primary" ${quizChoice === null ? 'disabled' : ''} data-quiz-next>${quizIndex === NR35.quiz.length - 1 ? 'Ver resultado' : 'Próxima questão →'}</button></div></section><aside class="quiz-side"><h3>Seu desempenho</h3><div class="quiz-score">${quizScore}</div><p>Respostas corretas até agora.</p><div class="quiz-progress">${NR35.quiz.map((_, index) => `<span class="${index < quizIndex ? 'done' : ''}"></span>`).join('')}</div><p>Esta revisão é uma ferramenta didática do protótipo. Não substitui avaliação formal prevista no processo de capacitação.</p></aside></div>`;
  }

  function chooseQuiz(index) {
    if (quizChoice !== null) return;
    quizChoice = index;
    if (index === NR35.quiz[quizIndex].correct) quizScore++;
    drawQuiz();
  }

  function nextQuiz() {
    if (quizChoice === null) return;
    if (quizIndex < NR35.quiz.length - 1) {
      quizIndex++;
      quizChoice = null;
      drawQuiz();
    } else {
      quizFinished = true;
      drawQuiz();
    }
  }

  function renderCertificate() {
    $('#view-certificado').innerHTML = `
      <div class="page-heading"><div><span class="kicker">ENCERRAMENTO · MODELO VISUAL</span><h1>Modelo de certificado</h1><p>Uma proposta visual para apresentar ao final do curso. É apenas uma demonstração de layout — não registra participação, aprovação ou capacitação.</p></div><button type="button" class="btn-primary certificate-print" data-print-certificate>Imprimir modelo ↗</button></div>
      <section class="certificate-stage"><article class="certificate" aria-label="Modelo visual demonstrativo de certificado"><div class="certificate-accent"></div><div class="certificate-inner"><div class="certificate-top"><div class="certificate-brand"><span class="certificate-brand-mark"><img src="assets/brand/limit-e-fogo.webp" alt="Logo oficial Limit é Fogo"></span><div><strong>LIMIT É FOGO</strong><small>FORMAÇÃO E SEGURANÇA</small></div></div><span class="certificate-model-tag">MODELO VISUAL</span></div><div class="certificate-rule"></div><p class="certificate-overline">PROPOSTA DE APRESENTAÇÃO</p><h2>CERTIFICADO</h2><p class="certificate-subtitle">NR-35 · TRABALHO EM ALTURA</p><div class="certificate-copy"><span>Este espaço seria destinado ao reconhecimento de</span><strong class="certificate-name">NOME DO PARTICIPANTE</strong><span>em uma formação relacionada a planejamento, prevenção e segurança nas atividades em altura.</span></div><div class="certificate-course-line"><span>CONTEÚDO DE REFERÊNCIA</span><strong>TRABALHO EM ALTURA</strong></div><div class="certificate-bottom"><span>LIMIT É FOGO <i>·</i> PREPARAÇÃO QUE SE TREINA</span><span>MODELO NÃO EMITIDO</span></div></div></article></section>
      <div class="certificate-note"><strong>Observação:</strong> este protótipo é um ambiente de consulta. O modelo não possui campos de emissão, assinatura, carga horária, validação ou registro e não substitui a capacitação exigida pela NR-35.</div>`;
    showView('certificado', 'Modelo visual de certificado');
  }

  function renderReferences() {
    $('#view-referencias').innerHTML = `<div class="page-heading"><div><span class="kicker">FONTES PRIMÁRIAS</span><h1>Normas e referências</h1><p>Consulte a redação oficial antes de aplicar qualquer orientação ao ambiente de trabalho. A legislação pode receber novas alterações.</p></div></div><div class="ref-list">
      <a class="ref-item" href="https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/nr-35-atualizada-2025-1.pdf" target="_blank" rel="noopener"><div><strong>NR-35 — texto consolidado disponibilizado pelo MTE</strong><small>Texto consolidado disponibilizado pelo MTE; consulte também as portarias posteriores de 2025 e 2026.</small></div><span>↗</span></a>
      <a class="ref-item" href="https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/seguranca-e-saude-no-trabalho/sst-portarias/2026-1/portaria-mte-no-1-259-alteracao-do-anexo-iii-da-nr-35.pdf/@@download/file" target="_blank" rel="noopener"><div><strong>Portaria MTE nº 1.259, de 15 de julho de 2026</strong><small>Treinamento presencial, escadas fixas verticais e regras de transição.</small></div><span>↗</span></a>
      <a class="ref-item" href="https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/seguranca-e-saude-no-trabalho/sst-portarias/2025/portaria-mte-no-1-680-aprova-o-anexo-escadas-nr-35.pdf/@@download/file" target="_blank" rel="noopener"><div><strong>Portaria MTE nº 1.680/2025</strong><small>Talabarte integrado com absorvedor, definição de ZLQ e Anexo III — Escadas de Uso Individual.</small></div><span>↗</span></a>
      <a class="ref-item" href="https://www.gov.br/trabalho-e-emprego/pt-br/noticias-e-conteudo/2026/setembro/trabalho-em-altura-veja-o-que-muda-nos-treinamentos-e-nas-escadas-fixas-verticais" target="_blank" rel="noopener"><div><strong>MTE — O que muda nos treinamentos e nas escadas fixas verticais</strong><small>Comunicado institucional de 2 de setembro de 2026.</small></div><span>↗</span></a>
      <a class="ref-item" href="https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/norma-regulamentadora-no-35-nr-35" target="_blank" rel="noopener"><div><strong>Página oficial da NR-35 no Ministério do Trabalho e Emprego</strong><small>Versão vigente, publicações e manuais de orientação.</small></div><span>↗</span></a>
      <a class="ref-item" href="https://wendellsoares.jor.br/wshub/propostas/limit-e-fogo/resgate-tecnico-industrial/" target="_blank" rel="noopener"><div><strong>Limit é Fogo — referência visual e registros de treinamento</strong><small>Fotografias e identidade visual utilizadas no protótipo.</small></div><span>↗</span></a>
    </div><div class="disclaimer"><strong>Material demonstrativo · não certificador</strong><p>Este protótipo apresenta conteúdo didático de apoio. Não é curso oficial concluído, não emite certificado, não comprova treinamento presencial, avaliação de aptidão ou autorização de trabalho em altura. A capacitação regulamentar exige atendimento à NR-35 e à NR-01, incluindo modalidade presencial conforme item 35.4.5, instrutores com proficiência comprovada e responsabilidade de profissional qualificado ou legalmente habilitado em segurança do trabalho. A aplicação deve ser validada por profissional competente e adequada aos riscos e procedimentos da organização.</p></div>`;
  }

  const introKey = 'nr35-intro-video-20261224';
  const dicaKey = 'nr35-dica-dismissed-20261224';
  let dicaDismissed = readSession(dicaKey);
  let introComplete = readSession(introKey);
  let replayIntro = false;
  let videoFinished = false;
  function readSession(key) { try { return sessionStorage.getItem(key) === '1'; } catch (_) { return false; } }
  function writeSession(key) { try { sessionStorage.setItem(key, '1'); } catch (_) {} }
  function openDica() { if (!dicaDismissed && $('#introOverlay').hidden) $('#dicaPanel').hidden = false; }
  function closeDica() { if ($('#dicaPanel').hidden) return; $('#dicaPanel').hidden = true; dicaDismissed = true; writeSession(dicaKey); }
  function showIntro(replay = false) {
    replayIntro = replay;
    videoFinished = false;
    $('#introOverlay').hidden = false;
    $('#courseShell').inert = true;
    document.body.classList.add('intro-pending');
    $('#dicaPanel').hidden = true;
    $('#introContinue').disabled = !replay;
    $('#introContinue').textContent = replay ? 'Voltar à plataforma' : 'Acessar plataforma';
    $('#introStatus').textContent = replay ? 'Apresentação do instrutor · 2 min 27 s' : 'Apresentação obrigatória · 2 min 27 s';
    if (replay) $('#introFrame').src = 'intro-video.html?v=20261224';
    $('#introFrame').focus();
  }
  function finishIntro() {
    if (!introComplete && !videoFinished) return;
    introComplete = true; writeSession(introKey);
    $('#introFrame').contentWindow?.postMessage({type:'nr35-intro-pause'}, location.origin);
    $('#introOverlay').hidden = true;
    $('#courseShell').inert = false;
    document.body.classList.remove('intro-pending');
    $('#main').focus({preventScroll:true});
    openDica();
  }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== $('#introFrame').contentWindow) return;
    if (event.data?.type === 'nr35-intro-ended') {
      videoFinished = true;
      $('#introContinue').disabled = false;
      $('#introStatus').textContent = 'Apresentação concluída. A plataforma está liberada.';
      $('#introContinue').focus({preventScroll:true});
    }
  });
  function closeMobileMenu() {
    $('#sidebar').classList.remove('open');
    $('#mobileScrim').classList.remove('show');
    $('#mobileMenu').setAttribute('aria-expanded', 'false');
  }

  function toggleComplete(id) {
    if (completed.has(id)) completed.delete(id);
    else completed.add(id);
    saveProgress();
    renderNav();
    renderHome();
    renderLesson(id);
    notify(completed.has(id) ? 'Aula concluída · +50 XP' : 'Conclusão desmarcada.');
  }

  function moveStep(delta) {
    const current = Number(stepByLesson[currentLesson]) || 0;
    stepByLesson[currentLesson] = Math.max(0, Math.min(4, current + delta));
    renderLesson(currentLesson);
  }

  function onClick(event) {
    const target = event.target;
    const viewButton = target.closest('[data-view]');
    if (viewButton) {
      const view = viewButton.dataset.view;
      if (view === 'avaliacao') renderQuiz();
      else if (view === 'biblioteca') { renderLibrary(); showView('biblioteca', 'Biblioteca técnica'); }
      else if (view === 'referencias') { renderReferences(); showView('referencias', 'Normas e referências'); }
      else if (view === 'certificado') renderCertificate();
      else { renderHome(); showView('inicio', 'NR-35 · Trabalho em altura'); }
      return;
    }

    const lessonButton = target.closest('[data-lesson]');
    if (lessonButton) { renderLesson(lessonButton.dataset.lesson); return; }

    const continueButton = target.closest('[data-continue]');
    if (continueButton) { renderLesson(continueButton.dataset.continue); return; }

    const moduleCard = target.closest('[data-open-module]');
    if (moduleCard) {
      const module = NR35.modules.find(item => item.id === moduleCard.dataset.openModule);
      if (module) renderLesson(module.lessons[0].id);
      return;
    }

    const stepButton = target.closest('[data-step]');
    if (stepButton) {
      stepByLesson[currentLesson] = Number(stepButton.dataset.step);
      renderLesson(currentLesson);
      return;
    }

    const actionButton = target.closest('[data-action]');
    if (actionButton) {
      const action = actionButton.dataset.action;
      if (action === 'previous-step') moveStep(-1);
      else if (action === 'next-step') moveStep(1);
      else if (action === 'course-map') { renderHome(); showView('inicio', 'NR-35 · Trabalho em altura'); }
      else if (action === 'complete-lesson') toggleComplete(currentLesson);
      return;
    }

    const checkpointChoice = target.closest('[data-checkpoint-choice]');
    if (checkpointChoice) {
      answers[currentLesson] = Number(checkpointChoice.dataset.checkpointChoice);
      saveProgress();
      renderLesson(currentLesson);
      return;
    }
    if (target.closest('[data-checkpoint-retry]')) {
      delete answers[currentLesson];
      saveProgress();
      renderLesson(currentLesson);
      return;
    }

    const resourceButton = target.closest('[data-resource]');
    if (resourceButton) { openResource(resourceButton.dataset.resource); return; }
    if (target.closest('[data-close-resource]')) { $('#resourceDetail').innerHTML = ''; return; }
    const downloadButton = target.closest('[data-download-resource]');
    if (downloadButton) { downloadResource(downloadButton.dataset.downloadResource); return; }

    const quizChoiceButton = target.closest('[data-quiz-choice]');
    if (quizChoiceButton) { chooseQuiz(Number(quizChoiceButton.dataset.quizChoice)); return; }
    if (target.closest('[data-quiz-next]')) { nextQuiz(); return; }
    if (target.closest('[data-restart-quiz]')) { renderQuiz(); return; }

    if (target.closest('[data-replay-intro]')) { showIntro(true); return; }
    if (target.closest('[data-print-certificate]')) { window.print(); return; }
  }

  function onChange(event) {
    const check = event.target.closest('[data-practice-check]');
    if (check) {
      const index = Number(check.dataset.practiceCheck);
      if (!Array.isArray(practiceChecks[currentLesson])) practiceChecks[currentLesson] = [];
      const values = new Set(practiceChecks[currentLesson]);
      if (check.checked) values.add(index); else values.delete(index);
      practiceChecks[currentLesson] = [...values];
      saveProgress();
      renderLesson(currentLesson);
      return;
    }
  }

  function onInput(event) {
    const note = event.target.closest('[data-practice-note]');
    if (note) {
      notes[currentLesson] = note.value;
      saveProgress();
    }
  }

  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  document.addEventListener('input', onInput);
  $('#mobileMenu').addEventListener('click', () => {
    const open = $('#sidebar').classList.toggle('open');
    $('#mobileScrim').classList.toggle('show', open);
    $('#mobileMenu').setAttribute('aria-expanded', String(open));
  });
  $('#mobileScrim').addEventListener('click', closeMobileMenu);
  $('#dicaPanel').addEventListener('click', closeDica);
  $('#introContinue').addEventListener('click', finishIntro);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && $('#introOverlay').hidden) { closeDica(); closeMobileMenu(); }
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-open-module]')) {
      event.preventDefault();
      const module = NR35.modules.find(item => item.id === event.target.dataset.openModule);
      if (module) renderLesson(module.lessons[0].id);
    }
  });

  renderNav();
  renderHome();
  renderReferences();
  updateProgress();
  if (introComplete) finishIntro(); else showIntro();
})();
