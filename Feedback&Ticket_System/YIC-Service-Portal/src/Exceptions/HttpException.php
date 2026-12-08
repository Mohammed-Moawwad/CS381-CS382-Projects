<?php
declare(strict_types=1);

namespace YIC\Exceptions;

use RuntimeException;

/** Base class for errors that map directly to an HTTP status and a JSON error envelope. */
class HttpException extends RuntimeException
{
    public function __construct(
        private string $errorCode,
        string $message,
        private int $status = 400,
        private array $fields = []
    ) {
        parent::__construct($message);
    }

    public function errorCode(): string
    {
        return $this->errorCode;
    }

    public function status(): int
    {
        return $this->status;
    }

    public function fields(): array
    {
        return $this->fields;
    }
}
