<?php
declare(strict_types=1);

namespace YIC\Controllers;

use YIC\Core\Request;
use YIC\Models\User;
use YIC\Services\AnalyticsService;

final class AnalyticsController extends BaseController
{
    public function __construct(private AnalyticsService $analytics)
    {
    }

    public function overview(Request $request, array $params, ?User $user): array
    {
        return $this->analytics->overview($request->queryAll());
    }

    public function feedback(Request $request, array $params, ?User $user): array
    {
        return $this->analytics->feedback($request->queryAll());
    }

    public function tickets(Request $request, array $params, ?User $user): array
    {
        return $this->analytics->tickets($request->queryAll());
    }

    public function compare(Request $request, array $params, ?User $user): array
    {
        return $this->analytics->compare($request->queryAll());
    }
}
