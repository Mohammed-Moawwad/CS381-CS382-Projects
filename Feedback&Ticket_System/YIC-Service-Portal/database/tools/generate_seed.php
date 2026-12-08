<?php
/**
 * Generates database/seed.sql with deterministic sample data (>= 10 rows in every table).
 * Usage: php database/tools/generate_seed.php
 * Demo passwords: Admin@123 / Staff@123 / Student@123
 */
declare(strict_types=1);

mt_srand(20260412);
date_default_timezone_set('Asia/Riyadh');
$anchor = new DateTimeImmutable('2026-12-05 14:00:00');

function pick(array $a) { return $a[mt_rand(0, count($a) - 1)]; }
function ago(DateTimeImmutable $anchor, int $days, ?int $hour = null): DateTimeImmutable {
    $d = $anchor->modify("-{$days} days");
    return $d->setTime($hour ?? mt_rand(7, 21), mt_rand(0, 59), 0);
}
function fmt(DateTimeImmutable $d): string { return $d->format('Y-m-d H:i:s'); }
function q($v): string {
    if ($v === null) return 'NULL';
    if (is_int($v) || is_float($v)) return (string) $v;
    return "'" . str_replace(["\\", "'"], ["\\\\", "''"], (string) $v) . "'";
}
function insertSql(string $table, array $cols, array $rows): string {
    $out = '';
    foreach (array_chunk($rows, 50) as $chunk) {
        $vals = array_map(fn($r) => '(' . implode(', ', array_map('q', array_map(fn($c) => $r[$c], $cols))) . ')', $chunk);
        $out .= "INSERT INTO {$table} (" . implode(', ', $cols) . ") VALUES\n" . implode(",\n", $vals) . ";\n";
    }
    return $out . "\n";
}

$hash = [
    'admin' => password_hash('Admin@123', PASSWORD_BCRYPT),
    'staff' => password_hash('Staff@123', PASSWORD_BCRYPT),
    'student' => password_hash('Student@123', PASSWORD_BCRYPT),
];

// ---- departments
$departments = [];
foreach (['CS|Computer Science', 'IT|Information Technology', 'EE|Electrical Engineering', 'ME|Mechanical Engineering',
    'CH|Chemical Engineering', 'CV|Civil Engineering', 'BA|Business Administration', 'EN|English Language',
    'MA|Mathematics', 'PH|Physics'] as $i => $d) {
    [$code, $name] = explode('|', $d);
    $departments[] = ['id' => $i + 1, 'code' => $code, 'name' => $name];
}
$deptId = fn(string $code) => array_values(array_filter($departments, fn($d) => $d['code'] === $code))[0]['id'];

// ---- users
$users = [];
$addUser = function (array $u) use (&$users, $anchor, $hash) {
    $u['id'] = count($users) + 1;
    $u['password_hash'] = $hash[$u['role']];
    $u['is_active'] = 1;
    $u['failed_logins'] = 0;
    $u['locked_until'] = null;
    $u['created_at'] = fmt(ago($anchor, mt_rand(60, 400)));
    $users[] = $u;
};
$addUser(['full_name' => 'Mohammed Moawwadh', 'email' => 'admin@yic.edu.sa', 'role' => 'admin', 'student_no' => null, 'is_technician' => 0, 'department_id' => $deptId('CS')]);
$addUser(['full_name' => 'Sara Alharbi', 'email' => 'admin2@yic.edu.sa', 'role' => 'admin', 'student_no' => null, 'is_technician' => 0, 'department_id' => $deptId('IT')]);
foreach ([
    ['Khalid Alsubaie', 'tech@yic.edu.sa', 1, 'IT'], ['Omar Aljohani', 'tech2@yic.edu.sa', 1, 'IT'],
    ['Faisal Alamri', 'tech3@yic.edu.sa', 1, 'IT'], ['Turki Alshehri', 'tech4@yic.edu.sa', 1, 'IT'],
    ['Nasser Alghamdi', 'tech5@yic.edu.sa', 1, 'IT'], ['Yousef Alotaibi', 'tech6@yic.edu.sa', 1, 'IT'],
    ['Salman Alqahtani', 'tech7@yic.edu.sa', 1, 'IT'], ['Bandar Albalawi', 'tech8@yic.edu.sa', 1, 'IT'],
] as [$n, $e, $t, $d]) {
    $addUser(['full_name' => $n, 'email' => $e, 'role' => 'staff', 'student_no' => null, 'is_technician' => $t, 'department_id' => $deptId($d)]);
}
$first = ['Mohammed', 'Abdulmalik', 'Ahmed', 'Khalid', 'Faisal', 'Saud', 'Turki', 'Omar', 'Yousef', 'Nasser', 'Fahad', 'Salman', 'Bandar', 'Hamza', 'Majed', 'Rayan', 'Ziyad', 'Talal', 'Ali', 'Hassan'];
$last = ['Alharbi', 'Alotaibi', 'Alsubaie', 'Alghamdi', 'Alzahrani', 'Alrefai', 'Almutairi', 'Aljohani', 'Alamri', 'Alshehri', 'Alqahtani', 'Albalawi', 'Moawwadh', 'Alruwaili', 'Alharthi'];
for ($i = 0; $i < 30; $i++) {
    $addUser([
        'full_name' => $i === 0 ? 'Abdulmalik Alrefai' : pick($first) . ' ' . pick($last),
        'email' => $i === 0 ? 'student@yic.edu.sa' : 's' . (441400300 + $i) . '@student.yic.edu.sa',
        'role' => 'student', 'student_no' => (string) (441400300 + $i), 'is_technician' => 0,
        'department_id' => $departments[$i % 10]['id'],
    ]);
}
$students = array_values(array_filter($users, fn($u) => $u['role'] === 'student'));
$techs = array_values(array_filter($users, fn($u) => $u['is_technician']));

// ---- services and feedback
$services = [];
foreach (['Library', 'Cafeteria', 'Wi-Fi Network', 'Registration Office', 'Student Affairs', 'Transport', 'Health Clinic', 'Sports Facilities', 'Career Center', 'Parking'] as $i => $n) {
    $services[] = ['id' => $i + 1, 'name' => $n, 'description' => "{$n} services at YIC"];
}
$comments = [
    'positive' => ['Excellent service and a very helpful team.', 'Great facilities and well organised.', 'Very clear process and fast help, I was impressed.', 'Friendly staff, highly recommended.'],
    'neutral' => ['Average experience, nothing special to report.', 'The service was fine but could be more consistent.'],
    'negative' => ['The service was slow and the process was unclear.', 'Not enough facilities, very disappointing.', 'Staff were not helpful and I had to wait too long.', 'The place was confusing and crowded.'],
];
function sentiment(int $rating, string $text): string {
    $score = $rating - 3;
    $text = strtolower($text);
    foreach (['excellent', 'great', 'helpful', 'clear', 'engaging', 'friendly', 'recommended', 'organised'] as $w) if (str_contains($text, $w)) $score++;
    foreach (['slow', 'unclear', 'disappointing', 'confusing', 'crowded', 'not helpful', 'poor', 'broken'] as $w) if (str_contains($text, $w)) $score--;
    return $score >= 1 ? 'positive' : ($score <= -1 ? 'negative' : 'neutral');
}
$biasService = []; foreach ($services as $s) $biasService[$s['id']] = mt_rand(-100, 100) / 100;
$feedback = [];
$responses = [];
for ($i = 0; $i < 120; $i++) {
    $target = pick($services);
    $bias = $biasService[$target['id']];
    $rating = max(1, min(5, (int) round(3.4 + $bias + (mt_rand(0, 100) / 100 - 0.5) * 2.2)));
    $group = $rating >= 4 ? 'positive' : ($rating === 3 ? 'neutral' : 'negative');
    $created = ago($anchor, mt_rand(1, 180));
    $age = ($anchor->getTimestamp() - $created->getTimestamp()) / 86400;
    $status = $age > 30 ? pick(['responded', 'responded', 'reviewed']) : ($age > 7 ? pick(['reviewed', 'new', 'responded']) : 'new');
    $text = pick($comments[$group]);
    $feedback[] = ['id' => $i + 1, 'user_id' => pick($students)['id'], 'service_id' => $target['id'], 'rating' => $rating, 'comment' => $text,
        'sentiment' => sentiment($rating, $text), 'is_anonymous' => mt_rand(0, 99) < 30 ? 1 : 0, 'status' => $status,
        'created_at' => fmt($created), 'updated_at' => fmt($created)];
}
foreach (array_slice(array_keys($feedback), 0, 4) as $k) $feedback[$k]['user_id'] = 11;
foreach ($feedback as $f) {
    if ($f['status'] !== 'responded') continue;
    $responses[] = ['id' => count($responses) + 1, 'feedback_id' => $f['id'], 'admin_id' => 1,
        'response_text' => 'Thank you for your feedback. We have shared it with the relevant team and will follow up.',
        'created_at' => fmt((new DateTimeImmutable($f['created_at']))->modify('+' . mt_rand(4, 90) . ' hours'))];
}

// ---- tickets
$categories = [];
foreach (['Wi-Fi', 'Account Access', 'Hardware', 'Software', 'Printer', 'LMS', 'Email', 'Lab PC', 'Network', 'Other'] as $i => $n) $categories[] = ['id' => $i + 1, 'name' => $n];
$phrases = ['not working since this morning', 'is very slow', 'cannot connect', 'needs urgent attention', 'keeps disconnecting', 'error message appears'];
$reporters = array_values(array_filter($users, fn($u) => $u['role'] !== 'admin' && !$u['is_technician']));
$tickets = [];
$ticketComments = [];
for ($i = 0; $i < 100; $i++) {
    $cat = pick($categories);
    $created = ago($anchor, mt_rand(0, 180));
    $ageH = ($anchor->getTimestamp() - $created->getTimestamp()) / 3600;
    $priority = pick(['low', 'medium', 'medium', 'high', 'critical']);
    $status = 'open';
    if ($ageH > 120) $status = pick(['closed', 'closed', 'resolved', 'in_progress', 'open']);
    elseif ($ageH > 24) $status = pick(['resolved', 'in_progress', 'open', 'closed']);
    $assigned = ($status === 'open' && mt_rand(0, 99) < 60) ? null : pick($techs)['id'];
    $t = ['id' => $i + 1, 'reporter_id' => pick($reporters)['id'], 'category_id' => $cat['id'], 'assigned_to' => $assigned,
        'title' => $cat['name'] . ' ' . pick($phrases), 'description' => 'The ' . strtolower($cat['name']) . ' problem started recently and affects my daily work. Please investigate and advise.',
        'priority' => $priority, 'status' => $status, 'resolution_note' => null, 'satisfaction_rating' => null,
        'created_at' => fmt($created), 'updated_at' => fmt($created), 'resolved_at' => null];
    if ($status === 'resolved' || $status === 'closed') {
        $resolved = fmt($created->modify('+' . mt_rand(1, 70) . ' hours'));
        $t['resolved_at'] = $resolved; $t['updated_at'] = $resolved;
        $t['resolution_note'] = 'Issue diagnosed and fixed. Please contact IT if it happens again.';
        if (mt_rand(0, 99) < 70) $t['satisfaction_rating'] = mt_rand(3, 5);
    }
    $tickets[] = $t;
}
foreach (array_slice(array_keys($tickets), 0, 4) as $k) $tickets[$k]['reporter_id'] = 11;
foreach (array_slice(array_keys($tickets), 4, 12) as $k) $tickets[$k]['assigned_to'] = 3;
foreach ($tickets as $t) {
    $ticketComments[] = ['id' => count($ticketComments) + 1, 'ticket_id' => $t['id'], 'user_id' => $t['reporter_id'], 'body' => 'Please help as soon as possible.', 'created_at' => $t['created_at']];
    if ($t['assigned_to']) {
        $ticketComments[] = ['id' => count($ticketComments) + 1, 'ticket_id' => $t['id'], 'user_id' => $t['assigned_to'], 'body' => 'Ticket received, looking into it now.',
            'created_at' => fmt((new DateTimeImmutable($t['created_at']))->modify('+1 hour'))];
    }
}

// ---- activity log
$activity = [];
$actions = [['login', 'user'], ['create', 'ticket'], ['create', 'feedback'], ['register', 'section'], ['update', 'ticket'], ['respond', 'feedback']];
for ($i = 0; $i < 50; $i++) {
    [$a, $e] = pick($actions);
    $activity[] = ['id' => $i + 1, 'user_id' => pick($users)['id'], 'action' => $a, 'entity' => $e, 'entity_id' => mt_rand(1, 80), 'created_at' => fmt(ago($anchor, mt_rand(0, 30)))];
}
usort($activity, fn($x, $y) => strcmp($x['created_at'], $y['created_at']));
foreach ($activity as $i => &$a) $a['id'] = $i + 1;
unset($a);

// ---- write file
$sql = "-- YIC Insights sample data (generated by database/tools/generate_seed.php)\n-- Demo logins: admin@yic.edu.sa / Admin@123, tech@yic.edu.sa and instructor@yic.edu.sa / Staff@123, student@yic.edu.sa / Student@123\n\n";
$sql .= "USE yic_insights;\nSET FOREIGN_KEY_CHECKS = 0;\n\n";
$sql .= insertSql('departments', ['id', 'code', 'name'], $departments);
$sql .= insertSql('users', ['id', 'full_name', 'email', 'password_hash', 'role', 'student_no', 'is_technician', 'department_id', 'is_active', 'failed_logins', 'locked_until', 'created_at'], $users);
$sql .= insertSql('services', ['id', 'name', 'description'], $services);
$sql .= insertSql('feedback', ['id', 'user_id', 'service_id', 'rating', 'comment', 'sentiment', 'is_anonymous', 'status', 'created_at', 'updated_at'], $feedback);
$sql .= insertSql('feedback_responses', ['id', 'feedback_id', 'admin_id', 'response_text', 'created_at'], $responses);
$sql .= insertSql('ticket_categories', ['id', 'name'], $categories);
$sql .= insertSql('tickets', ['id', 'reporter_id', 'category_id', 'assigned_to', 'title', 'description', 'priority', 'status', 'resolution_note', 'satisfaction_rating', 'created_at', 'updated_at', 'resolved_at'], $tickets);
$sql .= insertSql('ticket_comments', ['id', 'ticket_id', 'user_id', 'body', 'created_at'], $ticketComments);
$sql .= insertSql('activity_log', ['id', 'user_id', 'action', 'entity', 'entity_id', 'created_at'], $activity);
$sql .= "SET FOREIGN_KEY_CHECKS = 1;\n";

$target = dirname(__DIR__) . '/seed.sql';
file_put_contents($target, $sql);
echo "Wrote {$target}\n";
foreach (['departments' => $departments, 'users' => $users, 'services' => $services, 'feedback' => $feedback, 'feedback_responses' => $responses,
    'ticket_categories' => $categories, 'tickets' => $tickets, 'ticket_comments' => $ticketComments, 'activity_log' => $activity] as $t => $rows) {
    echo str_pad($t, 22) . count($rows) . "\n";
}
