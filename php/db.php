<?php
declare(strict_types=1);

function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    $cfg = require __DIR__ . '/config.php';
    $d = $cfg['db'];
    if (empty($d['database']) || empty($d['username'])) {
        throw new RuntimeException('MySQL is not configured. Copy php/config.example.php to php/config.local.php.');
    }
    $dsn = !empty($d['socket'])
        ? sprintf('mysql:unix_socket=%s;dbname=%s;charset=%s', $d['socket'], $d['database'], $d['charset'] ?? 'utf8mb4')
        : sprintf('mysql:host=%s;port=%d;dbname=%s;charset=%s', $d['host'], $d['port'], $d['database'], $d['charset'] ?? 'utf8mb4');
    $pdo = new PDO($dsn, $d['username'], $d['password'] ?? '', [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}
function json_value(?string $v, mixed $fallback = null): mixed {
    if ($v === null || $v === '') return $fallback;
    $decoded = json_decode($v, true);
    return json_last_error() === JSON_ERROR_NONE ? $decoded : $fallback;
}
function json_out(mixed $v): string { return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR); }
function user_row(array $r): array {
    return ['id'=>$r['id'],'email'=>$r['email'] ?? null,'name'=>$r['name'],'username'=>$r['username'],'phone'=>$r['phone'],'bio'=>$r['bio'],'avatarUrl'=>$r['avatar_url'],'accentColor'=>$r['accent_color'],'publicKeyJwk'=>$r['public_key_jwk'],'privacy'=>['lastSeen'=>$r['privacy_last_seen'],'avatar'=>$r['privacy_avatar'],'calls'=>$r['privacy_calls'],'hasPasscode'=>!empty($r['passcode_hash'])],'lastSeen'=>(int)$r['last_seen']];
}
function chat_row(array $r): array {
    $out=['id'=>$r['id'],'type'=>$r['type'],'title'=>$r['title'],'username'=>$r['username'],'description'=>$r['description'],'avatarUrl'=>$r['avatar_url'],'accentColor'=>$r['accent_color'],'verified'=>(bool)$r['verified'],'isEncrypted'=>(bool)$r['is_encrypted'],'memberIds'=>json_value($r['member_ids_json'],[]),'pinnedBy'=>json_value($r['pinned_by_json'],[]),'mutedBy'=>json_value($r['muted_by_json'],[]),'unreadBy'=>json_value($r['unread_by_json'],[])];
    if ($r['subscriber_count'] !== null) $out['subscriberCount']=(int)$r['subscriber_count'];
    if ($r['pinned_message_id'] !== null) $out['pinnedMessageId']=$r['pinned_message_id'];
    return $out;
}
function message_row(array $r): array {
    $m=['id'=>$r['id'],'chatId'=>$r['chat_id'],'senderId'=>$r['sender_id'],'text'=>$r['text'],'isEncrypted'=>(bool)$r['is_encrypted'],'createdAt'=>(int)$r['created_at'],'reactions'=>json_value($r['reactions_json'],[]),'readBy'=>json_value($r['read_by_json'],[])];
    foreach (['ciphertext'=>'ciphertext','iv'=>'iv','editedAt'=>'edited_at','replyToId'=>'reply_to_id','forwardedFromName'=>'forwarded_from_name'] as $k=>$col) if ($r[$col] !== null) $m[$k]=in_array($k,['editedAt'])?(int)$r[$col]:$r[$col];
    if ($r['attachments_json']) $m['attachments']=json_value($r['attachments_json'],[]);
    if ($r['poll_json']) $m['poll']=json_value($r['poll_json']);
    return $m;
}
function find_user(string $id): ?array { $s=db()->prepare('SELECT * FROM users WHERE id=?');$s->execute([$id]);$r=$s->fetch();return $r?user_row($r):null; }
function find_email(string $email): ?array { $s=db()->prepare('SELECT * FROM users WHERE LOWER(email)=LOWER(?)');$s->execute([$email]);$r=$s->fetch();return $r?user_row($r):null; }
function find_chat(string $id): ?array { $s=db()->prepare('SELECT * FROM chats WHERE id=?');$s->execute([$id]);$r=$s->fetch();return $r?chat_row($r):null; }
function find_message(string $id): ?array { $s=db()->prepare('SELECT * FROM messages WHERE id=?');$s->execute([$id]);$r=$s->fetch();return $r?message_row($r):null; }
function save_chat(array $c): void {
    $sql='INSERT INTO chats (id,type,title,username,description,avatar_url,accent_color,verified,is_encrypted,subscriber_count,pinned_message_id,member_ids_json,pinned_by_json,muted_by_json,unread_by_json,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE title=VALUES(title),description=VALUES(description),pinned_message_id=VALUES(pinned_message_id),member_ids_json=VALUES(member_ids_json),pinned_by_json=VALUES(pinned_by_json),muted_by_json=VALUES(muted_by_json),unread_by_json=VALUES(unread_by_json),is_encrypted=VALUES(is_encrypted)';
    db()->prepare($sql)->execute([$c['id'],$c['type'],$c['title'],$c['username']??null,$c['description']??'',$c['avatarUrl']??null,$c['accentColor']??'#2AABEE',!empty($c['verified'])?1:0,!empty($c['isEncrypted'])?1:0,$c['subscriberCount']??null,$c['pinnedMessageId']??null,json_out($c['memberIds']??[]),json_out($c['pinnedBy']??[]),json_out($c['mutedBy']??[]),json_out($c['unreadBy']??[]),now_ms()]);
}
function save_message(array $m): void {
    $sql='INSERT INTO messages (id,chat_id,sender_id,text,ciphertext,iv,is_encrypted,created_at,edited_at,reply_to_id,forwarded_from_name,reactions_json,attachments_json,poll_json,read_by_json) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE text=VALUES(text),edited_at=VALUES(edited_at),reactions_json=VALUES(reactions_json),attachments_json=VALUES(attachments_json),poll_json=VALUES(poll_json),read_by_json=VALUES(read_by_json)';
    db()->prepare($sql)->execute([$m['id'],$m['chatId'],$m['senderId'],$m['text']??'',$m['ciphertext']??null,$m['iv']??null,!empty($m['isEncrypted'])?1:0,$m['createdAt']??now_ms(),$m['editedAt']??null,$m['replyToId']??null,$m['forwardedFromName']??null,json_out($m['reactions']??[]),isset($m['attachments'])?json_out($m['attachments']):null,isset($m['poll'])?json_out($m['poll']):null,json_out($m['readBy']??[])]);
}
function now_ms(): int { return (int) floor(microtime(true)*1000); }
function snapshot(array $online=[], array $typing=[]): array {
    if (!$typing) { foreach (db()->query('SELECT chat_id,user_id FROM typing_state WHERE updated_at >= '.(now_ms()-15000))->fetchAll() as $t) $typing[$t['chat_id']][]=$t['user_id']; }
    $users=array_map('user_row',db()->query('SELECT * FROM users ORDER BY created_at')->fetchAll());
    $chats=array_map('chat_row',db()->query('SELECT * FROM chats ORDER BY created_at DESC')->fetchAll());
    $messages=[]; foreach(db()->query('SELECT * FROM messages ORDER BY created_at ASC')->fetchAll() as $r){$m=message_row($r);$messages[$m['chatId']][]=$m;}
    foreach($chats as $c) $messages[$c['id']]??=[];
    return ['users'=>$users,'chats'=>$chats,'messages'=>(object)$messages,'onlineUserIds'=>$online,'typingByChat'=>(object)$typing];
}
function token_user(): ?array {
    $token=''; $h=$_SERVER['HTTP_AUTHORIZATION']??'';
    if (preg_match('/^Bearer\s+(.+)$/i',$h,$m)) $token=trim($m[1]);
    if (!$token) $token=$_COOKIE['telegra_session']??'';
    if (!$token) return null;
    $s=db()->prepare('SELECT user_id,expires_at FROM sessions WHERE token_hash=?');$s->execute([hash('sha256',$token)]);$r=$s->fetch();
    return $r && (int)$r['expires_at']>=now_ms() ? find_user($r['user_id']) : null;
}
