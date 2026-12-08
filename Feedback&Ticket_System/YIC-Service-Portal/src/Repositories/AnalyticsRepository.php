<?php
declare(strict_types=1);

namespace YIC\Repositories;

use YIC\Core\Database;
use YIC\Models\Ticket;

/** Read-only aggregate queries (GROUP BY / date functions) that feed the Analytics Hub charts. */
final class AnalyticsRepository
{
    private const SENTIMENTS = ['positive', 'neutral', 'negative'];

    public function __construct(private Database $db)
    {
    }

    /** Adds " AND DATE(col) >= ?" / "<= ?" conditions for the optional date filters. */
    private function range(string $column, array $filters, array &$params): string
    {
        $sql = '';
        if (!empty($filters['from'])) {
            $sql .= " AND DATE({$column}) >= ?";
            $params[] = $filters['from'];
        }
        if (!empty($filters['to'])) {
            $sql .= " AND DATE({$column}) <= ?";
            $params[] = $filters['to'];
        }
        return $sql;
    }

    private function overdueCase(): string
    {
        $case = 'CASE t.priority';
        foreach (Ticket::SLA_HOURS as $priority => $hours) {
            $case .= " WHEN '{$priority}' THEN {$hours}";
        }
        return $case . ' ELSE 120 END';
    }

    private function sentimentRows(array $filters): array
    {
        $params = [];
        $rows = $this->db->fetchAll(
            'SELECT f.sentiment AS label, COUNT(*) AS count FROM feedback f WHERE 1 = 1' . $this->range('f.created_at', $filters, $params) . ' GROUP BY f.sentiment',
            $params
        );
        $map = array_column($rows, 'count', 'label');
        return array_map(fn($s) => ['label' => $s, 'count' => (int) ($map[$s] ?? 0)], self::SENTIMENTS);
    }

    private function monthlyTrend(array $filters): array
    {
        $params = [];
        $rows = $this->db->fetchAll(
            "SELECT DATE_FORMAT(f.created_at, '%Y-%m') AS label, ROUND(AVG(f.rating), 2) AS avg, COUNT(*) AS count FROM feedback f WHERE 1 = 1"
            . $this->range('f.created_at', $filters, $params) . ' GROUP BY label ORDER BY label',
            $params
        );
        return array_map(fn($r) => ['label' => $r['label'], 'avg' => (float) $r['avg'], 'count' => (int) $r['count']], $rows);
    }

    private function ticketsByCategory(array $filters): array
    {
        $params = [];
        $rows = $this->db->fetchAll(
            'SELECT c.name AS label, COUNT(*) AS count FROM tickets t JOIN ticket_categories c ON c.id = t.category_id WHERE 1 = 1'
            . $this->range('t.created_at', $filters, $params) . ' GROUP BY c.id, c.name ORDER BY count DESC, c.name',
            $params
        );
        return array_map(fn($r) => ['label' => $r['label'], 'count' => (int) $r['count']], $rows);
    }

    public function overview(array $filters): array
    {
        $fp = [];
        $fb = $this->db->fetchOne('SELECT ROUND(AVG(f.rating), 2) AS avg_rating, COUNT(*) AS total FROM feedback f WHERE 1 = 1' . $this->range('f.created_at', $filters, $fp), $fp);
        $tp = [];
        $tk = $this->db->fetchOne(
            "SELECT COUNT(*) AS total, COALESCE(SUM(t.status IN ('open', 'in_progress')), 0) AS open_count,
               ROUND(AVG(t.satisfaction_rating), 2) AS satisfaction FROM tickets t WHERE 1 = 1" . $this->range('t.created_at', $filters, $tp),
            $tp
        );
        $sp = [];
        $services = $this->db->fetchAll(
            'SELECT sv.name AS label, ROUND(AVG(f.rating), 2) AS avg, COUNT(*) AS count FROM feedback f JOIN services sv ON sv.id = f.service_id WHERE 1 = 1'
            . $this->range('f.created_at', $filters, $sp) . ' GROUP BY sv.id, sv.name ORDER BY avg DESC, sv.name',
            $sp
        );
        return [
            'kpis' => [
                'avg_rating' => (float) $fb['avg_rating'], 'total_feedback' => (int) $fb['total'],
                'open_tickets' => (int) $tk['open_count'], 'total_tickets' => (int) $tk['total'],
                'avg_satisfaction' => (float) $tk['satisfaction'],
                'active_students' => (int) $this->db->fetchValue("SELECT COUNT(*) FROM users WHERE role = 'student' AND is_active = 1"),
            ],
            'feedback_trend' => $this->monthlyTrend($filters),
            'sentiment' => $this->sentimentRows($filters),
            'tickets_by_category' => $this->ticketsByCategory($filters),
            'service_ratings' => array_map(fn($r) => ['label' => $r['label'], 'avg' => (float) $r['avg'], 'count' => (int) $r['count']], $services),
        ];
    }

    public function feedback(array $filters): array
    {
        $params = [];
        $dist = array_column($this->db->fetchAll(
            'SELECT f.rating, COUNT(*) AS count FROM feedback f WHERE 1 = 1' . $this->range('f.created_at', $filters, $params) . ' GROUP BY f.rating',
            $params
        ), 'count', 'rating');

        $params = [];
        $ranked = $this->db->fetchAll(
            "SELECT sv.name AS label, ROUND(AVG(f.rating), 2) AS avg, COUNT(*) AS count
             FROM feedback f JOIN services sv ON sv.id = f.service_id WHERE 1 = 1"
            . $this->range('f.created_at', $filters, $params) . ' GROUP BY label HAVING COUNT(*) >= 2 ORDER BY avg DESC, count DESC, label',
            $params
        );
        $ranked = array_map(fn($r) => ['label' => $r['label'], 'avg' => (float) $r['avg'], 'count' => (int) $r['count']], $ranked);

        $params = [];
        $stats = $this->db->fetchOne(
            "SELECT COUNT(*) AS total, COALESCE(SUM(f.status = 'responded'), 0) AS responded FROM feedback f WHERE 1 = 1" . $this->range('f.created_at', $filters, $params),
            $params
        );
        $params = [];
        $hours = $this->db->fetchValue(
            "SELECT AVG(TIMESTAMPDIFF(HOUR, f.created_at, r.created_at)) FROM feedback f JOIN feedback_responses r ON r.feedback_id = f.id
             WHERE f.status = 'responded'" . $this->range('f.created_at', $filters, $params),
            $params
        );
        return [
            'distribution' => array_map(fn($n) => ['label' => "{$n} star", 'count' => (int) ($dist[$n] ?? 0)], [1, 2, 3, 4, 5]),
            'trend' => $this->monthlyTrend($filters),
            'sentiment' => $this->sentimentRows($filters),
            'top' => array_slice($ranked, 0, 5),
            'bottom' => array_reverse(array_slice($ranked, -5)),
            'response_rate' => (int) $stats['total'] ? (int) round((int) $stats['responded'] / (int) $stats['total'] * 100) : 0,
            'avg_response_hours' => (int) round((float) $hours),
        ];
    }

    public function tickets(array $filters): array
    {
        $params = [];
        $status = array_column($this->db->fetchAll(
            'SELECT t.status, COUNT(*) AS count FROM tickets t WHERE 1 = 1' . $this->range('t.created_at', $filters, $params) . ' GROUP BY t.status',
            $params
        ), 'count', 'status');

        $params = [];
        $resolution = $this->db->fetchAll(
            'SELECT c.name AS label, ROUND(AVG(TIMESTAMPDIFF(HOUR, t.created_at, t.resolved_at))) AS hours
             FROM tickets t JOIN ticket_categories c ON c.id = t.category_id WHERE t.resolved_at IS NOT NULL'
            . $this->range('t.created_at', $filters, $params) . ' GROUP BY c.id, c.name HAVING hours > 0 ORDER BY c.name',
            $params
        );

        $params = [];
        $onClause = ltrim($this->range('t.created_at', $filters, $params), ' ');
        $workload = $this->db->fetchAll(
            "SELECT u.full_name AS label,
               COALESCE(SUM(t.status IN ('open', 'in_progress')), 0) AS open_count,
               COALESCE(SUM(t.status IN ('resolved', 'closed')), 0) AS resolved_count
             FROM users u LEFT JOIN tickets t ON t.assigned_to = u.id" . ($onClause ? ' ' . $onClause : '') . '
             WHERE u.is_technician = 1 GROUP BY u.id, u.full_name ORDER BY u.full_name',
            $params
        );

        $params = [];
        $cells = $this->db->fetchAll(
            'SELECT DAYOFWEEK(t.created_at) - 1 AS d, FLOOR(HOUR(t.created_at) / 6) AS b, COUNT(*) AS n FROM tickets t WHERE 1 = 1'
            . $this->range('t.created_at', $filters, $params) . ' GROUP BY d, b',
            $params
        );
        $values = array_fill(0, 7, array_fill(0, 4, 0));
        foreach ($cells as $c) {
            $values[(int) $c['d']][(int) $c['b']] = (int) $c['n'];
        }

        $params = [];
        $satisfaction = $this->db->fetchValue(
            'SELECT ROUND(AVG(t.satisfaction_rating), 2) FROM tickets t WHERE t.satisfaction_rating IS NOT NULL' . $this->range('t.created_at', $filters, $params),
            $params
        );
        $params = [];
        $overdue = $this->db->fetchValue(
            "SELECT COUNT(*) FROM tickets t WHERE t.status IN ('open', 'in_progress') AND TIMESTAMPDIFF(HOUR, t.created_at, NOW()) > " . $this->overdueCase()
            . $this->range('t.created_at', $filters, $params),
            $params
        );
        return [
            'by_category' => $this->ticketsByCategory($filters),
            'by_status' => array_map(fn($s) => ['label' => str_replace('_', ' ', $s), 'count' => (int) ($status[$s] ?? 0)], ['open', 'in_progress', 'resolved', 'closed']),
            'resolution_by_category' => array_map(fn($r) => ['label' => $r['label'], 'hours' => (int) $r['hours']], $resolution),
            'technician_workload' => array_map(fn($r) => ['label' => $r['label'], 'open' => (int) $r['open_count'], 'resolved' => (int) $r['resolved_count']], $workload),
            'heatmap' => ['days' => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], 'bands' => ['00-06', '06-12', '12-18', '18-24'], 'values' => $values],
            'avg_satisfaction' => (float) $satisfaction,
            'overdue' => (int) $overdue,
        ];
    }

    /** Per department of the person who gave the feedback or opened the ticket. */
    public function compare(array $filters): array
    {
        $params = [];
        $fb = $this->range('f.created_at', $filters, $params);
        $tk = $this->range('t.created_at', $filters, $params);
        $rows = $this->db->fetchAll(
            "SELECT d.code AS label, d.name AS department,
              (SELECT ROUND(AVG(f.rating), 2) FROM feedback f JOIN users u ON u.id = f.user_id WHERE u.department_id = d.id{$fb}) AS avg_rating,
              (SELECT COUNT(*) FROM feedback f JOIN users u ON u.id = f.user_id WHERE u.department_id = d.id{$fb}) AS feedback,
              (SELECT COUNT(*) FROM tickets t JOIN users u ON u.id = t.reporter_id WHERE u.department_id = d.id{$tk}) AS tickets
             FROM departments d ORDER BY d.id",
            [...$params, ...$params]
        );
        return array_map(fn($r) => [
            'label' => $r['label'], 'department' => $r['department'], 'avg_rating' => (float) $r['avg_rating'],
            'feedback' => (int) $r['feedback'], 'tickets' => (int) $r['tickets'],
        ], $rows);
    }
}
