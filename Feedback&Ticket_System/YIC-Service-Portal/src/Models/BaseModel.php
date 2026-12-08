<?php
declare(strict_types=1);

namespace YIC\Models;

use JsonSerializable;

/** Abstract parent of all models: a thin object wrapper around one database row. */
abstract class BaseModel implements JsonSerializable
{
    public function __construct(protected array $attributes = [])
    {
    }

    public function __get(string $name): mixed
    {
        return $this->attributes[$name] ?? null;
    }

    public function __isset(string $name): bool
    {
        return isset($this->attributes[$name]);
    }

    public function toArray(): array
    {
        return $this->attributes;
    }

    public function jsonSerialize(): array
    {
        return $this->toArray();
    }

    public static function fromRow(?array $row): ?static
    {
        return $row === null ? null : new static($row);
    }
}
