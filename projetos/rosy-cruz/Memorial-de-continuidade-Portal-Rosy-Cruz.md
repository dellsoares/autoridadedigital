# MEMORIAL DE CONTINUIDADE — PORTAL ROSY CRUZ
**Wendell Soares | Projetos editoriais**  
**Livro:** O que eu não via  
**Marco de continuidade:** versão 4.0, 22 de dezembro de 2026  
**Finalidade:** permitir que outro atendimento de IA retome o projeto mesmo sem acesso a qualquer conversa anterior.

## 1. O projeto e as decisões aprovadas

Rosy Cruz aceitou integralmente a proposta editorial de Wendell Soares para a produção colaborativa de seu livro de memórias. A proposta não deve ser refeita ou renegociada por iniciativa da IA. A referência original é o PDF `Proposta editorial _ Rosy Cruz • Wendell Soares.pdf` (17 páginas), que deve ser preservado e reapresentado quando necessário.

O livro tem título provisório **O que eu não via**, subtítulo “Uma história sobre recomeçar, compreender e enxergar além de si mesma”, quatro partes e doze capítulos, previsão de 140 a 180 páginas, voz preferencialmente em primeira pessoa e condução jornalística. Rosy é a protagonista, não o acidente de 2013. O texto deve ser íntimo, acessível e reflexivo, sem dramatizações artificiais ou obrigação de heroísmo. Fatos, citações, registros de saúde e depoimentos precisam de apuração, autorização e validação; não inventar cenas nem atribuir automaticamente escolhas profissionais ao acidente.

O portal é um espaço privado e independente, hospedado no domínio de Wendell, para duas pessoas: Wendell (administrador editorial) e Rosy (autora e responsável pela validação). O objetivo não é construir uma plataforma corporativa: deve facilitar a experiência de criar o livro, com o menor número possível de cliques. Rosy envia materiais, acompanha o andamento, lê rascunhos e aprova; Wendell tem o guia de trabalho detalhado, controla tarefas, prepara entrevistas, organiza fontes e redige.

O prazo original de 3–4 meses foi reorganizado, a pedido de Wendell, em **20 semanas (aproximadamente 4–5 meses)**. O cronograma não tem datas de calendário predefinidas: começa apenas quando Wendell aciona **Iniciar projeto**. Datas reais são usadas na agenda de compromissos, não como datas fixas no planejamento editorial.

## 2. Infraestrutura, publicação e acesso

- Portal: https://wendellsoares.jor.br/projetos/rosy-cruz/
- Repositório: https://github.com/dellsoares/autoridadedigital
- Branch de trabalho: `main`.
- Pasta do portal no repositório: `projetos/rosy-cruz/`.
- Fluxo de publicação relatado: GitHub → sincronização/deploy existente → HostGator/cPanel. Há referência à branch `hostgator-deploy` e a um Cron de sincronização. Não modificar o fluxo, DNS, Cloudflare, workflows ou arquivos da raiz sem conferir a configuração real.
- Tecnologia do portal: PHP 8 + MySQL, PDO, sem framework, sem dependências Composer. O PHP já executou no domínio. Não confundir com a publicação estática do site principal.
- Banco e usuário MySQL exclusivos: `wende250_rosy`. Servidor: `localhost`. Ambos foram criados no cPanel, associados com os privilégios necessários e o instalador foi executado. Wendell confirmou que o portal funcionou antes das atualizações seguintes.
- Instalador: `setup.php`. A instalação inicial já foi feita; **não executá-lo novamente**. Ele deve ficar bloqueado após a configuração.
- Configuração e uploads: `~/rosy-cruz-private/config.php` e `~/rosy-cruz-private/uploads/`, fora de `public_html`. O código usa `dirname(__DIR__, 3)` para chegar à área privada, conforme o caminho previsto no servidor.
- Senhas e credenciais não constam neste memorial. Não solicitar que sejam coladas no chat nem commitadas no GitHub. A senha do banco é distinta das senhas dos dois usuários.
- Antes de qualquer atualização relevante, preservar e fazer backup do banco e da pasta privada, além de manter o commit anterior para reversão.

**Forma de entrega de novas versões:** ZIP com os arquivos nos caminhos relativos corretos, começando por `projetos/rosy-cruz/`. Wendell extrai e envia a pasta ao GitHub na branch `main`, substituindo apenas os arquivos correspondentes. Não exigir upload de código via cPanel. O GitHub não estava conectado com permissão de escrita nesta conversa; nenhum commit foi feito diretamente pela IA.

## 3. Estado real da última versão

A última atualização entregue é `rosy-cruz-atualizacao-v4.zip`. Ela é uma atualização incremental, não uma instalação completa. Seu conteúdo foi conferido no arquivo original:

- `projetos/rosy-cruz/index.php` — interface, autenticação, rotas e ações, acervo, capítulos, páginas do portal.
- `projetos/rosy-cruz/editorial.php` — planejamento, roteiros e guias de capítulos, checklists, notas e versões.
- `projetos/rosy-cruz/workflow.php` — início formal, prazos relativos, estados, guias das 11 etapas, entrevistas e agenda.
- `projetos/rosy-cruz/assets/style.css` — identidade visual e responsividade.

A atualização depende dos arquivos da instalação anterior, principalmente `includes_app.php` (sessão, conexão, CSRF e funções de etapas) e da configuração privada. Não excluir esses arquivos ao atualizar. O pacote inicial adaptado ao repositório foi `rosy-cruz-repositorio-github.zip`; as versões intermediárias foram `rosy-cruz-atualizacao-v2.zip` e `rosy-cruz-versao-visual-premium-v3.zip`.

**O que existe no código da V4:** início formal registrado no banco, 11 etapas, 35 atividades, oito roteiros incluindo briefing e conversas complementares, instruções por etapa, progresso, prazos, checklists persistentes, estados coloridos, histórico de rascunhos, aprovação por Rosy, acervo com notas e vínculo a capítulos, player para formatos de áudio suportados, avisos internos e agenda incorporada.

Abas de Wendell: Início, Meu planejamento, Entrevistas, Capítulos, Acervo, Cronograma, Agenda e Avisos. Rosy não tem acesso às abas privadas de planejamento e entrevistas. Ela tem as demais abas.

**Situação da V4:** entregue ao usuário; publicação e funcionamento integral no servidor ainda não foram confirmados. A sintaxe PHP foi informada como verificada na entrega, mas isso não equivale a testes completos com os dois usuários, MySQL, iPhone, uploads ou agenda privada. O início editorial ainda não foi confirmado; não clicar em Iniciar projeto apenas para testar em produção. Não presumir que a V4 foi instalada: conferir a versão real no próximo atendimento.

### Persistência

Tabelas originais: `users`, `chapters`, `project_state`, `materials`, `comments`, `milestones`, `notifications`.
Tabelas adicionais: `editorial_checks`, `editorial_answers`, `editorial_material_notes`, `editorial_versions`, `editorial_workflow`. A V4 cria suas tabelas adicionais de forma incremental após autenticação. O início válido da V4 está em `editorial_workflow.started_at`; não usar a data antiga da instalação como início do trabalho. Preservar os registros e as chaves das atividades e respostas em mudanças futuras.

## 4. Identidade visual obrigatória

Referência escolhida explicitamente por Wendell: https://wendellsoares.jor.br/wshub/propostas/maikon-douglas/

O portal deve ter a mesma linguagem visual do site e da proposta acima, e não parecer um template automático de IA. Usar logo original circular do astronauta no topo (na V4, caminho `/wshub/assets/logo-wendell-soares.png`; confirmar que carrega). Preservar azul-marinho, dourado e branco; hierarquia forte, títulos grandes, contraste, respiro e acabamento editorial premium. Na V4 foram usadas Montserrat e DM Sans; conferir a fonte e demais tokens reais da referência antes de alterar. Não impor letras minúsculas nos títulos por CSS. Botões com cantos levemente arredondados, proporcionais ao texto, sem formato de pílula ou setas decorativas. Animações discretas, se úteis. Layout mobile-first, leitura confortável, foco de teclado e controles acessíveis. Evitar excesso de cards, ícones, textos explicativos, menus e recursos desnecessários.

**Preferência de trabalho do usuário:** executar e entregar arquivos, explicar somente o necessário. Não voltar a pedir informações que já estão aqui; não prometer trabalho futuro ou afirmar que publicou/testou algo sem comprovação. Se uma mudança é pontual, preservar todo o restante que já funciona.

## 5. Cronograma e ordem editorial aprovados para o portal

| Etapa | Prazo relativo | Entrega/condição de conclusão |
|---|---|---|
| 1. Preparar o projeto | Semana 1 | Briefing, formalização, acervo inicial e encontros agendados |
| 2. Escutar e apurar o piloto | Semanas 2–3 | Cena verdadeira, entrevistas e fontes |
| 3. Escrever e validar o piloto | Semanas 4–5 | Capítulo 01 aprovado por Rosy |
| 4. Primeiro lote | Semanas 6–8 | Capítulos 02–04 aprovados |
| 5. Segundo lote | Semanas 9–11 | Capítulos 05–07 aprovados |
| 6. Terceiro lote | Semanas 12–14 | Capítulos 08–10 aprovados |
| 7. Preparar encerramento | Semana 15 | Capítulo 11 aprovado |
| 8. Último capítulo | Semana 16 | Capítulo 12 aprovado individualmente |
| 9. Leitura integral | Semana 17 | Manuscrito completo autorizado por Rosy |
| 10. Revisão externa | Semanas 18–19 | Parecer independente analisado |
| 11. Fechamento | Semana 20 | Word editável, PDF de leitura e orientações entregues |

A lógica é piloto primeiro, depois lotes de três, com o último capítulo sozinho. Como 12 não permite dividir todos os capítulos restantes em trios após reservar piloto e final, adotou-se no código a sequência 1 + 3 + 3 + 3 + 1 + 1. A decisão de separar também o capítulo 11 foi uma adaptação técnica/editorial; manter por ora ou confirmar com Wendell se deseja outra divisão. Nunca produzir os 12 simultaneamente. Um capítulo aprovado fica fechado; o próximo lote depende da aprovação de todos os capítulos do lote anterior. Dentro de cada lote, a orientação é trabalhar um por vez; verificar se a interface e o servidor realmente reforçam essa regra. A coleta espontânea de lembranças pode ocorrer antes da etapa correspondente.

As etapas devem ter objetivo, condições prévias, instruções de execução, materiais necessários, perguntas de entrevista, checklist e entrega esperada. Identificação por cor e texto: pendente, em andamento, concluída e atrasada. Não marcar automaticamente como concluído apenas porque o tempo passou. Não aceitar checklist como substituto da aprovação da autora.

O prazo de 20 semanas não inclui uma margem final exclusiva na implementação atual. Se houver atrasos ou revisão mais longa, oferecer replanejamento explícito, respeitando as dependências e o consentimento de Rosy, sem alterar silenciosamente o início ou o escopo.

## 6. Mapa dos capítulos e insumos essenciais

**Parte I — A mulher antes do acidente**
1. Aquilo que meus olhos não viam — cena cotidiana recente e real, local, ações, testemunhas, sentimentos, mudança de percepção; não inventar.
2. Eu já tinha uma história — infância, família, juventude, sonhos, formação, escolhas, carreira inicial e fotos autorizadas.
3. Setembro de 2013 — o que Rosy lembra diretamente, o que soube depois, registros autorizados e possíveis depoentes; respeitar limites.

**Parte II — Sobreviver não era o fim da história**
4. Quando a vida recomeça diferente — recuperação, reabilitação, volta para casa, pessoas de apoio e autonomia.
5. Aprender o que parecia simples — adaptação à prótese, autocuidado, deslocamentos, situações e pequenas conquistas.
6. O direito de não ser forte — cobranças de positividade, cansaço, acolhimento, fragilidade e limites pessoais.

**Parte III — O mundo que eu não enxergava**
7. A cidade tem obstáculos invisíveis — exemplos reais de barreiras, fotos quando possível e mudanças concretas.
8. Quando a engenharia encontra a experiência — currículo, formação, mestrado, projetos, carreira e relação entre teoria e vivência; verificar fatos.
9. O que aprendi com outras pessoas — histórias, redes de apoio, depoentes autorizados, aprendizados e mudanças de percepção.

**Parte IV — Não basta apenas seguir em frente**
10. Da experiência pessoal à vida pública — trajetória, cargo, iniciativas, documentos públicos e desafios da gestão, sem propaganda.
11. Superação não resolve tudo — exemplos verificáveis de direitos, barreiras e responsabilidades coletivas.
12. A mulher que continua — vida atual, afetos, alegrias, projetos e uma cena ou reflexão verdadeira que encerre a narrativa sem moral forçada.

## 7. Agenda compartilhada

Agenda criada por Wendell no Google Agenda: **Projeto Editorial — Rosy Cruz**. A agenda deve ser compartilhada apenas com as contas autorizadas, concedendo a Rosy permissão para fazer alterações nos eventos. Ela usa Hotmail; pode utilizar esse mesmo endereço em uma Conta Google. Não precisa abrir Gmail novo. A aceitação do convite e o acesso dela ainda devem ser testados.

O iframe fornecido pelo usuário já foi incorporado na página inicial e na aba Agenda da V4. ID da agenda (não é senha): `8a4366cc935351e376189bc537deea91232a5d9334fd35e669e6828cbb458315@group.calendar.google.com`. Fuso: `America/Sao_Paulo`. O código está na função `workflow_calendar()` em `workflow.php`.

O iframe é para visualização, não para edição direta. O botão “Abrir / editar no Google Agenda” abre o Google, onde ambos editam a mesma agenda; o calendário incorporado depende da sessão Google e das permissões e pode sofrer restrições de cookies no navegador, especialmente no Safari/iPhone. **Não tornar a agenda pública para contornar um problema de visualização.** Caso o iframe não funcione de forma confiável, manter botão direto e avaliar uma integração autenticada via API, sem expor credenciais. Lembretes de eventos são configurados no Google Agenda; os avisos internos do portal não enviam automaticamente e-mails ou notificações push.

## 8. O que ainda deve ser feito — ordem de prioridade

### Prioridade 0 — validar e estabilizar, antes de iniciar

- Confirmar publicação da V4 na branch e no domínio, acesso, logotipo, layout de referência e visualização no celular e desktop. Conferir botões, fontes, textos, contraste e navegação. Não redesenhar tudo se a V4 já agradar ao usuário.
- Testar login e logout de Wendell e Rosy, permissões de cada perfil, persistência do checklist, perguntas e respostas após recarregar a página, proteção de URLs diretas e comportamento dos arquivos enviados.
- Testar envio de uma foto, um PDF/Word e um áudio real do WhatsApp no iPhone de Rosy, inclusive formato .opus/.ogg/.m4a e a reprodução no navegador. Testar também arquivo grande, conexão lenta e mensagem de falha. Não inserir material íntimo enquanto a proteção de acesso não estiver verificada.
- Testar a agenda com as duas contas, criação e alteração de um compromisso de teste, atualização do iframe e exibição no iPhone/Google Agenda. Remover o evento de teste depois.
- Testar o início formal e a virada dos prazos, o bloqueio de capítulos e as aprovações em ambiente de teste ou banco separado. Não adiantar o início do projeto real nem marcar capítulos fictícios como aprovados.
- Confirmar que o setup bloqueado, a pasta privada, o backup e a sincronização do GitHub preservam dados. Revisar permissões e conferir que `config.php` e arquivos pessoais não estão acessíveis publicamente.

### Prioridade 1 — trabalho editorial de verdade

- Confirmar que o guia de cada etapa exibe o que fazer antes, durante e depois, a atividade atual, o prazo relativo, os insumos, o checklist e o resultado esperado. Melhorar a tela “Meu planejamento” para destacar a próxima ação e as pendências sem excesso de informação.
- Tornar checklists mais granulares quando necessário: tarefas próprias por capítulo, responsável, observação, pendência de Rosy, anexos e evidência de conclusão. Separar tarefas de Wendell de solicitações da autora.
- Aperfeiçoar a tela de entrevistas: perguntas-chave editáveis ou complementáveis antes do encontro, modo de anotação presencial simples, salvamento automático, registro de consentimento, status da entrevista e vínculo real entre entrevista, gravação e capítulos. Na V4, “Anexar gravação” abre o acervo; ainda não há relação específica de arquivo com uma entrevista.
- Implementar linha do tempo biográfica estruturada, com acontecimento, período aproximado, fontes, confirmação e capítulos relacionados. Atualmente há orientação para organizá-la, não um módulo completo demonstrado.
- Criar cadastro de fontes e depoentes, autorização de contato, gravação e publicação; identificar o que pode entrar no livro e o que é somente consulta. Manter distinção entre lembrança, fato confirmado, hipótese e opinião.
- Construir um fluxo claro para aprovação integral do manuscrito e autorização final das alterações da revisão externa. A V4 tem tarefas manuais para essas aprovações, mas não um aceite específico versionado da obra inteira. Não enviar ao revisor antes da autorização de Rosy.

### Prioridade 2 — melhorar acervo, leitura e gestão de prazos

- Caixa de lembranças sempre disponível, com categorização posterior pelo editor, busca, filtros, etiquetas, notas, associação a um ou mais capítulos, vínculo com entrevistas e arquivos substituídos. Evitar cópias duplicadas.
- Upload com progresso e retorno claro, opção de selecionar vários arquivos, captura de foto/áudio quando viável e suporte móvel. Avaliar recurso de compartilhar diretamente do WhatsApp para o portal; a V4 exige salvar/compartilhar como arquivo e selecioná-lo. Não prometer integração nativa sem testar compatibilidade, sobretudo no iPhone.
- Transcrição de áudio opcional, com marcação de trechos por minuto, pesquisa e conferência humana. Não enviar gravações ou dados sensíveis a serviços de IA sem autorização e definição de privacidade. Não transformar transcrição automática em citação confirmada.
- Editor de texto confortável: formatação editorial, autosave, histórico de versões, diferença entre rascunho privado e versão publicada para Rosy, comentários em trechos e exportação. Revisar o código para garantir que a versão privada realmente não aparece para a autora e que aprovações concorrentes não abrem etapas indevidas. Manter bloqueio de capítulos aprovados; reabertura excepcional com justificativa e histórico.
- Replanejamento: permitir pausar, estender prazos ou ajustar uma etapa com motivo, sem apagar a data de início. Distinguir atrasada de bloqueada por dependência. Hoje o cálculo é relativo ao início e não recalcula automaticamente as etapas posteriores quando um lote demora. Decidir com Wendell se serão mantidos dias corridos ou se serão usados dias úteis para devolutivas específicas.
- Avisos úteis: etapa iniciada, material recebido, rascunho disponível, devolutiva próxima, aprovação e atraso. Há avisos internos; se necessário, incluir resumo por e-mail ou notificações autorizadas, com deduplicação e possibilidade de desativação. Não criar automação de WhatsApp agora.

### Prioridade 3 — segurança, encerramento e reutilização

- Revisar autenticação e autorização no servidor: limitação de tentativas de login, cookies seguros, recuperação/troca de senha, logout e CSRF; impedir acesso a anotações privadas, drafts privados e arquivos restritos. Não depender somente de ocultação de abas no frontend.
- Melhorar validação de arquivos por conteúdo e extensão, tamanho e quotas; tratamento de formatos incompatíveis, uploads interrompidos e consistência entre banco e arquivo. Testar streaming/reprodução de áudios e proteção contra cache público. Considerar desativar scripts de instalação no servidor, sem quebrar o deploy.
- Definir backup periódico fora do repositório, retenção e teste de restauração. Backup inclui banco, arquivos e configuração protegida. Não colocar materiais pessoais, senhas ou exportações do banco no GitHub.
- Exportar manuscrito aprovado em Word e PDF, consolidar pendências, fontes, consentimentos, créditos, histórico e checklist de publicação. A exportação automática ainda não foi demonstrada. A proposta prevê orientações de capa, projeto gráfico, ISBN, publicação e distribuição, não a contratação automática desses serviços.
- Ao final, entregar a Rosy o acervo e os arquivos autorizados de forma organizada, com política de retenção/exclusão combinada. Só depois de estabilizado este projeto, avaliar transformar o portal em modelo replicável para outros livros, com isolamento de projetos e dados. Não priorizar isso agora.

## 9. Primeira reunião: roteiro prático para iniciar o livro

Antes: formalizar condições e direitos ainda não documentados; confirmar disponibilidade; preparar o briefing no portal; combinar agenda; perguntar sobre autorização de gravação e temas restritos; testar um envio de material com Rosy.

Perguntas-chave: Qual a melhor rotina para nossos encontros? Prefere presencial ou vídeo? Autoriza a gravação para finalidade editorial? Quais assuntos prefere deixar de fora? Quais fotos, documentos e áudios já possui? Quem poderia complementar sua história? O que gostaria que soubéssemos sobre você e quase ninguém pergunta? Que situações da vida atual traduzem o que passou a perceber? O que gostaria que o leitor enxergasse de outra maneira? Como prefere revisar e aprovar os textos?

Depois: salvar as respostas; registrar permissões e fatos a confirmar; agendar os cinco blocos principais de escuta (com conversas complementares se necessárias); organizar acervo inicial. Quando Wendell decidir formalmente, clicar em **Iniciar projeto**. Trabalhar somente o capítulo piloto na redação inicial. O objetivo do piloto é descobrir e apurar uma cena real, testar voz narrativa e obter aprovação de Rosy antes de abrir o primeiro lote.

## 10. Como retomar em uma nova conversa sem histórico

Anexe este memorial, a proposta editorial original e, de preferência, o ZIP V4. Se o portal tiver sido atualizado novamente, envie a versão mais recente dos arquivos do repositório; não presumir que a V4 continua atual. Informe apenas o que já foi publicado e testado, e o que deseja fazer agora. Não envie as senhas.

Comando de retomada sugerido:

> Continue o projeto Portal Rosy Cruz a partir deste memorial. A proposta editorial foi aceita e o portal já foi instalado com banco MySQL próprio. Preserve o domínio, o fluxo de publicação pelo GitHub, os dados existentes, os logins, a identidade visual e o funcionamento das etapas. Confira o código real da versão mais recente antes de alterar. Comece pelo ponto pendente de maior prioridade, sem refazer a instalação nem reabrir decisões tomadas. Faça as alterações necessárias, valide o que for possível e entregue somente os arquivos atualizados no caminho correto do repositório. Seja direto e não prometa publicação ou testes que não realizou.

**Ponto de parada:** V4 entregue, publicação e validação em produção a confirmar. Agenda criada e iframe fornecido. Projeto editorial ainda sem início formal confirmado. Próxima ação recomendada: conferir V4, executar os testes da Prioridade 0, corrigir falhas identificadas e só então iniciar a produção real do capítulo piloto.
