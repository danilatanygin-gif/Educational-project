<?php
require __DIR__ . '/../server/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_response(['error' => 'Метод не разрешен'], 405);
}

start_app_session();
$user = current_user();

json_response([
    'authenticated' => $user !== null,
    'user' => $user ? safe_user($user) : null,
    'csrf_token' => $_SESSION['csrf_token'],
]);
