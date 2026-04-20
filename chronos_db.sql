-- phpMyAdmin SQL Dump
-- version 5.2.0
-- https://www.phpmyadmin.net/
--
-- Хост: 127.0.0.1:3306
-- Время создания: Апр 15 2026 г., 14:05
-- Версия сервера: 5.7.39
-- Версия PHP: 7.2.34

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- База данных: `chronos_db`
--

-- --------------------------------------------------------

--
-- Структура таблицы `cart_items`
--

CREATE TABLE `cart_items` (
  `id` int(10) UNSIGNED NOT NULL,
  `cart_key` varchar(190) NOT NULL,
  `user_id` int(10) UNSIGNED DEFAULT NULL,
  `product_id` int(10) UNSIGNED NOT NULL,
  `quantity` int(10) UNSIGNED NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Дамп данных таблицы `cart_items`
--

INSERT INTO `cart_items` (`id`, `cart_key`, `user_id`, `product_id`, `quantity`, `created_at`, `updated_at`) VALUES
(5, 'user:1', 1, 14, 1, '2026-04-14 21:16:08', '2026-04-14 21:16:08'),
(6, 'user:1', 1, 15, 1, '2026-04-14 21:30:29', '2026-04-14 21:30:29');

-- --------------------------------------------------------

--
-- Структура таблицы `orders`
--

CREATE TABLE `orders` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED DEFAULT NULL,
  `customer_name` varchar(190) NOT NULL,
  `customer_email` varchar(190) NOT NULL,
  `customer_phone` varchar(100) DEFAULT NULL,
  `customer_address` text,
  `items_json` longtext NOT NULL,
  `total` int(11) NOT NULL DEFAULT '0',
  `status` varchar(30) NOT NULL DEFAULT 'new',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------

--
-- Структура таблицы `products`
--

CREATE TABLE `products` (
  `id` int(10) UNSIGNED NOT NULL,
  `slug` varchar(190) NOT NULL,
  `name` varchar(190) NOT NULL,
  `price` int(11) NOT NULL DEFAULT '0',
  `price_display` varchar(100) NOT NULL,
  `subtitle` varchar(255) DEFAULT NULL,
  `description` text,
  `images_json` longtext,
  `specs_json` longtext,
  `material` varchar(100) DEFAULT NULL,
  `mechanism` varchar(100) DEFAULT NULL,
  `water_resistance` varchar(50) DEFAULT NULL,
  `featured` tinyint(1) NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Дамп данных таблицы `products`
--

INSERT INTO `products` (`id`, `slug`, `name`, `price`, `price_display`, `subtitle`, `description`, `images_json`, `specs_json`, `material`, `mechanism`, `water_resistance`, `featured`, `is_active`, `created_at`) VALUES
(7, 'seiko-presage', 'Seiko Presage', 48900, '48 900 ₽', 'Классическая модель / Кожа', 'Seiko Presage — сбалансированная классика на каждый день: лаконичный циферблат, стальной корпус, автоматический калибр и спокойная посадка под рубашку, пиджак и повседневный стиль.', '[\"uploads\\/product_20260414_222821_39470bbd.png\"]', '[{\"label\":\"Механизм\",\"value\":\"Автоматический, 4R35 (Япония)\"},{\"label\":\"Корпус\",\"value\":\"Нержавеющая сталь, 40,5 мм\"},{\"label\":\"Стекло\",\"value\":\"Hardlex\"},{\"label\":\"Ремешок\",\"value\":\"Кожа\"},{\"label\":\"Водозащита\",\"value\":\"5 ATM\"}]', 'Кожа', 'Автоматический', '5 ATM', 1, 1, '2026-04-11 14:38:00'),
(8, 'orient-bambino', 'Orient Bambino', 32500, '32 500 ₽', 'Повседневная классика / Кожа', 'Orient Bambino — спокойная классика с выпуклым стеклом и тёплой палитрой циферблата. Подходит тем, кто ищет аккуратные механические часы для офиса, повседневных образов и подарка.', '[\"uploads\\/product_20260414_222852_9b857994.webp\"]', '[{\"label\":\"Механизм\",\"value\":\"Автоматический, F6724 (Япония)\"},{\"label\":\"Корпус\",\"value\":\"Полированная сталь, 38,4 мм\"},{\"label\":\"Стекло\",\"value\":\"Минеральное купольное\"},{\"label\":\"Ремешок\",\"value\":\"Кожа\"},{\"label\":\"Водозащита\",\"value\":\"3 ATM\"}]', 'Кожа', 'Автоматический', '3 ATM', 1, 1, '2026-04-11 14:38:00'),
(9, 'tissot-prx', 'Tissot PRX', 69900, '69 900 ₽', 'Сталь / Универсальный стиль', 'Tissot PRX — одна из самых востребованных моделей современного городского гардероба. Интегрированный стальной браслет, тонкий профиль и узнаваемая геометрия делают её уместной и в офисе, и вне формальных образов.', '[\"uploads\\/product_20260414_222349_dbbe4238.png\",\"uploads\\/product_20260414_222615_69431ae2.png\",\"uploads\\/product_20260414_222119_db86add7.png\"]', '[{\"label\":\"Механизм\",\"value\":\"Кварцевый, ETA F06.115 (Швейцария)\"},{\"label\":\"Корпус\",\"value\":\"Сталь 316L, 40 мм\"},{\"label\":\"Стекло\",\"value\":\"Сапфировое\"},{\"label\":\"Браслет\",\"value\":\"Интегрированная сталь\"},{\"label\":\"Водозащита\",\"value\":\"10 ATM\"}]', 'Сталь', 'Кварцевый', '10 ATM', 1, 1, '2026-04-13 19:15:40'),
(10, 'casio-gshock-ga-2100-1a1-black', 'Casio G-SHOCK GA-2100-1A1', 8400, '8 400 ₽', 'Карбон / Смола / Спортивный стиль', 'Узнаваемая «октагон» модель G-SHOCK в тонком корпусе. Для каталога полезна как недорогой и очень понятный entry-level вариант.', '[\"uploads\\/product_20260414_222006_11f6f9ed.webp\"]', '[]', '', '', '', 0, 1, '2026-04-14 18:41:32'),
(11, 'certina-ds-action-diver-38-black', 'Certina DS Action Diver', 76400, '76 400 ₽', 'Сталь / Автомат / Дайверский стиль', 'Полноценный швейцарский дайвер с компактным корпусом 38 мм, сапфировым стеклом и запасом хода 80 часов. Хорошо смотрится как более серьёзная спортивная позиция в каталоге.', '[\"uploads\\/product_20260414_221733_a2e04b6a.webp\"]', '[]', '', '', '', 0, 1, '2026-04-14 18:43:14'),
(12, 'seiko-5-sports-srpd51-blue', 'Seiko 5 Sports', 26500, '26 500 ₽', 'Сталь / Автомат / Спортивный стиль', 'Универсальная спортивная модель с узнаваемым дайверским силуэтом, стальным браслетом и синим циферблатом. Подойдёт для повседневной витрины и каталога в стиле casual.', '[\"uploads\\/product_20260414_215813_21f00047.png\",\"uploads\\/product_20260414_215853_c684367a.jpg\",\"uploads\\/product_20260414_215724_01229440.jpg\"]', '[{\"label\":\"Корпус\",\"value\":\"нержавеющая сталь, 42.5 мм\"},{\"label\":\"Стекло\",\"value\":\"Hardlex\"},{\"label\":\"Браслет\",\"value\":\"стальной, three-fold clasp с кнопкой\"},{\"label\":\"Водозащита\",\"value\":\"10 bar \\/ 100 м\"}]', '', '', '', 0, 1, '2026-04-14 18:48:39'),
(13, 'hamilton-khaki-field-mechanical-38-black', 'Hamilton Khaki Field', 53200, '53 200 ₽', 'Сталь / Механика / Полевой стиль', 'Чистая field-watch эстетика без лишних деталей: матовый корпус, чёрный циферблат и текстильный ремешок. Хороший вариант для каталога с более «инструментальным» характером.', '[\"uploads\\/product_20260414_221625_e5f6889e.webp\"]', '[{\"label\":\"Корпус\",\"value\":\"нержавеющая сталь, 38 мм, толщина 9.5 мм\"},{\"label\":\"Стекло\",\"value\":\"сапфировое\"},{\"label\":\"Ремешок\",\"value\":\"текстильный NATO, pin buckle\"},{\"label\":\"Водозащита\",\"value\":\"5 bar \\/ 50 м\"}]', '', '', '', 0, 1, '2026-04-14 18:49:20'),
(14, 'citizen-promaster-dive-bn0150-28e-black', 'Citizen Promaster Dive', 23900, '23 900 ₽', 'Сталь / Eco-Drive / Дайверский стиль', 'Практичный дайвер на каждый день с питанием от света и классическим чёрным оформлением. Удобен для каталога как надёжная спортивная позиция среднего сегмента.', '[\"uploads\\/product_20260414_221218_39b13db7.webp\",\"uploads\\/product_20260414_221210_5e4c03d1.jpg\",\"uploads\\/product_20260414_221146_dbf47ea2.jpg\"]', '[{\"label\":\"Корпус\",\"value\":\"нержавеющая сталь, 44 мм\"},{\"label\":\"Стекло\",\"value\":\"anti-reflective mineral crystal\"},{\"label\":\"Ремешок\",\"value\":\"полиуретановый, buckle\"},{\"label\":\"Водозащита\",\"value\":\"200M \\/ 20Bar\"}]', '', '', '', 0, 1, '2026-04-14 18:49:51'),
(15, 'orient-kamasu-ra-aa0004e39b-green', 'Orient Kamasu RA', 28400, '28 400 ₽', 'Сталь / Автомат / Дайверский стиль', 'Популярный автоматический дайвер с сапфировым стеклом и хорошим балансом цены и характеристик. Отлично смотрится в каталоге рядом с Seiko и Citizen.', '[\"uploads\\/product_20260414_220657_a4d8e2f5.webp\",\"uploads\\/product_20260414_220710_ac386d29.jpg\",\"uploads\\/product_20260414_220704_630318d4.jpg\"]', '[{\"label\":\"Корпус\",\"value\":\"нержавеющая сталь, 41.8 мм\"},{\"label\":\"Стекло\",\"value\":\"сапфировое\"},{\"label\":\"Браслет\",\"value\":\"стальной\"},{\"label\":\"Водозащита\",\"value\":\"200 м\"}]', '', '', '', 0, 1, '2026-04-14 18:50:39');

-- --------------------------------------------------------

--
-- Структура таблицы `reviews`
--

CREATE TABLE `reviews` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED DEFAULT NULL,
  `product_id` int(10) UNSIGNED DEFAULT NULL,
  `author_name` varchar(190) NOT NULL,
  `author_email` varchar(190) DEFAULT NULL,
  `rating` tinyint(3) UNSIGNED NOT NULL DEFAULT '5',
  `body` text NOT NULL,
  `status` varchar(30) NOT NULL DEFAULT 'pending',
  `admin_reply` text,
  `is_featured` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Дамп данных таблицы `reviews`
--

INSERT INTO `reviews` (`id`, `user_id`, `product_id`, `author_name`, `author_email`, `rating`, `body`, `status`, `admin_reply`, `is_featured`, `created_at`) VALUES
(1, 1, NULL, 'Администратор', 'admin@chronos.local', 5, 'кппыпывйцй', 'pending', '', 1, '2026-03-28 17:05:04');

-- --------------------------------------------------------

--
-- Структура таблицы `site_content`
--

CREATE TABLE `site_content` (
  `id` int(10) UNSIGNED NOT NULL,
  `section_key` varchar(120) NOT NULL,
  `title` varchar(255) DEFAULT NULL,
  `subtitle` varchar(255) DEFAULT NULL,
  `body` text,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Дамп данных таблицы `site_content`
--

INSERT INTO `site_content` (`id`, `section_key`, `title`, `subtitle`, `body`, `created_at`) VALUES
(1, 'hero', 'Оригинальные часы\n<span class=\"italic\">мировых марок</span>', 'Бутик оригинальных часов', 'Подбираем мужские, женские и универсальные модели от известных брендов — от повседневной классики до премиальных решений.', '2026-03-28 16:04:08'),
(2, 'collection', 'Подборка моделей', NULL, NULL, '2026-03-28 16:04:08'),
(3, 'about', 'Меньше случайного\n<span class=\"italic\">больше точности</span>', 'О магазине', 'Мы собираем ассортимент часов так, чтобы в нём были только модели, которые действительно стоят внимания: проверенные бренды, качественные материалы и актуальный дизайн. Наша цель — помочь выбрать часы, которые будут уместны каждый день и надолго останутся актуальными.', '2026-03-28 16:04:08'),
(4, 'footer', 'Минималистичные часы', 'премиум-класса с 2014 года.', NULL, '2026-03-28 16:04:08'),
(5, 'тж', 'вй', 'Розовое золото / Кожа', 'вйвйвй', '2026-04-14 14:39:00');

-- --------------------------------------------------------

--
-- Структура таблицы `users`
--

CREATE TABLE `users` (
  `id` int(10) UNSIGNED NOT NULL,
  `email` varchar(190) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `display_name` varchar(190) DEFAULT NULL,
  `role` varchar(30) NOT NULL DEFAULT 'user',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Дамп данных таблицы `users`
--

INSERT INTO `users` (`id`, `email`, `password_hash`, `display_name`, `role`, `created_at`) VALUES
(1, 'admin@chronos.local', '$2y$12$KQkjD9s2DjGS9abw3zwyGet.lmbJ1sf/l9H6a5AphMxyUO3qcagFm', 'Администратор', 'admin', '2026-03-28 15:13:22'),
(2, 'cononykartem@yandex.ru', '$2y$10$yPW9XFakDIE3ROFJwEyWp.tLWveT0DVmMkHaFqRP8kXaohTS/jn7q', 'авл', 'user', '2026-03-28 15:46:46'),
(3, 'bezdarq7890@gmail.com', '$2y$10$yjgKUha1.YVrHDIxpnGA/uGdtQGbEIZfQpgngM56OuAmz/KZ2AiRG', 'ooo', 'user', '2026-04-13 15:59:47');

--
-- Индексы сохранённых таблиц
--

--
-- Индексы таблицы `cart_items`
--
ALTER TABLE `cart_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_cart_key_product` (`cart_key`,`product_id`),
  ADD KEY `idx_cart_items_cart_key` (`cart_key`),
  ADD KEY `idx_cart_items_user` (`user_id`),
  ADD KEY `idx_cart_items_product` (`product_id`);

--
-- Индексы таблицы `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_orders_user` (`user_id`);

--
-- Индексы таблицы `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`);

--
-- Индексы таблицы `reviews`
--
ALTER TABLE `reviews`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_reviews_status` (`status`),
  ADD KEY `idx_reviews_product` (`product_id`),
  ADD KEY `idx_reviews_user` (`user_id`);

--
-- Индексы таблицы `site_content`
--
ALTER TABLE `site_content`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `section_key` (`section_key`);

--
-- Индексы таблицы `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT для сохранённых таблиц
--

--
-- AUTO_INCREMENT для таблицы `cart_items`
--
ALTER TABLE `cart_items`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT для таблицы `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT для таблицы `products`
--
ALTER TABLE `products`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT для таблицы `reviews`
--
ALTER TABLE `reviews`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT для таблицы `site_content`
--
ALTER TABLE `site_content`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT для таблицы `users`
--
ALTER TABLE `users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Ограничения внешнего ключа сохраненных таблиц
--

--
-- Ограничения внешнего ключа таблицы `cart_items`
--
ALTER TABLE `cart_items`
  ADD CONSTRAINT `fk_cart_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cart_items_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Ограничения внешнего ключа таблицы `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Ограничения внешнего ключа таблицы `reviews`
--
ALTER TABLE `reviews`
  ADD CONSTRAINT `fk_reviews_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_reviews_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
