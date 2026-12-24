# NR-35 | Trabalho em Altura — Limit é Fogo

Protótipo estático demonstrativo de ambiente de aprendizagem, com trilha gamificada em cinco passos por aula, navegação livre e identidade visual da Limit é Fogo.

## Publicação no GitHub Pages

1. Crie um repositório novo no GitHub.
2. Extraia o conteúdo deste ZIP.
3. Envie os arquivos e pastas extraídos para a raiz do repositório (o arquivo `index.html` deve ficar na raiz).
4. Em **Settings → Pages**, selecione a branch principal e a pasta `/ (root)`.
5. Salve e aguarde a publicação.

Não há instalação, build, dependências npm, banco de dados, login ou backend.

## O que está incluído

- 4 módulos e 16 aulas com conteúdo didático.
- Navegação lateral responsiva e mapa de módulos.
- Cada uma das 16 aulas organizada em cinco passos: Entenda, Explore, Decida, Aplique e Confira.
- Barra de etapas clicável: todos os passos e todas as aulas permanecem liberados desde o primeiro acesso.
- Checkpoints com alternativas e feedback imediato em cada aula.
- Missões de aplicação com checklist e campo de anotação salvo localmente.
- Pontuação de aprendizagem (XP), progresso por aula e retomada do último ponto visitado.
- Interface mobile-first, sem rolagem horizontal e com navegação em formato de web app.
- Progresso salvo no navegador (`localStorage`).
- Dicas de aplicação apresentadas por Jônatas, com avatares originais incluídos no pacote.
- Fotografias de treinamento da Limit é Fogo.
- Biblioteca técnica ampliada com calculadora ZLQ, modelos editáveis de APR e PT, checklist pré-uso de EPI (HTML e PDF), guia visual de fator de queda, fluxograma pós-queda, matriz de escolha de SPIQ (PDF e XLSX), simulado comentado interativo e em PDF, além do guia original de nós e ancoragens enviado pela Limit é Fogo.
- Avaliação interativa com 8 questões e feedback.
- Links para a NR-35 consolidada e para a Portaria MTE nº 1.259/2026.

## Imagens e fontes

Para manter o pacote leve, as fotografias são carregadas do diretório público de imagens da página de referência da Limit é Fogo:

`https://wendellsoares.jor.br/wshub/propostas/limit-e-fogo/resgate-tecnico-industrial/assets/`

Os avatares do Jônatas utilizados na abertura das aulas e nas dicas estão incluídos localmente em `assets/avatars/`. As fotografias de apoio continuam sendo carregadas do diretório público da proposta Limit é Fogo. Se o endereço de origem das fotografias mudar, atualize `assetBase` em `js/app.js` e as imagens de fundo em `css/styles.css`.

## Observação normativa e de uso

Este projeto é **um protótipo demonstrativo e material de apoio**, não uma capacitação certificadora. Não emite certificado, não comprova treinamento presencial, avaliação de aptidão ou autorização para trabalho em altura. A capacitação regulamentar deve atender à NR-35 e à NR-01, incluindo o item 35.4.5 (treinamentos presenciais), instrutores com proficiência comprovada e responsabilidade de profissional qualificado ou legalmente habilitado em segurança do trabalho.

O conteúdo foi estruturado com base no texto consolidado da NR-35 disponibilizado pelo Ministério do Trabalho e Emprego, incluindo a Portaria MTE nº 1.259, de 15 de julho de 2026. Antes de uso operacional, a organização e o responsável técnico devem conferir a redação vigente, os riscos locais, os procedimentos internos e a adequação de cada medida ao cenário real.

## Arquivos

- `index.html` — página inicial e estrutura da aplicação.
- `css/styles.css` — identidade visual e responsividade.
- `js/data.js` — módulos, aulas, biblioteca e avaliação.
- `js/app.js` — navegação por etapas, progresso, checkpoints, pontuação, biblioteca e interações.
- `assets/placeholder.svg` — imagem substituta para uso opcional.
- `assets/biblioteca/` — ferramentas, modelos editáveis, guias e materiais complementares.


## Biblioteca complementar — arquivos incluídos

- `Calculadora-ZLQ.html` — estimativa simplificada para talabarte integrado com absorvedor em ponto fixo ou linha horizontal flexível, com campo informativo de altura total e medição obrigatória da argola dorsal aos pés.
- `Modelo-Editavel-APR-Analise-de-Risco-NR35.docx` — formulário editável de APR/AR.
- `Modelo-Editavel-PT-Permissao-de-Trabalho-NR35.docx` — formulário editável de PT.
- `Checklist-Inspecao-Pre-Uso-EPI.html` e `.pdf` — versão para celular e impressão.
- `Guia-Visual-Fator-de-Queda-0-1-2-NR35.pdf` — guia visual de dois cenários de ancoragem e decisões de campo.
- `Fluxograma-Pos-Queda-e-Emergencia-NR35.pdf` — fluxo visual de resposta após queda retida.
- `Matriz-Escolha-de-SPIQ-por-Atividade-NR35.pdf` e `.xlsx` — matriz de apoio para telhado, andaime, escada fixa, linhas de vida e plataforma elevatória.
- `Simulado-Interativo-Comentado-NR35.html` e `Simulado-Comentado-NR35-23-Questoes.pdf` — banco de 23 questões com comentários e itens normativos.
- `Guia-Ilustrado-Nos-e-Ancoragens-NR35.pdf` — material original enviado pelo cliente e incorporado à biblioteca.

## Limites de uso e validação

A calculadora ZLQ não fornece um valor universal nem libera a atividade. A fórmula simplificada exibida na ferramenta só se aplica ao modelo selecionado e depende de dados confirmados do fabricante/projetista. Para trava-quedas retrátil/guiado, sistemas especiais ou linha de vida com comportamento não modelado, utilizar os dados e métodos específicos do fabricante/projeto. A distância da argola dorsal aos pés deve ser medida no trabalhador; a altura total do trabalhador é apenas informativa e não substitui essa medição.

Os modelos APR/PT são formulários editáveis, não documentos pré-aprovados. A organização deve adaptar o conteúdo à tarefa, riscos, procedimentos e matriz interna. A PT é exigida para atividades não rotineiras, conforme NR-35, item 35.5.7.

Referências de atualização: página oficial da NR-35 no MTE; Portaria MTE nº 1.680/2025; Portaria MTE nº 1.259/2026; NR-35, itens 35.4.5, 35.5, 35.6 e 35.7; Anexos II e III. Conferir sempre a versão vigente publicada pelo MTE.


## Versão beta para consulta livre

Esta entrega está preparada para publicação em `/wshub/nr35beta/`.
As 16 aulas foram reorganizadas em cinco passos interativos por aula, com
checkpoints, feedback imediato, missões de aplicação, checklist, anotações e
pontuação XP. Todos os módulos, aulas e passos ficam acessíveis desde o primeiro
acesso; nenhuma etapa bloqueia outra. O progresso é armazenado localmente no navegador.

Os avatares do Jônatas foram otimizados e incluídos em `assets/avatars/`.
A última seção do curso apresenta um modelo visual demonstrativo de certificado,
sem emissão, assinatura, carga horária ou validação.

Consulte `INSTRUCOES-PUBLICACAO.txt` para publicar o pacote em um único upload.


### Vídeo de abertura obrigatório

O vídeo original de Jonatas está em `assets/video/jonatas-introducao.mp4` (2min27s, 960 × 720, H.264/AAC). O player local `intro-video.html` abre em um iframe dentro de um modal responsivo. A reprodução é iniciada pelo visitante; o acesso à plataforma é liberado ao terminar. A conclusão e a dispensa da Dica Extra são mantidas na sessão da aba, sem bloquear aulas ou materiais individualmente. A apresentação pode ser revista na página inicial. O áudio de boas-vindas separado foi removido.

As marcas oficiais da Limit é Fogo e WS Lab estão em `assets/brand/`. O crédito do rodapé é “Criado por Wendell Soares”.
