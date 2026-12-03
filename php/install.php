<?php
declare(strict_types=1);
require_once __DIR__.'/db.php';
$schema=file_get_contents(__DIR__.'/schema.sql');
foreach(array_filter(array_map('trim',preg_split('/;\\s*(?:\\r?\\n|$)/',$schema))) as $statement) db()->exec($statement);
db()->exec("CREATE TABLE IF NOT EXISTS typing_state (chat_id VARCHAR(128) NOT NULL,user_id VARCHAR(128) NOT NULL,updated_at BIGINT NOT NULL,PRIMARY KEY(chat_id,user_id),INDEX idx_typing_updated(updated_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
$count=(int)db()->query('SELECT COUNT(*) FROM users')->fetchColumn();
if($count===0){
 $now=now_ms();
 $users=[
 ['u_alexey','alexey@telegra.local','Алексей Морозов','@alexey_morozov','+7 (999) 412-80-15','Продуктовый дизайнер. Проектирую быстрые интерфейсы и дизайн-системы.','/src/assets/images/avatar_alexey_1796247798918.jpg','#2AABEE',$now],
 ['u_maria','maria@telegra.local','Мария Соколова','@maria_arch','+7 (916) 704-22-91','Архитектор жилых и общественных пространств · бюро Nordform.','/src/assets/images/avatar_maria_1796247801182.jpg','#0EA5E9',$now-120000],
 ['u_dmitry','dmitry@telegra.local','Дмитрий Волков','@dmitry_dev','+7 (926) 519-03-44','Full-stack разработчик · TypeScript, WebSockets, распределённые системы.',null,'#6366F1',$now-900000],
 ['u_elena','elena@telegra.local','Елена Крылова','@elena_pm','+7 (903) 881-17-60','Руководитель продукта. Собираю релизы без лишних созвонов.',null,'#10B981',$now-3600000]
 ];
 $s=db()->prepare('INSERT INTO users(id,email,name,username,phone,bio,avatar_url,accent_color,last_seen,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)'); foreach($users as $u)$s->execute([...$u,$now]);
 $chats=[
 ['chat_saved','saved','Избранное',null,'Личное облачное хранилище заметок, ссылок и важных файлов.',null,'#2AABEE',0,0,null,null,['u_alexey'],['u_alexey'],[],[]],
 ['chat_maria','direct','Мария Соколова',null,'',null,'#0EA5E9',0,0,null,'msg_m3',['u_alexey','u_maria'],['u_alexey'],[],[]],
 ['chat_product','group','Команда Продукта','@product_core','Обсуждение спринтов, прототипов и релизных сборок веб-платформы.',null,'#6366F1',0,0,null,'msg_p2',['u_alexey','u_maria','u_dmitry','u_elena'],[],[],[]],
 ['chat_arch','channel','Архитектура и Дизайн','@nordic_arch','Ежедневная подборка скандинавской архитектуры, интерьеров и минималистичных решений.','/src/assets/images/avatar_channel_arch_1796247800240.jpg','#0284C7',1,0,2480,null,['u_alexey','u_maria','u_dmitry','u_elena'],[],[],['u_alexey'=>1]],
 ['chat_dmitry','direct','Дмитрий Волков',null,'',null,'#6366F1',0,0,null,null,['u_alexey','u_dmitry'],[],[],[]],
 ['chat_elena','direct','Елена Крылова',null,'',null,'#10B981',0,0,null,null,['u_alexey','u_elena'],[],['u_alexey'],[]]
 ];
 $s=db()->prepare('INSERT INTO chats(id,type,title,username,description,avatar_url,accent_color,verified,is_encrypted,subscriber_count,pinned_message_id,member_ids_json,pinned_by_json,muted_by_json,unread_by_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'); foreach($chats as $c)$s->execute([...array_slice($c,0,11),json_out($c[11]),json_out($c[12]),json_out($c[13]),json_out($c[14]),$now]);
 $messages=[
 ['msg_s1','chat_saved','u_alexey',"Чеклист перед презентацией:\\n1. Проверить адаптивность сетки на 390px\\n2. Сверить контраст тёмной темы\\n3. Подготовить ссылки на макеты",$now-93600000,null,null,null,[],null,null,['u_alexey']],
 ['msg_m1','chat_maria','u_maria','Алексей, доброе утро! Отправила финальные визуализации павильона в Карелии.',$now-97200000,null,null,null,[['emoji'=>'👍','userIds'=>['u_alexey']]],null,null,['u_alexey','u_maria']],
 ['msg_m2','chat_maria','u_alexey','Получил, сейчас посмотрю на большом экране. Как вам свет на рассвете получился?',$now-90000000,null,null,'msg_m1',[],null,null,['u_alexey','u_maria']],
 ['msg_m3','chat_maria','u_maria','Собрали утренний рендер с мягким туманом — заказчику очень понравилась терраса.',$now-10800000,null,null,null,[],null,null,['u_alexey','u_maria']],
 ['msg_m4','chat_maria','u_maria','Если будет удобно, созвонимся в 16:00 обсудить интерактивную карту объекта.',$now-2520000,null,null,null,[],null,null,['u_alexey','u_maria']],
 ['msg_p1','chat_product','u_elena','Коллеги, обновили дорожную карту на декабрь. Все основные задачи по WebSocket-синхронизации уже в тесте.',$now-90000000,null,null,null,[['emoji'=>'👏','userIds'=>['u_alexey','u_dmitry']]],null,null,['u_alexey','u_maria','u_dmitry','u_elena']],
 ['msg_p2','chat_product','u_dmitry','Спецификация протокола реального времени и структура событий в прикреплённом документе.',$now-18000000,null,null,null,[],null,null,['u_alexey','u_maria','u_dmitry','u_elena']],
 ['msg_d1','chat_dmitry','u_dmitry','Привет! Поднял WebSocket-сервер на одном порту с Express, пинг стабильный.',$now-1320000,null,null,null,[],null,null,['u_dmitry']],
 ['msg_e1','chat_elena','u_elena','Спасибо за обновлённые иконки папок, выглядят очень чисто!',$now-172800000,null,null,null,[['emoji'=>'👍','userIds'=>['u_alexey']]],null,null,['u_alexey','u_elena']]
 ];
 $s=db()->prepare('INSERT INTO messages(id,chat_id,sender_id,text,created_at,edited_at,reply_to_id,forwarded_from_name,reactions_json,attachments_json,poll_json,read_by_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)'); foreach($messages as $m)$s->execute([$m[0],$m[1],$m[2],$m[3],$m[4],$m[5],$m[6],$m[7],json_out($m[8]),$m[9]===null?null:json_out($m[9]),$m[10]===null?null:json_out($m[10]),json_out($m[11])]);
 echo "MySQL schema installed and demo data seeded.\\n";
}else echo "MySQL schema installed. Existing users detected; seed data was not inserted.\\n";
