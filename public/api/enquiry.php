<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed.']);
    exit;
}

$configPath = __DIR__ . '/config.local.php';
$webhook = getenv('MAKE_WEBHOOK_URL');
if (is_file($configPath)) {
    $configuredWebhook = require $configPath;
    if (is_string($configuredWebhook) && $configuredWebhook !== '') {
        $webhook = $configuredWebhook;
    }
}

if (!is_string($webhook) || strpos($webhook, 'https://') !== 0) {
    http_response_code(503);
    echo json_encode(['error' => 'Online enquiries are unavailable right now. Please email Dema directly.']);
    exit;
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$forwardedProto = $_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '';
$scheme = $forwardedProto !== '' ? $forwardedProto : (($_SERVER['HTTPS'] ?? '') !== '' ? 'https' : 'http');
$host = $_SERVER['HTTP_HOST'] ?? '';
$expectedOrigin = getenv('PUBLIC_ORIGIN') ?: ($scheme . '://' . $host);
if ($origin === '' || rtrim($origin, '/') !== rtrim($expectedOrigin, '/')) {
    http_response_code(403);
    echo json_encode(['error' => 'Request origin was not accepted.']);
    exit;
}

$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) > 12000) {
    http_response_code($raw === false ? 400 : 413);
    echo json_encode(['error' => 'Enquiry is too long or unreadable.']);
    exit;
}

$data = json_decode($raw, true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['error' => 'Please check the enquiry and try again.']);
    exit;
}

$limits = [
    'name' => 100, 'organisation' => 120, 'email' => 180, 'phone' => 40,
    'service' => 60, 'sourceLanguage' => 100, 'targetLanguage' => 100,
    'timing' => 120, 'eventFormat' => 160, 'recordingLength' => 100,
    'platform' => 200, 'learningGoal' => 160, 'details' => 3000,
];
$fields = [];
foreach ($limits as $key => $limit) {
    $value = $data[$key] ?? '';
    $fields[$key] = is_string($value) ? mb_substr(trim($value), 0, $limit, 'UTF-8') : '';
}

$validServices = ['Translation', 'Interpretation', 'Transcription', 'Localization', 'Editing & Proofreading', 'Language Teaching', 'Other'];
if (
    $fields['name'] === '' ||
    $fields['service'] === '' ||
    !in_array($fields['service'], $validServices, true) ||
    mb_strlen($fields['details'], 'UTF-8') < 15 ||
    ($fields['email'] === '' && $fields['phone'] === '') ||
    ($fields['email'] !== '' && !filter_var($fields['email'], FILTER_VALIDATE_EMAIL)) ||
    ($fields['phone'] !== '' && !preg_match('/^[+\d()\s.-]{7,40}$/', $fields['phone'])) ||
    (isset($data['website']) && is_string($data['website']) && trim($data['website']) !== '')
) {
    http_response_code(400);
    echo json_encode(['error' => 'Please provide a name, contact method, service and project details.']);
    exit;
}

if (!isset($data['startedAt']) || !is_numeric($data['startedAt'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Please check the enquiry and try again.']);
    exit;
}
$startedAt = (int) $data['startedAt'];
$elapsed = (int) round(microtime(true) * 1000) - $startedAt;
if ($elapsed < 2500 || $elapsed > 86400000) {
    http_response_code(400);
    echo json_encode(['error' => 'Please check the enquiry and try again.']);
    exit;
}

$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$rateDirectory = sys_get_temp_dir() . '/dema-enquiries';
if (!is_dir($rateDirectory)) {
    @mkdir($rateDirectory, 0700, true);
}
$rateFile = $rateDirectory . '/' . hash('sha256', $ip) . '.json';
$now = time();
$attempts = is_file($rateFile) ? json_decode((string) file_get_contents($rateFile), true) : [];
$attempts = is_array($attempts) ? array_filter($attempts, static fn($time) => is_int($time) && $now - $time < 600) : [];
if (count($attempts) >= 5) {
    http_response_code(429);
    echo json_encode(['error' => 'Too many enquiries from this connection. Please email Dema directly.']);
    exit;
}
$attempts[] = $now;
@file_put_contents($rateFile, json_encode($attempts), LOCK_EX);

function demas_email_escape(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

$submittedAt = gmdate('c');
$rows = [
    ['Name', $fields['name']], ['Organisation', $fields['organisation']], ['Email', $fields['email']],
    ['Phone', $fields['phone']], ['Source language', $fields['sourceLanguage']],
    ['Target language', $fields['targetLanguage']], ['Timing', $fields['timing']],
    ['Event format or location', $fields['eventFormat']], ['Recording length', $fields['recordingLength']],
    ['Website or app', $fields['platform']], ['Learning goal', $fields['learningGoal']],
];
$detailRows = '';
foreach ($rows as $index => [$label, $value]) {
    if ($value === '') continue;
    $background = $index % 2 ? '#fff9f5' : '#ffffff';
    $detailRows .= '<tr><th scope="row" align="left" valign="top" style="width:38%;padding:12px 16px;color:#625867;font-size:13px;font-weight:600;line-height:1.45;background:' . $background . '">' .
        demas_email_escape($label) . '</th><td valign="top" style="padding:12px 16px;color:#231b27;font-size:14px;font-weight:600;line-height:1.5;overflow-wrap:anywhere;background:' . $background . '">' .
        demas_email_escape($value) . '</td></tr>';
}
$details = nl2br(demas_email_escape($fields['details']));
$emailHtml = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>New Dema website enquiry</title></head>' .
    '<body style="margin:0;padding:24px 12px;background:#f2eaf7;color:#231b27;font-family:Arial,Helvetica,sans-serif">' .
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#fff9f5;border:1px solid #e5d9ea;border-radius:16px;overflow:hidden">' .
    '<tr><td style="background:#2d0c56;padding:25px 28px 22px"><p style="margin:0 0 12px;color:#ffbdac;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase">Dema Language Solutions</p>' .
    '<h1 style="margin:0;color:#ffffff;font-size:27px;line-height:1.25">A new enquiry has arrived.</h1></td></tr><tr><td height="4" style="height:4px;background:#c91f2e"></td></tr>' .
    '<tr><td style="padding:27px 28px 10px"><p style="margin:0 0 20px"><span style="display:inline-block;border-radius:999px;background:#fbe7df;padding:9px 15px;color:#2d0c56;font-size:14px;font-weight:700">' .
    demas_email_escape($fields['service']) . '</span></p><h2 style="margin:0 0 13px;color:#2d0c56;font-size:18px">Enquiry details</h2>' .
    '<table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e9ddeb;border-radius:10px;border-collapse:separate;border-spacing:0">' .
    $detailRows . '</table></td></tr><tr><td style="padding:13px 28px 28px"><h2 style="margin:0 0 12px;color:#2d0c56;font-size:18px">Project details</h2>' .
    '<p style="margin:0;padding:17px 19px;border-left:4px solid #c91f2e;border-radius:0 8px 8px 0;background:#ffffff;font-size:14px;line-height:1.65">' .
    $details . '</p></td></tr><tr><td style="padding:17px 28px;background:#f2eaf7;color:#625867;font-size:12px">Sent from the Dema Language Solutions website enquiry form.</td></tr></table></body></html>';

$payload = array_merge($fields, [
    'submittedAt' => $submittedAt,
    'destination' => 'info@demalanguages.com',
    'emailHtml' => $emailHtml,
]);

$ch = curl_init($webhook);
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode($payload),
    CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 15,
]);
$makeResponse = curl_exec($ch);
$curlError = curl_error($ch);
$status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
$result = is_string($makeResponse) ? json_decode($makeResponse, true) : null;

if ($makeResponse === false || $curlError !== '' || $status < 200 || $status >= 300 || !is_array($result) || ($result['delivered'] ?? null) !== true) {
    http_response_code(502);
    echo json_encode(['error' => 'We could not confirm delivery. Please try again or email Dema directly.']);
    exit;
}

echo json_encode(['delivered' => true]);
