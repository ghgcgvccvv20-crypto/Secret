<?php
declare(strict_types=1);
require_once __DIR__ . '/db.php';
$autoload = dirname(__DIR__) . '/vendor/autoload.php';
if (is_file($autoload)) require_once $autoload;
require_once __DIR__ . '/legacy_scrypt/Hmac.php';
require_once __DIR__ . '/legacy_scrypt/Pbkdf2.php';
require_once __DIR__ . '/legacy_scrypt/Scrypt.php';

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
function online_ids(): array {
    $cut=now_ms()-45000; $s=db()->prepare('SELECT user_id FROM user_presence WHERE last_ping>=?');$s->execute([$cut]);
    return array_values(array_unique(array_merge(['u_maria'],array_column($s->fetchAll(),'user_id'))));
}
function update_chat(array $c): void { save_chat($c); emit_event(['type'=>'chat:updated','chat'=>$c]); }
function update_message_event(array $m): void { save_message($m); emit_event(['type'=>'message:updated','chatId'=>$m['chatId'],'message'=>$m]); }
function toggle_reaction(array $m,string $emoji,string $uid): array {
    $rs=$m['reactions']??[];$found=false;
    foreach($rs as &$r){if($r['emoji']!==$emoji)continue;$found=true;$ids=$r['userIds']??[];
        if(in_array($uid,$ids,true))$r['userIds']=array_values(array_diff($ids,[$uid]));else $r['userIds'][]=$uid;
    }unset($r);
    $rs=array_values(array_filter($rs,fn($r)=>!empty($r['userIds'])));
    if(!$found)$rs[]=['emoji'=>$emoji,'userIds'=>[$uid]];
    $m['reactions']=$rs;return $m;
}
function apply_vote(array $m,string $optionId,string $uid): array {
    if(empty($m['poll']['options']))return $m;
    $target=null;foreach($m['poll']['options'] as $o)if($o['id']===$optionId)$target=$o;
    if(!$target)return $m;
    $already=in_array($uid,$target['voterIds']??[],true);
    foreach($m['poll']['options'] as &$o){
        $ids=$o['voterIds']??[];
        if(!empty($m['poll']['multiple'])){
            if($o['id']===$optionId)$o['voterIds']=$already?array_values(array_diff($ids,[$uid])):array_values(array_unique(array_merge($ids,[$uid])));
        }else{
            $ids=array_values(array_diff($ids,[$uid]));
            if($o['id']===$optionId&&!$already)$ids[]=$uid;
            $o['voterIds']=$ids;
        }
    }unset($o);return $m;
}
function handle_event(string $uid,array $e): void {
    $type=$e['type']??'';
    if(str_starts_with($type,'call:')){
        $p=$e['payload']??[];$p['fromUserId']=$uid;$e['payload']=$p;
        emit_event($e,(string)($p['toUserId']??''));return;
    }
    $chatId=(string)($e['chatId']??'');
    switch($type){
        case 'message:send':
            $c=find_chat($chatId);$m=$e['message']??[];
            if(!$c||empty($m['id'])||find_message((string)$m['id']))return;
            $m['chatId']=$chatId;$m['senderId']=$uid;$m['createdAt']=$m['createdAt']??now_ms();$m['reactions']=$m['reactions']??[];$m['readBy']=[$uid];
            save_message($m);
            foreach($c['memberIds'] as $member)if($member!==$uid)$c['unreadBy'][$member]=($c['unreadBy'][$member]??0)+1;
            save_chat($c);emit_event(['type'=>'message:created','chatId'=>$chatId,'message'=>$m]);emit_event(['type'=>'chat:updated','chat'=>$c]);break;
        case 'message:edit':
            $m=find_message((string)($e['messageId']??''));if(!$m||$m['senderId']!==$uid)return;
            $m['text']=(string)($e['text']??'');$m['editedAt']=now_ms();update_message_event($m);break;
        case 'message:delete':
            $id=(string)($e['messageId']??'');$m=find_message($id);if(!$m)return;
            db()->prepare('DELETE FROM messages WHERE id=?')->execute([$id]);
            $c=find_chat($chatId);if($c&&($c['pinnedMessageId']??null)===$id){unset($c['pinnedMessageId']);save_chat($c);emit_event(['type'=>'chat:updated','chat'=>$c]);}
            emit_event(['type'=>'message:deleted','chatId'=>$chatId,'messageId'=>$id]);break;
        case 'message:react':
            $m=find_message((string)($e['messageId']??''));if($m){$m=toggle_reaction($m,(string)($e['emoji']??''),$uid);update_message_event($m);}break;
        case 'poll:vote':
            $m=find_message((string)($e['messageId']??''));if($m){$m=apply_vote($m,(string)($e['optionId']??''),$uid);update_message_event($m);}break;
        case 'chat:read':
            $c=find_chat($chatId);if(!$c)return;$c['unreadBy'][$uid]=0;save_chat($c);emit_event(['type'=>'chat:updated','chat'=>$c]);
            $s=db()->prepare('SELECT * FROM messages WHERE chat_id=? ORDER BY created_at');$s->execute([$chatId]);
            foreach($s->fetchAll() as $r){$m=message_row($r);if(!in_array($uid,$m['readBy'],true)){$m['readBy'][]=$uid;save_message($m);emit_event(['type'=>'message:updated','chatId'=>$chatId,'message'=>$m]);}}break;
        case 'chat:typing':
            if(!empty($e['isTyping'])) db()->prepare('INSERT INTO typing_state(chat_id,user_id,updated_at) VALUES(?,?,?) ON DUPLICATE KEY UPDATE updated_at=VALUES(updated_at)')->execute([$chatId,$uid,now_ms()]); else db()->prepare('DELETE FROM typing_state WHERE chat_id=? AND user_id=?')->execute([$chatId,$uid]);
            $s=db()->prepare('SELECT user_id FROM typing_state WHERE chat_id=? AND updated_at>=?');$s->execute([$chatId,now_ms()-15000]);emit_event(['type'=>'typing:update','chatId'=>$chatId,'userIds'=>array_column($s->fetchAll(),'user_id')]);break;
        case 'chat:pin_message':
            $c=find_chat($chatId);if($c){if(!empty($e['messageId']))$c['pinnedMessageId']=$e['messageId'];else unset($c['pinnedMessageId']);update_chat($c);}break;
        case 'chat:toggle_pin':
        case 'chat:toggle_mute':
            $c=find_chat($chatId);if(!$c)return;$key=$type==='chat:toggle_pin'?'pinnedBy':'mutedBy';
            $c[$key]=in_array($uid,$c[$key],true)?array_values(array_diff($c[$key],[$uid])):array_merge($c[$key],[$uid]);update_chat($c);break;
        case 'chat:create':
            $c=$e['chat']??[];if(empty($c['id'])||find_chat($c['id']))return;
            $c['memberIds']=$c['memberIds']??[];if(!in_array($uid,$c['memberIds'],true))array_unshift($c['memberIds'],$uid);
            $c['pinnedBy']=$c['pinnedBy']??[];$c['mutedBy']=$c['mutedBy']??[];$c['unreadBy']=$c['unreadBy']??[];save_chat($c);emit_event(['type'=>'chat:created','chat'=>$c]);break;
        case 'profile:update':
            $old=find_user($uid);if(!$old)return;$b=['name'=>trim((string)($e['name']??$old['name'])),'username'=>trim((string)($e['username']??$old['username'])),'bio'=>trim((string)($e['bio']??$old['bio'])),'avatar_url'=>$e['avatarUrl']??$old['avatarUrl'],'public_key_jwk'=>$e['publicKeyJwk']??$old['publicKeyJwk']];
            if($b['username']!==''&&$b['username'][0]!=='@')$b['username']='@'.$b['username'];
            $s=db()->prepare('UPDATE users SET name=?,username=?,bio=?,avatar_url=?,public_key_jwk=? WHERE id=?');$s->execute([$b['name'],$b['username'],$b['bio'],$b['avatar_url'],$b['public_key_jwk'],$uid]);
            $u=find_user($uid);emit_event(['type'=>'user:updated','user'=>$u]);break;
    }
}
function send_code_email(string $to,string $code): bool {
    $cfg=require __DIR__.'/config.php';$s=$cfg['smtp']??[];
    if(empty($s['host'])||empty($s['username'])||empty($s['password'])||empty($s['from']))return false;
    if(!class_exists(\PHPMailer\PHPMailer\PHPMailer::class))throw new RuntimeException('Установите PHPMailer командой composer install.');
    $mail=new \PHPMailer\PHPMailer\PHPMailer(true);$mail->isSMTP();$mail->Host=$s['host'];$mail->Port=(int)($s['port']??465);$mail->SMTPAuth=true;$mail->Username=$s['username'];$mail->Password=$s['password'];$mail->SMTPSecure=!empty($s['secure'])?\PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS:\PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;$mail->CharSet='UTF-8';$mail->setFrom($s['from'],$s['from_name']??'Телегра');$mail->addAddress($to);$mail->Subject='Код подтверждения Телегра: '.$code;$mail->Body='Ваш одноразовый код для входа в Телегра: '.$code."\nКод действует 10 минут. Никому не сообщайте его.";$mail->send();return true;
}
try {
    $path=path_info();$method=method();$b=body();
    if($path==='/api/health'&&$method==='GET'){db()->query('SELECT 1');$cfg=require __DIR__.'/config.php';reply(['ok'=>true,'db'=>'mysql','smtpConfigured'=>!empty($cfg['smtp']['host'])&&!empty($cfg['smtp']['username'])&&!empty($cfg['smtp']['password']),'onlineUsers'=>count(online_ids())]);}
    if($path==='/api/snapshot'&&$method==='GET'){$snap=snapshot(online_ids());$snap['realtimeSeq']=(int)db()->query('SELECT COALESCE(MAX(seq),0) FROM realtime_events')->fetchColumn();reply($snap);}
    if($path==='/api/auth/session'&&$method==='GET'){$u=token_user();reply(['authenticated'=>(bool)$u,'user'=>$u]);}
    if($path==='/api/auth/request-code'&&$method==='POST'){
        require_origin();$email=strtolower(trim((string)($b['email']??'')));if(!filter_var($email,FILTER_VALIDATE_EMAIL))reply(['error'=>'Введите корректный адрес электронной почты'],400);
        $code=(string)random_int(100000,999999);$salt=bin2hex(random_bytes(16));$hash=hash_pbkdf2('sha256',$code,$salt,120000,64);$s=db()->prepare('INSERT INTO auth_codes(email,code_hash,salt,expires_at,attempts) VALUES(?,?,?,?,0) ON DUPLICATE KEY UPDATE code_hash=VALUES(code_hash),salt=VALUES(salt),expires_at=VALUES(expires_at),attempts=0');$s->execute([$email,$hash,$salt,now_ms()+600000]);
        $cfg=require __DIR__.'/config.php';$smtp=!empty($cfg['smtp']['host'])&&!empty($cfg['smtp']['username'])&&!empty($cfg['smtp']['password']);
        if($smtp){send_code_email($email,$code);$preview=null;}else{$preview=$code;}
        reply(['ok'=>true,'isNewUser'=>!find_email($email),'smtpConfigured'=>$smtp,'previewCode'=>$preview]);
    }
    if($path==='/api/auth/verify-code'&&$method==='POST'){
        require_origin();$email=strtolower(trim((string)($b['email']??'')));$code=trim((string)($b['code']??''));$s=db()->prepare('SELECT * FROM auth_codes WHERE email=?');$s->execute([$email]);$r=$s->fetch();
        if(!$r)reply(['error'=>'Код подтверждения не найден. Запросите новый.'],400);
        if((int)$r['expires_at']<now_ms()){$d=db()->prepare('DELETE FROM auth_codes WHERE email=?');$d->execute([$email]);reply(['error'=>'Срок действия кода истёк. Запросите новый.'],400);}
        if((int)$r['attempts']>=5)reply(['error'=>'Слишком много попыток. Запросите новый код.'],400);
        $valid=hash_equals($r['code_hash'],hash_pbkdf2('sha256',$code,$r['salt'],120000,64));
        if(!$valid){db()->prepare('UPDATE auth_codes SET attempts=attempts+1 WHERE email=?')->execute([$email]);reply(['error'=>'Неверный код подтверждения.'],400);}
        db()->prepare('DELETE FROM auth_codes WHERE email=?')->execute([$email]);$u=find_email($email);$isNew=false;
        if(!$u){$name=trim((string)($b['name']??''));if(mb_strlen($name)<2)reply(['error'=>'Введите ваше имя (минимум 2 символа)'],400);$id='u_'.bin2hex(random_bytes(6));$username='@'.strtolower(preg_replace('/[^a-z0-9_]/i','',(string)($b['username']??explode('@',$email)[0])));if(strlen($username)<3)$username='@user_'.substr($id,2,5);$dup=db()->prepare('SELECT id FROM users WHERE LOWER(username)=LOWER(?)');$dup->execute([$username]);if($dup->fetch())$username.='_'.substr($id,2,4);
            $palette=['#2AABEE','#0EA5E9','#6366F1','#10B981','#F59E0B','#EC4899'];$now=now_ms();$s=db()->prepare("INSERT INTO users(id,email,name,username,phone,bio,avatar_url,accent_color,last_seen,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)");$s->execute([$id,$email,$name,$username,'','В сети через Телегра',$b['avatarUrl']??null,$palette[array_rand($palette)],$now,$now]);$u=find_user($id);$isNew=true;
            $c=['id'=>'chat_saved_'.$id,'type'=>'saved','title'=>'Избранное','description'=>'Личное облачное хранилище заметок и файлов.','accentColor'=>'#2AABEE','memberIds'=>[$id],'pinnedBy'=>[$id],'mutedBy'=>[],'unreadBy'=>[]];save_chat($c);
            $s=db()->prepare("SELECT * FROM chats WHERE id IN ('chat_product','chat_arch')");foreach($s->fetchAll() as $r){$c=chat_row($r);$c['memberIds'][]=$id;save_chat($c);emit_event(['type'=>'chat:updated','chat'=>$c]);}
            emit_event(['type'=>'user:created','user'=>$u]);
        }
        $token=bin2hex(random_bytes(32));db()->prepare('INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)')->execute([hash('sha256',$token),$u['id'],now_ms(),now_ms()+2592000000]);
        setcookie('telegra_session',$token,['expires'=>time()+2592000,'path'=>'/','secure'=>(!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off'),'httponly'=>true,'samesite'=>'Lax']);reply(['ok'=>true,'isNew'=>$isNew,'user'=>$u,'token'=>$token]);
    }
    if($path==='/api/auth/logout'&&$method==='POST'){require_origin();$token=$_COOKIE['telegra_session']??'';$h=$_SERVER['HTTP_AUTHORIZATION']??'';if(preg_match('/^Bearer\s+(.+)$/i',$h,$m))$token=trim($m[1]);if($token)db()->prepare('DELETE FROM sessions WHERE token_hash=?')->execute([hash('sha256',$token)]);setcookie('telegra_session','',['expires'=>1,'path'=>'/']);reply(['ok'=>true]);}
    if($path==='/api/users/search'&&$method==='GET'){$q=trim((string)($_GET['q']??''));$q=ltrim($q,'@');if(!$q)reply(['users'=>[]]);$s=db()->prepare('SELECT * FROM users WHERE LOWER(username) LIKE ? OR LOWER(name) LIKE ? ORDER BY name LIMIT 20');$s->execute(['%'.mb_strtolower($q).'%','%'.mb_strtolower($q).'%']);reply(['users'=>array_map('user_row',$s->fetchAll())]);}
    if($path==='/api/privacy'&&$method==='PUT'){require_origin();$uid=user_id_from_request($b);if(!$uid||!($u=find_user($uid)))reply(['error'=>'Пользователь не найден'],401);$p=$b['privacy']??[];$allowed=['everyone','contacts','nobody'];foreach(['lastSeen','avatar','calls'] as $k)if(!in_array($p[$k]??'', $allowed,true))reply(['error'=>'Некорректные настройки приватности'],400);
        $pass=$b['newPasscode']??'__unchanged__';if($pass==='__unchanged__')$sql='UPDATE users SET privacy_last_seen=?,privacy_avatar=?,privacy_calls=? WHERE id=?';else{$ph=$pass?password_hash((string)$pass,PASSWORD_DEFAULT):null;$sql='UPDATE users SET privacy_last_seen=?,privacy_avatar=?,privacy_calls=?,passcode_hash=? WHERE id=?';}
        $args=[$p['lastSeen'],$p['avatar'],$p['calls']];if($pass!=='__unchanged__')$args[]=$ph;$args[]=$uid;db()->prepare($sql)->execute($args);$u=find_user($uid);emit_event(['type'=>'user:updated','user'=>$u]);reply(['ok'=>true,'user'=>$u]);}
    if($path==='/api/privacy/verify-passcode'&&$method==='POST'){
        require_origin();$uid=user_id_from_request($b);if(!$uid||!find_user($uid))reply(['ok'=>false,'error'=>'Пользователь не найден'],401);$passcode=(string)($b['passcode']??'');
        $s=db()->prepare('SELECT passcode_hash FROM users WHERE id=?');$s->execute([$uid]);$r=$s->fetch();
        $stored=$r['passcode_hash']??null;$ok=!$stored||password_verify($passcode,$stored);
        if(!$ok && str_contains($stored,':')){
            [$salt,$expected]=explode(':',$stored,2);
            try{$actual=bin2hex(\Cast\Crypto\Scrypt\Scrypt::calc($passcode,$salt,16384,8,1,32));$ok=hash_equals($expected,$actual);
                if($ok)db()->prepare('UPDATE users SET passcode_hash=? WHERE id=?')->execute([password_hash($passcode,PASSWORD_DEFAULT),$uid]);
            }catch(Throwable $e){error_log('[Telegra] Legacy scrypt verification failed: '.$e->getMessage());}
        }
        reply($ok?['ok'=>true]:['ok'=>false,'error'=>'Неверный код-пароль'],$ok?200:403);
    }
    if($path==='/api/realtime/event'&&$method==='POST'){require_origin();$uid=user_id_from_request($b);if(!$uid||!find_user($uid))reply(['error'=>'Пользователь не найден'],401);touch_presence($uid);handle_event($uid,$b['event']??[]);reply(['ok'=>true]);}
    if($path==='/api/realtime/poll'&&$method==='GET'){
        $uid=user_id_from_request();if(!$uid||!find_user($uid))reply(['seq'=>0,'events'=>[]]);$since=max(0,(int)($_GET['since']??0));$start=microtime(true);
        touch_presence($uid);
        do{$s=db()->prepare('SELECT seq,event_json FROM realtime_events WHERE seq>? AND (target_user_id IS NULL OR target_user_id=?) ORDER BY seq ASC LIMIT 250');$s->execute([$since,$uid]);$rows=$s->fetchAll();if($rows){$events=array_map(fn($r)=>json_decode($r['event_json'],true),$rows);reply(['seq'=>(int)end($rows)['seq'],'events'=>$events]);}usleep(350000); }while(microtime(true)-$start<18);
        reply(['seq'=>$since,'events'=>[]]);
    }
    if($path==='/api/upload'&&$method==='POST'){
        require_origin();$name=basename((string)($b['name']??'file.bin'));$mime=(string)($b['mimeType']??'application/octet-stream');$data=(string)($b['dataBase64']??'');if(!$data)reply(['error'=>'Пустой файл'],400);$raw=base64_decode(str_contains($data,',')?substr($data,strpos($data,',')+1):$data,true);if($raw===false)reply(['error'=>'Некорректный файл'],400);
        $cfg=require __DIR__.'/config.php';if(strlen($raw)>($cfg['app']['max_upload_bytes']??26214400))reply(['error'=>'Размер файла не должен превышать 25 МБ'],413);
        $uid=user_id_from_request($b);if(!$uid||!find_user($uid))reply(['error'=>'Пользователь не найден'],401);$id='file_'.bin2hex(random_bytes(8));$safe=preg_replace('/[^a-zA-Z0-9._-]/','_',$name);$dir=$cfg['app']['upload_dir'];if(!is_dir($dir))mkdir($dir,0750,true);$stored=$id.'_'.$safe;if(file_put_contents($dir.'/'.$stored,$raw)===false)reply(['error'=>'Не удалось сохранить файл'],500);
        db()->prepare('INSERT INTO uploaded_files(id,uploader_id,original_name,mime_type,size,stored_name,created_at) VALUES(?,?,?,?,?,?,?)')->execute([$id,$uid,$name,$mime,strlen($raw),$stored,now_ms()]);reply(['id'=>$id,'url'=>'/api/files/'.$id,'name'=>$name,'mimeType'=>$mime,'size'=>strlen($raw)]);
    }
    if(preg_match('#^/api/files/([a-zA-Z0-9_-]+)$#',$path,$m)&&$method==='GET'){
        $s=db()->prepare('SELECT * FROM uploaded_files WHERE id=?');$s->execute([$m[1]]);$r=$s->fetch();if(!$r)reply(['error'=>'Файл не найден'],404);$cfg=require __DIR__.'/config.php';$file=$cfg['app']['upload_dir'].'/'.$r['stored_name'];if(!is_file($file))reply(['error'=>'Файл не найден на диске'],404);
        $mime=strtolower($r['mime_type']);if(preg_match('/html|svg|javascript|xml/',$mime))$mime='application/octet-stream';header('Content-Type: '.$mime);header('X-Content-Type-Options: nosniff');if(($_GET['download']??'')==='1'||$mime==='application/octet-stream')header('Content-Disposition: attachment; filename*=UTF-8\'\''.rawurlencode($r['original_name']));readfile($file);exit;
    }
    reply(['error'=>'Маршрут не найден','path'=>$path],404);
} catch(Throwable $e) {
    error_log('[Telegra PHP] '.$e->getMessage());
    reply(['error'=>getenv('APP_DEBUG')==='true'?$e->getMessage():'Внутренняя ошибка сервера'],500);
}
