<?php
declare(strict_types=1);
require_once __DIR__ . '/db.php';
$autoload = dirname(__DIR__) . '/vendor/autoload.php';
if (is_file($autoload)) require_once $autoload;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') { http_response_code(204); exit; }

function body(): array { $v=json_decode(file_get_contents('php://input') ?: '{}',true); return is_array($v)?$v:[]; }
function reply(array $data,int $status=200): never { http_response_code($status); echo json_out($data); exit; }
function method(): string { return $_SERVER['REQUEST_METHOD'] ?? 'GET'; }
function path_info(): string { $p=parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH) ?: '/'; return preg_replace('#/+#','/',$p); }
function origin_ok(): bool {
    $origin=$_SERVER['HTTP_ORIGIN']??''; if(!$origin)return true;
    $host=$_SERVER['HTTP_X_FORWARDED_HOST']??$_SERVER['HTTP_HOST']??'';
    return strtolower((string)parse_url($origin,PHP_URL_HOST))===strtolower(explode(':',$host)[0]);
}
function require_origin(): void { if(!origin_ok()) reply(['error'=>'Недопустимый источник запроса'],403); }
function user_id_from_request(array $b=[]): ?string {
    $u=token_user(); if($u)return $u['id'];
    $cfg=require __DIR__.'/config.php';
    return !empty($cfg['app']['allow_demo_user_switch']) ? (string)($b['userId']??$b['uploaderId']??$_GET['userId']??'u_alexey') : null;
}
function emit_event(array $event,?string $target=null): void {
    $s=db()->prepare('INSERT INTO realtime_events(target_user_id,event_json,created_at) VALUES(?,?,?)');
    $s->execute([$target,json_out($event),now_ms()]);
}
function touch_presence(string $uid): void {
    $expired=db()->prepare('DELETE FROM user_presence WHERE last_ping < ?');
    $expired->execute([now_ms()-45000]);
    $removed=$expired->rowCount();
    $s=db()->prepare('SELECT last_ping FROM user_presence WHERE user_id=?');$s->execute([$uid]);$old=$s->fetchColumn();
    db()->prepare('INSERT INTO user_presence(user_id,last_ping) VALUES(?,?) ON DUPLICATE KEY UPDATE last_ping=VALUES(last_ping)')->execute([$uid,now_ms()]);
    if($removed>0 || !$old) emit_event(['type'=>'presence:update','onlineUserIds'=>online_ids()]);
}
