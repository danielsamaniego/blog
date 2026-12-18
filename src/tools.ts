import { parseTree, getNodePath, type Node as JsonNode, type ParseError } from 'jsonc-parser';

const t = (es: string, en: string) => document.documentElement.lang === 'es' ? es : en;
const byId = (id: string) => document.getElementById(id)!;

// Keep bookmarks from the original tab navigation working.
const legacyTool = location.hash.slice(1);
if (['json', 'base64', 'url', 'text'].includes(legacyTool) && byId('timestamp')) {
  location.replace(new URL(legacyTool + '/', location.href));
}

function cleanText(value: string, action: string) {
  const lines = value.split(/\r\n?|\n/);
  switch (action) {
    case 'trim': return lines.map(line => line.trim()).join('\n');
    case 'single': return value.trim().replace(/\s+/gu, ' ');
    case 'blank': return lines.filter(line => line.trim()).join('\n');
    case 'unique': return [...new Set(lines)].join('\n');
    case 'upper': return value.toLocaleUpperCase(document.documentElement.lang);
    case 'lower': return value.toLocaleLowerCase(document.documentElement.lang);
    default: return lines.map(line => line.trim().replace(/\s+/gu, ' ')).join('\n');
  }
}

let feedbackTimer: number;
async function copy(value: string) {
  const feedback = byId('feedback');
  clearTimeout(feedbackTimer);
  try {
    await navigator.clipboard.writeText(value);
    feedback.textContent = t('Copiado', 'Copied');
  } catch {
    feedback.textContent = t('Permite el acceso al portapapeles.', 'Allow clipboard access.');
  }
  feedbackTimer = window.setTimeout(() => feedback.textContent = '', 1800);
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
  button.onclick = () => {
    const target = byId(button.dataset.copy!);
    const value = target instanceof HTMLTextAreaElement ? target.value : target.textContent;
    if (value) copy(value);
  };
}

if (byId('timestamp')) {
  const timestamp = byId('timestamp') as HTMLInputElement;
  const dateInput = byId('date') as HTMLInputElement;
  const unit = byId('unit') as HTMLSelectElement;
  const zone = byId('zone') as HTMLSelectElement;
  const status = byId('epoch-status');
  const localFormatter = new Intl.DateTimeFormat(document.documentElement.lang, {
    dateStyle: 'full', timeStyle: 'long',
  });

  function tick() {
    const now = new Date();
    byId('now').textContent = String(Math.floor(now.getTime() / 1000));
    byId('utc').textContent = now.toISOString().slice(0, 19).replace('T', ' ') + ' UTC';
  }
  tick();
  setInterval(tick, 1000);

  function convertTime(source: 'timestamp' | 'date' | 'now') {
    const raw = timestamp.value.trim();
    const autoMillis = /^-?\d{12,}$/.test(raw);
    let inMillis = unit.value === 'ms' || (unit.value === 'auto' && autoMillis);
    let ms: number;
    if (source === 'date') {
      ms = zone.value === 'utc' ? dateInput.valueAsNumber : new Date(dateInput.value).getTime();
    } else if (source === 'now') {
      ms = Date.now();
    } else {
      const valid = inMillis ? /^-?\d+$/.test(raw) : /^-?\d+(\.\d{1,3})?$/.test(raw);
      ms = valid ? Math.round(Number(raw) * (inMillis ? 1 : 1000)) : NaN;
    }
    const date = new Date(ms);
    const invalid = isNaN(date.getTime());
    status.classList.toggle('error', invalid);
    if (invalid) {
      if (source === 'date') timestamp.value = '';
      else dateInput.value = '';
      for (const id of ['seconds', 'millis', 'iso', 'local']) byId(id).textContent = '';
      status.textContent = t('Introduce una fecha o marca de tiempo válida.', 'Enter a valid date or timestamp.');
      return;
    }

    if (source !== 'timestamp') {
      if (unit.value === 'auto') inMillis = Math.abs(ms) >= 1e11;
      timestamp.value = String(inMillis ? ms : ms / 1000);
    }
    const iso = date.toISOString();
    if (source !== 'date') {
      const offset = zone.value === 'utc' ? 0 : date.getTimezoneOffset() * 60000;
      const wallTime = new Date(ms - offset);
      dateInput.value = isNaN(wallTime.getTime()) ? '' : wallTime.toISOString().slice(0, -1);
    }
    status.textContent = inMillis ? t('Unidad · milisegundos', 'Unit · milliseconds') : t('Unidad · segundos', 'Unit · seconds');
    byId('seconds').textContent = String(ms / 1000);
    byId('millis').textContent = String(ms);
    byId('iso').textContent = iso;
    byId('local').textContent = localFormatter.format(date);
  }
  timestamp.oninput = unit.onchange = zone.onchange = () => convertTime('timestamp');
  dateInput.oninput = () => convertTime('date');
  byId('reset-time').onclick = () => convertTime('now');
  convertTime('now');
}

function jsonTree(node: JsonNode, source: string, name = '$'): HTMLElement {
  const row = document.createElement('div');
  const path = document.createElement('button');
  path.textContent = name;
  path.title = t('Copiar ruta', 'Copy path');
  path.onclick = () => copy('$' + getNodePath(node).map(key => '[' + JSON.stringify(key) + ']').join(''));
  if (!node.children) {
    row.append(path, ' ', source.slice(node.offset, node.offset + node.length));
    return row;
  }
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.append(path, ' ', node.type === 'array' ? '[' + node.children.length + ']' : '{' + node.children.length + '}');
  details.append(summary);
  details.ontoggle = () => {
    if (!details.open || details.childElementCount > 1) return;
    node.children!.forEach((child, index) => {
      if (child.type === 'property') {
        const [key, value] = child.children!;
        details.append(jsonTree(value, source, JSON.stringify(key.value)));
      } else details.append(jsonTree(child, source, String(index)));
    });
  };
  details.open = !node.parent;
  return details;
}

// Preserve numeric precision, escapes, duplicate keys and original key order.
function printJson(node: JsonNode, source: string, indent: string, level = 0): string {
  const children = node.children;
  if (!children?.length) return source.slice(node.offset, node.offset + node.length);
  if (node.type === 'property') {
    return children.map(child => printJson(child, source, indent, level)).join(indent ? ': ' : ':');
  }
  const [open, close] = node.type === 'array' ? '[]' : '{}';
  const pad = indent ? '\n' + indent.repeat(level) : '';
  const next = pad + indent;
  const items = children.map(child => printJson(child, source, indent, level + 1));
  return open + next + items.join(',' + next) + pad + close;
}

function encodeBytes(bytes: Uint8Array, urlSafe: boolean) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  const encoded = btoa(binary);
  return urlSafe ? encoded.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') : encoded;
}

function inspectUrl(value: string, explorer: HTMLElement, output: HTMLTextAreaElement) {
  const url = new URL(value);
  const params = Array.from(url.searchParams);
  explorer.append(url.origin + url.pathname);
  params.forEach(([key, val], index) => {
    const label = document.createElement('label');
    const field = document.createElement('input');
    field.type = 'text';
    field.value = val;
    field.oninput = () => {
      params[index][1] = field.value;
      url.search = new URLSearchParams(params).toString();
      output.value = url.href;
    };
    label.append(key, field);
    explorer.append(label);
  });
  output.value = url.href;
}

for (const section of document.querySelectorAll<HTMLElement>('[data-tool]:not([data-tool=epoch])')) {
  const id = section.dataset.tool!;
  const input = section.querySelector('textarea')!;
  const output = section.querySelector<HTMLTextAreaElement>('textarea[readonly]')!;
  const mode = section.querySelector('select')!;
  const indent = section.querySelector<HTMLSelectElement>('.indent');
  const message = section.querySelector<HTMLElement>('[role=status]')!;
  const explorer = section.querySelector<HTMLElement>('.explorer')!;
  const copyButton = section.querySelector<HTMLButtonElement>('[data-copy]')!;
  const download = section.querySelector<HTMLButtonElement>('.download');
  const fileInput = section.querySelector<HTMLInputElement>('input[type=file]');
  let fileBytes: Uint8Array | undefined;
  let fileRequest = 0;

  function update() {
    const value = input.value;
    const action = mode.value;
    message.textContent = '';
    message.classList.remove('error');
    explorer.replaceChildren();
    explorer.hidden = true;
    output.hidden = false;
    output.value = '';
    copyButton.hidden = false;
    if (indent) indent.hidden = action !== 'format';
    if (download) download.hidden = true;
    if (!value && !fileBytes) return;
    try {
      if (id === 'text') {
        output.value = cleanText(value, action);
      } else if (action === 'stringify') {
        output.value = JSON.stringify(value);
      } else if (id === 'json') {
        const errors: ParseError[] = [];
        const root = parseTree(value, errors, { disallowComments: true });
        if (!root || errors.length) {
          const lines = value.slice(0, errors[0]?.offset ?? value.length).split(/\r\n?|\n/);
          throw new Error(t('JSON inválido · línea ', 'Invalid JSON · line ') + lines.length +
            t(', columna ', ', column ') + (lines.at(-1)!.length + 1));
        }
        const parsed = JSON.parse(value);
        message.textContent = t('JSON válido', 'Valid JSON');
        if (action === 'parse') {
          output.value = typeof parsed === 'string' ? parsed : printJson(root, value, '  ');
        } else if (action === 'tree') {
          explorer.hidden = false;
          output.hidden = copyButton.hidden = true;
          explorer.append(jsonTree(root, value));
          message.textContent += t(' · Pulsa una clave para copiar su ruta.', ' · Click a key to copy its path.');
        } else {
          const spacing = indent!.value === 'tab' ? '\t' : ' '.repeat(Number(indent!.value));
          output.value = printJson(root, value, action === 'minify' ? '' : spacing);
        }
      } else if (id === 'url') {
        if (action === 'inspect') {
          inspectUrl(value, explorer, output);
          explorer.hidden = false;
        } else output.value = action === 'encode' ? encodeURIComponent(value) : decodeURIComponent(value);
      } else if (action === 'encode') {
        const safe = section.querySelector<HTMLInputElement>('input[type=checkbox]')!.checked;
        output.value = encodeBytes(fileBytes ?? new TextEncoder().encode(value), safe);
      } else {
        const binary = atob(value.replaceAll('-', '+').replaceAll('_', '/'));
        const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
        download!.hidden = false;
        download!.onclick = () => {
          const link = document.createElement('a');
          link.href = URL.createObjectURL(new Blob([bytes]));
          link.download = 'base64.bin';
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        };
        try {
          output.value = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
        } catch {
          message.textContent = t('Datos binarios. Descarga el archivo.', 'Binary data. Download the file.');
          copyButton.hidden = true;
        }
      }
    } catch (error) {
      message.classList.add('error');
      if (id === 'json') message.textContent = error instanceof Error ? error.message : t('JSON inválido', 'Invalid JSON');
      else if (id === 'url') message.textContent = t('URL o componente inválido', 'Invalid URL or component');
      else message.textContent = t('Base64 inválido', 'Invalid Base64');
    }
  }

  function replaceInput(value: string) {
    fileRequest++;
    fileBytes = undefined;
    input.readOnly = false;
    input.value = value;
    update();
  }
  section.oninput = event => {
    if (explorer.contains(event.target as Element) || event.target === fileInput) return;
    if (event.target === mode && fileBytes) replaceInput(output.value);
    else update();
  };
  section.querySelector<HTMLElement>('.clear')!.onclick = () => replaceInput('');
  const reuse = section.querySelector<HTMLButtonElement>('.reuse');
  if (reuse) {
    reuse.onclick = () => {
      if (!output.value) return;
      if (mode.value === 'stringify') mode.value = 'parse';
      else if (mode.value === 'parse') mode.value = 'stringify';
      replaceInput(output.value);
    };
  }
  const sample = section.querySelector<HTMLElement>('.sample')!;
  sample.onclick = () => {
    const example = sample.dataset.sample!;
    if (mode.value === 'decode') mode.selectedIndex = 0;
    replaceInput(mode.value === 'parse' ? JSON.stringify(example) : example);
  };
  if (fileInput) {
    section.querySelector<HTMLElement>('.upload')!.onclick = () => fileInput.click();
    fileInput.onchange = async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      fileInput.value = '';
      const request = ++fileRequest;
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (request !== fileRequest) return;
        fileBytes = bytes;
        input.value = file.name;
        input.readOnly = true;
        mode.value = 'encode';
        update();
      } catch {
        message.textContent = t('Error al leer el archivo.', 'Could not read file.');
      }
    };
  }
}
