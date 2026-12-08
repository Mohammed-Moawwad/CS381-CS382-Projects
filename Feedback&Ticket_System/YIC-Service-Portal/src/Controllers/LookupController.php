<?php
declare(strict_types=1);

namespace YIC\Controllers;

use YIC\Core\Request;
use YIC\Models\User;
use YIC\Repositories\LookupRepository;
use YIC\Repositories\UserRepository;

final class LookupController extends BaseController
{
    public function __construct(private LookupRepository $lookups, private UserRepository $users)
    {
    }

    public function departments(Request $request, array $params, ?User $user): array
    {
        return $this->lookups->departments();
    }

    public function all(Request $request, array $params, ?User $user): array
    {
        return [
            'departments' => $this->lookups->departments(),
            'services' => $this->lookups->services(),
            'categories' => $this->lookups->categories(),
            'technicians' => $this->users->technicians(),
        ];
    }
}
