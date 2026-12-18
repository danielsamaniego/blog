import { StickerBackground, type BrushStroke } from './sticker-background';

type BackgroundTool = 'wand' | 'erase' | 'restore';
type Brush = Exclude<BackgroundTool, 'wand'>;

const t = (es: string, en: string) => document.documentElement.lang === 'es' ? es : en;
const form = document.querySelector<HTMLFormElement>('#sticker-form')!;
const canvas = document.querySelector<HTMLCanvasElement>('#sticker-canvas')!;
const sample = document.querySelector<HTMLImageElement>('#sticker-sample')!;
const fileInput = document.querySelector<HTMLInputElement>('#sticker-file')!;
const dropArea = document.querySelector<HTMLElement>('#sticker-drop')!;
const caption = document.querySelector<HTMLInputElement>('#sticker-text')!;
const scale = document.querySelector<HTMLInputElement>('#sticker-scale')!;
const scaleValue = document.querySelector<HTMLOutputElement>('#sticker-scale-value')!;
const outline = document.querySelector<HTMLInputElement>('#sticker-outline')!;
const consent = document.querySelector<HTMLInputElement>('#sticker-consent')!;
const rotate = document.querySelector<HTMLButtonElement>('#sticker-rotate')!;
const reset = document.querySelector<HTMLButtonElement>('#sticker-reset')!;
const download = document.querySelector<HTMLButtonElement>('#sticker-download')!;
const stickerStatus = document.querySelector<HTMLParagraphElement>('#sticker-status')!;
const sourceName = document.querySelector<HTMLElement>('#sticker-source')!;
const fileStatus = document.querySelector<HTMLParagraphElement>('#sticker-file-status')!;
const backgroundTools = {
  wand: document.querySelector<HTMLButtonElement>('#sticker-wand')!,
  erase: document.querySelector<HTMLButtonElement>('#sticker-erase')!,
  restore: document.querySelector<HTMLButtonElement>('#sticker-restore')!,
};
const backgroundHelp = document.querySelector<HTMLParagraphElement>('#sticker-background-help')!;
const defaultBackgroundHelp = backgroundHelp.textContent!;
const toolHelp = {
  wand: t('Toca un color para borrar las zonas del mismo tono que estén conectadas.', 'Select a color to remove adjacent areas of a similar shade.'),
  erase: t('Pinta sobre las partes que quieres borrar.', 'Brush over the parts you want to erase.'),
  restore: t('Pinta sobre las partes que quieres recuperar.', 'Brush over the parts you want to restore.'),
};
const backgroundStatus = document.querySelector<HTMLParagraphElement>('#sticker-background-status')!;
const backgroundCursor = document.querySelector<HTMLElement>('#sticker-background-cursor')!;
const toleranceControl = document.querySelector<HTMLElement>('#sticker-tolerance-control')!;
const tolerance = document.querySelector<HTMLInputElement>('#sticker-tolerance')!;
const toleranceValue = document.querySelector<HTMLOutputElement>('#sticker-tolerance-value')!;
const brushControl = document.querySelector<HTMLElement>('#sticker-brush-control')!;
const brushSize = document.querySelector<HTMLInputElement>('#sticker-brush-size')!;
const brushValue = document.querySelector<HTMLOutputElement>('#sticker-brush-value')!;
const undoBackground = document.querySelector<HTMLButtonElement>('#sticker-undo-background')!;
const sampleName = sourceName.textContent!;

const context = canvas.getContext('2d')!;
const artwork = document.createElement('canvas');
artwork.width = artwork.height = canvas.width;
const artworkContext = artwork.getContext('2d')!;
const halo = artwork.cloneNode() as HTMLCanvasElement;
const haloContext = halo.getContext('2d')!;
const cutout = document.createElement('canvas');
const cutoutContext = cutout.getContext('2d', { willReadFrequently: true })!;
const size = canvas.width;
const margin = 8;
const maxStickerBytes = 100_000;

let source: HTMLImageElement | undefined;
let turns = 0;
let loadId = 0;
let loading = true;
let saving = false;
let pending: { id: string; image: Blob } | undefined;
let backgroundTool: BackgroundTool | null = null;
let cursor = new DOMPoint(size / 2, size / 2);
let sourceCoordinates: DOMMatrix;
let background: StickerBackground | undefined;
let stroke: { pointerId: number; last: DOMPoint; brush: Brush; edit: BrushStroke } | undefined;

function announce(message = '', error = false) {
  stickerStatus.textContent = message;
  stickerStatus.classList.toggle('error', error);
}

function announceFile(message = '', error = false) {
  fileStatus.textContent = message;
  fileStatus.classList.toggle('error', error);
}

function showSource(name: string) {
  sourceName.textContent = name;
  sourceName.title = name;
}

function updateControls() {
  for (const control of [fileInput, caption, scale, outline, consent, reset]) {
    control.disabled = saving;
  }
  const ready = !saving && !loading && !!source;
  download.disabled = rotate.disabled = tolerance.disabled = brushSize.disabled = !ready;
  for (const button of Object.values(backgroundTools)) button.disabled = !ready;
  undoBackground.disabled = !ready || !background?.hasEdits;
  const activeTool = ready ? backgroundTool : null;
  canvas.tabIndex = activeTool ? 0 : -1;
  canvas.setAttribute('role', activeTool ? 'application' : 'img');
  if (activeTool) {
    canvas.dataset.backgroundTool = activeTool;
    canvas.setAttribute('aria-describedby', 'sticker-background-help sticker-keyboard-help');
  } else {
    delete canvas.dataset.backgroundTool;
    canvas.removeAttribute('aria-describedby');
  }
  backgroundCursor.hidden = !activeTool;
}

function moveBackgroundCursor(x: number, y: number) {
  cursor = new DOMPoint(Math.min(size - 1, Math.max(0, x)), Math.min(size - 1, Math.max(0, y)));
  backgroundCursor.style.left = 100 * cursor.x / size + '%';
  backgroundCursor.style.top = 100 * cursor.y / size + '%';
}

function updateBrushSize() {
  brushValue.value = brushSize.value + ' px';
  backgroundCursor.style.setProperty('--brush-size', 100 * brushSize.valueAsNumber / size + '%');
}

function setBackgroundTool(tool: BackgroundTool | null) {
  finishBrush();
  if (!backgroundTool && tool) moveBackgroundCursor(size / 2, size / 2);
  backgroundTool = tool;
  for (const [name, button] of Object.entries(backgroundTools)) {
    button.setAttribute('aria-pressed', String(name === tool));
  }
  toleranceControl.hidden = tool !== 'wand';
  brushControl.hidden = !tool || tool === 'wand';
  backgroundHelp.textContent = tool ? toolHelp[tool] : defaultBackgroundHelp;
  backgroundStatus.textContent = '';
  updateControls();
}

function clearCutout() {
  background = undefined;
  backgroundStatus.textContent = '';
  moveBackgroundCursor(size / 2, size / 2);
}

function readCutout(image: HTMLImageElement) {
  const fit = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
  cutout.width = Math.max(1, Math.round(image.naturalWidth * fit));
  cutout.height = Math.max(1, Math.round(image.naturalHeight * fit));
  cutoutContext.drawImage(image, 0, 0, cutout.width, cutout.height);
  return new StickerBackground(cutoutContext.getImageData(0, 0, cutout.width, cutout.height));
}

function renderCutout() {
  if (background) cutoutContext.putImageData(background.image, 0, 0);
  updateSticker();
}

function removeBackground(point: DOMPoint) {
  if (!source) return;
  const mask = background ??= readCutout(source);
  if (!mask.eraseColor(point.matrixTransform(sourceCoordinates), tolerance.valueAsNumber)) {
    backgroundStatus.textContent = t('Elige un color visible de la imagen.', 'Select a visible color in the image.');
    return;
  }
  backgroundStatus.textContent = t('Fondo quitado.', 'Background removed.');
  renderCutout();
  updateControls();
}

function paintBrush(edit: BrushStroke, from: DOMPoint, to: DOMPoint, brush: Brush) {
  if (!source) return false;
  const mask = background ??= readCutout(source);
  const radius = brushSize.valueAsNumber / 2;
  const transform = sourceCoordinates;
  return mask.paint(edit, from.matrixTransform(transform), to.matrixTransform(transform), {
    x: radius * Math.hypot(transform.a, transform.c),
    y: radius * Math.hypot(transform.b, transform.d),
  }, brush);
}

function commitBrush(edit: BrushStroke, brush: Brush) {
  if (!background?.commit(edit)) return;
  backgroundStatus.textContent = brush === 'restore'
    ? t('Área recuperada.', 'Area restored.')
    : t('Área borrada.', 'Area erased.');
  updateControls();
}

function finishBrush() {
  if (!stroke) return;
  const { edit, brush } = stroke;
  stroke = undefined;
  delete canvas.dataset.drawing;
  commitBrush(edit, brush);
}

function undoBackgroundEdit() {
  finishBrush();
  if (!background?.undo()) return;
  backgroundStatus.textContent = t('Cambio deshecho.', 'Change undone.');
  renderCutout();
  updateControls();
}

function render() {
  scaleValue.value = scale.value + '%';
  if (!source) return;

  const text = caption.value.trim();
  const horizontal = turns % 2 === 0;
  const imageWidth = horizontal ? source.naturalWidth : source.naturalHeight;
  const imageHeight = horizontal ? source.naturalHeight : source.naturalWidth;
  const height = text ? 326 : 400;
  const fit = Math.min(400 / imageWidth, height / imageHeight) * scale.valueAsNumber / 100;
  const width = source.naturalWidth * fit;
  const scaledHeight = source.naturalHeight * fit;

  artworkContext.clearRect(0, 0, size, size);
  artworkContext.save();
  artworkContext.translate(size / 2, text ? 212 : size / 2);
  artworkContext.rotate(turns * Math.PI / 2);
  sourceCoordinates = artworkContext.getTransform().scale(width, scaledHeight).translate(-.5, -.5).inverse();
  artworkContext.imageSmoothingEnabled = source !== sample;
  const edited = background?.hasEdits || stroke?.edit.pixels.length;
  artworkContext.drawImage(edited ? cutout : source, -width / 2, -scaledHeight / 2, width, scaledHeight);
  artworkContext.restore();

  context.clearRect(0, 0, size, size);
  if (outline.checked) {
    haloContext.clearRect(0, 0, size, size);
    haloContext.drawImage(artwork, 0, 0);
    haloContext.globalCompositeOperation = 'source-in';
    haloContext.fillStyle = '#fff';
    haloContext.fillRect(0, 0, size, size);
    haloContext.globalCompositeOperation = 'source-over';
    for (let direction = 0; direction < 12; direction++) {
      const angle = direction * Math.PI / 6;
      context.drawImage(halo, Math.cos(angle) * 8, Math.sin(angle) * 8);
    }
  }
  context.drawImage(artwork, 0, 0);

  if (text) {
    context.font = '900 68px system-ui, sans-serif';
    const fontSize = Math.max(25, Math.min(68, 440 * 68 / context.measureText(text).width));
    context.font = '900 ' + fontSize + 'px system-ui, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.lineJoin = 'round';
    context.lineWidth = Math.max(4, fontSize * .13);
    context.strokeStyle = '#111711';
    context.fillStyle = '#fff';
    context.strokeText(text, size / 2, 446, 440);
    context.fillText(text, size / 2, 446, 440);
  }
  sample.hidden = true;
  canvas.hidden = false;
}

function showSample() {
  const request = ++loadId;
  loading = true;
  updateControls();
  sample.decode().then(() => {
    if (request !== loadId) return;
    source = sample;
    showSource(sampleName);
    render();
  }).catch(() => {
    if (request === loadId) announceFile(t('Abre una imagen para empezar.', 'Open an image to get started.'), true);
  }).finally(() => {
    if (request !== loadId) return;
    loading = false;
    updateControls();
  });
}

async function loadImage(file: File) {
  if (saving) return;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 16 * 1024 * 1024) {
    announceFile(t('Elige un archivo PNG, JPG o WebP de hasta 16 MB.', 'Choose a PNG, JPG, or WebP file up to 16 MB.'), true);
    return;
  }
  finishBrush();
  const request = ++loadId;
  loading = true;
  announceFile(t('Abriendo imagen…', 'Opening image…'));
  updateControls();

  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    if (request !== loadId) return;
    source = image;
    turns = 0;
    clearCutout();
    showSource(file.name);
    announceFile();
    updateSticker();
  } catch {
    if (request === loadId) announceFile(t('No se pudo abrir la imagen. Prueba con otro archivo.', 'The image could not be opened. Try another file.'), true);
  } finally {
    URL.revokeObjectURL(url);
    if (request === loadId) {
      loading = false;
      updateControls();
    }
  }
}

function updateSticker() {
  pending = undefined;
  announce();
  render();
}

async function renderStickerFile() {
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob || blob.type !== 'image/png') {
    throw new Error(t('No se pudo crear el sticker.', 'The sticker could not be created.'));
  }
  return blob;
}

async function isDownloadableSticker(blob: Blob) {
  if (blob.type !== 'image/webp' || blob.size < 21 || blob.size > maxStickerBytes) return false;
  const header = new Uint8Array(await blob.slice(0, 21).arrayBuffer());
  const signature = String.fromCharCode(...header);
  const chunk = signature.slice(12, 16);
  const extendedStatic = chunk === 'VP8X' && (header[20] & 0x02) === 0;
  if (signature.slice(0, 4) !== 'RIFF' || signature.slice(8, 12) !== 'WEBP'
    || new DataView(header.buffer).getUint32(4, true) + 8 !== blob.size
    || !(chunk === 'VP8 ' || chunk === 'VP8L' || extendedStatic)) return false;

  const image = new Image();
  const url = URL.createObjectURL(blob);
  try {
    image.src = url;
    await image.decode();
    if (image.naturalWidth !== size || image.naturalHeight !== size) return false;

    const check = document.createElement('canvas');
    check.width = check.height = size;
    const pixels = check.getContext('2d', { willReadFrequently: true })!;
    pixels.drawImage(image, 0, 0);
    const edges = [
      [0, 0, size, margin],
      [0, size - margin, size, margin],
      [0, margin, margin, size - 2 * margin],
      [size - margin, margin, margin, size - 2 * margin],
    ];
    return edges.every(([x, y, width, height]) => {
      const { data } = pixels.getImageData(x, y, width, height);
      for (let index = 3; index < data.length; index += 4) {
        if (data[index] !== 0) return false;
      }
      return true;
    });
  } catch {
    return false;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function saveDownload(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sticker-bitdemon.webp';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (file) void loadImage(file);
  fileInput.value = '';
});

dropArea.addEventListener('dragover', event => {
  if (!event.dataTransfer?.types.includes('Files')) return;
  event.preventDefault();
  if (!saving) dropArea.classList.add('dragging');
});
dropArea.addEventListener('dragleave', event => {
  if (!(event.relatedTarget instanceof Node) || !dropArea.contains(event.relatedTarget)) dropArea.classList.remove('dragging');
});
dropArea.addEventListener('drop', event => {
  dropArea.classList.remove('dragging');
  const file = event.dataTransfer?.files[0];
  if (!file) return;
  event.preventDefault();
  void loadImage(file);
});

for (const input of [caption, scale, outline]) {
  input.addEventListener('input', () => {
    finishBrush();
    updateSticker();
  });
}
function onBackgroundAction(button: HTMLButtonElement, action: () => void) {
  button.addEventListener('click', action);
  let start: Touch | undefined;
  button.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.changedTouches[0] : undefined;
  }, { passive: true });
  button.addEventListener('touchmove', event => {
    const touch = Array.from(event.changedTouches).find(touch => touch.identifier === start?.identifier);
    if (start && touch && Math.hypot(touch.clientX - start.clientX, touch.clientY - start.clientY) > 10) start = undefined;
  }, { passive: true });
  button.addEventListener('touchcancel', () => { start = undefined; });
  button.addEventListener('touchend', event => {
    const touch = Array.from(event.changedTouches).find(touch => touch.identifier === start?.identifier);
    start = undefined;
    if (!touch || button.disabled || document.elementFromPoint(touch.clientX, touch.clientY)?.closest('button') !== button) return;
    event.preventDefault();
    action();
  }, { passive: false });
}

for (const tool of ['wand', 'erase', 'restore'] as const) {
  onBackgroundAction(backgroundTools[tool], () => setBackgroundTool(backgroundTool === tool ? null : tool));
}
tolerance.addEventListener('input', () => { toleranceValue.value = tolerance.value + '%'; });
brushSize.addEventListener('input', () => {
  finishBrush();
  updateBrushSize();
});
onBackgroundAction(undoBackground, undoBackgroundEdit);

function canvasPoint(event: MouseEvent) {
  const rect = canvas.getBoundingClientRect();
  return new DOMPoint(size * (event.clientX - rect.left) / rect.width, size * (event.clientY - rect.top) / rect.height);
}

canvas.addEventListener('click', event => {
  if (canvas.dataset.backgroundTool !== 'wand') return;
  const point = canvasPoint(event);
  moveBackgroundCursor(point.x, point.y);
  removeBackground(point);
});
canvas.addEventListener('pointerdown', event => {
  const tool = backgroundTool;
  if (!tool || tool === 'wand' || backgroundTools[tool].disabled || stroke || !event.isPrimary || event.button !== 0) return;
  const point = canvasPoint(event);
  const edit: BrushStroke = { pixels: [], alpha: [] };
  stroke = { pointerId: event.pointerId, last: point, brush: tool, edit };
  canvas.setPointerCapture(event.pointerId);
  canvas.dataset.drawing = 'true';
  moveBackgroundCursor(point.x, point.y);
  if (paintBrush(edit, point, point, tool)) renderCutout();
});

function moveBrush(event: PointerEvent) {
  const point = canvasPoint(event);
  moveBackgroundCursor(point.x, point.y);
  if (!stroke || stroke.pointerId !== event.pointerId) return;
  if (paintBrush(stroke.edit, stroke.last, point, stroke.brush)) renderCutout();
  stroke.last = point;
}

canvas.addEventListener('pointermove', event => {
  const tool = canvas.dataset.backgroundTool;
  if (tool === 'erase' || tool === 'restore') moveBrush(event);
});
canvas.addEventListener('pointerup', event => {
  if (stroke?.pointerId !== event.pointerId) return;
  moveBrush(event);
  finishBrush();
});
for (const type of ['pointercancel', 'lostpointercapture'] as const) {
  canvas.addEventListener(type, event => {
    if (stroke?.pointerId === event.pointerId) finishBrush();
  });
}

const arrowMoves = new Map([
  ['ArrowLeft', [-1, 0]], ['ArrowRight', [1, 0]], ['ArrowUp', [0, -1]], ['ArrowDown', [0, 1]],
]);
canvas.addEventListener('keydown', event => {
  const tool = backgroundTool;
  if (!tool || backgroundTools[tool].disabled || stroke) return;
  const move = arrowMoves.get(event.key);
  if (move) {
    event.preventDefault();
    const step = event.shiftKey ? 2 : 16;
    moveBackgroundCursor(cursor.x + move[0] * step, cursor.y + move[1] * step);
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (tool === 'wand') {
      removeBackground(cursor);
    } else {
      const edit: BrushStroke = { pixels: [], alpha: [] };
      if (paintBrush(edit, cursor, cursor, tool)) {
        commitBrush(edit, tool);
        renderCutout();
      }
    }
  } else if (event.key === 'Escape') {
    setBackgroundTool(null);
    backgroundTools[tool].focus();
  }
});
onBackgroundAction(rotate, () => {
  finishBrush();
  turns = (turns + 1) % 4;
  updateSticker();
});
onBackgroundAction(reset, () => {
  caption.value = '';
  scale.value = '100';
  outline.checked = true;
  tolerance.value = tolerance.defaultValue;
  toleranceValue.value = tolerance.value + '%';
  brushSize.value = brushSize.defaultValue;
  updateBrushSize();
  turns = 0;
  setBackgroundTool(null);
  source = undefined;
  clearCutout();
  pending = undefined;
  announce();
  announceFile();
  showSample();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (saving || loading || !source || !consent.checked) return;
  finishBrush();
  saving = true;
  updateControls();
  announce(t('Optimizando sticker…', 'Optimizing sticker…'));
  try {
    try {
      pending ??= { image: await renderStickerFile(), id: crypto.randomUUID() };
    } catch (error) {
      announce(error instanceof Error ? error.message : t('No se pudo crear el sticker.', 'The sticker could not be created.'), true);
      return;
    }
    const response = await fetch('/sticker-api/save.php', {
      method: 'POST',
      headers: { 'Content-Type': pending.image.type, 'X-Sticker-Id': pending.id },
      body: pending.image,
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok && response.status !== 422) throw new Error();
    const sticker = await response.blob();
    if (!response.ok || !await isDownloadableSticker(sticker)) {
      announce(t('No se pudo obtener un sticker compatible con WhatsApp.', 'A WhatsApp-compatible sticker could not be created.'), true);
      return;
    }
    saveDownload(sticker);
    pending = undefined;
    announce(t('Sticker guardado. Tu descarga ha comenzado.', 'Sticker saved. Your download has started.'));
  } catch {
    announce(t('No se pudo guardar el sticker. Inténtalo de nuevo en un momento.', 'The sticker could not be saved. Try again in a moment.'), true);
  } finally {
    saving = false;
    updateControls();
  }
});

updateBrushSize();
showSample();
