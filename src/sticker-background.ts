type Point = { x: number; y: number };
type Brush = 'erase' | 'restore';
export type BrushStroke = { pixels: number[]; alpha: number[] };

function selectConnectedColor(image: ImageData, x: number, y: number, tolerance: number): Uint32Array {
  const { data, width, height } = image;
  const start = y * width + x;
  const offset = start * 4;
  if (data[offset + 3] === 0) return new Uint32Array(0);

  const red = data[offset];
  const green = data[offset + 1];
  const blue = data[offset + 2];
  const maxDifference = 255 * tolerance / 100;
  const visited = new Uint8Array(width * height);
  const selection = new Uint32Array(visited.length);
  let count = 0;

  function visit(pixel: number) {
    if (visited[pixel]) return;
    visited[pixel] = 1;
    const i = pixel * 4;
    if (data[i + 3] === 0
      || Math.abs(data[i] - red) > maxDifference
      || Math.abs(data[i + 1] - green) > maxDifference
      || Math.abs(data[i + 2] - blue) > maxDifference) return;
    selection[count++] = pixel;
  }

  visit(start);
  for (let index = 0; index < count; index++) {
    const pixel = selection[index];
    const column = pixel % width;
    if (column > 0) visit(pixel - 1);
    if (column < width - 1) visit(pixel + 1);
    if (pixel >= width) visit(pixel - width);
    if (pixel < selection.length - width) visit(pixel + width);
  }
  return selection.slice(0, count);
}

export class StickerBackground {
  private originalAlpha: Uint8Array;
  private history: { pixels: Uint32Array; alpha: Uint8Array }[] = [];

  constructor(readonly image: ImageData) {
    this.originalAlpha = Uint8Array.from({ length: image.width * image.height }, (_, pixel) => image.data[pixel * 4 + 3]);
  }

  get hasEdits() {
    return this.history.length > 0;
  }

  eraseColor({ x, y }: Point, tolerance: number) {
    if (x < 0 || x >= 1 || y < 0 || y >= 1) return false;
    const image = this.image;
    const pixels = selectConnectedColor(image, Math.floor(x * image.width), Math.floor(y * image.height), tolerance);
    if (!pixels.length) return false;

    const alpha = Uint8Array.from(pixels, pixel => {
      const offset = pixel * 4 + 3;
      const previous = image.data[offset];
      image.data[offset] = 0;
      return previous;
    });
    this.history.push({ pixels, alpha });
    return true;
  }

  paint(stroke: BrushStroke, from: Point, to: Point, radius: Point, brush: Brush) {
    const { width, height, data } = this.image;
    const x0 = from.x * width;
    const y0 = from.y * height;
    const x1 = to.x * width;
    const y1 = to.y * height;
    const rx = radius.x * width;
    const ry = radius.y * height;
    const left = Math.max(0, Math.floor(Math.min(x0, x1) - rx));
    const right = Math.min(width - 1, Math.ceil(Math.max(x0, x1) + rx));
    const top = Math.max(0, Math.floor(Math.min(y0, y1) - ry));
    const bottom = Math.min(height - 1, Math.ceil(Math.max(y0, y1) + ry));
    const dx = (x1 - x0) / rx;
    const dy = (y1 - y0) / ry;
    const length = dx * dx + dy * dy;
    const before = stroke.pixels.length;

    // Measure distance to the brush path in brush-radius units.
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const px = (x + .5 - x0) / rx;
        const py = (y + .5 - y0) / ry;
        const along = length ? Math.max(0, Math.min(1, (px * dx + py * dy) / length)) : 0;
        if ((px - along * dx) ** 2 + (py - along * dy) ** 2 > 1) continue;

        const pixel = y * width + x;
        const offset = pixel * 4 + 3;
        const alpha = brush === 'erase' ? 0 : this.originalAlpha[pixel];
        if (data[offset] === alpha) continue;
        stroke.pixels.push(pixel);
        stroke.alpha.push(data[offset]);
        data[offset] = alpha;
      }
    }
    return stroke.pixels.length > before;
  }

  commit(stroke: BrushStroke) {
    if (!stroke.pixels.length) return false;
    this.history.push({ pixels: Uint32Array.from(stroke.pixels), alpha: Uint8Array.from(stroke.alpha) });
    return true;
  }

  undo() {
    const edit = this.history.pop();
    if (!edit) return false;
    edit.pixels.forEach((pixel, index) => { this.image.data[pixel * 4 + 3] = edit.alpha[index]; });
    return true;
  }
}
