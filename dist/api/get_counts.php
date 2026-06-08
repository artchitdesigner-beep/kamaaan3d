<?php
require_once __DIR__ . '/db.php';

// Baseline numbers representing starting reservations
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
        // Fallback to baseline if query errors
    }
}

header('Content-Type: application/json');
echo json_encode([
    'success' => true,
    'counts' => $counts
]);
