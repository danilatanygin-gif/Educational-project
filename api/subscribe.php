<?php
require __DIR__ . '/../server/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Метод не разрешен']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

$name = trim($input['name'] ?? '');
$email = trim(strtolower($input['email'] ?? ''));
$birth = $input['birth'] ?? '';
$interest = $input['interest'] ?? '';

$errors = [];

if (empty($name)) $errors['name'] = 'Заполните поле';
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Введите корректный e-mail';

if (empty($birth)) {
    $errors['birth'] = 'Заполните поле';
} else {
    $date = new DateTime($birth);
    $now = new DateTime();
    $minAge = new DateTime();
    $minAge->modify('-14 years');

    if ($date > $now) {
        $errors['birth'] = 'Дата не может быть в будущем';
    } elseif ($date > $minAge) {
        $errors['birth'] = 'Подписка доступна с 14 лет';
    }
}

if (!in_array($interest, ['women', 'men', 'all'])) {
    $errors['interest'] = 'Выберите вариант';
}

if (str_ends_with($email, '@test.com') || str_ends_with($email, '@mailinator.com')) {
    $errors['email'] = 'Данный почтовый домен запрещен для подписки';
}

if (!empty($errors)) {
    http_response_code(422);
    echo json_encode(['errors' => $errors]);
    exit;
}

try {
    $stmt = $pdo->prepare("SELECT id FROM interests WHERE name = ?");
    $stmt->execute([$interest]);
    $interestRow = $stmt->fetch();

    if (!$interestRow) {
        http_response_code(422);
        echo json_encode(['errors' => ['interest' => 'Неверная категория интереса']]);
        exit;
    }

    $stmt = $pdo->prepare("INSERT INTO subscriptions (name, email, birth, interest_id) VALUES (?, ?, ?, ?)");
    $stmt->execute([$name, $email, $birth, $interestRow['id']]);

    $newId = $pdo->lastInsertId();

    $stmt = $pdo->prepare("
        SELECT s.id, s.name, s.email, s.birth, i.name AS interest
        FROM subscriptions s
        JOIN interests i ON s.interest_id = i.id
        WHERE s.id = ?
    ");
    $stmt->execute([$newId]);
    $created = $stmt->fetch();

    http_response_code(201);
    echo json_encode($created);
} catch (PDOException $e) {
    if ($e->getCode() == 23000) {
        http_response_code(422);
        echo json_encode(['errors' => ['email' => 'Этот e-mail уже подписан']]);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Ошибка сервера при сохранении']);
    }
}