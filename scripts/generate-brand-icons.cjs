const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = path.join(__dirname, '../src/assets/images');
const COLORS = {
  background: '#EFE8DA',
  sage: '#435E3D',
  cream: '#F7F1E5',
  gold: '#EFC96B',
  terracotta: '#B36D4D',
  ink: '#48281F',
  leaf: '#718F69',
};

const parseColor = (hex) => [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let value = n;
  for (let k = 0; k < 8; k += 1) value = (value & 1) ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  CRC_TABLE[n] = value >>> 0;
}

const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const pngChunk = (type, data) => {
  const typeBuffer = Buffer.from(type);
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  typeBuffer.copy(chunk, 4);
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, 8 + data.length)), 8 + data.length);
  return chunk;
};

const pointInPolygon = (x, y, points) => {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    const crosses = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
};

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const colors = Object.fromEntries(Object.entries(COLORS).map(([key, value]) => [key, parseColor(value)]));
  const scale = size / 1024;
  const setPixel = (x, y, color) => {
    const px = Math.floor(x);
    const py = Math.floor(y);
    if (px < 0 || py < 0 || px >= size || py >= size) return;
    const index = (py * size + px) * 4;
    rgba[index] = color[0];
    rgba[index + 1] = color[1];
    rgba[index + 2] = color[2];
    rgba[index + 3] = 255;
  };
  const fillCircle = (cx, cy, radius, color) => {
    cx *= scale; cy *= scale; radius *= scale;
    for (let y = Math.max(0, Math.floor(cy - radius)); y <= Math.min(size - 1, Math.ceil(cy + radius)); y += 1) {
      for (let x = Math.max(0, Math.floor(cx - radius)); x <= Math.min(size - 1, Math.ceil(cx + radius)); x += 1) {
        if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= radius ** 2) setPixel(x, y, color);
      }
    }
  };
  const fillPolygon = (points, color) => {
    const scaled = points.map(([x, y]) => [x * scale, y * scale]);
    const minX = Math.max(0, Math.floor(Math.min(...scaled.map(([x]) => x))));
    const maxX = Math.min(size - 1, Math.ceil(Math.max(...scaled.map(([x]) => x))));
    const minY = Math.max(0, Math.floor(Math.min(...scaled.map(([, y]) => y))));
    const maxY = Math.min(size - 1, Math.ceil(Math.max(...scaled.map(([, y]) => y))));
    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        if (pointInPolygon(x + 0.5, y + 0.5, scaled)) setPixel(x, y, color);
      }
    }
  };
  const drawLine = (x1, y1, x2, y2, width, color) => {
    x1 *= scale; y1 *= scale; x2 *= scale; y2 *= scale; width *= scale;
    const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 1.5));
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      fillCircle((x1 + (x2 - x1) * t) / scale, (y1 + (y2 - y1) * t) / scale, width / (2 * scale), color);
    }
  };

  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) setPixel(x, y, colors.background);
  fillCircle(512, 512, 405, colors.sage);
  fillCircle(512, 545, 302, colors.gold);
  fillCircle(512, 545, 278, colors.cream);
  fillPolygon([[336,530],[354,390],[451,452],[489,416],[535,416],[573,452],[670,390],[688,530],[688,570],[675,620],[650,660],[612,692],[565,713],[512,722],[459,713],[412,692],[374,660],[350,620],[337,570]], colors.terracotta);
  drawLine(512, 415, 512, 284, 22, colors.sage);
  fillPolygon([[505,321],[430,300],[436,235],[490,254],[512,312]], colors.leaf);
  fillPolygon([[512,320],[520,258],[580,220],[586,282],[552,316]], colors.leaf);
  fillCircle(447, 546, 19, colors.ink);
  fillCircle(577, 546, 19, colors.ink);
  fillPolygon([[493,593],[512,608],[531,593],[512,619]], colors.ink);
  drawLine(512, 618, 512, 637, 12, colors.ink);
  drawLine(512, 637, 478, 642, 12, colors.ink);
  drawLine(512, 637, 546, 642, 12, colors.ink);
  fillCircle(390, 605, 11, colors.gold);
  fillCircle(634, 605, 11, colors.gold);

  const scanlines = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (1 + size * 4);
    scanlines[rowStart] = 0;
    rgba.copy(scanlines, rowStart + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(scanlines, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.mkdirSync(ROOT, { recursive: true });
fs.writeFileSync(path.join(ROOT, 'icon.png'), renderIcon(1024));
fs.writeFileSync(path.join(ROOT, 'favicon.png'), renderIcon(64));
console.log('Generated Wallnance Tycoon icon.png (1024) and favicon.png (64).');
