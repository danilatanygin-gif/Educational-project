<?php
require __DIR__ . '/../server/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Метод не разрешен']);
    exit;
}

try {
    $stmt = $pdo->query("
        SELECT c.id, c.title, c.img, c.url, t.name AS type_name 
        FROM categories c 
        JOIN category_types t ON c.type_id = t.id
    ");
    $categories = $stmt->fetchAll();
    echo json_encode($categories);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка при получении категорий']);
}