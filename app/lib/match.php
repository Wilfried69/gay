<?php
// Relations, points en commun, proximité, cartes de profil.

function proximity(array $me, array $m): array {
    $a = place_label($me); $b = place_label($m);
    if ($a && $a === $b) return ['rank' => 0, 'label' => 'Voisins'];
    if (in_array($b, NEIGHBORS[$a] ?? [], true)) return ['rank' => 1, 'label' => 'Voisins'];
    if ($me['city'] && $me['city'] === $m['city']) return ['rank' => 2, 'label' => ''];
    return ['rank' => 3, 'label' => ''];
}
function positions_match(?string $a, ?string $b): bool {
    if (!$a || !$b) return false;
    return $a === 'Versatile' || $b === 'Versatile' || ($a === 'Actif' && $b === 'Passif') || ($a === 'Passif' && $b === 'Actif');
}
function commons(array $me, array $m): array {
    $same = fn($k) => $me[$k] && $m[$k] && $me[$k] === $m[$k];
    $inter = fn($k) => array_values(array_intersect(json_list($m[$k]), json_list($me[$k])));
    $checks = [
        ['intention', 'Recherche', $same('intention') ? (INTENTIONS[$m['intention']] ?? '') : ''],
        ['couple', 'La relation', $same('couple') ? $m['couple'] : ''],
        ['position', 'Positions', positions_match($me['position'], $m['position']) ? 'Compatibles' : ''],
        ['visibility', 'Visibilité', $same('visibility') ? $m['visibility'] : ''],
        ['languages', 'Langues', implode(', ', $inter('languages'))],
        ['interests', 'Intérêts', implode(' · ', $inter('interests'))],
        ['city', 'Ville', $same('city') ? $m['city'] : ''],
    ];
    $shared = [];
    foreach ($checks as [$key, $label, $value]) if ($value) $shared[] = compact('key', 'label', 'value');
    return ['shared' => $shared, 'total' => count($checks)];
}

// Toutes les relations de l'utilisateur, en une fois
function relations(int $uid): array {
    $col = fn($sql) => array_map('intval', array_column(all($sql, [$uid]), 'id'));
    return [
        'liked' => $col('SELECT to_id AS id FROM likes WHERE from_id = ?'),
        'likedMe' => $col('SELECT from_id AS id FROM likes WHERE to_id = ?'),
        'winked' => $col('SELECT to_id AS id FROM winks WHERE from_id = ?'),
        'winkedMe' => $col('SELECT from_id AS id FROM winks WHERE to_id = ?'),
        'passed' => $col('SELECT to_id AS id FROM passes WHERE from_id = ?'),
        'passedMe' => $col('SELECT from_id AS id FROM passes WHERE to_id = ?'),
        'blocked' => array_merge($col('SELECT to_id AS id FROM blocks WHERE from_id = ?'), $col('SELECT from_id AS id FROM blocks WHERE to_id = ?')),
        'iBlocked' => $col('SELECT to_id AS id FROM blocks WHERE from_id = ?'),
    ];
}
// Réciproque : chacun a montré son intérêt ou fait un clin d'œil à l'autre
function is_connected(array $rel, int $id): bool {
    return (in_array($id, $rel['liked'], true) || in_array($id, $rel['winked'], true))
        && (in_array($id, $rel['likedMe'], true) || in_array($id, $rel['winkedMe'], true));
}
function connected_pair(int $a, int $b): bool { return is_connected(relations($a), $b); }

// Membres visibles par $me : vérifiés, actifs, pas en pause, sans blocage, ne vous ont pas passé
function visible_members(array $me, array $rel, bool $includePassed = false): array {
    $rows = all("SELECT * FROM users WHERE id <> ? AND status = 'active' AND verification = 'verified'", [$me['id']]);
    return array_values(array_filter($rows, function ($m) use ($rel, $includePassed) {
        $id = (int) $m['id'];
        if (settings_of($m)['paused']) return false;
        if (in_array($id, $rel['blocked'], true) || in_array($id, $rel['passedMe'], true)) return false;
        if (!$includePassed && in_array($id, $rel['passed'], true)) return false;
        return true;
    }));
}

function first_photo(int $uid): ?string {
    $id = val("SELECT id FROM photos WHERE user_id = ? AND status = 'approved' ORDER BY position, id LIMIT 1", [$uid]);
    return $id ? media_url('photo', (int) $id) : null;
}
function card(array $me, array $m, array $rel): array {
    $id = (int) $m['id'];
    $p = proximity($me, $m);
    return [
        'id' => $id, 'firstName' => $m['first_name'], 'age' => age($m['birthdate']),
        'place' => place_label($m), 'near' => $p['label'], 'rank' => $p['rank'],
        'verified' => $m['verification'] === 'verified', 'photo' => first_photo($id),
        'commons' => count(commons($me, $m)['shared']),
        'likedYou' => in_array($id, $rel['likedMe'], true), 'winkedYou' => in_array($id, $rel['winkedMe'], true),
        'liked' => in_array($id, $rel['liked'], true), 'winked' => in_array($id, $rel['winked'], true),
        'connected' => is_connected($rel, $id),
    ];
}
function sort_cards(array $cards): array {
    usort($cards, fn($x, $y) => [$x['rank'], -$x['commons'], $x['id']] <=> [$y['rank'], -$y['commons'], $y['id']]);
    return $cards;
}
