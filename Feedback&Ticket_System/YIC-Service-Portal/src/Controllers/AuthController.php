<?php
declare(strict_types=1);

namespace YIC\Controllers;

use YIC\Core\Request;
use YIC\Core\Session;
use YIC\Models\User;
use YIC\Services\AuthService;

final class AuthController extends BaseController
{
    public function __construct(private AuthService $auth, private Session $session)
    {
    }

    public function csrf(Request $request, array $params, ?User $user): array
    {
        return ['token' => $this->session->csrfToken()];
    }

    public function me(Request $request, array $params, ?User $user): ?array
    {
        $current = $this->auth->currentUser();
        return $current ? $current->toPublic() : null;
    }

    public function login(Request $request, array $params, ?User $user): array
    {
        return $this->auth->login($this->input($request))->toPublic();
    }

    public function logout(Request $request, array $params, ?User $user): ?array
    {
        $this->auth->logout();
        return null;
    }

    public function register(Request $request, array $params, ?User $user): array
    {
        return $this->auth->register($this->input($request))->toPublic();
    }

    public function updateProfile(Request $request, array $params, ?User $user): array
    {
        return $this->auth->updateProfile($user, $this->input($request))->toPublic();
    }

    public function changePassword(Request $request, array $params, ?User $user): ?array
    {
        $this->auth->changePassword($user, $this->input($request));
        return null;
    }
}
