<?php
declare(strict_types=1);

namespace YIC\Services;

use YIC\Models\User;
use YIC\Repositories\ActivityRepository;

/** Records who did what; shown on the admin activity page. */
final class ActivityLogger
{
    public function __construct(private ActivityRepository $activity)
    {
    }

    public function log(?User $user, string $action, string $entity, ?int $entityId): void
    {
        $this->activity->add($user ? (int) $user->id : null, $action, $entity, $entityId);
    }

    public function recent(): array
    {
        return $this->activity->recent(100);
    }
}
