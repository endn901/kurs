<?php
require __DIR__ . '/lib/bootstrap.php';

try {
    ensure_runtime_seed();
} catch (Throwable $e) {
    // Р‘Р°Р·Р° РјРѕР¶РµС‚ Р±С‹С‚СЊ РµС‰С‘ РЅРµ СѓСЃС‚Р°РЅРѕРІР»РµРЅР°. Р’ СЌС‚РѕРј СЃР»СѓС‡Р°Рµ РїСЂРѕСЃС‚Рѕ РїСЂРѕРґРѕР»Р¶Р°РµРј.
}

$action = $_GET['action'] ?? '';
$input = json_input();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$isReadOnlyGet = $method === 'GET' && (
    $action === 'session'
    || ($action === 'cart' && (string)($input['op'] ?? 'get') === 'get')
    || ($action === 'table' && (string)($input['op'] ?? 'select') === 'select')
);

if ($isReadOnlyGet) {
    // Р Р°Р·СЂРµС€Р°РµРј GET РґР»СЏ read-only Р·Р°РїСЂРѕСЃРѕРІ.
} elseif ($method !== 'POST') {
    fail('РњРµС‚РѕРґ РЅРµ РїРѕРґРґРµСЂР¶РёРІР°РµС‚СЃСЏ', 405);
}

try {
    switch ($action) {
        case 'session':
            json_response(['data' => ['session' => session_payload()], 'error' => null]);
            break;

        case 'sign_in': {
            $email = trim((string)($input['email'] ?? ''));
            $password = (string)($input['password'] ?? '');
            if ($email === '' || $password === '') fail('Р’РІРµРґРёС‚Рµ email Рё РїР°СЂРѕР»СЊ');
            $stmt = db()->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
            $stmt->execute([$email]);
            $row = $stmt->fetch();
            if (!$row || !password_verify($password, $row['password_hash'])) fail('РќРµРІРµСЂРЅС‹Р№ email РёР»Рё РїР°СЂРѕР»СЊ', 401);
            $guestCartKey = cart_session_key(session_id());
            session_regenerate_id(true);
            $_SESSION['user_id'] = (int)$row['id'];
            merge_cart_owner_keys($guestCartKey, cart_user_key((int)$row['id']), (int)$row['id']);
            json_response(['data' => ['session' => session_payload(), 'user' => current_user()], 'error' => null]);
            break;
        }

        case 'sign_up': {
            $email = trim((string)($input['email'] ?? ''));
            $password = (string)($input['password'] ?? '');
            $displayName = trim((string)($input['display_name'] ?? ''));
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('РЈРєР°Р¶РёС‚Рµ РєРѕСЂСЂРµРєС‚РЅС‹Р№ email');
            if (string_length($password) < 6) fail('РџР°СЂРѕР»СЊ РґРѕР»Р¶РµРЅ СЃРѕРґРµСЂР¶Р°С‚СЊ РјРёРЅРёРјСѓРј 6 СЃРёРјРІРѕР»РѕРІ');
            $stmt = db()->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
            $stmt->execute([$email]);
            if ($stmt->fetch()) fail('РџРѕР»СЊР·РѕРІР°С‚РµР»СЊ СЃ С‚Р°РєРёРј email СѓР¶Рµ СЃСѓС‰РµСЃС‚РІСѓРµС‚');
            $stmt = db()->prepare('INSERT INTO users (email, password_hash, display_name, role) VALUES (?, ?, ?, "user")');
            $stmt->execute([$email, password_hash($password, PASSWORD_DEFAULT), $displayName]);
            $guestCartKey = cart_session_key(session_id());
            session_regenerate_id(true);
            $_SESSION['user_id'] = (int)db()->lastInsertId();
            merge_cart_owner_keys($guestCartKey, cart_user_key((int)$_SESSION['user_id']), (int)$_SESSION['user_id']);
            json_response(['data' => ['session' => session_payload(), 'user' => current_user()], 'error' => null]);
            break;
        }

        case 'sign_out':
            $_SESSION = [];
            if (ini_get('session.use_cookies')) {
                $params = session_get_cookie_params();
                setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
            }
            session_destroy();
            json_response(['data' => true, 'error' => null]);
            break;

        case 'rpc': {
            $fn = (string)($input['fn'] ?? '');
            $params = (array)($input['params'] ?? []);
            if ($fn === 'has_role') {
                $user = current_user();
                $want = (string)($params['_role'] ?? '');
                $has = $user && (($user['user_metadata']['role'] ?? '') === $want);
                json_response(['data' => $has, 'error' => null]);
            }
            fail('РќРµРёР·РІРµСЃС‚РЅР°СЏ RPC С„СѓРЅРєС†РёСЏ');
            break;
        }

        case 'upload_image': {
            require_admin();
            $path = handle_image_upload();
            json_response(['data' => ['path' => $path], 'error' => null]);
            break;
        }

        case 'cart': {
            $op = (string)($input['op'] ?? 'get');
            handle_cart($op, $input);
            break;
        }

        case 'table': {
            $table = (string)($input['table'] ?? '');
            $op = (string)($input['op'] ?? 'select');
            $filters = is_array($input['filters'] ?? null) ? $input['filters'] : [];
            $orderBy = is_array($input['orderBy'] ?? null) ? $input['orderBy'] : null;
            $payload = $input['payload'] ?? null;
            $options = is_array($input['options'] ?? null) ? $input['options'] : [];
            $single = !empty($input['single']);

            if (!in_array($table, ['products','orders','site_content','reviews'], true)) fail('РќРµРёР·РІРµСЃС‚РЅР°СЏ С‚Р°Р±Р»РёС†Р°');

            if ($table === 'products') {
                handle_products($op, $filters, $orderBy, $payload, $options, $single);
            }
            if ($table === 'site_content') {
                handle_content($op, $filters, $orderBy, $payload, $options, $single);
            }
            if ($table === 'orders') {
                handle_orders($op, $filters, $orderBy, $payload, $options, $single);
            }
            if ($table === 'reviews') {
                handle_reviews($op, $filters, $orderBy, $payload, $options, $single);
            }
            break;
        }

        default:
            fail('РќРµРёР·РІРµСЃС‚РЅС‹Р№ Р·Р°РїСЂРѕСЃ', 404);
    }
} catch (Throwable $e) {
    fail($e->getMessage(), 500);
}

function filter_sql(array $filters, array &$params) {
    $allowed = ['id','slug','is_active','user_id','section_key','status','product_id'];
    $where = [];
    foreach ($filters as $filter) {
        $field = (string)($filter['field'] ?? '');
        if (!in_array($field, $allowed, true)) continue;
        $where[] = "`{$field}` = ?";
        $params[] = $filter['value'];
    }
    return $where ? (' WHERE ' . implode(' AND ', $where)) : '';
}

function order_sql($orderBy = null, $alias = '') {
    if (!$orderBy) return '';
    $allowed = ['created_at','id','price','name','section_key','rating'];
    $field = (string)($orderBy['field'] ?? '');
    if (!in_array($field, $allowed, true)) return '';
    $direction = !empty($orderBy['ascending']) ? 'ASC' : 'DESC';
    $qualifiedField = $alias !== '' ? "{$alias}.`{$field}`" : "`{$field}`";
    return " ORDER BY {$qualifiedField} {$direction}";
}

function cart_session_key($sessionId) {
    return 'session:' . trim((string)$sessionId);
}

function cart_user_key($userId) {
    return 'user:' . (int)$userId;
}

function current_cart_key() {
    $user = current_user();
    return $user ? cart_user_key((int)$user['id']) : cart_session_key(session_id());
}

function current_cart_user_id() {
    $user = current_user();
    return $user ? (int)$user['id'] : null;
}

function merge_cart_owner_keys($fromKey, $toKey, $userId = null) {
    $fromKey = trim((string)$fromKey);
    $toKey = trim((string)$toKey);
    if ($fromKey === '' || $toKey === '' || $fromKey === $toKey) {
        return;
    }

    $select = db()->prepare('SELECT product_id, quantity FROM cart_items WHERE cart_key = ?');
    $select->execute([$fromKey]);
    $rows = $select->fetchAll();
    if (!$rows) {
        return;
    }

    db()->beginTransaction();
    try {
        $upsert = db()->prepare('
            INSERT INTO cart_items (cart_key, user_id, product_id, quantity)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                quantity = quantity + VALUES(quantity),
                user_id = VALUES(user_id),
                updated_at = CURRENT_TIMESTAMP
        ');
        foreach ($rows as $row) {
            $upsert->execute([$toKey, $userId, (int)$row['product_id'], max(1, (int)$row['quantity'])]);
        }
        $delete = db()->prepare('DELETE FROM cart_items WHERE cart_key = ?');
        $delete->execute([$fromKey]);
        db()->commit();
    } catch (Throwable $e) {
        if (db()->inTransaction()) {
            db()->rollBack();
        }
        throw $e;
    }
}

function cleanup_cart_items($cartKey) {
    $stmt = db()->prepare('
        DELETE c
        FROM cart_items c
        LEFT JOIN products p ON p.id = c.product_id
        WHERE c.cart_key = ? AND (p.id IS NULL OR p.is_active = 0)
    ');
    $stmt->execute([$cartKey]);
}

function fetch_cart_items($cartKey) {
    cleanup_cart_items($cartKey);
    $stmt = db()->prepare('
        SELECT c.quantity, p.*
        FROM cart_items c
        INNER JOIN products p ON p.id = c.product_id
        WHERE c.cart_key = ?
        ORDER BY c.updated_at DESC, c.id DESC
    ');
    $stmt->execute([$cartKey]);
    return array_map(function ($row) {
        return [
            'product' => product_row($row),
            'quantity' => (int)$row['quantity'],
        ];
    }, $stmt->fetchAll());
}

function require_active_product($productId) {
    $stmt = db()->prepare('SELECT id FROM products WHERE id = ? AND is_active = 1 LIMIT 1');
    $stmt->execute([(int)$productId]);
    if (!$stmt->fetch()) {
        fail('РўРѕРІР°СЂ РЅРµ РЅР°Р№РґРµРЅ', 404);
    }
}

function add_cart_item($cartKey, $userId, $productId, $quantity) {
    require_active_product($productId);
    $stmt = db()->prepare('
        INSERT INTO cart_items (cart_key, user_id, product_id, quantity)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            quantity = quantity + VALUES(quantity),
            user_id = VALUES(user_id),
            updated_at = CURRENT_TIMESTAMP
    ');
    $stmt->execute([$cartKey, $userId, (int)$productId, max(1, (int)$quantity)]);
}

function set_cart_item_quantity($cartKey, $userId, $productId, $quantity) {
    if ((int)$quantity <= 0) {
        remove_cart_item($cartKey, $productId);
        return;
    }
    require_active_product($productId);
    $stmt = db()->prepare('
        INSERT INTO cart_items (cart_key, user_id, product_id, quantity)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            quantity = VALUES(quantity),
            user_id = VALUES(user_id),
            updated_at = CURRENT_TIMESTAMP
    ');
    $stmt->execute([$cartKey, $userId, (int)$productId, (int)$quantity]);
}

function remove_cart_item($cartKey, $productId) {
    $stmt = db()->prepare('DELETE FROM cart_items WHERE cart_key = ? AND product_id = ?');
    $stmt->execute([$cartKey, (int)$productId]);
}

function clear_cart_items($cartKey) {
    $stmt = db()->prepare('DELETE FROM cart_items WHERE cart_key = ?');
    $stmt->execute([$cartKey]);
}

function handle_cart($op, array $input) {
    $user = current_user();
    $cartKey = current_cart_key();
    $userId = current_cart_user_id();

    if ($user) {
        $guestKey = cart_session_key(session_id());
        $userKey = cart_user_key((int)$user['id']);
        merge_cart_owner_keys($guestKey, $userKey, (int)$user['id']);
        $cartKey = $userKey;
        $userId = (int)$user['id'];
    }

    if ($op === 'get') {
        $items = fetch_cart_items($cartKey);
        json_response(['data' => $items, 'error' => null, 'count' => count($items)]);
    }

    if ($op === 'clear') {
        clear_cart_items($cartKey);
        json_response(['data' => [], 'error' => null, 'count' => 0]);
    }

    $productId = (int)($input['product_id'] ?? 0);
    if ($productId <= 0) {
        fail('РќРµ СѓРєР°Р·Р°РЅ С‚РѕРІР°СЂ');
    }

    if ($op === 'add') {
        add_cart_item($cartKey, $userId, $productId, (int)($input['quantity'] ?? 1));
    } elseif ($op === 'set') {
        set_cart_item_quantity($cartKey, $userId, $productId, (int)($input['quantity'] ?? 0));
    } elseif ($op === 'remove') {
        remove_cart_item($cartKey, $productId);
    } else {
        fail('РћРїРµСЂР°С†РёСЏ РєРѕСЂР·РёРЅС‹ РЅРµ РїРѕРґРґРµСЂР¶РёРІР°РµС‚СЃСЏ');
    }

    $items = fetch_cart_items($cartKey);
    json_response(['data' => $items, 'error' => null, 'count' => count($items)]);
}

function handle_products($op, array $filters, $orderBy, $payload, array $options, $single) {
    if ($op === 'select') {
        $params = [];
        $where = filter_sql($filters, $params);
        $sql = 'SELECT * FROM products' . $where . order_sql($orderBy ?: ['field'=>'created_at','ascending'=>false]);
        $rows = db()->prepare($sql);
        $rows->execute($params);
        $items = array_map('product_row', $rows->fetchAll());
        $count = count($items);
        if (!empty($options['head'])) json_response(['data' => null, 'error' => null, 'count' => $count]);
        json_response(['data' => $single ? ($items[0] ?? null) : $items, 'error' => null, 'count' => $count]);
    }
    require_admin();
    if ($op === 'insert') {
        $p = normalize_product_payload($payload);
        ensure_unique_product_slug($p['slug']);
        $stmt = db()->prepare('INSERT INTO products (slug, name, price, price_display, subtitle, description, images_json, specs_json, material, mechanism, water_resistance, featured, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([$p['slug'],$p['name'],$p['price'],$p['price_display'],$p['subtitle'],$p['description'],$p['images_json'],$p['specs_json'],$p['material'],$p['mechanism'],$p['water_resistance'],$p['featured'],$p['is_active']]);
        $id = (int)db()->lastInsertId();
        $row = db()->query('SELECT * FROM products WHERE id = ' . $id)->fetch();
        json_response(['data' => [product_row($row)], 'error' => null, 'count' => 1]);
    }
    if ($op === 'update') {
        $whereParams = [];
        $where = filter_sql($filters, $whereParams);
        if (!$where) fail('РќРµ СѓРєР°Р·Р°РЅ С„РёР»СЊС‚СЂ РґР»СЏ РѕР±РЅРѕРІР»РµРЅРёСЏ');

        $beforeStmt = db()->prepare('SELECT * FROM products' . $where . ' LIMIT 50');
        $beforeStmt->execute($whereParams);
        $beforeRows = $beforeStmt->fetchAll();
        if (!$beforeRows) fail('РўРѕРІР°СЂ РЅРµ РЅР°Р№РґРµРЅ', 404);

        $p = normalize_product_payload($payload, false);
        if (array_key_exists('slug', $p)) {
            ensure_unique_product_slug($p['slug'], (int)$beforeRows[0]['id']);
        }
        $params = [];
        $sets = [];
        foreach ($p as $field => $value) { $sets[] = "$field = ?"; $params[] = $value; }
        if (!$sets) fail('РќРµС‚ РґР°РЅРЅС‹С… РґР»СЏ РѕР±РЅРѕРІР»РµРЅРёСЏ');

        $stmt = db()->prepare('UPDATE products SET ' . implode(', ', $sets) . $where);
        $stmt->execute(array_merge($params, $whereParams));

        $afterStmt = db()->prepare('SELECT * FROM products' . $where . ' LIMIT 50');
        $afterStmt->execute($whereParams);
        $afterRows = $afterStmt->fetchAll();

        $newImageMap = [];
        foreach ($afterRows as $row) {
            $newImageMap[(string)$row['id']] = decode_json_field($row['images_json']);
        }
        foreach ($beforeRows as $row) {
            $oldImages = decode_json_field($row['images_json']);
            $newImages = $newImageMap[(string)$row['id']] ?? [];
            cleanup_removed_uploads($oldImages, $newImages);
        }

        json_response(['data' => array_map('product_row', $afterRows), 'error' => null]);
    }
    if ($op === 'delete') {
        $params = [];
        $where = filter_sql($filters, $params);
        if (!$where) fail('РќРµ СѓРєР°Р·Р°РЅ С„РёР»СЊС‚СЂ РґР»СЏ СѓРґР°Р»РµРЅРёСЏ');

        $beforeStmt = db()->prepare('SELECT * FROM products' . $where . ' LIMIT 200');
        $beforeStmt->execute($params);
        $beforeRows = $beforeStmt->fetchAll();

        $stmt = db()->prepare('DELETE FROM products' . $where);
        $stmt->execute($params);

        foreach ($beforeRows as $row) {
            cleanup_removed_uploads(decode_json_field($row['images_json']), []);
        }

        json_response(['data' => true, 'error' => null, 'count' => $stmt->rowCount()]);
    }
    fail('РћРїРµСЂР°С†РёСЏ РЅРµ РїРѕРґРґРµСЂР¶РёРІР°РµС‚СЃСЏ');
}

function ensure_unique_product_slug($slug, $excludeId = null) {
    $slug = trim((string)$slug);
    if ($slug === '') return;

    $sql = 'SELECT id FROM products WHERE slug = ?';
    $params = [$slug];
    if ($excludeId !== null) {
        $sql .= ' AND id <> ?';
        $params[] = (int)$excludeId;
    }
    $sql .= ' LIMIT 1';

    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    if ($stmt->fetch()) {
        fail('Товар с таким slug уже существует. Измените slug.', 409);
    }
}



function delete_upload_file($path) {
    if (!is_local_upload_path($path)) return;
    $fullPath = upload_full_path($path);
    if (is_file($fullPath)) {
        @unlink($fullPath);
    }
}

function cleanup_removed_uploads(array $oldImages, array $newImages) {
    $newSet = array_fill_keys(array_values(array_filter($newImages, 'is_string')), true);
    foreach ($oldImages as $image) {
        if (!is_string($image) || !is_local_upload_path($image)) continue;
        if (!isset($newSet[$image])) {
            delete_upload_file($image);
        }
    }
}

function handle_image_upload() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Неверный метод', 405);
    if (empty($_FILES['image'])) fail('Файл не был загружен');
    $file = $_FILES['image'];
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) fail('Ошибка загрузки файла');
    if (($file['size'] ?? 0) > 5 * 1024 * 1024) fail('Файл слишком большой. Максимум 5 МБ');

    $mime = '';
    if (class_exists('finfo')) {
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($file['tmp_name']) ?: '';
    } elseif (function_exists('mime_content_type')) {
        $mime = mime_content_type($file['tmp_name']) ?: '';
    }
    $allowed = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];
    if (!isset($allowed[$mime])) fail('Разрешены только JPG, PNG, WEBP и GIF');

    $raw = @file_get_contents($file['tmp_name']);
    if ($raw === false) fail('Не удалось прочитать файл', 500);

    return 'data:' . $mime . ';base64,' . base64_encode($raw);
}

function normalize_product_payload($payload, $requireAll = true) {
    $data = is_array($payload) ? $payload : [];

    $fields = [
        'slug' => function () use ($data) { return trim((string)($data['slug'] ?? '')); },
        'name' => function () use ($data) { return trim((string)($data['name'] ?? '')); },
        'price' => function () use ($data) { return (int)($data['price'] ?? 0); },
        'price_display' => function () use ($data) { return trim((string)($data['price_display'] ?? '')); },
        'subtitle' => function () use ($data) { return trim((string)($data['subtitle'] ?? '')); },
        'description' => function () use ($data) { return trim((string)($data['description'] ?? '')); },
        'images_json' => function () use ($data) { return json_encode(array_values(is_array($data['images'] ?? null) ? $data['images'] : []), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); },
        'specs_json' => function () use ($data) { return json_encode(array_values(is_array($data['specs'] ?? null) ? $data['specs'] : []), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); },
        'material' => function () use ($data) { return trim((string)($data['material'] ?? '')); },
        'mechanism' => function () use ($data) { return trim((string)($data['mechanism'] ?? '')); },
        'water_resistance' => function () use ($data) { return trim((string)($data['waterResistance'] ?? '')); },
        'featured' => function () use ($data) { return !empty($data['featured']) ? 1 : 0; },
        'is_active' => function () use ($data) { return array_key_exists('is_active', $data) ? (!empty($data['is_active']) ? 1 : 0) : 1; },
    ];

    if ($requireAll) {
        $map = [];
        foreach ($fields as $field => $resolver) {
            $map[$field] = $resolver();
        }
        if ($map['slug'] === '' || $map['name'] === '' || $map['price_display'] === '') fail('Р—Р°РїРѕР»РЅРёС‚Рµ РѕР±СЏР·Р°С‚РµР»СЊРЅС‹Рµ РїРѕР»СЏ С‚РѕРІР°СЂР°');
        return $map;
    }

    $partial = [];
    foreach ($fields as $field => $resolver) {
        if ($field === 'images_json') {
            $sourceKey = 'images';
        } elseif ($field === 'specs_json') {
            $sourceKey = 'specs';
        } elseif ($field === 'water_resistance') {
            $sourceKey = 'waterResistance';
        } else {
            $sourceKey = $field;
        }
        if (array_key_exists($sourceKey, $data)) {
            $partial[$field] = $resolver();
        }
    }
    return $partial;
}

function handle_content($op, array $filters, $orderBy, $payload, array $options, $single) {
    if ($op === 'select') {
        $params = [];
        $where = filter_sql($filters, $params);
        $stmt = db()->prepare('SELECT * FROM site_content' . $where . order_sql($orderBy ?: ['field'=>'created_at','ascending'=>false]));
        $stmt->execute($params);
        $items = array_map('content_row', $stmt->fetchAll());
        $count = count($items);
        if (!empty($options['head'])) json_response(['data'=>null,'error'=>null,'count'=>$count]);
        json_response(['data'=>$single ? ($items[0] ?? null) : $items,'error'=>null,'count'=>$count]);
    }
    require_admin();
    $data = is_array($payload) ? $payload : [];
    if ($op === 'insert') {
        $stmt = db()->prepare('INSERT INTO site_content (section_key, title, subtitle, body) VALUES (?, ?, ?, ?)');
        $stmt->execute([trim((string)($data['section_key'] ?? '')), trim((string)($data['title'] ?? '')), trim((string)($data['subtitle'] ?? '')), trim((string)($data['body'] ?? ''))]);
        $id = (int)db()->lastInsertId();
        $row = db()->query('SELECT * FROM site_content WHERE id = ' . $id)->fetch();
        json_response(['data'=>[content_row($row)],'error'=>null,'count'=>1]);
    }
    if ($op === 'update') {
        $params = [trim((string)($data['title'] ?? '')), trim((string)($data['subtitle'] ?? '')), trim((string)($data['body'] ?? ''))];
        $whereParams = [];
        $where = filter_sql($filters, $whereParams);
        if (!$where) fail('РќРµ СѓРєР°Р·Р°РЅ С„РёР»СЊС‚СЂ РґР»СЏ РѕР±РЅРѕРІР»РµРЅРёСЏ');
        $stmt = db()->prepare('UPDATE site_content SET title = ?, subtitle = ?, body = ?' . $where);
        $stmt->execute(array_merge($params, $whereParams));
        $stmt = db()->prepare('SELECT * FROM site_content' . $where . ' LIMIT 50');
        $stmt->execute($whereParams);
        json_response(['data'=>array_map('content_row', $stmt->fetchAll()), 'error'=>null]);
    }
    fail('РћРїРµСЂР°С†РёСЏ РЅРµ РїРѕРґРґРµСЂР¶РёРІР°РµС‚СЃСЏ');
}

function handle_orders($op, array $filters, $orderBy, $payload, array $options, $single) {
    if ($op === 'insert') {
        $user = current_user();
        $data = is_array($payload) ? $payload : [];
        $stmt = db()->prepare('INSERT INTO orders (user_id, customer_name, customer_email, customer_phone, customer_address, items_json, total, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([
            $user['id'] ?? ($data['user_id'] ?? null),
            trim((string)($data['customer_name'] ?? '')),
            trim((string)($data['customer_email'] ?? '')),
            trim((string)($data['customer_phone'] ?? '')),
            trim((string)($data['customer_address'] ?? '')),
            json_encode(array_values($data['items'] ?? []), JSON_UNESCAPED_UNICODE),
            (int)($data['total'] ?? 0),
            trim((string)($data['status'] ?? 'new')),
        ]);
        $id = (int)db()->lastInsertId();
        $row = db()->query('SELECT * FROM orders WHERE id = ' . $id)->fetch();
        json_response(['data'=>[order_row($row)], 'error'=>null, 'count'=>1]);
    }
    if ($op === 'select') {
        $user = current_user();
        $isAdmin = $user && (($user['user_metadata']['role'] ?? '') === 'admin');
        $params = [];
        $where = filter_sql($filters, $params);
        if (!$isAdmin) {
            if (!$user) fail('РўСЂРµР±СѓРµС‚СЃСЏ Р°РІС‚РѕСЂРёР·Р°С†РёСЏ', 401);
            $where .= ($where ? ' AND ' : ' WHERE ') . '`user_id` = ?';
            $params[] = $user['id'];
        }
        $stmt = db()->prepare('SELECT * FROM orders' . $where . order_sql($orderBy ?: ['field'=>'created_at','ascending'=>false]));
        $stmt->execute($params);
        $items = array_map('order_row', $stmt->fetchAll());
        $count = count($items);
        if (!empty($options['head'])) json_response(['data'=>null,'error'=>null,'count'=>$count]);
        json_response(['data'=>$single ? ($items[0] ?? null) : $items,'error'=>null,'count'=>$count]);
    }
    require_admin();
    if ($op === 'update') {
        $data = is_array($payload) ? $payload : [];
        $status = trim((string)($data['status'] ?? ''));
        if ($status === '') fail('РќРµ СѓРєР°Р·Р°РЅ СЃС‚Р°С‚СѓСЃ');
        $whereParams = [];
        $where = filter_sql($filters, $whereParams);
        if (!$where) fail('РќРµ СѓРєР°Р·Р°РЅ С„РёР»СЊС‚СЂ РґР»СЏ РѕР±РЅРѕРІР»РµРЅРёСЏ');
        $stmt = db()->prepare('UPDATE orders SET status = ?' . $where);
        $stmt->execute(array_merge([$status], $whereParams));
        $stmt = db()->prepare('SELECT * FROM orders' . $where . ' LIMIT 50');
        $stmt->execute($whereParams);
        json_response(['data'=>array_map('order_row', $stmt->fetchAll()), 'error'=>null]);
    }
    if ($op === 'delete') {
        $params = [];
        $where = filter_sql($filters, $params);
        if (!$where) fail('РќРµ СѓРєР°Р·Р°РЅ С„РёР»СЊС‚СЂ РґР»СЏ СѓРґР°Р»РµРЅРёСЏ');
        $stmt = db()->prepare('DELETE FROM orders' . $where);
        $stmt->execute($params);
        json_response(['data'=>true, 'error'=>null, 'count'=>$stmt->rowCount()]);
    }
    fail('РћРїРµСЂР°С†РёСЏ РЅРµ РїРѕРґРґРµСЂР¶РёРІР°РµС‚СЃСЏ');
}


function normalize_review_payload($payload, $requireAll = true) {
    $data = is_array($payload) ? $payload : [];
    $fields = [
        'author_name' => function () use ($data) { return trim((string)($data['author_name'] ?? '')); },
        'rating' => function () use ($data) { return max(1, min(5, (int)($data['rating'] ?? 5))); },
        'body' => function () use ($data) { return trim((string)($data['body'] ?? '')); },
        'status' => function () use ($data) { return trim((string)($data['status'] ?? 'pending')); },
        'admin_reply' => function () use ($data) { return trim((string)($data['admin_reply'] ?? '')); },
        'is_featured' => function () use ($data) { return !empty($data['is_featured']) ? 1 : 0; },
        'product_id' => function () use ($data) {
            $id = (int)($data['product_id'] ?? 0);
            return $id > 0 ? $id : null;
        },
    ];

    if ($requireAll) {
        $map = [];
        foreach ($fields as $field => $resolver) {
            $map[$field] = $resolver();
        }
        if ($map['body'] === '' || string_length($map['body']) < 10) fail('РћС‚Р·С‹РІ РґРѕР»Р¶РµРЅ СЃРѕРґРµСЂР¶Р°С‚СЊ РјРёРЅРёРјСѓРј 10 СЃРёРјРІРѕР»РѕРІ');
        return $map;
    }

    $partial = [];
    foreach ($fields as $field => $resolver) {
        if (array_key_exists($field, $data)) {
            $partial[$field] = $resolver();
        }
    }
    return $partial;
}

function handle_reviews($op, array $filters, $orderBy, $payload, array $options, $single) {
    if ($op === 'insert') {
        $user = require_auth();
        $data = normalize_review_payload($payload, true);
        $authorName = $data['author_name'] !== '' ? $data['author_name'] : (($user['user_metadata']['display_name'] ?? '') ?: preg_replace('/@.*$/', '', (string)$user['email']));
        if ($data['product_id']) {
            $exists = db()->prepare('SELECT id FROM reviews WHERE user_id = ? AND product_id = ? LIMIT 1');
            $exists->execute([$user['id'], $data['product_id']]);
            if ($exists->fetch()) fail('Р’С‹ СѓР¶Рµ РѕСЃС‚Р°РІРёР»Рё РѕС‚Р·С‹РІ РЅР° СЌС‚РѕС‚ С‚РѕРІР°СЂ');
        }
        $stmt = db()->prepare('INSERT INTO reviews (user_id, product_id, author_name, author_email, rating, body, status, admin_reply, is_featured) VALUES (?, ?, ?, ?, ?, ?, "pending", NULL, 0)');
        $stmt->execute([$user['id'], $data['product_id'], $authorName, $user['email'] ?? null, $data['rating'], $data['body']]);
        $id = (int)db()->lastInsertId();
        $rowStmt = db()->prepare('SELECT r.*, p.name AS product_name FROM reviews r LEFT JOIN products p ON p.id = r.product_id WHERE r.id = ? LIMIT 1');
        $rowStmt->execute([$id]);
        $row = $rowStmt->fetch();
        json_response(['data' => [review_row($row)], 'error' => null, 'count' => 1]);
    }

    if ($op === 'select') {
        $user = current_user();
        $isAdmin = $user && (($user['user_metadata']['role'] ?? '') === 'admin');
        $params = [];
        $where = filter_sql($filters, $params);
        if (!$isAdmin) {
            $where .= ($where ? ' AND ' : ' WHERE ') . 'r.status = ?';
            $params[] = 'approved';
        }
        if ($where) {
            $where = preg_replace('/`([a-z_]+)`/i', 'r.`$1`', $where);
        }
        $sql = 'SELECT r.*, p.name AS product_name FROM reviews r LEFT JOIN products p ON p.id = r.product_id' . $where . order_sql($orderBy ?: ['field' => 'created_at', 'ascending' => false], 'r');
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        $items = array_map('review_row', $stmt->fetchAll());
        $count = count($items);
        if (!empty($options['head'])) json_response(['data' => null, 'error' => null, 'count' => $count]);
        json_response(['data' => $single ? ($items[0] ?? null) : $items, 'error' => null, 'count' => $count]);
    }

    require_admin();
    if ($op === 'update') {
        $partial = normalize_review_payload($payload, false);
        if (isset($partial['body']) && $partial['body'] !== '' && string_length($partial['body']) < 10) fail('РћС‚Р·С‹РІ РґРѕР»Р¶РµРЅ СЃРѕРґРµСЂР¶Р°С‚СЊ РјРёРЅРёРјСѓРј 10 СЃРёРјРІРѕР»РѕРІ');
        $whereParams = [];
        $where = filter_sql($filters, $whereParams);
        if (!$where) fail('РќРµ СѓРєР°Р·Р°РЅ С„РёР»СЊС‚СЂ РґР»СЏ РѕР±РЅРѕРІР»РµРЅРёСЏ');
        $where = preg_replace('/`([a-z_]+)`/i', 'r.`$1`', $where);
        $sets = [];
        $params = [];
        foreach ($partial as $field => $value) {
            $sets[] = 'r.' . $field . ' = ?';
            $params[] = $value;
        }
        if (!$sets) fail('РќРµС‚ РґР°РЅРЅС‹С… РґР»СЏ РѕР±РЅРѕРІР»РµРЅРёСЏ');
        $stmt = db()->prepare('UPDATE reviews r SET ' . implode(', ', $sets) . $where);
        $stmt->execute(array_merge($params, $whereParams));
        $stmt = db()->prepare('SELECT r.*, p.name AS product_name FROM reviews r LEFT JOIN products p ON p.id = r.product_id' . $where . ' LIMIT 50');
        $stmt->execute($whereParams);
        json_response(['data' => array_map('review_row', $stmt->fetchAll()), 'error' => null]);
    }

    if ($op === 'delete') {
        $params = [];
        $where = filter_sql($filters, $params);
        if (!$where) fail('РќРµ СѓРєР°Р·Р°РЅ С„РёР»СЊС‚СЂ РґР»СЏ СѓРґР°Р»РµРЅРёСЏ');
        $where = preg_replace('/`([a-z_]+)`/i', 'r.`$1`', $where);
        $stmt = db()->prepare('DELETE r FROM reviews r' . $where);
        $stmt->execute($params);
        json_response(['data' => true, 'error' => null, 'count' => $stmt->rowCount()]);
    }

    fail('РћРїРµСЂР°С†РёСЏ РЅРµ РїРѕРґРґРµСЂР¶РёРІР°РµС‚СЃСЏ');
}

