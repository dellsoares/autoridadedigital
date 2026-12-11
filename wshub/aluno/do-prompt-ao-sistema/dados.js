/* WS Hub · Do prompt ao sistema · roteiro prático em 12 aulas (v1.0). */
window.DPS_DADOS={
  "course":{
    "title":"Do prompt ao sistema",
    "subtitle":"Monte assistentes especialistas e automações com IA na prática, mesmo sem saber programar.",
    "tagline":"Você define o método. A IA executa a rotina. O controle continua seu.",
    "prereq":"Ter feito Do prompt ao site é indicado para aproveitar ainda mais, mas não é obrigatório."
  },
  "lessons":[
    {
      "id":"0.1",
      "group":0,
      "avatar":"assets/wendell-analogia-1-1.webp",
      "goal":"Entender a diferença entre fazer pedidos avulsos no chat e montar um sistema repetível com IA.",
      "title":"Do pedido solto à rotina repetível",
      "full_title":"Aula 0.1 — Do pedido solto à rotina repetível",
      "opening":"“Improvisar um acorde funciona uma vez. Para tocar a música toda noite sem errar, você precisa de arranjo e ensaio.”",
      "opening_html":"<p>“Improvisar um acorde funciona uma vez. Para tocar a música toda noite sem errar, você precisa de arranjo e ensaio.”</p>\n",
      "sections":[
        {
          "title":"Explicação",
          "html":"<p>Quando você abre um chat novo e explica tudo do zero, está usando a IA no <strong>modo improviso</strong>. Funciona para uma dúvida rápida, mas cansa quando a tarefa se repete toda semana. Um <strong>sistema com IA</strong> junta três peças simples: contexto fixo, regras claras e formato de saída previsível.</p>\n"
        },
        {
          "title":"Vitória rápida de 2 minutos",
          "html":"<ol class=\"didactic-list\"><li>Pense em uma tarefa que você repete toda semana (responder clientes, revisar textos, resumir reuniões ou montar orçamentos).</li><li>Anote abaixo qual é essa tarefa e quanto tempo ela costuma tomar hoje.</li><li>Você vai usar esse exemplo real como laboratório ao longo do curso.</li></ol>\n"
        }
      ],
      "prompt_title":"Prompt 0.1 — Diagnosticar minha tarefa repetitiva",
      "prompt":"Atue como consultor de produtividade prática para iniciantes em IA. Eu repito esta tarefa na minha rotina: [DESCREVA A TAREFA]. Antes de sugerir ferramentas, divida essa tarefa em 4 etapas simples (entrada, análise, rascunho e revisão humana) e me diga onde a IA pode economizar tempo sem tirar meu controle.",
      "free_html":"<p>Rodar o diagnóstico em qualquer chat gratuito (Gemini, Claude ou ChatGPT).</p>\n",
      "turbo_html":"<p>Usar sua conta paga atual, mantendo o foco em processos simples antes de escalar.</p>\n",
      "major":"Não comece pela ferramenta da moda. Comece pela tarefa que mais consome sua energia toda semana.",
      "checkpoint_title":"Checkpoint",
      "checkpoint_html":"<p>Confirme que identificou sua tarefa repetitiva e entendeu a diferença entre pedido avulso e sistema.</p>\n"
    },
    {
      "id":"0.2",
      "group":0,
      "avatar":"assets/wendell-analogia-2-2.webp",
      "goal":"Aplicar higiene de dados e escolher o processo que vai virar seu primeiro assistente.",
      "title":"Dados seguros, LGPD e escolha do seu processo",
      "full_title":"Aula 0.2 — Dados seguros, LGPD e escolha do seu processo",
      "opening":"“Antes de ligar os cabos na mesa de som, confira o que vai para o palco e o que fica trancado no case.”",
      "opening_html":"<p>“Antes de ligar os cabos na mesa de som, confira o que vai para o palco e o que fica trancado no case.”</p>\n",
      "sections":[
        {
          "title":"Explicação",
          "html":"<p>Ao criar bases de conhecimento e automações, a regra da <strong>LGPD (Lei nº 13.709/2018)</strong> fica ainda mais importante: não alimente assistentes com CPFs, senhas, dados bancários, prontuários ou listas privadas de clientes. Use <strong>informações públicas, políticas internas autorizadas e modelos anonimizados</strong>.</p>\n"
        },
        {
          "title":"Escolha seu laboratório",
          "html":"<p>Defina qual rotina vai construir no curso. Pode ser um <strong>processo real do seu trabalho</strong> ou um destes <strong>3 modelos de treino</strong>:</p><ol class=\"didactic-list\"><li><strong>Atendimento e FAQ:</strong> responder dúvidas frequentes de clientes com base nos dados reais do serviço.</li><li><strong>Revisor editorial:</strong> padronizar textos, e-mails ou posts no seu tom de voz sem cara de IA.</li><li><strong>Triagem de pedidos:</strong> ler mensagens recebidas, classificar urgência e preparar rascunho de resposta.</li></ol>\n"
        }
      ],
      "prompt_title":"Prompt 0.2 — Filtro de privacidade antes de montar a base",
      "prompt":"Vou montar um assistente de IA para ajudar nesta rotina: [DESCREVA A ROTINA]. Liste em duas colunas curtas: (1) quais informações e documentos são seguros para colocar na base de conhecimento; (2) quais dados pessoais ou sigilosos eu devo remover ou substituir por marcadores como [NOME] antes de subir qualquer arquivo.",
      "free_html":"<p>Usar o filtro antes de subir qualquer documento em cadernos ou projetos gratuitos.</p>\n",
      "turbo_html":"<p>Revisar também as opções de privacidade e desativação de treinamento da sua conta contratada.</p>\n",
      "major":"Se um dado não é necessário para a IA raciocinar, ele não entra no sistema. Anonimizar leva segundos e evita riscos.",
      "checkpoint_title":"Checkpoint",
      "checkpoint_html":"<p>Escolha o processo do curso e confirme o compromisso de higiene de dados para liberar a Etapa 1.</p>\n"
    },
    {
      "id":"1.1",
      "group":1,
      "avatar":"assets/wendell-analogia-1-2.webp",
      "goal":"Mapear entradas, regras e saídas de uma tarefa real antes de configurar qualquer ferramenta.",
      "title":"Mapeie uma tarefa real antes de automatizar",
      "full_title":"Aula 1.1 — Mapeie uma tarefa real antes de automatizar",
      "opening":"“Automatizar um processo bagunçado só faz a bagunça acontecer mais rápido.”",
      "opening_html":"<p>“Automatizar um processo bagunçado só faz a bagunça acontecer mais rápido.”</p>\n",
      "sections":[
        {
          "title":"Explicação",
          "html":"<p>Todo sistema previsível responde a três perguntas: <strong>o que entra</strong> (mensagem, texto bruto, formulário), <strong>o que precisa ser consultado</strong> (suas regras e fatos reais) e <strong>o que sai</strong> (rascunho de resposta, tabela, resumo ou checklist). Sem esse desenho, a IA adivinha.</p>\n"
        },
        {
          "title":"Prática guiada",
          "html":"<ol class=\"didactic-list\"><li>Escreva em uma linha qual é o ponto de partida da sua tarefa (ex.: cliente envia pergunta no WhatsApp).</li><li>Liste 2 critérios que você sempre confere antes de responder.</li><li>Defina o formato exato da entrega final (ex.: resposta curta de até 4 linhas + próximo passo).</li></ol>\n"
        }
      ],
      "prompt_title":"Prompt 1.1 — Desenho do meu fluxo em 1 página",
      "prompt":"Ajude-me a mapear esta rotina antes de criar um assistente de IA: [DESCREVA A ROTINA]. Organize o mapa em quatro blocos curtos: 1) Entrada padrão; 2) Informações que a IA precisa consultar; 3) Decisões que continuam 100% humanas; 4) Formato exato da saída. Seja direto e não invente etapas complexas.",
      "free_html":"<p>Montar o mapa em um bloco de notas ou rascunho contínuo antes de abrir qualquer ferramenta de automação.</p>\n",
      "turbo_html":"<p>Exportar o mapa para seu gerenciador de projetos, mantendo o desenho enxuto.</p>\n",
      "major":"Quanto mais simples o mapa no papel, mais confiável fica o assistente na prática.",
      "checkpoint_title":"Checkpoint",
      "checkpoint_html":"<p>Registre entrada, fonte de consulta e saída esperada do seu processo.</p>\n"
    },
    {
      "id":"1.2",
      "group":1,
      "avatar":"assets/wendell-analogia-1-3.webp",
      "goal":"Criar uma base de conhecimento limpa e fechada para reduzir invenções da IA.",
      "title":"Monte sua base de conhecimento sem invenções",
      "full_title":"Aula 1.2 — Monte sua base de conhecimento sem invenções",
      "opening":"“Sem partitura na estante, cada músico toca uma música diferente. A base de conhecimento é a partitura oficial.”",
      "opening_html":"<p>“Sem partitura na estante, cada músico toca uma música diferente. A base de conhecimento é a partitura oficial.”</p>\n",
      "sections":[
        {
          "title":"Explicação",
          "html":"<p>No mundo da IA, consultar seus próprios arquivos antes de responder se chama <strong>RAG (geração aumentada por recuperação)</strong>. Na prática, significa entregar um documento limpo (.txt, .md ou PDF simples) com fatos confirmados: serviços, horários, políticas, perguntas frequentes e limites. Quando a resposta não está lá, a IA deve dizer <strong>“não consta na base”</strong> em vez de inventar.</p>\n"
        },
        {
          "title":"Estrutura mínima do arquivo-base",
          "html":"<ul class=\"didactic-list\"><li><strong>Quem somos e o que fazemos:</strong> descrição objetiva e verificável.</li><li><strong>Serviços e regras:</strong> prazos, condições e o que NÃO fazemos.</li><li><strong>FAQ real:</strong> 5 a 10 dúvidas que chegam de verdade com respostas aprovadas.</li><li><strong>Canais oficiais:</strong> links e contatos autorizados.</li></ul>\n"
        }
      ],
      "prompt_title":"Prompt 1.2 — Estruturar minha base de conhecimento limpa",
      "prompt":"Transforme as anotações brutas abaixo em um documento de base de conhecimento limpo, estruturado por tópicos claros, para ser consultado por um assistente de IA. Regra obrigatória: use APENAS os fatos presentes no texto abaixo. Se alguma informação estiver vaga ou faltando, liste em uma seção final chamada [PENDENTE DE CONFIRMAÇÃO].\n\nAnotações: [COLE SUAS ANOTAÇÕES]",
      "free_html":"<p>Salvar o documento final como arquivo `.txt` ou `.md` leve para subir em qualquer plataforma gratuita.</p>\n",
      "turbo_html":"<p>Organizar múltiplos arquivos separados por tema dentro de Projetos ou pastas sincronizadas.</p>\n",
      "major":"Um arquivo enxuto e atualizado vale mais do que 50 PDFs velhos e contraditórios.",
      "checkpoint_title":"Checkpoint",
      "checkpoint_html":"<p>Confirme que montou seu documento-base sem dados sigilosos e com a regra de não inventar.</p>\n"
    },
    {
      "id":"1.3",
      "group":1,
      "avatar":"assets/wendell-analogia-1-5.webp",
      "goal":"Escrever instruções de sistema com papel, tom de voz, restrições e formato fixo de resposta.",
      "title":"Regras, tom de voz e formato fixo de resposta",
      "full_title":"Aula 1.3 — Regras, tom de voz e formato fixo de resposta",
      "opening":"“Dar personalidade a um assistente não é pedir criatividade infinita; é definir o que ele deve e o que nunca deve fazer.”",
      "opening_html":"<p>“Dar personalidade a um assistente não é pedir criatividade infinita; é definir o que ele deve e o que nunca deve fazer.”</p>\n",
      "sections":[
        {
          "title":"Explicação",
          "html":"<p>Uma boa <strong>instrução de sistema</strong> (o manual interno do assistente) tem 4 blocos curtos: <strong>Papel</strong> (quem ele é), <strong>Fonte</strong> (de onde tira a verdade), <strong>Restrições</strong> (o que é proibido inventar ou prometer) e <strong>Formato</strong> (como entregar sempre no mesmo padrão).</p>\n"
        },
        {
          "title":"Prática",
          "html":"<p>Escreva 3 palavras que definem seu tom de voz (ex.: direto, acolhedor, sem jargão) e 2 frases ou clichês que você proíbe o assistente de usar (ex.: “soluções inovadoras”, “com certeza!”).</p>\n"
        }
      ],
      "prompt_title":"Prompt 1.3 — Gerar o manual de instruções do assistente",
      "prompt":"Crie uma instrução de sistema (system prompt) clara e direta para um assistente de IA com base nestes dados:\n- Função: [FUNÇÃO DO ASSISTENTE]\n- Público: [QUEM VAI LER]\n- Tom de voz: [3 CARACTERÍSTICAS]\n- Proibições: [CLICHÊS OU PROMESSAS PROIBIDAS]\n- Formato da saída: [EX.: 1 PARÁGRAFO CURTO + LISTA DE PRÓXIMOS PASSOS]\n\nInclua a regra explícita de responder apenas com base nos arquivos anexados e avisar quando faltar informação.",
      "free_html":"<p>Guardar esse manual no rascunho contínuo para colar nas instruções do seu assistente.</p>\n",
      "turbo_html":"<p>Versionar o manual conforme você testa e refina as respostas ao longo das semanas.</p>\n",
      "major":"A regra mais poderosa de qualquer assistente é ensinar o que dizer quando ele NÃO sabe a resposta.",
      "checkpoint_title":"Checkpoint da etapa",
      "checkpoint_html":"<p>Registre o papel, uma proibição clara e o formato de saída do seu assistente. <strong>Conquista:</strong> “Base pronta”.</p>\n"
    },
    {
      "id":"2.1",
      "group":2,
      "avatar":"assets/wendell-analogia-1-4.webp",
      "goal":"Configurar seu primeiro assistente especialista usando recursos gratuitos (Skills ou Projetos).",
      "title":"Crie seu primeiro assistente especialista",
      "full_title":"Aula 2.1 — Crie seu primeiro assistente especialista",
      "opening":"“Em vez de explicar o roteiro toda vez que a cortina abre, você treina um integrante fixo da equipe.”",
      "opening_html":"<p>“Em vez de explicar o roteiro toda vez que a cortina abre, você treina um integrante fixo da equipe.”</p>\n",
      "sections":[
        {
          "title":"Explicação",
          "html":"<p>Com a base de conhecimento (aula 1.2) e o manual de instruções (aula 1.3) prontos, você cria um <strong>assistente especialista</strong>. Você pode montar isso gratuitamente usando <strong>Skills no Gemini</strong>, <strong>Projetos no Claude</strong> ou instruções personalizadas na sua ferramenta preferida: basta anexar o arquivo-base e colar as regras uma única vez.</p>\n"
        },
        {
          "title":"Passo a passo prático",
          "html":"<ol class=\"didactic-list\"><li>Abra a ferramenta escolhida e crie uma nova Skill ou Projeto.</li><li>Dê um nome objetivo (ex.: <em>Atendimento · Confeitaria</em>).</li><li>Cole o manual de instruções da aula 1.3.</li><li>Anexe o arquivo da base de conhecimento da aula 1.2.</li><li>Faça 2 perguntas reais e confira se o assistente seguiu o tom e o formato.</li></ol>\n"
        }
      ],
      "prompt_title":"Prompt 2.1 — Primeiro teste guiado do assistente",
      "prompt":"Antes de começarmos a usar este assistente no dia a dia, confirme em 3 tópicos curtos: (1) qual é o seu papel aqui; (2) quais fontes você vai consultar; (3) o que você fará se eu perguntar algo que não está nos arquivos anexados.",
      "free_html":"<p>Usar a camada gratuita do Gemini ou do Claude com um único arquivo-base bem enxuto.</p>\n",
      "turbo_html":"<p>Compartilhar o assistente com colegas de equipe ou conectar mais documentos no plano pago.</p>\n",
      "major":"Um assistente bem feito faz uma coisa só muito bem. Evite criar um “assistente faz-tudo”.",
      "checkpoint_title":"Checkpoint",
      "checkpoint_html":"<p>Confirme que configurou seu assistente com instruções fixas, base anexada e fez o primeiro teste.</p>\n"
    },
    {
      "id":"2.2",
      "group":2,
      "avatar":"assets/wendell-analogia-2-1.webp",
      "goal":"Usar cadernos de fontes fechadas (como NotebookLM) para consultas fiéis com citação do trecho original.",
      "title":"Caderno de fontes para consultas fiéis",
      "full_title":"Aula 2.2 — Caderno de fontes para consultas fiéis",
      "opening":"“Quando a resposta precisa de prova, não basta memória: é preciso apontar a página exata.”",
      "opening_html":"<p>“Quando a resposta precisa de prova, não basta memória: é preciso apontar a página exata.”</p>\n",
      "sections":[
        {
          "title":"Explicação",
          "html":"<p>Ferramentas de <strong>caderno de fontes</strong> (como o NotebookLM do Google) trabalham ancoradas apenas nos documentos que você sobe — PDFs, links, anotações ou transcrições. Cada resposta traz <strong>citações clicáveis</strong> mostrando de onde veio aquela frase, o que reduz drasticamente o risco de invenção.</p>\n"
        },
        {
          "title":"Quando usar caderno em vez de chat comum",
          "html":"<ul class=\"didactic-list\"><li>Consultar manuais, contratos-modelo, catálogos ou aulas longas.</li><li>Cruzar 3 ou mais documentos para montar um FAQ sem inventar regras.</li><li>Conferir exatamente onde uma informação aparece antes de enviar ao cliente.</li></ul>\n"
        }
      ],
      "prompt_title":"Prompt 2.2 — Consulta auditável com citação de fonte",
      "prompt":"Com base exclusivamente nas fontes deste caderno, responda à dúvida: [PERGUNTA DO CLIENTE OU TEMA]. Cite o trecho exato da fonte que comprova cada ponto. Se algum detalhe da pergunta não estiver coberto pelos documentos, informe claramente o que ficou sem resposta.",
      "free_html":"<p>Criar um caderno gratuito no NotebookLM com seus documentos públicos ou de estudo.</p>\n",
      "turbo_html":"<p>Usar limites ampliados de fontes e compartilhamento em equipe, se já tiver plano contratado.</p>\n",
      "major":"Citação clicável não é enfeite: é o seu atalho para auditar a IA em 10 segundos.",
      "checkpoint_title":"Checkpoint",
      "checkpoint_html":"<p>Registre uma consulta feita em fonte fechada e confirme que verificou a citação original.</p>\n"
    },
    {
      "id":"2.3",
      "group":2,
      "avatar":"assets/wendell-analogia-2-3.webp",
      "goal":"Dividir tarefas complexas em uma cadeia de etapas curtas para melhorar a qualidade da entrega.",
      "title":"Encadeie etapas: entrada, rascunho e revisão",
      "full_title":"Aula 2.3 — Encadeie etapas: entrada, rascunho e revisão",
      "opening":"“Ninguém grava, mixa e masteriza a música no mesmo botão. Separar etapas evita atropelo.”",
      "opening_html":"<p>“Ninguém grava, mixa e masteriza a música no mesmo botão. Separar etapas evita atropelo.”</p>\n",
      "sections":[
        {
          "title":"Explicação",
          "html":"<p>Pedir tudo em um prompt gigante costuma gerar texto raso. Em um <strong>fluxo encadeado</strong>, a saída de um passo vira a entrada do próximo: <strong>Passo 1 (Triagem)</strong> entende o pedido; <strong>Passo 2 (Rascunho)</strong> escreve usando a base; <strong>Passo 3 (Revisão)</strong> checa tom, fatos e tamanho antes de você aprovar.</p>\n"
        },
        {
          "title":"Prática",
          "html":"<p>Teste o encadeamento em 2 mensagens seguidas no mesmo assistente: na primeira, peça apenas a triagem e os pontos-chave; na segunda, peça o rascunho final + uma checagem crítica contra suas regras.</p>\n"
        }
      ],
      "prompt_title":"Prompt 2.3 — Revisão automática antes da aprovação humana",
      "prompt":"Revise o rascunho acima usando estas 4 checagens: (1) Há alguma promessa ou dado que não está na base? (2) O tom está natural e sem clichês? (3) A resposta cabe no tamanho combinado? (4) Falta algum próximo passo claro para a pessoa? Liste apenas o que precisa ajuste e entregue a versão corrigida.",
      "free_html":"<p>Executar o encadeamento em 2 ou 3 mensagens curtas no mesmo chat do assistente.</p>\n",
      "turbo_html":"<p>Automatizar o encadeamento em blocos separados quando o volume de pedidos crescer.</p>\n",
      "major":"Pedir para a própria IA revisar o rascunho contra um checklist curto elimina metade dos erros antes de chegar em você.",
      "checkpoint_title":"Checkpoint",
      "checkpoint_html":"<p>Confirme que rodou uma tarefa dividida em etapas e aplicou o passo de revisão.</p>\n"
    },
    {
      "id":"2.4",
      "group":2,
      "avatar":"assets/wendell-analogia-2-4.webp",
      "goal":"Testar o assistente com perguntas difíceis e corrigir falhas direto nas instruções.",
      "title":"Teste de estresse: quando o assistente erra",
      "full_title":"Aula 2.4 — Teste de estresse: quando o assistente erra",
      "opening":"“Melhor descobrir um microfone chiando na passagem de som do que na frente da plateia.”",
      "opening_html":"<p>“Melhor descobrir um microfone chiando na passagem de som do que na frente da plateia.”</p>\n",
      "sections":[
        {
          "title":"Explicação",
          "html":"<p>Antes de confiar no assistente, faça um <strong>teste de estresse</strong> com 3 cenários reais: (1) uma pergunta fora do escopo; (2) uma pergunta pedindo desconto ou prazo que não existe na base; (3) uma mensagem confusa ou mal escrita. Se ele errar, não brigue no chat: <strong>corrija a regra no manual de instruções</strong>.</p>\n"
        }
      ],
      "prompt_title":"Prompt 2.4 — Ajustar a regra a partir de um erro real",
      "prompt":"Durante um teste, meu assistente cometeu este erro: [DESCREVA O ERRO]. Abaixo estão as instruções atuais dele: [COLE AS INSTRUÇÕES]. Reescreva apenas o trecho necessário das instruções para evitar que esse erro se repita, sem deixar o texto longo nem apagar regras que já funcionam.",
      "free_html":"<p>Rodar os 3 testes manualmente e atualizar o bloco de instruções do assistente.</p>\n",
      "turbo_html":"<p>Manter uma pequena planilha com perguntas-teste para rodar sempre que atualizar a base.</p>\n",
      "major":"Corrigir no chat resolve só hoje. Corrigir na instrução do assistente resolve para sempre.",
      "checkpoint_title":"Checkpoint da etapa",
      "checkpoint_html":"<p>Registre um teste difícil que você fez e o ajuste aplicado. <strong>Conquista:</strong> “Assistente validado”.</p>\n"
    },
    {
      "id":"3.1",
      "group":3,
      "avatar":"assets/wendell-analogia-2-5.webp",
      "goal":"Entender a lógica de gatilho, filtro e ação para conectar ferramentas sem programar.",
      "title":"Gatilho, filtro e ação: automação sem código",
      "full_title":"Aula 3.1 — Gatilho, filtro e ação: automação sem código",
      "opening":"“Automação não é mágica: é uma fila de dominós onde você escolhe exatamente quando o primeiro cai.”",
      "opening_html":"<p>“Automação não é mágica: é uma fila de dominós onde você escolhe exatamente quando o primeiro cai.”</p>\n",
      "sections":[
        {
          "title":"Explicação",
          "html":"<p>Plataformas visuais sem código (como <strong>Make</strong>, Zapier ou n8n) funcionam sempre na mesma estrutura de blocos: <strong>Gatilho</strong> (o evento que dispara tudo, ex.: novo formulário), <strong>Filtro</strong> (só segue se cumprir a regra), <strong>Ação da IA</strong> (classifica ou gera rascunho) e <strong>Entrega</strong> (salva na planilha ou cria rascunho de e-mail).</p>\n"
        }
      ],
      "prompt_title":"Prompt 3.1 — Desenhar minha primeira automação visual",
      "prompt":"Quero montar uma automação simples sem código usando plano gratuito (como Make). Meu cenário é: quando acontecer [GATILHO], quero verificar [FILTRO], pedir para a IA fazer [TAREFA] e entregar o resultado em [DESTINO — EX.: RASCUNHO OU PLANILHA]. Desenhe os blocos na ordem exata, sem envio automático direto ao cliente final.",
      "free_html":"<p>Usar a faixa gratuita do Make (ou similar) com fluxos simples de poucos módulos.</p>\n",
      "turbo_html":"<p>Avaliar plano pago apenas quando o volume mensal real de execuções superar o limite gratuito.</p>\n",
      "major":"Regra de ouro para começar: deixe a automação criar o rascunho, nunca disparar mensagem sozinha para o cliente.",
      "checkpoint_title":"Checkpoint",
      "checkpoint_html":"<p>Associe gatilho, filtro e ação corretamente para avançar para a conexão prática.</p>\n"
    },
    {
      "id":"3.2",
      "group":3,
      "avatar":"assets/wendell-analogia-3-1.webp",
      "goal":"Conectar uma entrada real (formulário, planilha ou e-mail) à IA para gerar rascunhos prontos.",
      "title":"Conecte formulário, planilha ou e-mail à IA",
      "full_title":"Aula 3.2 — Conecte formulário, planilha ou e-mail à IA",
      "opening":"“Agora os instrumentos conversam entre si: o pedido entra de um lado e o rascunho já aparece pronto do outro.”",
      "opening_html":"<p>“Agora os instrumentos conversam entre si: o pedido entra de um lado e o rascunho já aparece pronto do outro.”</p>\n",
      "sections":[
        {
          "title":"Passo a passo de referência",
          "html":"<ol class=\"didactic-list\"><li>Escolha uma entrada simples: Google Forms, planilha do Google ou formulário do seu site.</li><li>No conector visual (ex.: Make), adicione o gatilho ligado a essa entrada.</li><li>Conecte um módulo de IA passando o texto recebido + suas regras curtas.</li><li>Direcione a saída para uma coluna de <em>Rascunho</em> na planilha ou para a pasta de <em>Rascunhos</em> do e-mail.</li><li>Envie 1 teste fictício e confira o resultado completo antes de ativar.</li></ol>\n"
        }
      ],
      "prompt_title":"Prompt 3.2 — Prompt compacto para módulo de automação",
      "prompt":"Transforme minhas instruções de assistente abaixo em um prompt curto e direto para rodar dentro de um módulo de automação (ex.: Make). A entrada será a variável {{mensagem_cliente}}. A saída precisa vir em formato limpo com: Categoria, Urgência (baixa/média/alta) e Rascunho de resposta.\n\nInstruções atuais: [COLE SUAS INSTRUÇÕES]",
      "free_html":"<p>Testar com dados fictícios usando planilha do Google + conector gratuito.</p>\n",
      "turbo_html":"<p>Usar chave de API dedicada com limite de gasto mensal configurado no painel do provedor.</p>\n",
      "major":"Teste sempre com um exemplo fictício seu antes de ligar em um formulário real.",
      "checkpoint_title":"Checkpoint",
      "checkpoint_html":"<p>Registre a entrada escolhida, o destino do rascunho e confirme que rodou um teste controlado.</p>\n"
    },
    {
      "id":"3.3",
      "group":3,
      "avatar":"assets/wendell-analogia-3-3.webp",
      "goal":"Definir aprovação humana, limites de custo e rotina semanal de revisão do sistema.",
      "title":"Aprovação humana, limites e manutenção",
      "full_title":"Aula 3.3 — Aprovação humana, limites e manutenção",
      "opening":"“Um bom sistema não trabalha no escuro. Ele acelera o caminho e espera o seu sinal verde.”",
      "opening_html":"<p>“Um bom sistema não trabalha no escuro. Ele acelera o caminho e espera o seu sinal verde.”</p>\n",
      "sections":[
        {
          "title":"Explicação",
          "html":"<p>Todo sistema sustentável precisa de três travas: <strong>Human-in-the-loop</strong> (você revisa antes de enviar ou publicar), <strong>Limite de uso</strong> (teto de execuções ou alerta de consumo) e <strong>Revisão semanal de 10 minutos</strong> para atualizar a base quando algum preço, prazo ou serviço mudar.</p>\n"
        }
      ],
      "prompt_title":"Prompt 3.3 — Checklist semanal de manutenção do meu sistema",
      "prompt":"Com base no sistema que montei ([DESCREVA ASSISTENTE E/OU AUTOMAÇÃO]), crie um checklist semanal de 5 minutos para eu auditar qualidade das respostas, atualizar a base de conhecimento, checar privacidade e evitar erros silenciosos.",
      "free_html":"<p>Manter o checklist salvo no rascunho ou na agenda semanal.</p>\n",
      "turbo_html":"<p>Configurar alertas de erro do conector para ser avisado se algum fluxo parar.</p>\n",
      "major":"A IA rascunha e acelera. A responsabilidade, o critério e a assinatura final continuam sendo seus.",
      "checkpoint_title":"Checkpoint final",
      "checkpoint_html":"<p>Confirme as travas de aprovação humana, privacidade e revisão semanal. <strong>Conquista:</strong> “Sistema no ar”.</p>\n"
    }
  ],
  "library":[
    {
      "id":"6.1",
      "title":"Biblioteca de prompts — sistemas e assistentes",
      "html":"<p>Todos os 12 prompts das aulas e os 4 prompts extras de manutenção ficam reunidos abaixo para você copiar ou baixar em um único arquivo <code>.txt</code>.</p>\n"
    },
    {
      "id":"6.2",
      "title":"Guia: Como evitar alucinações em assistentes",
      "html":"<p><strong>1. Fonte fechada:</strong> prefira sempre anexar um arquivo enxuto com fatos confirmados em vez de deixar a IA responder “de cabeça”.</p><p><strong>2. Regra de saída segura:</strong> instrua explicitamente a responder “não encontrei essa informação na base” quando algo faltar.</p><p><strong>3. Um papel por assistente:</strong> separar atendimento, revisão e triagem reduz mistura de contexto.</p><p><strong>4. Revisão humana:</strong> nunca conecte saída de IA direto para envio automático sem aprovação em temas sensíveis.</p>\n"
    },
    {
      "id":"6.3",
      "title":"Glossário essencial de sistemas com IA",
      "html":"<ul><li><strong>Base de conhecimento:</strong> conjunto de arquivos com fatos reais que o assistente consulta antes de responder.</li><li><strong>RAG:</strong> técnica em que a IA busca trechos nos seus documentos antes de gerar a resposta.</li><li><strong>Instrução de sistema (System prompt):</strong> manual fixo que define papel, tom, limites e formato do assistente.</li><li><strong>Fluxo encadeado:</strong> divisão de uma tarefa grande em etapas menores onde uma alimenta a próxima.</li><li><strong>Gatilho (Trigger):</strong> evento que inicia uma automação (ex.: novo formulário ou linha na planilha).</li><li><strong>Filtro:</strong> condição que decide se a automação deve continuar ou parar.</li><li><strong>Human-in-the-loop:</strong> ponto obrigatório de revisão e aprovação humana antes da ação final.</li></ul>\n"
    },
    {
      "id":"6.4",
      "title":"Guia rápido — Grátis ou pago em automações?",
      "html":"<table><thead><tr><th>Necessidade</th><th>Primeiro caminho sem custo</th><th>Quando considerar pagar</th></tr></thead><tbody><tr><td>Assistentes e contexto</td><td>Skills no Gemini, Projetos no Claude ou caderno no NotebookLM</td><td>Quando precisar de limites maiores ou trabalho em equipe</td></tr><tr><td>Automação visual</td><td>Plano gratuito do Make (fluxos enxutos)</td><td>Quando o volume mensal de execuções ultrapassar a faixa gratuita</td></tr><tr><td>Uso via API</td><td>Testes manuais antes de conectar API</td><td>Quando o ganho de tempo real justificar o custo com teto mensal definido</td></tr></tbody></table>\n"
    },
    {
      "id":"6.5",
      "title":"Manual de primeiros socorros",
      "html":"<p><strong>O assistente inventou um dado:</strong> confira se a informação faltava na base e adicione a regra de dizer “não consta na base”.</p><p><strong>A resposta saiu longa ou genérica:</strong> defina limite de linhas e dê 1 exemplo real de resposta boa nas instruções.</p><p><strong>A automação disparou duas vezes:</strong> confira o gatilho e adicione um filtro para ignorar itens já processados.</p><p><strong>O fluxo parou de rodar:</strong> teste com 1 registro fictício e leia a mensagem exata do último bloco executado.</p>\n"
    }
  ]
};