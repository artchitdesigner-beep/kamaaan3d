<?php
require_once __DIR__ . '/db.php';

// Retrieve and decode JSON input
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    $input = $_POST; // Fallback to standard form post
}

$first_name = isset($input['first_name']) ? trim($input['first_name']) : '';
$last_name = isset($input['last_name']) ? trim($input['last_name']) : '';
$city = isset($input['city']) ? trim($input['city']) : '';
$phone = isset($input['phone']) ? trim($input['phone']) : '';
$units = isset($input['units']) ? (int)$input['units'] : 1;
$product_key = isset($input['product_key']) ? trim($input['product_key']) : '';

if (empty($first_name) || empty($last_name) || empty($city) || empty($phone) || empty($product_key)) {
    header('Content-Type: application/json', true, 400);
    echo json_encode(['success' => false, 'error' => 'Missing required fields']);
    exit;
}

if ($units < 1 || $units > 5) {
    $units = 1;
}

// Fallback status if DB not configured yet
$fallback = false;

if ($pdo !== null) {
    try {
        $stmt = $pdo->prepare("INSERT INTO reservations (first_name, last_name, city, phone, units, product_key) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$first_name, $last_name, $city, $phone, $units, $product_key]);
    } catch (PDOException $e) {
        header('Content-Type: application/json', true, 500);
        echo json_encode(['success' => false, 'error' => 'Database error: ' . $e->getMessage()]);
        exit;
    }
} else {
    $fallback = true;
}

// Get updated counts
$baselines = [
    'krishna' => 2347,
    'shiva' => 1824,
    'hanuman' => 1402
];

$counts = [
    'krishna' => $baselines['krishna'],
    'shiva' => $baselines['shiva'],
    'hanuman' => $baselines['hanuman']
];

if ($pdo !== null) {
    try {
        $stmt = $pdo->query("SELECT product_key, SUM(units) as total_units FROM reservations GROUP BY product_key");
        while ($row = $stmt->fetch()) {
            $key = $row['product_key'];
            if (isset($counts[$key])) {
                $counts[$key] += (int)$row['total_units'];
            }
        }
    } catch (PDOException $e) {
        // Fallback silently
    }
} else {
    // If fallback, simulate increment locally in the returned counts for the UI response
    $counts[$product_key] += $units;
}

header('Content-Type: application/json');
echo json_encode([
    'success' => true,
    'counts' => $counts,
    'dry_run' => $fallback
]);
