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

// ✅ SECURE SESSION MANAGEMENT - Following best practices
session_set_cookie_params([
    'lifetime' => 3600,             // 1 hour session
    'path' => '/',
    'domain' => '',                 // Empty for localhost
    'secure' => false,              // Set to true if using HTTPS in production
    'httponly' => true,             // ✅ Prevent JavaScript from accessing the cookie (XSS protection)
    'samesite' => 'Lax'            // ✅ Prevent CSRF attacks
]);
session_start();

// Configuration
define('MAX_FAILED_ATTEMPTS', 5);
define('LOCKOUT_TIME_MINUTES', 15);

// Read JSON from React
$rawInput = file_get_contents("php://input");
$data = json_decode($rawInput, true);

// ✅ INPUT VALIDATION - Check if the data is what we expect
$username = trim($data["username"] ?? "");
$password = $data["password"] ?? ""; // Don't trim passwords - spaces might be intentional

// Basic validation
if (empty($username) || empty($password)) {
    echo json_encode([
        "success" => false,
        "message" => "All fields are required."
    ]);
    exit;
}

// ✅ SANITIZATION - Username validation (max 100 characters)
if (strlen($username) > 100) {
    echo json_encode([
        "success" => false,
        "message" => "Username must not exceed 100 characters."
    ]);
    exit;
}

// ✅ SANITIZATION - Limit characters in username
if (!preg_match('/^[a-zA-Z0-9_-]+$/', $username)) {
    echo json_encode([
        "success" => false,
        "message" => "Username contains invalid characters."
    ]);
    exit;
}

// ✅ SECURITY: Validate role parameter (allow only specific values)
$allowed_roles = ['client', 'employee'];
$submitted_role = isset($data["role"]) ? strtolower(trim($data["role"])) : null;

if ($submitted_role !== null && !in_array($submitted_role, $allowed_roles)) {
    echo json_encode([
        "success" => false,
        "message" => "Invalid role specified."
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

// ✅ FUNCTION TO LOG ACTIONS (Admin and User Logs)
function logAction($conn, $user_id, $role, $action) {
    $stmt = $conn->prepare("INSERT INTO logs (user_id, role, action) VALUES (?, ?, ?)");
    if ($stmt) {
        $stmt->bind_param("iss", $user_id, $role, $action);
        $stmt->execute();
        $stmt->close();
    }
}

// ✅ PREVENT INJECTION ATTACKS - Using prepared statements
$stmt = $conn->prepare("SELECT id, username, email, phone, password, role, created_at, failed_attempts, locked_until FROM users WHERE username = ?");

if ($stmt === false) {
    echo json_encode([
        "success" => false,
        "message" => "Database error."
    ]);
    $conn->close();
    exit;
}

// ✅ BIND PARAMETER - "s" means the data type is a String
$stmt->bind_param("s", $username);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    // ✅ Don't reveal if username exists (prevents user enumeration)
    echo json_encode([
        "success" => false,
        "message" => "Invalid credentials."
    ]);
    $stmt->close();
    $conn->close();
    exit;
}

$user = $result->fetch_assoc();
$stmt->close();

// ✅ CHECK IF ACCOUNT IS LOCKED
if ($user['locked_until'] != null) {
    $locked_until = strtotime($user['locked_until']);
    $current_time = time();
    
    if ($current_time < $locked_until) {
        $minutes_left = ceil(($locked_until - $current_time) / 60);
        
        // Log failed login attempt (account locked)
        logAction($conn, $user['id'], strtolower($user['role']), "Failed login attempt - Account locked");
        
        echo json_encode([
            "success" => false,
            "locked" => true,
            "message" => "Account is locked due to too many failed login attempts. Please try again in {$minutes_left} minute(s)."
        ]);
        $conn->close();
        exit;
    } else {
        // Reset lockout
        $resetStmt = $conn->prepare("UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?");
        $resetStmt->bind_param("i", $user['id']);
        $resetStmt->execute();
        $resetStmt->close();
        
        $user['failed_attempts'] = 0;
        $user['locked_until'] = null;
    }
}

// ✅ SECURE PASSWORD VERIFICATION - Using bcrypt with password_verify()
if (password_verify($password, $user['password'])) {
    // ✅ Verify the submitted role matches the user's actual role in database
    $actual_role = strtolower(trim($user['role']));
    
    if ($submitted_role !== null && $submitted_role !== $actual_role) {
        // Log failed login attempt (role mismatch)
        logAction($conn, $user['id'], strtolower($user['role']), "Failed login attempt - Role mismatch");
        
        echo json_encode([
            "success" => false,
            "message" => "Invalid credentials."
        ]);
        $conn->close();
        exit;
    }
    
    // ✅ SUCCESSFUL LOGIN - Create secure session
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['username'] = $user['username'];
    $_SESSION['email'] = $user['email'];
    $_SESSION['phone'] = $user['phone'];
    $_SESSION['role'] = $user['role'];
    $_SESSION['logged_in'] = true;
    $_SESSION['login_time'] = time();
    
    // Reset failed attempts and update last login
    $updateStmt = $conn->prepare("UPDATE users SET failed_attempts = 0, locked_until = NULL, last_login = NOW() WHERE id = ?");
    $updateStmt->bind_param("i", $user['id']);
    $updateStmt->execute();
    $updateStmt->close();
    
    // ✅ LOG SUCCESSFUL LOGIN (Admin or User)
    $logRole = strtolower($user['role']); // 'admin', 'employee', or 'client'
    if ($logRole === 'admin') {
        logAction($conn, $user['id'], 'admin', "Admin logged in");
    } else {
        logAction($conn, $user['id'], 'user', "User logged in");
    }
    
    // ✅ XSS PROTECTION - Escape output with htmlspecialchars()
    echo json_encode([
        "success" => true,
        "message" => "Login successful!",
        "user" => [
            "id" => $user['id'],
            "username" => htmlspecialchars($user['username'], ENT_QUOTES, 'UTF-8'),
            "email" => htmlspecialchars($user['email'], ENT_QUOTES, 'UTF-8'),
            "phone" => htmlspecialchars($user['phone'], ENT_QUOTES, 'UTF-8'),
            "role" => htmlspecialchars(strtolower(trim($user['role'])), ENT_QUOTES, 'UTF-8')
        ]
    ]);
} else {
    // ✅ FAILED LOGIN - Increment failed attempts
    $failed_attempts = $user['failed_attempts'] + 1;
    
    if ($failed_attempts >= MAX_FAILED_ATTEMPTS) {
        // Lock the account
        $lock_until = date('Y-m-d H:i:s', strtotime('+' . LOCKOUT_TIME_MINUTES . ' minutes'));
        $updateStmt = $conn->prepare("UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?");
        $updateStmt->bind_param("isi", $failed_attempts, $lock_until, $user['id']);
        $updateStmt->execute();
        $updateStmt->close();
        
        // Log account lockout
        logAction($conn, $user['id'], strtolower($user['role']), "Account locked - Too many failed login attempts");
        
        echo json_encode([
            "success" => false,
            "locked" => true,
            "message" => "Account locked! Too many failed login attempts. Your account has been locked for " . LOCKOUT_TIME_MINUTES . " minutes."
        ]);
    } else {
        // Increment failed attempts
        $updateStmt = $conn->prepare("UPDATE users SET failed_attempts = ? WHERE id = ?");
        $updateStmt->bind_param("ii", $failed_attempts, $user['id']);
        $updateStmt->execute();
        $updateStmt->close();
        
        // Log failed login attempt
        logAction($conn, $user['id'], strtolower($user['role']), "Failed login attempt - Invalid password (Attempt $failed_attempts)");
        
        $attempts_remaining = MAX_FAILED_ATTEMPTS - $failed_attempts;
        echo json_encode([
            "success" => false,
            "locked" => false,
            "message" => "Invalid credentials. You have {$attempts_remaining} attempt(s) remaining before your account is locked.",
            "attempts_remaining" => $attempts_remaining
        ]);
    }
}

$conn->close();
?>