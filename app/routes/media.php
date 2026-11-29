<?php
// Photos et voix : réservées aux membres connectés. Selfies : modération uniquement.
return [
    'media' => function () {
        $kind = $_GET['k'] ?? '';
        $id = (int) ($_GET['id'] ?? 0);
        if ($kind === 'selfie') {
            require_admin();
            $s = one('SELECT file FROM selfies WHERE id = ?', [$id]) ?? fail('Introuvable', 404);
            serve_file('selfies', $s['file']);
        }
        $isAdmin = !empty($_SESSION['admin']);
        $me = $isAdmin ? null : require_user();
        if ($kind === 'photo') {
            $p = one('SELECT * FROM photos WHERE id = ?', [$id]) ?? fail('Introuvable', 404);
            $own = $me && (int) $p['user_id'] === (int) $me['id'];
            if (!$isAdmin && !$own) {
                if ($p['status'] !== 'approved') fail('Introuvable', 404);
                if (in_array((int) $p['user_id'], relations((int) $me['id'])['blocked'], true)) fail('Introuvable', 404);
            }
            serve_file('photos', $p['file']);
        }
        if ($kind === 'voice') {
            $u = one('SELECT voice FROM users WHERE id = ?', [$id]);
            if (!$u || !$u['voice']) fail('Introuvable', 404);
            serve_file('voices', $u['voice']);
        }
        fail('Introuvable', 404);
    },
];
