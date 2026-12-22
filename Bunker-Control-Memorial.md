# Bunker Control — memorial de desenvolvimento e retomada
**Atualizado:** 22/12/2026 — pausa solicitada pelo usuário  
**Status:** site público e protótipo local atualizados; implantação Cloudflare ainda não iniciada com sucesso.

## 1. Estado do site público
- Site: https://bunkerbhz.com.br/
- Repositório: `dellsoares/bunkerbhz` (GitHub Pages).
- Site independente em HTML; não usa WordPress.
- A versão visual aprovada deve ser preservada. Inclui identidade visual do Bunker, vídeo de abertura pulável, avaliações em faixa, equipamentos apresentados por ilustrações/imagens, Christopher, Mel e SEO.
- A agenda que está no site ainda é demonstrativa. Não está conectada a uma base compartilhada e não recebe reservas reais.
- O domínio próprio https://bunkerbhz.com.br/ está em uso; canonical, sitemap, robots.txt e metadados SEO foram alinhados a ele na revisão de 22/12/2026.

## 2. Arquitetura definitiva escolhida
O usuário escolheu **Cloudflare Workers + D1 + Durable Objects**, em vez de criar um terceiro projeto Supabase.

- **GitHub Pages:** hospedagem do site público.
- **Cloudflare Workers:** API central e regras de negócio.
- **Cloudflare D1:** banco SQL central.
- **Durable Objects:** coordenação de atualizações em tempo real e WebSockets.
- **Assets do Worker:** hospedagem do painel administrativo em `/admin/`.
- **Web Push:** notificações para Android e computador, a implementar em etapa própria.

Site e painel usarão a mesma API e o mesmo banco. Não haverá duas agendas. A ocupação por sala/data/hora deverá impedir reservas simultâneas conflitantes. O Durable Object será usado para propagar mudanças em tempo real; a integridade da reserva deve continuar garantida no banco/API, não apenas pelo WebSocket.

## 3. Decisões aprovadas e itens adiados
- Não usar Supabase neste projeto.
- Não integrar Google Agenda.
- Não depender do Ensaio Marcado.
- Editor de mensagens WhatsApp aprovado: Christopher edita modelos e abre o WhatsApp com o texto preenchido para envio manual.
- WhatsApp Business API oficial fica para muito depois. Não estimar nem discutir custos por enquanto.
- Pagamentos ficam para a última etapa. Avaliar com Christopher **InfinitePay** e **Banco Inter** antes de escolher; o usuário acredita que InfinitePay pode ser mais simples de sincronizar.
- Não solicitar nem armazenar credenciais bancárias nesta fase.
- Prioridade atual: infraestrutura, agenda única site/Control, MASTER, bloqueios, cancelamentos, descontos, cupons e sincronização em tempo real.

## 4. Regras operacionais vigentes — revisão 2

| Regra | Sala 1 | Sala 2 |
|---|---|---|
| Capacidade | 6 pessoas | 6 pessoas |
| Duração | 2–4 horas | 1–4 horas |
| 1 hora | Indisponível | R$ 55 |
| 2 horas | R$ 90 | R$ 90 |
| 3 horas | R$ 135 | R$ 135 |
| 4 horas | R$ 180 | R$ 180 |
| Antecedência mínima | 2 horas | 2 horas |
| Confirmação | Após pagamento de 50% ou 100% | Após pagamento de 50% ou 100% |
| Cancelamento sem custo | 48h ou mais antes | 24h ou mais antes |
| Cancelamento tardio e falta | 50% do total | 50% do total |

Horários: segunda, terça, quarta e sexta 09h–24h; quinta 09h–19h; sábado e domingo fechados. Fuso America/Sao_Paulo.

### 4.1 Pagamentos, devoluções e crédito
- Cancelamento no prazo gratuito: devolução integral do valor pago.
- Cancelamento tardio ou não comparecimento: multa de 50% do total. Se o pagamento foi de 50%, retém-se o sinal; se integral, retém-se metade e a outra metade vira cashback para agendamento futuro, sujeito à disponibilidade.
- Interpretação adotada na revisão solicitada: o cancelamento gratuito prevalece sobre a retenção de sinal e a Sala 2 segue a mesma multa da Sala 1 fora do prazo. Validar política com o responsável antes de aceitar pagamentos reais, inclusive direitos legais do consumidor.
- O protótipo simula PIX/cartão, pagamento de 50%/100%, confirmação e bloqueio de horário; não cobra nem emite créditos reais. O aceite registra versão, sala e data/hora.
- No sistema real, separar estado financeiro e de reserva, confirmar apenas após confirmação confiável de pagamento, impedir conflitos no servidor e registrar valores em centavos. O backend Cloudflare anterior ainda não contém estas novas regras.

## 5. Primeira fundação técnica preparada
Pasta do projeto: `Bunker-Control-Cloudflare/`.

Arquivos principais:
- `wrangler.jsonc`: configuração do Worker, binding D1, Durable Object e assets.
- `package.json`: dependências e comandos Wrangler.
- `migrations/0001_initial.sql`: estrutura inicial do D1.
- `src/index.js`: Worker/API, login MASTER, endpoints públicos e administrativos, WebSocket e expiração de pendências.
- `public/admin/index.html`: painel administrativo inicial.
- `setup-windows.ps1`: instalador PowerShell para Windows.
- `README.md`: documentação técnica.
- `docs/PROXIMO-PASSO.md`: instruções de retomada após implantação.
- `.dev.vars.example`: exemplo sem segredos reais.

### Estrutura D1 preparada
- Salas e horários.
- Reservas e bloqueios.
- Registro do aceite da política por reserva: `policy_accepted_at`, `policy_version` e `policy_room_id` (ou campos equivalentes).
- Registro de cancelamento: `cancelled_at` e indicador se ocorreu dentro do prazo gratuito; adequar para multa de 50% após prazo gratuito na próxima implementação.
- Registro de não comparecimento: `no_show_at` e valor de referência da cobrança de 50% nas duas salas na próxima implementação.
- `occupied_slots`, com chave única por sala/data/hora.
- Cupons e resgates, com validação de limite de uso no banco.
- Histórico de operações.
- Modelos de mensagens WhatsApp.
- Assinaturas Push para etapa futura.
- Estrutura de pagamentos para etapa futura.
- Controle de tentativas de login.

### Endpoints previstos no scaffold
- `GET /api/health`
- `GET /api/public/config`
- `GET /api/availability?date=AAAA-MM-DD&roomId=1&duration=2`
- `POST /api/coupons/validate`
- `POST /api/reservations`
- `POST /api/admin/login`
- `GET /api/admin/me`
- `POST /api/admin/logout`
- `GET /api/admin/entries?date=AAAA-MM-DD`
- `POST /api/admin/entries`
- `POST /api/admin/blocks`
- `PATCH /api/admin/entries/:id`
- `DELETE /api/admin/blocks/:id`
- `GET /api/admin/coupons`
- `POST /api/admin/coupons`
- `PATCH /api/admin/coupons/:id`
- `GET /api/admin/templates`
- `PUT /api/admin/templates`
- `GET /ws`

### Painel inicial previsto
- Login MASTER.
- Agenda diária.
- Reservas pendentes, confirmadas e bloqueios.
- Confirmar, rejeitar e cancelar reservas, exibindo o prazo gratuito de cada sala.
- Registrar não comparecimento; para Sala 2, mostrar 50% do valor da reserva como cobrança direta ao estúdio; para Sala 1, não presumir cobrança.
- Consultar a política de cancelamento e o registro de aceite do cliente.
- Lançamento manual.
- Bloqueio de uma ou das duas salas.
- Criar/ativar/desativar cupons.
- Editor de mensagens WhatsApp com envio manual.

### Validações locais anteriores
Foram relatados testes locais de sintaxe, migração SQL em SQLite, health check, disponibilidade, criação de reserva, colisão de horários (409), login MASTER, cupom e bloqueio. Esses testes foram feitos em ambiente local/mock SQLite; não equivalem a testes reais no Cloudflare D1 ou a um deploy.

## 6. Ocorrência na primeira tentativa de instalação — 22/12/2026
- O usuário extraiu o primeiro pacote e abriu PowerShell na pasta correta do projeto.
- Executou `Set-ExecutionPolicy -Scope Process Bypass`, respondeu `S` e depois executou `./setup-windows.ps1`.
- O PowerShell apresentou erro de parser no instalador original: `setup-windows.ps1:46 caractere:110`, `ParserError / TerminatorExpectedAtEndOfString`.
- O erro ocorreu ao interpretar o arquivo do script, antes de iniciar as etapas de instalação. Portanto, **não há confirmação de login na Cloudflare, criação de banco D1, migração, secrets ou deploy**. Não presumir que qualquer recurso foi criado.
- A causa foi um defeito no script entregue pelo assistente, não um erro de procedimento do usuário.
- Foi preparado um instalador corrigido `setup-windows-corrigido.ps1` e um pacote atualizado `Bunker-Control-Cloudflare-v2.zip`.
- **A versão V2 ainda não foi executada pelo usuário.** O trabalho foi pausado antes de nova tentativa.

## 7. Arquivos de retomada
- Pacote atualizado com instalador corrigido: `Bunker-Control-Cloudflare-v2.zip`.
- Instalador isolado corrigido: `setup-windows-corrigido.ps1`.
- Memorial: `Bunker-Control-Memorial.md`.

Não usar o instalador do primeiro ZIP. Também não seguir o arquivo antigo `Bunker-Control-setup.md`, pois ele descreve a alternativa Supabase, que foi descartada.

## 8. Próxima ação exata ao retomar
1. Baixar/extrair `Bunker-Control-Cloudflare-v2.zip` em uma pasta nova, sem misturar com a extração antiga.
2. Abrir PowerShell diretamente na pasta que contém `setup-windows.ps1`.
3. Executar `Set-ExecutionPolicy -Scope Process Bypass` e responder `S`, se solicitado.
4. Executar `./setup-windows.ps1`.
5. Se o script indicar que Node.js 20+ não está instalado, instalar a versão LTS e abrir novo PowerShell.
6. Seguir o login Cloudflare no navegador.
7. Ao criar o D1, copiar o `database_id` para o prompt do instalador.
8. Definir email e senha MASTER e `SESSION_SECRET` diretamente nos prompts do Wrangler. Nunca enviar esses valores no chat.
9. Aguardar o deploy e guardar a URL pública `*.workers.dev`.
10. Testar `/api/health` e `/admin/`; enviar ao assistente apenas a URL pública.

**Não conectar o site público ainda.** Primeiro validar a implantação, health check, autenticação e painel. Depois integrar o site à API única, preservando o HTML aprovado.

## 9. Etapas agrupadas de desenvolvimento
1. **Fundação Cloudflare:** D1, Worker, Durable Object, autenticação MASTER e deploy.
2. **Site + Control:** conectar site e painel à API única; disponibilidade, reservas e atualização em tempo real.
3. **Operação MASTER:** bloqueios, cancelamentos, reservas manuais, descontos, regras/preços e histórico.
4. **Cupons + WhatsApp manual:** criação/gestão de cupons, validação no servidor e editor de mensagens.
5. **Notificações:** Web Push no Android e PC, permissões, dispositivos e preferências.
6. **Homologação:** testes de ponta a ponta, segurança, backups, falhas de conexão e publicação.
7. **Pagamentos (última etapa):** conversar com Christopher e comparar InfinitePay e Banco Inter; só então decidir a integração.
8. **Futuro distante:** WhatsApp Business API oficial, somente se houver necessidade.

## 10. Regra de atualização
Atualizar este memorial a cada etapa com arquivos, migrações, endpoints, deploy, testes, resultados e próxima ação. Nunca registrar senhas, tokens, certificados ou secrets.


## 11. Atualização do protótipo público — revisão 2, 22/12/2026

- Preservados os arquivos de mídia, playlists, identidade visual e demais seções da versão anterior.
- Hero, cards de salas, agendamento, FAQ, contador e metadados de preço atualizados.
- Tabela única em centavos usada no cálculo do agendamento, sinal, saldo, total das reservas confirmadas, cancelamento e falta.
- Política de Cancelamento com página própria e pop-up comparativo acessível pelo rodapé, FAQ, salas e formulário.
- Item 06 Extras na seção Por dentro do Bunker, com cerveja gelada à venda e restrição de consumo nas salas. FAQ atualizado com estacionamento pago nas proximidades.
- Control local registra pagamento simulado, confirmação, aceite, cancelamentos, retenção, devolução e cashback. Registros legados sem informação de pagamento são identificados; nenhum valor pago é presumido. O crédito é apenas registrado, não resgatado automaticamente.
- A versão anterior do Worker/D1 não foi alterada. Próxima etapa: testar o protótipo com o usuário, revisar arquitetura e migrar as regras de preço, estado financeiro, política e ledger de créditos para o backend. Pagamentos reais permanecem na última etapa.
## Ajuste visual final do site — 22/12/2026
- Corrigido o alinhamento vertical do indicador “02 — Salas de ensaio” na seção “Bunker em números”.
- Aplicado deslocamento óptico de 5px para cima somente ao primeiro número, preservando os outros indicadores e o restante do layout.
