<?php
// Outils de démonstration (uniquement quand env = 'dev').
const DEMO_REPLIES = [
    'Salut ! Content que ce soit réciproque.',
    'Bélier aussi, alors… on va avoir du caractère tous les deux.',
    'Tu cuisines quoi, quand tu veux impressionner quelqu’un ?',
    'J’adore. On en reparle autour d’un verre ?',
    'Avec plaisir.',
];
// À l'inscription : quelques membres de démo vous ont déjà remarqué, d'autres vous font un clin d'œil
function dev_welcome(int $uid): void {
    $id = fn($email) => (int) val('SELECT id FROM users WHERE email = ?', [$email]);
    $answers = ['karim@demo.solaire' => 'Les cafés de la Croix-Rousse le matin. On s’y croirait en vacances.', 'thomas@demo.solaire' => 'Le vieux Lyon un soir de novembre, quand les rues sont vides.'];
    foreach (['maxime@demo.solaire', 'karim@demo.solaire', 'thomas@demo.solaire'] as $e) if ($from = $id($e)) insert_pair('likes', $from, $uid, ['answer' => $answers[$e] ?? null]);
    foreach (['romain@demo.solaire', 'nathan@demo.solaire'] as $e) if ($from = $id($e)) insert_pair('winks', $from, $uid);
    if ($from = $id('adrien@demo.solaire')) insert_pair('passes', $from, $uid);
}
function dev_reply(int $from, int $to): void {
    $n = (int) val("SELECT COUNT(*) FROM messages WHERE from_id = ? AND to_id = ? AND type = 'text'", [$from, $to]);
    insert('messages', ['from_id' => $from, 'to_id' => $to, 'type' => 'text', 'body' => DEMO_REPLIES[min($n, count(DEMO_REPLIES) - 1)], 'created_at' => now()]);
}
