<?php
declare(strict_types=1);

namespace YIC\Models;

final class Ticket extends BaseModel
{
    public const SLA_HOURS = ['critical' => 4, 'high' => 24, 'medium' => 72, 'low' => 120];
    public const FLOW = ['open' => ['in_progress'], 'in_progress' => ['resolved'], 'resolved' => ['closed', 'open']];

    public function isActive(): bool
    {
        return in_array($this->status, ['open', 'in_progress'], true);
    }

    public function isResolved(): bool
    {
        return in_array($this->status, ['resolved', 'closed'], true);
    }

    public function isOverdue(?int $now = null): bool
    {
        $ageHours = (($now ?? time()) - strtotime((string) $this->created_at)) / 3600;
        return $this->isActive() && $ageHours > self::SLA_HOURS[$this->priority];
    }

    public function canTransitionTo(string $status): bool
    {
        return in_array($status, self::FLOW[$this->status] ?? [], true);
    }

    public function isReportedBy(User $user): bool
    {
        return (int) $this->reporter_id === (int) $user->id;
    }

    public function isAssignedTo(User $user): bool
    {
        return $this->assigned_to !== null && (int) $this->assigned_to === (int) $user->id;
    }

    /** Reporter may edit or cancel only while the ticket is open and not yet assigned. */
    public function isEditableByReporter(User $user): bool
    {
        return $this->isReportedBy($user) && $this->status === 'open' && $this->assigned_to === null;
    }
}
