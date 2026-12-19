# YANKI

Описание: Учебный демо-проект курса веб-программирования.
Макет: https://www.figma.com/file/IUPse68wxQcw3UMQ0ex140/YANKI?node-id=0%3A1
Стек: HTML, CSS, JavaScript, PHP, MySQL.
Личный кабинет и авторизация: `account.html` (регистрация, вход, выход и управление сессией).
Автор: Таныгин Данила Сергеевич

## Запуск проекта (Практика №8)

### Среда

Проект работает в локальной среде (Laravel Herd / DBngin, встроенный сервер PHP 8.x + MySQL 8.x) и в GitHub Codespaces.

### Настройка базы данных

Убедитесь, что служба MySQL запущена.
Откройте клиент MySQL или phpMyAdmin.
Импортируйте SQL-файлы строго в следующем порядке:

1. Сначала `database/schema.sql` (создаёт базу `yanki_db` и базовые таблицы).
2. Затем `database/migration_08_auth.sql` (добавляет таблицу `users` и связывает `subscriptions.user_id` с `users.id`).
3. После этого `database/seed.sql` (заполняет начальные категории и интересы).

### Настройка конфигурации и HTTPS (`cookie_secure`)

Скопируйте `config/config.example.php` в `config/config.php` (файл `config/config.php` игнорируется Git и не должен попадать в коммиты).
Укажите параметры подключения к MySQL в `config/config.php`.

Настройте флаг `cookie_secure` в секции `app` файла `config/config.php` для сессионной cookie `YANKI_SESSION`:

- **Для локального HTTP** (`http://127.0.0.1:8000` или `http://yanki.test`): задайте `'cookie_secure' => false`.
- **Для HTTPS** (включая проброшенный HTTPS-порт в GitHub Codespaces): задайте `'cookie_secure' => true` (либо `null`, если прокси/веб-сервер передаёт `$_SERVER['HTTPS'] = 'on'`), чтобы cookie передавалась только по защищённому соединению.

### Запуск локально (HTTP)

Откройте проект через локальный домен (например, `http://yanki.test`) или запустите встроенный сервер PHP из корня репозитория:

```bash
php -S 127.0.0.1:8000
```

Откройте `http://127.0.0.1:8000/account.html` для проверки регистрации и входа.

### Запуск в новом GitHub Codespace (HTTPS)

1. На GitHub откройте ветку `lab/08-auth-security`, нажмите **Code → Codespaces → Create codespace on lab/08-auth-security**. Дождитесь сборки контейнеров из `.devcontainer` и открытия VS Code в браузере.
2. Откройте **Terminal → New Terminal** в контейнере `app`. Из корня репозитория проверьте PHP и дождитесь готовности MySQL (база доступна по `127.0.0.1:3306`):

   ```bash
   php -v
   mariadb --protocol=TCP -h 127.0.0.1 -u root -e 'SELECT VERSION();'
   ```

   Если MySQL ещё запускается, повторите вторую команду после его готовности. В новом контейнере root использует пустой пароль. Не открывайте порт MySQL наружу.
3. Только для новой пустой базы импортируйте файлы по порядку:

   ```bash
   mariadb --protocol=TCP -h 127.0.0.1 -u root < database/schema.sql
   mariadb --protocol=TCP -h 127.0.0.1 -u root < database/migration_08_auth.sql
   mariadb --protocol=TCP -h 127.0.0.1 -u root < database/seed.sql
   ```

   При повторном запуске уже настроенного Codespace не импортируйте миграцию и seed заново.
4. Создайте локальный конфиг, если его ещё нет:

   ```bash
   cp -n config/config.example.php config/config.php
   ```

   Убедитесь, что в `db` указан хост `127.0.0.1`, порт `3306`, база `yanki_db`, пользователь `root` и пустой пароль, а в секции `app` — `'cookie_secure' => true`. Codespaces завершает TLS на прокси, поэтому явно включаем Secure даже при HTTP между прокси и PHP.
5. В терминале из корня проекта запустите сервер и оставьте терминал открытым:

   ```bash
   php -S 0.0.0.0:8080
   ```

6. После запуска откройте вкладку **Ports** в VS Code. Если порт 8080 не появился автоматически, нажмите **Add Port** / **Forward a Port** и введите `8080`. Оставьте видимость порта **Private**. Нажмите **Open in Browser** у порта 8080 и добавьте `/account.html` к полученному адресу `https://<имя-codespace>-8080.app.github.dev`. Не переключайте протокол самого PHP-сервера на HTTPS: публичный HTTPS обеспечивает прокси Codespaces.

#### Проверка кабинета и cookie в Codespaces

- На открытой HTTPS-странице зарегистрируйте новый учебный аккаунт, выйдите и войдите с правильным паролем. Обновите страницу: кабинет должен остаться открытым.
- В DevTools → Network откройте `login.php` (POST): ожидается `200`, в заголовке `Set-Cookie` — `YANKI_SESSION=…; path=/; secure; HttpOnly; SameSite=Lax`.
- В DevTools → Application → Storage → Cookies выберите именно HTTPS-адрес открытого Codespace. Убедитесь, что cookie `YANKI_SESSION` сохранена браузером, а флаги `Secure`, `HttpOnly`, `SameSite=Lax` установлены. В Network проверьте, что следующий `GET api/session.php` возвращает `authenticated: true`.
- Для отчёта сохраните скриншоты кабинета с HTTPS-адресом и таблицы cookie (значение сессионного идентификатора скройте). Запишите фактический результат в `docs/auth-checks.md`.

### Проверка входа с неверным паролем

Зарегистрируйтесь и выйдите из кабинета. Введите тот же e-mail и неверный пароль. Убедитесь, что `login.php` возвращает `401`, а после обновления страницы кабинет остаётся закрытым. Затем войдите с правильным паролем.

Для проверки исправления используйте новый аккаунт. В старых записях, созданных до исправления `server/db.php`, мог сохраниться хеш пароля БД. Для таких записей нужен сброс пароля.
