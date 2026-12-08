<?php
declare(strict_types=1);

namespace YIC\Core;

/** Read-only access to the settings array using dot notation: Config::get('db.host'). */
final class Config
{
    public function __construct(private array $values)
    {
    }

    public function get(string $path, mixed $default = null): mixed
    {
        $node = $this->values;
        foreach (explode('.', $path) as $key) {
            if (!is_array($node) || !array_key_exists($key, $node)) {
                return $default;
            }
            $node = $node[$key];
        }
        return $node;
    }
}
