<?php
// Configuration. Ne modifiez pas ce fichier : copiez config.local.example.php en config.local.php.
$defaults = [
    'env' => 'dev',                       // 'dev' en local, 'prod' sur Infomaniak
    'db_dsn' => getenv('SOLAIRE_DB') ?: 'sqlite:' . __DIR__ . '/../storage/solaire.sqlite',
    'db_user' => null,
    'db_pass' => null,
    'base_url' => '',                     // ex. https://solaire.app (vide = déduit de la requête)
    'mail_from' => 'Solaire <hello@solaire.app>',
    'admin_password_hash' => '',          // password_hash('votre mot de passe', PASSWORD_DEFAULT)
    'storage' => getenv('SOLAIRE_STORAGE') ?: __DIR__ . '/../storage',
];
$local = is_file(__DIR__ . '/config.local.php') ? require __DIR__ . '/config.local.php' : [];
return array_merge($defaults, $local);
