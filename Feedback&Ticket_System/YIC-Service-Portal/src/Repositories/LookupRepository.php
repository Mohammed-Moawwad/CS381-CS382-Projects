<?php
declare(strict_types=1);

namespace YIC\Repositories;

use YIC\Core\Database;

/** Read-only reference data used by dropdowns. */
final class LookupRepository
{
    public function __construct(private Database $db)
    {
    }

    public function departments(): array
    {
        return $this->db->fetchAll('SELECT id, code, name FROM departments ORDER BY name');
    }

    public function services(): array
    {
        return $this->db->fetchAll('SELECT id, name, description FROM services ORDER BY name');
    }

    public function categories(): array
    {
        return $this->db->fetchAll('SELECT id, name FROM ticket_categories ORDER BY name');
    }

    public function serviceExists(int $id): bool
    {
        return (bool) $this->db->fetchValue('SELECT COUNT(*) FROM services WHERE id = ?', [$id]);
    }
}
