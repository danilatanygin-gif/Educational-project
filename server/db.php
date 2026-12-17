<?php
ini_set('display_errors', '0');
ini_set('log_errors', '1');
header('Content-Type: application/json; charset=utf-8');

try {
    $pdo = (static function (): PDO {
        $config = require __DIR__ . '/../config/config.php';
        $db = $config['db'] ?? $config;
        $host = $db['host'] ?? '127.0.0.1';
        $port = $db['port'] ?? '3306';
        $dbname = $db['dbname'] ?? 'yanki_db';
        $username = $db['username'] ?? 'root';
        $dbPassword = $db['password'] ?? '';

        $dsn = "mysql:host={$host};port={$port};dbname={$dbname};charset=utf8mb4";

        return new PDO($dsn, $username, $dbPassword, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    })();
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка сервера']);
    exit;
}
