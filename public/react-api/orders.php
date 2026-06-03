<?php
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header("Access-Control-Allow-Origin: http://localhost:5173");
    header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type");
    header("Access-Control-Allow-Credentials: true");
    http_response_code(200);
    exit;
}

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json");

try {
    $pdo = new PDO(
        "mysql:host=localhost;dbname=unikodb;charset=utf8",
        "root",
        "",
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
} catch (PDOException $e) {
    echo json_encode(["success" => false, "message" => "DB Error: " . $e->getMessage()]);
    exit;
}

/* GET ORDERS */
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $userId  = $_GET['userId']  ?? null;
    $orderId = $_GET['orderId'] ?? null;

    try {
        // ── Single order by ID (for Invoice page) ──
        if ($orderId) {
            $stmt = $pdo->prepare(
                "SELECT o.id, o.user_id, o.username, o.total, o.status, o.created_at
                 FROM orders o WHERE o.id = :orderId"
            );
            $stmt->execute([':orderId' => $orderId]);
            $order = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$order) {
                echo json_encode(["success" => false, "message" => "Order not found"]);
                exit;
            }

            $itemStmt = $pdo->prepare(
                "SELECT product_name, product_price, quantity, subtotal
                 FROM order_items WHERE order_id = :orderId"
            );
            $itemStmt->execute([':orderId' => $orderId]);
            $order['items'] = $itemStmt->fetchAll(PDO::FETCH_ASSOC);

            echo json_encode(["success" => true, "order" => $order]);
            exit;
        }

        // ── All orders or by user ──
        if ($userId) {
            $stmt = $pdo->prepare(
                "SELECT o.id, o.user_id, o.username, o.total, o.status, o.created_at,
                        GROUP_CONCAT(CONCAT(oi.product_name, ' x', oi.quantity) SEPARATOR ', ') as items
                 FROM orders o
                 LEFT JOIN order_items oi ON o.id = oi.order_id
                 WHERE o.user_id = :userId
                 GROUP BY o.id
                 ORDER BY o.created_at DESC"
            );
            $stmt->execute([':userId' => $userId]);
        } else {
            $stmt = $pdo->prepare(
                "SELECT o.id, o.user_id, o.username, o.total, o.status, o.created_at,
                        GROUP_CONCAT(CONCAT(oi.product_name, ' x', oi.quantity) SEPARATOR ', ') as items
                 FROM orders o
                 LEFT JOIN order_items oi ON o.id = oi.order_id
                 GROUP BY o.id
                 ORDER BY o.created_at DESC"
            );
            $stmt->execute();
        }

        $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(["success" => true, "orders" => $orders]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => "Fetch error: " . $e->getMessage()]);
    }
    exit;
}

/* POST REQUESTS */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $rawInput = file_get_contents("php://input");
    $input    = json_decode($rawInput, true);

    if (!$input) {
        echo json_encode(["success" => false, "message" => "Invalid JSON"]);
        exit;
    }

    $action = $input['action'] ?? 'create';

    /* UPDATE STATUS */
    if ($action === "updateStatus") {
        if (empty($input['orderId']) || empty($input['status'])) {
            echo json_encode(["success" => false, "message" => "Missing orderId or status"]);
            exit;
        }
        try {
            $stmt = $pdo->prepare("UPDATE orders SET status = :status WHERE id = :id");
            $stmt->execute([":status" => $input['status'], ":id" => $input['orderId']]);
            echo json_encode(["success" => true, "message" => "Status updated"]);
        } catch (Exception $e) {
            echo json_encode(["success" => false, "message" => $e->getMessage()]);
        }
        exit;
    }

    /* CREATE ORDER */
    $userId   = $input['userId']   ?? null;
    $username = $input['username'] ?? null;
    $cart     = $input['cart']     ?? null;
    $total    = $input['total']    ?? null;

    if (empty($userId))                          { echo json_encode(["success" => false, "message" => "userId is empty"]);          exit; }
    if (empty($username))                        { echo json_encode(["success" => false, "message" => "username is empty"]);        exit; }
    if (!is_array($cart) || count($cart) === 0)  { echo json_encode(["success" => false, "message" => "Cart is empty or invalid"]); exit; }

    $pdo->beginTransaction();

    try {
        // ── Insert order ──
        $stmt = $pdo->prepare(
            "INSERT INTO orders (user_id, username, total, status, created_at)
             VALUES (:user_id, :username, :total, 'pending', NOW())"
        );
        $stmt->execute([
            ":user_id"  => $userId,
            ":username" => $username,
            ":total"    => $total
        ]);
        $orderId = $pdo->lastInsertId();

        // ── Insert order items ──
        $itemStmt = $pdo->prepare(
            "INSERT INTO order_items (order_id, product_name, product_price, quantity, subtotal)
             VALUES (:order_id, :name, :price, :qty, :subtotal)"
        );

        // ── Deduct stock for each cart item ──
        $stockStmt = $pdo->prepare(
            "UPDATE products SET stock = GREATEST(0, stock - :qty) WHERE id = :id"
        );

        foreach ($cart as $item) {
            $discountedPrice = isset($item['discount']) && $item['discount'] > 0
                ? $item['price'] - ($item['price'] * $item['discount'] / 100)
                : $item['price'];

            $itemStmt->execute([
                ":order_id" => $orderId,
                ":name"     => $item['name'],
                ":price"    => $discountedPrice,
                ":qty"      => $item['quantity'],
                ":subtotal" => $discountedPrice * $item['quantity']
            ]);

            // Deduct stock if product has an id
            if (!empty($item['id'])) {
                $stockStmt->execute([
                    ":qty" => $item['quantity'],
                    ":id"  => $item['id']
                ]);
            }
        }

        $pdo->commit();

        echo json_encode([
            "success" => true,
            "orderId" => $orderId,
            "message" => "Order created!"
        ]);

    } catch (Exception $e) {
        $pdo->rollBack();
        echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
    }
    exit;
}

echo json_encode(["success" => false, "message" => "Invalid request method"]);
?>