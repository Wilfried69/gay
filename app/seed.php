<?php
// Crée les membres de démonstration (local uniquement) : php app/seed.php
require __DIR__ . '/bootstrap.php';
if (!is_dev()) exit("Réservé à l'environnement de développement.\n");

$members = [
    ['maxime', 'Maxime', '1997-04-02', '4e', 'durable', 'Ouvert', 'Actif', 'Out', 'Bélier', 'Visual merchandiser', 120, 30, ['Français', 'Anglais'], ['Cuisine', 'Voyages', 'Cinéma', 'Course à pied'], 'On s’entendra si', 'Vous préférez une vraie conversation à cent messages.', 'Le dernier endroit qui vous a donné envie de partir ?', ['#2B2622', '#7A6A5C'], ['#1F2428', '#5E6B74'], ['#2A2620', '#6F6656']],
    ['karim', 'Karim', '1995-01-12', '3e', 'serieux', 'À discuter', 'Versatile', 'Out', 'Balance', 'Médecin', 176, 72, ['Français', 'Arabe'], ['Musique', 'Lecture', 'Randonnée'], 'On s’entendra si', 'Vous aimez les longues marches et les silences confortables.', 'Votre chanson pour un dimanche matin ?', ['#22262B', '#66737D']],
    ['thomas', 'Thomas', '1991-06-20', '2e', 'durable', 'Exclusif', 'Passif', 'Out auprès des proches', 'Cancer', 'Avocat', 185, 84, ['Français'], ['Vin', 'Théâtre', 'Cuisine'], 'Je suis fier de', 'Avoir appris à dire ce que je ressens.', null, ['#2C2A22', '#857F60']],
    ['hugo', 'Hugo', '1999-05-30', '4e', 'amitie', 'Ouvert', 'Versatile', 'Out', 'Gémeaux', 'Musicien', 174, 66, ['Français', 'Anglais'], ['Musique', 'Voyages', 'Danse'], 'Mon plus beau voyage', 'Lisbonne, un carnet, aucun plan.', null, ['#2E2A35', '#7F7890']],
    ['romain', 'Romain', '1993-09-01', '1er', 'durable', 'Exclusif', 'Actif', 'Out', 'Vierge', 'Libraire', 178, 74, ['Français', 'Espagnol'], ['Lecture', 'Cuisine', 'Théâtre'], 'On s’entendra si', 'Vous aimez les librairies où l’on se perd.', null, ['#2A2421', '#80695A']],
    ['nathan', 'Nathan', '1996-08-11', '9e', 'serieux', 'Ouvert', 'Versatile', 'Out', 'Lion', 'Kinésithérapeute', 182, 78, ['Français'], ['Course à pied', 'Voyages', 'Cuisine'], 'Je suis fier de', 'Avoir couru mon premier marathon à Lyon.', null, ['#1F2621', '#5E7466']],
    ['adrien', 'Adrien', '1998-05-02', '4e', 'durable', 'Ouvert', 'Actif', 'Out', 'Taureau', 'Graphiste', 179, 70, ['Français', 'Anglais'], ['Cuisine', 'Voyages', 'Art'], 'Mon plus beau voyage', 'Le Japon en train de nuit.', null, ['#272330', '#6F6884']],
    ['louis', 'Louis', '1990-03-15', '', 'durable', 'Exclusif', 'Passif', 'Discret', 'Poissons', 'Ingénieur', 175, 73, ['Français'], ['Cuisine', 'Jardinage'], 'On s’entendra si', 'Vous aimez les dimanches lents.', null, ['#262626', '#6E6E6E']],
];

// Photo de démonstration : dégradé et silhouette (aucune vraie personne)
function demo_photo(array $c): string {
    [$a, $b] = array_map(fn($h) => sscanf($h, '#%02x%02x%02x'), $c);
    $w = 900; $h = 1200;
    $im = imagecreatetruecolor($w, $h);
    for ($y = 0; $y < $h; $y++) {
        $t = $y / $h;
        $col = imagecolorallocate($im, (int) ($b[0] + ($a[0] - $b[0]) * $t), (int) ($b[1] + ($a[1] - $b[1]) * $t), (int) ($b[2] + ($a[2] - $b[2]) * $t));
        imageline($im, 0, $y, $w, $y, $col);
    }
    $sil = imagecolorallocatealpha($im, (int) ($a[0] * .7), (int) ($a[1] * .7), (int) ($a[2] * .7), 40);
    imagefilledellipse($im, 450, 520, 300, 300, $sil);
    imagefilledellipse($im, 450, 1260, 900, 760, $sil);
    $name = bin2hex(random_bytes(16)) . '.jpg';
    imagejpeg($im, upload_dir('photos') . "/$name", 85);
    imagedestroy($im);
    return $name;
}

foreach ($members as $m) {
    [$key, $first, $birth, $district, $intention, $couple, $position, $visibility, $zodiac, $job, $height, $weight, $langs, $interests, $prompt, $answer, $question] = $m;
    $email = "$key@demo.solaire";
    if (one('SELECT id FROM users WHERE email = ?', [$email])) { echo "$first existe déjà\n"; continue; }
    $id = insert('users', [
        'email' => $email, 'first_name' => $first, 'birthdate' => $birth,
        'city' => $district ? 'Lyon' : 'Villeurbanne', 'district' => $district,
        'intention' => $intention, 'couple' => $couple, 'position' => $position, 'visibility' => $visibility, 'zodiac' => $zodiac,
        'job' => $job, 'height' => $height, 'weight' => $weight,
        'languages' => json_encode($langs, JSON_UNESCAPED_UNICODE), 'interests' => json_encode($interests, JSON_UNESCAPED_UNICODE),
        'prompt' => $prompt, 'answer' => $answer, 'question' => $question,
        'verification' => 'verified', 'settings' => '{}', 'is_demo' => 1, 'created_at' => now(),
    ]);
    foreach (array_slice($m, 17) as $i => $colors) insert('photos', ['user_id' => $id, 'file' => demo_photo($colors), 'position' => $i, 'status' => 'approved', 'created_at' => now()]);
    echo "$first créé\n";
}
