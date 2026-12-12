SET NAMES utf8mb4;
USE yanki_db;

INSERT INTO category_types (name) VALUES ('Верхняя одежда');

INSERT INTO categories (title, img, url, type_id) VALUES
('Куртки', 'assets/images/carousel/Jackets.jpg', 'jackets.html', 1),
('Пальто', 'assets/images/carousel/Coats.jpg', 'coats.html', 1),
('Шубы', 'assets/images/carousel/Fur-coats.jpg', 'fur-coats.html', 1),
('Парки', 'assets/images/carousel/Parks.jpg', 'parks.html', 1);

INSERT INTO interests (name) VALUES ('women'), ('men'), ('all');