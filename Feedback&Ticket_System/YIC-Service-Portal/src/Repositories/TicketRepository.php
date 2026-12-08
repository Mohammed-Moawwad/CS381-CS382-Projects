<?php
declare(strict_types=1);

namespace YIC\Repositories;

use YIC\Models\Ticket;

final class TicketRepository extends BaseRepository
{
    protected string $table = 'tickets';
    protected array $fillable = ['reporter_id', 'category_id', 'assigned_to', 'title', 'description', 'priority', 'status', 'resolution_note', 'satisfaction_rating', 'resolved_at'];

    private const SELECT = 'SELECT t.id, t.title, t.description, t.category_id, c.name AS category, t.priority, t.status, t.reporter_id,
        ru.full_name AS reporter, t.assigned_to, COALESCE(tu.full_name, \'\') AS technician, t.resolution_note, t.satisfaction_rating,
        t.created_at, t.updated_at, t.resolved_at
        FROM tickets t JOIN ticket_categories c ON c.id = t.category_id JOIN users ru ON ru.id = t.reporter_id
        LEFT JOIN users tu ON tu.id = t.assigned_to';

    public function findModel(int $id): ?Ticket
    {
        return Ticket::fromRow($this->find($id));
    }

    public function findRow(int $id): ?array
    {
        return $this->db->fetchOne(self::SELECT . ' WHERE t.id = ?', [$id]);
    }

    /**
     * @param string $visibility 'all' (admin) or 'involved' (reporter or assigned technician)
     * @param string|null $scope 'mine' (reported by me) or 'work' (assigned to me)
     */
    public function search(array $filters, string $visibility, ?string $scope, int $userId): array
    {
        $where = [];
        $params = [];
        if ($visibility === 'involved') {
            $where[] = '(t.reporter_id = ? OR t.assigned_to = ?)';
            array_push($params, $userId, $userId);
        }
        if ($scope === 'mine') {
            $where[] = 't.reporter_id = ?';
            $params[] = $userId;
        } elseif ($scope === 'work') {
            $where[] = 't.assigned_to = ?';
            $params[] = $userId;
        }
        foreach (['status', 'priority', 'category_id', 'assigned_to'] as $column) {
            if (!empty($filters[$column])) {
                $where[] = "t.{$column} = ?";
                $params[] = $filters[$column];
            }
        }
        if (!empty($filters['q'])) {
            $where[] = '(t.title LIKE ? OR t.description LIKE ? OR ru.full_name LIKE ?)';
            array_push($params, ...array_fill(0, 3, '%' . $filters['q'] . '%'));
        }
        return $this->db->fetchAll(self::SELECT . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY t.created_at DESC, t.id DESC', $params);
    }

    public function comments(int $ticketId): array
    {
        return $this->db->fetchAll(
            'SELECT c.id, u.full_name AS user, u.role, c.body, c.created_at FROM ticket_comments c
             JOIN users u ON u.id = c.user_id WHERE c.ticket_id = ? ORDER BY c.created_at, c.id',
            [$ticketId]
        );
    }

    public function addComment(int $ticketId, int $userId, string $body): void
    {
        $this->db->execute('INSERT INTO ticket_comments (ticket_id, user_id, body) VALUES (?, ?, ?)', [$ticketId, $userId, $body]);
    }

    public function create(array $data): int
    {
        return $this->insertRow($data);
    }

    public function update(int $id, array $data): void
    {
        $this->updateRow($id, $data);
    }
}
