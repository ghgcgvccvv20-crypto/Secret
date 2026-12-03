<?php
declare(strict_types=1);
require_once __DIR__ . '/../legacy_scrypt/Hmac.php';
require_once __DIR__ . '/../legacy_scrypt/Pbkdf2.php';
require_once __DIR__ . '/../legacy_scrypt/Scrypt.php';

$expected = '77d6576238657b203b19ca42c18a0497f16b4844e3074ae8dfdffa3fede21442fcd0069ded0948f8326a753a0fc81f17e8d3e0fb2e0d3628cf35e20c38d18906';
$actual = bin2hex(\Cast\Crypto\Scrypt\Scrypt::calc('', '', 16, 1, 1, 64));
if (!hash_equals($expected, $actual)) {
    fwrite(STDERR, "Scrypt RFC test vector failed\n");
    exit(1);
}
echo "Scrypt RFC test vector passed\n";
