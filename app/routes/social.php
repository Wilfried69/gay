<?php
// Découverte et interactions : Aujourd'hui, Voisins, profil d'un membre, intérêt, clin d'œil, passer, bloquer, signaler.

function target_member(array $me): array {
    $id = (int) arg('id');
    $m = $id && $id !== (int) $me['id'] ? one("SELECT * FROM users WHERE id = ? AND status = 'active'", [$id]) : null;
    if (!$m) fail('Ce profil n’est plus disponible.', 404);
    return $m;
}
function last_message(int $a, int $b): ?array {
    return one('SELECT * FROM messages WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?) ORDER BY id DESC LIMIT 1', [$a, $b, $b, $a]);
}
function chat_list(array $me, array $rel): array {
    $ids = array_unique(array_merge($rel['liked'], $rel['winked']));
    $out = [];
    foreach ($ids as $id) {
        if (!is_connected($rel, $id) || in_array($id, $rel['blocked'], true)) continue;
        $m = one("SELECT * FROM users WHERE id = ? AND status = 'active'", [$id]);
        if (!$m) continue;
        $last = last_message((int) $me['id'], $id);
        $out[] = [
            'id' => $id, 'firstName' => $m['first_name'], 'age' => age($m['birthdate']), 'place' => place_label($m),
            'photo' => first_photo($id), 'verified' => $m['verification'] === 'verified',
            'last' => $last ? ['from' => (int) $last['from_id'] === (int) $me['id'] ? 'me' : 'them', 'type' => $last['type'], 'text' => $last['body'], 'at' => $last['created_at']] : null,
            'unread' => (int) val('SELECT COUNT(*) FROM messages WHERE from_id = ? AND to_id = ? AND read_at IS NULL', [$id, $me['id']]),
        ];
    }
    usort($out, fn($x, $y) => strcmp($y['last']['at'] ?? '', $x['last']['at'] ?? ''));
    return $out;
}
// Résultat d'un intérêt ou d'un clin d'œil : réciproque ou non
function interaction_result(int $me, int $id): array {
    return ['mutual' => connected_pair($me, $id)];
}

return [
    'home' => function () {
        $me = require_user();
        $rel = relations((int) $me['id']);
        $members = visible_members($me, $rel);
        $cards = array_map(fn($m) => card($me, $m, $rel), $members);
        $fresh = array_filter($cards, fn($c) => !$c['connected']);
        json_out([
            'proposals' => array_slice(sort_cards(array_values($fresh)), 0, 3),
            'winks' => array_values(array_filter($fresh, fn($c) => $c['winkedYou'] && !$c['winked'])),
            'noticed' => array_values(array_filter($fresh, fn($c) => $c['likedYou'])),
            'chats' => array_slice(chat_list($me, $rel), 0, 3),
        ]);
    },

    'nearby' => function () {
        $me = require_user();
        $rel = relations((int) $me['id']);
        $cards = array_filter(array_map(fn($m) => card($me, $m, $rel), visible_members($me, $rel)), fn($c) => !$c['connected']);
        json_out(['from' => place_label($me), 'members' => sort_cards(array_values($cards))]);
    },

    'member' => function () {
        $me = require_user();
        $m = target_member($me);
        $id = (int) $m['id'];
        $rel = relations((int) $me['id']);
        if (in_array($id, $rel['blocked'], true) || ($m['verification'] !== 'verified' && !is_connected($rel, $id))) fail('Ce profil n’est plus disponible.', 404);
        $c = commons($me, $m);
        json_out(card($me, $m, $rel) + [
            'photos' => photos_of($id),
            'intention' => INTENTIONS[$m['intention']] ?? null, 'couple' => $m['couple'], 'position' => $m['position'],
            'visibility' => $m['visibility'], 'zodiac' => $m['zodiac'], 'job' => $m['job'],
            'height' => $m['height'] !== null ? (int) $m['height'] : null, 'weight' => $m['weight'] !== null ? (int) $m['weight'] : null,
            'languages' => json_list($m['languages']), 'interests' => json_list($m['interests']),
            'prompt' => $m['prompt'], 'answer' => $m['answer'], 'question' => $m['question'],
            'voice' => $m['voice'] ? media_url('voice', $id) : null,
            'shared' => $c['shared'], 'sharedTotal' => $c['total'],
            'sharedKeys' => array_column($c['shared'], 'key'),
        ]);
    },

    'like' => function () {
        require_post();
        $me = require_user();
        $m = target_member($me);
        $answer = clean_text(arg('answer', ''), 200);
        insert_pair('likes', (int) $me['id'], (int) $m['id'], ['answer' => $answer ?: null]);
        q('DELETE FROM passes WHERE from_id = ? AND to_id = ?', [$me['id'], $m['id']]);
        json_out(interaction_result((int) $me['id'], (int) $m['id']));
    },

    'wink' => function () {
        require_post();
        $me = require_user();
        $m = target_member($me);
        if (one('SELECT id FROM winks WHERE from_id = ? AND to_id = ?', [$me['id'], $m['id']])) json_out(['result' => 'already']);
        $today = (int) val('SELECT COUNT(*) FROM winks WHERE from_id = ? AND created_at >= ?', [$me['id'], date('Y-m-d 00:00:00')]);
        if ($today >= WINK_LIMIT) json_out(['result' => 'limit']);
        insert_pair('winks', (int) $me['id'], (int) $m['id']);
        $r = interaction_result((int) $me['id'], (int) $m['id']);
        json_out(['result' => $r['mutual'] ? 'mutual' : 'sent'] + $r);
    },

    'pass' => function () {
        require_post();
        $me = require_user();
        $m = target_member($me);
        insert_pair('passes', (int) $me['id'], (int) $m['id']);
        json_out(['ok' => true]);
    },

    'block' => function () {
        require_post();
        $me = require_user();
        $m = target_member($me);
        insert_pair('blocks', (int) $me['id'], (int) $m['id']);
        json_out(['ok' => true]);
    },
    'unblock' => function () {
        require_post();
        $me = require_user();
        q('DELETE FROM blocks WHERE from_id = ? AND to_id = ?', [$me['id'], (int) arg('id')]);
        json_out(['ok' => true]);
    },

    'report' => function () {
        require_post();
        $me = require_user();
        $m = target_member($me);
        $reason = (string) arg('reason', '');
        if (!in_array($reason, REPORT_REASONS, true)) fail('Choisissez un motif.');
        insert('reports', ['from_id' => $me['id'], 'to_id' => $m['id'], 'reason' => $reason, 'status' => 'open', 'created_at' => now()]);
        if (arg('block', true)) insert_pair('blocks', (int) $me['id'], (int) $m['id']);
        json_out(['ok' => true]);
    },
];
