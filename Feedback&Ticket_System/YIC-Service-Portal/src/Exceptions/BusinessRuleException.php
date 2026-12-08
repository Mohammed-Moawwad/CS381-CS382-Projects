<?php
declare(strict_types=1);

namespace YIC\Exceptions;

/** A business rule was broken (conflict, locked record, invalid transition...). */
final class BusinessRuleException extends HttpException
{
    public function __construct(string $code, string $message, int $status = 422)
    {
        parent::__construct($code, $message, $status);
    }
}
