# Mel — assistente virtual do Bunker BHZ

## Objetivo
Reduzir encaminhamentos desnecessários ao WhatsApp, respondendo dúvidas dentro do site com base apenas nas informações publicadas pelo Bunker BHZ.

## Interface
- O botão flutuante é exclusivamente circular e contém somente a fotografia da Mel. Não há texto ou chamada ao lado do botão.
- O chat só abre quando a pessoa clica no avatar.
- O painel usa a paleta escura e verde do site, balões de conversa, sugestões de perguntas e campo de digitação.
- A Mel mostra o indicador de três pontos por aproximadamente 2,35 segundos antes de cada resposta.

## Funcionamento
- Implementação determinística em JavaScript, sem inteligência artificial, API externa, serviço pago ou armazenamento de conversas.
- A base de respostas reúne FAQ, informações das salas e equipamentos, estrutura, localização, regras de convivência e Política de Cancelamento.
- Palavras-chave, sinônimos e frases acionam sugestões de perguntas enquanto o visitante digita.
- Ao escolher uma pergunta sugerida, a Mel exibe a resposta cadastrada.
- Quando não encontra resposta, a Mel orienta o visitante a tentar outro termo. Após duas consultas sem correspondência, libera o botão para falar com Christopher pelo WhatsApp.

## Escalonamento
Número: +55 31 97133-4288.
Mensagem pré-preenchida: “Olá, Christopher! Cheguei pelo atendimento da Mel, no site do Bunker BHZ. Tentei encontrar a resposta para minha dúvida por lá, mas ainda preciso de uma ajudinha. Pode me atender?”
O botão de WhatsApp não é exibido antes de duas tentativas sem resposta.

## Privacidade e limites
- A conversa fica somente em memória na página e não é enviada a servidor.
- A Mel não consulta disponibilidade de agenda nem executa reservas ou pagamentos.
- Quando uma informação não está cadastrada no conteúdo oficial, a Mel não inventa resposta.
- Os textos de preço, horário, equipamentos e cancelamento devem ser atualizados na base JavaScript quando o conteúdo oficial do site mudar.

## Arquivos
- `index.html`: interface, estilos, base determinística e lógica da Mel.
- `assets/mel-avatar.webp`: avatar circular com transparência fora do retrato.
- `assets/intro-bunker.mp4`: vídeo de abertura com a trilha substituída, preservando o vídeo original.
