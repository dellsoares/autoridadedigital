<?php
declare(strict_types=1);
require_once __DIR__.'/includes_app.php';
require_once __DIR__.'/editorial.php';
require_once __DIR__.'/workflow.php';
header('Cache-Control: private, no-store, max-age=0');
header('X-Robots-Tag: noindex, nofollow, noarchive');

$action=$_GET['action']??'dashboard';
if (current_user()) { editorial_schema($pdo); workflow_schema($pdo); }

if ($action==='download') {
    require_login();
    $id=(int)($_GET['id']??0);
    $st=$pdo->prepare('SELECT * FROM materials WHERE id=?'); $st->execute([$id]); $m=$st->fetch();
    if (!$m) { http_response_code(404); exit('Arquivo não encontrado.'); }
    $path=dirname(__DIR__, 3).'/rosy-cruz-private/uploads/'.$m['stored_name'];
    if (!is_file($path)) { http_response_code(404); exit('Arquivo indisponível.'); }
    $ext=strtolower(pathinfo($m['original_name'],PATHINFO_EXTENSION));
    $inline=in_array($ext,['jpg','jpeg','png','webp','gif','mp3','m4a','ogg','opus','wav','aac','pdf'],true);
    header('X-Content-Type-Options: nosniff');
    
    $safeTypes=['jpg'=>'image/jpeg','jpeg'=>'image/jpeg','png'=>'image/png','webp'=>'image/webp','gif'=>'image/gif','mp3'=>'audio/mpeg','m4a'=>'audio/mp4','ogg'=>'audio/ogg','oga'=>'audio/ogg','opus'=>'audio/ogg','wav'=>'audio/wav','aac'=>'audio/aac'];
    $inline=isset($safeTypes[$ext]);
    header('Content-Type: '.($safeTypes[$ext]??'application/octet-stream'));
    header("Content-Security-Policy: default-src 'none'");
    header('Content-Length: '.filesize($path));
    header('Content-Disposition: '.($inline?'inline':'attachment').'; filename="'.rawurlencode($m['original_name']).'"');
    readfile($path); exit;
}

if ($_SERVER['REQUEST_METHOD']==='POST') {
    verify_csrf();
    $postAction=$_POST['do']??'';
    if ($postAction==='login') {
        $email=strtolower(trim($_POST['email']??'')); $password=$_POST['password']??'';
        $st=$pdo->prepare('SELECT id,name,email,password_hash,role FROM users WHERE email=?'); $st->execute([$email]); $u=$st->fetch();
        if ($u && password_verify($password,$u['password_hash'])) {
            session_regenerate_id(true); unset($u['password_hash']); $_SESSION['user']=$u;
            header('Location: index.php'); exit;
        }
        flash('E-mail ou senha incorretos.','error'); header('Location: index.php'); exit;
    }
    require_login();
    if ($postAction==='logout') { $_SESSION=[]; session_destroy(); header('Location: index.php'); exit; }

    if (workflow_handle($pdo,$postAction)) exit;
    if (in_array($postAction,['save_draft','approve','request_changes'],true) && !workflow_start($pdo)) { flash('Inicie o projeto antes de começar a redação e validação.','error'); header('Location: index.php?tab=inicio'); exit; }
    if (editorial_post($pdo,$postAction)) exit;
    if ($postAction==='upload') {
        if (!isset($_FILES['material']) || $_FILES['material']['error']!==UPLOAD_ERR_OK) {
            flash('Não foi possível receber o arquivo. Confira o tamanho permitido pela hospedagem.','error');
            header('Location: index.php?tab=acervo'); exit;
        }
        $file=$_FILES['material']; $original=safe_original_name($file['name']);
        $ext=strtolower(pathinfo($original,PATHINFO_EXTENSION));
        $allowed=['pdf','doc','docx','odt','rtf','txt','jpg','jpeg','png','webp','gif','heic','mp3','m4a','ogg','oga','opus','wav','aac','mp4','mov','amr','3gp','webm','heif','jpeg'];
        if (!in_array($ext,$allowed,true) || $file['size']>MAX_UPLOAD_BYTES) {
            flash('Formato não permitido ou arquivo maior que 100 MB.','error'); header('Location: index.php?tab=acervo'); exit;
        }
        $finfo=new finfo(FILEINFO_MIME_TYPE); $mime=$finfo->file($file['tmp_name']) ?: 'application/octet-stream';
        $chapterId=editable_chapter($pdo,(int)($_POST['chapter_id']??0));
        $stored=bin2hex(random_bytes(20)).'.'.$ext;
        $dest=dirname(__DIR__, 3).'/rosy-cruz-private/uploads/'.$stored;
        if (!move_uploaded_file($file['tmp_name'],$dest)) {
            flash('Não foi possível salvar o arquivo. Verifique as permissões da área privada de arquivos.','error');
            header('Location: index.php?tab=acervo'); exit;
        }
        $st=$pdo->prepare('INSERT INTO materials(user_id,chapter_id,original_name,stored_name,mime_type,size_bytes,created_at) VALUES(?,?,?,?,?,?,NOW())');
        $st->execute([current_user()['id'],$chapterId,$original,$stored,$mime,(int)$file['size']]);
        $materialId=(int)$pdo->lastInsertId();
        $pdo->prepare('INSERT INTO editorial_material_notes(material_id,note) VALUES(?,?)')->execute([$materialId,mb_substr(trim($_POST['note']??''),0,4000)]);
        add_notice($pdo,'Novo material recebido',current_user()['name'].' enviou '.$original.'.');
        flash('Material enviado com sucesso. Obrigado por compartilhar!');
        header('Location: index.php?tab=acervo'); exit;
    }

    if ($postAction==='comment') {
        $chapterId=(int)($_POST['chapter_id']??0); $body=trim($_POST['body']??'');
        $st=$pdo->prepare('SELECT chapter_no,status FROM chapters WHERE id=?'); $st->execute([$chapterId]); $ch=$st->fetch(); $no=(int)($ch['chapter_no']??0);
        $stage=stage_map()[current_stage($pdo)]??null;
        if ($body!=='' && $ch && $ch['status']!=='approved' && $stage && in_array($no,$stage['chapters'],true)) {
            $st=$pdo->prepare('INSERT INTO comments(user_id,chapter_id,body,created_at) VALUES(?,?,?,NOW())');
            $st->execute([current_user()['id'],$chapterId,mb_substr($body,0,5000)]);
            flash('Observação registrada.');
        } else flash('Não foi possível registrar a observação.','error');
        header('Location: index.php?tab=capitulos'); exit;
    }

    if ($postAction==='save_draft' && is_admin()) {
        $chapterId=(int)($_POST['chapter_id']??0); $draft=trim($_POST['draft_text']??'');
        $st=$pdo->prepare('SELECT chapter_no,status FROM chapters WHERE id=?'); $st->execute([$chapterId]); $ch=$st->fetch(); $no=(int)($ch['chapter_no']??0);
        $stage=stage_map()[current_stage($pdo)]??null;
        if ($draft!=='' && $ch && $ch['status']!=='approved' && $stage && in_array($no,$stage['chapters'],true)) {
            $st=$pdo->prepare('UPDATE chapters SET draft_text=?,updated_at=NOW(),status=? WHERE id=?');
            $send=($_POST['publish']??'')==='yes';
            $pdo->prepare('INSERT INTO editorial_versions(chapter_id,body,created_at) VALUES(?,?,NOW())')->execute([$chapterId,mb_substr($draft,0,150000)]);
            $st->execute([mb_substr($draft,0,150000),$send?'awaiting_author':'in_progress',$chapterId]);
            if($send) add_notice($pdo,'Novo rascunho disponível','Wendell disponibilizou uma versão para leitura.');
            flash($send?'Rascunho enviado para leitura.':'Rascunho salvo para continuar depois.');
        } else flash('Capítulo fora da etapa atual.','error');
        header('Location: index.php?tab=capitulos'); exit;
    }

    if ($postAction==='request_changes' && !is_admin()) {
        $chapterId=(int)($_POST['chapter_id']??0);
        $st=$pdo->prepare('SELECT chapter_no,status FROM chapters WHERE id=?'); $st->execute([$chapterId]); $ch=$st->fetch();
        if ($ch && $ch['status']==='awaiting_author' && editable_chapter($pdo,$chapterId)) {
            $pdo->prepare("UPDATE chapters SET status='in_progress' WHERE id=?")->execute([$chapterId]);
            $body=trim($_POST['body']??'');
            if ($body!=='') $pdo->prepare('INSERT INTO comments(user_id,chapter_id,body,created_at) VALUES(?,?,?,NOW())')->execute([current_user()['id'],$chapterId,mb_substr($body,0,5000)]);
            flash('Capítulo devolvido para ajustes. Suas observações foram registradas.');
        }
        header('Location: index.php?tab=capitulos'); exit;
    }

    if ($postAction==='approve' && !is_admin()) {
        $chapterId=(int)($_POST['chapter_id']??0);
        $st=$pdo->prepare('SELECT chapter_no,title,status,draft_text FROM chapters WHERE id=?'); $st->execute([$chapterId]); $ch=$st->fetch();
        $stage=stage_map()[current_stage($pdo)]??null;
        if ($ch && $ch['status']==='awaiting_author' && trim((string)$ch['draft_text'])!=='' && $stage && in_array((int)$ch['chapter_no'],$stage['chapters'],true)) {
            $pdo->prepare("UPDATE chapters SET status='approved' WHERE id=?")->execute([$chapterId]);
            $remaining=$pdo->prepare("SELECT COUNT(*) FROM chapters WHERE chapter_no IN (".implode(',',array_map('intval',$stage['chapters'])).") AND status<>'approved'");
            $remaining->execute(); $left=(int)$remaining->fetchColumn();
            if ($left===0) {
                $next=current_stage($pdo)+1;
                $pdo->prepare('UPDATE project_state SET current_stage=? WHERE id=1')->execute([$next]);
                $nextStage=stage_map()[$next]??null;
                if ($nextStage) {
                    $ids=$nextStage['chapters']; $marks=implode(',',array_fill(0,count($ids),'?'));
                    $pdo->prepare("UPDATE chapters SET status='in_progress' WHERE chapter_no IN ($marks)")->execute($ids);
                    add_notice($pdo,'Nova etapa liberada',$nextStage['name'].' — '.$nextStage['range'].'. A etapa anterior foi concluída.');
                } else add_notice($pdo,'Projeto editorial concluído','Os 12 capítulos foram aprovados. O manuscrito segue para o fechamento editorial.');
            } else add_notice($pdo,'Capítulo aprovado',$ch['title'].' foi validado por Rosy.');
            flash('Capítulo validado. A próxima etapa será liberada conforme as aprovações.');
        } else flash('Capítulo não pertence à etapa atual.','error');
        header('Location: index.php?tab=capitulos'); exit;
    }
    header('Location: index.php'); exit;
}

$user=current_user(); $flash=get_flash();
$logo='/wshub/assets/logo-wendell-soares.png';
function brand(string $logo): void { ?><div class="brand"><img src="<?=e($logo)?>" alt="Logo Wendell Soares" width="60" height="60"><div><strong>Wendell Soares</strong><span>Projetos editoriais</span></div></div><?php }
function hidden_action(string $action): void { ?><input type="hidden" name="do" value="<?=e($action)?>"><?=csrf_input()?><?php }
?><!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>O que eu não via | Wendell Soares</title><link rel="icon" href="<?=$logo?>"><meta name="theme-color" content="#071831"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Montserrat:wght@500;600;700;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="assets/style.css?v=4.0"></head>
<?php if(!$user): ?><body class="rosy-portal login"><main class="login-panel"><?php brand($logo); ?><p class="kicker">Projeto editorial privado</p><h1>O que eu<br><em>não via.</em></h1><p>Rosy Cruz • Uma história em construção.</p><?php if($flash): ?><div class="alert"><?=e($flash['message'])?></div><?php endif; ?><form method="post"><?php hidden_action('login'); ?><label>E-mail<input type="email" name="email" autocomplete="username" required></label><label>Senha<input type="password" name="password" autocomplete="current-password" required></label><button class="gold wide">Entrar no projeto</button></form></main></body></html><?php exit; endif;
$tabs=['inicio'=>'Início','capitulos'=>'Capítulos','acervo'=>'Acervo','cronograma'=>'Cronograma','agenda'=>'Agenda','avisos'=>'Avisos']; if(is_admin()) $tabs=['inicio'=>'Início','planejamento'=>'Meu planejamento','entrevistas'=>'Entrevistas']+$tabs; $tab=$_GET['tab']??'inicio'; if(!isset($tabs[$tab])) $tab='inicio';
$stageIndex=current_stage($pdo); $stages=stage_map(); $stage=$stages[$stageIndex]??null; $chapters=current_chapters($pdo); $all=$pdo->query('SELECT * FROM chapters ORDER BY chapter_no')->fetchAll(); $approved=count(array_filter($all,fn($c)=>$c['status']==='approved')); $start=workflow_start($pdo); $day=workflow_day($start); $week=$day?intdiv($day-1,7)+1:0; $approvedNos=array_map('intval',array_column(array_filter($all,fn($c)=>$c['status']==='approved'),'chapter_no')); $plan=editorial_plan(); $done=$pdo->query('SELECT task_key FROM editorial_checks WHERE completed=1')->fetchAll(PDO::FETCH_COLUMN); $taskCount=0; foreach($plan as $phase) $taskCount+=count($phase['tasks']); $countMaterials=(int)$pdo->query('SELECT COUNT(*) FROM materials')->fetchColumn(); $next=next_task($plan,$done); $lateCount=0; foreach($plan as $ph)foreach($ph['tasks'] as $tk)if(workflow_task_status($ph,$tk,$done,$day)==='late')$lateCount++; $activePhase=1; foreach($plan as $pi=>$ph){$activePhase=$pi+1;if(workflow_phase_status($activePhase,$ph,$done,$day,$approvedNos)!=='done')break;} $weekLabel=$day?'Semana '.$week.' de 20':'Aguardando início'; $guides=workflow_guides(); $interviews=workflow_interviews(); $notes=$pdo->query('SELECT answer_key,body FROM editorial_answers')->fetchAll(PDO::FETCH_KEY_PAIR); $notices=$pdo->query('SELECT * FROM notifications ORDER BY id DESC LIMIT 50')->fetchAll();
?><body class="rosy-portal"><header class="top"><?php brand($logo); ?><div class="user"><span><?=e($user['name'])?></span><form method="post"><?php hidden_action('logout'); ?><button class="outline">Sair</button></form></div></header><div class="shell"><nav class="nav" aria-label="Navegação do projeto"><?php foreach($tabs as $key=>$label): ?><a href="?tab=<?=e($key)?>" <?= $key===$tab?'aria-current="page"':'' ?>><?=e($label)?></a><?php endforeach; ?></nav><main class="main" id="conteudo">
<?php if($flash): ?><div class="alert <?=e($flash['type'])?>" role="status"><?=e($flash['message'])?></div><?php endif; ?>
<?php if($tab==='inicio'): ?>
<section class="hero"><div><p class="kicker">Rosy Cruz / Livro de memórias</p><h1>O que eu <em>não via.</em></h1><p>Uma vida não cabe em um acontecimento.</p></div><div class="hero-side"><span>Etapa editorial</span><strong><?=e($start?($stage['name']??'Fechamento editorial'):'Ainda não iniciado')?></strong><span><?=e($start?($stage['range']??'Manuscrito completo'):'Preparação do projeto')?> · <?=e($weekLabel)?></span></div></section>
<?php if(!$start): ?><section class="panel wf-start"><div><p class="kicker">Antes de começar</p><h2>O projeto ainda não começou.</h2><p>O prazo de 20 semanas e os avisos de atraso só passam a valer após o início formal. Você pode preparar o briefing, agendar encontros e organizar materiais antes.</p></div><?php if(is_admin()): ?><form method="post" onsubmit="return confirm('Iniciar oficialmente o prazo de 20 semanas?')"><?php hidden_action('start_project'); ?><button class="gold">Iniciar projeto</button></form><?php else: ?><span class="wf-status wf-pending">Aguardando Wendell</span><?php endif; ?></section><?php elseif($lateCount): ?><div class="alert error"><strong><?=$lateCount?> atividade(s) atrasada(s).</strong> <?php if(is_admin()): ?><a href="?tab=planejamento">Ver planejamento e prazos</a><?php endif; ?></div><?php endif; ?>
<div class="progressline"><div><strong><?=$approved?> de 12 capítulos aprovados</strong><span><?=$countMaterials?> materiais no acervo</span></div><div class="track"><i style="width:<?=round($approved/12*100)?>%"></i></div></div>
<section class="two"><article class="panel feature"><p class="kicker">Agora</p><h2><?=is_admin()?'Seu próximo passo':'O que estamos fazendo'?></h2><?php if(is_admin()&&$next): ?><h3><?=e($next['label'])?></h3><p><?=e($next['description'])?> · <?=e($next['due'])?></p><a class="gold button" href="?tab=planejamento#fase-<?=$activePhase?>">Abrir guia da etapa</a><?php else: ?><p><?=e(!$start?'Estamos preparando o início do projeto. Você já pode compartilhar suas lembranças.':($stage?'Estamos trabalhando em '.$stage['range'].'. Você pode enviar lembranças e acompanhar os textos quando estiverem disponíveis.':'Os capítulos foram aprovados. Estamos finalizando a obra.'))?></p><a class="gold button" href="?tab=capitulos">Acompanhar capítulos</a><?php endif; ?></article><article class="panel feature"><p class="kicker">Seu acervo</p><h2>Compartilhe uma lembrança.</h2><p>Áudio do WhatsApp, imagem ou documento. Não precisa organizar antes.</p><a class="gold button" href="?tab=acervo#enviar">Adicionar material</a></article></section>
<?php workflow_calendar(); ?><section class="panel"><div class="section-title"><h2>Nosso percurso</h2><a href="?tab=cronograma">Ver cronograma completo</a></div><?php workflow_timeline($plan,$done,$day,$approvedNos); ?></section>
<?php elseif($tab==='planejamento'&&is_admin()): ?><p class="kicker">Área de Wendell</p><h1>Meu planejamento.</h1><p class="intro">Seu guia de produção, do primeiro encontro à entrega do manuscrito. Abra cada etapa para encontrar instruções, checklist, prazos e roteiros.</p>
<?php if(!$start): ?><section class="panel wf-start"><div><h2>Pronto para começar?</h2><p>O relógio do projeto está parado. Prepare o que precisar e inicie quando estiver combinado com Rosy.</p></div><form method="post" onsubmit="return confirm('Iniciar oficialmente o prazo de 20 semanas?')"><?php hidden_action('start_project'); ?><button class="gold">Iniciar projeto</button></form></section><?php endif; ?>
<div class="progressline"><div><strong><?=count($done)?> de <?=$taskCount?> atividades concluídas</strong><span><?=e($weekLabel)?> · <?=$lateCount?> atrasadas</span></div><div class="track"><i style="width:<?=min(100,round(count($done)/max(1,$taskCount)*100))?>%"></i></div></div><div class="wf-legend"><?=workflow_badge('pending').workflow_badge('active').workflow_badge('done').workflow_badge('late')?></div>
<?php foreach($plan as $j=>$p): $i=$j+1;$g=$guides[$i];$finished=count(array_filter($p['tasks'],fn($t)=>in_array($t[0],$done,true)));$phaseStatus=workflow_phase_status($i,$p,$done,$day,$approvedNos); ?><details id="fase-<?=$i?>" class="panel phase wf-phase wf-border-<?=$phaseStatus?>" <?=$i===$activePhase?'open':''?>><summary><span class="phase-no">Etapa <?=sprintf('%02d',$i)?> · <?=e($p['weeks'])?></span><div><h2><?=e($p['name'])?></h2><p><?=e($p['deliverable'])?></p></div><div class="wf-phase-summary"><?=workflow_badge($phaseStatus)?><span class="counter"><?=$finished?>/<?=count($p['tasks'])?></span></div></summary><div class="phasebody"><div class="wf-guide"><h3>Seu guia nesta etapa</h3><p><?=e($g['goal'])?></p><h4>Antes de começar</h4><p><?=e($g['before'])?></p><h4>Como conduzir o trabalho</h4><ol><?php foreach($g['steps'] as $step): ?><li><?=e($step)?></li><?php endforeach; ?></ol><h4>O que precisa estar pronto ao final</h4><p><?=e($g['output'])?></p><?php if($finished===count($p['tasks'])&&!workflow_approval_gate($i,$approvedNos)): ?><p class="wf-warning">O checklist está completo, mas esta etapa ainda depende da aprovação dos capítulos por Rosy.</p><?php endif; ?></div>
<h3 class="wf-subtitle">Checklist de execução</h3><?php foreach($p['tasks'] as $t): $checked=in_array($t[0],$done,true);$ts=workflow_task_status($p,$t,$done,$day); ?><div class="task <?=$checked?'checked':''?>"><form method="post"><?php hidden_action('task'); ?><input type="hidden" name="key" value="<?=e($t[0])?>"><input type="hidden" name="value" value="<?=$checked?0:1?>"><input type="hidden" name="phase" value="<?=$i?>"><button class="check" aria-label="<?=$checked?'Desmarcar':'Concluir'?> <?=e($t[1])?>"><?=$checked?'✓':' '?></button></form><div><strong><?=e($t[1])?></strong><p><?=e($t[2])?></p><div class="wf-task-meta"><?=workflow_badge($ts)?><span class="due">Prazo: <?=e($t[3])?> · até o dia <?=workflow_due($p,$t)?> do projeto</span></div></div></div><?php endforeach; ?>
<?php if($g['chapters']): ?><h3 class="wf-subtitle">Material e apuração dos capítulos</h3><?php foreach($g['chapters'] as $cn): $cg=chapter_guides()[$cn]; ?><details class="wf-interview"><summary>Capítulo <?=sprintf('%02d',$cn)?> · <?=e($all[$cn-1]['title']??'')?></summary><ul class="requirements"><?php foreach($cg['materials'] as $m): ?><li><?=e($m)?></li><?php endforeach; ?></ul><h4>Perguntas de apuração</h4><ol class="requirements"><?php foreach($cg['questions'] as $q): ?><li><?=e($q)?></li><?php endforeach; ?></ol><a class="button outline dark" href="?tab=capitulos">Abrir capítulos ativos</a></details><?php endforeach; endif; ?>
<?php if($g['interviews']): ?><h3 class="wf-subtitle">Entrevistas desta etapa</h3><p>Prepare suas perguntas antes do encontro e registre as respostas depois. As anotações são privadas de Wendell.</p><?php foreach($g['interviews'] as $iid): workflow_interview_form($iid,$interviews[$iid],$notes,$i); endforeach; endif; ?><div class="wf-actions"><a class="button outline dark" href="?tab=agenda">Consultar agenda</a> <a class="button outline dark" href="?tab=acervo#enviar">Anexar material</a></div></div></details><?php endforeach; ?>
<?php elseif($tab==='entrevistas'&&is_admin()): ?><p class="kicker">Área de Wendell</p><h1>Entrevistas e apuração.</h1><p class="intro">Prepare suas perguntas, registre respostas e pendências. Os mesmos roteiros ficam disponíveis dentro do guia de cada etapa.</p><section class="panel"><?php foreach($interviews as $id=>$iv): workflow_interview_form($id,$iv,$notes); endforeach; ?></section>
<?php elseif($tab==='capitulos'): ?><p class="kicker">Produção editorial</p><h1><?=e($stage['name']??'Manuscrito aprovado')?>.</h1><p class="intro"><?=e($stage['range']??'Os doze capítulos estão concluídos.')?>. Cada capítulo aprovado fica fechado até o encerramento do livro.</p>
<?php foreach($chapters as $ch): $n=(int)$ch['chapter_no']; $guide=chapter_guides()[$n]; $closed=$ch['status']==='approved'; $await=$ch['status']==='awaiting_author'; $st=$pdo->prepare('SELECT cm.*,u.name FROM comments cm JOIN users u ON u.id=cm.user_id WHERE chapter_id=? ORDER BY cm.id'); $st->execute([$ch['id']]); $comments=$st->fetchAll(); ?>
<article class="panel chapter"><div class="section-title"><div><p class="kicker">Capítulo <?=sprintf('%02d',$n)?></p><h2><?=e($ch['title'])?></h2></div><span class="tag"><?=$closed?'Aprovado':($await?'Aguardando Rosy':'Em produção')?></span></div><p><?=e($ch['summary'])?></p><details open><summary>O que precisamos para este capítulo</summary><ul class="requirements"><?php foreach($guide['materials'] as $m): ?><li><?=e($m)?></li><?php endforeach; ?></ul></details><?php if(is_admin()): ?><details><summary>Perguntas de apuração</summary><ol class="requirements"><?php foreach($guide['questions'] as $q): ?><li><?=e($q)?></li><?php endforeach; ?></ol></details><?php endif; ?><a class="button outline dark" href="?tab=acervo&chapter=<?=$ch['id']?>#enviar">Adicionar material a este capítulo</a> <a class="button outline dark" href="?tab=acervo&filter=<?=$ch['id']?>">Ver materiais deste capítulo</a>
<?php if(is_admin()&&!$closed): ?><form method="post" class="editor"><?php hidden_action('save_draft'); ?><input type="hidden" name="chapter_id" value="<?=$ch['id']?>"><label>Rascunho editorial<textarea name="draft_text" rows="12" required><?=e($ch['draft_text']??'')?></textarea></label><button class="outline dark" name="publish" value="no">Salvar rascunho</button> <button class="gold" name="publish" value="yes">Enviar para Rosy</button></form><?php $vs=$pdo->prepare('SELECT id,body FROM editorial_versions WHERE chapter_id=? ORDER BY id DESC LIMIT 10');$vs->execute([$ch['id']]);$versions=$vs->fetchAll();if($versions): ?><details><summary>Histórico de versões</summary><?php foreach($versions as $v): ?><details><summary>Versão <?=$v['id']?></summary><div class="draft"><?=nl2br(e($v['body']))?></div></details><?php endforeach; ?></details><?php endif; ?><?php elseif(($await||$closed)&&$ch['draft_text']): ?><div class="draft"><?=nl2br(e($ch['draft_text']))?></div><?php elseif(!$closed): ?><p class="muted">O texto aparecerá aqui quando estiver pronto para sua leitura.</p><?php endif; ?>
<?php foreach($comments as $c): ?><div class="comment"><strong><?=e($c['name'])?></strong><p><?=nl2br(e($c['body']))?></p></div><?php endforeach; ?>
<?php if(!$closed&&(is_admin()||$await)): ?><form method="post"><?php hidden_action(is_admin()?'comment':'request_changes'); ?><input type="hidden" name="chapter_id" value="<?=$ch['id']?>"><label>Observações<textarea name="body" rows="3" required></textarea></label><button class="outline dark"><?=is_admin()?'Registrar observação':'Solicitar ajustes'?></button></form><?php endif; ?><?php if(!is_admin()&&$await): ?><form method="post" onsubmit="return confirm('Aprovar e fechar este capítulo?')"><?php hidden_action('approve'); ?><input type="hidden" name="chapter_id" value="<?=$ch['id']?>"><button class="gold">Aprovar capítulo</button></form><?php endif; ?></article><?php endforeach; ?>
<section class="panel"><h2>Capítulos já aprovados</h2><?php foreach($all as $c): if($c['status']!=='approved')continue; ?><details><summary><?=sprintf('%02d',$c['chapter_no'])?> · <?=e($c['title'])?></summary><div class="draft"><?=nl2br(e($c['draft_text']??''))?></div></details><?php endforeach; ?><?php if(!$approved): ?><p class="muted">Os capítulos aparecerão aqui após a aprovação.</p><?php endif; ?></section>
<?php elseif($tab==='acervo'): ?><p class="kicker">Memórias, documentos e registros</p><h1>Nosso acervo.</h1><section class="panel" id="enviar"><h2>Adicionar material</h2><p>Selecione um arquivo do celular ou computador. Se não souber onde guardar, use a caixa de lembranças.</p><form method="post" enctype="multipart/form-data"><?php hidden_action('upload'); ?><label class="filepicker">Toque para selecionar áudio, foto ou documento<input type="file" name="material" id="material" required><span id="chosen">Nenhum arquivo selecionado</span></label><label>Guardar em<select name="chapter_id"><option value="0">Caixa de lembranças</option><?php foreach($chapters as $ch): if($ch['status']==='approved')continue; ?><option value="<?=$ch['id']?>" <?=((int)($_GET['chapter']??0)===(int)$ch['id'])?'selected':''?>>Capítulo <?=sprintf('%02d',$ch['chapter_no'])?> — <?=e($ch['title'])?></option><?php endforeach; ?></select></label><label>O que este material conta? (opcional)<textarea name="note" rows="2" placeholder="Quem aparece, contexto ou uma lembrança..."></textarea></label><button class="gold wide">Enviar material</button></form><p class="muted">Para áudio do WhatsApp, salve ou compartilhe o arquivo no aparelho e selecione-o aqui. Até 100 MB, conforme limite da hospedagem.</p></section>
<?php $filter=(string)($_GET['filter']??'all'); $sql='SELECT m.*,u.name sender,c.title chapter_title,c.chapter_no,COALESCE(n.note,CHAR(32)) note FROM materials m JOIN users u ON u.id=m.user_id LEFT JOIN chapters c ON c.id=m.chapter_id LEFT JOIN editorial_material_notes n ON n.material_id=m.id'; $args=[]; if($filter==='inbox') $sql.=' WHERE m.chapter_id IS NULL'; elseif(ctype_digit($filter)){ $sql.=' WHERE m.chapter_id=?'; $args[]=(int)$filter; } $sql.=' ORDER BY m.id DESC'; $st=$pdo->prepare($sql);$st->execute($args);$materials=$st->fetchAll(); ?>
<section class="panel"><div class="section-title"><h2>Biblioteca de materiais</h2><form method="get"><input type="hidden" name="tab" value="acervo"><select aria-label="Filtrar por capítulo" name="filter" onchange="this.form.submit()"><option value="all" <?=$filter==='all'?'selected':''?>>Todos os materiais</option><option value="inbox" <?=$filter==='inbox'?'selected':''?>>Caixa de lembranças</option><?php foreach($all as $ch): ?><option value="<?=$ch['id']?>" <?=$filter===(string)$ch['id']?'selected':''?>>Capítulo <?=sprintf('%02d',$ch['chapter_no'])?></option><?php endforeach; ?></select></form></div><?php if(!$materials): ?><p class="muted">Nenhum material nesta seleção.</p><?php endif; ?><?php foreach($materials as $m): $url='?action=download&id='.(int)$m['id']; $ext=strtolower(pathinfo($m['original_name'],PATHINFO_EXTENSION)); ?><article class="material"><div><h3><?=e($m['original_name'])?></h3><p><?=e($m['sender'])?> · <?=human_size((int)$m['size_bytes'])?> · <?=e($m['chapter_title']??'Caixa de lembranças')?></p><?php if(trim($m['note'])): ?><p><?=nl2br(e($m['note']))?></p><?php endif; ?></div><?php if(in_array($ext,['jpg','jpeg','png','webp','gif'],true)): ?><img loading="lazy" class="preview" src="<?=$url?>" alt="<?=e($m['original_name'])?>"><?php elseif(in_array($ext,['mp3','m4a','ogg','oga','opus','wav','aac'],true)): ?><audio controls preload="none" src="<?=$url?>"></audio><?php endif; ?><a class="button outline dark" href="<?=$url?>" target="_blank" rel="noopener">Abrir / baixar</a><?php if(is_admin()): ?><details><summary>Organizar material</summary><form method="post"><?php hidden_action('organize'); ?><input type="hidden" name="id" value="<?=$m['id']?>"><label>Vincular a um capítulo<select name="chapter_id"><option value="0">Caixa de lembranças</option><?php foreach($all as $ch): ?><option value="<?=$ch['id']?>" <?=((int)$m['chapter_id']===(int)$ch['id'])?'selected':''?>><?=sprintf('%02d',$ch['chapter_no'])?> — <?=e($ch['title'])?></option><?php endforeach; ?></select></label><label>Contexto / anotação<textarea name="note" rows="2"><?=e($m['note'])?></textarea></label><button class="gold">Salvar organização</button></form></details><?php endif; ?></article><?php endforeach; ?></section>
<?php elseif($tab==='cronograma'): ?><p class="kicker">Acompanhamento</p><h1>Nosso cronograma.</h1><p class="intro">20 semanas previstas a partir do início. Os capítulos só avançam após a aprovação do grupo anterior. A leitura integral e a revisão externa são etapas distintas.</p><section class="panel"><div class="section-title"><h2><?=e($weekLabel)?></h2><span class="tag"><?=$approved?>/12 capítulos aprovados</span></div><?php workflow_timeline($plan,$done,$day,$approvedNos); ?></section>
<?php elseif($tab==='agenda'): ?><?php workflow_calendar(); ?>
<?php elseif($tab==='avisos'): ?><p class="kicker">Acompanhamento</p><h1>Avisos do projeto.</h1><?php if(!$start): ?><div class="alert">O prazo ainda não começou.</div><?php elseif($lateCount): ?><div class="alert error"><?=$lateCount?> atividades atrasadas. Consulte o cronograma.</div><?php endif; ?><?php if(is_admin()&&$next): ?><div class="alert">Próxima tarefa: <?=e($next['label'])?> · <?=e($next['due'])?></div><?php endif; ?><?php foreach($notices as $n): ?><article class="panel"><h3><?=e($n['title'])?></h3><p><?=e($n['body'])?></p></article><?php endforeach; ?><?php endif; ?>
<footer>Wendell Soares · Uma vida não cabe em um acontecimento.</footer></main></div><script>function openTarget(){if(!location.hash)return;const el=document.getElementById(location.hash.slice(1));if(el){let p=el;while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement;}el.scrollIntoView({block:'start'});}}window.addEventListener('load',openTarget);window.addEventListener('hashchange',openTarget);const f=document.getElementById('material');if(f)f.addEventListener('change',()=>document.getElementById('chosen').textContent=f.files[0]?f.files[0].name:'Nenhum arquivo selecionado');</script></body></html>