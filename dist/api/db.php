<?php
// Enable CORS so the local Vite development server can make requests to it
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

// Database configuration
// IMPORTANT: Replace these with your actual Hostinger MySQL Database details!
define('DB_HOST', 'localhost');
define('DB_NAME', 'your_database_name');
define('DB_USER', 'your_database_user');
define('DB_PASS', 'your_database_password');

try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
        DB_USER,
        DB_PASS,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
} catch (PDOException $e) {
    // If the database connection details are not configured yet,
    // we return the baseline mock numbers so the site still loads and runs!
    // This ensures the site doesn't crash if database details aren't filled out yet.
    $isConfigured = (DB_NAME !== 'your_database_name');
    if (!$isConfigured) {
        // Continue in dry-run mode (using mock fallback response in calling files)
        $pdo = null;
    } else {
        header('Content-Type: application/json', true, 500);
        echo json_encode([
            'error' => 'Database connection failed: ' . $e->getMessage()
        ]);
        exit;
    }
}
