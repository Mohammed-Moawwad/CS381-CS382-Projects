<?php
declare(strict_types=1);

namespace YIC\Models;

final class User extends BaseModel
{
    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isStaff(): bool
    {
        return $this->role === 'staff';
    }

    public function isStudent(): bool
    {
        return $this->role === 'student';
    }

    public function isTechnician(): bool
    {
        return $this->isStaff() && (int) $this->is_technician === 1;
    }

    public function isActive(): bool
    {
        return (int) $this->is_active === 1;
    }

    public function isLocked(): bool
    {
        return $this->locked_until !== null && strtotime((string) $this->locked_until) > time();
    }

    public function verifyPassword(string $plain): bool
    {
        return password_verify($plain, (string) $this->password_hash);
    }

    /** Safe representation for the API (never exposes the password hash). */
    public function toPublic(): array
    {
        return [
            'id' => (int) $this->id,
            'full_name' => $this->full_name,
            'email' => $this->email,
            'role' => $this->role,
            'student_no' => $this->student_no,
            'is_technician' => (int) $this->is_technician,
            'department_id' => (int) $this->department_id,
            'department' => $this->department,
            'is_active' => (int) $this->is_active,
            'created_at' => $this->created_at,
        ];
    }
}
