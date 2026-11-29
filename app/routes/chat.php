<?php
// Conversations : ouvertes seulement quand l'intérêt est réciproque.

function chat_partner(array $me): array {
    $m = target_member($me);
    $rel = relations((int) $me['id']);
    if (in_array((int) $m['id'], $rel['blocked'], true) || !is_connected($rel, (int) $m['id'])) fail('Cette conversation n’est pas ouverte.', 403);
    return $m;
}
function msg_out(array $x, int $me): array {
    return ['id' => (int) $x['id'], 'from' => (int) $x['from_id'] === $me ? 'me' : 'them', 'type' => $x['type'], 'text' => $x['body'],
            'place' => $x['place'], 'slot' => $x['slot'], 'status' => $x['status'], 'at' => $x['created_at']];
}
function drink_accepted(int $a, int $b): bool {
    return (bool) one("SELECT id FROM messages WHERE type = 'drink' AND status = 'accepted' AND ((from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?))", [$a, $b, $b, $a]);
}

return [
    'chats' => function () {
        $me = require_user();
        json_out(chat_list($me, relations((int) $me['id'])));
    },

    'chat' => function () {
        $me = require_user();
        $m = chat_partner($me);
        $a = (int) $me['id']; $b = (int) $m['id'];
        $after = (int) ($_GET['after'] ?? 0);
        $rows = all('SELECT * FROM messages WHERE id > ? AND ((from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)) ORDER BY id', [$after, $a, $b, $b, $a]);
        // Une proposition déjà traitée change de statut : on renvoie aussi les propositions récentes
        $drinks = all("SELECT * FROM messages WHERE type = 'drink' AND ((from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?))", [$a, $b, $b, $a]);
        q('UPDATE messages SET read_at = ? WHERE from_id = ? AND to_id = ? AND read_at IS NULL', [now(), $b, $a]);
        json_out([
            'member' => ['id' => $b, 'firstName' => $m['first_name'], 'age' => age($m['birthdate']), 'place' => place_label($m), 'photo' => first_photo($b), 'verified' => $m['verification'] === 'verified'],
            'messages' => array_map(fn($x) => msg_out($x, $a), $rows),
            'drinks' => array_map(fn($x) => msg_out($x, $a), $drinks),
            'drinkAccepted' => drink_accepted($a, $b),
            'canWrite' => $me['verification'] === 'verified',
        ]);
    },

    'chat/send' => function () {
        require_post();
        $me = require_user();
        if ($me['verification'] !== 'verified') fail('Vous pourrez écrire dès que votre profil sera vérifié.', 403);
        $m = chat_partner($me);
        $text = clean_text(arg('text', ''), 1000, !drink_accepted((int) $me['id'], (int) $m['id']));
        if ($text === '') fail('Message vide.');
        $id = insert('messages', ['from_id' => $me['id'], 'to_id' => $m['id'], 'type' => 'text', 'body' => $text, 'created_at' => now()]);
        if (is_dev() && $m['is_demo']) dev_reply((int) $m['id'], (int) $me['id']);
        json_out(['id' => $id]);
    },

    'chat/drink' => function () {
        require_post();
        $me = require_user();
        if ($me['verification'] !== 'verified') fail('Vous pourrez proposer un verre dès que votre profil sera vérifié.', 403);
        $m = chat_partner($me);
        $a = (int) $me['id']; $b = (int) $m['id'];
        if (one("SELECT id FROM messages WHERE type = 'drink' AND status IN ('pending','accepted') AND ((from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?))", [$a, $b, $b, $a])) fail('Un verre est déjà proposé.');
        $text = clean_text(arg('text', ''), 200);
        $place = clean_text(arg('place', ''), 60);
        $slot = (string) arg('slot', '');
        if (mb_strlen($text) < 5) fail('Écrivez un petit mot.');
        if (mb_strlen($place) < 2) fail('Indiquez un lieu.');
        if (!in_array($slot, DRINK_SLOTS, true)) fail('Choisissez un moment.');
        $id = insert('messages', ['from_id' => $a, 'to_id' => $b, 'type' => 'drink', 'body' => $text, 'place' => $place, 'slot' => $slot, 'status' => 'pending', 'created_at' => now()]);
        if (is_dev() && $m['is_demo']) {
            q("UPDATE messages SET status = 'accepted' WHERE id = ?", [$id]);
            insert('messages', ['from_id' => $b, 'to_id' => $a, 'type' => 'text', 'body' => "Avec plaisir. $slot, ça me va très bien.", 'created_at' => now()]);
        }
        json_out(['id' => $id]);
    },

    'chat/drink/answer' => function () {
        require_post();
        $me = require_user();
        $msg = one("SELECT * FROM messages WHERE id = ? AND to_id = ? AND type = 'drink' AND status = 'pending'", [(int) arg('msg'), $me['id']]) ?? fail('Proposition introuvable.', 404);
        q('UPDATE messages SET status = ? WHERE id = ?', [arg('accept') ? 'accepted' : 'declined', $msg['id']]);
        json_out(['ok' => true]);
    },
];
