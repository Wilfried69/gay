<?php
// Copiez ce fichier en config.local.php sur le serveur (il n'est jamais versionné).
return [
    'env' => 'prod',
    // Base MySQL Infomaniak (Manager > Hébergement > Bases de données)
    'db_dsn' => 'mysql:host=xxxx.myd.infomaniak.com;dbname=xxxx_solaire;charset=utf8mb4',
    'db_user' => 'xxxx_solaire',
    'db_pass' => 'mot-de-passe',
    'base_url' => 'https://solaire.app',
    'mail_from' => 'Solaire <hello@solaire.app>',
    // Générer avec : php -r "echo password_hash('votre-mot-de-passe', PASSWORD_DEFAULT);"
    'admin_password_hash' => '',
];
