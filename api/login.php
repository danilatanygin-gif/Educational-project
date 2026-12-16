<?php
require __DIR__ . '/../server/auth.php';

start_app_session();
require_post();

$input = request_json();
require_csrf($input);

$emailRaw = $input['email'] ?? null;
$password = $input['password'] ?? null;

if (!is_string($emailRaw) || !is_string($password) || trim($emailRaw) === '' || $password === '') {
    unset($_SESSION['user']);
    json_response(['error' => 'Неверный e-mail или пароль'], 401);
}

$email = mb_strtolower(trim($emailRaw), 'UTF-8');

require __DIR__ . '/../server/db.php';

try {
    $stmt = $pdo->prepare('SELECT id, name, email, password_hash FROM users WHERE email = :email LIMIT 1');
    $stmt->execute(['email' => $email]);
    $user = $stmt->fetch();

    $hash = is_array($user) && isset($user['password_hash']) && is_string($user['password_hash'])
        ? $user['password_hash']
        : '';

    if (!$user || $hash === '' || !password_verify($password, $hash)) {
        unset($_SESSION['user']);
        json_response(['error' => 'Неверный e-mail или пароль'], 401);
    }

    session_regenerate_id(true);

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
    json_response(['error' => 'Ошибка сервера при входе'], 500);
}