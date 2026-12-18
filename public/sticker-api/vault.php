<?php

declare(strict_types=1);

ini_set('display_errors', '0');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; style-src 'self'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");

const STICKER_BYTES = 100_000;
const STICKER_SIDE = 512;

function stopRequest(int $status, string $message): never
{
    http_response_code($status);
    header('Content-Type: text/plain; charset=utf-8');
    exit($message);
}

function isLocalPreview(): bool
{
    return PHP_SAPI === 'cli-server' && in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
}

function validStickerId(string $id): bool
{
    return preg_match('/\A[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\z/', $id) === 1;
}

function privateVault(): array
{
    if (empty($_SERVER['HTTPS']) || $_SERVER['HTTPS'] === 'off') {
        if (!isLocalPreview()) {
            stopRequest(403, 'HTTPS obligatorio.');
        }
    }

    $webRoot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
    if ($webRoot === false) {
        stopRequest(503, 'Archivo privado no disponible.');
    }
    $configuredPath = getenv('BITDEMON_STICKER_VAULT') ?: dirname($webRoot, 2) . '/bitdemon-sticker-vault';
    $vault = realpath($configuredPath);
    if ($vault === false || !is_dir($vault) || $vault === $webRoot
        || str_starts_with($vault, $webRoot . DIRECTORY_SEPARATOR)
        || str_starts_with($webRoot, $vault . DIRECTORY_SEPARATOR)
        || !is_writable($vault)) {
        stopRequest(503, 'Archivo privado no disponible.');
    }

    $hashFile = $vault . '/admin.hash';
    $passwordHash = is_readable($hashFile) ? trim((string) file_get_contents($hashFile)) : '';
    if (password_get_info($passwordHash)['algo'] === null) {
        stopRequest(503, 'Archivo privado no disponible.');
    }
    umask(0077);
    return [$vault, $passwordHash];
}

function openArchive(string $vault): PDO
{
    $db = new PDO('sqlite:' . $vault . '/stickers.sqlite', null, null, [PDO::ATTR_TIMEOUT => 5]);
    $db->exec('CREATE TABLE IF NOT EXISTS stickers (
        id TEXT PRIMARY KEY NOT NULL,
        created_at INTEGER NOT NULL,
        image BLOB NOT NULL
    )');
    $db->exec('CREATE INDEX IF NOT EXISTS stickers_created_at ON stickers (created_at DESC, id DESC)');
    return $db;
}

function sendSticker(string $image, ?string $downloadName = null): never
{
    header('Content-Type: image/webp');
    header('Content-Length: ' . strlen($image));
    if ($downloadName !== null) {
        header('Content-Disposition: attachment; filename="' . $downloadName . '"');
    }
    exit($image);
}

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    stopRequest(404, 'Página no encontrada.');
}
