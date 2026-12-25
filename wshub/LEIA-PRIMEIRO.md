# WS Hub / Central WS v1.5.22 — correção da lista de alunos reais

## Arquivos
- `admin/index.html` — adiciona a ação **Alunos reais e consentimentos** em WS Hub > Cursos.
- `admin/rascunhos.php` — adiciona o proxy servidor-servidor `students`, sem expor credenciais no navegador.
- `worker/works.js` — adiciona `GET /api/admin/alunos`, protegido por token administrativo.

## O que a tela consulta
- Nome e e-mail do aluno.
- Celular salvo no perfil.
- Registro de aceite da política de privacidade.
- Preferência e data de autorização para comunicados por WhatsApp.
- Quantidade de matrículas.
- Data de atualização do cadastro.

A consulta é somente leitura. Não altera alunos, matrículas, consentimentos, cursos ou certificados.

## Instalação
1. Faça backup dos arquivos atuais.
2. No repositório `dellsoares/central-ws`, substitua `admin/index.html` e `admin/rascunhos.php` pelos arquivos deste pacote.
3. No repositório/deploy do Worker `ws-hub-api`, publique `worker/works.js`.
4. Não altere bindings, secrets, banco D1, DNS, Cron ou outros arquivos.
5. Execute a atualização normal da Central WS e aguarde o deploy do Worker.
6. Abra Central WS > WS Hub > Cursos > **Alunos reais e consentimentos**.

## Teste de homologação
- Confirme se Lílian e a conta Master aparecem na lista.
- Confira telefone e opções de consentimento.
- Confirme que o número de matrículas é exibido.
- Se a lista vier vazia, não cadastre novamente: informe o erro e verifique se o Worker publicado está ligado ao D1 esperado.

## Segurança e limites
- Endpoint exige token administrativo válido.
- Lista limitada aos 1.000 registros mais recentes.
- Dados pessoais não são enviados ao navegador até a ação explícita do administrador.
- A tela não permite editar nem excluir dados.
- A autorização de WhatsApp é exibida separadamente do aceite de privacidade.
- Não inclui disparos de mensagens, CRM, campanhas ou alterações de matrícula.

## Validação local
- JavaScript do Worker: `node --check` aprovado.
- JavaScript inline do painel: `node --check` aprovado.
- PHP: `php -l` aprovado.
- Teste de integração com D1 real/OAuth requer deploy e homologação no ambiente do usuário.
