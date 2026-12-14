<?php
declare(strict_types=1);

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_PHOTOS = 20;
const ORIGINS = ['https://develop.nomadarace.cl', 'https://nomada-race-dev.vercel.app'];
const FORMATS = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; sandbox");

function response(int $status, array $payload): void {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($payload, JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function decodePart(string $value) {
    return base64_decode(strtr($value, '-_', '+/'), true);
}

function uuid($value): bool {
    return is_string($value) && preg_match('/\A[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\z/D', $value) === 1;
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, ORIGINS, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method === 'OPTIONS') {
    if (!in_array($origin, ORIGINS, true)) response(403, ['error' => 'Acceso no autorizado.']);
    header('Access-Control-Allow-Methods: PUT, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Nomada-Permit');
    http_response_code(204);
    exit;
}

require __DIR__ . '/pilot-config.php';

$token = in_array($method, ['PUT', 'POST'], true) ? ($_SERVER['HTTP_X_NOMADA_PERMIT'] ?? '') : ($_GET['permiso'] ?? '');
if (!is_string($token) || strlen($token) > 2400 || substr_count($token, '.') !== 1) response(403, ['error' => 'Acceso no autorizado.']);
[$payload, $signature] = explode('.', $token, 2);
$signatureBytes = decodePart($signature);
$json = decodePart($payload);
if ($json === false || $signatureBytes === false || openssl_verify($payload, $signatureBytes, PILOT_PUBLIC_KEY, OPENSSL_ALGO_SHA256) !== 1) {
    response(403, ['error' => 'Acceso no autorizado.']);
}
$permit = json_decode($json, true);
if (!is_array($permit) || !is_int($permit['exp'] ?? null) || $permit['exp'] < time() || $permit['exp'] > time() + 900 || ($permit['album'] ?? null) !== PILOT_ALBUM) {
    response(403, ['error' => 'El permiso venció o no es válido.']);
}
$op = $permit['op'] ?? null;
if (($method !== 'GET' || !in_array($op, ['list', 'read'], true)) &&
    ($method !== 'PUT' || $op !== 'write') && ($method !== 'POST' || $op !== 'remove')) {
    response(405, ['error' => 'Operación no permitida.']);
}
if ($method === 'PUT' && $origin !== '' && !in_array($origin, ORIGINS, true)) response(403, ['error' => 'Origen no autorizado.']);

if (!is_dir(PILOT_DIRECTORY) && !@mkdir(PILOT_DIRECTORY, 0700, true) && !is_dir(PILOT_DIRECTORY)) {
    response(503, ['error' => 'El almacenamiento privado no está disponible.']);
}
$directory = realpath(PILOT_DIRECTORY);
$webRoot = realpath(dirname(__DIR__));
if (!$directory || !$webRoot || $directory === $webRoot || strpos($directory, $webRoot . DIRECTORY_SEPARATOR) === 0) {
    response(503, ['error' => 'El almacenamiento privado no está disponible.']);
}

function photoInfo(string $path): ?array {
    $data = json_decode((string) @file_get_contents($path . '/info.json'), true);
    return is_array($data) && is_file($path . '/original') ? $data : null;
}

if ($op === 'remove') {
    $ids = $permit['ids'] ?? null;
    if (!is_array($ids) || count($ids) < 1 || count($ids) > MAX_PHOTOS) response(400, ['error' => 'Selección inválida.']);
    foreach ($ids as $id) {
        if (!uuid($id)) response(400, ['error' => 'Selección inválida.']);
    }
    $lock = @fopen($directory . '/.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) response(503, ['error' => 'El almacenamiento está ocupado.']);
    $trash = $directory . '/.deleted';
    if (!is_dir($trash) && !@mkdir($trash, 0700)) response(503, ['error' => 'No se pudo preparar la eliminación.']);
    $removed = [];
    foreach (array_unique($ids) as $id) {
        $source = $directory . '/' . $id;
        $target = $trash . '/' . $id;
        if (photoInfo($target) || (photoInfo($source) && @rename($source, $target))) $removed[] = $id;
    }
    flock($lock, LOCK_UN);
    fclose($lock);
    response(200, ['removed' => $removed]);
}

if ($op === 'list') {
    $photos = [];
    foreach (glob($directory . '/*', GLOB_ONLYDIR) ?: [] as $folder) {
        if (!uuid(basename($folder))) continue;
        $photo = photoInfo($folder);
        if ($photo) $photos[] = $photo;
    }
    usort($photos, fn($a, $b) => strcmp($b['uploadedAt'], $a['uploadedAt']));
    response(200, ['photos' => $photos]);
}

$id = $permit['id'] ?? null;
if (!uuid($id)) response(400, ['error' => 'Identificador de foto inválido.']);
$destination = $directory . '/' . $id;
if ($op === 'read') {
    $photo = photoInfo($destination);
    if (!$photo) response(404, ['error' => 'Foto no encontrada.']);
    header('Content-Type: ' . $photo['type']);
    header('Content-Length: ' . $photo['size']);
    header('Content-Disposition: inline; filename="foto.' . FORMATS[$photo['type']] . '"');
    readfile($destination . '/original');
    exit;
}

$size = $permit['size'] ?? 0;
$type = $permit['type'] ?? '';
$name = $permit['name'] ?? '';
if (!is_int($size) || $size < 1 || $size > MAX_BYTES || !is_string($type) || !isset(FORMATS[$type]) ||
    !is_string($name) || $name === '' || strlen($name) > 240 || ($_SERVER['CONTENT_TYPE'] ?? '') !== $type) {
    response(400, ['error' => 'Formato o tamaño de foto inválido.']);
}

$staging = $directory . '/.incoming-' . bin2hex(random_bytes(16));
if (!@mkdir($staging, 0700)) response(503, ['error' => 'No pudimos preparar la subida.']);
register_shutdown_function(static function () use ($staging): void {
    if (!is_dir($staging)) return;
    @unlink($staging . '/original');
    @unlink($staging . '/info.json');
    @rmdir($staging);
});
$input = fopen('php://input', 'rb');
$output = @fopen($staging . '/original', 'xb');
if ($input === false || $output === false) response(503, ['error' => 'No pudimos guardar la foto.']);
$received = stream_copy_to_stream($input, $output, $size + 1);
fclose($input);
fclose($output);
$image = @getimagesize($staging . '/original');
$actualType = $image ? ($image['mime'] ?? '') : '';
if ($received !== $size || $actualType !== $type) response(422, ['error' => 'El archivo no coincide con el formato o tamaño de la foto.']);

$lock = @fopen($directory . '/.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX)) response(503, ['error' => 'El almacenamiento está ocupado.']);
if (is_dir($destination) || is_dir($directory . '/.deleted/' . $id)) response(409, ['error' => 'Este permiso de subida ya fue utilizado.']);
$count = 0;
foreach (glob($directory . '/*', GLOB_ONLYDIR) ?: [] as $folder) {
    if (uuid(basename($folder))) $count++;
}
if ($count >= MAX_PHOTOS) response(409, ['error' => 'Este álbum de prueba admite hasta 20 fotos.']);
$retained = glob($directory . '/.deleted/*', GLOB_ONLYDIR) ?: [];
if ($count + count($retained) >= 2 * MAX_PHOTOS) {
    response(409, ['error' => 'El almacenamiento de prueba está lleno. Se requiere revisar las fotos archivadas.']);
}
$photo = ['id' => $id, 'name' => $name, 'type' => $type, 'size' => $size, 'uploadedAt' => gmdate('c'), 'uploadedBy' => $permit['user'] ?? null];
if (@file_put_contents($staging . '/info.json', json_encode($photo, JSON_INVALID_UTF8_SUBSTITUTE)) === false ||
    !@rename($staging, $destination)) {
    response(503, ['error' => 'No pudimos guardar la foto.']);
}
flock($lock, LOCK_UN);
fclose($lock);
response(201, ['id' => $id]);
