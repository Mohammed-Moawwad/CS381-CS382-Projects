<?php
declare(strict_types=1);

namespace YIC\Repositories;

use YIC\Models\User;

final class UserRepository extends BaseRepository
{
    protected string $table = 'users';
    protected array $fillable = ['full_name', 'email', 'password_hash', 'role', 'student_no', 'is_technician', 'department_id', 'is_active'];

    private const SELECT = 'SELECT u.*, d.name AS department FROM users u JOIN departments d ON d.id = u.department_id';

    public function findUser(int $id): ?User
    {
        return User::fromRow($this->db->fetchOne(self::SELECT . ' WHERE u.id = ?', [$id]));
    }

    public function findByEmail(string $email): ?User
    {
        return User::fromRow($this->db->fetchOne(self::SELECT . ' WHERE u.email = ?', [$email]));
    }

    /** @return User[] */
    public function search(?string $q, ?string $role): array
    {
        $where = [];
        $params = [];
        if ($q) {
            $where[] = '(u.full_name LIKE ? OR u.email LIKE ?)';
            $params[] = "%{$q}%";
            $params[] = "%{$q}%";
        }
        if ($role) {
            $where[] = 'u.role = ?';
            $params[] = $role;
        }
        $sql = self::SELECT . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY u.id';
        return array_map(fn($row) => new User($row), $this->db->fetchAll($sql, $params));
    }

    public function emailTaken(string $email, int $exceptId = 0): bool
    {
        return (bool) $this->db->fetchValue('SELECT COUNT(*) FROM users WHERE email = ? AND id <> ?', [$email, $exceptId]);
    }

    public function studentNoTaken(string $studentNo, int $exceptId = 0): bool
    {
        return (bool) $this->db->fetchValue('SELECT COUNT(*) FROM users WHERE student_no = ? AND id <> ?', [$studentNo, $exceptId]);
    }

    public function create(array $data): int
    {
        return $this->insertRow($data);
    }

    public function update(int $id, array $data): void
    {
        $this->updateRow($id, $data);
    }

    public function recordFailedLogin(int $id, int $maxAttempts, int $lockMinutes): void
    {
        $this->db->execute(
            'UPDATE users SET failed_logins = failed_logins + 1,
               locked_until = IF(failed_logins >= ?, DATE_ADD(NOW(), INTERVAL ? MINUTE), locked_until)
             WHERE id = ?',
            [$maxAttempts, $lockMinutes, $id]
        );
    }

    public function resetFailedLogins(int $id): void
    {
        $this->db->execute('UPDATE users SET failed_logins = 0, locked_until = NULL WHERE id = ?', [$id]);
    }

    public function technicians(): array
    {
        return $this->db->fetchAll("SELECT id, full_name FROM users WHERE is_technician = 1 AND role = 'staff' AND is_active = 1 ORDER BY full_name");
    }
}
