(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Flip cards: exactly one open at a time; clicking the open card closes it.
  const topicsViewport = document.getElementById('topics-viewport');
  const topicsTrack = topicsViewport?.querySelector('.topics-track');
  let topicButtons = [];
  let topicClonesAdded = false;
  let carouselFrame = 0;
  let carouselLastTime = 0;
  let carouselRemainder = 0;
  let carouselInView = false;
  let carouselInteracting = false;
  let carouselResumeTimer = 0;

  function setTopicState(button, isOpen) {
    button.classList.toggle('is-flipped', isOpen);
    button.setAttribute('aria-expanded', String(isOpen));
    const front = button.querySelector('.topic-front');
    const back = button.querySelector('.topic-back');
    if (front) front.setAttribute('aria-hidden', String(isOpen));
    if (back) back.setAttribute('aria-hidden', String(!isOpen));
  }

  function anyTopicOpen() {
    return topicButtons.some(button => button.classList.contains('is-flipped'));
  }

  function pauseCarousel() {
    if (carouselFrame) cancelAnimationFrame(carouselFrame);
    carouselFrame = 0;
    carouselLastTime = 0;
    carouselRemainder = 0;
  }

  function runCarousel(now) {
    if (!topicsViewport || !topicsTrack || !carouselInView || carouselInteracting || anyTopicOpen() || prefersReducedMotion || window.innerWidth > 720) {
      pauseCarousel();
      return;
    }
    const halfWidth = topicsTrack.scrollWidth / 2;
    if (!carouselLastTime) carouselLastTime = now;
    const delta = Math.min(now - carouselLastTime, 40);
    carouselLastTime = now;
    carouselRemainder += delta * 0.045;
    const wholePixels = Math.floor(carouselRemainder);
    if (wholePixels > 0) {
      topicsViewport.scrollLeft += wholePixels;
      carouselRemainder -= wholePixels;
    }
    if (halfWidth > 0 && topicsViewport.scrollLeft >= halfWidth) {
      topicsViewport.scrollLeft -= halfWidth;
    }
    carouselFrame = requestAnimationFrame(runCarousel);
  }

  function startCarousel() {
    if (!topicsViewport || !topicsTrack || prefersReducedMotion || window.innerWidth > 720 || !carouselInView || carouselInteracting || anyTopicOpen() || carouselFrame) return;
    carouselFrame = requestAnimationFrame(runCarousel);
  }

  function prepareTopicCarousel() {
    if (!topicsViewport || !topicsTrack) return;
    const mobile = window.matchMedia('(max-width: 720px)').matches;
    if (mobile && !topicClonesAdded) {
      const originals = [...topicsTrack.children];
      originals.forEach(card => {
        const clone = card.cloneNode(true);
        clone.classList.add('topic-card-clone');
        clone.setAttribute('aria-hidden', 'true');
        clone.querySelectorAll('button, a').forEach(el => el.setAttribute('tabindex', '-1'));
        topicsTrack.appendChild(clone);
      });
      topicClonesAdded = true;
    } else if (!mobile && topicClonesAdded) {
      topicsTrack.querySelectorAll('.topic-card-clone').forEach(el => el.remove());
      topicClonesAdded = false;
      topicsViewport.scrollLeft = 0;
      pauseCarousel();
    }
    topicButtons = [...topicsTrack.querySelectorAll('[data-topic]')];
    startCarousel();
  }

  prepareTopicCarousel();
  topicsViewport?.addEventListener('click', event => {
    const button = event.target.closest('[data-topic]');
    if (!button) return;
    const shouldOpen = !button.classList.contains('is-flipped');
    topicButtons.forEach(item => setTopicState(item, item === button && shouldOpen));
    if (shouldOpen) pauseCarousel();
    else startCarousel();
  });

  if (topicsViewport) {
    const pauseForInteraction = () => {
      carouselInteracting = true;
      clearTimeout(carouselResumeTimer);
      pauseCarousel();
    };
    const resumeAfterInteraction = () => {
      clearTimeout(carouselResumeTimer);
      carouselResumeTimer = window.setTimeout(() => {
        carouselInteracting = false;
        startCarousel();
      }, 1100);
    };
    topicsViewport.addEventListener('pointerdown', pauseForInteraction, {passive:true});
    window.addEventListener('pointerup', resumeAfterInteraction, {passive:true});
    topicsViewport.addEventListener('pointercancel', resumeAfterInteraction, {passive:true});
    topicsViewport.addEventListener('focusin', pauseForInteraction);
    topicsViewport.addEventListener('focusout', () => {
      if (!anyTopicOpen()) resumeAfterInteraction();
    });
    const updateCarouselVisibility = () => {
      if (!topicsViewport) return;
      const rect = topicsViewport.getBoundingClientRect();
      carouselInView = rect.bottom > 0 && rect.top < window.innerHeight;
      if (carouselInView) startCarousel(); else pauseCarousel();
    };
    window.addEventListener('scroll', updateCarouselVisibility, {passive:true});
    window.addEventListener('resize', updateCarouselVisibility, {passive:true});
    updateCarouselVisibility();
  }

  // Responsive menu.
  const menuToggle = document.querySelector('.menu-toggle');
  const mainNav = document.querySelector('.main-nav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      const open = mainNav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    mainNav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      mainNav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }));
  }

  // WS Hub platform preview modal.
  const previewModal = document.getElementById('preview-modal');
  const previewDialog = previewModal?.querySelector('.preview-dialog');
  const previewContent = document.getElementById('preview-content');
  const openPreviewButtons = document.querySelectorAll('[data-open-preview]');
  const closePreviewButtons = document.querySelectorAll('[data-close-preview]');
  let previousFocus = null;
  const previewPanels = {
    jornada: `<div class="preview-hero"><img src="assets/plataforma-capa-02.webp" alt="Ilustração de apoio da plataforma WS Hub"><div><span class="window-kicker">FORMAÇÃO PRESENCIAL · 15 HORAS</span><h3>Uma jornada organizada para continuar aprendendo.</h3><p>Quatro blocos, 19 etapas, biblioteca aplicada e laboratório final.</p></div></div><div class="preview-list"><article><b>01 · A política mudou de endereço</b><span>Do protocolo à informação que o cidadão entende · Viralizou. E agora? · SIGLA na prática · IA com critério · Pode, não pode ou depende?</span></article><article><b>02 · O que se diz e o que se percebe</b><span>Identidade, imagem, percepção, escuta pública, busca pelo nome e autoridade.</span></article><article><b>03 · Uma publicação precisa merecer existir</b><span>Filtro editorial, pauta, títulos, formatos e laboratório de revisão.</span></article><article><b>04 · Gestão, confiança e prontidão</b><span>Fluxo de aprovação, ferramentas, dados pessoais e gestão de crise.</span></article></div>`,
    biblioteca: `<div class="preview-hero"><img src="assets/plataforma-capa-01.webp" alt="Ilustração da biblioteca aplicada WS Hub"><div><span class="window-kicker">BIBLIOTECA APLICADA</span><h3>Materiais para levar a estratégia para a rotina.</h3><p>Modelos editáveis e referências para apoiar o trabalho depois do encontro.</p></div></div><div class="preview-list"><article><b>Ficha de presença digital</b><span>Organize a leitura inicial da presença e das informações públicas.</span></article><article><b>Mapa de posicionamento</b><span>Estruture identidade, mensagem central e evidências.</span></article><article><b>Briefing de pauta pública</b><span>Transforme agenda e informação em pauta útil e verificável.</span></article><article><b>Matriz de contingência + checklist Wikidata + plano de 30 dias</b><span>Seis materiais editáveis para diagnóstico, decisão e implementação.</span></article></div>`,
    prompts: `<div class="preview-hero"><img src="assets/plataforma-capa-02.webp" alt="Ilustração de apoio aos prompts"><div><span class="window-kicker">33 PROMPTS APLICÁVEIS</span><h3>IA como apoio. Critério humano como direção.</h3><p>Comandos estruturados para organizar, revisar, pesquisar e planejar com responsabilidade.</p></div></div><div class="preview-list"><article><b>Do documento à pauta útil</b><span>Identifique informações relevantes e transforme documentos em pautas verificáveis.</span></article><article><b>Separar fato, alegação e interpretação</b><span>Organize o que está comprovado, o que é versão e o que ainda precisa de apuração.</span></article><article><b>Uma pauta, quatro formatos</b><span>Adapte uma informação confirmada a diferentes formatos sem distorcer o conteúdo.</span></article><article><b>Revisão de risco editorial</b><span>Confira fontes, linguagem, contexto, dados pessoais e pontos que exigem validação.</span></article></div>`,
    ferramentas: `<div class="preview-hero"><img src="assets/plataforma-capa-01.webp" alt="Ilustração de ferramentas digitais"><div><span class="window-kicker">12 FERRAMENTAS APRESENTADAS</span><h3>Escolha tecnologia pelo problema que ela resolve.</h3><p>Um conjunto de ferramentas para busca, monitoramento, conteúdo, organização e análise.</p></div></div><div class="preview-list"><article><b>Busca e descoberta</b><span>Google Search, Search Console, Google Trends e Google Alerts.</span></article><article><b>Análise e publicação</b><span>Looker Studio, Meta Business Suite e mLabs.</span></article><article><b>Rotina e organização</b><span>WhatsApp Business, Trello e Canva.</span></article><article><b>Dados e referências</b><span>Wikidata e modelos de decisão do WS Hub.</span></article></div>`
  };
  function openPreview() {
    if (!previewModal) return;
    previousFocus = document.activeElement;
    previewModal.classList.add('is-open');
    previewModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    previewDialog?.focus();
  }
  function closePreview() {
    if (!previewModal) return;
    previewModal.classList.remove('is-open');
    previewModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    previousFocus?.focus?.();
  }
  openPreviewButtons.forEach(button => button.addEventListener('click', openPreview));
  closePreviewButtons.forEach(button => button.addEventListener('click', closePreview));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && previewModal?.classList.contains('is-open')) closePreview();
  });
  document.querySelectorAll('[data-preview-tab]').forEach(tab => tab.addEventListener('click', () => {
    const key = tab.dataset.previewTab;
    document.querySelectorAll('[data-preview-tab]').forEach(item => {
      const selected = item === tab;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-selected', String(selected));
    });
    if (previewContent && previewPanels[key]) previewContent.innerHTML = previewPanels[key];
  }));

  // Count-up utility.
  const activeCounters = new WeakMap();
  function animateCounter(element, target, duration = 950) {
    if (!element) return;
    const previous = activeCounters.get(element);
    if (previous) cancelAnimationFrame(previous);
    if (prefersReducedMotion) {
      element.textContent = String(target);
      return;
    }
    const startTime = performance.now();
    element.textContent = '0';
    const tick = now => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = String(Math.round(target * eased));
      if (progress < 1) {
        activeCounters.set(element, requestAnimationFrame(tick));
      } else {
        activeCounters.delete(element);
      }
    };
    activeCounters.set(element, requestAnimationFrame(tick));
  }
  function resetCounter(element) {
    if (!element) return;
    const previous = activeCounters.get(element);
    if (previous) cancelAnimationFrame(previous);
    activeCounters.delete(element);
    element.textContent = '0';
  }

  // Every reveal element animates in from alternating directions and repeats on scroll up/down.
  const revealItems = [...document.querySelectorAll('.reveal')];
  const directions = ['from-left', 'from-right', 'from-bottom', 'from-top', 'scale-in'];
  revealItems.forEach((item, index) => item.classList.add(directions[index % directions.length]));
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('is-visible');
        else entry.target.classList.remove('is-visible');
      });
    }, {threshold:0.08, rootMargin:'-6% 0px -6% 0px'});
    revealItems.forEach(item => revealObserver.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add('is-visible'));
  }

  // 53% counter: count up when it enters the viewport and reset when it leaves.
  const statCount = document.querySelector('.stat-count[data-count]');
  if (statCount) {
    const target = Number(statCount.dataset.count || 53);
    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
      statCount.textContent = '0';
      const statObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) animateCounter(statCount, target, 1450);
          else resetCounter(statCount);
        });
      }, {threshold:0.42});
      statObserver.observe(statCount);
    } else {
      statCount.textContent = String(target);
    }
  }

  // Timeline progress follows page scroll in both directions. On wide desktop,
  // the horizontal line reaches its final node while the complete timeline is
  // still comfortably visible; it no longer waits until the row has almost
  // scrolled out of the viewport. Tablet/mobile keep the vertical progression.
  const timeline = document.querySelector('[data-timeline]');
  let timelineFrame = 0;
  function updateTimeline() {
    timelineFrame = 0;
    if (!timeline) return;
    const rect = timeline.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const start = viewportHeight * 0.82;
    const horizontalDesktop = window.matchMedia('(min-width: 981px)').matches;
    const progress = horizontalDesktop
      ? Math.max(0, Math.min(1, (start - rect.top) / (start - viewportHeight * 0.34)))
      : Math.max(0, Math.min(1, (start - rect.top) / (rect.height + start - viewportHeight * 0.24)));
    timeline.style.setProperty('--timeline-progress', `${progress * 100}%`);
    const steps = [...timeline.querySelectorAll('[data-timeline-step]')];
    steps.forEach((step, index) => {
      const active = progress >= ((index + 1) / (steps.length + 1));
      const wasActive = step.classList.contains('is-active');
      step.classList.toggle('is-active', active);
      const number = step.querySelector('.timeline-number[data-count]');
      if (number && active && !wasActive) animateCounter(number, Number(number.dataset.count), 760);
      else if (number && !active && wasActive) resetCounter(number);
    });
  }
  function requestTimelineUpdate() {
    if (!timeline || timelineFrame) return;
    timelineFrame = requestAnimationFrame(updateTimeline);
  }
  if (timeline) {
    timeline.querySelectorAll('.timeline-number[data-count]').forEach(number => { number.textContent = '0'; });
    window.addEventListener('scroll', requestTimelineUpdate, {passive:true});
    window.addEventListener('resize', requestTimelineUpdate, {passive:true});
    requestTimelineUpdate();
  }

  // Recalculate the mobile carousel after a viewport change.
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      prepareTopicCarousel();
      startCarousel();
      requestTimelineUpdate();
    }, 120);
  }, {passive:true});



  // Interactive Assessoria 2.0 quiz — 10 main questions, 9 scored + 1 reflection, and a non-scored bonus.
  const quizModal = document.getElementById('quiz-modal');
  const quizDialog = quizModal?.querySelector('.quiz-dialog');
  const quizScreen = document.getElementById('quiz-screen');
  const quizOpenButton = document.querySelector('[data-open-quiz]');
  const quizCloseButtons = document.querySelectorAll('[data-close-quiz]');
  const quizProgressText = document.getElementById('quiz-progress-text');
  const quizProgressCount = document.getElementById('quiz-progress-count');
  const quizProgressFill = document.getElementById('quiz-progress-fill');
  const quizCheckoutUrl = 'https://wendellsoares.jor.br/wshub/aluno/?curso=autoridade-digital';

  const quizQuestions = [
    {
      prompt: 'Qual é uma boa prática para definir a frequência de publicações nas redes sociais de um mandato?',
      options: [
        'Publicar sempre que surgir qualquer informação, para manter o perfil ativo.',
        'Concentrar várias publicações em sequência e aproveitar o mesmo assunto.',
        'Manter exatamente o mesmo volume todos os dias, independentemente da pauta.',
        'Planejar horários e intervalos, considerando conteúdo, público e estratégia.'
      ],
      correct: 3,
      feedback: 'Publicações muito próximas podem competir entre si. A cadência precisa considerar relevância, público e objetivo — não apenas quantidade.'
    },
    {
      prompt: 'O que publicar quando não há um assunto atual ou uma agenda nova para divulgar?',
      options: [
        'Repetir as últimas notícias até surgir uma novidade.',
        'Intercalar pautas permanentes com temas sazonais e informações de serviço.',
        'Usar qualquer assunto em alta, mesmo sem relação com o mandato.',
        'Suspender as publicações até aparecer um fato novo.'
      ],
      correct: 1,
      feedback: 'Pautas permanentes mantêm a informação útil e acessível. As sazonais conectam a comunicação ao calendário e ao contexto.'
    },
    {
      prompt: 'Uma equipe recebe a lista de transmissão usada pelo mandato anterior. Pode utilizá-la na nova gestão?',
      options: [
        'Sim. Os contatos já estavam salvos e podem continuar recebendo mensagens.',
        'Sim, desde que a mensagem seja institucional e sem conteúdo eleitoral.',
        'Depende: é preciso verificar finalidade, autorização ou base legal, transparência e regras das plataformas.',
        'Sim, se o novo mandato mantiver o mesmo número de telefone.'
      ],
      correct: 2,
      feedback: 'Ter um contato salvo não significa ter autorização para qualquer finalidade. A origem da lista, o contexto, a proteção de dados e as regras da plataforma importam.'
    },
    {
      prompt: 'Uma IA produz um texto com dados e afirmações, mas não apresenta fontes. Qual é a conduta mais segura?',
      options: [
        'Publicar se o texto estiver bem escrito e parecer coerente.',
        'Pedir que a própria IA confirme a resposta e usar o resultado.',
        'Tratar o texto como rascunho e conferir cada informação em fontes confiáveis antes de publicar.',
        'Acrescentar um aviso de uso de IA e publicar sem outras verificações.'
      ],
      correct: 2,
      feedback: 'A IA pode apoiar a produção, mas não substitui apuração. Dados, nomes, datas e afirmações precisam ser verificados na fonte.'
    },
    {
      prompt: 'Uma informação negativa começa a circular, mas a equipe ainda não confirmou os fatos. Qual deve ser a primeira providência?',
      options: [
        'Negar imediatamente para tentar conter a repercussão.',
        'Separar o que está confirmado do que precisa ser apurado e organizar quem responde pela comunicação.',
        'Apagar comentários e restringir as publicações do perfil.',
        'Aguardar a imprensa procurar o gabinete antes de tomar qualquer medida.'
      ],
      correct: 1,
      feedback: 'Em uma crise, velocidade sem verificação pode ampliar o problema. Primeiro organize fatos, lacunas, responsáveis e próximos passos.'
    },
    {
      prompt: 'Após uma polêmica, um político se retrata com outro. A imprensa chega. Como conduzir as falas?',
      options: [
        'Os dois devem repetir suas versões completas para garantir espaço igual.',
        'Quem pediu desculpas explica a retratação; o outro pode se manifestar se houver algo relevante, sem reabrir o conflito.',
        'A pessoa que recebeu o pedido deve falar primeiro e explicar toda a situação.',
        'Nenhum dos dois deve falar, mesmo que haja perguntas objetivas.'
      ],
      correct: 1,
      feedback: 'A fala deve respeitar o papel de cada um. Quem se retrata explica sua posição; o outro não precisa deslocar o foco nem repetir o que já foi esclarecido.'
    },
    {
      prompt: 'Um trecho de vídeo foi recortado, tirado de contexto e está viralizando. O que é mais importante fazer?',
      options: [
        'Responder apenas com uma frase curta e evitar divulgar o material original.',
        'Atacar os perfis que compartilharam o trecho para desestimular novas postagens.',
        'Recuperar o vídeo integral, confirmar contexto e cronologia e responder com evidências nos canais em que a distorção circula.',
        'Apagar o vídeo original para evitar novas interpretações.'
      ],
      correct: 2,
      feedback: 'A resposta precisa demonstrar contexto, não apenas contestar a edição. Preserve o original, organize evidências e esclareça de forma direcionada.'
    },
    {
      prompt: 'Foram usadas ferramentas de IA para criar imagens e textos de uma publicação. É necessário informar?',
      options: [
        'Nunca. Depois de editado, o material passa a ser integralmente humano.',
        'Sempre, inclusive quando a IA foi usada apenas para corrigir ortografia.',
        'Depende do uso e das regras aplicáveis; transparência é essencial quando o material pode simular ou induzir o público a erro.',
        'Somente se alguém perguntar diretamente.'
      ],
      correct: 2,
      feedback: 'O contexto importa. É preciso observar as regras aplicáveis e evitar que conteúdo sintético seja confundido com imagem, fala ou acontecimento real.'
    },
    {
      prompt: 'Na divulgação de um projeto de lei, qual etapa você considera mais importante?',
      multi: true,
      score: false,
      options: [
        'Antes da apresentação: explicar o problema, o contexto e a proposta.',
        'Durante a tramitação: acompanhar debates, mudanças e próximos passos.',
        'Após a aprovação: apresentar o resultado e o que muda.',
        'Na implementação: mostrar como a medida chega à população.'
      ],
      feedback: 'A comunicação pode acompanhar o ciclo inteiro. Cada etapa oferece informações diferentes para explicar a proposta, as decisões e os efeitos para a população.'
    },
    {
      prompt: 'Um mandato realizou uma ação relevante ou aprovou um projeto de grande impacto. Como aumentar as chances de publicação na imprensa?',
      options: [
        'Enviar o mesmo release institucional para o maior número possível de veículos.',
        'Identificar veículos e jornalistas que cobrem o tema e apresentar a pauta pela causa e pelo impacto público, com dados, fontes e imagens.',
        'Divulgar primeiro nas redes do mandato e depois oferecer o conteúdo à imprensa como notícia já publicada.',
        'Destacar principalmente o protagonismo do político e solicitar espaço para divulgar a iniciativa.'
      ],
      correct: 1,
      feedback: 'A pauta precisa mostrar por que o assunto importa para a população. A causa, o problema e os impactos devem estar à frente da autopromoção.'
    }
  ];

  const quizBonus = {
    prompt: 'Qual é a importância dos likes e dos comentários em uma publicação nas redes sociais?',
    options: [
      'São os principais indicadores de sucesso de uma publicação.',
      'Ajudam a observar a reação do público, mas precisam ser interpretados junto aos objetivos e a outros dados.',
      'Garantem, por si só, maior alcance e distribuição do conteúdo.',
      'Têm pouca utilidade para compreender o desempenho de uma publicação.'
    ],
    reveal: 'Essa resposta fica para a formação. No curso, vamos olhar além da contagem de interações e explorar o que os sinais realmente podem revelar.'
  };

  let quizScore = 0;
  let quizStep = 0;
  let quizSelected = [];
  let quizAnswered = false;
  let quizBonusAnswered = false;
  let quizPreviousFocus = null;

  function quizEscape(value) {
    return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }

  function updateQuizProgress(label, count, percent) {
    if (quizProgressText) quizProgressText.textContent = label;
    if (quizProgressCount) quizProgressCount.textContent = count;
    if (quizProgressFill) quizProgressFill.style.width = `${percent}%`;
  }

  function resetQuiz() {
    quizScore = 0;
    quizStep = 0;
    quizSelected = [];
    quizAnswered = false;
    quizBonusAnswered = false;
  }

  function openQuiz() {
    if (!quizModal || !quizScreen) return;
    resetQuiz();
    quizPreviousFocus = document.activeElement;
    quizModal.classList.add('is-open');
    quizModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('quiz-open');
    document.body.style.overflow = 'hidden';
    updateQuizProgress('PRONTO PARA COMEÇAR?', '0/10', 0);
    renderQuizIntro();
    window.setTimeout(() => quizScreen.querySelector('[data-quiz-start]')?.focus(), 40);
  }

  function closeQuiz() {
    if (!quizModal) return;
    quizModal.classList.remove('is-open');
    quizModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('quiz-open');
    document.body.style.overflow = '';
    quizPreviousFocus?.focus?.();
  }

  function renderQuizIntro() {
    updateQuizProgress('PRONTO PARA COMEÇAR?', '0/10', 0);
    quizScreen.innerHTML = `
      <div class="quiz-intro-layout">
        <div class="quiz-intro-art"><img src="assets/quiz-selo.webp" alt="Selo Autoridade Digital na Comunicação Política"></div>
        <div class="quiz-intro-copy">
          <p class="eyebrow">UM DESAFIO RÁPIDO PARA QUEM FAZ COMUNICAÇÃO</p>
          <h2 id="quiz-dialog-title">A política chegou ao 2.0. <em>E a sua assessoria?</em></h2>
          <p>Responda a 10 situações da rotina de uma assessoria política e descubra como está seu repertório.</p>
          <div class="quiz-intro-facts"><span>10 questões principais</span><span>1 pergunta bônus</span><span>Sem cadastro</span></div>
          <small class="quiz-intro-note">Uma questão é de reflexão e não altera a pontuação.</small>
          <button class="btn btn-gold quiz-action" type="button" data-quiz-start>Começar o desafio <span class="btn-arrow">›</span></button>
        </div>
      </div>`;
  }

  function renderQuizQuestion() {
    const question = quizQuestions[quizStep];
    quizSelected = [];
    quizAnswered = false;
    updateQuizProgress(`QUESTÃO ${quizStep + 1} DE 10`, `${quizStep + 1}/10`, ((quizStep + 1) / 10) * 100);
    const options = question.options.map((option, index) => `
      <button class="quiz-option" type="button" data-quiz-option="${index}" aria-pressed="false">
        <span class="quiz-option-letter">${String.fromCharCode(65 + index)}</span>
        <span class="quiz-option-text">${quizEscape(option)}</span>
      </button>`).join('');
    quizScreen.innerHTML = `
      <div class="quiz-question-layout">
        <div class="quiz-question-heading">
          <span class="quiz-step-label">${question.score === false ? 'QUESTÃO DE REFLEXÃO' : 'SITUAÇÃO PRÁTICA'}</span>
          <h3 id="quiz-dialog-title">${quizEscape(question.prompt)}</h3>
          <p>${question.multi ? 'Marque uma ou mais alternativas.' : 'Escolha a alternativa que melhor representa sua decisão.'}</p>
        </div>
        <div class="quiz-options ${question.multi ? 'is-multi' : ''}" role="group" aria-label="Alternativas da questão">${options}</div>
        <div class="quiz-footer">
          <div class="quiz-feedback is-empty" id="quiz-feedback" aria-live="polite"></div>
          <button class="btn btn-gold quiz-action" type="button" data-quiz-next disabled>${question.multi ? 'Confirmar seleção' : 'Próxima pergunta'} <span class="btn-arrow">›</span></button>
        </div>
      </div>`;
  }

  function showQuizFeedback(question, isCorrect = null) {
    const feedback = quizScreen.querySelector('#quiz-feedback');
    const next = quizScreen.querySelector('[data-quiz-next]');
    if (!feedback || !next) return;
    feedback.classList.remove('is-empty');
    let lead = '';
    if (isCorrect === true) lead = '<strong>Boa leitura.</strong> ';
    else if (isCorrect === false) lead = '<strong>Vale revisar.</strong> ';
    else lead = '<strong>Observe o contexto.</strong> ';
    feedback.innerHTML = lead + quizEscape(question.feedback);
    next.disabled = false;
  }

  function handleQuizOption(index) {
    const question = quizQuestions[quizStep];
    if (!question || quizAnswered) return;
    const buttons = [...quizScreen.querySelectorAll('[data-quiz-option]')];
    const selectedButton = buttons[index];
    if (!selectedButton) return;

    if (question.multi) {
      const found = quizSelected.includes(index);
      quizSelected = found ? quizSelected.filter(item => item !== index) : [...quizSelected, index];
      selectedButton.classList.toggle('is-selected', !found);
      selectedButton.setAttribute('aria-pressed', String(!found));
      const next = quizScreen.querySelector('[data-quiz-next]');
      if (next) next.disabled = quizSelected.length === 0;
      return;
    }

    quizAnswered = true;
    const correct = index === question.correct;
    if (correct && question.score !== false) quizScore += 1;
    buttons.forEach((button, optionIndex) => {
      button.disabled = true;
      if (optionIndex === question.correct) button.classList.add('is-correct');
      if (optionIndex === index) {
        button.classList.add('is-selected');
        if (!correct) button.classList.add('is-wrong');
      }
      button.setAttribute('aria-pressed', String(optionIndex === index));
    });
    showQuizFeedback(question, correct);
  }

  function confirmQuizReflection() {
    const question = quizQuestions[quizStep];
    if (!question?.multi || quizAnswered || quizSelected.length === 0) return;
    quizAnswered = true;
    quizScreen.querySelectorAll('[data-quiz-option]').forEach(button => {
      button.disabled = true;
    });
    showQuizFeedback(question, null);
  }

  function renderQuizBonus() {
    quizBonusAnswered = false;
    updateQuizProgress('PERGUNTA BÔNUS', '10/10', 100);
    const options = quizBonus.options.map((option, index) => `
      <button class="quiz-option" type="button" data-quiz-bonus-option="${index}" aria-pressed="false">
        <span class="quiz-option-letter">${String.fromCharCode(65 + index)}</span>
        <span class="quiz-option-text">${quizEscape(option)}</span>
      </button>`).join('');
    quizScreen.innerHTML = `
      <div class="quiz-bonus-layout">
        <div class="quiz-question-heading">
          <span class="quiz-step-label">✦ PERGUNTA BÔNUS · NÃO VALE PONTOS</span>
          <h3 id="quiz-dialog-title">${quizEscape(quizBonus.prompt)}</h3>
          <p>Escolha a alternativa que mais se aproxima da sua opinião.</p>
        </div>
        <div class="quiz-bonus-options" role="group" aria-label="Alternativas da pergunta bônus">${options}</div>
        <div class="quiz-footer">
          <div class="quiz-bonus-reveal" id="quiz-bonus-reveal" aria-live="polite"></div>
          <button class="btn btn-gold quiz-action" type="button" data-quiz-result disabled>Ver meu resultado <span class="btn-arrow">›</span></button>
        </div>
      </div>`;
  }

  function getQuizResult(score) {
    if (score <= 3) return {
      title: 'Seu repertório merece uma atualização!',
      text: 'A rotina da comunicação política traz situações que pedem método, leitura de contexto e decisões bem fundamentadas. A formação pode ajudar a organizar esse repertório.'
    };
    if (score <= 6) return {
      title: 'Você já tem uma boa base!',
      text: 'Você reconhece parte dos desafios da assessoria contemporânea. Agora pode aprofundar estratégia, tecnologia e gestão para ampliar suas possibilidades de atuação.'
    };
    if (score <= 8) return {
      title: 'Você está no caminho da Assessoria 2.0!',
      text: 'Boa leitura dos desafios. O próximo passo é transformar conhecimento em processos, repertório e aplicação consistente.'
    };
    return {
      title: 'Domínio estratégico! Você acertou todas!',
      text: 'Excelente repertório. Agora é hora de ampliar referências, atualizar ferramentas e aprofundar a aplicação na rotina da comunicação política.'
    };
  }

  function renderQuizResult() {
    const result = getQuizResult(quizScore);
    updateQuizProgress('DESAFIO CONCLUÍDO', '10/10', 100);
    quizScreen.innerHTML = `
      <div class="quiz-result-layout">
        <div class="quiz-result-art"><img src="assets/quiz-selo.webp" alt="Selo Autoridade Digital na Comunicação Política"></div>
        <div class="quiz-result-copy">
          <p class="eyebrow">SEU RESULTADO · ASSESSORIA 2.0</p>
          <div class="quiz-result-score">${quizScore}<small>/9 pontos</small></div>
          <h2 id="quiz-dialog-title">${quizEscape(result.title)}</h2>
          <p>${quizEscape(result.text)}</p>
          <p class="quiz-result-note">Você respondeu 10 questões principais. A questão sobre projeto de lei foi reflexiva e não entrou na pontuação; a bônus também não vale pontos.</p>
          <div class="quiz-result-actions">
            <a class="btn btn-gold quiz-action" href="${quizCheckoutUrl}" data-track="quiz_checkout">Quero garantir minha vaga <span class="btn-arrow">›</span></a>
            <button class="quiz-restart" type="button" data-quiz-restart>Refazer o quiz</button>
          </div>
          <div class="quiz-result-signature"><img src="assets/ws-simbolo.webp" alt="Símbolo oficial WS Hub" width="42" height="42"></div>
        </div>
      </div>`;
    quizScreen.querySelector('[data-track="quiz_checkout"]')?.addEventListener('click', () => {
      if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', {event_category:'WS Hub', event_label:'quiz_checkout'});
      if (typeof window.fbq === 'function') window.fbq('track', 'Lead', {content_name:'quiz_checkout', content_category:'Autoridade Digital'});
    });
  }

  quizOpenButton?.addEventListener('click', openQuiz);
  quizCloseButtons.forEach(button => button.addEventListener('click', closeQuiz));
  quizScreen?.addEventListener('click', event => {
    if (event.target.closest('[data-quiz-start]')) {
      quizStep = 0;
      renderQuizQuestion();
      quizScreen.querySelector('[data-quiz-option]')?.focus();
      return;
    }
    const option = event.target.closest('[data-quiz-option]');
    if (option) {
      handleQuizOption(Number(option.dataset.quizOption));
      return;
    }
    if (event.target.closest('[data-quiz-next]')) {
      const question = quizQuestions[quizStep];
      if (question?.multi && !quizAnswered) {
        confirmQuizReflection();
        return;
      }
      if (!quizAnswered) return;
      quizStep += 1;
      if (quizStep < quizQuestions.length) renderQuizQuestion();
      else renderQuizBonus();
      return;
    }
    const bonusOption = event.target.closest('[data-quiz-bonus-option]');
    if (bonusOption && !quizBonusAnswered) {
      quizBonusAnswered = true;
      quizScreen.querySelectorAll('[data-quiz-bonus-option]').forEach(button => {
        button.disabled = true;
        const selected = Number(button.dataset.quizBonusOption) === Number(bonusOption.dataset.quizBonusOption);
        button.classList.toggle('is-selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      const reveal = quizScreen.querySelector('#quiz-bonus-reveal');
      if (reveal) reveal.textContent = quizBonus.reveal;
      const resultButton = quizScreen.querySelector('[data-quiz-result]');
      if (resultButton) resultButton.disabled = false;
      return;
    }
    if (event.target.closest('[data-quiz-result]')) {
      if (quizBonusAnswered) renderQuizResult();
      return;
    }
    if (event.target.closest('[data-quiz-restart]')) {
      resetQuiz();
      renderQuizIntro();
      return;
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && quizModal?.classList.contains('is-open')) closeQuiz();
  });


  // Conversion tracking hooks, ready for GA4 / Meta Pixel IDs when configured.
  document.querySelectorAll('[data-track]').forEach(link => link.addEventListener('click', () => {
    const eventName = link.dataset.track || 'landing_cta_click';
    if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', {event_category:'WS Hub', event_label:eventName});
    if (typeof window.fbq === 'function') window.fbq('track', 'Lead', {content_name:eventName, content_category:'Autoridade Digital'});
  }));
})();
