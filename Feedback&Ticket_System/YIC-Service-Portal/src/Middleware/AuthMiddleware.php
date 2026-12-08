<?php
declare(strict_types=1);

namespace YIC\Middleware;

use YIC\Exceptions\AuthenticationException;
use YIC\Models\User;
use YIC\Services\AuthService;

/** Rejects the request with 401 unless a valid, active user is logged in. */
final class AuthMiddleware
{
    public function __construct(private AuthService $auth)
    {
    }

    public function handle(): User
    {
        return $this->auth->currentUser() ?? throw new AuthenticationException();
    }
}
