<?php
declare(strict_types=1);

namespace YIC\Services;

use YIC\Core\Validator;
use YIC\Exceptions\AuthorizationException;
use YIC\Exceptions\BusinessRuleException;
use YIC\Exceptions\NotFoundException;
use YIC\Exceptions\ValidationException;
use YIC\Models\Ticket;
use YIC\Models\User;
use YIC\Repositories\LookupRepository;
use YIC\Repositories\TicketRepository;
use YIC\Repositories\UserRepository;

/** IT ticket workflow: open -> in_progress -> resolved -> closed (or reopened). */
final class TicketService
{
    private const CREATE_RULES = [
        'title' => ['required', 'string', 'min:5', 'max:120'],
        'category_id' => ['required', 'int'],
        'priority' => ['required', 'in:low,medium,high,critical'],
        'description' => ['required', 'string', 'min:10', 'max:2000'],
    ];

    public function __construct(
        private TicketRepository $tickets,
        private LookupRepository $lookups,
        private UserRepository $users,
        private ActivityLogger $activity
    ) {
    }

    public function list(User $viewer, array $filters): array
    {
        $scope = in_array($filters['scope'] ?? null, ['mine', 'work'], true) ? $filters['scope'] : null;
        $rows = $this->tickets->search($filters, $viewer->isAdmin() ? 'all' : 'involved', $scope, (int) $viewer->id);
        return array_map(fn($row) => $this->present($row), $rows);
    }

    public function show(User $viewer, int $id): array
    {
        $ticket = $this->visible($viewer, $id);
        return $this->present($this->tickets->findRow($id)) + ['comments' => $this->tickets->comments((int) $ticket->id)];
    }

    public function create(User $reporter, array $input): array
    {
        $data = $this->validTicket($input);
        $id = $this->tickets->create([
            'reporter_id' => (int) $reporter->id, 'category_id' => $data['category_id'], 'title' => $data['title'],
            'description' => $data['description'], 'priority' => $data['priority'], 'status' => 'open',
        ]);
        $this->activity->log($reporter, 'create', 'ticket', $id);
        return $this->present($this->tickets->findRow($id));
    }

    public function update(User $actor, int $id, array $input): array
    {
        $ticket = $this->visible($actor, $id);
        if (!$ticket->isEditableByReporter($actor)) {
            throw new BusinessRuleException('locked', 'You can only edit your own unassigned open tickets.', 409);
        }
        $data = $this->validTicket($input);
        $this->tickets->update($id, [
            'title' => $data['title'], 'description' => $data['description'], 'category_id' => $data['category_id'], 'priority' => $data['priority'],
        ]);
        return $this->present($this->tickets->findRow($id));
    }

    public function delete(User $actor, int $id): void
    {
        $ticket = $this->visible($actor, $id);
        if (!$actor->isAdmin() && !$ticket->isEditableByReporter($actor)) {
            throw new AuthorizationException('You cannot delete this ticket.');
        }
        $this->tickets->delete($id);
        $this->activity->log($actor, 'delete', 'ticket', $id);
    }

    public function assign(User $admin, int $id, array $input): array
    {
        $this->tickets->findModel($id) ?? throw new NotFoundException('Ticket not found.');
        $data = Validator::validate($input, ['assigned_to' => ['required', 'int'], 'priority' => ['nullable', 'in:low,medium,high,critical']], ['assigned_to' => 'Technician']);
        if (!in_array($data['assigned_to'], array_column($this->users->technicians(), 'id'), true)) {
            throw new ValidationException(['assigned_to' => 'Choose a technician.']);
        }
        $update = ['assigned_to' => $data['assigned_to']];
        if (!empty($data['priority'])) {
            $update['priority'] = $data['priority'];
        }
        $this->tickets->update($id, $update);
        $this->activity->log($admin, 'assign', 'ticket', $id);
        return $this->present($this->tickets->findRow($id));
    }

    public function changeStatus(User $actor, int $id, array $input): array
    {
        $ticket = $this->visible($actor, $id);
        $data = Validator::validate($input, ['status' => ['required', 'in:open,in_progress,resolved,closed'], 'resolution_note' => ['nullable', 'string', 'max:1000']]);
        $next = $data['status'];
        if (!$ticket->canTransitionTo($next)) {
            throw new BusinessRuleException('invalid_transition', sprintf('A %s ticket cannot become %s.', str_replace('_', ' ', $ticket->status), str_replace('_', ' ', $next)));
        }
        $allowed = $actor->isAdmin()
            || (in_array($next, ['in_progress', 'resolved'], true) && $ticket->isAssignedTo($actor))
            || (in_array($next, ['closed', 'open'], true) && $ticket->isReportedBy($actor) && $ticket->status === 'resolved');
        if (!$allowed) {
            throw new AuthorizationException('You cannot make this status change.');
        }

        $update = ['status' => $next];
        if ($next === 'resolved') {
            $note = trim((string) ($data['resolution_note'] ?? ''));
            if (mb_strlen($note) < 5) {
                throw new ValidationException(['resolution_note' => 'A resolution note is required.']);
            }
            $update['resolution_note'] = $note;
            $update['resolved_at'] = date('Y-m-d H:i:s');
        } elseif ($next === 'open') {
            $update['resolved_at'] = null;
            $update['satisfaction_rating'] = null;
        }
        $this->tickets->update($id, $update);
        $this->activity->log($actor, 'update', 'ticket', $id);
        return $this->present($this->tickets->findRow($id));
    }

    public function comment(User $actor, int $id, array $input): void
    {
        $ticket = $this->visible($actor, $id);
        $data = Validator::validate($input, ['body' => ['required', 'string', 'min:2', 'max:1000']], ['body' => 'Comment']);
        $this->tickets->addComment((int) $ticket->id, (int) $actor->id, $data['body']);
    }

    public function rate(User $actor, int $id, array $input): array
    {
        $ticket = $this->visible($actor, $id);
        if (!$ticket->isReportedBy($actor)) {
            throw new AuthorizationException('Only the reporter can rate the support.');
        }
        if (!$ticket->isResolved()) {
            throw new BusinessRuleException('invalid_transition', 'You can rate once the ticket is resolved.');
        }
        $data = Validator::validate($input, ['rating' => ['required', 'between:1,5']], ['rating' => 'Rating']);
        $this->tickets->update($id, ['satisfaction_rating' => $data['rating']]);
        return $this->present($this->tickets->findRow($id));
    }

    /** Loads a ticket the actor is allowed to see (admin, reporter or assigned technician); otherwise 404. */
    private function visible(User $actor, int $id): Ticket
    {
        $ticket = $this->tickets->findModel($id);
        if (!$ticket || !($actor->isAdmin() || $ticket->isReportedBy($actor) || $ticket->isAssignedTo($actor))) {
            throw new NotFoundException('Ticket not found.');
        }
        return $ticket;
    }

    private function validTicket(array $input): array
    {
        $data = Validator::validate($input, self::CREATE_RULES, ['category_id' => 'Category']);
        if (!in_array($data['category_id'], array_column($this->lookups->categories(), 'id'), true)) {
            throw new ValidationException(['category_id' => 'Choose a category.']);
        }
        return $data;
    }

    private function present(array $row): array
    {
        $row['overdue'] = (new Ticket($row))->isOverdue();
        return $row;
    }
}
