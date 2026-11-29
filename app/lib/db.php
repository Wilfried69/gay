<?php
// Base de données : SQLite en local, MySQL chez Infomaniak.
function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $pdo = new PDO(config('db_dsn'), config('db_user'), config('db_pass'), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    if (is_sqlite()) { $pdo->exec('PRAGMA journal_mode = WAL'); $pdo->exec('PRAGMA busy_timeout = 3000'); }
    migrate($pdo);
    return $pdo;
}
function is_sqlite(): bool { return str_starts_with(config('db_dsn'), 'sqlite:'); }

function migrate(PDO $pdo): void {
    $exists = is_sqlite()
        ? $pdo->query("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")->fetch()
        : $pdo->query("SHOW TABLES LIKE 'users'")->fetch();
    if ($exists) return;
    $map = is_sqlite()
        ? ['{ID}' => 'INTEGER PRIMARY KEY AUTOINCREMENT', '{STR}' => 'TEXT', '{TXT}' => 'TEXT', '{INT}' => 'INTEGER', '{DT}' => 'TEXT', '{ENGINE}' => '']
        : ['{ID}' => 'INT UNSIGNED AUTO_INCREMENT PRIMARY KEY', '{STR}' => 'VARCHAR(255)', '{TXT}' => 'TEXT', '{INT}' => 'INT', '{DT}' => 'DATETIME', '{ENGINE}' => ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'];
    $sql = strtr(file_get_contents(__DIR__ . '/../schema.sql'), $map);
    $sql = preg_replace('/^--.*$/m', '', $sql);
    foreach (array_filter(array_map('trim', explode(';', $sql))) as $stmt) $pdo->exec($stmt);
}

function q(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function one(string $sql, array $p = []): ?array { $r = q($sql, $p)->fetch(); return $r ?: null; }
function all(string $sql, array $p = []): array { return q($sql, $p)->fetchAll(); }
function val(string $sql, array $p = []) { $r = q($sql, $p)->fetchColumn(); return $r === false ? null : $r; }
function insert(string $table, array $row): int {
    $cols = array_keys($row);
    q("INSERT INTO $table (" . implode(',', $cols) . ') VALUES (' . implode(',', array_fill(0, count($cols), '?')) . ')', array_values($row));
    return (int) db()->lastInsertId();
}
// Insère une relation unique (like, clin d'œil…) ; renvoie false si elle existait déjà
function insert_pair(string $table, int $from, int $to, array $extra = []): bool {
    if (one("SELECT id FROM $table WHERE from_id = ? AND to_id = ?", [$from, $to])) return false;
    insert($table, ['from_id' => $from, 'to_id' => $to, 'created_at' => now()] + $extra);
    return true;
}
function now(): string { return date('Y-m-d H:i:s'); }
