<?php
// Point d'entrée unique de l'API : api/?r=route
require __DIR__ . '/../../app/bootstrap.php';

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
start_session();

$routes = [];
foreach (['auth', 'me', 'social', 'chat', 'media', 'admin'] as $f) $routes += require __DIR__ . "/../../app/routes/$f.php";

$r = (string) ($_GET['r'] ?? '');
if (!isset($routes[$r])) fail('Route inconnue', 404);
try {
    $routes[$r]();
} catch (Throwable $e) {
    error_log('[solaire] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    fail(is_dev() ? $e->getMessage() : 'Une erreur est survenue. Réessayez dans un instant.', 500);
}
