<?php
/**
 * VIEW LOGS - Admin Dashboard
 * Displays all user and admin activity logs
 * Only accessible by admins
 */

session_start();

// Check if user is logged in and is an admin
if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
    die("Access denied. Please log in.");
}

if (!isset($_SESSION['role']) || strtolower($_SESSION['role']) !== 'admin') {
    die("Access denied. Admin privileges required.");
}

// Connect to database
$conn = new mysqli("localhost", "root", "", "unikodb", 3306);

if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

// Get filter parameters (optional)
$filter_role = $_GET['role'] ?? 'all'; // 'all', 'admin', or 'user'
$filter_user_id = $_GET['user_id'] ?? null;
$limit = $_GET['limit'] ?? 100; // Default: show last 100 logs

// Build query based on filters
$query = "SELECT l.*, u.username, u.email 
          FROM logs l 
          LEFT JOIN users u ON l.user_id = u.id 
          WHERE 1=1";

$params = [];
$types = "";

if ($filter_role !== 'all') {
    $query .= " AND l.role = ?";
    $params[] = $filter_role;
    $types .= "s";
}

if ($filter_user_id !== null) {
    $query .= " AND l.user_id = ?";
    $params[] = (int)$filter_user_id;
    $types .= "i";
}

$query .= " ORDER BY l.timestamp DESC LIMIT ?";
$params[] = (int)$limit;
$types .= "i";

// Prepare and execute query
$stmt = $conn->prepare($query);

if (!empty($params)) {
    $stmt->bind_param($types, ...$params);
}

$stmt->execute();
$result = $stmt->get_result();
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin Logs - UNIKO</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
        .log-admin { background-color: #fff3cd; }
        .log-user { background-color: #d1ecf1; }
        .timestamp { font-size: 0.85rem; color: #6c757d; }
    </style>
</head>
<body>
    <div class="container mt-5">
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h2>Activity Logs</h2>
            <a href="admin_dashboard.php" class="btn btn-secondary">Back to Dashboard</a>
        </div>

        <!-- Filters -->
        <div class="card mb-4">
            <div class="card-body">
                <form method="GET" class="row g-3">
                    <div class="col-md-4">
                        <label class="form-label">Filter by Role</label>
                        <select name="role" class="form-select">
                            <option value="all" <?= $filter_role === 'all' ? 'selected' : '' ?>>All Roles</option>
                            <option value="admin" <?= $filter_role === 'admin' ? 'selected' : '' ?>>Admin Only</option>
                            <option value="user" <?= $filter_role === 'user' ? 'selected' : '' ?>>User Only</option>
                        </select>
                    </div>
                    <div class="col-md-4">
                        <label class="form-label">Filter by User ID</label>
                        <input type="number" name="user_id" class="form-control" placeholder="Enter user ID" value="<?= htmlspecialchars($filter_user_id ?? '') ?>">
                    </div>
                    <div class="col-md-4">
                        <label class="form-label">Limit Results</label>
                        <select name="limit" class="form-select">
                            <option value="50" <?= $limit == 50 ? 'selected' : '' ?>>50</option>
                            <option value="100" <?= $limit == 100 ? 'selected' : '' ?>>100</option>
                            <option value="500" <?= $limit == 500 ? 'selected' : '' ?>>500</option>
                            <option value="1000" <?= $limit == 1000 ? 'selected' : '' ?>>1000</option>
                        </select>
                    </div>
                    <div class="col-12">
                        <button type="submit" class="btn btn-primary">Apply Filters</button>
                        <a href="view_logs.php" class="btn btn-outline-secondary">Clear Filters</a>
                    </div>
                </form>
            </div>
        </div>

        <!-- Statistics -->
        <?php
        $statsQuery = "SELECT 
                        COUNT(*) as total_logs,
                        COUNT(CASE WHEN role = 'admin' THEN 1 END) as admin_logs,
                        COUNT(CASE WHEN role = 'user' THEN 1 END) as user_logs
                       FROM logs";
        $statsResult = $conn->query($statsQuery);
        $stats = $statsResult->fetch_assoc();
        ?>
        
        <div class="row mb-4">
            <div class="col-md-4">
                <div class="card text-center">
                    <div class="card-body">
                        <h5 class="card-title">Total Logs</h5>
                        <p class="card-text display-6"><?= number_format($stats['total_logs']) ?></p>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card text-center log-admin">
                    <div class="card-body">
                        <h5 class="card-title">Admin Logs</h5>
                        <p class="card-text display-6"><?= number_format($stats['admin_logs']) ?></p>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card text-center log-user">
                    <div class="card-body">
                        <h5 class="card-title">User Logs</h5>
                        <p class="card-text display-6"><?= number_format($stats['user_logs']) ?></p>
                    </div>
                </div>
            </div>
        </div>

        <!-- Logs Table -->
        <div class="card">
            <div class="card-header">
                <strong>Activity Logs (<?= $result->num_rows ?> records)</strong>
            </div>
            <div class="table-responsive">
                <table class="table table-hover mb-0">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>User ID</th>
                            <th>Username</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Action</th>
                            <th>Timestamp</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php if ($result->num_rows > 0): ?>
                            <?php while ($row = $result->fetch_assoc()): ?>
                                <tr class="<?= $row['role'] === 'admin' ? 'log-admin' : 'log-user' ?>">
                                    <td><?= htmlspecialchars($row['id']) ?></td>
                                    <td><?= htmlspecialchars($row['user_id']) ?></td>
                                    <td>
                                        <?= htmlspecialchars($row['username'] ?? 'N/A') ?>
                                        <?php if ($row['role'] === 'admin'): ?>
                                            <span class="badge bg-warning text-dark">Admin</span>
                                        <?php endif; ?>
                                    </td>
                                    <td><?= htmlspecialchars($row['email'] ?? 'N/A') ?></td>
                                    <td>
                                        <span class="badge <?= $row['role'] === 'admin' ? 'bg-warning text-dark' : 'bg-info' ?>">
                                            <?= strtoupper(htmlspecialchars($row['role'])) ?>
                                        </span>
                                    </td>
                                    <td><?= htmlspecialchars($row['action']) ?></td>
                                    <td class="timestamp"><?= htmlspecialchars($row['timestamp']) ?></td>
                                </tr>
                            <?php endwhile; ?>
                        <?php else: ?>
                            <tr>
                                <td colspan="7" class="text-center text-muted py-4">No logs found</td>
                            </tr>
                        <?php endif; ?>
                    </tbody>
                </table>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>

<?php
$stmt->close();
$conn->close();
?>