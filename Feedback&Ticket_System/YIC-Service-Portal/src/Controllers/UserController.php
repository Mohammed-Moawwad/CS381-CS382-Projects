<?php
declare(strict_types=1);

namespace YIC\Controllers;

use YIC\Core\Request;
use YIC\Models\User;
use YIC\Services\ActivityLogger;
use YIC\Services\UserService;

final class UserController extends BaseController
{
    public function __construct(private UserService $users, private ActivityLogger $activity)
    {
    }

    public function index(Request $request, array $params, ?User $user): array
    {
        return $this->users->list($request->query('q'), $request->query('role'));
    }

    public function store(Request $request, array $params, ?User $user): array
    {
        return $this->users->create($user, $this->input($request));
    }

    public function update(Request $request, array $params, ?User $user): array
    {
        return $this->users->update($user, $this->id($params), $this->input($request));
    }

    public function destroy(Request $request, array $params, ?User $user): ?array
    {
        $this->users->delete($user, $this->id($params));
        return null;
    }

    public function activity(Request $request, array $params, ?User $user): array
    {
        return $this->activity->recent();
    }
}
