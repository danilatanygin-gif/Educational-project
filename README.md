# YANKI

- Описание: Учебный демо-проект курса веб-программирования.
- Макет: https://www.figma.com/file/IUPse68wxQcw3UMQ0ex140/YANKI?node-id=0%3A1
- Стек: HTML, CSS, JavaScript, PHP, MySQL.
- Личный кабинет и авторизация: `account.html` (регистрация, вход, выход и управление сессией).
- Автор: Таныгин Данила Сергеевич

## Запуск проекта (Практика №8)

### Среда

Проект работает в локальной среде (**Laravel Herd / DBngin**, встроенный сервер PHP 8.x + MySQL 8.x) и в **GitHub Codespaces**.

### Настройка базы данных

1. Убедитесь, что служба MySQL запущена.
2. Откройте клиент MySQL или phpMyAdmin.
3. Импортируйте SQL-файлы строго в следующем порядке:
   - Сначала `database/schema.sql` (создаёт базу `yanki_db` и базовые таблицы).
   - Затем `database/migration_08_auth.sql` (добавляет таблицу `users` и связывает `subscriptions.user_id` с `users.id`).
   - После этого `database/seed.sql` (заполняет начальные категории и интересы).

### Настройка конфигурации и HTTPS (`cookie_secure`)

1. Скопируйте `config/config.example.php` в `config/config.php` (файл `config/config.php` игнорируется Git и не должен попадать в коммиты).
2. Укажите параметры подключения к MySQL в `config/config.php`.
3. Настройте флаг `cookie_secure` в секции `app` файла `config/config.php` для сессионной cookie `YANKI_SESSION`:
   - Для локального HTTP (`http://127.0.0.1:8000` или `http://yanki.test`): задайте `'cookie_secure' => false`.
   - Для HTTPS (включая проброшенный HTTPS-порт в GitHub Codespaces): задайте `'cookie_secure' => true` (либо `null`, если прокси/веб-сервер передаёт `$_SERVER['HTTPS'] = 'on'`), чтобы cookie передавалась только по защищённому соединению.

### Запуск локально (HTTP)

Откройте проект через локальный домен (например, `http://yanki.test`) или запустите встроенный сервер PHP из корня репозитория:

```bash
php -S 127.0.0.1:8000
```
