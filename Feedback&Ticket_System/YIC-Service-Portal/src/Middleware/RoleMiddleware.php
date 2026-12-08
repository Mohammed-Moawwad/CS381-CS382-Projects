<?php
declare(strict_types=1);

namespace YIC\Middleware;

use YIC\Exceptions\AuthorizationException;
use YIC\Models\User;

/** Rejects the request with 403 unless the user has one of the allowed roles. */
final class RoleMiddleware
{
    public function handle(User $user, array $roles): void
    {
        if (!in_array($user->role, $roles, true)) {
            throw new AuthorizationException();
        }
    }
}
