<?php
require __DIR__ . '/../server/db.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Метод не разрешен']);
    exit;
}

try {
    $raw = file_get_contents('php://input');
    $input = json_decode($raw, true);

    if (!is_array($input)) {
        http_response_code(400);
        echo json_encode(['error' => 'Некорректный JSON']);
        exit;
    }

    $rawName     = $input['name']     ?? null;
    $rawEmail    = $input['email']    ?? null;
    $rawBirth    = $input['birth']    ?? null;
    $rawInterest = $input['interest'] ?? null;

    $errors = [];

    if ($rawName === null || !is_string($rawName)) {
        $errors['name'] = 'Заполните поле';
    } else {
        $name = trim($rawName);
        if ($name === '') {
            $errors['name'] = 'Заполните поле';
        } else {
            $len = mb_strlen($name, 'UTF-8');
            if ($len < 2 || $len > 30) {
                $errors['name'] = 'Имя должно быть от 2 до 30 символов';
            } elseif (!preg_match("/^[A-Za-zА-Яа-яЁёІіЇїЄє' \-]+$/u", $name)) {
                $errors['name'] = 'Имя может содержать только буквы, пробелы, дефис и апостроф';
            }
        }
    }

    if ($rawEmail === null || !is_string($rawEmail)) {
        $errors['email'] = 'Введите e-mail';
    } else {
        $email = trim(strtolower($rawEmail));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Введите корректный e-mail';
        } elseif (str_ends_with($email, '@test.com') || str_ends_with($email, '@mailinator.com')) {
            $errors['email'] = 'Данный почтовый домен запрещен для подписки';
        }
    }

    if ($rawBirth === null || $rawBirth === '') {
        $errors['birth'] = 'Заполните поле';
    } elseif (!is_string($rawBirth) && !is_int($rawBirth)) {
        $errors['birth'] = 'Неверный формат даты';
    } else {
        $birth = (string) $rawBirth;

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $birth)) {
            $errors['birth'] = 'Неверный формат даты, ожидается ГГГГ-ММ-ДД';
        } else {
            $date = DateTime::createFromFormat('!Y-m-d', $birth);
            if (!$date || $date->format('Y-m-d') !== $birth) {
                $errors['birth'] = 'Некорректная дата';
            } else {
                $today = new DateTime('today');
                if ($date > $today) {
                    $errors['birth'] = 'Дата не может быть в будущем';
                } else {
                    $minAge = (new DateTime('today'))->modify('-14 years');
                    if ($date > $minAge) {
                        $errors['birth'] = 'Подписка доступна с 14 лет';
                    }
                }
            }
        }
    }

    if ($rawInterest === null || !is_string($rawInterest)) {
        $errors['interest'] = 'Выберите вариант';
    } elseif (!in_array($rawInterest, ['women', 'men', 'all'], true)) {
        $errors['interest'] = 'Выберите вариант';
    } else {
        $interest = $rawInterest;
    }

    if (!empty($errors)) {
        http_response_code(422);
        echo json_encode(['errors' => $errors]);
        exit;
    }

    $stmt = $pdo->prepare("SELECT id FROM interests WHERE name = ?");
    $stmt->execute([$interest]);
    $interestRow = $stmt->fetch();

    if (!$interestRow) {
        http_response_code(422);
        echo json_encode(['errors' => ['interest' => 'Неверная категория интереса']]);
        exit;
    }

    $stmt = $pdo->prepare(
        "INSERT INTO subscriptions (name, email, birth, interest_id) VALUES (?, ?, ?, ?)"
    );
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
    if ((int) $e->getCode() === 23000) {
        http_response_code(422);
        echo json_encode(['errors' => ['email' => 'Этот e-mail уже подписан']]);
        exit;
    }
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка сервера при сохранении']);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Внутренняя ошибка сервера']);
}