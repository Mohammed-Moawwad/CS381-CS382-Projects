<?php
declare(strict_types=1);

namespace YIC\Repositories;

use YIC\Models\Feedback;

final class FeedbackRepository extends BaseRepository
{
    protected string $table = 'feedback';
    protected array $fillable = ['user_id', 'service_id', 'rating', 'comment', 'sentiment', 'is_anonymous', 'status'];

    private const SELECT = 'SELECT f.id, f.user_id, u.full_name AS author_name, f.service_id, f.rating, f.comment,
        f.sentiment, f.is_anonymous, f.status, f.created_at, f.updated_at, sv.name AS service_name,
        r.response_text, r.created_at AS response_created_at, a.full_name AS response_admin
        FROM feedback f JOIN users u ON u.id = f.user_id JOIN services sv ON sv.id = f.service_id
        LEFT JOIN feedback_responses r ON r.feedback_id = f.id LEFT JOIN users a ON a.id = r.admin_id';

    public function findModel(int $id): ?Feedback
    {
        return Feedback::fromRow($this->find($id));
    }

    public function findRow(int $id): ?array
    {
        return $this->db->fetchOne(self::SELECT . ' WHERE f.id = ?', [$id]);
    }

    /**
     * @param array{service_id?:?int,rating?:?int,status?:?string,sentiment?:?string,q?:?string,from?:?string,to?:?string} $filters
     * $scope: 'all' (admin) or 'own' (a student's own feedback)
     */
    public function search(array $filters, string $scope, int $userId): array
    {
        $where = [];
        $params = [];
        if ($scope === 'own') {
            $where[] = 'f.user_id = ?';
            $params[] = $userId;
        }
        foreach (['service_id', 'rating', 'status', 'sentiment'] as $column) {
            if (!empty($filters[$column])) {
                $where[] = "f.{$column} = ?";
                $params[] = $filters[$column];
            }
        }
        if (!empty($filters['q'])) {
            $where[] = '(f.comment LIKE ? OR sv.name LIKE ?)';
            array_push($params, ...array_fill(0, 2, '%' . $filters['q'] . '%'));
        }
        if (!empty($filters['from'])) {
            $where[] = 'DATE(f.created_at) >= ?';
            $params[] = $filters['from'];
        }
        if (!empty($filters['to'])) {
            $where[] = 'DATE(f.created_at) <= ?';
            $params[] = $filters['to'];
        }
        $sql = self::SELECT . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY f.created_at DESC, f.id DESC';
        return $this->db->fetchAll($sql, $params);
    }

    public function create(array $data): int
    {
        return $this->insertRow($data);
    }

    public function update(int $id, array $data): void
    {
        $this->updateRow($id, $data);
    }

    public function saveResponse(int $feedbackId, int $adminId, string $text): void
    {
        $this->db->execute(
            'INSERT INTO feedback_responses (feedback_id, admin_id, response_text) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE admin_id = VALUES(admin_id), response_text = VALUES(response_text), created_at = NOW()',
            [$feedbackId, $adminId, $text]
        );
    }
}
