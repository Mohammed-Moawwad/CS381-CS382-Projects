<?php
declare(strict_types=1);

namespace YIC\Services;

use YIC\Core\Validator;
use YIC\Exceptions\AuthorizationException;
use YIC\Exceptions\BusinessRuleException;
use YIC\Exceptions\NotFoundException;
use YIC\Exceptions\ValidationException;
use YIC\Models\Feedback;
use YIC\Models\User;
use YIC\Repositories\FeedbackRepository;
use YIC\Repositories\LookupRepository;

final class FeedbackService
{
    private const RULES = [
        'rating' => ['required', 'between:1,5'],
        'comment' => ['required', 'string', 'min:10', 'max:1000'],
        'is_anonymous' => ['bool'],
    ];

    public function __construct(private FeedbackRepository $feedback, private LookupRepository $lookups, private ActivityLogger $activity)
    {
    }

    /** Students see their own feedback; admins see everything. */
    public function list(User $viewer, array $filters): array
    {
        $scope = $viewer->isAdmin() ? 'all' : 'own';
        return array_map(fn($row) => $this->present($row, $viewer), $this->feedback->search($filters, $scope, (int) $viewer->id));
    }

    public function create(User $student, array $input): array
    {
        $data = Validator::validate($input, self::RULES + ['service_id' => ['required', 'int']], ['service_id' => 'Service']);
        if (!$this->lookups->serviceExists($data['service_id'])) {
            throw new ValidationException(['service_id' => 'Choose the service you are rating.']);
        }
        $id = $this->feedback->create([
            'user_id' => (int) $student->id, 'service_id' => $data['service_id'],
            'rating' => $data['rating'], 'comment' => $data['comment'], 'sentiment' => Feedback::sentimentFor($data['rating'], $data['comment']),
            'is_anonymous' => $data['is_anonymous'] ? 1 : 0, 'status' => 'new',
        ]);
        $this->activity->log($student, 'create', 'feedback', $id);
        return $this->present($this->feedback->findRow($id), $student);
    }

    public function update(User $student, int $id, array $input): array
    {
        $item = $this->ownedUnlocked($student, $id);
        $data = Validator::validate($input, self::RULES);
        $this->feedback->update((int) $item->id, [
            'rating' => $data['rating'], 'comment' => $data['comment'], 'sentiment' => Feedback::sentimentFor($data['rating'], $data['comment']),
            'is_anonymous' => $data['is_anonymous'] ? 1 : 0,
        ]);
        return $this->present($this->feedback->findRow($id), $student);
    }

    public function delete(User $actor, int $id): void
    {
        $item = $actor->isAdmin()
            ? ($this->feedback->findModel($id) ?? throw new NotFoundException('Feedback not found.'))
            : $this->ownedUnlocked($actor, $id);
        $this->feedback->delete((int) $item->id);
        $this->activity->log($actor, 'delete', 'feedback', $id);
    }

    public function respond(User $admin, int $id, array $input): array
    {
        $this->feedback->findModel($id) ?? throw new NotFoundException('Feedback not found.');
        $data = Validator::validate($input, ['response_text' => ['required', 'string', 'min:5', 'max:1000']], ['response_text' => 'Response']);
        $this->feedback->saveResponse($id, (int) $admin->id, $data['response_text']);
        $this->feedback->update($id, ['status' => 'responded']);
        $this->activity->log($admin, 'respond', 'feedback', $id);
        return $this->present($this->feedback->findRow($id), $admin);
    }

    public function setStatus(User $admin, int $id, array $input): array
    {
        $this->feedback->findModel($id) ?? throw new NotFoundException('Feedback not found.');
        $data = Validator::validate($input, ['status' => ['required', 'in:new,reviewed,responded']]);
        $this->feedback->update($id, ['status' => $data['status']]);
        $this->activity->log($admin, 'update', 'feedback', $id);
        return $this->present($this->feedback->findRow($id), $admin);
    }

    private function ownedUnlocked(User $student, int $id): Feedback
    {
        $item = $this->feedback->findModel($id) ?? throw new NotFoundException('Feedback not found.');
        if (!$item->isOwnedBy($student)) {
            throw new AuthorizationException('This is not your feedback.');
        }
        if ($item->isLocked()) {
            throw new BusinessRuleException('locked', 'Feedback can only be changed before it is reviewed.', 409);
        }
        return $item;
    }

    /** Builds the API shape. Anonymous authors are hidden from everyone except the author. */
    private function present(array $r, User $viewer): array
    {
        $mine = (int) $r['user_id'] === (int) $viewer->id;
        $hide = (int) $r['is_anonymous'] === 1 && !$mine;
        return [
            'id' => (int) $r['id'],
            'user_id' => $hide ? null : (int) $r['user_id'],
            'author' => $hide ? 'Anonymous' : $r['author_name'],
            'mine' => $mine,
            'service_id' => (int) $r['service_id'],
            'target' => $r['service_name'],
            'rating' => (int) $r['rating'],
            'comment' => $r['comment'],
            'sentiment' => $r['sentiment'],
            'is_anonymous' => (int) $r['is_anonymous'],
            'status' => $r['status'],
            'created_at' => $r['created_at'],
            'updated_at' => $r['updated_at'],
            'response' => $r['response_text'] !== null
                ? ['text' => $r['response_text'], 'admin' => $r['response_admin'], 'created_at' => $r['response_created_at']]
                : null,
        ];
    }
}
