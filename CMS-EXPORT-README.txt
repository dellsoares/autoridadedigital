PACOTE DE CONTEÚDO — CENTRAL WS v1.5.42

DESTINO: repositório dellsoares/autoridadedigital, branch main.
ESTRUTURA: os caminhos deste ZIP já começam na raiz do repositório. Não existe uma pasta externa envolvendo o pacote.

COMO ATUALIZAR PELO GITHUB DESKTOP
1. Baixe este ZIP e extraia seu conteúdo diretamente na pasta local do repositório autoridadedigital.
2. Quando o sistema perguntar, mescle as pastas e substitua somente arquivos com o mesmo caminho/nome. Não apague arquivos que não estejam neste pacote.
3. Abra o GitHub Desktop. Confira a lista de arquivos alterados/adicionados antes de confirmar.
4. Faça o commit e o push para main. O ZIP não deve ser enviado como arquivo ao repositório e não publica nada sozinho.
5. Aguarde o deploy do site e confira cada URL publicada.

AGENDAMENTO E EXCLUSÕES
- Artigos com status Agendado são exportados com published: false e scheduled_at no fuso America/Sao_Paulo.
- O workflow do repositório autoridadedigital libera o artigo somente após o horário programado.
- CMS-CONTENT-STATE.json registra exclusões e cancelamentos de conteúdo exportado. Mantenha esse arquivo na raiz do repositório; não o publique manualmente.
- A exclusão no painel é definitiva para o registro e o histórico. A remoção do site ocorre após exportar este pacote, enviar ao GitHub e executar a sincronização da HostGator.

PASTAS DO SITE
- content/posts/: artigos em HTML com frontmatter.
- assets/posts/: capas e imagens internas referenciadas pelos artigos.
- {slug}/index.html: páginas completas, quando houver páginas no pacote.
- {slug}/...: CSS, JavaScript, imagens e fontes anexados ao pacote de uma página.
- assets/pages/{slug}/: mídias da biblioteca utilizadas em páginas.

Widgets HTML personalizados são incorporados como HTML/CSS/JavaScript no corpo do artigo. A prévia do editor é isolada; na página publicada o código será executado no contexto do site.

ARQUIVOS DE CONTEÚDO:
- ARTIGO: content/posts/site-com-ia-pode-performar-no-google.html — Site com IA pode performar no Google? Entenda!
- ARTIGO: content/posts/wikidata-para-empresas.html — Wikidata para empresas: como criar, estruturar e conectar entidades

TODOS OS CAMINHOS INCLUÍDOS NO PACOTE:
- CMS-CONTENT-STATE.json
- CMS-EXPORT-MANIFEST.json
- CMS-EXPORT-README.txt
- assets/posts/site-com-ia-pode-performar-no-google-capa-6.webp
- content/posts/site-com-ia-pode-performar-no-google.html
- content/posts/wikidata-para-empresas.html

