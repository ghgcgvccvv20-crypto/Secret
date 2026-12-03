<?php
declare(strict_types=1);
require_once __DIR__ . '/../db.php';
$s = snapshot(['u_alexey']);
if (count($s['users']) !== 4) throw new RuntimeException('Expected four seeded users');
if (count($s['chats']) !== 6) throw new RuntimeException('Expected six seeded chats');
if (!find_user('u_alexey') || !find_chat('chat_maria') || !find_message('msg_m3')) {
    throw new RuntimeException('Seeded messenger records are incomplete');
}
echo "MySQL schema, seed data and snapshot smoke test passed\n";
