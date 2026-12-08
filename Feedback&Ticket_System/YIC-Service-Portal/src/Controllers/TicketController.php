<?php
declare(strict_types=1);

namespace YIC\Controllers;

use YIC\Core\Request;
use YIC\Models\User;
use YIC\Services\TicketService;

final class TicketController extends BaseController
{
    public function __construct(private TicketService $tickets)
    {
    }

    public function index(Request $request, array $params, ?User $user): array
    {
        return $this->tickets->list($user, $request->queryAll());
    }

    public function store(Request $request, array $params, ?User $user): array
    {
        return $this->tickets->create($user, $this->input($request));
    }

    public function show(Request $request, array $params, ?User $user): array
    {
        return $this->tickets->show($user, $this->id($params));
    }

    public function update(Request $request, array $params, ?User $user): array
    {
        return $this->tickets->update($user, $this->id($params), $this->input($request));
    }

    public function destroy(Request $request, array $params, ?User $user): ?array
    {
        $this->tickets->delete($user, $this->id($params));
        return null;
    }

    public function assign(Request $request, array $params, ?User $user): array
    {
        return $this->tickets->assign($user, $this->id($params), $this->input($request));
    }

    public function status(Request $request, array $params, ?User $user): array
    {
        return $this->tickets->changeStatus($user, $this->id($params), $this->input($request));
    }

    public function comment(Request $request, array $params, ?User $user): ?array
    {
        $this->tickets->comment($user, $this->id($params), $this->input($request));
        return null;
    }

    public function rate(Request $request, array $params, ?User $user): array
    {
        return $this->tickets->rate($user, $this->id($params), $this->input($request));
    }
}
