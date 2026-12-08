<?php
declare(strict_types=1);

namespace YIC\Services;

use YIC\Core\Config;
use YIC\Core\Session;
use YIC\Core\Validator;
use YIC\Exceptions\AuthenticationException;
use YIC\Exceptions\AuthorizationException;
use YIC\Exceptions\BusinessRuleException;
use YIC\Exceptions\ValidationException;
use YIC\Models\User;
use YIC\Repositories\LookupRepository;
use YIC\Repositories\UserRepository;

final class AuthService
{
    public function __construct(
        private UserRepository $users,
        private LookupRepository $lookups,
        private Session $session,
        private Config $config,
        private ActivityLogger $activity
    ) {
    }

    public function currentUser(): ?User
    {
        $id = $this->session->userId();
        if ($id === null) {
            return null;
        }
        $user = $this->users->findUser($id);
        return $user && $user->isActive() ? $user : null;
    }

    public function login(array $input): User
    {
        $data = Validator::validate($input, ['email' => ['required', 'string'], 'password' => ['required', 'string']]);
        $user = $this->users->findByEmail(strtolower($data['email']));

        if ($user === null) {
            // Burn the same time as a real check so the response does not reveal whether the email exists.
            password_verify($data['password'], '$2y$10$' . str_repeat('a', 53));
            throw new AuthenticationException('Invalid email or password.', 'invalid_credentials');
        }
        if ($user->locked_until !== null && !$user->isLocked()) {
            $this->users->resetFailedLogins((int) $user->id);
            $user = $this->users->findUser((int) $user->id);
        }
        if ($user->isLocked()) {
            throw new BusinessRuleException('locked', 'Too many failed attempts. Please try again in a few minutes.', 429);
        }
        if (!$user->verifyPassword($data['password'])) {
            $this->users->recordFailedLogin((int) $user->id, (int) $this->config->get('security.max_failed_logins'), (int) $this->config->get('security.lockout_minutes'));
            throw new AuthenticationException('Invalid email or password.', 'invalid_credentials');
        }
        if (!$user->isActive()) {
            throw new AuthorizationException('This account has been deactivated.', 'account_disabled');
        }

        $this->users->resetFailedLogins((int) $user->id);
        $this->session->login((int) $user->id);
        $this->activity->log($user, 'login', 'user', (int) $user->id);
        return $user;
    }

    public function logout(): void
    {
        $this->session->logout();
    }

    public function register(array $input): User
    {
        $data = Validator::validate($input, [
            'full_name' => ['required', 'string', 'min:3', 'max:100'],
            'email' => ['required', 'email', 'max:120'],
            'student_no' => ['required', 'regex:/^\d{9}$/'],
            'password' => ['required', 'string', 'min:8', 'max:72'],
            'department_id' => ['required', 'int'],
        ], ['student_no' => 'Student number']);

        $errors = [];
        if ($this->users->emailTaken($data['email'])) {
            $errors['email'] = 'This email is already registered.';
        }
        if ($this->users->studentNoTaken($data['student_no'])) {
            $errors['student_no'] = 'This student number is already registered.';
        }
        if (!in_array($data['department_id'], array_column($this->lookups->departments(), 'id'), true)) {
            $errors['department_id'] = 'Choose a department.';
        }
        if ($errors) {
            throw new ValidationException($errors);
        }

        $id = $this->users->create([
            'full_name' => $data['full_name'], 'email' => $data['email'], 'password_hash' => password_hash($data['password'], PASSWORD_BCRYPT),
            'role' => 'student', 'student_no' => $data['student_no'], 'is_technician' => 0, 'department_id' => $data['department_id'], 'is_active' => 1,
        ]);
        $user = $this->users->findUser($id);
        $this->activity->log($user, 'register', 'user', $id);
        return $user;
    }

    public function updateProfile(User $user, array $input): User
    {
        $data = Validator::validate($input, ['full_name' => ['required', 'string', 'min:3', 'max:100']]);
        $this->users->update((int) $user->id, ['full_name' => $data['full_name']]);
        return $this->users->findUser((int) $user->id);
    }

    public function changePassword(User $user, array $input): void
    {
        $data = Validator::validate($input, [
            'current_password' => ['required', 'string'],
            'new_password' => ['required', 'string', 'min:8', 'max:72'],
        ], ['current_password' => 'Current password', 'new_password' => 'New password']);
        if (!$user->verifyPassword($data['current_password'])) {
            throw new ValidationException(['current_password' => 'Current password is incorrect.']);
        }
        $this->users->update((int) $user->id, ['password_hash' => password_hash($data['new_password'], PASSWORD_BCRYPT)]);
    }
}
