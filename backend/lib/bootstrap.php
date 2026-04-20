<?php
declare(strict_types=1);

error_reporting(E_ALL);
ini_set('display_errors', '0');

if (PHP_SAPI !== 'cli' && ob_get_level() === 0) {
    ob_start();
}

if (PHP_SAPI !== 'cli') {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if (is_string($origin) && $origin !== '') {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
    }
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        exit;
    }
}

if (session_status() === PHP_SESSION_NONE) {
    session_name('CHRONOSSESSID');
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['SERVER_PORT'] ?? '') === '443');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'domain' => '',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function app_config() {
    static $config = null;
    if ($config === null) {
        $config = require __DIR__ . '/../config.php';
    }
    return $config;
}

function base_pdo($withDb = true) {
    $config = app_config();
    $dsn = sprintf('mysql:host=%s;port=%s;charset=utf8mb4', $config['db_host'], $config['db_port']);
    if ($withDb) {
        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $config['db_host'], $config['db_port'], $config['db_name']);
    }
    return new PDO($dsn, $config['db_user'], $config['db_pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
}

function db() {
    static $pdo = null;
    if ($pdo === null) {
        $pdo = base_pdo(true);
    }
    return $pdo;
}

function json_input() {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
        $raw = $_GET['payload'] ?? '';
        if (!is_string($raw) || $raw === '') return [];
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function clear_output_buffers() {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
}

function string_length($value) {
    if (function_exists('mb_strlen')) {
        return mb_strlen($value, 'UTF-8');
    }
    return strlen($value);
}

function json_response(array $payload, $status = 200) {
    clear_output_buffers();
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
    header('Expires: 0');
    header('Vary: Cookie');
    $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        $json = '{"data":null,"error":{"message":"Ошибка сериализации ответа"}}';
        http_response_code(500);
    }
    echo $json;
    exit;
}

function fail($message, $status = 400) {
    json_response(['data' => null, 'error' => ['message' => $message]], $status);
}

function current_user() {
    if (empty($_SESSION['user_id'])) return null;
    $stmt = db()->prepare('SELECT id, email, display_name, role, created_at FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([$_SESSION['user_id']]);
    $row = $stmt->fetch();
    if (!$row) return null;
    return [
        'id' => $row['id'],
        'email' => $row['email'],
        'created_at' => $row['created_at'],
        'user_metadata' => [
            'display_name' => $row['display_name'],
            'role' => $row['role'],
        ],
    ];
}

function require_auth() {
    $user = current_user();
    if (!$user) fail('Требуется авторизация', 401);
    return $user;
}

function require_admin() {
    $user = require_auth();
    if (($user['user_metadata']['role'] ?? 'user') !== 'admin') {
        fail('Недостаточно прав', 403);
    }
    return $user;
}

function session_payload() {
    $user = current_user();
    if (!$user) return null;
    return [
        'access_token' => session_id(),
        'user' => $user,
    ];
}

function decode_json_field($value) {
    if ($value === null || $value === '') return [];
    $decoded = json_decode($value, true);
    return $decoded === null ? [] : $decoded;
}

function is_data_image_uri($value) {
    return is_string($value) && preg_match('~^data:image/[a-z0-9.+-]+;base64,~i', $value);
}

function is_local_upload_path($path) {
    $path = trim((string)$path);
    if ($path === '') return false;
    return (bool)preg_match('~^uploads/[A-Za-z0-9._-]+$~', $path);
}

function upload_full_path($path) {
    if (!is_local_upload_path($path)) return null;
    return dirname(__DIR__, 1) . '/../' . str_replace('/', DIRECTORY_SEPARATOR, $path);
}

function image_mime_by_extension($path) {
    $ext = strtolower(pathinfo((string)$path, PATHINFO_EXTENSION));
    $map = [
        'jpg' => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'png' => 'image/png',
        'webp' => 'image/webp',
        'gif' => 'image/gif',
    ];
    return $map[$ext] ?? null;
}

function file_to_data_image_uri($fullPath, $fallbackPath = '') {
    if (!is_string($fullPath) || $fullPath === '' || !is_file($fullPath)) return null;

    $mime = '';
    if (class_exists('finfo')) {
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = (string)($finfo->file($fullPath) ?: '');
    } elseif (function_exists('mime_content_type')) {
        $mime = (string)(mime_content_type($fullPath) ?: '');
    }

    if ($mime === '' || strpos($mime, 'image/') !== 0) {
        $mime = image_mime_by_extension($fallbackPath ?: $fullPath) ?: '';
    }
    if ($mime === '' || strpos($mime, 'image/') !== 0) return null;

    $raw = @file_get_contents($fullPath);
    if ($raw === false) return null;

    return 'data:' . $mime . ';base64,' . base64_encode($raw);
}

function upload_path_to_data_image_uri($path) {
    $fullPath = upload_full_path($path);
    if ($fullPath === null) return null;
    return file_to_data_image_uri($fullPath, $path);
}

function inline_product_images(array $images) {
    $changed = false;
    foreach ($images as $index => $image) {
        if (!is_string($image) || !is_local_upload_path($image)) continue;
        $dataUri = upload_path_to_data_image_uri($image);
        if ($dataUri === null) continue;
        $images[$index] = $dataUri;
        $changed = true;
    }
    return [$images, $changed];
}

function product_row(array $row) {
    return [
        'id' => $row['id'],
        'slug' => $row['slug'],
        'name' => $row['name'],
        'price' => (int)$row['price'],
        'priceNum' => (int)$row['price'],
        'price_display' => $row['price_display'],
        'subtitle' => $row['subtitle'],
        'description' => $row['description'],
        'images' => decode_json_field($row['images_json']),
        'specs' => decode_json_field($row['specs_json']),
        'material' => $row['material'],
        'mechanism' => $row['mechanism'],
        'waterResistance' => $row['water_resistance'],
        'featured' => (bool)$row['featured'],
        'is_active' => (bool)$row['is_active'],
        'created_at' => $row['created_at'],
    ];
}

function content_row(array $row) {
    return [
        'id' => $row['id'],
        'section_key' => $row['section_key'],
        'title' => $row['title'],
        'subtitle' => $row['subtitle'],
        'body' => $row['body'],
        'created_at' => $row['created_at'],
    ];
}

function order_row(array $row) {
    return [
        'id' => $row['id'],
        'user_id' => $row['user_id'],
        'customer_name' => $row['customer_name'],
        'customer_email' => $row['customer_email'],
        'customer_phone' => $row['customer_phone'],
        'customer_address' => $row['customer_address'] ?? null,
        'items' => decode_json_field($row['items_json']),
        'total' => (int)$row['total'],
        'status' => $row['status'],
        'created_at' => $row['created_at'],
    ];
}

function review_row(array $row) {
    return [
        'id' => $row['id'],
        'user_id' => $row['user_id'],
        'product_id' => $row['product_id'],
        'author_name' => $row['author_name'],
        'author_email' => $row['author_email'],
        'rating' => (int)$row['rating'],
        'body' => $row['body'],
        'status' => $row['status'],
        'admin_reply' => $row['admin_reply'],
        'is_featured' => (bool)$row['is_featured'],
        'product_name' => $row['product_name'] ?? null,
        'created_at' => $row['created_at'],
    ];
}


function table_exists(PDO $pdo, $table) {
    $stmt = $pdo->prepare('SHOW TABLES LIKE ?');
    $stmt->execute([(string)$table]);
    return (bool)$stmt->fetchColumn();
}

function column_exists(PDO $pdo, $table, $column) {
    $stmt = $pdo->prepare("SHOW COLUMNS FROM `{$table}` LIKE ?");
    $stmt->execute([(string)$column]);
    return (bool)$stmt->fetchColumn();
}

function table_row_count(PDO $pdo, $table) {
    $stmt = $pdo->query("SELECT COUNT(*) FROM `{$table}`");
    return (int)$stmt->fetchColumn();
}

function ensure_runtime_seed() {
    static $done = false;
    if ($done) return;
    $pdo = db();
    foreach (['users', 'products', 'site_content'] as $table) {
        if (!table_exists($pdo, $table)) {
            $done = true;
            return;
        }
    }
    ensure_runtime_schema($pdo);
    seed_defaults($pdo);
    migrate_product_images_to_db($pdo);
    $done = true;
}

function migrate_product_images_to_db(PDO $pdo) {
    static $done = false;
    if ($done || !table_exists($pdo, 'products')) {
        $done = true;
        return;
    }

    $stmt = $pdo->query("SELECT id, images_json FROM products WHERE images_json IS NOT NULL AND images_json LIKE '%uploads%'");
    $rows = $stmt ? $stmt->fetchAll() : [];
    if (!$rows) {
        $done = true;
        return;
    }

    $update = $pdo->prepare('UPDATE products SET images_json = ? WHERE id = ?');
    foreach ($rows as $row) {
        $images = decode_json_field($row['images_json'] ?? null);
        [$inlinedImages, $changed] = inline_product_images($images);
        if (!$changed) continue;
        $encoded = json_encode($inlinedImages, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($encoded === false) continue;
        $update->execute([$encoded, (int)$row['id']]);
    }

    $done = true;
}

function ensure_runtime_schema(PDO $pdo) {
    if (table_exists($pdo, 'orders') && !column_exists($pdo, 'orders', 'customer_address')) {
        $pdo->exec('ALTER TABLE orders ADD COLUMN customer_address TEXT DEFAULT NULL AFTER customer_phone');
    }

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
}

function seed_defaults(PDO $pdo) {
    if (table_row_count($pdo, 'products') === 0) {
        $products = default_seed_products();
        $insertProduct = $pdo->prepare('INSERT INTO products (slug, name, price, price_display, subtitle, description, images_json, specs_json, material, mechanism, water_resistance, featured, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        foreach ($products as $product) {
            $insertProduct->execute($product);
        }
    }

    if (table_row_count($pdo, 'site_content') === 0) {
        $siteContent = default_seed_site_content();
        $insertContent = $pdo->prepare('INSERT INTO site_content (section_key, title, subtitle, body) VALUES (?, ?, ?, ?)');
        foreach ($siteContent as $item) {
            $insertContent->execute($item);
        }
    }

    $selectAdmin = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $selectAdmin->execute(['admin@chronos.local']);
    if (!$selectAdmin->fetch()) {
        $insertAdmin = $pdo->prepare('INSERT INTO users (email, password_hash, display_name, role) VALUES (?, ?, ?, ?)');
        $insertAdmin->execute(['admin@chronos.local', password_hash('admin123', PASSWORD_DEFAULT), 'Администратор', 'admin']);
    }
}

function default_seed_products() {
    return [
        ['seiko-presage','Seiko Presage',48900,'48 900 ₽','Классическая модель / Кожа','Seiko Presage — сбалансированная классика на каждый день: лаконичный циферблат, стальной корпус, автоматический калибр и спокойная посадка под рубашку, пиджак и повседневный стиль.', json_encode(['assets/images/products/watch-1.png','assets/images/details/watch-hero-detail1.png','assets/images/details/watch-hero-detail2.png','assets/images/details/watch-hero-detail3.png'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), json_encode([['label'=>'Механизм','value'=>'Автоматический, 4R35 (Япония)'],['label'=>'Корпус','value'=>'Нержавеющая сталь, 40,5 мм'],['label'=>'Стекло','value'=>'Hardlex'],['label'=>'Ремешок','value'=>'Кожа'],['label'=>'Водозащита','value'=>'5 ATM']], JSON_UNESCAPED_UNICODE), 'Кожа','Автоматический','5 ATM',1,1],
        ['tissot-prx','Tissot PRX',69900,'69 900 ₽','Сталь / Универсальный стиль','Tissot PRX — одна из самых востребованных моделей современного городского гардероба. Интегрированный стальной браслет, тонкий профиль и узнаваемая геометрия делают её уместной и в офисе, и вне формальных образов.', json_encode(['assets/images/products/watch-2.png','assets/images/details/watch-hero-detail2.png','assets/images/details/watch-hero-detail1.png','assets/images/details/watch-hero-detail3.png'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), json_encode([['label'=>'Механизм','value'=>'Кварцевый, ETA F06.115 (Швейцария)'],['label'=>'Корпус','value'=>'Сталь 316L, 40 мм'],['label'=>'Стекло','value'=>'Сапфировое'],['label'=>'Браслет','value'=>'Интегрированная сталь'],['label'=>'Водозащита','value'=>'10 ATM']], JSON_UNESCAPED_UNICODE), 'Сталь','Кварцевый','10 ATM',1,1],
        ['orient-bambino','Orient Bambino',32500,'32 500 ₽','Повседневная классика / Кожа','Orient Bambino — спокойная классика с выпуклым стеклом и тёплой палитрой циферблата. Подходит тем, кто ищет аккуратные механические часы для офиса, повседневных образов и подарка.', json_encode(['assets/images/products/watch-3.png','assets/images/details/watch-hero-detail3.png','assets/images/details/watch-hero-detail1.png','assets/images/details/watch-hero-detail2.png'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), json_encode([['label'=>'Механизм','value'=>'Автоматический, F6724 (Япония)'],['label'=>'Корпус','value'=>'Полированная сталь, 38,4 мм'],['label'=>'Стекло','value'=>'Минеральное купольное'],['label'=>'Ремешок','value'=>'Кожа'],['label'=>'Водозащита','value'=>'3 ATM']], JSON_UNESCAPED_UNICODE), 'Кожа','Автоматический','3 ATM',1,1],
    ];
}

function default_seed_site_content() {
    return [
        ['hero', "Оригинальные часы\n<span class=\"italic\">мировых марок</span>", 'Бутик оригинальных часов', 'Подбираем мужские, женские и универсальные модели от известных брендов — от повседневной классики до премиальных решений.'],
        ['collection', 'Подборка моделей', null, null],
        ['about', "Меньше случайного\n<span class=\"italic\">больше точности</span>", 'О магазине', 'Мы собираем ассортимент часов так, чтобы в нём были только модели, которые действительно стоят внимания: проверенные бренды, качественные материалы и актуальный дизайн. Наша цель — помочь выбрать часы, которые будут уместны каждый день и надолго останутся актуальными.'],
        ['footer', 'Бутик оригинальных часов', 'проверенные бренды, гарантия и помощь с выбором.', null],
    ];
}
