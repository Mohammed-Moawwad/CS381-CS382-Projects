<?php
// Development router for PHP's built-in server:
//   php -S 127.0.0.1:8089 -t Project/YIC-Service-Portal Project/YIC-Service-Portal/tests/dev-router.php
// Apache/Laragon uses api/.htaccess instead.
$path = (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
if (preg_match('#^/api(/|$)#', $path)) {
    require __DIR__ . '/../api/index.php';
    return true;
}
return false;
