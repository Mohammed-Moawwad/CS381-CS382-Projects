<?php
declare(strict_types=1);

namespace YIC\Exceptions;

final class AuthenticationException extends HttpException
{
    public function __construct(string $message = 'Please log in.', string $code = 'unauthenticated')
    {
        parent::__construct($code, $message, 401);
    }
}
