<?php

declare(strict_types=1);
require __DIR__ . '/vault.php';

const ARCHIVE = '/sticker-api/archive.php';
const PAGE_SIZE = 24;

function escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

[$vault, $passwordHash] = privateVault();
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
session_name('bitdemon_stickers');
session_save_path($vault);
session_set_cookie_params([
    'path' => ARCHIVE,
    'secure' => !isLocalPreview(),
    'httponly' => true,
    'samesite' => 'Strict',
]);
session_cache_limiter('');
if (!session_start()) {
    stopRequest(503, 'No se pudo abrir la sesión.');
}

$_SESSION['csrf'] ??= bin2hex(random_bytes(32));
$csrf = $_SESSION['csrf'];
$authorized = ($_SESSION['password_hash'] ?? '') === $passwordHash && ($_SESSION['expires'] ?? 0) > time();
$message = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $token = $_POST['csrf'] ?? '';
    if (!is_string($token) || !hash_equals($csrf, $token)) {
        stopRequest(403, 'Solicitud no válida. Vuelve a abrir el archivo.');
    }
    if (($_POST['action'] ?? '') === 'logout') {
        $_SESSION = [];
        session_regenerate_id(true);
        header('Location: ' . ARCHIVE, true, 303);
        exit;
    }
    $password = $_POST['password'] ?? '';
    if (is_string($password) && strlen($password) <= 256 && password_verify($password, $passwordHash)) {
        session_regenerate_id(true);
        $_SESSION = ['password_hash' => $passwordHash, 'expires' => time() + 3600];
        header('Location: ' . ARCHIVE, true, 303);
        exit;
    }
    $message = 'La contraseña no es válida.';
    http_response_code(401);
} elseif ($_SERVER['REQUEST_METHOD'] !== 'GET' && $_SERVER['REQUEST_METHOD'] !== 'HEAD') {
    header('Allow: GET, HEAD, POST');
    stopRequest(405, 'Método no permitido.');
}
session_write_close();

$items = [];
$offsetPage = 1;
$hasNext = false;
$id = $_GET['id'] ?? null;
if (!$authorized && $id !== null) {
    stopRequest(403, 'Acceso privado.');
}

if ($authorized) {
    try {
        $db = openArchive($vault);
        if ($id !== null) {
            if (!is_string($id) || !validStickerId($id)) {
                stopRequest(404, 'Sticker no encontrado.');
            }
            $fetch = $db->prepare('SELECT image FROM stickers WHERE id = ?');
            $fetch->execute([$id]);
            $image = $fetch->fetchColumn();
            if ($image === false) {
                stopRequest(404, 'Sticker no encontrado.');
            }
            sendSticker($image, isset($_GET['download']) ? 'sticker-' . $id . '.webp' : null);
        }
        $offsetPage = filter_input(INPUT_GET, 'page', FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => intdiv(PHP_INT_MAX, PAGE_SIZE)]]) ?: 1;
        $list = $db->prepare('SELECT id, created_at FROM stickers ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?');
        $list->bindValue(1, PAGE_SIZE + 1, PDO::PARAM_INT);
        $list->bindValue(2, ($offsetPage - 1) * PAGE_SIZE, PDO::PARAM_INT);
        $list->execute();
        $items = $list->fetchAll(PDO::FETCH_ASSOC);
        $hasNext = count($items) > PAGE_SIZE;
        if ($hasNext) {
            array_pop($items);
        }
    } catch (Throwable $error) {
        error_log('Bitdemon stickers: ' . $error->getMessage());
        stopRequest(503, 'Archivo privado no disponible.');
    }
}
header('Content-Type: text/html; charset=utf-8');
?>
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Archivo privado de stickers · Bitdemon</title>
  <link rel="stylesheet" href="/sticker-api/archive.css">
  <link rel="icon" href="/favicon.png" type="image/png">
</head>
<body>
  <main>
    <header>
      <a href="/stickers-whatsapp/">← Bitdemon</a>
      <?php if ($authorized): ?>
        <form method="post">
          <input type="hidden" name="csrf" value="<?= escape($csrf) ?>">
          <input type="hidden" name="action" value="logout">
          <button class="secondary" type="submit">Cerrar sesión</button>
        </form>
      <?php endif; ?>
    </header>
    <h1>Archivo privado de stickers</h1>
    <?php if (!$authorized): ?>
      <form method="post" class="login">
        <input type="hidden" name="csrf" value="<?= escape($csrf) ?>">
        <label for="password">Contraseña de administrador</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required>
        <?php if ($message): ?><p role="alert"><?= escape($message) ?></p><?php endif; ?>
        <button type="submit">Entrar</button>
      </form>
    <?php else: ?>
      <?php if (!$items): ?><p>Esta página del archivo está vacía.</p><?php endif; ?>
      <ul class="archive">
        <?php foreach ($items as $item): ?>
          <?php
          $imageUrl = ARCHIVE . '?id=' . $item['id'];
          $created = (int) $item['created_at'];
          ?>
          <li>
            <img src="<?= escape($imageUrl) ?>" width="512" height="512" loading="lazy" alt="Sticker guardado">
            <div>
              <time datetime="<?= gmdate('c', $created) ?>"><?= gmdate('d/m/Y H:i', $created) ?> UTC</time>
              <a href="<?= escape($imageUrl . '&download=1') ?>">Descargar</a>
            </div>
          </li>
        <?php endforeach; ?>
      </ul>
      <?php if ($offsetPage > 1 || $hasNext): ?>
        <nav aria-label="Páginas del archivo">
          <?php if ($offsetPage > 1): ?><a href="?page=<?= $offsetPage - 1 ?>">← Anterior</a><?php endif; ?>
          <?php if ($hasNext): ?><a href="?page=<?= $offsetPage + 1 ?>">Siguiente →</a><?php endif; ?>
        </nav>
      <?php endif; ?>
    <?php endif; ?>
  </main>
</body>
</html>
