<?php
declare(strict_types=1);
/**
 * Copy to config.local.php and fill in the values. Keep config.local.php out of Git.
 */
return [
    'db' => [
        'host' => 'localhost',
        'socket' => '', // Optional MySQL Unix socket path, e.g. /tmp/mysql.sock
        'port' => 3306,
        'database' => 'YOUR_DATABASE',
        'username' => 'YOUR_USERNAME',
        'password' => 'YOUR_PASSWORD',
        'charset' => 'utf8mb4',
    ],
    'app' => [
        'session_days' => 30,
        'upload_dir' => dirname(__DIR__) . '/storage/uploads',
        'max_upload_bytes' => 25 * 1024 * 1024,
        'allow_demo_user_switch' => true,
    ],
    'smtp' => [
        'host' => '',
        'port' => 465,
        'secure' => true,
        'username' => '',
        'password' => '',
        'from' => '',
        'from_name' => 'Телегра',
    ],
    'gemini_api_key' => '',
];
