<?php
declare(strict_types=1);

/**
 * Front controller: every /api/* request lands here.
 * Boots the container, starts the session, dispatches the route and turns any error into a JSON envelope.
 */

use YIC\Core\Autoloader;
use YIC\Core\Config;
use YIC\Core\Container;
use YIC\Core\Database;
use YIC\Core\Request;
use YIC\Core\Response;
use YIC\Core\Router;
use YIC\Core\Session;
use YIC\Exceptions\HttpException;

$root = dirname(__DIR__);
require $root . '/src/Core/Autoloader.php';
Autoloader::register($root . '/src');

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
header_remove('X-Powered-By');

$config = new Config(require $root . '/config/config.php');
date_default_timezone_set((string) $config->get('app.timezone'));
$debug = (bool) $config->get('app.debug');

try {
    $container = new Container();
    $container->set($config);
    $container->set(Database::getInstance($config));
    $request = Request::fromGlobals();
    $container->set($request);

    $container->get(Session::class)->start();

    $router = new Router($container);
    $router->loadRoutes(require $root . '/config/routes.php');
    $router->dispatch($request);
} catch (HttpException $e) {
    Response::error($e->errorCode(), $e->getMessage(), $e->status(), $e->fields());
} catch (PDOException $e) {
    error_log('[YIC] Database error: ' . $e->getMessage());
    Response::error('database_error', $debug ? $e->getMessage() : 'A database error occurred. Please try again later.', 500);
} catch (Throwable $e) {
    error_log('[YIC] ' . $e::class . ': ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    Response::error('server_error', $debug ? $e->getMessage() : 'Unexpected server error.', 500);
}
