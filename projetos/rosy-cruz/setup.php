<?php
declare(strict_types=1);
$error=''; $done=false;
$PRIVATE_DIR = dirname(__DIR__, 3) . '/rosy-cruz-private';
if (file_exists($PRIVATE_DIR.'/config.php')) {
    http_response_code(403);
    exit('O portal já foi configurado. A instalação está bloqueada por segurança.');
}
if ($_SERVER['REQUEST_METHOD']==='POST') {
    $host=trim($_POST['db_host']??'localhost'); $name=trim($_POST['db_name']??'');
    $user=trim($_POST['db_user']??''); $pass=$_POST['db_pass']??'';
    $adminName=trim($_POST['admin_name']??'Wendell Soares'); $adminEmail=strtolower(trim($_POST['admin_email']??''));
    $adminPass=$_POST['admin_pass']??''; $rosyName=trim($_POST['rosy_name']??'Rosy Cruz');
    $rosyEmail=strtolower(trim($_POST['rosy_email']??'')); $rosyPass=$_POST['rosy_pass']??'';
    if (!$name || !$user || !filter_var($adminEmail,FILTER_VALIDATE_EMAIL) || !filter_var($rosyEmail,FILTER_VALIDATE_EMAIL) || strlen($adminPass)<10 || strlen($rosyPass)<10) {
        $error='Preencha os dados do banco e os dois usuários. As senhas precisam ter pelo menos 10 caracteres.';
    } else {
        try {
            $pdo=new PDO("mysql:host={$host};dbname={$name};charset=utf8mb4",$user,$pass,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
            $config="<?php\n// Arquivo privado de configuração do portal.\ndefine('DB_HOST', ".var_export($host,true).");\ndefine('DB_NAME', ".var_export($name,true).");\ndefine('DB_USER', ".var_export($user,true).");\ndefine('DB_PASS', ".var_export($pass,true).");\ndefine('APP_NAME', 'O que eu não via');\ndefine('MAX_UPLOAD_BYTES', 100 * 1024 * 1024);\n";
            if (!is_dir($PRIVATE_DIR) && !mkdir($PRIVATE_DIR, 0750, true) && !is_dir($PRIVATE_DIR)) {
                throw new RuntimeException('Não foi possível criar a área privada de arquivos na hospedagem.');
            }
            if (!is_dir($PRIVATE_DIR.'/uploads') && !mkdir($PRIVATE_DIR.'/uploads', 0750, true) && !is_dir($PRIVATE_DIR.'/uploads')) {
                throw new RuntimeException('Não foi possível criar a pasta privada de uploads.');
            }
            if (file_put_contents($PRIVATE_DIR.'/config.php',$config,LOCK_EX)===false) throw new RuntimeException('Não foi possível gravar a configuração privada. Verifique as permissões da conta de hospedagem.');
            @chmod($PRIVATE_DIR.'/config.php', 0640);
            $pdo->exec("CREATE TABLE IF NOT EXISTS users (
              id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120) NOT NULL,
              email VARCHAR(190) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL,
              role VARCHAR(20) NOT NULL, created_at DATETIME NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
            $pdo->exec("CREATE TABLE IF NOT EXISTS chapters (
              id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, chapter_no TINYINT UNSIGNED NOT NULL UNIQUE,
              title VARCHAR(190) NOT NULL, summary TEXT NOT NULL, status VARCHAR(30) NOT NULL DEFAULT 'locked',
              draft_text MEDIUMTEXT NULL, updated_at DATETIME NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
            $pdo->exec("CREATE TABLE IF NOT EXISTS project_state (
              id TINYINT UNSIGNED PRIMARY KEY, current_stage TINYINT UNSIGNED NOT NULL DEFAULT 0,
              started_at DATE NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
            $pdo->exec("CREATE TABLE IF NOT EXISTS materials (
              id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, user_id INT UNSIGNED NOT NULL,
              chapter_id INT UNSIGNED NULL, original_name VARCHAR(240) NOT NULL, stored_name VARCHAR(100) NOT NULL,
              mime_type VARCHAR(150) NOT NULL, size_bytes BIGINT UNSIGNED NOT NULL, created_at DATETIME NOT NULL,
              INDEX(chapter_id), CONSTRAINT fk_material_user FOREIGN KEY(user_id) REFERENCES users(id),
              CONSTRAINT fk_material_chapter FOREIGN KEY(chapter_id) REFERENCES chapters(id) ON DELETE SET NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
            $pdo->exec("CREATE TABLE IF NOT EXISTS comments (
              id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, user_id INT UNSIGNED NOT NULL,
              chapter_id INT UNSIGNED NOT NULL, body TEXT NOT NULL, created_at DATETIME NOT NULL,
              INDEX(chapter_id), CONSTRAINT fk_comment_user FOREIGN KEY(user_id) REFERENCES users(id),
              CONSTRAINT fk_comment_chapter FOREIGN KEY(chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
            $pdo->exec("CREATE TABLE IF NOT EXISTS milestones (
              id TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, week_range VARCHAR(40) NOT NULL,
              title VARCHAR(160) NOT NULL, description TEXT NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
            $pdo->exec("CREATE TABLE IF NOT EXISTS notifications (
              id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, user_id INT UNSIGNED NULL,
              title VARCHAR(180) NOT NULL, body TEXT NOT NULL, created_at DATETIME NOT NULL,
              read_at DATETIME NULL, INDEX(user_id), CONSTRAINT fk_notice_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
            $stmt=$pdo->prepare('INSERT INTO users(name,email,password_hash,role,created_at) VALUES(?,?,?,?,NOW())');
            $stmt->execute([$adminName,$adminEmail,password_hash($adminPass,PASSWORD_DEFAULT),'admin']);
            $stmt->execute([$rosyName,$rosyEmail,password_hash($rosyPass,PASSWORD_DEFAULT),'author']);
            $chapters=[
              [1,'Aquilo que meus olhos não viam','Abrir no presente, com uma cena verdadeira do cotidiano que revele uma barreira ou mudança de percepção.'],
              [2,'Eu já tinha uma história','Infância, família, sonhos, personalidade, escolhas, formação e trajetória antes de 2013.'],
              [3,'Setembro de 2013','Reconstrução do atropelamento em Ouro Branco, do coma e do início da recuperação, com base em memórias e registros confirmados.'],
              [4,'Quando a vida recomeça diferente','Despertar, reabilitação, retorno para casa e adaptação às mudanças físicas, práticas e emocionais.'],
              [5,'Aprender o que parecia simples','Adaptação à prótese, deslocamentos, autocuidado, independência e cotidiano.'],
              [6,'O direito de não ser forte','Expectativas sociais de resiliência, dias difíceis, medo, cansaço e direito à fragilidade.'],
              [7,'A cidade tem obstáculos invisíveis','Experiências com calçadas, escadas, transporte, prédios, atendimento e acessibilidade.'],
              [8,'Quando a engenharia encontra a experiência','Carreira técnica, projetos, formação acadêmica e o diálogo entre engenharia e experiência pessoal.'],
              [9,'O que aprendi com outras pessoas','Encontros, redes de apoio e histórias que ampliaram a compreensão sobre diferentes necessidades e direitos.'],
              [10,'Da experiência pessoal à vida pública','Atuação na gestão pública, desafios do serviço público e transformação de demandas em políticas.'],
              [11,'Superação não resolve tudo','Força individual e limites impostos pela ausência de acessibilidade, respeito e oportunidades.'],
              [12,'A mulher que continua','Vida afetiva, relações, alegrias, desejos e projetos, encerrando com a vida em movimento.'],
            ];
            $ins=$pdo->prepare("INSERT INTO chapters(chapter_no,title,summary,status) VALUES(?,?,?,?)");
            foreach($chapters as $c) $ins->execute([$c[0],$c[1],$c[2],$c[0]===1?'in_progress':'locked']);
            $pdo->exec("INSERT INTO project_state(id,current_stage,started_at) VALUES(1,0,CURDATE())");
            $milestones=[
              ['Semana 1','Abertura e alinhamento','Reunião inicial, briefing, limites pessoais, tom, autorizações e organização do acervo.'],
              ['Semanas 2–4','Entrevistas e escuta','Quatro a cinco encontros principais, gravações consentidas e indicação de possíveis depoentes.'],
              ['Semanas 3–5','Pesquisa e linha do tempo','Conferência biográfica, documentos, fotografias e entrevistas complementares autorizadas.'],
              ['Semana 6','Estrutura e capítulo-piloto','Validação da arquitetura e produção do capítulo-piloto para definir o padrão de escrita.'],
              ['Semanas 7–12','Redação em lotes','Produção sequencial dos capítulos, com devolutivas e validações por lote.'],
              ['Semanas 13–14','Leitura da autora','Leitura crítica, conferência de fatos e aprovação do manuscrito.'],
              ['Semanas 15–16','Revisão externa','Revisão independente de linguagem, clareza, coerência e fluidez.'],
              ['Semanas 17–18','Fechamento editorial','Análise dos apontamentos, ajustes aprovados e preparação dos arquivos finais.'],
              ['Semanas 19–20','Margem técnica','Janela para pendências de fontes, aprovações e refinamentos previstos.'],
            ];
            $mi=$pdo->prepare('INSERT INTO milestones(week_range,title,description) VALUES(?,?,?)');
            foreach($milestones as $m) $mi->execute($m);
            $pdo->prepare('INSERT INTO notifications(title,body,created_at) VALUES(?,?,NOW())')->execute(['Bem-vindos ao projeto','O ambiente de trabalho do livro está pronto. Começaremos pelo capítulo-piloto e só abriremos a próxima etapa após a validação.']);
            $done=true;
        } catch(Throwable $e) {
            if (file_exists($PRIVATE_DIR.'/config.php') && !$done) @unlink($PRIVATE_DIR.'/config.php');
            $error='Falha na instalação: '.$e->getMessage();
        }
    }
}
?>
<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Instalação | O que eu não via</title><link rel="stylesheet" href="assets/style.css"></head>
<body class="login-page"><main class="login-card" style="max-width:620px"><div class="login-brand"><span class="brand-mark">W</span><div>WENDELL SOARES<small style="display:block;color:#7a8794;font-size:10px;letter-spacing:.12em">PROJETO EDITORIAL</small></div></div>
<?php if($done): ?><h1>Portal instalado.</h1><p class="sub">Acesse o portal com os usuários criados. A instalação fica bloqueada automaticamente após a criação dos dados privados.</p><a class="btn full" href="index.php">Entrar no portal</a>
<?php else: ?><h1>Configuração inicial</h1><p class="sub">Preencha os dados do banco MySQL e crie os dois acessos. As senhas não serão exibidas novamente.</p>
<?php if($error): ?><div class="notice error"><?=htmlspecialchars($error,ENT_QUOTES,'UTF-8')?></div><?php endif; ?>
<form method="post">
<h3>Banco de dados MySQL</h3>
<div class="field"><label>Servidor</label><input name="db_host" value="<?=htmlspecialchars($_POST['db_host']??'localhost')?>"></div>
<div class="field"><label>Nome do banco</label><input name="db_name" required value="<?=htmlspecialchars($_POST['db_name']??'')?>"></div>
<div class="field"><label>Usuário do banco</label><input name="db_user" required value="<?=htmlspecialchars($_POST['db_user']??'')?>"></div>
<div class="field"><label>Senha do banco</label><input type="password" name="db_pass"></div>
<hr style="border:0;border-top:1px solid #e7ebef;margin:22px 0">
<h3>Acesso de Wendell</h3>
<div class="field"><label>Nome</label><input name="admin_name" required value="<?=htmlspecialchars($_POST['admin_name']??'Wendell Soares')?>"></div>
<div class="field"><label>E-mail de acesso</label><input type="email" name="admin_email" required value="<?=htmlspecialchars($_POST['admin_email']??'')?>"></div>
<div class="field"><label>Senha (mínimo 10 caracteres)</label><input type="password" name="admin_pass" required minlength="10"></div>
<hr style="border:0;border-top:1px solid #e7ebef;margin:22px 0">
<h3>Acesso de Rosy</h3>
<div class="field"><label>Nome</label><input name="rosy_name" required value="<?=htmlspecialchars($_POST['rosy_name']??'Rosy Cruz')?>"></div>
<div class="field"><label>E-mail de acesso</label><input type="email" name="rosy_email" required value="<?=htmlspecialchars($_POST['rosy_email']??'')?>"></div>
<div class="field"><label>Senha (mínimo 10 caracteres)</label><input type="password" name="rosy_pass" required minlength="10"></div>
<button class="btn gold full" type="submit">Instalar portal</button></form><?php endif; ?></main></body></html>
