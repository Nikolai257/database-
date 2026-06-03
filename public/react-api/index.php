<?php
// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header("Access-Control-Allow-Origin: http://localhost:5173");
    header("Access-Control-Allow-Headers: Content-Type");
    header("Access-Control-Allow-Methods: POST, OPTIONS");
    header("Access-Control-Allow-Credentials: true");
    http_response_code(200);
    exit;
}

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Credentials: true");
header('Content-Type: application/json');

// ✅ REQUIREMENT #3: Start secure session with HTTPOnly
session_set_cookie_params([
    'lifetime' => 3600,             // 1 hour session
    'path' => '/',
    'domain' => '',                 // Empty for localhost
    'secure' => false,              // Set to true if using HTTPS in production
    'httponly' => true,             // ✅ Prevent JavaScript from accessing the cookie (XSS protection)
    'samesite' => 'Lax'            // ✅ Prevent CSRF attacks
]);
session_start();

// Read JSON from React
$data = json_decode(file_get_contents("php://input"), true);

// ✅ REQUIREMENT #2: TRIM input
$username = trim($data["username"] ?? "");
$email = trim($data["email"] ?? "");
$phone = trim($data["phone"] ?? "");
$password = $data["password"] ?? "";

// ✅ SECURITY FIX: Validate role parameter (prevent role injection)
$allowed_roles = ['client', 'employee'];
$role = trim($data["role"] ?? "client");

if (!in_array($role, $allowed_roles)) {
    echo json_encode([
        "success" => false,
        "message" => "Invalid role specified."
    ]);
    exit;
}

// ✅ REQUIREMENT #2: Validation - All fields required
if (empty($username) || empty($email) || empty($phone) || empty($password)) {
    echo json_encode([
        "success" => false,
        "message" => "All fields are required."
    ]);
    exit;
}

// ✅ REQUIREMENT #2: USERNAME - Max 100 characters
if (strlen($username) > 100) {
    echo json_encode([
        "success" => false,
        "message" => "Username must not exceed 100 characters."
    ]);
    exit;
}

// ✅ REQUIREMENT #2: USERNAME - Limit characters
if (!preg_match('/^[a-zA-Z0-9_-]+$/', $username)) {
    echo json_encode([
        "success" => false,
        "message" => "Username can only contain letters, numbers, underscores, and hyphens."
    ]);
    exit;
}

// ✅ REQUIREMENT #2: PASSWORD - 8-100 characters
if (strlen($password) < 8 || strlen($password) > 100) {
    echo json_encode([
        "success" => false,
        "message" => "Password must be between 8 and 100 characters."
    ]);
    exit;
}

// ✅ REQUIREMENT #2: EMAIL validation - FILTER_VALIDATE_EMAIL
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode([
        "success" => false,
        "message" => "Invalid email format."
    ]);
    exit;
}

// ✅ REQUIREMENT #2: PHONE validation
if (!preg_match('/^[0-9\s\-\+\(\)]+$/', $phone)) {
    echo json_encode([
        "success" => false,
        "message" => "Invalid phone number format."
    ]);
    exit;
}

// ✅ DATABASE CONNECTION
$conn = new mysqli("localhost", "root", "", "unikodb", 3306);

if ($conn->connect_error) {
    echo json_encode([
        "success" => false,
        "message" => "Database connection failed."
    ]);
    exit;
}

// ✅ REQUIREMENT #4: LOGGING FUNCTION - Output trail
function logAction($conn, $user_id, $role, $action) {
    $stmt = $conn->prepare("INSERT INTO logs (user_id, role, action) VALUES (?, ?, ?)");
    if ($stmt) {
        $stmt->bind_param("iss", $user_id, $role, $action);
        $stmt->execute();
        $stmt->close();
    }
}

// ✅ REQUIREMENT #3: Use prepared statements - Check if username exists
$check = $conn->prepare("SELECT id FROM users WHERE username = ?");
$check->bind_param("s", $username);
$check->execute();
$check->store_result();

if ($check->num_rows > 0) {
    echo json_encode([
        "success" => false,
        "message" => "Username already exists."
    ]);
    $check->close();
    $conn->close();
    exit;
}
$check->close();

// ✅ REQUIREMENT #3: Use prepared statements - Check if email exists
$checkEmail = $conn->prepare("SELECT id FROM users WHERE email = ?");
$checkEmail->bind_param("s", $email);
$checkEmail->execute();
$checkEmail->store_result();

if ($checkEmail->num_rows > 0) {
    echo json_encode([
        "success" => false,
        "message" => "Email already exists."
    ]);
    $checkEmail->close();
    $conn->close();
    exit;
}
$checkEmail->close();

// ✅ REQUIREMENT #1: Hash password with bcrypt (Hashing - argon bcrypt md5 sha)
$hashed_password = password_hash($password, PASSWORD_BCRYPT);

// ✅ REQUIREMENT #3: Prepared statement for insert (SQL Injection Prevention)
$stmt = $conn->prepare("INSERT INTO users (username, email, phone, password, role, created_at) VALUES (?, ?, ?, ?, ?, NOW())");
$stmt->bind_param("sssss", $username, $email, $phone, $hashed_password, $role);

if ($stmt->execute()) {
    $userId = $conn->insert_id;
    
    // ✅ REQUIREMENT #3: Auto-login - Create session
    $_SESSION['user_id'] = $userId;
    $_SESSION['username'] = $username;
    $_SESSION['email'] = $email;
    $_SESSION['phone'] = $phone;
    $_SESSION['role'] = $role;
    $_SESSION['logged_in'] = true;
    $_SESSION['login_time'] = time();
    
    // ✅ REQUIREMENT #4: LOG REGISTRATION - Output trail
    logAction($conn, $userId, 'user', "New user registered - Role: {$role}");
    
    // ✅ REQUIREMENT #3: Escape output (XSS Protection)
    echo json_encode([
        "success" => true,
        "message" => "Account created successfully!",
        "user" => [
            "id" => $userId,
            "username" => htmlspecialchars($username, ENT_QUOTES, 'UTF-8'),
            "email" => htmlspecialchars($email, ENT_QUOTES, 'UTF-8'),
            "phone" => htmlspecialchars($phone, ENT_QUOTES, 'UTF-8'),
            "role" => htmlspecialchars($role, ENT_QUOTES, 'UTF-8')
        ]
    ]);
} else {
    echo json_encode([
        "success" => false,
        "message" => "Registration failed: " . $stmt->error
    ]);
}

$stmt->close();
$conn->close();
?>