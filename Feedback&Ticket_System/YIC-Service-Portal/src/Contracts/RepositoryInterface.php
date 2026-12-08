<?php
declare(strict_types=1);

namespace YIC\Contracts;

interface RepositoryInterface
{
    public function find(int $id): ?array;

    public function delete(int $id): bool;
}
