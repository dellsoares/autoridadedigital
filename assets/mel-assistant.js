/* Bunker BHZ · Mel — atendimento determinístico baseado somente no conteúdo publicado do site. */
(() => {
  'use strict';

  const WA_PHONE = '5531971334288';
  const WA_MESSAGE_PREFIX = 'Olá, Christopher! Cheguei pelo atendimento da Mel no site do Bunker BHZ. Tentei encontrar a resposta para minha dúvida, mas não consegui. Minha dúvida é: ';
  const THINKING_MS = 2600;
  const AVATAR = './assets/mel-atendente-virtual.webp';
  const POLICY_URL = './politica-de-cancelamento.html';
  const MAP_URL = 'https://www.google.com/maps/search/?api=1&query=Rua+Comendador+Nohme+Salom%C3%A3o+165,+Lagoinha,+Belo+Horizonte,+MG,+31210-050';

  const normalize = (value) => String(value || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim();

  const STOP_WORDS = new Set(['como','qual','quais','quando','onde','quanto','tem','para','por','uma','umas','uns','que','com','das','dos','de','do','da','no','na','nos','nas','e','ou','eu','me','minha','meu','a','o','as','os','ser','sao','sim','nao','sobre','isso','esse','essa','aqui','ali','la','site','bunker']);

  const faqMap = new Map();
  document.querySelectorAll('.faq-question').forEach((node) => {
    const summary = node.querySelector(':scope > summary');
    const answer = node.querySelector(':scope > .faq-answer');
    if (!summary || !answer) return;
    const question = summary.textContent.replace(/\s*\+\s*$/, '').trim();
    faqMap.set(normalize(question), answer.textContent.trim());
  });

  const faqAnswer = (question, fallback) => faqMap.get(normalize(question)) || fallback;

  const intents = [
    {
      id: 'greeting', question: 'Quero começar uma conversa com a Mel',
      aliases: ['oi','ola','olá','bom dia','boa tarde','boa noite','tudo bem','e ai','e aí'],
      answer: () => 'Oi! Tudo bem por aqui. 🐾 Pode me contar o que você quer saber sobre o Bunker.'
    },
    {
      id: 'thanks', question: 'Agradecer à Mel',
      aliases: ['obrigado','obrigada','valeu','agradeco','agradeço','muito obrigado','muito obrigada'],
      answer: () => 'Por nada! Quando precisar, é só me chamar por aqui. 🐾'
    },
    {
      id: 'price', question: 'Quanto custa ensaiar no Bunker?',
      aliases: ['preco','precos','valor','valores','quanto custa','quanto fica','custa','cobram','55 reais','45 reais','90 reais','135 reais','180 reais','por hora','1 hora','2 horas','3 horas','4 horas','1h','2h','3h','4h'],
      answer: (q) => {
        const n = normalize(q);
        if (/sala 1/.test(n) && /1 hora|uma hora|1h/.test(n)) return 'A Sala 1 recebe reservas de 2 a 4 horas. A opção de 1 hora, por R$ 55, é exclusiva da Sala 2.';
        if (/1 hora|uma hora|1h/.test(n) && !/2 horas|3 horas|4 horas|2h|3h|4h/.test(n)) return 'Uma hora custa R$ 55 e está disponível somente na Sala 2.';
        if (/2 horas|2h/.test(n)) return 'Duas horas custam R$ 90 no total, em qualquer uma das salas.';
        if (/3 horas|3h/.test(n)) return 'Três horas custam R$ 135 no total, em qualquer uma das salas.';
        if (/4 horas|4h/.test(n)) return 'Quatro horas custam R$ 180 no total, em qualquer uma das salas.';
        return 'A tabela é esta: 1 hora custa R$ 55, somente na Sala 2. De 2 a 4 horas, o valor é R$ 45 por hora, em ambas as salas: 2h = R$ 90; 3h = R$ 135; 4h = R$ 180.';
      }
    },
    {
      id: 'total', question: 'Como calculo o valor total do ensaio?',
      aliases: ['valor total','total do ensaio','calcular valor','calculo','soma','quanto pago','2 horas','3 horas','4 horas','2h','3h','4h'],
      answer: () => faqAnswer('Como calculo o valor total do ensaio?', '1 hora: R$ 55 (somente Sala 2). 2 horas: R$ 90. 3 horas: R$ 135. 4 horas: R$ 180.')
    },
    {
      id: 'payment', question: 'Como é feito o pagamento?',
      aliases: ['pagamento','pagar','pago','pix','cartao','credito','debito','forma de pagamento','pagar pelo site'],
      answer: () => 'O site informa pagamento via PIX ou cartão, após o agendamento. É possível escolher o pagamento de 50% (sinal) ou 100% (integral). Atenção: o agendamento disponível nesta versão é demonstrativo; nenhum pagamento real é processado.'
    },
    {
      id: 'deposit', question: 'Posso pagar metade para reservar?',
      aliases: ['metade','50%','sinal','entrada','pagar metade','meio pagamento','pagamento parcial'],
      answer: () => 'Sim. A política permite confirmar a reserva com pagamento de 50% (sinal) ou 100% (integral), via PIX ou cartão. Em caso de cancelamento fora do prazo gratuito ou não comparecimento, o sinal de 50% fica retido. Nesta versão demonstrativa, não há cobrança real.'
    },
    {
      id: 'cancel', question: 'Qual é a regra de cancelamento?',
      aliases: ['cancelamento','cancelar','cancela','desmarcar','desmarcacao','desistir','multa','politica de cancelamento','prazo para cancelar','reembolso','devolucao','devolução','estorno'],
      answer: (q) => {
        const n = normalize(q);
        if (/sala 1|sala um/.test(n)) return 'Na Sala 1, o cancelamento é sem custo com 48 horas ou mais de antecedência. Com menos de 48 horas, aplica-se multa de 50% do valor total. O prazo é contado a partir do horário de início do ensaio.';
        if (/sala 2|sala dois/.test(n)) return 'Na Sala 2, o cancelamento é sem custo com 24 horas ou mais de antecedência. Com menos de 24 horas, aplica-se multa de 50% do valor total. O prazo é contado a partir do horário de início do ensaio.';
        return 'A Sala 1 permite cancelamento sem custo até 48 horas antes. Na Sala 2, o prazo é de 24 horas. Fora desses prazos, a multa é de 50% do valor total. Dentro do prazo gratuito, o valor pago é devolvido integralmente.';
      },
      links: [{ label: 'Consultar Política de Cancelamento', href: POLICY_URL, policy: true }]
    },
    {
      id: 'noshow', question: 'Existe cobrança por não comparecimento?',
      aliases: ['nao comparecimento','nao compareci','falta','faltou','no show','no-show','perdi o horario','nao fui','ausencia','cheguei atrasado'],
      answer: () => 'Sim. O não comparecimento gera retenção de 50% do valor total. Se você pagou somente 50% (sinal), esse valor fica retido. Se pagou 100%, metade fica retida e os outros 50% viram cashback para um novo agendamento, sujeito à disponibilidade.',
      links: [{ label: 'Ver regras completas', href: POLICY_URL, policy: true }]
    },
    {
      id: 'cashback', question: 'Como funciona o cashback?',
      aliases: ['cashback','credito','crédito','credito futuro','saldo para outro ensaio','usar depois','reagendar','reagendamento'],
      answer: () => 'Quando o pagamento foi integral e ocorre cancelamento fora do prazo gratuito ou não comparecimento, 50% do total ficam retidos e os outros 50% viram cashback para um futuro agendamento, conforme disponibilidade. O cashback não é dinheiro devolvido.' ,
      links: [{ label: 'Consultar Política de Cancelamento', href: POLICY_URL, policy: true }]
    },
    {
      id: 'reservation', question: 'Como faço uma reserva?',
      aliases: ['reserva','reservar','agendar','agendamento','marcar ensaio','marcar horario','fazer reserva','quero ensaiar','como marco'],
      answer: () => faqAnswer('Como faço uma reserva?', 'Escolha a sala, a data, a duração e um horário disponível. Depois, escolha o pagamento de 50% ou 100%.')
    },
    {
      id: 'advance', question: 'Com quanto tempo de antecedência preciso reservar?',
      aliases: ['antecedencia','antecedência','com quanto tempo','duas horas antes','2 horas antes','prazo minimo','em cima da hora','reservar hoje'],
      answer: () => faqAnswer('Com quanto tempo de antecedência preciso reservar?', 'As duas salas exigem pelo menos 2 horas de antecedência.')
    },
    {
      id: 'availability', question: 'A Mel consegue consultar horários disponíveis?',
      aliases: ['disponibilidade','horario disponivel','horarios livres','tem vaga','tem horario','agenda livre','consultar agenda','vaga hoje','reservar agora'],
      answer: () => 'Eu consigo explicar as regras de reserva, mas não consulto a disponibilidade em tempo real. O formulário e o Bunker Control desta versão são demonstrativos e ainda não estão conectados a uma agenda real.'
    },
    {
      id: 'hours', question: 'Qual é o horário de funcionamento?',
      aliases: ['horario de funcionamento','horarios','abre','fecha','funciona','que horas','sabado','domingo','fim de semana','final de semana'],
      answer: () => faqAnswer('Qual é o horário de funcionamento?', 'Segunda, terça, quarta e sexta, das 09h às 00h. Quinta-feira, das 09h às 19h. Não há expediente informado para sábados e domingos.')
    },
    {
      id: 'duration', question: 'Quanto tempo posso reservar em cada sala?',
      aliases: ['duracao','tempo de ensaio','quantas horas','tempo posso','quanto tempo posso reservar','prazo para reservar','sala 1','sala 2','uma hora','1 hora','2 horas','3 horas','4 horas','1h','2h','3h','4h'],
      answer: (q) => {
        const n = normalize(q);
        if (/sala 1|sala um/.test(n)) return 'A Sala 1 aceita reservas de 2 a 4 horas.';
        if (/sala 2|sala dois/.test(n)) return 'A Sala 2 aceita reservas de 1 a 4 horas.';
        return 'A Sala 1 aceita reservas de 2 a 4 horas. A Sala 2 aceita reservas de 1 a 4 horas.';
      }
    },
    {
      id: 'confirmation', question: 'Quando a reserva é confirmada?',
      aliases: ['confirmada','confirmar','confirmacao','confirmação','bloqueia agenda','bloqueio do horario','depois do pagamento'],
      answer: () => 'A reserva é confirmada automaticamente após a confirmação do pagamento, e a agenda é bloqueada para a data e o horário escolhidos. Nesta versão do site, o fluxo é apenas uma simulação: não há pagamento nem reserva real.'
    },
    {
      id: 'weekly', question: 'Posso reservar um horário fixo toda semana?',
      aliases: ['toda semana','semanal','horario fixo','recorrente','recorrencia','ensaio fixo','ensaio frequente'],
      answer: () => faqAnswer('Posso reservar um horário fixo toda semana?', 'Sim. O Bunker informa condições especiais para ensaios frequentes. Consulte a equipe para combinar a recorrência.')
    },
    {
      id: 'room-details', question: 'O que tem em cada sala?',
      aliases: ['sala 1','sala 2','o que tem na sala','estrutura da sala','diferenca entre salas','diferença entre salas','comparar salas'],
      answer: (q) => {
        const n = normalize(q);
        if (/sala 1|sala um/.test(n)) return 'A Sala 1 recebe ensaios de 2 a 4 horas, até 6 pessoas, e conta com bateria Pearl Roadshow, amplificadores Hartke, Laney e Marshall, mesa Mackie ProFX16, 2 caixas PA JBL Max 15 e microfones Samson Q7 com pedestais. O acesso é sem escadas.';
        if (/sala 2|sala dois/.test(n)) return 'A Sala 2 recebe ensaios de 1 a 4 horas, até 6 pessoas, e conta com bateria Mapex Vênus Copper, amplificadores Ashdown, Peavey e Laney, mesa Zoom LiveTrak L-20 e 2 caixas PA JBL Max 15.';
        return 'As duas salas recebem até 6 pessoas e têm ar-condicionado, isolamento e tratamento acústico. A Sala 1 aceita ensaios de 2 a 4 horas; a Sala 2, de 1 a 4 horas. Os equipamentos variam por sala.';
      }
    },
    {
      id: 'capacity', question: 'Quantas pessoas cabem em cada sala?',
      aliases: ['quantas pessoas','pessoas cabem','capacidade','lotacao','lotação','cabe quantos','seis pessoas','6 pessoas','convidados'],
      answer: () => faqAnswer('Quantas pessoas cabem em cada sala?', 'Cada sala recebe até 6 pessoas.')
    },
    {
      id: 'equipment', question: 'Quais equipamentos estão disponíveis?',
      aliases: ['equipamento','equipamentos','arsenal sonoro','amplificador','amplificadores','bateria','baterias','caixa de som','caixas','mesa de som','microfone','microfones','guitarra','contrabaixo','baixo','pedestal','suporte de teclado','o que tem na sala 1','o que tem na sala 2','equipamentos da sala 1','equipamentos da sala 2'],
      answer: (q) => equipmentAnswer(q)
    },
    {
      id: 'bring', question: 'O que devo levar para o ensaio?',
      aliases: ['o que levar','devo levar','preciso levar','levar instrumento','levar instrumentos','meus instrumentos','acessorios pessoais'],
      answer: () => faqAnswer('O que devo levar para o ensaio?', 'Leve seus instrumentos pessoais e acessórios. A estrutura e os equipamentos disponíveis variam conforme a sala; consulte a lista antes de reservar.')
    },
    {
      id: 'drum-accessories', question: 'Quais acessórios acompanham a bateria da Sala 1?',
      aliases: ['acessorios da bateria','acessórios da bateria','maquina de chimbal','máquina de chimbal','estante de prato','estante de caixa','pedal da bateria','banco da bateria'],
      answer: () => faqAnswer('Quais acessórios acompanham a bateria da Sala 1?', 'Banco, máquina de chimbal, três estantes para pratos, estante de caixa e pedal.')
    },
    {
      id: 'guests', question: 'Posso levar convidados?',
      aliases: ['convidados','visitas','amigos','pessoas extras','levar gente','mais pessoas'],
      answer: () => faqAnswer('Posso levar convidados?', 'Sim. Informe antecipadamente quantas pessoas estarão presentes, respeitando a capacidade máxima de seis pessoas por sala.')
    },
    {
      id: 'acoustics', question: 'As salas têm ar-condicionado e isolamento acústico?',
      aliases: ['ar condicionado','ar-condicionado','climatizado','isolamento acustico','tratamento acustico','acustica','acústica','paredes assimetricas'],
      answer: () => faqAnswer('As salas têm ar-condicionado e isolamento acústico?', 'Sim. As duas salas contam com ar-condicionado, isolamento e tratamento acústico.')
    },
    {
      id: 'wifi', question: 'Há Wi-Fi e sala de espera?',
      aliases: ['wifi','wi fi','internet','sala de espera','sala de descanso','descanso','area externa','área externa'],
      answer: () => faqAnswer('Há Wi-Fi e sala de espera?', 'Sim. O estúdio disponibiliza Wi-Fi, sala de espera ou descanso e área externa. A senha é fornecida na chegada.')
    },
    {
      id: 'location', question: 'Como chegar ao Bunker?',
      aliases: ['onde fica','endereco','endereço','localizacao','localização','como chegar','mapa','rota','lagoinha','bairro'],
      answer: () => 'O Bunker fica na Rua Comendador Nohme Salomão, 165, Lagoinha, Belo Horizonte – MG, CEP 31210-050.',
      links: [{ label: 'Abrir rota no Google Maps', href: MAP_URL, external: true }]
    },
    {
      id: 'parking', question: 'O estúdio tem estacionamento?',
      aliases: ['estacionamento','vaga','vagas','estacionar','parar o carro','carro','moto','garagem'],
      answer: () => faqAnswer('O estúdio tem estacionamento?', 'O estúdio não possui estacionamento próprio. É possível estacionar em frente ao local, sem custo, conforme a disponibilidade de vagas. Se preferir, há estacionamento pago nas proximidades.')
    },
    {
      id: 'recording', question: 'O Bunker oferece gravação profissional?',
      aliases: ['gravacao profissional','gravação profissional','estudio de gravacao','estúdio de gravação','mixagem','masterizacao','masterização','produzir musica','gravar album'],
      answer: () => 'O foco do Bunker é o ensaio musical. O site não anuncia serviços de gravação profissional, mixagem ou masterização. A banda pode registrar o próprio ensaio com equipamentos próprios, após alinhar a estrutura com a equipe.'
    },
    {
      id: 'self-record', question: 'Posso gravar meu ensaio com equipamento próprio?',
      aliases: ['gravar meu ensaio','equipamento proprio','equipamento próprio','gravar com meu','levar gravador','interface de audio','interface de áudio'],
      answer: () => faqAnswer('Posso gravar meu ensaio com equipamento próprio?', 'Sim. A banda é responsável por levar, montar e testar seus equipamentos de gravação. Reserve tempo suficiente para essa preparação.')
    },
    {
      id: 'beer', question: 'Posso comprar cerveja e beber durante o ensaio?',
      aliases: ['cerveja','cerveja gelada','bebida','beber','consumir bebida','bar','comprar bebida'],
      answer: () => 'É possível comprar cerveja gelada no local. Mas não é permitido consumir bebidas dentro das salas durante o ensaio.'
    },
    {
      id: 'food', question: 'Posso levar comida e bebida?',
      aliases: ['comida','lanche','alimentacao','alimentação','levar bebida','levar agua','levar água'],
      answer: () => 'O FAQ informa que comida e bebida podem ser levadas, mas o consumo deve acontecer fora das salas de ensaio. A cerveja gelada também pode ser comprada no local; não é permitido beber dentro das salas.'
    },
    {
      id: 'style', question: 'Há restrição de estilo musical?',
      aliases: ['estilo musical','estilos musicais','rock','metal','samba','sertanejo','pagode','mpb','qualquer estilo','tipo de musica','tipo de música'],
      answer: () => faqAnswer('Há restrição de estilo musical?', 'Não. Bandas e artistas de todos os estilos musicais são bem-vindos.')
    },
    {
      id: 'smoking', question: 'É permitido fumar?',
      aliases: ['fumar','cigarro','cigarro eletronico','cigarro eletrônico','vape','fumante','fumo'],
      answer: () => faqAnswer('É permitido fumar?', 'Não é permitido fumar dentro das instalações. Há uma área externa para fumantes.')
    },
    {
      id: 'accessibility', question: 'As salas têm acesso sem escadas?',
      aliases: ['acessibilidade','cadeirante','cadeira de rodas','sem escadas','rampa','acesso sala 1','acesso sala 2'],
      answer: (q) => {
        const n = normalize(q);
        if (/sala 1|sala um/.test(n)) return 'O site informa que a Sala 1 conta com acesso sem escadas.';
        if (/sala 2|sala dois/.test(n)) return 'A informação publicada sobre acesso sem escadas é específica da Sala 1. Para confirmar as condições de acesso da Sala 2, é necessário consultar a equipe.';
        return 'O site informa que a Sala 1 conta com acesso sem escadas. Para informações específicas sobre a Sala 2, é necessário consultar a equipe.';
      }
    },
    {
      id: 'not-offered', question: 'O que o Bunker não oferece?',
      aliases: ['o que nao tem','o que não tem','nao oferece','não oferece','nao tem','não tem','servicos nao oferecidos','serviços não oferecidos'],
      answer: () => 'Pelas informações publicadas: o Bunker não possui estacionamento próprio e não anuncia serviços de gravação profissional, mixagem ou masterização. Também não é permitido consumir bebidas dentro das salas nem fumar nas instalações. A Sala 1 não oferece reserva de apenas 1 hora.'
    },
    {
      id: 'playlists', question: 'Quais playlists estão disponíveis?',
      aliases: ['playlist','playlists','spotify','musicas do bunker','músicas do bunker','o que ouvir'],
      answer: () => 'O site reúne estas playlists: Blues Rock, Zé Pelin, Sabá(s), Osteoporock, Rock Brasil, Fucking Metal, Motown R’n’b’, Folk You, Baixarias e MPB. Os players do Spotify só carregam quando o visitante escolhe ouvir.'
    },
    {
      id: 'privacy', question: 'Como meus dados são tratados?',
      aliases: ['privacidade','dados pessoais','lgpd','meus dados','seguranca dos dados','segurança dos dados'],
      answer: () => 'A Política de Privacidade explica o tratamento de dados. Nesta demonstração, os dados digitados no formulário ficam somente no armazenamento local do navegador e não são enviados ao Bunker nem a um servidor de reservas. Não informe dados pessoais reais no formulário.',
      links: [{ label: 'Ler Política de Privacidade', href: './politica-de-privacidade.html' }]
    },
    {
      id: 'cookies', question: 'O site utiliza cookies?',
      aliases: ['cookies','cookie','rastreamento','analytics','google maps','spotify player','preferencias de cookies','preferências de cookies'],
      answer: () => 'O site usa armazenamento local para preferências essenciais e da demonstração. Nesta versão, a política informa que não há cookies próprios de publicidade comportamental nem ferramentas próprias de analytics instaladas. Google Maps e players do Spotify dependem da autorização do visitante.',
      links: [{ label: 'Ler Política de Cookies', href: './politica-de-cookies.html' }]
    },
    {
      id: 'demo-data', question: 'O agendamento é real? Meus dados são enviados ao Bunker?',
      aliases: ['agendamento real','reserva real','dados enviados','envia meus dados','formulario demonstrativo','formulário demonstrativo','demonstracao','demonstração','pagamento real','cartao real'],
      answer: () => 'Não nesta versão. O formulário e o Bunker Control são demonstrativos. Os dados ficam apenas no armazenamento local deste navegador; não são enviados ao estúdio ou a um servidor de reservas. Nenhum pagamento, reembolso ou cashback real é processado. Não informe dados pessoais reais.'
    },
    {
      id: 'mel', question: 'Quem é a Mel?',
      aliases: ['quem e mel','quem é mel','mel','cachorrinha','mascote','atendente','assistente'],
      answer: () => 'Eu sou a Mel, a cachorrinha do Bunker! 🐾 Estou aqui para ajudar você a encontrar as informações do estúdio sem precisar procurar em todas as páginas.'
    }
  ];

  function equipmentAnswer(query) {
    const n = normalize(query);
    const room1 = /sala 1|sala um/.test(n);
    const room2 = /sala 2|sala dois/.test(n);
    const roomLabel = room1 ? 'Sala 1' : room2 ? 'Sala 2' : '';
    if (/contrabaixo|baixo|bass/.test(n)) {
      if (room1) return 'Na Sala 1, o amplificador de contrabaixo é Hartke HA2500 — 250 W em 4 Ω ou 180 W em 8 Ω, com entradas ativa e passiva, pré-amplificação A/B, compressão e contour.';
      if (room2) return 'Na Sala 2, o amplificador de contrabaixo é Ashdown Studio 15.';
      return 'Contrabaixo: Sala 1 — Hartke HA2500 (250 W em 4 Ω / 180 W em 8 Ω). Sala 2 — Ashdown Studio 15.';
    }
    if (/guitarra|guitar/.test(n)) {
      if (room1) return 'Na Sala 1, há gabinete de guitarra Laney LV300 e cabeçote Marshall Original 50 valvulado.';
      if (room2) return 'Na Sala 2, há amplificador combo Peavey Classic 50 valvulado e cabeçote Laney Dual IRF-DUALRIG212.';
      return 'Guitarra: Sala 1 — gabinete Laney LV300 e cabeçote Marshall Original 50 valvulado. Sala 2 — combo Peavey Classic 50 valvulado e cabeçote Laney Dual IRF-DUALRIG212.';
    }
    if (/bateria|drum/.test(n)) {
      if (room1) return 'Na Sala 1, há uma bateria Pearl Roadshow: bumbo 22 × 16″, tons 10 × 7″ e 12 × 8″, surdo 16 × 16″ e caixa 14 × 5,5″. Acompanha banco, máquina de chimbal, três estantes para pratos, estante de caixa e pedal.';
      if (room2) return 'Na Sala 2, há uma bateria acústica Mapex Vênus Copper.';
      return 'Baterias: Sala 1 — Pearl Roadshow, com bumbo 22 × 16″, tons 10 × 7″ e 12 × 8″, surdo 16 × 16″ e caixa 14 × 5,5″. Sala 2 — Mapex Vênus Copper.';
    }
    if (/caixa|pa|som/.test(n)) return 'As duas salas contam com 2 caixas de som PA JBL Max 15.';
    if (/mesa|mixer/.test(n)) {
      if (room1) return 'Na Sala 1, a mesa de som é Mackie ProFX16.';
      if (room2) return 'Na Sala 2, a mesa de som é Zoom LiveTrak L-20.';
      return 'Mesas de som: Sala 1 — Mackie ProFX16. Sala 2 — Zoom LiveTrak L-20.';
    }
    if (/microfone|pedestal|suporte/.test(n)) return 'O site lista para a Sala 1: 3 microfones dinâmicos Samson Q7, 3 pedestais de microfone e 1 suporte para teclado. A lista publicada não detalha esses itens para a Sala 2.';
    if (room1) return 'Na Sala 1: contrabaixo Hartke HA2500; guitarra com gabinete Laney LV300 e cabeçote Marshall Original 50 valvulado; bateria Pearl Roadshow; 2 caixas PA JBL Max 15; mesa Mackie ProFX16; 3 microfones Samson Q7, 3 pedestais e 1 suporte para teclado.';
    if (room2) return 'Na Sala 2: contrabaixo Ashdown Studio 15; guitarra com combo Peavey Classic 50 valvulado e cabeçote Laney Dual IRF-DUALRIG212; bateria Mapex Vênus Copper; 2 caixas PA JBL Max 15; mesa Zoom LiveTrak L-20.';
    return faqAnswer('Quais equipamentos estão disponíveis?', 'O site lista amplificadores Hartke, Marshall, Laney, Ashdown e Peavey; baterias Pearl e Mapex; caixas JBL; e mesas Mackie e Zoom. Os modelos variam por sala e estão detalhados no Arsenal sonoro.') + ' Se quiser, escreva “guitarra”, “contrabaixo”, “bateria”, “mesa” ou o nome de uma sala para ver os detalhes.';
  }

  function scoreIntent(query, intent) {
    const q = normalize(query);
    if (!q) return 0;
    const tokens = q.split(/\s+/).filter((t) => t.length > 1);
    let score = 0;
    for (const alias of intent.aliases || []) {
      const a = normalize(alias);
      if (!a) continue;
      if (a.includes(' ') && q.includes(a)) score += 4.5;
      else if (!a.includes(' ') && tokens.includes(a)) score += 2.2;
      else if (!a.includes(' ') && a.length >= 3 && tokens.some((t) => t.length >= 3 && (t.startsWith(a) || a.startsWith(t)))) score += 1.15;
    }
    const qTokens = normalize(intent.question).split(' ').filter((t) => t.length > 3 && !STOP_WORDS.has(t));
    score += qTokens.filter((t) => tokens.includes(t)).length * 0.35;
    return score;
  }

  function getSuggestions(query, limit = 4) {
    const q = normalize(query);
    if (!q) {
      const preferred = ['price','cancel','equipment','location'];
      return preferred.map((id) => intents.find((item) => item.id === id)).filter(Boolean);
    }
    return intents.map((item) => ({ item, score: scoreIntent(query, item) }))
      .filter((row) => row.score > 0.8)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((row) => row.item);
  }

  function resolveIntent(query) {
    const n = normalize(query);
    if (!n) return null;
    if (/^(oi|ola|bom dia|boa tarde|boa noite|tudo bem|e ai|e aí)$/.test(n)) return intents.find((x) => x.id === 'greeting');
    if (/^(obrigado|obrigada|valeu|muito obrigado|muito obrigada)$/.test(n)) return intents.find((x) => x.id === 'thanks');
    // Regras prioritárias evitam confundir cancelamento, ausência, preço e pagamento.
    if (/cashback|credito futuro|credito para/.test(n)) return intents.find((x) => x.id === 'cashback');
    if (/nao comparecimento|nao compareci|nao fui|faltou|falta|no show|no-show|ausencia/.test(n)) return intents.find((x) => x.id === 'noshow');
    if (/cancel|desmarc|desist|politica de cancelamento/.test(n)) return intents.find((x) => x.id === 'cancel');
    if (/valor total|calcular valor|calculo|soma/.test(n)) return intents.find((x) => x.id === 'total');
    if (/preco|precos|valor|quanto custa|quanto fica|reais|r\$/.test(n)) return intents.find((x) => x.id === 'price');
    if (/pix|cartao|pagamento|pagar|sinal|50%|100%|metade/.test(n)) return intents.find((x) => x.id === 'payment');
    if (/cerveja|beber|bebida/.test(n)) return intents.find((x) => x.id === 'beer');
    if (/estacion|vaga|carro|garagem/.test(n)) return intents.find((x) => x.id === 'parking');
    if (/onde fica|endereco|localizacao|como chegar|mapa|rota/.test(n)) return intents.find((x) => x.id === 'location');
    if (/contrabaixo|baixo|guitarra|bateria|amplificador|microfone|mesa de som|caixa pa|equipamento|arsenal/.test(n)) return intents.find((x) => x.id === 'equipment');
    if (/wifi|wi fi|internet|sala de espera|descanso/.test(n)) return intents.find((x) => x.id === 'wifi');
    if (/fumar|cigarro|vape/.test(n)) return intents.find((x) => x.id === 'smoking');
    if (/convidados|amigos|visitas/.test(n)) return intents.find((x) => x.id === 'guests');
    if (/comida|lanche|alimentacao|alimentação/.test(n)) return intents.find((x) => x.id === 'food');
    if (/acessibilidade|cadeirante|cadeira de rodas|sem escadas/.test(n)) return intents.find((x) => x.id === 'accessibility');
    if (/playlist|spotify/.test(n)) return intents.find((x) => x.id === 'playlists');
    if (/privacidade|lgpd|meus dados/.test(n)) return intents.find((x) => x.id === 'privacy');
    if (/cookies|cookie/.test(n)) return intents.find((x) => x.id === 'cookies');
    if (/sala 1|sala um/.test(n) && /o que tem|estrutura|equipamento|arsenal/.test(n)) return intents.find((x) => x.id === 'equipment');
    if (/sala 2|sala dois/.test(n) && /o que tem|estrutura|equipamento|arsenal/.test(n)) return intents.find((x) => x.id === 'equipment');

    const scored = intents.map((item) => ({ item, score: scoreIntent(query, item) })).sort((a, b) => b.score - a.score);
    if (!scored.length || scored[0].score < 2.1) return null;
    if (scored[1] && scored[1].score >= 2.1 && scored[0].score - scored[1].score < 0.65) return { ambiguous: scored.filter((row) => row.score >= 2.0).slice(0, 4).map((row) => row.item) };
    return scored[0].item;
  }

  function init() {
    if (document.getElementById('mel-assistant-root')) return;

    const root = document.createElement('div');
    root.id = 'mel-assistant-root';
    root.innerHTML = `
      <button class="mel-launcher" type="button" aria-label="Conversar com a Mel" aria-expanded="false" aria-controls="mel-panel">
        <img src="${AVATAR}" alt="Mel, a cachorrinha do Bunker BHZ" width="2048" height="2048">
        <span class="mel-launcher__dot" aria-hidden="true"></span>
        <span class="mel-launcher__label">Falar com a Mel</span>
      </button>
      <section class="mel-panel" id="mel-panel" role="dialog" aria-label="Atendimento da Mel" aria-modal="false" hidden>
        <header class="mel-panel__head">
          <div class="mel-panel__avatar"><img src="${AVATAR}" alt="" width="2048" height="2048"></div>
          <div class="mel-panel__identity"><strong class="mel-panel__name">Mel</strong><span class="mel-panel__status">Assistente do Bunker BHZ</span></div>
          <button class="mel-panel__close" type="button" aria-label="Fechar conversa">×</button>
        </header>
        <div class="mel-panel__notice">Respostas rápidas com base nas informações publicadas no site.</div>
        <div class="mel-chat-log" id="mel-chat-log" aria-live="polite" aria-relevant="additions text"></div>
        <div class="mel-suggestions" id="mel-suggestions" aria-label="Sugestões de perguntas"></div>
        <form class="mel-panel__composer" id="mel-chat-form" autocomplete="off">
          <input class="mel-panel__input" id="mel-chat-input" type="text" maxlength="240" placeholder="Digite sua dúvida ou uma palavra..." aria-label="Digite sua dúvida">
          <button class="mel-panel__send" id="mel-chat-send" type="submit">Enviar</button>
        </form>
        <div class="mel-panel__footnote">A Mel consulta o conteúdo do site. Se não encontrar a resposta, ela orienta você.</div>
      </section>`;
    document.body.appendChild(root);

    const launcher = root.querySelector('.mel-launcher');
    const panel = root.querySelector('.mel-panel');
    const closeButton = root.querySelector('.mel-panel__close');
    const log = root.querySelector('#mel-chat-log');
    const suggestionsBox = root.querySelector('#mel-suggestions');
    const form = root.querySelector('#mel-chat-form');
    const input = root.querySelector('#mel-chat-input');
    const sendButton = root.querySelector('#mel-chat-send');

    let greeted = false;
    let busy = false;
    let unresolvedAttempts = 0;
    let lastUnresolvedQuestion = '';

    function scrollToBottom() { log.scrollTop = log.scrollHeight; }

    function addMessage(kind, text, links = []) {
      const row = document.createElement('div');
      row.className = `mel-message mel-message--${kind}`;
      if (kind === 'assistant') {
        const avatar = document.createElement('span');
        avatar.className = 'mel-message__mini-avatar';
        const image = document.createElement('img');
        image.src = AVATAR;
        image.alt = '';
        avatar.appendChild(image);
        row.appendChild(avatar);
      }
      const bubble = document.createElement('div');
      bubble.className = 'mel-message__bubble';
      bubble.textContent = text;
      const visibleLinks = links.filter((link) => !(link.policy && /politica-de-cancelamento\.html$/.test(window.location.pathname)));
      if (visibleLinks.length) {
        const linksWrap = document.createElement('div');
        linksWrap.className = 'mel-message__links';
        visibleLinks.forEach((link) => {
          const a = document.createElement('a');
          a.className = 'mel-link-button' + (link.whatsapp ? ' mel-link-button--whatsapp' : '');
          a.href = link.href;
          a.textContent = link.label;
          if (link.policy) a.setAttribute('data-policy-popup', '');
          if (link.external || link.whatsapp) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
          linksWrap.appendChild(a);
        });
        bubble.appendChild(linksWrap);
      }
      row.appendChild(bubble);
      log.appendChild(row);
      scrollToBottom();
      return row;
    }

    function addTyping() {
      const row = document.createElement('div');
      row.className = 'mel-message mel-message--assistant';
      row.dataset.typing = 'true';
      const avatar = document.createElement('span');
      avatar.className = 'mel-message__mini-avatar';
      const image = document.createElement('img'); image.src = AVATAR; image.alt = '';
      avatar.appendChild(image);
      const bubble = document.createElement('div'); bubble.className = 'mel-message__bubble';
      bubble.setAttribute('aria-label', 'Mel está digitando');
      const dots = document.createElement('span'); dots.className = 'mel-typing';
      dots.innerHTML = '<span></span><span></span><span></span>';
      bubble.appendChild(dots);
      row.append(avatar, bubble);
      log.appendChild(row);
      scrollToBottom();
      return row;
    }

    function setBusy(value) {
      busy = value;
      input.disabled = value;
      sendButton.disabled = value;
      launcher.setAttribute('aria-busy', String(value));
    }

    function renderSuggestions(query = '') {
      suggestionsBox.replaceChildren();
      const suggestions = getSuggestions(query, 4);
      if (!suggestions.length) {
        suggestionsBox.hidden = true;
        return;
      }
      suggestionsBox.hidden = false;
      const label = document.createElement('span');
      label.className = 'mel-suggestions__label';
      label.textContent = query ? 'Talvez você queira saber' : 'Perguntas frequentes';
      const list = document.createElement('div');
      list.className = 'mel-suggestions__list';
      suggestions.forEach((intent) => {
        const button = document.createElement('button');
        button.className = 'mel-suggestion';
        button.type = 'button';
        button.textContent = intent.question;
        button.addEventListener('click', () => ask(intent.question, intent.id));
        list.appendChild(button);
      });
      suggestionsBox.append(label, list);
    }

    function getAnswer(intent, query) {
      const answer = typeof intent.answer === 'function' ? intent.answer(query) : intent.answer;
      return { text: answer, links: intent.links || [] };
    }

    function addWhatsAppEscalation(query) {
      const message = WA_MESSAGE_PREFIX + (query || 'Preciso de ajuda com uma dúvida sobre o Bunker.') + ' Pode me ajudar?';
      const href = `https://wa.me/${WA_PHONE}?text=${encodeURIComponent(message)}`;
      addMessage('assistant', 'Ainda não encontrei uma resposta segura para essa dúvida. Para não passar uma informação errada, agora você pode falar diretamente com o Christopher.', [
        { label: 'Falar com Christopher no WhatsApp', href, whatsapp: true }
      ]);
    }

    function showUnresolved(query) {
      unresolvedAttempts += 1;
      lastUnresolvedQuestion = query;
      if (unresolvedAttempts < 2) {
        addMessage('assistant', 'Não encontrei essa informação com segurança no conteúdo publicado. Você pode tentar escrever de outro jeito ou escolher um dos assuntos abaixo.');
        renderSuggestions('');
        return;
      }
      addWhatsAppEscalation(lastUnresolvedQuestion);
      renderSuggestions('');
    }

    function ask(query, selectedId = null) {
      const clean = String(query || '').trim();
      if (!clean || busy) return;
      addMessage('user', clean);
      input.value = '';
      renderSuggestions('');
      setBusy(true);
      const typing = addTyping();
      const intent = selectedId ? intents.find((item) => item.id === selectedId) : resolveIntent(clean);

      window.setTimeout(() => {
        typing.remove();
        setBusy(false);
        if (intent && intent.ambiguous) {
          unresolvedAttempts = 0;
          addMessage('assistant', 'Encontrei alguns assuntos parecidos. Qual deles responde melhor à sua dúvida?');
          renderSuggestionsFromList(intent.ambiguous);
          input.focus();
          return;
        }
        if (!intent) {
          showUnresolved(clean);
          input.focus();
          return;
        }
        unresolvedAttempts = 0;
        const response = getAnswer(intent, clean);
        addMessage('assistant', response.text, response.links);
        renderFollowups(intent.id);
        input.focus();
      }, THINKING_MS);
    }

    function renderSuggestionsFromList(items) {
      suggestionsBox.replaceChildren();
      suggestionsBox.hidden = !items.length;
      if (!items.length) return;
      const label = document.createElement('span'); label.className = 'mel-suggestions__label'; label.textContent = 'Escolha uma pergunta';
      const list = document.createElement('div'); list.className = 'mel-suggestions__list';
      items.forEach((intent) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'mel-suggestion'; b.textContent = intent.question;
        b.addEventListener('click', () => ask(intent.question, intent.id)); list.appendChild(b);
      });
      suggestionsBox.append(label, list);
    }

    function renderFollowups(id) {
      const related = {
        price: ['total','payment','reservation'],
        total: ['price','reservation'],
        payment: ['deposit','confirmation','cancel'],
        deposit: ['cancel','cashback','noshow'],
        cancel: ['noshow','cashback','deposit'],
        noshow: ['cashback','cancel'],
        cashback: ['cancel','deposit'],
        reservation: ['advance','confirmation','availability'],
        equipment: ['bring','capacity','duration'],
        location: ['parking','hours'],
        parking: ['location'],
        beer: ['food','smoking'],
        recording: ['self-record','equipment'],
        privacy: ['cookies','demo-data'],
        cookies: ['privacy','demo-data']
      }[id] || [];
      renderSuggestionsFromList(related.map((key) => intents.find((item) => item.id === key)).filter(Boolean).slice(0, 4));
    }

    function openPanel() {
      panel.hidden = false;
      launcher.setAttribute('aria-expanded', 'true');
      launcher.setAttribute('aria-label', 'Fechar atendimento da Mel');
      if (!greeted) {
        greeted = true;
        addMessage('assistant', 'Olá, eu sou a Mel. Se você não teve tempo de olhar tudo no site, posso ajudar com qualquer dúvida. É só me dizer o que precisa, resumir sua dúvida ou escrever uma palavra, e eu te mostro as respostas.');
        renderSuggestions('');
      }
      window.setTimeout(() => input.focus(), 40);
    }

    function closePanel() {
      panel.hidden = true;
      launcher.setAttribute('aria-expanded', 'false');
      launcher.setAttribute('aria-label', 'Conversar com a Mel');
    }

    launcher.addEventListener('click', () => panel.hidden ? openPanel() : closePanel());
    closeButton.addEventListener('click', closePanel);
    const adminArea = document.getElementById('admin');
    if (adminArea) {
      const adminObserver = new MutationObserver(() => {
        const adminOpen = !adminArea.hidden;
        if (adminOpen) closePanel();
        root.hidden = adminOpen;
      });
      adminObserver.observe(adminArea, { attributes: true, attributeFilter: ['hidden'] });
    }
    form.addEventListener('submit', (event) => { event.preventDefault(); ask(input.value); });
    input.addEventListener('input', () => { if (!busy) renderSuggestions(input.value.trim()); });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !panel.hidden) closePanel(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
