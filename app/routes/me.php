<?php
// Mon profil : lecture, modification, photos, voix, réglages, export, suppression.

function me_payload(array $u): array {
    return [
        'id' => (int) $u['id'], 'email' => $u['email'], 'firstName' => $u['first_name'], 'birthdate' => $u['birthdate'],
        'age' => age($u['birthdate']), 'city' => $u['city'], 'district' => $u['district'], 'place' => place_label($u),
        'intention' => $u['intention'], 'couple' => $u['couple'], 'position' => $u['position'], 'visibility' => $u['visibility'],
        'zodiac' => $u['zodiac'], 'job' => $u['job'],
        'height' => $u['height'] !== null ? (int) $u['height'] : null, 'weight' => $u['weight'] !== null ? (int) $u['weight'] : null,
        'languages' => json_list($u['languages']), 'interests' => json_list($u['interests']),
        'prompt' => $u['prompt'], 'answer' => $u['answer'], 'question' => $u['question'],
        'photos' => photos_of((int) $u['id'], true), 'voice' => $u['voice'] ? media_url('voice', (int) $u['id']) : null,
        'verification' => $u['verification'], 'settings' => settings_of($u), 'dev' => is_dev(),
    ];
}

return [
    'me' => fn() => json_out(me_payload(require_user())),

    'me/update' => function () {
        require_post();
        $u = require_user();
        $in = input();
        $set = [];
        foreach ($in as $k => $v) {
            $v = is_string($v) ? trim($v) : $v;
            $empty = $v === '' || $v === null || $v === [];
            switch ($k) {
                case 'place': [$set['city'], $set['district']] = split_place((string) $v); break;
                case 'job': $set['job'] = $empty ? null : clean_text($v, 40); break;
                case 'height': $set['height'] = $empty ? null : ((int) $v >= 100 && (int) $v <= 230 ? (int) $v : fail('Entre 100 et 230 cm.')); break;
                case 'weight': $set['weight'] = $empty ? null : ((int) $v >= 30 && (int) $v <= 250 ? (int) $v : fail('Entre 30 et 250 kg.')); break;
                case 'languages': $set['languages'] = json_encode(array_slice(array_values(array_intersect((array) $v, LANGUAGES)), 0, 4), JSON_UNESCAPED_UNICODE); break;
                case 'interests': $set['interests'] = json_encode(array_slice(array_values(array_intersect((array) $v, INTERESTS)), 0, 5), JSON_UNESCAPED_UNICODE); break;
                case 'intention': isset(INTENTIONS[$v]) ? $set['intention'] = $v : fail('Choix invalide.'); break;
                case 'couple': case 'position': case 'visibility': case 'zodiac':
                    $list = ['couple' => COUPLE, 'position' => POSITIONS, 'visibility' => VISIBILITY, 'zodiac' => ZODIAC][$k];
                    $set[$k] = $empty ? null : (in_array($v, $list, true) ? $v : fail('Choix invalide.'));
                    break;
                case 'question':
                    $qv = clean_text($v, 120);
                    $set['question'] = $qv === '' ? null : (str_ends_with($qv, '?') ? $qv : "$qv ?");
                    break;
                case 'prompt': in_array($v, PROMPTS, true) ? $set['prompt'] = $v : fail('Choix invalide.'); break;
                case 'answer': $set['answer'] = clean_text($v, 200); break;
            }
        }
        if ($set) q('UPDATE users SET ' . implode(', ', array_map(fn($c) => "$c = ?", array_keys($set))) . ' WHERE id = ?', [...array_values($set), $u['id']]);
        json_out(me_payload(one('SELECT * FROM users WHERE id = ?', [$u['id']])));
    },

    'me/settings' => function () {
        require_post();
        $u = require_user();
        $s = settings_of($u);
        foreach (input() as $k => $v) if (array_key_exists($k, $s)) $s[$k] = (bool) $v;
        q('UPDATE users SET settings = ? WHERE id = ?', [json_encode($s), $u['id']]);
        json_out(['settings' => $s]);
    },

    'me/photo' => function () {
        require_post();
        $u = require_user();
        $n = (int) val('SELECT COUNT(*) FROM photos WHERE user_id = ?', [$u['id']]);
        if ($n >= 6) fail('6 photos maximum.');
        if (empty($_FILES['photo'])) fail('Aucune photo reçue.');
        $pos = (int) val('SELECT COALESCE(MAX(position), -1) + 1 FROM photos WHERE user_id = ?', [$u['id']]);
        insert('photos', ['user_id' => $u['id'], 'file' => save_image($_FILES['photo'], 'photos'), 'position' => $pos, 'status' => is_dev() ? 'approved' : 'pending', 'created_at' => now()]);
        json_out(me_payload($u));
    },
    'me/photo/main' => function () {
        require_post();
        $u = require_user();
        $id = (int) arg('id');
        if (!one('SELECT id FROM photos WHERE id = ? AND user_id = ?', [$id, $u['id']])) fail('Photo introuvable.', 404);
        q('UPDATE photos SET position = position + 1 WHERE user_id = ?', [$u['id']]);
        q('UPDATE photos SET position = 0 WHERE id = ?', [$id]);
        json_out(me_payload($u));
    },
    'me/photo/delete' => function () {
        require_post();
        $u = require_user();
        $p = one('SELECT * FROM photos WHERE id = ? AND user_id = ?', [(int) arg('id'), $u['id']]) ?? fail('Photo introuvable.', 404);
        if ((int) val('SELECT COUNT(*) FROM photos WHERE user_id = ?', [$u['id']]) <= 2) fail('Gardez au moins 2 photos.');
        delete_file('photos', $p['file']);
        q('DELETE FROM photos WHERE id = ?', [$p['id']]);
        json_out(me_payload($u));
    },

    'me/voice' => function () {
        require_post();
        $u = require_user();
        if (empty($_FILES['voice'])) fail('Aucun enregistrement reçu.');
        delete_file('voices', $u['voice']);
        q('UPDATE users SET voice = ? WHERE id = ?', [save_audio($_FILES['voice']), $u['id']]);
        json_out(me_payload(one('SELECT * FROM users WHERE id = ?', [$u['id']])));
    },
    'me/voice/delete' => function () {
        require_post();
        $u = require_user();
        delete_file('voices', $u['voice']);
        q('UPDATE users SET voice = NULL WHERE id = ?', [$u['id']]);
        json_out(me_payload(one('SELECT * FROM users WHERE id = ?', [$u['id']])));
    },

    // Réponses à ma question : seulement celles des personnes intéressées, visibles par moi seul
    'me/answers' => function () {
        $u = require_user();
        $rel = relations((int) $u['id']);
        $rows = all("SELECT us.*, l.answer AS like_answer, l.created_at AS liked_at FROM likes l JOIN users us ON us.id = l.from_id
                     WHERE l.to_id = ? AND l.answer IS NOT NULL AND l.answer <> '' AND us.status = 'active' ORDER BY l.created_at DESC", [$u['id']]);
        $rows = array_filter($rows, fn($r) => !in_array((int) $r['id'], $rel['blocked'], true));
        json_out(array_values(array_map(fn($r) => ['id' => (int) $r['id'], 'firstName' => $r['first_name'], 'age' => age($r['birthdate']), 'answer' => $r['like_answer']], $rows)));
    },

    'me/blocked' => function () {
        $u = require_user();
        $rows = all('SELECT us.* FROM blocks b JOIN users us ON us.id = b.to_id WHERE b.from_id = ? ORDER BY b.created_at DESC', [$u['id']]);
        json_out(array_map(fn($m) => ['id' => (int) $m['id'], 'firstName' => $m['first_name'], 'age' => age($m['birthdate']), 'photo' => first_photo((int) $m['id'])], $rows));
    },

    // Export RGPD : tout ce que Solaire sait de vous
    'me/export' => function () {
        $u = require_user();
        $id = (int) $u['id'];
        $data = [
            'profil' => array_diff_key(me_payload($u), ['dev' => 1]),
            'photos' => all('SELECT id, status, created_at FROM photos WHERE user_id = ?', [$id]),
            'interets_envoyes' => all('SELECT to_id, answer, created_at FROM likes WHERE from_id = ?', [$id]),
            'clins_d_oeil_envoyes' => all('SELECT to_id, created_at FROM winks WHERE from_id = ?', [$id]),
            'profils_passes' => all('SELECT to_id, created_at FROM passes WHERE from_id = ?', [$id]),
            'blocages' => all('SELECT to_id, created_at FROM blocks WHERE from_id = ?', [$id]),
            'signalements' => all('SELECT to_id, reason, created_at FROM reports WHERE from_id = ?', [$id]),
            'messages_envoyes' => all('SELECT to_id, type, body, place, slot, created_at FROM messages WHERE from_id = ?', [$id]),
            'exporte_le' => now(),
        ];
        header('Content-Disposition: attachment; filename="solaire-mes-donnees.json"');
        json_out($data);
    },

    'me/delete' => function () {
        require_post();
        $u = require_user();
        $id = (int) $u['id'];
        foreach (all('SELECT file FROM photos WHERE user_id = ?', [$id]) as $p) delete_file('photos', $p['file']);
        foreach (all('SELECT file FROM selfies WHERE user_id = ?', [$id]) as $p) delete_file('selfies', $p['file']);
        delete_file('voices', $u['voice']);
        foreach (['photos', 'selfies'] as $t) q("DELETE FROM $t WHERE user_id = ?", [$id]);
        foreach (['likes', 'passes', 'winks', 'blocks', 'messages'] as $t) q("DELETE FROM $t WHERE from_id = ? OR to_id = ?", [$id, $id]);
        q('DELETE FROM login_tokens WHERE email = ?', [$u['email']]);
        q('DELETE FROM users WHERE id = ?', [$id]);
        logout_user();
        json_out(['ok' => true]);
    },

    // Démo locale uniquement : valider son propre profil sans passer par la modération
    'me/dev-verify' => function () {
        require_post();
        if (!is_dev()) fail('Indisponible', 404);
        $u = require_user();
        q("UPDATE users SET verification = 'verified' WHERE id = ?", [$u['id']]);
        q("UPDATE photos SET status = 'approved' WHERE user_id = ?", [$u['id']]);
        json_out(me_payload(one('SELECT * FROM users WHERE id = ?', [$u['id']])));
    },
];
