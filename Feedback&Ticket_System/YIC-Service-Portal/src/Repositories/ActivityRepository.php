<?php
declare(strict_types=1);

namespace YIC\Repositories;

use YIC\Core\Database;

final class ActivityRepository
{
    public function __construct(private Database $db)
    {
    }

    public function add(?int $userId, string $action, string $entity, ?int $entityId): void
    {
        $this->db->execute(
            'INSERT INTO activity_log (user_id, action, entity, entity_id) VALUES (?, ?, ?, ?)',
            [$userId, $action, $entity, $entityId]
        );
    }

    public function recent(int $limit = 100): array
    {
        $limit = max(1, min(500, $limit));
        return $this->db->fetchAll(
            "SELECT a.id, a.user_id, COALESCE(u.full_name, 'System') AS user, a.action, a.entity, a.entity_id, a.created_at
             FROM activity_log a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.created_at DESC, a.id DESC LIMIT {$limit}"
        );
    }
}
