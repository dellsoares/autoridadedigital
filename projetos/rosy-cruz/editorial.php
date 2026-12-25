<?php
declare(strict_types=1);
function editorial_schema(PDO $pdo): void {
 $pdo->exec('CREATE TABLE IF NOT EXISTS editorial_checks (task_key VARCHAR(64) PRIMARY KEY, completed TINYINT NOT NULL DEFAULT 0, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
 $pdo->exec('CREATE TABLE IF NOT EXISTS editorial_answers (answer_key VARCHAR(64) PRIMARY KEY, body MEDIUMTEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
 $pdo->exec('CREATE TABLE IF NOT EXISTS editorial_material_notes (material_id BIGINT UNSIGNED PRIMARY KEY, note TEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
 $pdo->exec('CREATE TABLE IF NOT EXISTS editorial_versions (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, chapter_id INT UNSIGNED NOT NULL, body MEDIUMTEXT NOT NULL, created_at DATETIME NOT NULL, INDEX(chapter_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
}
function editable_chapter(PDO $pdo,int $id): ?int {
 if(!$id)return null; foreach(current_chapters($pdo) as $c) if((int)$c['id']===$id&&$c['status']!=='approved')return $id; return null;
}
function editorial_week(PDO $pdo): int {
 $start=$pdo->query('SELECT started_at FROM project_state WHERE id=1')->fetchColumn(); return $start?max(1,(int)floor((time()-strtotime($start))/604800)+1):1;
}
function editorial_plan(): array {
 return [
 ['weeks'=>'Semana 1','start'=>1,'end'=>1,'name'=>'Preparar o projeto','deliverable'=>'Briefing e condições de trabalho alinhados.','tasks'=>[
 ['b1','Formalizar a contratação','Registrar autoria, créditos, confidencialidade, direitos e condições já acordadas; não rediscutir a proposta.','Dias 1–2'],
 ['b2','Realizar reunião de abertura','Usar o roteiro Briefing na aba Entrevistas. Combinar disponibilidade, limites e consentimentos.','Dias 1–3'],
 ['b3','Organizar o acervo inicial','Pedir fotos, documentos e registros existentes; orientar Rosy a enviar pelo portal.','Dias 2–5'],
 ['b4','Agendar os encontros','Definir cinco blocos de conversa, de 60–90 minutos, com intervalos e flexibilidade.','Dias 3–5'],
 ['b5','Definir linha do tempo preliminar','Registrar fatos a conferir, pessoas autorizadas e temas restritos.','Dias 4–7']]],
 ['weeks'=>'Semanas 2–3','start'=>2,'end'=>3,'name'=>'Escutar e apurar o capítulo piloto','deliverable'=>'Cena real escolhida, entrevista e elementos narrativos.','tasks'=>[
 ['p1','Entrevistar Rosy sobre a cena de abertura','Usar o roteiro Piloto; procurar situação recente, concreta e significativa.','Semana 2'],
 ['p2','Separar as primeiras evidências','Guardar áudio, transcrição, fotografias e registros permitidos; conferir local, circunstâncias e falas.','Semana 2'],
 ['p3','Entrevistar sobre infância e trajetória','Encontro 2: reunir memórias que serão utilizadas nas próximas etapas, sem começar a redigir os outros capítulos.','Semana 3'],
 ['p4','Organizar referências e lacunas','Distinguir lembranças, fatos confirmados e informações a verificar.','Semana 3']]],
 ['weeks'=>'Semanas 4–5','start'=>4,'end'=>5,'name'=>'Escrever e validar o piloto','deliverable'=>'Capítulo 01 aprovado; voz e estilo definidos.','tasks'=>[
 ['p5','Construir a cena inicial','Montar sequência narrativa a partir dos elementos apurados, sem inventar diálogos ou pensamentos.','Semana 4'],
 ['p6','Redigir o capítulo 01','Trabalhar primeira pessoa, intimidade e precisão; preservar Rosy como protagonista.','Semana 4'],
 ['p7','Enviar o piloto para leitura','Disponibilizar rascunho na aba Capítulos e solicitar devolutiva em até cinco dias úteis.','Semana 4'],
 ['p8','Ajustar e validar','Consolidar as observações; confirmar os limites sensíveis e aguardar a aprovação de Rosy.','Semana 5']]],
 ['weeks'=>'Semanas 6–8','start'=>6,'end'=>8,'name'=>'Primeiro lote · 02 a 04','deliverable'=>'Três capítulos aprovados antes de avançar.','tasks'=>[
 ['l1a','Apurar infância e trajetória','Organizar as memórias da entrevista 2 e confirmar formação, família e carreira.','Semana 6'],
 ['l1b','Entrevistar sobre 2013 e recuperação','Encontro 3; confirmar fatos com documentos e depoentes autorizados.','Semana 6'],
 ['l1c','Redigir capítulos 02, 03 e 04','Um capítulo por vez; conferir a cronologia e tratar o acidente sem exploração.','Semanas 6–7'],
 ['l1d','Validar os três capítulos','Entregar cada texto, recolher comentários, ajustar e aguardar a aprovação dos três.','Semana 8']]],
 ['weeks'=>'Semanas 9–11','start'=>9,'end'=>11,'name'=>'Segundo lote · 05 a 07','deliverable'=>'Cotidiano, fragilidade e acessibilidade validados.','tasks'=>[
 ['l2a','Entrevistar sobre autonomia e cotidiano','Encontro 4: adaptação, acolhimento, dias difíceis e barreiras reais.','Semana 9'],
 ['l2b','Apurar exemplos e referências','Verificar cenas, registrar obstáculos e pesquisar contexto de acessibilidade quando pertinente.','Semana 9'],
 ['l2c','Redigir capítulos 05, 06 e 07','Diferenciar experiência pessoal e contexto coletivo; preservar passagens íntimas.','Semanas 9–10'],
 ['l2d','Validar os três capítulos','Consolidar devolutivas e obter aprovação individual.','Semana 11']]],
 ['weeks'=>'Semanas 12–14','start'=>12,'end'=>14,'name'=>'Terceiro lote · 08 a 10','deliverable'=>'Engenharia, encontros e vida pública validados.','tasks'=>[
 ['l3a','Entrevistar sobre carreira, pessoas e futuro','Encontro 5; confirmar dados profissionais e públicos sem pressupor relações causais.','Semana 12'],
 ['l3b','Ouvir fontes complementares','Contatar apenas depoentes autorizados e conferir registros pertinentes.','Semana 12'],
 ['l3c','Redigir capítulos 08, 09 e 10','Apurar formação, vivências, aprendizados e gestão pública sem propaganda.','Semanas 12–13'],
 ['l3d','Validar os três capítulos','Ajustar fatos, falas e passagens sensíveis; obter aprovação individual.','Semana 14']]],
 ['weeks'=>'Semana 15','start'=>15,'end'=>15,'name'=>'Capítulo 11 · preparação do encerramento','deliverable'=>'Reflexão sobre limites da superação aprovada.','tasks'=>[
 ['c11a','Redigir capítulo 11','Reunir exemplos de direitos, responsabilidades coletivas e limites da força individual.','Dias 1–3 da etapa'],
 ['c11b','Validar capítulo 11','Conferir tom e sentido com Rosy antes de abrir o último capítulo.','Dias 4–7 da etapa']]],
 ['weeks'=>'Semana 16','start'=>16,'end'=>16,'name'=>'Capítulo 12 · encerramento','deliverable'=>'Último capítulo aprovado separadamente.','tasks'=>[
 ['c12a','Redigir o encerramento','Retomar vida atual, afetos, desejos e projetos; escolher uma cena ou reflexão real.','Dias 1–3 da etapa'],
 ['c12b','Validar capítulo 12','Conferir com Rosy o final aberto, sem impor moral ou obrigação de inspirar.','Dias 4–7 da etapa']]],
 ['weeks'=>'Semana 17','start'=>17,'end'=>17,'name'=>'Leitura integral da autora','deliverable'=>'Manuscrito consolidado autorizado para revisão externa.','tasks'=>[
 ['r1','Consolidar os capítulos aprovados','Conferir continuidade, repetições, fatos, autorizações e pendências.','Dias 1–2 da etapa'],
 ['r2','Obter aprovação integral','Apresentar versão completa a Rosy antes do envio ao revisor.','Dias 3–7 da etapa']]],
 ['weeks'=>'Semanas 18–19','start'=>18,'end'=>19,'name'=>'Revisão externa independente','deliverable'=>'Manuscrito revisado e apontamentos analisados.','tasks'=>[
 ['r3','Encaminhar ao revisor','Entregar somente a versão autorizada, sob confidencialidade.','Semana 18'],
 ['r4','Analisar apontamentos','Conferir gramática, clareza e fluidez; devolver a Rosy alterações de sentido ou sensíveis.','Semana 19']]],
 ['weeks'=>'Semana 20','start'=>20,'end'=>20,'name'=>'Fechamento e entrega','deliverable'=>'Word, PDF e orientações de publicação.','tasks'=>[
 ['f1','Validar versão consolidada','Confirmar título, créditos, autorizações e ajustes finais.','Dias 1–3 da etapa'],
 ['f2','Entregar e arquivar','Disponibilizar Word e PDF, checklist de publicação e backup do acervo.','Dias 4–7 da etapa']]]
 ];
}
function next_task(array $plan,array $done): ?array {foreach($plan as $p)foreach($p['tasks'] as $t)if(!in_array($t[0],$done,true))return ['label'=>$t[1],'description'=>$t[2],'due'=>$p['weeks'].' · '.$t[3]];return null;}
function render_timeline(array $plan,array $done,int $week): void {echo '<div class="timeline">';foreach($plan as $p){$n=count(array_filter($p['tasks'],fn($t)=>in_array($t[0],$done,true)));$total=count($p['tasks']);$state=$n===$total?'Concluída':($week>$p['end']?'Pendente':($week>=$p['start']?'Em andamento':'Prevista'));$class=$n===$total?'complete':($week>$p['end']?'overdue':($week>=$p['start']?'current':''));echo '<article class="milestone '.e($class).'"><div class="milestone-week">'.e($p['weeks']).'</div><div><h3>'.e($p['name']).'</h3><p>'.e($p['deliverable']).'</p><div class="track"><i style="width:'.round(100*$n/$total).'%"></i></div></div><span class="tag">'.e($state).'</span></article>';}echo '</div>';}
function chapter_guides(): array {return [
1=>['materials'=>['Uma cena cotidiana recente, realmente vivida.','Áudio com descrição da situação, local e pessoas presentes.','Foto ou registro, se houver; confirmar detalhes e autorização.','Reflexão sobre o que mudou na percepção.'],'questions'=>['Conte uma situação comum que hoje você percebe de forma diferente.','Onde estava, o que pretendia fazer e o que aconteceu?','Quem estava presente e o que realmente foi dito?','O que você sentiu naquele momento e depois?','O que essa cena revela sobre você hoje?']],
2=>['materials'=>['Memórias e fotos da infância, juventude e família.','Formação, sonhos, vínculos e início da carreira.'],'questions'=>['Como você era na infância?','Quem marcou sua formação?','Quais sonhos e escolhas definiram sua trajetória?']],
3=>['materials'=>['Relato próprio separado dos relatos recebidos depois.','Registros autorizados e depoentes que acompanharam o período.'],'questions'=>['O que você lembra diretamente?','O que soube por outras pessoas?','Quais detalhes prefere não publicar?']],
4=>['materials'=>['Etapas da reabilitação e retorno para casa.','Pessoas de apoio e registros autorizados.'],'questions'=>['Como foi voltar para casa?','Que mudanças exigiram mais adaptação?','Quando percebeu que recuperava autonomia?']],
5=>['materials'=>['Relatos de atividades, deslocamentos e adaptação à prótese.','Exemplos de conquistas discretas e dificuldades.'],'questions'=>['O que precisou reaprender?','O que exige planejamento até hoje?','Que momento cotidiano gostaria de contar?']],
6=>['materials'=>['Reflexões que Rosy autorize sobre expectativas e fragilidade.','Exemplos concretos de acolhimento e cobranças.'],'questions'=>['Já se sentiu pressionada a estar bem?','Como prefere ser acolhida nos dias difíceis?']],
7=>['materials'=>['Exemplos reais em espaços urbanos e estabelecimentos.','Fotos e informações verificáveis sobre barreiras.'],'questions'=>['Qual obstáculo mais surpreendeu você?','Que mudança faria diferença?']],
8=>['materials'=>['Currículo, diplomas, registros de carreira e mestrado.','Exemplos de projetos e experiências profissionais.'],'questions'=>['O que a engenharia lhe ensinou?','Em que sua vivência dialoga ou diverge da teoria?']],
9=>['materials'=>['Nomes de pessoas que Rosy deseja ouvir.','Depoimentos consentidos e validados.'],'questions'=>['Quem mudou sua forma de pensar?','Que equívoco teve de rever?']],
10=>['materials'=>['Histórico profissional e registros públicos verificáveis.','Experiências de gestão que possam ser publicadas.'],'questions'=>['Como chegou à gestão pública?','Que situação do trabalho a marcou?','O que aprendeu sobre transformar demandas em políticas?']],
11=>['materials'=>['Exemplos de direitos e barreiras coletivas.','Reflexões e referências de contexto verificadas.'],'questions'=>['O que deveria ter sido um direito garantido?','Qual mudança deseja ver no mundo?']],
12=>['materials'=>['Memórias atuais, alegrias, afetos e projetos.','Cena ou reflexão verdadeira de encerramento.'],'questions'=>['Quem é Rosy além das definições que recebe?','O que ainda deseja construir?','Que sensação deseja deixar ao leitor?']]];}
function editorial_interviews(): array { $g=chapter_guides();return [
'briefing'=>['title'=>'Reunião de abertura · briefing','when'=>'Semana 1 · 30–45 min','purpose'=>'Combinar como trabalharemos','questions'=>['Quais dias e horários são melhores para os encontros?','Prefere presencial, vídeo ou ambos?','Autoriza a gravação e transcrição para fins editoriais?','Que fotos, áudios e documentos já possui?','Quais assuntos, pessoas ou episódios prefere não abordar?','Quem sugere ouvir e por quê? Podemos entrar em contato?','Prefere ler os textos no portal ou em documentos editáveis?','Há materiais confidenciais que não devem circular nem entrar no texto?','Podemos conferir os principais marcos biográficos juntos?','Prefere contribuir entre encontros ou durante nossas conversas?','O que espera sentir e transmitir ao concluir este livro?']],
'piloto'=>['title'=>'Encontro 1 · A cena de abertura','when'=>'Semana 2 · 60–90 min','purpose'=>'Capítulo piloto','questions'=>array_merge($g[1]['questions'],['Há outra situação que traduza melhor essa percepção?','Que detalhes podemos confirmar por foto, documento ou alguém que estava presente?','O que gostaria de manter reservado?'])],
'infancia'=>['title'=>'Encontro 2 · A vida antes de 2013','when'=>'Semana 3 · 60–90 min','purpose'=>'Memórias para o capítulo 02','questions'=>array_merge($g[2]['questions'],['Como era sua relação com a família e os amigos?','Como escolheu a engenharia e começou a trabalhar?','Que fotografias e lembranças podem nos ajudar a reconstituir essa fase?'])],
'recuperacao'=>['title'=>'Encontro 3 · Setembro de 2013 e o retorno','when'=>'Semana 6 · 60–90 min','purpose'=>'Capítulos 03 e 04','questions'=>array_merge($g[3]['questions'],$g[4]['questions'],['Quem pode confirmar os acontecimentos que você não presenciou?','Quais registros autoriza consultar?'])],
'autonomia'=>['title'=>'Encontro 4 · Autonomia, fragilidade e cidade','when'=>'Semana 9 · 60–90 min','purpose'=>'Capítulos 05 a 07','questions'=>array_merge($g[5]['questions'],$g[6]['questions'],$g[7]['questions'])],
'futuro'=>['title'=>'Encontro 5 · Engenharia, outras vozes e futuro','when'=>'Semana 12 · 60–90 min','purpose'=>'Capítulos 08 a 12','questions'=>array_merge($g[8]['questions'],$g[9]['questions'],$g[10]['questions'],$g[11]['questions'],$g[12]['questions'])]
 ];}
function editorial_post(PDO $pdo,string $action): bool {
 if(!in_array($action,['task','answers','organize'],true))return false;
 if(!is_admin()){http_response_code(403);exit('Acesso restrito.');}
 if($action==='task') { $key=(string)($_POST['key']??'');$allowed=[];foreach(editorial_plan() as $p)foreach($p['tasks'] as $t)$allowed[]=$t[0];if(in_array($key,$allowed,true)){$v=($_POST['value']??'')==='1'?1:0;$pdo->prepare('INSERT INTO editorial_checks(task_key,completed) VALUES(?,?) ON DUPLICATE KEY UPDATE completed=VALUES(completed)')->execute([$key,$v]);flash('Planejamento atualizado.');}header('Location: index.php?tab=planejamento#fase-'.max(1,min(11,(int)($_POST['phase']??1))));return true; }
 if($action==='answers') {$section=(string)($_POST['section']??'');$iv=editorial_interviews()[$section]??null;if($iv){$stmt=$pdo->prepare('INSERT INTO editorial_answers(answer_key,body) VALUES(?,?) ON DUPLICATE KEY UPDATE body=VALUES(body)');foreach($iv['questions'] as $i=>$q){$stmt->execute([$section.'_'.$i,mb_substr((string)($_POST['answers'][$i]??''),0,20000)]);}flash('Respostas salvas.');}header('Location: index.php?tab=entrevistas');return true;}
 if($action==='organize') {$id=(int)($_POST['id']??0);$ch=(int)($_POST['chapter_id']??0);$st=$pdo->prepare('SELECT id FROM materials WHERE id=?');$st->execute([$id]);if(!$st->fetchColumn()){http_response_code(404);exit('Material não encontrado.');}if($ch){$st=$pdo->prepare('SELECT id FROM chapters WHERE id=?');$st->execute([$ch]);if(!$st->fetchColumn())$ch=0;}$pdo->prepare('UPDATE materials SET chapter_id=? WHERE id=?')->execute([$ch?:null,$id]);$pdo->prepare('INSERT INTO editorial_material_notes(material_id,note) VALUES(?,?) ON DUPLICATE KEY UPDATE note=VALUES(note)')->execute([$id,mb_substr(trim((string)($_POST['note']??'')),0,4000)]);flash('Material organizado.');header('Location: index.php?tab=acervo');return true;}
 return false;
}
