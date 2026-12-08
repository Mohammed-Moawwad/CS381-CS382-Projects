<?php
declare(strict_types=1);

namespace YIC\Repositories;

use YIC\Contracts\RepositoryInterface;
use YIC\Core\Database;

/**
 * Shared CRUD plumbing. Subclasses declare the table and the columns that may be written ($fillable),
 * so user input can never touch a column that is not whitelisted.
 */
abstract class BaseRepository implements RepositoryInterface
{
    protected string $table;
    protected array $fillable = [];

    public function __construct(protected Database $db)
    {
    }

    public function find(int $id): ?array
    {
        return $this->db->fetchOne("SELECT * FROM {$this->table} WHERE id = ?", [$id]);
    }

    public function delete(int $id): bool
    {
        return $this->db->execute("DELETE FROM {$this->table} WHERE id = ?", [$id]) > 0;
    }

    protected function insertRow(array $data): int
    {
        $data = array_intersect_key($data, array_flip($this->fillable));
        $columns = implode(', ', array_keys($data));
        $marks = implode(', ', array_fill(0, count($data), '?'));
        return $this->db->insert("INSERT INTO {$this->table} ({$columns}) VALUES ({$marks})", array_values($data));
    }

    protected function updateRow(int $id, array $data): void
    {
        $data = array_intersect_key($data, array_flip($this->fillable));
        if (!$data) {
            return;
        }
        $set = implode(', ', array_map(fn($c) => "{$c} = ?", array_keys($data)));
        $this->db->execute("UPDATE {$this->table} SET {$set} WHERE id = ?", [...array_values($data), $id]);
    }
}
