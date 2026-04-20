<?php
require __DIR__ . '/lib/bootstrap.php';

try {
    $config = app_config();
    $pdo = base_pdo(false);
    $dbName = preg_replace('/[^a-zA-Z0-9_]/', '', $config['db_name']);
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `{$dbName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $pdo->exec("USE `{$dbName}`");

    $pdo->exec('CREATE TABLE IF NOT EXISTS users (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(190) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        display_name VARCHAR(190) DEFAULT NULL,
        role VARCHAR(30) NOT NULL DEFAULT "user",
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');

    $pdo->exec('CREATE TABLE IF NOT EXISTS products (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        slug VARCHAR(190) NOT NULL UNIQUE,
        name VARCHAR(190) NOT NULL,
        price INT NOT NULL DEFAULT 0,
        price_display VARCHAR(100) NOT NULL,
        subtitle VARCHAR(255) DEFAULT NULL,
        description TEXT DEFAULT NULL,
        images_json LONGTEXT DEFAULT NULL,
        specs_json LONGTEXT DEFAULT NULL,
        material VARCHAR(100) DEFAULT NULL,
        mechanism VARCHAR(100) DEFAULT NULL,
        water_resistance VARCHAR(50) DEFAULT NULL,
        featured TINYINT(1) NOT NULL DEFAULT 0,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');

    $pdo->exec('CREATE TABLE IF NOT EXISTS site_content (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        section_key VARCHAR(120) NOT NULL UNIQUE,
        title VARCHAR(255) DEFAULT NULL,
        subtitle VARCHAR(255) DEFAULT NULL,
        body TEXT DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');

    $pdo->exec('CREATE TABLE IF NOT EXISTS orders (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED DEFAULT NULL,
        customer_name VARCHAR(190) NOT NULL,
        customer_email VARCHAR(190) NOT NULL,
        customer_phone VARCHAR(100) DEFAULT NULL,
        customer_address TEXT DEFAULT NULL,
        items_json LONGTEXT NOT NULL,
        total INT NOT NULL DEFAULT 0,
        status VARCHAR(30) NOT NULL DEFAULT "new",
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');

    $pdo->exec('CREATE TABLE IF NOT EXISTS cart_items (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        cart_key VARCHAR(190) NOT NULL,
        user_id INT UNSIGNED DEFAULT NULL,
        product_id INT UNSIGNED NOT NULL,
        quantity INT UNSIGNED NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_cart_key_product (cart_key, product_id),
        INDEX idx_cart_items_cart_key (cart_key),
        INDEX idx_cart_items_user (user_id),
        INDEX idx_cart_items_product (product_id),
        CONSTRAINT fk_cart_items_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');

    $pdo->exec('CREATE TABLE IF NOT EXISTS reviews (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED DEFAULT NULL,
        product_id INT UNSIGNED DEFAULT NULL,
        author_name VARCHAR(190) NOT NULL,
        author_email VARCHAR(190) DEFAULT NULL,
        rating TINYINT UNSIGNED NOT NULL DEFAULT 5,
        body TEXT NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT "pending",
        admin_reply TEXT DEFAULT NULL,
        is_featured TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_reviews_status (status),
        INDEX idx_reviews_product (product_id),
        INDEX idx_reviews_user (user_id),
        CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');

    seed_defaults($pdo);
    echo '<!doctype html><meta charset="utf-8"><title>Галерея Времени install</title><style>body{font-family:Arial,sans-serif;padding:40px;line-height:1.5}code{background:#f3f3f3;padding:2px 6px}</style><h1>Установка завершена</h1><p>База данных и таблицы созданы.</p><p>Админ-вход: <code>admin@chronos.local</code> / <code>admin123</code></p><p>Теперь откройте сайт и авторизуйтесь.</p>';
} catch (Throwable $e) {
    http_response_code(500);
    echo '<!doctype html><meta charset="utf-8"><title>Ошибка установки</title><pre>' . htmlspecialchars($e->getMessage()) . '</pre>';
}
