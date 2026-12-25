/* Conteúdo didático · IA na prática: do estudo ao primeiro emprego · WS Hub */
window.IA_COURSE = {
  title: 'IA na prática: do estudo ao primeiro emprego',
  tagline: 'Aprenda a pensar, perguntar, verificar e decidir com apoio da inteligência artificial.',
  duration: 120,
  modules: [
    {
      name: 'A IA já faz parte da sua vida',
      short: 'Entenda o que ela faz — e onde pode errar',
      mins: 10,
      icon: '✦',
      objective: 'Distinguir uma resposta convincente de uma resposta confiável.',
      lessons: [
        {
          heading: 'IA generativa não é um oráculo',
          html: `<p>Imagine um colega que escreve muito bem, parece conhecer muitos assuntos e responde rapidamente. Agora imagine que, às vezes, ele <strong>completa lacunas inventando detalhes</strong>. Essa é uma boa forma de começar a entender a IA generativa.</p><p>Ela identifica padrões em informações e gera respostas, imagens e outros materiais. Pode explicar uma equação, melhorar um e-mail ou simular uma entrevista. Porém, <strong>confiança na linguagem não é prova de verdade</strong>.</p><div class="mini-call"><strong>Palavra da missão: alucinação</strong><span>Quando o sistema apresenta algo falso ou inexistente como se fosse real — por exemplo, um livro, uma lei ou uma estatística que não existe.</span></div><p>Use IA como <strong>assistente de raciocínio e criação</strong>. Para decisões importantes, consulte pessoas responsáveis e fontes confiáveis.</p>`
        },
        {
          heading: 'O teste dos três filtros',
          html: `<p>Antes de confiar em qualquer resposta, faça três perguntas: <strong>(1) de onde veio?</strong> <strong>(2) o que posso conferir?</strong> <strong>(3) qual consequência se estiver errada?</strong></p><p>Em uma redação, um erro pode prejudicar seu aprendizado. No trabalho, um horário inventado pode causar transtorno a clientes. Em saúde, finanças ou questões legais, o risco é ainda maior: a IA não substitui profissionais habilitados.</p><p><strong>Truque pouco óbvio:</strong> peça que a IA separe fatos, hipóteses e dúvidas. Depois procure a fonte original, confira sua data e veja se realmente sustenta a afirmação. Uma lista de links não garante que o conteúdo foi lido ou compreendido corretamente.</p><div class="example"><span>Exemplo</span> “Essa informação é confirmada ou é apenas uma hipótese? Aponte o que eu preciso verificar em fonte oficial.”</div>`
        }
      ],
      prompt: {
        label: 'Investigador de respostas',
        text: 'Explique em linguagem simples o que é inteligência artificial generativa para um estudante do Ensino Médio. Separe a resposta em: fatos amplamente aceitos, pontos que precisam de verificação e um exemplo prático. Não invente fontes. Ao final, sugira duas formas de conferir as informações.',
        reason: 'Ensina a pedir limites e verificações, não apenas uma resposta bonita.'
      },
      task: {
        title: 'Caça ao erro',
        brief: 'Escreva uma regra pessoal para conferir respostas de IA. Aplique-a a uma afirmação que você encontraria em uma pesquisa escolar ou no trabalho.',
        criteria: ['Distingo fatos de suposições.', 'Indico uma fonte original para conferir.', 'Penso no dano que um erro causaria.']
      },
      questions: [
        {q: 'Uma IA informou um dado com muita segurança. Qual é a melhor atitude?', opts: ['Aceitar, porque a frase parece profissional.', 'Conferir o dado em uma fonte original confiável.', 'Compartilhar logo para não perder tempo.'], a: 1, why: 'O tom seguro não comprova o conteúdo. Verifique a origem e a data.'},
        {q: 'O que significa uma “alucinação” de IA?', opts: ['A IA demora a responder.', 'A IA cria uma resposta falsa ou sem base apresentada como fato.', 'O computador está sem internet.'], a: 1, why: 'O termo descreve conteúdo gerado que pode soar plausível, mas é incorreto.'},
        {q: 'Em qual situação a conferência humana é mais importante?', opts: ['Em qualquer uma, sobretudo se houver consequências relevantes.', 'Só quando a resposta tem muitas palavras.', 'Nunca; a IA se corrige sozinha.'], a: 0, why: 'A intensidade da conferência depende do risco, mas a responsabilidade humana permanece.'}
      ],
      recap: ['IA ajuda a criar; não garante a verdade.', 'Verifique fonte, data e contexto.', 'Quanto maior o risco, maior o cuidado.']
    },
    {
      name: 'Converse com a IA como um profissional',
      short: 'Prompts que realmente resolvem problemas',
      mins: 15,
      icon: '⌘',
      objective: 'Transformar uma instrução vaga em uma tarefa clara, verificável e segura.',
      lessons: [
        {
          heading: 'Prompt não é palavra mágica',
          html: `<p>Um pedido vago como “faça um e-mail” deixa muitas decisões nas mãos da IA. Um bom pedido informa <strong>contexto, objetivo, público, limites e formato</strong>.</p><div class="formula"><b>CONTEXTO</b> → <b>TAREFA</b> → <b>CRITÉRIOS</b> → <b>FORMATO</b> → <b>CONFERÊNCIA</b></div><p><strong>Exemplo ruim:</strong> “Faz um currículo perfeito.” <strong>Exemplo melhor:</strong> “Estou buscando minha primeira oportunidade como aprendiz. Com base apenas nas experiências verdadeiras que vou listar, organize um currículo de uma página e destaque projetos escolares. Não invente cursos nem empregos.”</p><p>Isso diminui ambiguidades e facilita avaliar o resultado. <strong>Não envie dados pessoais ou informações confidenciais</strong> quando uma situação fictícia resolve a atividade.</p>`
        },
        {
          heading: 'Faça a IA perguntar antes de responder',
          html: `<p>O truque da <strong>entrevista reversa</strong> é pedir que a IA identifique o que falta antes de produzir um texto: “Faça até quatro perguntas essenciais e só então crie a versão inicial.”</p><p>Outro truque é a <strong>autoavaliação orientada</strong>: forneça critérios objetivos e solicite que a IA aponte pontos fortes, riscos e sugestões. Não confunda a nota gerada com avaliação oficial.</p><p>Quando o resultado não funcionar, não comece tudo de novo: explique o problema. “Reduza para 80 palavras, use uma linguagem cordial, tire promessas que não posso cumprir e mantenha apenas o que foi informado.”</p><div class="mini-call"><strong>Regra de ouro</strong><span>Um bom prompt não substitui a sua revisão. Você define o objetivo, decide o que é correto e assume a responsabilidade pelo uso.</span></div>`
        }
      ],
      prompt: {
        label: 'Entrevista reversa para comunicação',
        text: 'Sou jovem aprendiz em um escritório fictício. Preciso responder uma solicitação de cliente, mas talvez faltem informações. Antes de escrever, faça até quatro perguntas realmente necessárias. Depois, crie uma resposta profissional de até 90 palavras. Não invente prazos nem dados e destaque o que deve ser confirmado.',
        reason: 'Evita respostas precipitadas e estimula clareza profissional.'
      },
      task: {
        title: 'Conserte o prompt',
        brief: 'Melhore o pedido “faz um e-mail para o cliente” usando contexto, objetivo, critérios, formato e verificação. Crie um cenário fictício.',
        criteria: ['Incluí contexto e público.', 'Defini formato e limites.', 'Pedi que não inventasse informações.']
      },
      questions: [
        {q: 'Qual pedido tende a gerar um resultado mais útil?', opts: ['“Escreve qualquer coisa.”', '“Escreva uma resposta cordial, até 80 palavras, com os horários fornecidos e sem inventar dados.”', '“Adivinhe o que o cliente quer.”'], a: 1, why: 'As condições claras facilitam a execução e a conferência.'},
        {q: 'A empresa ainda não confirmou a data de entrega. O que pedir à IA?', opts: ['Inventar a data mais provável.', 'Retirar a incerteza sem mencionar nada.', 'Criar uma mensagem indicando que o prazo será confirmado.'], a: 2, why: 'Limitações precisam aparecer com transparência, não ser escondidas.'},
        {q: 'O melhor momento para revisar uma resposta da IA é:', opts: ['Antes de usar ou enviar.', 'Depois que o cliente reclamar.', 'Nunca, porque o texto saiu pronto.'], a: 0, why: 'Revisar antes do envio protege a qualidade e a reputação.'}
      ],
      recap: ['Contexto e critérios valem mais do que “palavras secretas”.', 'Peça perguntas quando faltarem dados.', 'Melhore a resposta por revisões pequenas.']
    },
    {
      name: 'Estude melhor, sem terceirizar seu cérebro',
      short: 'Tutor, revisão ativa e aprendizagem real',
      mins: 20,
      icon: '◈',
      objective: 'Usar IA para aprender de verdade, não apenas entregar tarefas prontas.',
      lessons: [
        {
          heading: 'A IA deve ajudar você a pensar',
          html: `<p>Imagine estudar matemática pedindo somente a resposta dos exercícios. Você pode até terminar mais rápido, mas fica despreparado para a prova. Em vez disso, peça à IA que <strong>ofereça pistas e espere sua tentativa</strong>.</p><p>Uma estratégia poderosa é a <strong>recordação ativa</strong>: fechar o material e responder perguntas de memória. Outra é a <strong>revisão espaçada</strong>: voltar aos conteúdos depois de intervalos, em vez de concentrar tudo na véspera.</p><p>O Modo Estudo do ChatGPT é uma opção para aprendizado guiado. O NotebookLM pode ajudar a explorar e revisar arquivos e materiais que você tenha permissão para usar. Sempre consulte o documento original e confirme as interpretações.</p><div class="example"><span>Missão rápida</span> Escolha um assunto escolar difícil. Diga o que já sabe e peça uma explicação, seguida de duas perguntas sem resposta pronta.</div>`
        },
        {
          heading: 'Aprenda ensinando a máquina',
          html: `<p>Experimente a técnica <strong>“deixe eu te ensinar”</strong>. Explique um conteúdo com suas próprias palavras e peça à IA para apontar lacunas ou confusões. Você percebe o que ainda não entendeu.</p><p>Também é possível transformar anotações em <strong>flashcards</strong>, tabelas comparativas e minissimulações. Mas cuidado: uma pergunta de revisão mal construída pode ensinar um erro. Se o material tem data, fórmula ou regra, confronte tudo com a fonte.</p><p><strong>Não confunda:</strong> pesquisar um tema, estudar um material e escrever um trabalho são atividades diferentes. Se a escola exige produção autoral, respeite as regras de uso de IA e cite o apoio quando necessário.</p><div class="mini-call"><strong>Seu cérebro precisa participar</strong><span>O aprendizado acontece principalmente quando você tenta, erra, explica e corrige. A IA ajuda a praticar esse ciclo.</span></div>`
        }
      ],
      prompt: {
        label: 'Tutor socrático',
        text: 'Seja meu tutor de [ASSUNTO] no nível do Ensino Médio. Primeiro pergunte o que já sei. Depois proponha um problema de cada vez. Não entregue a resposta completa antes da minha tentativa. Dê uma pista quando eu errar, explique meu erro com respeito e finalize com três perguntas de revisão para amanhã.',
        reason: 'Transforma a IA em parceira de prática, sem pular o raciocínio.'
      },
      task: {
        title: 'Seu plano de revisão inteligente',
        brief: 'Escolha um tema que você precisa estudar. Escreva um miniplano de três sessões de revisão, incluindo recordação ativa e um teste de compreensão.',
        criteria: ['Defini o assunto e a meta.', 'Incluí exercícios sem resposta pronta.', 'Planejei revisar depois de um intervalo.']
      },
      questions: [
        {q: 'Você quer aprender uma matéria difícil. Qual estratégia ajuda mais?', opts: ['Pedir que a IA faça toda a lição.', 'Pedir pistas, tentar sozinho e revisar os erros.', 'Decorar a resposta sem entender.'], a: 1, why: 'Prática ativa gera compreensão e autonomia.'},
        {q: 'Ao usar um documento no NotebookLM, o ideal é:', opts: ['Conferir trechos importantes no documento original.', 'Assumir que todas as interpretações estão certas.', 'Publicar qualquer arquivo confidencial.'], a: 0, why: 'A referência ajuda a verificar, mas não dispensa leitura crítica nem autorização.'},
        {q: 'O que é revisão espaçada?', opts: ['Revisar apenas na véspera.', 'Ler sem responder perguntas.', 'Voltar ao assunto em momentos diferentes.'], a: 2, why: 'Revisitar o conteúdo ao longo do tempo ajuda na retenção.'}
      ],
      recap: ['Peça pistas, não somente respostas.', 'Use recordação ativa e revisão espaçada.', 'Respeite a autoria das atividades escolares.']
    },
    {
      name: 'Seu primeiro emprego com ajuda da IA',
      short: 'Comunicação, organização e iniciativa',
      mins: 25,
      icon: '▣',
      objective: 'Usar IA para treinar rotinas profissionais sem criar informações falsas.',
      lessons: [
        {
          heading: 'Escreva melhor, sem perder sua voz',
          html: `<p>No trabalho, sua comunicação representa você e a organização. A IA pode ajudar a <strong>organizar um e-mail, tornar uma resposta mais clara, resumir instruções públicas e planejar uma reunião</strong>. A palavra final é sua.</p><p>Para um e-mail útil, confira: <strong>assunto, saudação, objetivo, informação correta, próximo passo e despedida</strong>. Se o pedido depender de uma confirmação, não transforme possibilidade em promessa.</p><div class="example"><span>Cenário fictício</span> Uma pessoa pergunta se a loja abre no sábado. Você sabe que o horário informado oficialmente é das 9h às 13h. Peça à IA um rascunho de resposta e confira se ele não adicionou condições de atendimento que você desconhece.</div><p><strong>Atalho profissional:</strong> transforme uma solicitação longa em um checklist de ações, com responsáveis e dependências. Não envie o conteúdo sigiloso da empresa para ferramentas não autorizadas.</p>`
        },
        {
          heading: 'Treine antes da situação real',
          html: `<p>A IA pode simular uma <strong>entrevista de emprego</strong>, um cliente impaciente, um pedido de ajuda ao supervisor ou a apresentação de um projeto. Depois de cada tentativa, peça uma avaliação com critérios.</p><p>Ao preparar um currículo, valorize projetos escolares, voluntariado e habilidades demonstráveis. <strong>Nunca invente empregos, cursos ou certificados</strong>. Você pode melhorar a redação de experiências verdadeiras sem falsificá-las.</p><p>Quando não entender uma tarefa, um bom profissional não finge saber. Ele pergunta, confirma prioridades e registra o próximo passo. A IA pode ajudá-lo a estruturar essas perguntas, mas não substitui o diálogo com sua equipe.</p><div class="mini-call"><strong>Pergunta para crescer</strong><span>“Quais são três erros comuns de iniciantes nessa tarefa e como posso evitá-los?”</span></div>`
        }
      ],
      prompt: {
        label: 'Supervisor simulado',
        text: 'Atue como meu supervisor em uma empresa fictícia. Sou jovem aprendiz. Crie uma situação realista de atendimento por e-mail, sem dados reais. Aguarde eu redigir a resposta. Depois avalie de 0 a 10 em clareza, cordialidade, precisão e objetividade, explicando cada nota. Não escreva a solução por mim antes da tentativa.',
        reason: 'Permite errar e corrigir em ambiente seguro, antes de lidar com clientes reais.'
      },
      task: {
        title: 'O desafio do e-mail profissional',
        brief: 'Cliente fictício: “Olá, vocês atendem sábado? Preciso saber o horário.” Dado confirmado: sábado, das 9h às 13h. Escreva uma resposta cordial, objetiva e sem inventar informações.',
        criteria: ['Usei somente o horário confirmado.', 'Escrevi uma resposta cordial e clara.', 'Revisei antes de considerar o envio.']
      },
      questions: [
        {q: 'Você não sabe o prazo de um pedido. O que é mais profissional?', opts: ['Inventar um prazo.', 'Informar que vai confirmar com o responsável.', 'Ignorar a pergunta.'], a: 1, why: 'A comunicação responsável não cria promessas que não podem ser cumpridas.'},
        {q: 'Qual é um uso responsável da IA para currículo?', opts: ['Inventar experiências para parecer mais preparado.', 'Copiar a história de outro candidato.', 'Organizar atividades reais e tornar a redação mais clara.'], a: 2, why: 'Clareza ajuda; informações falsas prejudicam a confiança.'},
        {q: 'Antes de enviar texto gerado para um cliente, você deve:', opts: ['Conferir fatos, tom e regras da empresa.', 'Enviar sem ler.', 'Adicionar dados pessoais que não são necessários.'], a: 0, why: 'Você e a organização respondem pelo conteúdo enviado.'}
      ],
      recap: ['IA ajuda a estruturar trabalho, não a inventar resultados.', 'Treine conversas difíceis em ambiente fictício.', 'Verifique informações e siga regras da empresa.']
    },
    {
      name: 'Qual IA usar para cada necessidade?',
      short: 'Ferramenta certa, problema certo',
      mins: 20,
      icon: '▦',
      objective: 'Escolher ferramentas por função, custo, acesso e privacidade.',
      lessons: [
        {
          heading: 'Nem toda IA serve melhor para a mesma tarefa',
          html: `<p>Imagine uma caixa de ferramentas: você não usa uma tesoura para apertar um parafuso. Com IA é parecido. Avalie primeiro <strong>o que precisa fazer, que material possui, se precisa de fontes, quais dados são envolvidos e se a ferramenta está disponível</strong>.</p><p>O curso apresenta algumas opções conhecidas. Elas não são obrigatórias nem são um ranking universal. Recursos, custos, limites de idade, termos e disponibilidade podem mudar. <strong>Você consegue fazer todas as missões deste curso sem abrir conta externa</strong>.</p><div class="mini-call"><strong>Regra da escolha</strong><span>Estudo guiado → tutor; material próprio → ferramenta baseada em fontes; busca de informação atual → pesquisa com links; apresentação → edição visual; rotina do escritório → ferramenta aprovada pela empresa.</span></div>`
        },
        {
          heading: 'Compare escolhas, não marcas',
          html: `<p><strong>ChatGPT:</strong> escolhemos para explicar assuntos, revisar textos e simular conversas. É flexível; porém, suas respostas precisam ser conferidas.</p><p><strong>NotebookLM:</strong> escolhemos para trabalhar com anotações e fontes selecionadas, como apostilas. A vantagem é vincular respostas ao material; mesmo assim, confira a fonte e a permissão de uso.</p><p><strong>Perplexity:</strong> escolhemos para explorar pesquisas com links e encontrar fontes. Citar uma página não significa que a afirmação foi comprovada.</p><p><strong>Microsoft Copilot:</strong> escolhemos para mostrar produtividade em ambientes Microsoft. Integrações dependem de licença, configuração e autorização da organização.</p><p><strong>Canva:</strong> escolhemos para experimentar apresentações e materiais visuais. Design bonito não valida informação.</p><p><strong>Gemini:</strong> alternativa para conversação, pesquisa assistida e fluxos no ecossistema Google. Confira disponibilidade, limites e permissões antes de usar.</p><p><strong>DeepSeek:</strong> escolhemos para praticar raciocínio, lógica e programação em conversa. O chat é gratuito, mas respostas e códigos exigem testes e conferência.</p><p><strong>Gamma:</strong> escolhemos para transformar um roteiro em apresentação visual rapidamente. O plano grátis oferece créditos iniciais de IA que não se renovam automaticamente.</p><p><strong>Goblin Tools:</strong> escolhemos para quebrar tarefas grandes em etapas simples e ajustar o tom de mensagens. As ferramentas básicas são gratuitas no site; revise as sugestões.</p><p><strong>Consensus:</strong> escolhemos para localizar pesquisas científicas e comparar evidências. Há buscas gratuitas, mas recursos avançados têm limites; leia os estudos originais.</p>`
        }
      ],
      prompt: {
        label: 'Decisão por critérios',
        text: 'Preciso escolher uma ferramenta de IA para [TAREFA]. Compare três tipos de ferramenta considerando: adequação ao objetivo, necessidade de fontes, dados pessoais envolvidos, custo ou limitações, facilidade de conferir a resposta e alternativa sem IA. Não declare uma “vencedora” sem justificar os critérios.',
        reason: 'Ajuda a decidir com autonomia e evita seguir modismos.'
      },
      task: {
        title: 'Escolha a ferramenta adequada',
        brief: 'Situação: você tem uma apostila autorizada para estudo, precisa fazer perguntas sobre o conteúdo e confirmar em que parte do material aparece cada ideia. Escolha uma ferramenta e explique por quê e qual conferência faria.',
        criteria: ['Relacionei ferramenta ao objetivo.', 'Considerei permissão e privacidade.', 'Expliquei como conferiria o resultado.']
      },
      questions: [
        {q: 'Você precisa explorar uma apostila e conferir respostas nela. Qual opção é mais adequada?', opts: ['Uma ferramenta baseada nos documentos fornecidos, como NotebookLM.', 'Um gerador de imagens aleatórias.', 'Uma ferramenta que invente referências.'], a: 0, why: 'O objetivo é conversar com fontes selecionadas, mas a leitura original continua importante.'},
        {q: 'Você precisa procurar informações atuais com links. O que priorizar?', opts: ['Somente respostas sem referência.', 'Uma ferramenta de pesquisa com fontes e conferência posterior.', 'Qualquer resposta com linguagem confiante.'], a: 1, why: 'Links facilitam a investigação, mas cada fonte precisa ser avaliada.'},
        {q: 'Um recurso do Copilot exige licença no escritório. Qual é a melhor atitude?', opts: ['Usar a conta pessoal e inserir dados da empresa sem autorização.', 'Afirmar que todos têm acesso gratuito.', 'Consultar a política da empresa e usar alternativa autorizada.'], a: 2, why: 'A escolha inclui permissões, acesso e proteção da informação.'}
      ],
      recap: ['Escolha primeiro pelo objetivo.', 'Confira preço, acesso e permissões.', 'Links ajudam; verificação continua necessária.']
    },
    {
      name: 'LGPD, ética e os perigos que ninguém conta',
      short: 'Proteja pessoas, documentos e sua reputação',
      mins: 15,
      icon: '◇',
      objective: 'Reconhecer riscos e decidir com responsabilidade antes de compartilhar dados.',
      lessons: [
        {
          heading: 'Nem tudo o que você consegue enviar deve ser enviado',
          html: `<p>Uma planilha com CPF, telefone, endereço ou salário contém <strong>dados pessoais</strong>. Mensagens privadas, prontuários e informações de crianças também exigem cuidado especial. A <strong>LGPD</strong> orienta como dados pessoais devem ser tratados, incluindo princípios de finalidade, necessidade e segurança.</p><p>No trabalho, <strong>não cole informações reais de clientes, funcionários ou documentos internos em uma IA sem autorização e controles adequados</strong>. Mesmo quando um nome é removido, outras informações podem identificar a pessoa.</p><p>Para aprender, use <strong>situações fictícias, dados inventados ou conjuntos autorizados</strong>. Antes de utilizar uma ferramenta, leia suas regras de privacidade e siga as orientações da escola ou empresa.</p><div class="mini-call"><strong>Antes de colar, pergunte</strong><span>“Tenho autorização? Preciso mesmo desse dado? Posso substituí-lo por um exemplo fictício? Sei quem terá acesso?”</span></div>`
        },
        {
          heading: 'Ética também é uma habilidade profissional',
          html: `<p>A IA pode reproduzir <strong>vieses</strong>, ou seja, padrões de julgamento injustos. Pode gerar imagens e vídeos falsos, textos plagiados ou respostas que parecem defender um grupo contra outro. Use-a para analisar alternativas, não para justificar discriminação.</p><p>Evite usar IA para inventar credenciais, falsificar imagens, manipular colegas ou fazer trabalhos como se fossem inteiramente autorais quando as regras não permitirem. Ao usar imagens e textos gerados, considere <strong>direitos autorais, uso de rostos, autorização e transparência</strong>.</p><p>Para menores de idade, vale conferir a idade mínima, as regras da plataforma e as autorizações necessárias. A proteção de crianças e adolescentes exige atenção especial ao melhor interesse deles.</p><div class="example"><span>Alternativa segura</span> Em vez de enviar a reclamação real de um cliente, escreva um exemplo fictício com o mesmo tipo de problema e peça sugestões gerais de resposta.</div><div class="mini-call"><strong>Leitura orientada · 10 erros ao usar IA</strong><span>Leia o artigo <a href="https://wendellsoares.jor.br/blog/10-erros-ao-usar-a-ia/" target="_blank" rel="noopener noreferrer"><strong>10 erros ao usar a IA</strong> (abrir leitura ↗)</a>. Durante a leitura, escolha <strong>um erro que pode acontecer nos estudos</strong> e <strong>outro que pode ocorrer no primeiro emprego</strong>. Pense em uma atitude prática para evitar cada um. Em seguida, avance para o laboratório.</span></div>`
        }
      ],
      prompt: {
        label: 'Revisor de riscos',
        text: 'Vou descrever um cenário fictício de uso de IA no estudo ou trabalho. Identifique possíveis riscos de privacidade, erros factuais, vieses, direitos autorais e exposição de terceiros. Sugira uma alternativa segura e diga quais perguntas devo fazer à escola ou à empresa antes de agir. Não peça dados pessoais.',
        reason: 'Ensina a avaliar riscos antes de agir, em vez de remediá-los depois.'
      },
      task: {
        title: 'Semáforo da privacidade',
        brief: 'Seu supervisor fictício pediu um resumo de reclamações. A planilha original tem nome, CPF e telefone dos clientes. Explique como faria um resumo útil sem inserir esses dados em uma IA externa não aprovada.',
        criteria: ['Reconheci os dados pessoais.', 'Considerei autorização e política interna.', 'Propus trabalhar com dados fictícios ou agregados.']
      },
      questions: [
        {q: 'Você tem uma planilha real com nomes e CPFs. Qual o primeiro passo?', opts: ['Colar tudo em qualquer IA.', 'Verificar necessidade, autorização, política interna e proteção dos dados.', 'Publicar a planilha para a equipe inteira.'], a: 1, why: 'O uso de dados precisa ter finalidade legítima e controles adequados.'},
        {q: 'Uma imagem de IA parece mostrar uma pessoa real em situação constrangedora. O que fazer?', opts: ['Compartilhar sem conferir.', 'Usar como “prova” do ocorrido.', 'Não apresentar como fato e verificar procedência e direitos envolvidos.'], a: 2, why: 'Imagens sintéticas podem enganar e gerar danos reais.'},
        {q: 'Em trabalho escolar com regra de autoria própria, qual atitude é adequada?', opts: ['Seguir as regras, usar IA para aprender e declarar apoio quando exigido.', 'Entregar tudo gerado sem ler.', 'Inventar referências para parecer completo.'], a: 0, why: 'Integridade acadêmica exige respeitar regras e responsabilidade sobre o conteúdo.'}
      ],
      recap: ['Dados pessoais não são matéria-prima livre.', 'IA pode errar, reproduzir vieses e simular fatos.', 'Autorização, transparência e revisão fazem parte do trabalho.']
    },
    {
      name: 'Desafio final: agora é com você',
      short: 'Mostre que sabe escolher, criar e conferir',
      mins: 15,
      icon: '★',
      objective: 'Resolver uma situação realista com método, autonomia e segurança.',
      lessons: [
        {
          heading: 'Você chegou à missão principal',
          html: `<p>Uma pessoa que usa IA com responsabilidade faz quatro coisas: <strong>define o problema, escolhe a ferramenta, cria instruções claras e confere o resultado</strong>.</p><p>Agora você vai escolher um cenário. <strong>Estudo:</strong> organizar a preparação para uma prova sem receber as respostas prontas. <strong>Primeiro emprego:</strong> redigir uma mensagem profissional usando apenas informações confirmadas.</p><p>Você pode imaginar uma ferramenta, executar a missão em uma plataforma permitida ou resolver tudo dentro deste curso. O que conta é a qualidade do seu raciocínio, e não o acesso a serviços pagos.</p><div class="mini-call"><strong>Critério da missão</strong><span>Decisão justificada + prompt claro + revisão crítica + cuidado com dados.</span></div>`
        },
        {
          heading: 'Seu roteiro de quatro decisões',
          html: `<p><strong>1. OBJETIVO:</strong> escreva em uma frase o que precisa resolver. <strong>2. FERRAMENTA:</strong> indique a categoria ou nome mais adequado e explique por quê. <strong>3. PROMPT:</strong> inclua contexto, tarefa, limites e formato. <strong>4. CONTROLE:</strong> registre como vai conferir fatos, proteger pessoas e fazer a revisão final.</p><p><strong>Dica menos óbvia:</strong> antes de finalizar, peça a si mesmo uma crítica: “Qual é o ponto mais frágil desta solução? O que pode dar errado?”. Depois, escreva uma melhoria concreta.</p><p>Na avaliação desta jornada, o importante não é apertar “gerar”. É conseguir explicar <strong>o que você decidiu, por que decidiu e como verificou</strong>.</p><div class="example"><span>Exemplo de controle</span> “Vou conferir o horário no canal oficial e não incluir telefone, CPF ou nome do cliente no prompt.”</div>`
        }
      ],
      prompt: {
        label: 'Plano completo de uso responsável',
        text: 'Sou estudante ou jovem aprendiz. Minha tarefa fictícia é [DESCREVA]. Antes de agir, faça três perguntas essenciais. Depois proponha um plano de ação curto com: ferramenta adequada e motivo, prompt inicial, forma de verificar fatos, riscos de privacidade e uma opção de fazer sem IA. Não invente informações nem use dados pessoais reais.',
        reason: 'Reúne escolha de ferramenta, execução e responsabilidade.'
      },
      task: {
        title: 'Projeto final da jornada',
        brief: 'Escolha ESTUDO ou PRIMEIRO EMPREGO. Escreva quatro partes: objetivo, ferramenta escolhida e motivo, seu prompt e como revisará o resultado sem expor dados reais. Inclua uma melhoria após imaginar um possível erro.',
        criteria: ['Justifiquei a escolha da ferramenta.', 'Meu prompt tem contexto, tarefa e limites.', 'Incluí verificação e proteção de dados.']
      },
      questions: [
        {q: 'Você quer resolver um problema com IA. O que vem primeiro?', opts: ['Escolher a ferramenta mais famosa.', 'Definir claramente o problema e seus riscos.', 'Copiar o primeiro prompt da internet.'], a: 1, why: 'Uma boa solução começa por entender o objetivo e as limitações.'},
        {q: 'Qual conjunto representa um uso responsável da IA?', opts: ['Objetivo, ferramenta adequada, prompt claro e revisão.', 'Resposta automática sem conferência.', 'Dados confidenciais em qualquer serviço gratuito.'], a: 0, why: 'O processo de decisão e conferência é mais importante que um nome de aplicativo.'},
        {q: 'A IA trouxe um dado sem comprovação. Antes de usá-lo, você:', opts: ['Esconde a origem.', 'Confia no tom seguro.', 'Consulta a fonte original e corrige se necessário.'], a: 2, why: 'A decisão humana exige comprovação antes da divulgação.'},
        {q: 'Uma empresa não autorizou IA externa para dados de clientes. Você:', opts: ['Usa mesmo assim.', 'Cria uma simulação fictícia ou busca ferramenta aprovada.', 'Publica apenas metade da planilha.'], a: 1, why: 'Privacidade, segurança e política organizacional vêm primeiro.'}
      ],
      recap: ['Você define o objetivo e toma a decisão.', 'A IA pode ajudar; os fatos precisam ser conferidos.', 'Responsabilidade vale no estudo e no trabalho.']
    }
  ],
  tools: [
    {name: 'ChatGPT', purpose: 'Tutor, escrita e simulações', why: 'Escolhido por permitir perguntas, correções e exercícios dialogados.', care: 'Pode errar. Não trate respostas como fonte definitiva.', url: 'https://chatgpt.com/studymode'},
    {name: 'NotebookLM', purpose: 'Estudo com documentos', why: 'Escolhido para perguntar sobre materiais selecionados e localizar referências.', care: 'Confira a fonte e só envie arquivos permitidos.', url: 'https://notebooklm.google.com/'},
    {name: 'Perplexity', purpose: 'Pesquisa com links', why: 'Escolhido para encontrar referências e iniciar a checagem.', care: 'Abra os links: citação não equivale a comprovação.', url: 'https://www.perplexity.ai/'},
    {name: 'Microsoft Copilot', purpose: 'Produtividade no escritório', why: 'Escolhido como exemplo de IA integrada a tarefas do ecossistema Microsoft.', care: 'Recursos dependem de licença e autorização institucional.', url: 'https://copilot.microsoft.com/'},
    {name: 'Canva', purpose: 'Apresentações e materiais visuais', why: 'Escolhido para transformar ideias em peças e apresentações.', care: 'Conferir fatos, legibilidade e direitos de uso.', url: 'https://www.canva.com/'},
    {name: 'Gemini', purpose: 'Conversação e fluxos Google', why: 'Escolhido como alternativa para usuários do ecossistema Google.', care: 'Verifique idade, acesso e permissões antes de enviar arquivos.', url: 'https://gemini.google.com/'},
    {name: 'DeepSeek', purpose: 'Lógica, raciocínio e programação', why: 'Escolhido para praticar resolução de problemas por etapas e explorar códigos.', care: 'O chat é gratuito; teste resultados e códigos. Não envie dados pessoais ou sigilosos.', url: 'https://chat.deepseek.com/'},
    {name: 'Gamma', purpose: 'Apresentações criadas com IA', why: 'Escolhido para transformar um roteiro em apresentação visual rapidamente.', care: 'O plano gratuito oferece créditos iniciais de IA que não se renovam automaticamente. Revise dados, visual e autoria.', url: 'https://gamma.app/pt-br'},
    {name: 'Goblin Tools', purpose: 'Organização de tarefas e mensagens', why: 'Escolhido para dividir tarefas complexas em pequenas ações e ajustar o tom de textos.', care: 'As ferramentas básicas são gratuitas no site; o Pro é opcional. Confira as sugestões antes de agir.', url: 'https://goblin.tools/'},
    {name: 'Consensus', purpose: 'Pesquisa em estudos científicos', why: 'Escolhido para buscar artigos científicos e comparar evidências além de sites comuns.', care: 'As buscas básicas são gratuitas, mas recursos avançados têm limites. Confira os artigos originais.', url: 'https://consensus.app/'}
  ],
  refs: [
    {name: 'UNESCO — Competências em IA para estudantes', desc: 'Pensamento crítico, responsabilidade e habilidades humanas.', url: 'https://www.unesco.org/pt/articles/marco-referencial-de-competencias-em-ia-para-estudantes'},
    {name: 'ANPD — Perguntas frequentes sobre LGPD', desc: 'Dados pessoais, direitos e proteção de informações.', url: 'https://www.gov.br/anpd/pt-br/acesso-a-informacao/perguntas-frequentes'},
    {name: 'Lei Geral de Proteção de Dados (Lei 13.709/2018)', desc: 'Texto oficial da legislação brasileira.', url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm'},
    {name: 'OpenAI — Como usar o Modo Estudo', desc: 'Guia de aprendizagem guiada no ChatGPT.', url: 'https://help.openai.com/pt-br/articles/11780217-using-study-mode-in-chatgpt'},
    {name: 'Google — Ajuda do NotebookLM', desc: 'Uso das fontes e limites dos recursos de estudo.', url: 'https://support.google.com/notebooklm/?hl=pt'},
    {name: '10 erros ao usar a IA e como corrigi-los', desc: 'Leitura orientada da missão 6: identifique dois erros e proponha como evitá-los no estudo e no trabalho.', url: 'https://wendellsoares.jor.br/blog/10-erros-ao-usar-a-ia/'}
  ]
};