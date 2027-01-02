# Portal privado — O que eu não via

MVP em PHP 8 + MySQL, sem Composer e sem dependências de framework. Preparado para hospedagem compartilhada com cPanel.

## O que já está incluído
- Login individual para Wendell (administrador) e Rosy (autora).
- Envio de áudio, imagem, PDF, Word, texto e vídeo pelo celular ou computador.
- Caixa de lembranças para arquivos ainda sem capítulo definido.
- Associação opcional do arquivo a um capítulo da etapa ativa.
- Rascunho editorial por capítulo (edição do administrador).
- Comentários e observações por capítulo.
- Aprovação de capítulo pela autora.
- Liberação sequencial das etapas: capítulo 01 piloto; 02–04; 05–07; 08–10; 11; 12.
- Cronograma em semanas, sem datas fixas.
- Armazenamento protegido e downloads autenticados.

## Requisitos
- PHP 8.1 ou superior.
- MySQL 5.7+ ou MariaDB 10.3+.
- Extensões PHP: PDO MySQL, Fileinfo, Mbstring.
- HTTPS ativo.
- Limites PHP recomendados no cPanel: `upload_max_filesize=128M`, `post_max_size=130M`, `max_execution_time=120`, `memory_limit=256M`.

## Instalação no cPanel
1. Crie uma pasta para o portal, por exemplo `public_html/projetos/rosy-cruz/`.
2. Envie e extraia o ZIP nessa pasta.
3. No cPanel, crie um banco MySQL e um usuário; associe o usuário ao banco com todos os privilégios.
4. Acesse `https://wendellsoares.jor.br/projetos/rosy-cruz/setup.php`.
5. Preencha os dados do banco, seu e-mail e senha, e o e-mail e senha de Rosy.
6. Entre no portal.
7. **Exclua `setup.php` do servidor após a instalação.**
8. Teste o envio de um áudio e de uma imagem pelo celular.

## Segurança e observações
- O diretório `storage/` possui `.htaccess` para impedir acesso direto. Os arquivos só são entregues pelo endpoint autenticado do portal.
- Se a hospedagem permitir, o ideal é mover `storage/` para fora de `public_html` e ajustar o caminho em `index.php`.
- Não use a mesma senha de outros serviços.
- Faça backup do banco e de `storage/uploads/` regularmente.
- Áudios do WhatsApp precisam estar salvos ou compartilhados como arquivo no aparelho antes de serem anexados pelo botão do portal. O portal não acessa conversas do WhatsApp.
- O envio é direto pelo formulário. Se o servidor tiver limite de upload inferior, ajuste os parâmetros PHP indicados acima.
- A instalação cria os dois usuários, os 12 capítulos no banco (mas só exibe a etapa atual), e o cronograma de 20 semanas.
- O lote seguinte só é liberado quando Rosy aprova todos os capítulos da etapa atual. O capítulo 12 é liberado sozinho.
