<?php
declare(strict_types=1);

namespace YIC\Controllers;

use YIC\Core\Request;

/** Controllers stay thin: read input, call one service, return plain data (the router builds the JSON). */
abstract class BaseController
{
    protected function id(array $params, string $name = 'id'): int
    {
        return (int) ($params[$name] ?? 0);
    }

    protected function input(Request $request): array
    {
        return $request->body();
    }
}
