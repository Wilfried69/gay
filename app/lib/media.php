<?php
// Fichiers privés (photos, selfies, voix) : stockés hors du dossier public, servis aux membres connectés.
function upload_dir(string $kind): string { return config('storage') . "/uploads/$kind"; }
function media_url(string $kind, int $id): string { return "api/?r=media&k=$kind&id=$id"; }

// Photo ou selfie : contrôle du type réel, redimension, ré-encodage (supprime les métadonnées dont le GPS)
function save_image(array $file, string $kind): string {
    if (($file['error'] ?? 1) !== UPLOAD_ERR_OK) fail('La photo n’a pas pu être envoyée.');
    if ($file['size'] > 10 * 1024 * 1024) fail('Photo trop lourde (10 Mo maximum).');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) fail('Format de photo non accepté.');
    $src = @imagecreatefromstring(file_get_contents($file['tmp_name']));
    if (!$src) fail('Cette photo n’a pas pu être lue.');
    $w = imagesx($src); $h = imagesy($src);
    $k = min(1, 1600 / max($w, $h));
    $dst = imagecreatetruecolor(max(1, (int) round($w * $k)), max(1, (int) round($h * $k)));
    imagecopyresampled($dst, $src, 0, 0, 0, 0, imagesx($dst), imagesy($dst), $w, $h);
    $name = bin2hex(random_bytes(16)) . '.jpg';
    imagejpeg($dst, upload_dir($kind) . "/$name", 85);
    imagedestroy($src); imagedestroy($dst);
    return $name;
}
function save_audio(array $file): string {
    if (($file['error'] ?? 1) !== UPLOAD_ERR_OK) fail('L’enregistrement n’a pas pu être envoyé.');
    if ($file['size'] > 3 * 1024 * 1024) fail('Enregistrement trop lourd.');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $ext = ['audio/webm' => 'webm', 'video/webm' => 'webm', 'audio/ogg' => 'ogg', 'audio/mp4' => 'm4a', 'video/mp4' => 'm4a', 'audio/mpeg' => 'mp3', 'audio/x-m4a' => 'm4a', 'audio/wav' => 'wav', 'audio/x-wav' => 'wav'][$mime] ?? null;
    if (!$ext) fail('Format audio non accepté.');
    $name = bin2hex(random_bytes(16)) . ".$ext";
    move_uploaded_file($file['tmp_name'], upload_dir('voices') . "/$name") || fail('Enregistrement impossible.');
    return $name;
}
function delete_file(string $kind, ?string $name): void {
    if ($name && preg_match('/^[a-f0-9]{32}\.\w+$/', $name)) @unlink(upload_dir($kind) . "/$name");
}
function serve_file(string $kind, string $name): never {
    $path = upload_dir($kind) . "/$name";
    if (!preg_match('/^[a-f0-9]{32}\.\w+$/', $name) || !is_file($path)) { http_response_code(404); exit; }
    header('Content-Type: ' . (new finfo(FILEINFO_MIME_TYPE))->file($path));
    header('Content-Length: ' . filesize($path));
    header('Cache-Control: private, max-age=86400');
    header('X-Content-Type-Options: nosniff');
    readfile($path);
    exit;
}
// Photos d'un membre : approuvées seulement, sauf pour lui-même
function photos_of(int $uid, bool $own = false): array {
    $rows = all('SELECT id, status FROM photos WHERE user_id = ? ' . ($own ? '' : "AND status = 'approved' ") . 'ORDER BY position, id', [$uid]);
    return array_map(fn($p) => ['id' => (int) $p['id'], 'url' => media_url('photo', (int) $p['id']), 'status' => $p['status']], $rows);
}
