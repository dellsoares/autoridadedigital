<?php
declare(strict_types=1);
$PRIVATE_DIR = dirname(__DIR__, 3) . '/rosy-cruz-private';
$configPath = $PRIVATE_DIR . '/config.php';
if (!is_file($configPath)) {
    http_response_code(503);
    exit('Portal ainda não configurado. Acesse setup.php para concluir a instalação.');
}
require_once $configPath;
if (session_status() !== PHP_SESSION_ACTIVE) {
    session_name('rosy_portal_session');
    session_set_cookie_params(['httponly'=>true,'secure'=>!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off','samesite'=>'Lax']);
    session_start();
}
$dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
try {
    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    exit('Não foi possível conectar ao banco. Confira os dados em config.php.');
}
function e($value): string { return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function csrf_token(): string {
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf'];
}
function csrf_input(): string { return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">'; }
function verify_csrf(): void {
    if (!hash_equals($_SESSION['csrf'] ?? '', $_POST['csrf'] ?? '')) {
        http_response_code(419); exit('Sessão expirada. Atualize a página e tente novamente.');
    }
}
function current_user(): ?array { return $_SESSION['user'] ?? null; }
function require_login(): void { if (!current_user()) { header('Location: index.php'); exit; } }
function is_admin(): bool { return (current_user()['role'] ?? '') === 'admin'; }
function flash(string $message, string $type='success'): void { $_SESSION['flash'] = ['message'=>$message,'type'=>$type]; }
function get_flash(): ?array { $f=$_SESSION['flash']??null; unset($_SESSION['flash']); return $f; }
function stage_map(): array {
    return [
        ['name'=>'Capítulo piloto','range'=>'Capítulo 01','chapters'=>[1]],
        ['name'=>'Primeiro lote','range'=>'Capítulos 02 a 04','chapters'=>[2,3,4]],
        ['name'=>'Segundo lote','range'=>'Capítulos 05 a 07','chapters'=>[5,6,7]],
        ['name'=>'Terceiro lote','range'=>'Capítulos 08 a 10','chapters'=>[8,9,10]],
        ['name'=>'Preparação do encerramento','range'=>'Capítulo 11','chapters'=>[11]],
        ['name'=>'Capítulo final','range'=>'Capítulo 12','chapters'=>[12]],
    ];
}
function add_notice(PDO $pdo, string $title, string $body): void {
    $stmt=$pdo->prepare('INSERT INTO notifications (user_id,title,body,created_at) VALUES (NULL,?,?,NOW())');
    $stmt->execute([$title,$body]);
}
function current_stage(PDO $pdo): int {
    $v=$pdo->query('SELECT current_stage FROM project_state WHERE id=1')->fetchColumn();
    return (int)($v === false ? 0 : $v);
}
function current_chapters(PDO $pdo): array {
    $stages=stage_map(); $idx=current_stage($pdo);
    if (!isset($stages[$idx])) return [];
    $ids=$stages[$idx]['chapters']; $marks=implode(',',array_fill(0,count($ids),'?'));
    $stmt=$pdo->prepare("SELECT * FROM chapters WHERE chapter_no IN ($marks) ORDER BY chapter_no");
    $stmt->execute($ids); return $stmt->fetchAll();
}
function human_size(int $bytes): string {
    if ($bytes >= 1048576) return number_format($bytes/1048576,1,',','.').' MB';
    if ($bytes >= 1024) return number_format($bytes/1024,0,',','.').' KB';
    return $bytes.' B';
}
function safe_original_name(string $name): string {
    $name = basename(str_replace('\\','/',$name));
    return mb_substr($name,0,240);
}
