<?php
declare(strict_types=1);

namespace YIC\Core;

use PDO;
use PDOStatement;

/**
 * Thin wrapper around PDO. Every query goes through prepared statements with bound parameters.
 * The class is a singleton so the whole request shares one connection.
 */
final class Database
{
    private static ?Database $instance = null;
    private PDO $pdo;

    private function __construct(Config $config)
    {
        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=%s',
            $config->get('db.host'),
            $config->get('db.port'),
            $config->get('db.name'),
            $config->get('db.charset')
        );
        $this->pdo = new PDO($dsn, (string) $config->get('db.user'), (string) $config->get('db.pass'), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::MYSQL_ATTR_INIT_COMMAND => sprintf("SET time_zone = '%s'", $config->get('app.utc_offset')),
        ]);
    }

    public static function getInstance(Config $config): self
    {
        return self::$instance ??= new self($config);
    }

    public function query(string $sql, array $params = []): PDOStatement
    {
        $statement = $this->pdo->prepare($sql);
        $statement->execute($params);
        return $statement;
    }

    public function fetchAll(string $sql, array $params = []): array
    {
        return $this->query($sql, $params)->fetchAll();
    }

    public function fetchOne(string $sql, array $params = []): ?array
    {
        $row = $this->query($sql, $params)->fetch();
        return $row === false ? null : $row;
    }

    public function fetchValue(string $sql, array $params = []): mixed
    {
        $value = $this->query($sql, $params)->fetchColumn();
        return $value === false ? null : $value;
    }

    /** Runs INSERT/UPDATE/DELETE and returns the number of affected rows. */
    public function execute(string $sql, array $params = []): int
    {
        return $this->query($sql, $params)->rowCount();
    }

    public function insert(string $sql, array $params = []): int
    {
        $this->query($sql, $params);
        return (int) $this->pdo->lastInsertId();
    }

    /** Runs the callback inside a transaction; rolls back and rethrows on any error. */
    public function transaction(callable $callback): mixed
    {
        $this->pdo->beginTransaction();
        try {
            $result = $callback($this);
            $this->pdo->commit();
            return $result;
        } catch (\Throwable $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $e;
        }
    }
}
