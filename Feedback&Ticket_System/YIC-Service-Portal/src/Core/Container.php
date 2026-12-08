<?php
declare(strict_types=1);

namespace YIC\Core;

use RuntimeException;

/** Tiny dependency-injection container that auto-wires constructor arguments by type. */
final class Container
{
    /** @var array<string, object> */
    private array $instances = [];

    public function set(object $instance, ?string $id = null): void
    {
        $this->instances[$id ?? $instance::class] = $instance;
    }

    public function get(string $class): object
    {
        if (isset($this->instances[$class])) {
            return $this->instances[$class];
        }
        $reflection = new \ReflectionClass($class);
        $arguments = [];
        foreach ($reflection->getConstructor()?->getParameters() ?? [] as $parameter) {
            $type = $parameter->getType();
            if ($type instanceof \ReflectionNamedType && !$type->isBuiltin()) {
                $arguments[] = $this->get($type->getName());
            } elseif ($parameter->isDefaultValueAvailable()) {
                $arguments[] = $parameter->getDefaultValue();
            } else {
                throw new RuntimeException("Cannot resolve parameter \${$parameter->getName()} of {$class}.");
            }
        }
        return $this->instances[$class] = $reflection->newInstanceArgs($arguments);
    }
}
