<?php
declare(strict_types=1);

namespace YIC\Core;

use YIC\Exceptions\NotFoundException;
use YIC\Middleware\AuthMiddleware;
use YIC\Middleware\CsrfMiddleware;
use YIC\Middleware\RoleMiddleware;

/**
 * Matches the request to a route, runs the middleware (CSRF, authentication, role check),
 * calls the controller method and wraps its return value in the JSON envelope.
 * Access is 'public', 'any' (any logged-in user) or a list of allowed roles.
 */
final class Router
{
    /** @var array<int, array{method:string, regex:string, handler:string, access:string|array}> */
    private array $routes = [];

    public function __construct(private Container $container)
    {
    }

    public function add(string $method, string $pattern, string $handler, string|array $access): void
    {
        $regex = '#^' . preg_replace('#:(\w+)#', '(?P<$1>[^/]+)', $pattern) . '$#';
        $this->routes[] = ['method' => $method, 'regex' => $regex, 'handler' => $handler, 'access' => $access];
    }

    public function loadRoutes(array $definitions): void
    {
        foreach ($definitions as [$method, $pattern, $handler, $access]) {
            $this->add($method, $pattern, $handler, $access);
        }
    }

    public function dispatch(Request $request): void
    {
        foreach ($this->routes as $route) {
            if ($route['method'] !== $request->method() || !preg_match($route['regex'], $request->path(), $matches)) {
                continue;
            }
            $params = array_filter($matches, 'is_string', ARRAY_FILTER_USE_KEY);

            $this->container->get(CsrfMiddleware::class)->handle($request);
            $user = null;
            if ($route['access'] !== 'public') {
                $user = $this->container->get(AuthMiddleware::class)->handle();
                if (is_array($route['access'])) {
                    $this->container->get(RoleMiddleware::class)->handle($user, $route['access']);
                }
            }

            [$controllerName, $action] = explode('@', $route['handler']);
            $controller = $this->container->get('YIC\\Controllers\\' . $controllerName);
            Response::ok($controller->$action($request, $params, $user));
            return;
        }
        throw new NotFoundException('Endpoint not found.');
    }
}
