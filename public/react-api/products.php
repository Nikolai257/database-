<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, PUT, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") { http_response_code(200); exit(); }

$host   = "localhost";
$db     = "unikodb";   // <- change this
$user   = "root";                  // <- change this
$pass   = "";                      // <- change this

$conn = new mysqli($host, $user, $pass, $db);
if ($conn->connect_error) {
    echo json_encode(["success" => false, "message" => "Connection failed"]);
    exit();
}

// GET — fetch all products
if ($_SERVER["REQUEST_METHOD"] === "GET") {
    $result = $conn->query("SELECT * FROM products");
    $products = [];
    while ($row = $result->fetch_assoc()) {
        $products[] = $row;
    }
    echo json_encode(["success" => true, "products" => $products]);
}

// PUT — update stock for a product
if ($_SERVER["REQUEST_METHOD"] === "PUT") {
    $data = json_decode(file_get_contents("php://input"), true);
    $id    = intval($data["id"]);
    $stock = intval($data["stock"]);

    if ($id <= 0 || $stock < 0) {
        echo json_encode(["success" => false, "message" => "Invalid data"]);
        exit();
    }

    $stmt = $conn->prepare("UPDATE products SET stock = ? WHERE id = ?");
    $stmt->bind_param("ii", $stock, $id);

    if ($stmt->execute()) {
        echo json_encode(["success" => true, "message" => "Stock updated"]);
    } else {
        echo json_encode(["success" => false, "message" => "Update failed"]);
    }
    $stmt->close();
}

$conn->close();
?>