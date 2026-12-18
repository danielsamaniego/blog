<?php

declare(strict_types=1);
require __DIR__ . '/vault.php';

const STICKER_MARGIN = 8;
const RENDERED_STICKER_BYTES = 2 * 1024 * 1024;

function transparentCanvas(int $side): GdImage
{
    $canvas = imagecreatetruecolor($side, $side);
    imagealphablending($canvas, false);
    imagesavealpha($canvas, true);
    imagefill($canvas, 0, 0, imagecolorallocatealpha($canvas, 0, 0, 0, 127));
    return $canvas;
}

function hasStickerMargin(GdImage $image): bool
{
    for ($inset = 0; $inset < STICKER_MARGIN; $inset++) {
        $opposite = STICKER_SIDE - 1 - $inset;
        for ($offset = 0; $offset < STICKER_SIDE; $offset++) {
            if (imagecolorat($image, $offset, $inset) >> 24 !== 127
                || imagecolorat($image, $offset, $opposite) >> 24 !== 127
                || imagecolorat($image, $inset, $offset) >> 24 !== 127
                || imagecolorat($image, $opposite, $offset) >> 24 !== 127) {
                return false;
            }
        }
    }
    return true;
}

function optimizeSticker(GdImage $image): ?string
{
    imagepalettetotruecolor($image);
    imagesavealpha($image, true);
    $inner = STICKER_SIDE - 2 * STICKER_MARGIN;
    if (!hasStickerMargin($image)) {
        $inset = transparentCanvas(STICKER_SIDE);
        imagecopyresampled($inset, $image, STICKER_MARGIN, STICKER_MARGIN, 0, 0, $inner, $inner, STICKER_SIDE, STICKER_SIDE);
        $image = $inset;
    }

    // Sample the inner artwork at lower detail only if changing WebP quality is insufficient.
    foreach ([$inner, 384, 256, 192, 128, 64, 32] as $detail) {
        $candidate = $image;
        if ($detail < $inner) {
            $smaller = transparentCanvas($detail);
            imagecopyresampled($smaller, $image, 0, 0, STICKER_MARGIN, STICKER_MARGIN, $detail, $detail, $inner, $inner);
            $candidate = transparentCanvas(STICKER_SIDE);
            imagecopyresampled($candidate, $smaller, STICKER_MARGIN, STICKER_MARGIN, 0, 0, $inner, $inner, $detail, $detail);
        }

        foreach ([92, 80, 65, 50, 35, 20, 8] as $quality) {
            ob_start();
            $ok = imagewebp($candidate, null, $quality);
            $encoded = (string) ob_get_clean();
            if (!$ok || $encoded === '' || strlen($encoded) > STICKER_BYTES) {
                continue;
            }

            $info = @getimagesizefromstring($encoded);
            $decoded = $info && $info[0] === STICKER_SIDE && $info[1] === STICKER_SIDE && $info[2] === IMAGETYPE_WEBP
                ? @imagecreatefromstring($encoded)
                : false;
            return $decoded && hasStickerMargin($decoded) ? $encoded : null;
        }
    }
    return null;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    stopRequest(405, 'Método no permitido.');
}

$id = $_SERVER['HTTP_X_STICKER_ID'] ?? '';
$type = match ($_SERVER['CONTENT_TYPE'] ?? '') {
    'image/png' => IMAGETYPE_PNG,
    'image/webp' => IMAGETYPE_WEBP,
    default => null,
};
if (!validStickerId($id) || $type === null) {
    stopRequest(400, 'Solicitud de sticker no válida.');
}

[$vault] = privateVault();
if (!function_exists('gd_info') || empty(gd_info()['WebP Support'])) {
    stopRequest(503, 'El procesamiento de imágenes no está disponible.');
}

$input = file_get_contents('php://input', false, null, 0, RENDERED_STICKER_BYTES + 1);
if ($input === false || $input === '') {
    stopRequest(400, 'Falta la imagen.');
}
if (strlen($input) > RENDERED_STICKER_BYTES) {
    stopRequest(413, 'La imagen preparada supera los 2 MB.');
}

$dimensions = @getimagesizefromstring($input);
if (!$dimensions || $dimensions[0] !== STICKER_SIDE || $dimensions[1] !== STICKER_SIDE || $dimensions[2] !== $type) {
    stopRequest(422, 'Se necesita una imagen válida de 512 × 512 px.');
}
$image = @imagecreatefromstring($input);
if ($image === false) {
    stopRequest(422, 'Se necesita una imagen estática válida.');
}
unset($input);

$encoded = optimizeSticker($image);
if ($encoded === null) {
    stopRequest(422, 'No se pudo comprimir el sticker.');
}

try {
    $db = openArchive($vault);
    $save = $db->prepare('INSERT INTO stickers (id, created_at, image) VALUES (?, ?, ?) ON CONFLICT(id) DO NOTHING');
    $save->bindValue(1, $id, PDO::PARAM_STR);
    $save->bindValue(2, time(), PDO::PARAM_INT);
    $save->bindValue(3, $encoded, PDO::PARAM_LOB);
    $save->execute();
    if ($save->rowCount() === 0) {
        $check = $db->prepare('SELECT image FROM stickers WHERE id = ?');
        $check->execute([$id]);
        if ($check->fetchColumn() !== $encoded) {
            stopRequest(409, 'El identificador ya está en uso.');
        }
    }
} catch (Throwable $error) {
    error_log('Bitdemon stickers: ' . $error->getMessage());
    stopRequest(503, 'No se pudo guardar el sticker.');
}

sendSticker($encoded, 'sticker-bitdemon.webp');
