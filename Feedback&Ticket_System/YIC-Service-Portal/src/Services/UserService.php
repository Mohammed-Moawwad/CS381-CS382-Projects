<?php
declare(strict_types=1);

namespace YIC\Services;

use PDOException;
use YIC\Core\Validator;
use YIC\Exceptions\AuthorizationException;
use YIC\Exceptions\BusinessRuleException;
use YIC\Exceptions\NotFoundException;
use YIC\Exceptions\ValidationException;
use YIC\Models\User;
use YIC\Repositories\LookupRepository;
use YIC\Repositories\UserRepository;

/** Administrator user management. */
final class UserService
{
    public function __construct(
        private UserRepository $users,
        private LookupRepository $lookups,
        private ActivityLogger $activity
    ) {
    }

    public function list(?string $q, ?string $role): array
    {
        return array_map(fn(User $u) => $u->toPublic(), $this->users->search($q, $role));
    }

    public function create(User $admin, array $input): array
    {
        $data = $this->validated($input, true, 0);
        $id = $this->users->create([
            'full_name' => $data['full_name'], 'email' => $data['email'], 'password_hash' => password_hash($data['password'], PASSWORD_BCRYPT),
            'role' => $data['role'], 'student_no' => $data['role'] === 'student' ? ($data['student_no'] ?? null) : null,
            'is_technician' => $data['role'] === 'staff' && $data['is_technician'] ? 1 : 0,
            'department_id' => $data['department_id'], 'is_active' => 1,
        ]);
        $this->activity->log($admin, 'create', 'user', $id);
        return $this->users->findUser($id)->toPublic();
    }

    public function update(User $admin, int $id, array $input): array
    {
        $user = $this->users->findUser($id) ?? throw new NotFoundException('User not found.');
        $data = $this->validated($input, false, $id);
        $isActive = $data['is_active'] ?? true;
        if ($id === (int) $admin->id && ($data['role'] !== 'admin' || !$isActive)) {
            throw new AuthorizationException('You cannot demote or deactivate yourself.');
        }
        $this->users->update($id, [
            'full_name' => $data['full_name'], 'email' => $data['email'], 'role' => $data['role'],
            'is_technician' => $data['role'] === 'staff' && $data['is_technician'] ? 1 : 0,
            'department_id' => $data['department_id'] ?? (int) $user->department_id, 'is_active' => $isActive ? 1 : 0,
        ]);
        $this->activity->log($admin, 'update', 'user', $id);
        return $this->users->findUser($id)->toPublic();
    }

    public function delete(User $admin, int $id): void
    {
        if ($id === (int) $admin->id) {
            throw new AuthorizationException('You cannot delete your own account.');
        }
        $this->users->findUser($id) ?? throw new NotFoundException('User not found.');
        try {
            $this->users->delete($id);
        } catch (PDOException $e) {
            throw new BusinessRuleException('conflict', 'This user has related records. Deactivate the account instead.', 409);
        }
        $this->activity->log($admin, 'delete', 'user', $id);
    }

    private function validated(array $input, bool $isNew, int $exceptId): array
    {
        $rules = [
            'full_name' => ['required', 'string', 'min:3', 'max:100'],
            'email' => ['required', 'email', 'max:120'],
            'role' => ['required', 'in:student,staff,admin'],
            'department_id' => ['required', 'int'],
            'is_technician' => ['bool'],
            'is_active' => ['bool'],
            'student_no' => ['nullable', 'regex:/^\d{9}$/'],
        ];
        if ($isNew) {
            $rules['password'] = ['required', 'string', 'min:8', 'max:72'];
        }
        $data = Validator::validate($input, $rules, ['student_no' => 'Student number']);
        $errors = [];
        if ($this->users->emailTaken($data['email'], $exceptId)) {
            $errors['email'] = 'This email is already used.';
        }
        if (!empty($data['student_no']) && $this->users->studentNoTaken($data['student_no'], $exceptId)) {
            $errors['student_no'] = 'This student number is already used.';
        }
        if (!in_array($data['department_id'], array_column($this->lookups->departments(), 'id'), true)) {
            $errors['department_id'] = 'Choose a department.';
        }
        if ($errors) {
            throw new ValidationException($errors);
        }
        return $data;
    }
}
