# Portal privado — O que eu não via

## Pacote para o repositório `dellsoares/autoridadedigital`

Esta pasta deve entrar na raiz do repositório como `projetos/rosy-cruz/`, na branch `main`.

O fluxo de publicação existente permanece:
`main` → GitHub Actions → `hostgator-deploy` → Cron atual do HostGator → `public_html`.

Não altere DNS, Cloudflare, workflows, Cron ou arquivos da raiz do site principal.

## Incluído
- Login individual para Wendell (administrador) e Rosy (autora).
- Envio pelo celular ou computador de áudio, imagem, PDF, Word, texto e vídeo.
- Caixa de lembranças para materiais ainda sem capítulo definido.
- Associação opcional de material ao capítulo da etapa atual.
- Rascunho editorial, comentários, observações e aprovação pela autora.
- Liberação sequencial das etapas.
- Cronograma em semanas, sem datas fixas.
- Uploads e configuração armazenados fora de `public_html`, em `~/rosy-cruz-private/`, protegidos do sincronismo do repositório.

## Instalação (uma única vez)
1. Depois que a pasta for publicada, acesse:
   `https://wendellsoares.jor.br/projetos/rosy-cruz/setup.php`
2. Informe os dados de um banco MySQL e crie os dois acessos.
3. Entre no portal.

O instalador cria automaticamente `~/rosy-cruz-private/` fora de `public_html`. Assim, novos deploys do GitHub não apagam a configuração nem os arquivos enviados. Depois de configurado, o instalador bloqueia novas instalações.

## Requisitos
- PHP 8.1 ou superior.
- MySQL 5.7+ ou MariaDB 10.3+.
- Extensões PDO MySQL, Fileinfo e Mbstring.
- HTTPS ativo.
- O `.user.ini` solicita limite de 128 MB por arquivo; o portal aceita até 100 MB. A hospedagem pode impor limites próprios.

## Segurança
- Login individual e senhas armazenadas com `password_hash`.
- Formulários protegidos por token CSRF.
- Arquivos fora da pasta pública; download somente após autenticação.
- Faça backup do banco e da pasta `~/rosy-cruz-private/` regularmente.

## Áudios do WhatsApp
Rosy salva ou compartilha o áudio como arquivo no celular e seleciona esse arquivo no botão “Enviar material”. O portal não acessa conversas do WhatsApp.

## Sequência editorial
O piloto abre primeiro. Em seguida, os lotes 02–04, 05–07 e 08–10. Os capítulos 11 e 12 permanecem em etapas individuais até confirmarmos a divisão final, pois 12 capítulos não fecham matematicamente em piloto + lotes de três + apenas um capítulo final isolado.
