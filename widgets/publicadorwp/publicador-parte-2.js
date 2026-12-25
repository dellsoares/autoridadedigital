
var WSGEN = (function () {
  var SEO = {
    rankmath: { nome: 'Rank Math', title: 'rank_math_title', desc: 'rank_math_description', kw: 'rank_math_focus_keyword' },
    yoast: { nome: 'Yoast SEO', title: '_yoast_wpseo_title', desc: '_yoast_wpseo_metadesc', kw: '_yoast_wpseo_focuskw' }
  };
  function q(s) { return JSON.stringify(String(s)); }
  function slugify(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function lines(t) { return String(t || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean); }
  function parseCategories(text) {
    return lines(text).map(function (l) {
      var p = l.split('|').map(function (x) { return x.trim(); });
      return { name: p[0], slug: (p[1] || slugify(p[0])).toLowerCase(), auto: !p[1] };
    });
  }
  function parseCtas(text) {
    return lines(text).map(function (l) {
      var p = l.split('|').map(function (x) { return x.trim(); });
      return { name: p[0], url: p[1] || '', href: p[2] || '', id: slugify(p[0]) };
    });
  }
  function validate(c) {
    var e = [], w = [];
    if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(c.site)) e.push('Endereço do site: use o formato https://seusite.com.br, sem barra no final e sem /wp-admin.');
    if (!c.blogName || c.blogName.length < 2) e.push('Informe o nome do blog.');
    if (!c.categories.length) e.push('Informe pelo menos uma categoria (uma por linha).');
    var seen = {};
    c.categories.forEach(function (x, i) {
      if (!x.name) e.push('Categoria na linha ' + (i + 1) + ': falta o nome.');
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x.slug)) e.push('Categoria "' + x.name + '": o slug "' + x.slug + '" é inválido. Use letras minúsculas, números e hífens.');
      if (seen[x.slug]) e.push('Slug de categoria repetido: ' + x.slug);
      seen[x.slug] = 1;
      if (x.auto) w.push('A categoria "' + x.name + '" ficou sem slug informado; usei "' + x.slug + '". Confira em Posts → Categorias do WordPress.');
    });
    var ids = {};
    c.ctas.forEach(function (x, i) {
      if (!x.name) e.push('CTA na linha ' + (i + 1) + ': falta o nome.');
      if (!/^https:\/\/.+\.(png|jpe?g|webp|gif)$/i.test(x.url)) e.push('CTA "' + x.name + '": informe a URL completa da imagem na Mídia (termina em .png, .jpg ou .webp).');
      if (x.href && !/^https?:\/\//i.test(x.href)) e.push('CTA "' + x.name + '": o link opcional precisa começar com http:// ou https://.');
      if (ids[x.id]) e.push('Nome de CTA repetido: ' + x.name);
      ids[x.id] = 1;
    });
    if (c.faqModo === 'acordeao') {
      if (!/^[a-z]{2,10}$/.test(c.prefix)) e.push('Prefixo do FAQ: use de 2 a 10 letras minúsculas, sem números ou hífens.');
      ['cab', 'resp', 'txt', 'link'].forEach(function (k) { if (!/^#[0-9a-fA-F]{6}$/.test(c.colors[k])) e.push('Cor inválida (' + k + '): use o formato #RRGGBB.'); });
    }
    return { errors: e, warnings: w };
  }
  function buildConfig(c) {
    var seo = SEO[c.seoPlugin];
    var seoTxt = seo ? '{ nome: ' + q(seo.nome) + ', title: ' + q(seo.title) + ', desc: ' + q(seo.desc) + ', kw: ' + q(seo.kw) + ' }' : 'null';
    return 'var WS_CONFIG = Object.freeze({\n' +
      '  site: ' + q(c.site) + ',\n  blogName: ' + q(c.blogName) + ',\n  timezone: ' + q(c.timezone) + ',\n' +
      '  ctaComLegenda: ' + (c.ctaCaption ? 'true' : 'false') + ',\n  faqModo: ' + q(c.faqModo) + ',\n  seo: ' + seoTxt + ',\n' +
      '  categories: [\n' + c.categories.map(function (x) { return '    [' + q(x.slug) + ', ' + q(x.name) + ']'; }).join(',\n') + '\n  ],\n' +
      '  ctas: [' + (c.ctas.length ? '\n' + c.ctas.map(function (x) { return '    [' + q(x.id) + ', ' + q(x.name) + ', ' + q(x.url) + ', ' + q(x.href) + ']'; }).join(',\n') + '\n  ' : '') + ']\n});';
  }
  function rall(s, a, b) { return s.split(a).join(b); }
  function buildCode(tpl, c) {
    var t = tpl;
    t = rall(t, '{{CONFIG}}', buildConfig(c));
    t = rall(t, '{{P}}', c.faqModo === 'acordeao' ? c.prefix : 'ws');
    t = rall(t, '{{CAB}}', c.colors.cab); t = rall(t, '{{RESP}}', c.colors.resp);
    t = rall(t, '{{TXT}}', c.colors.txt); t = rall(t, '{{LINK}}', c.colors.link);
    t = rall(t, '{{HOST}}', c.site.replace(/^https?:\/\//, ''));
    return t;
  }
  function buildIndex(tpl, c) {
    var t = rall(tpl, '{{BLOG}}', escHtml(c.blogName));
    return rall(t, '{{HOST}}', escHtml(c.site.replace(/^https?:\/\//, '')));
  }
  function buildManifest(c) {
    return JSON.stringify({ timeZone: c.timezone, dependencies: {}, exceptionLogging: 'STACKDRIVER', runtimeVersion: 'V8',
      oauthScopes: ['https://www.googleapis.com/auth/documents', 'https://www.googleapis.com/auth/drive.readonly', 'https://www.googleapis.com/auth/script.external_request', 'https://www.googleapis.com/auth/script.storage'],
      webapp: { executeAs: 'USER_DEPLOYING', access: 'MYSELF' } }, null, 2);
  }
  function buildPlugin(c) {
    var seo = SEO[c.seoPlugin];
    if (!seo) return '';
    return '<?php\n/**\n * Plugin Name: Publicador - ' + seo.nome + ' na REST API\n * Description: Libera os campos de SEO do ' + seo.nome + ' (título, descrição e palavra-chave) para gravação pela REST API do WordPress.\n * Version: 1.0.0\n * Author: Wendell Soares\n * Author URI: https://wendellsoares.jor.br\n */\n\nif ( ! defined( \'ABSPATH\' ) ) {\n    exit;\n}\n\nadd_action( \'init\', function () {\n    foreach ( array( \'' + seo.title + '\', \'' + seo.desc + '\', \'' + seo.kw + '\' ) as $key ) {\n        register_post_meta( \'post\', $key, array(\n            \'type\'          => \'string\',\n            \'single\'        => true,\n            \'show_in_rest\'  => true,\n            \'auth_callback\' => function () {\n                return current_user_can( \'edit_posts\' );\n            },\n        ) );\n    }\n} );\n';
  }
  function buildReadme(c) {
    var seo = SEO[c.seoPlugin], n = 0, o = [];
    function s(t) { n++; return n + '. ' + t; }
    o.push('PUBLICADOR GOOGLE DOCS -> WORDPRESS (' + c.blogName + ')');
    o.push('Gerado em https://wendellsoares.jor.br/widgets/publicadorwp/ · Ferramenta criada por Wendell Soares');
    o.push(''); o.push('SITE DE DESTINO: ' + c.site); o.push('');
    o.push('ARQUIVOS DESTE PACOTE');
    o.push('- Code.txt ........ cole no arquivo Code.gs do Apps Script');
    o.push('- Index.txt ....... cole em um arquivo HTML chamado Index');
    o.push('- appsscript.txt .. cole no manifesto appsscript.json');
    if (seo) o.push('- plugin-seo-rest.txt .. código do mini plugin que libera os campos do ' + seo.nome + ' (salve como plugin-seo-rest.php)');
    o.push('- LEIA-PRIMEIRO.txt .. este guia'); o.push('');
    o.push('ANTES DE COMEÇAR');
    o.push('- Uma conta Google (Docs, Drive e Apps Script).');
    o.push('- Um usuário ADMINISTRADOR no WordPress.');
    o.push('- WordPress com o editor de blocos (Gutenberg).'); o.push('');
    if (seo) {
      o.push('PARTE 1 · LIBERAR O ' + seo.nome.toUpperCase() + ' NA REST API (uma vez)');
      o.push('O ' + seo.nome + ' guarda título, descrição e palavra-chave como campos do post, mas não os expõe na REST API. O mini plugin resolve isso.');
      o.push(s('Copie o conteúdo de plugin-seo-rest.txt e salve em um arquivo chamado plugin-seo-rest.php.'));
      o.push(s('Compacte esse arquivo em um ZIP (ou crie uma pasta plugin-seo-rest com o arquivo dentro e compacte a pasta).'));
      o.push(s('No WordPress: Plugins → Adicionar novo plugin → Enviar plugin → escolha o ZIP → Instalar agora → Ativar.'));
      o.push('');
    }
    o.push('PARTE ' + (seo ? 2 : 1) + ' · SENHA DE APLICAÇÃO NO WORDPRESS (uma vez)'); n = 0;
    o.push(s('No WordPress, abra Usuários → Perfil do usuário Administrador.'));
    o.push(s('Role até "Senhas de aplicativo", digite o nome "Publicador Docs" e clique em Adicionar.'));
    o.push(s('Copie a senha gerada (com os espaços). Ela só aparece uma vez. Não a guarde em Docs, e-mail ou repositórios.'));
    o.push('');
    o.push('PARTE ' + (seo ? 3 : 2) + ' · PROJETO NO GOOGLE APPS SCRIPT (uma vez)'); n = 0;
    o.push(s('Acesse https://script.google.com/home/projects/create e dê ao projeto o nome "Publicador ' + c.blogName + '".'));
    o.push(s('No arquivo Code.gs, apague tudo e cole o conteúdo de Code.txt. Salve.'));
    o.push(s('Clique em + → HTML, digite exatamente Index (sem .html, com I maiúsculo) e cole o conteúdo de Index.txt. Salve.'));
    o.push(s('Configurações do projeto (engrenagem) → marque "Mostrar arquivo de manifesto appsscript.json no editor".'));
    o.push(s('Volte ao Editor, abra appsscript.json, apague tudo e cole o conteúdo de appsscript.txt. Salve.'));
    o.push(s('Em Configurações do projeto → Propriedades do script → Adicionar propriedade:'));
    o.push('   WP_USER = seu usuário (login) do WordPress');
    o.push('   WP_APP_PASSWORD = a senha de aplicativo copiada');
    o.push(s('No Editor, escolha a função dadosIniciais, clique em Executar e autorize as permissões (Avançado → Acessar o projeto).'));
    o.push(s('Implantar → Nova implantação → tipo App da Web → Executar como: Eu · Quem pode acessar: Somente eu → Implantar.'));
    o.push(s('Copie o URL que termina em /exec e salve nos favoritos. Nunca use acesso público.'));
    o.push('');
    o.push('COMO PUBLICAR UM ARTIGO'); n = 0;
    o.push(s('No Google Docs, use Título 2 e Título 3 para os subtítulos. Não coloque o título do artigo nem o FAQ no corpo.'));
    o.push(s('Dê texto alternativo a todas as imagens (botão direito → Texto alternativo).'));
    o.push(s('Opcional: escreva [FAQ] e [CTA] sozinhos em um parágrafo para escolher a posição. Sem marcador, entram antes do título "Fontes" ou no final.'));
    o.push(s('Opcional: para HTML no meio do texto, escreva [HTML] sozinho em um parágrafo, cole o código nas linhas seguintes e feche com [/HTML] sozinho. Desligue "Usar aspas inteligentes" em Ferramentas → Preferências do Docs. Scripts e iframes exigem usuário com permissão unfiltered_html (Administrador).'));
    o.push(s('Abra o URL /exec, cole o link do Doc e clique em Ler documento.'));
    o.push(s('Preencha título, slug, descrição' + (seo && seo.kw ? ', palavra-chave' : '') + ', categoria, data, capa (link do arquivo no Drive) e texto alternativo.'));
    o.push(s('Clique em Pré-visualizar. No primeiro teste, deixe "Publicar agora" desmarcado e salve como rascunho.'));
    o.push(s('Abra o rascunho no WordPress e confira blocos, imagem destacada' + (seo ? ', campos de SEO' : '') + ' e FAQ. Depois publique.'));
    o.push('');
    o.push('ATUALIZAR UM POST: use o mesmo Doc e o mesmo slug. O publicador atualiza o post, sem duplicar. Um slug criado fora da ferramenta é recusado.');
    o.push('RESUMO DO POST: o resumo (excerpt) recebe sempre a mesma descrição SEO informada no painel.');
    o.push('');
    o.push('CONFIGURAÇÃO USADA NESTE PACOTE');
    o.push('- Categorias: ' + c.categories.map(function (x) { return x.name + ' (' + x.slug + ')'; }).join('; '));
    o.push('- CTAs: ' + (c.ctas.length ? c.ctas.map(function (x) { return x.name; }).join(', ') + (c.ctaCaption ? ' (com legenda)' : ' (sem legenda)') : 'nenhum'));
    o.push('- FAQ: ' + (c.faqModo === 'acordeao' ? 'acordeão personalizado (precisa de usuário Administrador)' : 'bloco Detalhes do WordPress (WordPress 6.3 ou superior)'));
    o.push('- SEO: ' + (seo ? seo.nome : 'nenhum plugin (a descrição vai no resumo do post)'));
    o.push('');
    o.push('ERROS COMUNS');
    o.push('- "Nenhum arquivo HTML com o nome Index foi encontrado": renomeie o arquivo HTML para Index e gere nova versão em Implantar → Gerenciar implantações.');
    o.push('- WordPress 401: confira WP_USER e WP_APP_PASSWORD.');
    o.push('- WordPress 403: use um usuário Administrador.');
    if (seo) o.push('- Campos de SEO não confirmados: ative o mini plugin da Parte 1.');
    o.push('- Bloqueio na API: libere /wp-json/ no firewall, CDN ou plugin de segurança.');
    o.push('- Para alterar o código depois: Implantar → Gerenciar implantações → editar → Nova versão (o URL continua o mesmo).');
    o.push(''); o.push('Ferramenta criada por Wendell Soares · https://wendellsoares.jor.br');
    return o.join('\n');
  }
  return { slugify: slugify, parseCategories: parseCategories, parseCtas: parseCtas, validate: validate, buildCode: buildCode, buildIndex: buildIndex, buildManifest: buildManifest, buildPlugin: buildPlugin, buildReadme: buildReadme };
})();
