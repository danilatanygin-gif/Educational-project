<?php
require __DIR__ . '/../server/auth.php';

start_app_session();
require_post();

$input = request_json();
require_csrf($input);

$nameRaw = $input['name'] ?? null;
$emailRaw = $input['email'] ?? null;
$password = $input['password'] ?? null;
$passwordConfirm = $input['password_confirm'] ?? null;
$errors = [];

if (!is_string($nameRaw)) {
    $errors['name'] = 'Введите имя';
} else {
    $name = trim($nameRaw);
    $nameLength = mb_strlen($name, 'UTF-8');

    if ($nameLength < 2 || $nameLength > 60) {
        $errors['name'] = 'Имя должно содержать от 2 до 60 символов';
    }
}

if (!is_string($emailRaw)) {
    $errors['email'] = 'Введите e-mail';
} else {
    $email = mb_strtolower(trim($emailRaw), 'UTF-8');

    if (strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'Введите корректный e-mail';
    }
}

if (!is_string($password) || $password === '') {
    $errors['password'] = 'Введите пароль';
} elseif (str_contains($password, "\0")) {
    $errors['password'] = 'Пароль не должен содержать нулевой символ';
} elseif (!valid_password($password)) {
    $errors['password'] = 'Пароль должен содержать не менее 12 символов и не более 72 байт';
}

if (!is_string($passwordConfirm) || $passwordConfirm === '') {
    $errors['password_confirm'] = 'Повторите пароль';
} elseif (is_string($password) && $password !== $passwordConfirm) {
    $errors['password_confirm'] = 'Пароли не совпадают';
}

if ($errors) {
    json_response(['errors' => $errors], 422);
}

require __DIR__ . '/../server/db.php';

try {
    $stmt = $pdo->prepare('INSERT INTO users (name, email, password_hash) VALUES (:name, :email, :password_hash)');
    $stmt->execute([
        'name' => $name,
        'email' => $email,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
    ]);

    $user = [
        'id' => (int) $pdo->lastInsertId(),
        'name' => $name,
        'email' => $email,
    ];

    session_regenerate_id(true);
    $_SESSION['user'] = $user;
    $csrfToken = rotate_csrf_token();

    json_response([
        'message' => 'Регистрация выполнена',
        'user' => safe_user($user),
        'csrf_token' => $csrfToken,
    ], 201);
} catch (PDOException $e) {
    if ((string) $e->getCode() === '23000') {
        json_response(['errors' => ['email' => 'Этот e-mail уже зарегистрирован']], 422);
    }

    json_response(['error' => 'Ошибка сервера при регистрации'], 500);
}
