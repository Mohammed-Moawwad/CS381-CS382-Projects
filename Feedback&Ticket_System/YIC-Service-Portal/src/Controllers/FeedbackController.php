<?php
declare(strict_types=1);

namespace YIC\Controllers;

use YIC\Core\Request;
use YIC\Models\User;
use YIC\Services\FeedbackService;

final class FeedbackController extends BaseController
{
    public function __construct(private FeedbackService $feedback)
    {
    }

    public function index(Request $request, array $params, ?User $user): array
    {
        return $this->feedback->list($user, [
            'service_id' => $request->query('service_id'), 'rating' => $request->query('rating'), 'status' => $request->query('status'),
            'sentiment' => $request->query('sentiment'), 'q' => $request->query('q'), 'from' => $request->query('from'), 'to' => $request->query('to'),
        ]);
    }

    public function store(Request $request, array $params, ?User $user): array
    {
        return $this->feedback->create($user, $this->input($request));
    }

    public function update(Request $request, array $params, ?User $user): array
    {
        return $this->feedback->update($user, $this->id($params), $this->input($request));
    }

    public function destroy(Request $request, array $params, ?User $user): ?array
    {
        $this->feedback->delete($user, $this->id($params));
        return null;
    }

    public function respond(Request $request, array $params, ?User $user): array
    {
        return $this->feedback->respond($user, $this->id($params), $this->input($request));
    }

    public function status(Request $request, array $params, ?User $user): array
    {
        return $this->feedback->setStatus($user, $this->id($params), $this->input($request));
    }
}
