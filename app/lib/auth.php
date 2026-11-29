<?php
function start_session(): void {
    session_name('solaire');
    session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 30, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
}
function login_user(int $id): void { session_regenerate_id(true); $_SESSION['uid'] = $id; }
function logout_user(): void { $_SESSION = []; session_destroy(); }

function current_user(): ?array {
    $id = $_SESSION['uid'] ?? null;
    if (!$id) return null;
    $u = one('SELECT * FROM users WHERE id = ?', [$id]);
    if (!$u || $u['status'] !== 'active') { logout_user(); return null; }
    if (!$u['last_seen'] || strtotime($u['last_seen']) < time() - 300) q('UPDATE users SET last_seen = ? WHERE id = ?', [now(), $id]);
    return $u;
}
function require_user(): array { return current_user() ?? fail('Connectez-vous pour continuer', 401); }
function require_admin(): void { if (empty($_SESSION['admin'])) fail('Accès réservé à la modération', 403); }
function is_dev(): bool { return config('env') === 'dev'; }

/* ---------- Lien de connexion par email ---------- */
function send_login_link(string $email): ?string {
    // 5 demandes par heure et par email au maximum
    $recent = (int) val('SELECT COUNT(*) FROM login_tokens WHERE email = ? AND created_at > ?', [$email, date('Y-m-d H:i:s', time() - 3600)]);
    if ($recent >= 5) return null;
    $token = bin2hex(random_bytes(32));
    insert('login_tokens', ['email' => $email, 'token_hash' => hash('sha256', $token), 'expires_at' => date('Y-m-d H:i:s', time() + 900), 'created_at' => now()]);
    $link = base_url() . '/api/?r=auth/verify&token=' . $token;
    $body = "Bonjour,\n\nVoici votre lien pour vous connecter à Solaire. Il est valable 15 minutes et ne sert qu'une fois :\n\n$link\n\nSi vous n'avez rien demandé, ignorez cet email.\n\nSolaire";
    if (is_dev()) {
        file_put_contents(config('storage') . '/mail.log', '[' . now() . "] À : $email\n$body\n\n", FILE_APPEND);
        return $link;
    }
    $headers = 'From: ' . config('mail_from') . "\r\nContent-Type: text/plain; charset=utf-8";
    @mail($email, '=?UTF-8?B?' . base64_encode('Votre lien de connexion Solaire') . '?=', $body, $headers);
    return null;
}
