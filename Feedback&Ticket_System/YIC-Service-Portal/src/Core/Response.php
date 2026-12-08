<?php
declare(strict_types=1);

namespace YIC\Core;

/** Sends JSON responses using the {ok, data | error} envelope the front end expects. */
final class Response
{
    public static function ok(mixed $data, int $status = 200): void
    {
        self::send(['ok' => true, 'data' => $data], $status);
    }

    public static function error(string $code, string $message, int $status, array $fields = []): void
    {
        $error = ['code' => $code, 'message' => $message];
        if ($fields) {
            $error['fields'] = $fields;
        }
        self::send(['ok' => false, 'error' => $error], $status);
    }

    private static function send(array $payload, int $status): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    }
}
