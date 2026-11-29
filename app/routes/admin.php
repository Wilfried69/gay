<?php
// Modération : validation des profils et des photos, signalements.
return [
    'admin/login' => function () {
        require_post();
        $hash = config('admin_password_hash');
        $pass = (string) arg('password', '');
        $ok = $hash ? password_verify($pass, $hash) : (is_dev() && $pass === 'solaire');
        if (!$ok) { usleep(400000); fail('Mot de passe incorrect.', 403); }
        session_regenerate_id(true);
        $_SESSION['admin'] = true;
        json_out(['ok' => true]);
    },
    'admin/logout' => function () { require_post(); unset($_SESSION['admin']); json_out(['ok' => true]); },

    'admin/queue' => function () {
        require_admin();
        $users = all("SELECT * FROM users WHERE verification = 'pending' AND status = 'active' ORDER BY created_at");
        $profiles = array_map(function ($u) {
            $s = one('SELECT id, gesture FROM selfies WHERE user_id = ? ORDER BY id DESC LIMIT 1', [$u['id']]);
            return ['id' => (int) $u['id'], 'firstName' => $u['first_name'], 'age' => age($u['birthdate']), 'place' => place_label($u), 'createdAt' => $u['created_at'],
                    'selfie' => $s ? media_url('selfie', (int) $s['id']) : null, 'gesture' => $s['gesture'] ?? null, 'photos' => photos_of((int) $u['id'], true)];
        }, $users);
        $photos = all("SELECT p.id, p.user_id, us.first_name FROM photos p JOIN users us ON us.id = p.user_id WHERE p.status = 'pending' AND us.verification = 'verified' ORDER BY p.created_at");
        $reports = all("SELECT r.*, a.first_name AS from_name, b.first_name AS to_name, b.status AS to_status FROM reports r JOIN users a ON a.id = r.from_id JOIN users b ON b.id = r.to_id WHERE r.status = 'open' ORDER BY r.created_at");
        json_out([
            'profiles' => $profiles,
            'photos' => array_map(fn($p) => ['id' => (int) $p['id'], 'userId' => (int) $p['user_id'], 'firstName' => $p['first_name'], 'url' => media_url('photo', (int) $p['id'])], $photos),
            'reports' => array_map(fn($r) => ['id' => (int) $r['id'], 'reason' => $r['reason'], 'from' => $r['from_name'], 'to' => $r['to_name'], 'toId' => (int) $r['to_id'], 'at' => $r['created_at'],
                'count' => (int) val("SELECT COUNT(*) FROM reports WHERE to_id = ? AND status = 'open'", [$r['to_id']])], $reports),
        ]);
    },

    // Valider ou refuser un profil ; le selfie est supprimé dès la décision
    'admin/profile' => function () {
        require_post();
        require_admin();
        $id = (int) arg('id');
        $ok = (bool) arg('approve');
        q('UPDATE users SET verification = ? WHERE id = ?', [$ok ? 'verified' : 'rejected', $id]);
        if ($ok) q("UPDATE photos SET status = 'approved' WHERE user_id = ? AND status = 'pending'", [$id]);
        foreach (all('SELECT file FROM selfies WHERE user_id = ?', [$id]) as $s) delete_file('selfies', $s['file']);
        q('DELETE FROM selfies WHERE user_id = ?', [$id]);
        json_out(['ok' => true]);
    },
    'admin/photo' => function () {
        require_post();
        require_admin();
        $p = one('SELECT * FROM photos WHERE id = ?', [(int) arg('id')]) ?? fail('Introuvable', 404);
        if (arg('approve')) q("UPDATE photos SET status = 'approved' WHERE id = ?", [$p['id']]);
        else { delete_file('photos', $p['file']); q('DELETE FROM photos WHERE id = ?', [$p['id']]); }
        json_out(['ok' => true]);
    },
    'admin/report' => function () {
        require_post();
        require_admin();
        $r = one('SELECT * FROM reports WHERE id = ?', [(int) arg('id')]) ?? fail('Introuvable', 404);
        if (arg('action') === 'ban') {
            q("UPDATE users SET status = 'banned' WHERE id = ?", [$r['to_id']]);
            q("UPDATE reports SET status = 'closed' WHERE to_id = ?", [$r['to_id']]);
        } else {
            q("UPDATE reports SET status = 'dismissed' WHERE id = ?", [$r['id']]);
        }
        json_out(['ok' => true]);
    },
];
