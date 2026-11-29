<?php
declare(strict_types=1);
date_default_timezone_set('Europe/Paris');
mb_internal_encoding('UTF-8');

$GLOBALS['CONFIG'] = require __DIR__ . '/config.php';
function config(string $k) { return $GLOBALS['CONFIG'][$k] ?? null; }

foreach (['db', 'http', 'auth', 'util', 'media', 'match', 'dev'] as $lib) require __DIR__ . "/lib/$lib.php";
foreach (['photos', 'selfies', 'voices'] as $d) if (!is_dir(config('storage') . "/uploads/$d")) mkdir(config('storage') . "/uploads/$d", 0775, true);
