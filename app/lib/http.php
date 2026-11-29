<?php
function json_out($data, int $code = 200): never {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function fail(string $msg, int $code = 400, array $extra = []): never { json_out(['error' => $msg] + $extra, $code); }

function input(): array {
    static $in = null;
    if ($in !== null) return $in;
    $type = $_SERVER['CONTENT_TYPE'] ?? '';
    $in = str_contains($type, 'application/json') ? (json_decode(file_get_contents('php://input'), true) ?: []) : $_POST;
    return $in;
}
function arg(string $k, $default = null) { return input()[$k] ?? $_GET[$k] ?? $default; }

// Les écritures exigent POST et un en-tête propre à l'app (bloque les requêtes venues d'un autre site)
function require_post(): void {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail('Méthode non autorisée', 405);
    if (($_SERVER['HTTP_X_SOLAIRE'] ?? '') !== '1') fail('Requête refusée', 403);
}
function is_https(): bool { return ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'; }
function base_url(): string {
    if (config('base_url')) return rtrim(config('base_url'), '/');
    $dir = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/api/index.php'))), '/');
    return (is_https() ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . $dir;
}
