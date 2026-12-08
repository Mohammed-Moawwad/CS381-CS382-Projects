<?php
declare(strict_types=1);

namespace YIC\Exceptions;

final class AuthorizationException extends HttpException
{
    public function __construct(string $message = 'You do not have permission to do that.', string $code = 'forbidden')
    {
        parent::__construct($code, $message, 403);
    }
}
