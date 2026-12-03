<?php
declare(strict_types=1);
$index = __DIR__ . '/dist/index.html';
if (!is_file($index)) { http_response_code(503); header('Content-Type: text/plain; charset=utf-8'); echo "Frontend build is missing. Run npm ci && npm run build"; exit; }
readfile($index);
