<?php
declare(strict_types=1);
function workflow_schema(PDO $pdo): void {
    $pdo->exec("CREATE TABLE IF NOT EXISTS editorial_workflow (id TINYINT UNSIGNED PRIMARY KEY, started_at DATETIME NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $pdo->exec('INSERT IGNORE INTO editorial_workflow(id,started_at) VALUES(1,NULL)');
}
function workflow_start(PDO $pdo): ?string {
    $v=$pdo->query('SELECT started_at FROM editorial_workflow WHERE id=1')->fetchColumn(); return $v ? (string)$v : null;
}
function workflow_day(?string $start, ?DateTimeImmutable $now=null): int {
    if(!$start)return 0;
    $tz=new DateTimeZone('America/Sao_Paulo');
    $a=(new DateTimeImmutable($start,$tz))->setTime(0,0);
    $b=($now??new DateTimeImmutable('now',$tz))->setTimezone($tz)->setTime(0,0);
    return max(1,(int)$a->diff($b)->format('%r%a')+1);
}
function workflow_handle(PDO $pdo,string $action): bool {
    if(!in_array($action,['start_project','interview_notes'],true))return false;
    if(!is_admin()){http_response_code(403);exit('Acesso restrito.');}
    if($action==='start_project'){
        $stamp=(new DateTimeImmutable('now',new DateTimeZone('America/Sao_Paulo')))->format('Y-m-d H:i:s');
        $pdo->beginTransaction();
        try {
            $s=$pdo->prepare('UPDATE editorial_workflow SET started_at=? WHERE id=1 AND started_at IS NULL');$s->execute([$stamp]);
            if($s->rowCount()){$pdo->prepare('UPDATE project_state SET started_at=? WHERE id=1')->execute([substr($stamp,0,10)]);add_notice($pdo,'Projeto iniciado','A primeira etapa está aberta: briefing, organização e preparação do capítulo piloto.');flash('Projeto iniciado. O prazo de 20 semanas começa agora.');}
            else flash('O projeto já foi iniciado.');
            $pdo->commit();
        } catch(Throwable $e){$pdo->rollBack();throw $e;}
        header('Location: index.php?tab=planejamento#fase-1');return true;
    }
    $section=(string)($_POST['section']??'');$iv=workflow_interviews()[$section]??null;
    $phase=(int)($_POST['phase']??0);
    if($iv){
        $s=$pdo->prepare('INSERT INTO editorial_answers(answer_key,body) VALUES(?,?) ON DUPLICATE KEY UPDATE body=VALUES(body)');
        foreach($iv['questions'] as $i=>$q){if(isset($_POST['answers'][$i]))$s->execute([$section.'_'.$i,mb_substr((string)$_POST['answers'][$i],0,20000)]);}
        foreach(['preparation','extra_questions','extra_answers','followup'] as $k){if(isset($_POST[$k]))$s->execute([$section.'_'.$k,mb_substr((string)$_POST[$k],0,20000)]);}
        flash('Roteiro e anotações salvos.');
    }
    header('Location: index.php?tab='.($phase>=1&&$phase<=11?'planejamento#fase-'.$phase:'entrevistas#entrevista-'.$section));return true;
}
function workflow_interviews(): array {
    $a=editorial_interviews();$g=chapter_guides();
    $a['cap11']=['title'=>'Conversa complementar · Limites da superação','when'=>'Semana 15 · 20–40 min','purpose'=>'Capítulo 11','questions'=>array_merge($g[11]['questions'],['Em que situação a força individual não foi suficiente?','Que responsabilidades você atribui às instituições e à sociedade?','Que exemplo concreto podemos verificar?'])];
    $a['cap12']=['title'=>'Conversa de encerramento · A mulher que continua','when'=>'Semana 16 · 20–40 min','purpose'=>'Capítulo 12','questions'=>array_merge($g[12]['questions'],['Que alegria cotidiana representa sua vida hoje?','Qual cena real poderia encerrar o livro?','O que não quer que o leitor conclua sobre você?'])];
    return $a;
}
function workflow_guides(): array {return [
1=>['goal'=>'Formalizar e preparar a colaboração antes da primeira entrevista.','before'=>'Proposta aprovada; condições comerciais e instrumentos de direitos e confidencialidade a formalizar.','steps'=>['Combine horários, formato de encontros e canal de contato. Registre os limites de privacidade e a autorização de gravação, separadamente.','Peça apenas o acervo já disponível; explique a caixa de lembranças e faça um envio de teste com Rosy.','Crie na agenda compartilhada os encontros combinados; registre nomes de possíveis fontes e fatos que precisam ser confirmados.'],'output'=>'Briefing respondido, condições formalizadas, primeiros encontros combinados e acervo inicial organizado.','interviews'=>['briefing'],'chapters'=>[]],
2=>['goal'=>'Encontrar a cena verdadeira que abrirá o livro e reunir a matéria-prima inicial.','before'=>'Briefing, consentimento e temas restritos registrados.','steps'=>['Prepare perguntas adicionais antes de gravar. Procure uma situação concreta, com lugar, pessoas, ação e consequência.','Depois da conversa, associe o áudio ao capítulo 01, anote minutos relevantes e diferencie fala literal de lembrança aproximada.','Faça a conversa de infância prevista; guarde o material para o próximo lote sem redigir capítulos futuros.'],'output'=>'Cena de abertura escolhida, fontes e lacunas registradas; material suficiente para o piloto.','interviews'=>['piloto','infancia'],'chapters'=>[1]],
3=>['goal'=>'Definir a voz do livro com o piloto, antes de produzir qualquer outro capítulo.','before'=>'Cena real apurada e sumário aprovado como base.','steps'=>['Organize início, desenvolvimento e reflexão final. Redija preferencialmente em primeira pessoa, sem inventar diálogos.','Confira nomes, local, sequência e trechos sensíveis. Salve rascunho e só envie quando estiver pronto para leitura.','Combine devolutiva em até cinco dias úteis, consolide ajustes e espere Rosy aprovar o piloto.'],'output'=>'Capítulo 01 validado pela autora; padrão de escrita estabelecido.','interviews'=>['piloto'],'chapters'=>[1]],
4=>['goal'=>'Produzir o primeiro lote, preservando a identidade de Rosy antes e depois de 2013.','before'=>'Piloto aprovado.','steps'=>['Reaproveite a entrevista de infância e confira formação, carreira e relações.','Conduza a entrevista sobre 2013 e recuperação com possibilidade de interromper ou pular assuntos. Separe memória própria de relatos de terceiros.','Redija 02, 03 e 04; envie cada texto para leitura e feche individualmente após aprovação. Não avance ao lote seguinte antes das três aprovações.'],'output'=>'Capítulos 02–04 aprovados e fontes verificadas.','interviews'=>['infancia','recuperacao'],'chapters'=>[2,3,4]],
5=>['goal'=>'Transformar experiências cotidianas em narrativa sobre autonomia, fragilidade e acessibilidade.','before'=>'Capítulos 02–04 aprovados.','steps'=>['Prepare perguntas sobre situações específicas, acolhimento, adaptações e barreiras reais.','Separe exemplos de experiência pessoal de contexto coletivo; confira informações externas pertinentes.','Redija 05–07; valide passagens íntimas e obtenha aprovação individual dos três.'],'output'=>'Capítulos 05–07 aprovados.','interviews'=>['autonomia'],'chapters'=>[5,6,7]],
6=>['goal'=>'Integrar engenharia, aprendizados com outras pessoas e atuação pública.','before'=>'Capítulos 05–07 aprovados.','steps'=>['Confira currículo, períodos, cargos e registros profissionais. Não atribua automaticamente decisões de carreira ao acidente.','Ouça apenas fontes autorizadas e registre consentimentos; confira citações e evite exposição desnecessária.','Redija 08–10, sem propaganda institucional, e feche o lote após as três aprovações.'],'output'=>'Capítulos 08–10 aprovados.','interviews'=>['futuro'],'chapters'=>[8,9,10]],
7=>['goal'=>'Construir a reflexão sobre direitos e os limites da superação.','before'=>'Capítulos 08–10 aprovados.','steps'=>['Retome exemplos verificáveis de barreiras e responsabilidades coletivas.','Se houver lacunas, faça a conversa complementar. Evite receitas prontas ou generalizações.','Envie capítulo 11 à autora e aguarde validação antes do último capítulo.'],'output'=>'Capítulo 11 aprovado.','interviews'=>['cap11'],'chapters'=>[11]],
8=>['goal'=>'Encerrar o livro com Rosy inteira, em movimento, sem reduzi-la ao acidente.','before'=>'Capítulo 11 aprovado.','steps'=>['Converse sobre vida atual, afetos, alegrias e planos, respeitando limites.','Escolha uma cena ou reflexão real para o encerramento; revise a relação com a abertura.','Envie o capítulo 12 separadamente e aguarde aprovação.'],'output'=>'Capítulo 12 aprovado; primeira versão integral pronta.','interviews'=>['cap12'],'chapters'=>[12]],
9=>['goal'=>'Consolidar a versão integral para autorização da autora.','before'=>'Doze capítulos aprovados.','steps'=>['Reúna os textos aprovados na ordem definitiva; revise continuidade, repetições, cronologia e referências.','Confira autorizações, falas, fatos, trechos sensíveis e pendências.','Disponibilize a versão integral no acervo e registre a aprovação expressa de Rosy antes da revisão externa.'],'output'=>'Manuscrito integral autorizado pela autora.','interviews'=>[],'chapters'=>[]],
10=>['goal'=>'Realizar revisão linguística independente sem substituir a voz autoral.','before'=>'Aprovação integral registrada e contratação do revisor definida.','steps'=>['Envie ao revisor apenas o texto autorizado, com confidencialidade e prazo de uma a duas semanas.','Organize os apontamentos em documento único; analise clareza, gramática, coerência e fluidez.','Submeta mudanças de sentido e passagens sensíveis a Rosy e registre o que foi aceito.'],'output'=>'Revisão independente recebida e apontamentos avaliados.','interviews'=>[],'chapters'=>[]],
11=>['goal'=>'Entregar o manuscrito final e encerrar a produção editorial.','before'=>'Revisão externa analisada e mudanças de sentido validadas.','steps'=>['Confirme título, créditos e autorização final da autora.','Disponibilize Word editável, PDF de leitura e orientações de próximos passos. Capa, diagramação, impressão e distribuição não entram automaticamente no escopo.','Faça backup do acervo e registre a entrega.'],'output'=>'Arquivos finais entregues e encerramento registrado.','interviews'=>[],'chapters'=>[]]];}
function workflow_due(array $p,array $t): int {
    $offset=($p['start']-1)*7;
    $days=['b1'=>2,'b2'=>3,'b3'=>5,'b4'=>5,'b5'=>7,'p1'=>7,'p2'=>7,'p3'=>14,'p4'=>14,'p5'=>7,'p6'=>7,'p7'=>7,'p8'=>14,'l1a'=>7,'l1b'=>7,'l1c'=>14,'l1d'=>21,'l2a'=>7,'l2b'=>7,'l2c'=>14,'l2d'=>21,'l3a'=>7,'l3b'=>7,'l3c'=>14,'l3d'=>21,'c11a'=>3,'c11b'=>7,'c12a'=>3,'c12b'=>7,'r1'=>2,'r2'=>7,'r3'=>7,'r4'=>14,'f1'=>3,'f2'=>7];
    return $offset+($days[$t[0]]??(($p['end']-$p['start']+1)*7));
}
function workflow_task_status(array $p,array $t,array $done,int $day): string {
    if(in_array($t[0],$done,true))return 'done';
    if($day===0)return 'pending';
    if($day>workflow_due($p,$t))return 'late';
    if($day<($p['start']-1)*7+1)return 'pending';
    return 'active';
}
function workflow_approval_gate(int $phase,array $approvedNos): bool {
    $req=[3=>[1],4=>[2,3,4],5=>[5,6,7],6=>[8,9,10],7=>[11],8=>[12],9=>range(1,12),10=>range(1,12),11=>range(1,12)];
    return !array_diff($req[$phase]??[],$approvedNos);
}
function workflow_phase_status(int $i,array $p,array $done,int $day,array $approvedNos): string {
    $all=true;foreach($p['tasks'] as $t)if(!in_array($t[0],$done,true))$all=false;
    if($all&&workflow_approval_gate($i,$approvedNos))return 'done';
    if($day===0)return 'pending';
    if($day>$p['end']*7)return 'late';
    if($day<($p['start']-1)*7+1)return 'pending';
    return 'active';
}
function workflow_status_label(string $s): string {return ['done'=>'Concluída','late'=>'Atrasada','active'=>'Em andamento','pending'=>'Pendente'][$s]??'Pendente';}
function workflow_badge(string $s): string {return '<span class="wf-status wf-'.$s.'">'.e(workflow_status_label($s)).'</span>';}
function workflow_timeline(array $plan,array $done,int $day,array $approvedNos): void {
    echo '<div class="wf-legend">'.workflow_badge('pending').workflow_badge('active').workflow_badge('done').workflow_badge('late').'</div><div class="timeline">';
    foreach($plan as $j=>$p){$i=$j+1;$n=count(array_filter($p['tasks'],fn($t)=>in_array($t[0],$done,true)));$total=count($p['tasks']);$s=workflow_phase_status($i,$p,$done,$day,$approvedNos);echo '<article class="milestone wf-milestone wf-border-'.$s.'"><div class="milestone-week">'.e($p['weeks']).'</div><div><h3>'.e($p['name']).'</h3><p>'.e($p['deliverable']).'</p><div class="track"><i style="width:'.round(100*$n/$total).'%"></i></div><p class="wf-count">'.$n.'/'.$total.' atividades'.($n===$total&&!workflow_approval_gate($i,$approvedNos)?' · Falta aprovação autoral':'').'</p>'.(is_admin()?'<a class="wf-link" href="?tab=planejamento#fase-'.$i.'">Abrir guia e checklist</a>':'').'</div>'.workflow_badge($s).'</article>';}
    echo '</div>';
}
function workflow_interview_form(string $id,array $iv,array $notes,int $phase=0): void { ?>
<details class="wf-interview" id="entrevista-<?=e($id)?><?=$phase?'-fase-'.$phase:''?>" <?=$phase===1?'open':''?>><summary><?=e($iv['title'])?> <span><?=e($iv['when'])?></span></summary><form method="post"><?php hidden_action('interview_notes'); ?><input type="hidden" name="section" value="<?=e($id)?>"><input type="hidden" name="phase" value="<?=$phase?>"><p><?=e($iv['purpose'])?></p><label>Preparação antes da conversa<textarea name="preparation" rows="3" placeholder="O que preciso confirmar? Que documentos devo levar? Quais limites respeitar?"><?=e($notes[$id.'_preparation']??'')?></textarea></label><label>Minhas perguntas adicionais<textarea name="extra_questions" rows="4" placeholder="Escreva aqui suas próprias perguntas antes do encontro."><?=e($notes[$id.'_extra_questions']??'')?></textarea></label><h3>Perguntas-chave e respostas</h3><?php foreach($iv['questions'] as $k=>$q): ?><label><?=($k+1)?>. <?=e($q)?><textarea name="answers[<?=$k?>]" rows="3" placeholder="Anotações, respostas ou pontos a confirmar..."><?=e($notes[$id.'_'.$k]??'')?></textarea></label><?php endforeach; ?><label>Respostas às minhas perguntas adicionais<textarea name="extra_answers" rows="3"><?=e($notes[$id.'_extra_answers']??'')?></textarea></label><label>Pendências e encaminhamentos após o encontro<textarea name="followup" rows="3"><?=e($notes[$id.'_followup']??'')?></textarea></label><button class="gold">Salvar roteiro e respostas</button> <a class="button outline dark" href="?tab=acervo#enviar">Anexar gravação</a></form></details>
<?php }
function workflow_calendar(): void { ?>
<section class="panel wf-calendar" id="agenda-compartilhada"><div class="section-title"><div><p class="kicker">Entrevistas e reuniões</p><h2>Nossa agenda.</h2></div><a class="button gold" href="https://calendar.google.com/calendar/u/0/r" target="_blank" rel="noopener noreferrer">Abrir / editar no Google Agenda</a></div><p>Os compromissos são atualizados na agenda compartilhada. Para editar, abra o Google Agenda com a conta autorizada. A visualização abaixo depende da sessão e das permissões do Google.</p><iframe title="Agenda compartilhada do projeto editorial" src="https://calendar.google.com/calendar/embed?src=8a4366cc935351e376189bc537deea91232a5d9334fd35e669e6828cbb458315%40group.calendar.google.com&amp;ctz=America%2FSao_Paulo&amp;mode=AGENDA&amp;showPrint=0&amp;showCalendars=0" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" style="border:0;width:100%;height:620px" ></iframe></section>
<?php }
