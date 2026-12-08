<?php
/**
 * Application settings. Override any value with environment variables or a config/config.local.php
 * file that returns a partial array (it is git-ignored, use it for your own passwords).
 */
$config = [
    'app' => [
        'debug' => (bool) (getenv('YIC_DEBUG') ?: false),
        'timezone' => 'Asia/Riyadh',
        'utc_offset' => '+03:00',
    ],
    'db' => [
        'host' => getenv('YIC_DB_HOST') ?: '127.0.0.1',
        'port' => (int) (getenv('YIC_DB_PORT') ?: 3306),
        'name' => getenv('YIC_DB_NAME') ?: 'yic_insights',
        'user' => getenv('YIC_DB_USER') ?: 'yic_app',
        'pass' => getenv('YIC_DB_PASS') !== false ? getenv('YIC_DB_PASS') : 'YicApp@2026',
        'charset' => 'utf8mb4',
    ],
    'session' => [
        'name' => 'YICSESSID',
        'idle_timeout' => 1800,
    ],
    'security' => [
        'max_failed_logins' => 5,
        'lockout_minutes' => 5,
    ],
];

$local = __DIR__ . '/config.local.php';
if (is_file($local)) {
    $config = array_replace_recursive($config, require $local);
}

return $config;
