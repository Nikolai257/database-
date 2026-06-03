<?php
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header("Access-Control-Allow-Origin: http://localhost:5173");
    header("Access-Control-Allow-Headers: Content-Type");
    header("Access-Control-Allow-Methods: GET, OPTIONS");
    header("Access-Control-Allow-Credentials: true");
    http_response_code(200);
    exit;
}

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET");
header("Access-Control-Allow-Credentials: true");
header('Content-Type: application/json');

session_start([
    'cookie_httponly' => true,
    'cookie_secure'   => false,
    'cookie_samesite' => 'Lax'
]);

if (isset($_SESSION['logged_in']) && $_SESSION['logged_in'] === true) {
    echo json_encode([
        "success"   => true,
        "logged_in" => true,
        "user"      => [
            "id"       => $_SESSION['user_id'],
            "username" => htmlspecialchars($_SESSION['username'], ENT_QUOTES, 'UTF-8'),
            "email"    => htmlspecialchars($_SESSION['email'], ENT_QUOTES, 'UTF-8'),
            "phone"    => htmlspecialchars($_SESSION['phone'], ENT_QUOTES, 'UTF-8'),
            "role"     => htmlspecialchars($_SESSION['role'], ENT_QUOTES, 'UTF-8')
        ]
    ]);
} else {
    echo json_encode([
        "success"   => false,
        "logged_in" => false,
        "message"   => "Not logged in"
    ]);
}
?>