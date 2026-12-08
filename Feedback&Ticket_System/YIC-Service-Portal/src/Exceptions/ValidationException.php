<?php
declare(strict_types=1);

namespace YIC\Exceptions;

final class ValidationException extends HttpException
{
    public function __construct(array $fields, string $message = 'Please correct the highlighted fields.')
    {
        parent::__construct('validation', $message, 422, $fields);
    }
}
