<?php
declare(strict_types=1);
require_once __DIR__.'/includes_app.php';

$action=$_GET['action']??'dashboard';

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
    header('Content-Type: '.($m['mime_type'] ?: 'application/octet-stream'));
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

    if ($postAction==='upload') {
        if (!isset($_FILES['material']) || $_FILES['material']['error']!==UPLOAD_ERR_OK) {
            flash('Não foi possível receber o arquivo. Confira o tamanho permitido pela hospedagem.','error');
            header('Location: index.php#materiais'); exit;
        }
        $file=$_FILES['material']; $original=safe_original_name($file['name']);
        $ext=strtolower(pathinfo($original,PATHINFO_EXTENSION));
        $allowed=['pdf','doc','docx','odt','rtf','txt','jpg','jpeg','png','webp','gif','heic','mp3','m4a','ogg','opus','wav','aac','mp4','mov'];
        if (!in_array($ext,$allowed,true) || $file['size']>MAX_UPLOAD_BYTES) {
            flash('Formato não permitido ou arquivo maior que 100 MB.','error'); header('Location: index.php#materiais'); exit;
        }
        $finfo=new finfo(FILEINFO_MIME_TYPE); $mime=$finfo->file($file['tmp_name']) ?: 'application/octet-stream';
        $chapterId=null; $requested=(int)($_POST['chapter_id']??0);
        if ($requested>0) {
            $st=$pdo->prepare('SELECT id,chapter_no FROM chapters WHERE id=?'); $st->execute([$requested]); $ch=$st->fetch();
            $stage=stage_map()[current_stage($pdo)]??null;
            if ($ch && $ch['status']==='awaiting_author' && trim((string)$ch['draft_text'])!=='' && $stage && in_array((int)$ch['chapter_no'],$stage['chapters'],true)) {
            $check=$pdo->prepare("SELECT status FROM chapters WHERE id=?"); $check->execute([$ch['id']]);
            if ($check->fetchColumn() !== 'approved') $chapterId=(int)$ch['id'];
        }
        }
        $stored=bin2hex(random_bytes(20)).'.'.$ext;
        $dest=dirname(__DIR__, 3).'/rosy-cruz-private/uploads/'.$stored;
        if (!move_uploaded_file($file['tmp_name'],$dest)) {
            flash('Não foi possível salvar o arquivo. Verifique as permissões da área privada de arquivos.','error');
            header('Location: index.php#materiais'); exit;
        }
        $st=$pdo->prepare('INSERT INTO materials(user_id,chapter_id,original_name,stored_name,mime_type,size_bytes,created_at) VALUES(?,?,?,?,?,?,NOW())');
        $st->execute([current_user()['id'],$chapterId,$original,$stored,$mime,(int)$file['size']]);
        add_notice($pdo,'Novo material recebido',current_user()['name'].' enviou '.$original.'.');
        flash('Material enviado com sucesso. Obrigado por compartilhar!');
        header('Location: index.php#materiais'); exit;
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
        header('Location: index.php#capitulos'); exit;
    }

    if ($postAction==='save_draft' && is_admin()) {
        $chapterId=(int)($_POST['chapter_id']??0); $draft=trim($_POST['draft_text']??'');
        $st=$pdo->prepare('SELECT chapter_no,status FROM chapters WHERE id=?'); $st->execute([$chapterId]); $ch=$st->fetch(); $no=(int)($ch['chapter_no']??0);
        $stage=stage_map()[current_stage($pdo)]??null;
        if ($draft!=='' && $ch && $ch['status']!=='approved' && $stage && in_array($no,$stage['chapters'],true)) {
            $st=$pdo->prepare('UPDATE chapters SET draft_text=?,updated_at=NOW(),status=? WHERE id=?');
            $st->execute([mb_substr($draft,0,150000),'awaiting_author',$chapterId]);
            add_notice($pdo,'Novo rascunho disponível','Wendell disponibilizou uma versão para leitura.');
            flash('Rascunho salvo e disponibilizado para leitura.');
        } else flash('Capítulo fora da etapa atual.','error');
        header('Location: index.php#capitulos'); exit;
    }

    if ($postAction==='request_changes' && !is_admin()) {
        $chapterId=(int)($_POST['chapter_id']??0);
        $st=$pdo->prepare('SELECT chapter_no FROM chapters WHERE id=?'); $st->execute([$chapterId]); $no=(int)$st->fetchColumn();
        $stage=stage_map()[current_stage($pdo)]??null;
        if ($stage && in_array($no,$stage['chapters'],true)) {
            $pdo->prepare("UPDATE chapters SET status='in_progress' WHERE id=?")->execute([$chapterId]);
            $body=trim($_POST['body']??'');
            if ($body!=='') $pdo->prepare('INSERT INTO comments(user_id,chapter_id,body,created_at) VALUES(?,?,?,NOW())')->execute([current_user()['id'],$chapterId,mb_substr($body,0,5000)]);
            flash('Capítulo devolvido para ajustes. Suas observações foram registradas.');
        }
        header('Location: index.php#capitulos'); exit;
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
        header('Location: index.php#capitulos'); exit;
    }
    header('Location: index.php'); exit;
}

$user=current_user();
$flash=get_flash();
if (!$user):
?>
<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>O que eu não via | Acesso privado</title><link rel="stylesheet" href="assets/style.css"></head><body class="login-page"><main class="login-card"><div class="login-brand"><span class="brand-mark">W</span><div>WENDELL SOARES<small style="display:block;color:#7a8794;font-size:10px;letter-spacing:.12em">PROJETOS EDITORIAIS</small></div></div><div class="eyebrow">ESPAÇO PRIVADO DE CRIAÇÃO</div><h1>O que eu não via</h1><p class="sub">Um espaço compartilhado para reunir memórias, documentos e a construção do livro de Rosy Cruz.</p>
<?php if($flash): ?><div class="notice <?=e($flash['type'])?>"><?=e($flash['message'])?></div><?php endif; ?>
<form method="post"><input type="hidden" name="do" value="login"><?=csrf_input()?><div class="field"><label>E-mail</label><input type="email" name="email" autocomplete="username" required></div><div class="field"><label>Senha</label><input type="password" name="password" autocomplete="current-password" required></div><button class="btn gold full" type="submit">Entrar no projeto</button></form><p class="muted" style="margin-top:18px">Acesso exclusivo para Rosy Cruz e Wendell Soares.</p></main></body></html>
<?php exit; endif;

$stageIndex=current_stage($pdo); $stages=stage_map(); $stage=$stages[$stageIndex]??null;
$chapters=current_chapters($pdo);
$chapterIds=array_column($chapters,'id');
$materials=$pdo->query("SELECT m.*,u.name AS sender,c.chapter_no,c.title AS chapter_title FROM materials m JOIN users u ON u.id=m.user_id LEFT JOIN chapters c ON c.id=m.chapter_id ORDER BY m.created_at DESC LIMIT 40")->fetchAll();
$commentsBy=[];
if ($chapterIds) {
    $marks=implode(',',array_fill(0,count($chapterIds),'?'));
    $st=$pdo->prepare("SELECT cm.*,u.name FROM comments cm JOIN users u ON u.id=cm.user_id WHERE cm.chapter_id IN ($marks) ORDER BY cm.created_at ASC");
    $st->execute($chapterIds);
    foreach($st->fetchAll() as $c) $commentsBy[$c['chapter_id']][]=$c;
}
$milestones=$pdo->query('SELECT * FROM milestones ORDER BY id')->fetchAll();
$st=$pdo->prepare('SELECT * FROM notifications WHERE user_id IS NULL OR user_id=? ORDER BY created_at DESC LIMIT 5'); $st->execute([$user['id']]); $notices=$st->fetchAll();
$totalApproved=(int)$pdo->query("SELECT COUNT(*) FROM chapters WHERE status='approved'")->fetchColumn();
$allMaterials=count($materials);
$completed=$stageIndex>=count($stages);
?>
<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>O que eu não via | Área do projeto</title><link rel="stylesheet" href="assets/style.css"></head>
<body>
<header class="topbar"><div class="brand"><span class="brand-mark">W</span><div><strong>WENDELL SOARES</strong><small>Jornalismo · Narrativas · Projetos editoriais</small></div></div><div class="topbar-right"><span class="user-label"><?=e($user['name'])?></span><form method="post" style="margin:0"><input type="hidden" name="do" value="logout"><?=csrf_input()?><button class="logout" style="background:transparent;color:inherit;cursor:pointer">Sair</button></form></div></header>
<main class="wrap">
<div class="welcome"><div><div class="eyebrow">PROJETO EDITORIAL · ROSY CRUZ</div><h1>O que eu não via</h1><p>Um lugar para guardar lembranças, organizar materiais e construir este livro com calma, uma etapa de cada vez.</p></div><span class="status-pill"><?= $completed?'Projeto em fechamento':'● Projeto em andamento' ?></span></div>
<?php if($flash): ?><div class="notice <?=e($flash['type'])?>"><?=e($flash['message'])?></div><?php endif; ?>
<?php if($notices): ?><div class="notice"><strong><?=e($notices[0]['title'])?></strong><br><?=e($notices[0]['body'])?></div><?php endif; ?>
<div class="grid">
<section>
<div class="card"><h2>Onde estamos</h2><p class="sub">A produção avança por etapas. Só abrimos o próximo grupo quando o atual estiver validado.</p>
<div class="statrow"><div class="stat"><b><?=count($stages)?></b><span>Etapas de produção</span></div><div class="stat"><b><?=$totalApproved?>/12</b><span>Capítulos aprovados</span></div><div class="stat"><b><?=$allMaterials?></b><span>Materiais recebidos</span></div></div>
<div class="progress"><span style="width:<?=round($totalApproved/12*100)?>%"></span></div><p class="muted"><?=$totalApproved?> de 12 capítulos aprovados</p>
<?php if($stage): ?><div class="stage"><small>ETAPA ATUAL · <?=$stageIndex+1?> DE <?=count($stages)?></small><h3><?=e($stage['name'])?></h3><p class="sub" style="margin:0"><?=e($stage['range'])?> · <?=count($stage['chapters'])===1?'Um capítulo por vez.':'Trabalharemos neste lote antes de liberar o próximo.'?></p></div><?php else: ?><div class="notice success">Todos os capítulos foram aprovados. O projeto está na etapa de fechamento editorial.</div><?php endif; ?>
</div>

<div class="card" id="capitulos"><h2><?= $stage?'Etapa de produção atual':'Capítulos concluídos' ?></h2><p class="sub">Aqui aparecem somente os capítulos liberados para esta etapa. Os próximos ficam guardados até a validação.</p>
<?php if(!$completed && $chapters): foreach($chapters as $ch): $status=$ch['status']; ?>
<div class="chapter"><div class="chapter-head"><div style="display:flex;gap:10px;align-items:flex-start"><span class="chapter-num"><?=str_pad((string)$ch['chapter_no'],2,'0',STR_PAD_LEFT)?></span><div><h3 class="chapter-title"><?=e($ch['title'])?></h3><span class="tag <?=$status==='approved'?'done':($status==='awaiting_author'?'review':'active')?>"><?= $status==='approved'?'Aprovado':($status==='awaiting_author'?'Aguardando Rosy':'Em produção') ?></span></div></div></div>
<p class="chapter-desc"><?=e($ch['summary'])?></p>
<?php if($ch['draft_text']): ?><div class="field"><label>Rascunho <?=is_admin()?'atual':'para sua leitura'?></label><div style="white-space:pre-wrap;line-height:1.65;background:#f8fafc;border:1px solid #edf0f3;border-radius:10px;padding:13px;font-size:13px"><?=e($ch['draft_text'])?></div></div><?php elseif(!is_admin()): ?><div class="empty">O rascunho deste capítulo ainda está sendo preparado.</div><?php endif; ?>
<?php if(is_admin() && $status!=='approved'): ?><form method="post" class="field"><input type="hidden" name="do" value="save_draft"><?=csrf_input()?><input type="hidden" name="chapter_id" value="<?=$ch['id']?>"><label>Rascunho editorial</label><textarea name="draft_text" placeholder="Escreva ou cole aqui o texto do capítulo..."><?=e($ch['draft_text']??'')?></textarea><button class="btn small" type="submit">Salvar e enviar para leitura</button></form><?php endif; ?>
<div style="margin-top:15px"><h3>Observações</h3><?php foreach(($commentsBy[$ch['id']]??[]) as $cm): ?><div class="comment"><strong><?=e($cm['name'])?></strong><small><?=date('d/m H:i',strtotime($cm['created_at']))?></small><p><?=e($cm['body'])?></p></div><?php endforeach; ?>
<?php if($status!=='approved'): ?><form method="post" class="field"><input type="hidden" name="do" value="<?=is_admin()?'comment':'request_changes'?>"><?=csrf_input()?><input type="hidden" name="chapter_id" value="<?=$ch['id']?>"><textarea name="body" rows="2" placeholder="Escreva uma observação, dúvida ou sugestão..." required style="min-height:70px"></textarea><button class="btn light small" type="submit"><?=is_admin()?'Adicionar observação':'Enviar observação / solicitar ajuste'?></button></form><?php else: ?><p class="muted">Capítulo fechado após aprovação.</p><?php endif; ?>
<?php if(!is_admin() && $status==='awaiting_author'): ?><form method="post" style="margin-top:10px"><input type="hidden" name="do" value="approve"><?=csrf_input()?><input type="hidden" name="chapter_id" value="<?=$ch['id']?>"><button class="btn gold small" type="submit" onclick="return confirm('Confirmar a aprovação deste capítulo?')">✓ Validar e fechar capítulo</button></form><?php endif; ?>
</div></div>
<?php endforeach; else: ?><div class="empty">A produção dos capítulos foi concluída. Seguiremos com o fechamento editorial.</div><?php endif; ?>
</div>

<div class="card" id="materiais"><h2>Enviar materiais</h2><p class="sub">Pode enviar um áudio do WhatsApp, uma foto, um documento ou qualquer registro importante. Se não souber onde encaixar, deixe na caixa de lembranças.</p>
<form method="post" enctype="multipart/form-data"><input type="hidden" name="do" value="upload"><?=csrf_input()?>
<div class="field"><label>Onde guardar?</label><select name="chapter_id"><option value="0">Caixa de lembranças — organizar depois</option><?php foreach($chapters as $ch): if($ch['status']==='approved') continue; ?><option value="<?=$ch['id']?>">Capítulo <?=str_pad((string)$ch['chapter_no'],2,'0',STR_PAD_LEFT)?> — <?=e($ch['title'])?></option><?php endforeach; ?></select></div>
<div class="uploadbox"><div class="symbol">＋</div><strong>Adicionar arquivo</strong><p>Áudios, imagens, PDF, Word e vídeos · até 100 MB por arquivo</p><input id="material" type="file" name="material" required accept=".pdf,.doc,.docx,.odt,.rtf,.txt,.jpg,.jpeg,.png,.webp,.gif,.heic,.mp3,.m4a,.ogg,.opus,.wav,.aac,.mp4,.mov" style="max-width:100%;font-size:12px"><p id="filename" class="muted">Nenhum arquivo selecionado.</p></div>
<button class="btn gold full" style="margin-top:12px" type="submit">Enviar material</button></form>
</div>
</section>
<aside>
<div class="card"><h2>Caixa de lembranças</h2><p class="sub">Tudo o que Rosy compartilhar ficará reunido aqui, mesmo quando ainda não soubermos a qual capítulo pertence.</p>
<ul class="filelist"><?php $inbox=array_values(array_filter($materials,fn($m)=>empty($m['chapter_id']))); if(!$inbox): ?><li class="muted">Ainda não há materiais na caixa de lembranças.</li><?php else: foreach(array_slice($inbox,0,8) as $m): ?><li><div class="filemeta"><strong><?=e($m['original_name'])?></strong><small><?=e($m['sender'])?> · <?=human_size((int)$m['size_bytes'])?></small></div><a class="btn light small" href="index.php?action=download&id=<?=$m['id']?>">Abrir</a></li><?php endforeach; endif; ?></ul></div>
<div class="card"><h2>Materiais recentes</h2><ul class="filelist"><?php if(!$materials): ?><li class="muted">Os arquivos enviados aparecerão aqui.</li><?php else: foreach(array_slice($materials,0,10) as $m): ?><li><div class="filemeta"><strong><?=e($m['original_name'])?></strong><small><?=e($m['chapter_title']??'Caixa de lembranças')?> · <?=e($m['sender'])?></small></div><a class="btn light small" href="index.php?action=download&id=<?=$m['id']?>">Abrir</a></li><?php endforeach; endif; ?></ul></div>
<div class="card"><h2>Nosso percurso</h2><p class="sub">Previsão de até 20 semanas, contadas a partir do início formal do projeto.</p><div class="timeline"><?php foreach($milestones as $mi): ?><div class="mile"><span class="mile-dot"></span><div><strong><?=e($mi['title'])?></strong><small><?=e($mi['week_range'])?> · <?=e($mi['description'])?></small></div></div><?php endforeach; ?></div></div>
<div class="card"><h2>Como usar</h2><p class="muted">1. Para enviar algo, toque em “Adicionar arquivo”.<br><br>2. Selecione o áudio, foto ou documento no celular ou computador.<br><br>3. Escolha um capítulo ou deixe na caixa de lembranças.<br><br>4. Para áudios recebidos pelo WhatsApp, salve ou compartilhe o arquivo no aparelho e anexe aqui.</p></div>
</aside>
</div>
<div class="footer">WENDELL SOARES · JORNALISMO · NARRATIVAS · PROJETOS EDITORIAIS</div>
</main><script>
const f=document.getElementById('material'),n=document.getElementById('filename');if(f){f.addEventListener('change',()=>{n.textContent=f.files.length?f.files[0].name+' · '+(f.files[0].size/1048576).toFixed(1)+' MB':'Nenhum arquivo selecionado.';});}
</script></body></html>
