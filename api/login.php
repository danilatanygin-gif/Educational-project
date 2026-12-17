<?php
require __DIR__ . '/../server/auth.php';

start_app_session();
require_post();

$input = request_json();
require_csrf($input);

$emailRaw = $input['email'] ?? null;
$password = $input['password'] ?? null;

unset($_SESSION['user']);

if (!is_string($emailRaw) || trim($emailRaw) === '' || !valid_password($password)) {
    json_response(['error' => 'Неверный e-mail или пароль'], 401);
}

$email = mb_strtolower(trim($emailRaw), 'UTF-8');

require __DIR__ . '/../server/db.php';

try {
    $stmt = $pdo->prepare('SELECT id, name, email, password_hash FROM users WHERE email = :email LIMIT 1');
    $stmt->execute(['email' => $email]);
    $user = $stmt->fetch();

    $hash = $user['password_hash'] ?? null;
    if (!is_string($hash) || $hash === '' || !password_verify($password, $hash)) {
        json_response(['error' => 'Неверный e-mail или пароль'], 401);
    }

    if (!session_regenerate_id(true)) {
        json_response(['error' => 'Ошибка сервера при входе'], 500);
    }

    $_SESSION['user'] = [
        'id' => (int) $user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
    ];

    json_response([
        'message' => 'Вход выполнен',
        'user' => safe_user($_SESSION['user']),
        'csrf_token' => rotate_csrf_token(),
    ]);
} catch (Throwable $e) {
    unset($_SESSION['user']);
    json_response(['error' => 'Ошибка сервера при входе'], 500);
}
