<?php
// Inscription, connexion par lien email, déconnexion.
return [
    'config' => fn() => json_out(['dev' => is_dev(), 'places' => PLACES, 'slots' => DRINK_SLOTS, 'reasons' => REPORT_REASONS, 'winkLimit' => WINK_LIMIT]),

    'auth/register' => function () {
        require_post();
        $email = mb_strtolower(trim((string) ($_POST['email'] ?? '')));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Email invalide.');
        $first = clean_text($_POST['firstName'] ?? '', 30);
        if (mb_strlen($first) < 2) fail('Indiquez votre prénom.');
        $birth = (string) ($_POST['birthdate'] ?? '');
        $age = preg_match('/^\d{4}-\d{2}-\d{2}$/', $birth) ? age($birth) : null;
        if ($age === null) fail('Indiquez votre date de naissance.');
        if ($age < 18) fail('Réservé aux majeurs.');
        [$city, $district] = split_place((string) ($_POST['place'] ?? ''));
        $intention = (string) ($_POST['intention'] ?? '');
        if (!isset(INTENTIONS[$intention])) fail('Choisissez une intention.');
        $prompt = in_array($_POST['prompt'] ?? '', PROMPTS, true) ? $_POST['prompt'] : PROMPTS[0];
        $answer = clean_text($_POST['answer'] ?? '', 200);
        $interests = array_values(array_intersect(json_list($_POST['interests'] ?? '[]'), INTERESTS));
        $photos = $_FILES['photos'] ?? null;
        $count = $photos ? count((array) $photos['name']) : 0;
        if ($count < 2) fail('Ajoutez au moins 2 photos.');
        if ($count > 6) fail('6 photos maximum.');
        if (empty($_FILES['selfie']) && !is_dev()) fail('Le selfie de vérification est obligatoire.');

        // Email déjà utilisé : on envoie un lien de connexion, sans créer de doublon
        if ($existing = one('SELECT id, status FROM users WHERE email = ?', [$email])) {
            $link = $existing['status'] === 'active' ? send_login_link($email) : null;
            json_out(['status' => 'check-email', 'devLink' => is_dev() ? $link : null]);
        }
        $uid = insert('users', [
            'email' => $email, 'first_name' => $first, 'birthdate' => $birth, 'city' => $city, 'district' => $district,
            'intention' => $intention, 'prompt' => $prompt, 'answer' => $answer, 'interests' => json_encode($interests, JSON_UNESCAPED_UNICODE),
            'languages' => '[]', 'settings' => '{}', 'created_at' => now(),
        ]);
        for ($i = 0; $i < $count; $i++) {
            $f = ['name' => $photos['name'][$i], 'tmp_name' => $photos['tmp_name'][$i], 'error' => $photos['error'][$i], 'size' => $photos['size'][$i]];
            insert('photos', ['user_id' => $uid, 'file' => save_image($f, 'photos'), 'position' => $i, 'status' => 'pending', 'created_at' => now()]);
        }
        if (!empty($_FILES['selfie'])) {
            insert('selfies', ['user_id' => $uid, 'file' => save_image($_FILES['selfie'], 'selfies'), 'gesture' => clean_text($_POST['gesture'] ?? '', 80, false), 'created_at' => now()]);
        }
        login_user($uid);
        if (is_dev()) dev_welcome($uid);
        json_out(['status' => 'created']);
    },

    'auth/request' => function () {
        require_post();
        $email = mb_strtolower(trim((string) arg('email', '')));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Email invalide.');
        $u = one("SELECT id FROM users WHERE email = ? AND status = 'active'", [$email]);
        $link = $u ? send_login_link($email) : null;
        // Même réponse que le compte existe ou non (on ne révèle pas qui est inscrit)
        json_out(['status' => 'sent', 'devLink' => is_dev() ? $link : null]);
    },

    'auth/verify' => function () {
        $token = (string) ($_GET['token'] ?? '');
        $row = $token ? one('SELECT * FROM login_tokens WHERE token_hash = ?', [hash('sha256', $token)]) : null;
        $ok = $row && !$row['used_at'] && strtotime($row['expires_at']) > time();
        $u = $ok ? one("SELECT id FROM users WHERE email = ? AND status = 'active'", [$row['email']]) : null;
        if ($row) q('UPDATE login_tokens SET used_at = ? WHERE id = ?', [now(), $row['id']]);
        if (!$u) { header('Location: ' . base_url() . '/connexion.html?lien=expire'); exit; }
        login_user((int) $u['id']);
        header('Location: ' . base_url() . '/app.html');
        exit;
    },

    'auth/logout' => function () { require_post(); logout_user(); json_out(['ok' => true]); },
];
