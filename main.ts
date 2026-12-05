// The World in One Day — Friday 4 December 2026.
// A program/v1 entry for make.fun news-image-20261204 (Node 22, standard library only).
// It draws a 1024x1024 front-page infographic of the day's world news and writes it
// to /output/entry.png (MAKEFUN_OUTPUT_DIR stands in for /output outside the grader).
// No network, no randomness, no clock: two runs write byte-identical PNGs.
//
//   mkdir -p /tmp/out && MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// ---------------------------------------------------------------- PNG encoder

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(rgb: Uint8Array, w: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  const stride = w * 3;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    raw.set(rgb.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------ drawing surface
// Rendered at 2x and box-downsampled, which anti-aliases every stroke and edge.

const W = 1024;
const H = 1024;
const SS = 2;
const SW = W * SS;
const SH = H * SS;
const px = new Uint8Array(SW * SH * 3);

type Colour = [number, number, number];

function hex(s: string): Colour {
  return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
}

const INK = hex('#17150f');
const PAPER = hex('#f7f2e7');
const CARD = hex('#fffdf6');
const RED = hex('#b3232a');
const NAVY = hex('#1d3a5f');
const TEAL = hex('#0f6e63');
const AMBER = hex('#b97a12');
const PLUM = hex('#6d2a5e');
const SLATE = hex('#4a5568');
const FAINT = hex('#e9e1cf');
const WHITE = hex('#ffffff');

function setPx(x: number, y: number, c: Colour): void {
  if (x < 0 || y < 0 || x >= SW || y >= SH) return;
  const i = (y * SW + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillAll(c: Colour): void {
  for (let i = 0; i < px.length; i += 3) {
    px[i] = c[0];
    px[i + 1] = c[1];
    px[i + 2] = c[2];
  }
}

function rect(x: number, y: number, w: number, h: number, c: Colour): void {
  const x0 = Math.round(x * SS);
  const y0 = Math.round(y * SS);
  const x1 = Math.round((x + w) * SS);
  const y1 = Math.round((y + h) * SS);
  for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) setPx(xx, yy, c);
}

function disc(cx: number, cy: number, r: number, c: Colour): void {
  const x0 = Math.floor((cx - r) * SS);
  const x1 = Math.ceil((cx + r) * SS);
  const y0 = Math.floor((cy - r) * SS);
  const y1 = Math.ceil((cy + r) * SS);
  for (let yy = y0; yy <= y1; yy++) {
    for (let xx = x0; xx <= x1; xx++) {
      const dx = xx / SS - cx;
      const dy = yy / SS - cy;
      if (dx * dx + dy * dy <= r * r) setPx(xx, yy, c);
    }
  }
}

function ring(cx: number, cy: number, r: number, wdt: number, c: Colour): void {
  const steps = Math.max(24, Math.floor(r * 6));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    disc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, wdt / 2, c);
  }
}

function line(x0: number, y0: number, x1: number, y1: number, wdt: number, c: Colour): void {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist * SS * 1.5));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, wdt / 2, c);
  }
}

function poly(points: [number, number][], wdt: number, c: Colour, close = false): void {
  for (let i = 0; i + 1 < points.length; i++) line(points[i]![0], points[i]![1], points[i + 1]![0], points[i + 1]![1], wdt, c);
  if (close && points.length > 2) line(points[points.length - 1]![0], points[points.length - 1]![1], points[0]![0], points[0]![1], wdt, c);
}

function polygonFill(points: [number, number][], c: Colour): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  const y0 = Math.floor(minY * SS);
  const y1 = Math.ceil(maxY * SS);
  for (let yy = y0; yy <= y1; yy++) {
    const y = yy / SS;
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i]!;
      const b = points[(i + 1) % points.length]!;
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const xa = Math.round(xs[i]! * SS);
      const xb = Math.round(xs[i + 1]! * SS);
      for (let xx = xa; xx <= xb; xx++) setPx(xx, yy, c);
    }
  }
}

function downsample(): Uint8Array {
  const out = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 3;
      for (let ch = 0; ch < 3; ch++) {
        let sum = 0;
        for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) sum += px[((y * SS + dy) * SW + x * SS + dx) * 3 + ch]!;
        out[o + ch] = Math.round(sum / (SS * SS));
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------ typeface
// An original stroke face drawn for this entry: glyphs are polylines on a grid
// 0..8 wide, 0 (cap top) .. 10 (baseline), descenders to 13. Each glyph string
// holds strokes separated by ';', points as "x,y" separated by spaces.

const GLYPHS: Record<string, string> = {
  A: '0,10 4,0 8,10;1.8,6.5 6.2,6.5',
  B: '1,0 1,10;1,0 5,0 6.5,1.5 6.5,3.5 5,5 1,5;5,5 6.8,6.5 6.8,8.5 5,10 1,10',
  C: '7,2 5,0.3 3,0.3 1,2 1,8 3,9.7 5,9.7 7,8',
  D: '1,0 1,10;1,0 4.5,0 7,2.5 7,7.5 4.5,10 1,10',
  E: '7,0 1,0 1,10 7,10;1,5 5.5,5',
  F: '7,0 1,0 1,10;1,5 5.5,5',
  G: '7,2 5,0.3 3,0.3 1,2 1,8 3,9.7 5.5,9.7 7,8 7,5.5 4.5,5.5',
  H: '1,0 1,10;7,0 7,10;1,5 7,5',
  I: '2,0 6,0;4,0 4,10;2,10 6,10',
  J: '6,0 6,8 4.5,9.8 2,9.8 1,8',
  K: '1,0 1,10;7,0 1.5,5;2.5,4 7,10',
  L: '1,0 1,10 7,10',
  M: '0.5,10 0.5,0 4,6 7.5,0 7.5,10',
  N: '1,10 1,0 7,10 7,0',
  O: '3,0 5.5,0 7.5,2 7.5,8 5.5,10 2.5,10 0.5,8 0.5,2 2.5,0 3,0',
  P: '1,10 1,0 5,0 7,2 7,4 5,5.5 1,5.5',
  Q: '3,0 5.5,0 7.5,2 7.5,8 5.5,10 2.5,10 0.5,8 0.5,2 2.5,0 3,0;5,7 8,10.5',
  R: '1,10 1,0 5,0 7,2 7,4 5,5.5 1,5.5;4.5,5.5 7,10',
  S: '7,2 5,0.3 2.5,0.5 1,2.5 2,4.8 6,5.5 7,7.5 5.5,9.7 2.5,9.7 1,8',
  T: '0.5,0 7.5,0;4,0 4,10',
  U: '1,0 1,8 3,10 5,10 7,8 7,0',
  V: '0.5,0 4,10 7.5,0',
  W: '0,0 1.5,10 4,3 6.5,10 8,0',
  X: '1,0 7,10;7,0 1,10',
  Y: '0.5,0 4,5 7.5,0;4,5 4,10',
  Z: '1,0 7,0 1,10 7,10',
  a: '6,10 6,4;6,6 3.5,4.5 1.5,6 1.5,8.5 3.5,10 6,8.8',
  b: '1.5,0 1.5,10;1.5,6 4,4.2 6.5,5.5 6.5,8.5 4,10 1.5,9',
  c: '6,5.5 4,4.2 2,5 2,9 4,10 6,9',
  d: '6.5,0 6.5,10;6.5,6 4,4.2 1.5,5.5 1.5,8.5 4,10 6.5,9',
  e: '1.5,7 6.5,7 6.5,5.5 4,4.2 2,5.5 1.8,8.5 4,10 6.5,9',
  f: '6,1 4,0.5 3,2 3,10;1.5,4.5 5,4.5',
  g: '6.5,4 6.5,11 5,13 2.5,13 1.5,11.5;6.5,6 4,4.2 1.5,5.5 1.5,8.5 4,10 6.5,9',
  h: '1.5,0 1.5,10;1.5,6.5 4,4.5 6.5,5.5 6.5,10',
  i: '3.5,4 3.5,10;3.5,1.2 3.5,2.2',
  j: '5,4 5,11 3.5,13 1.5,12.5;5,1.2 5,2.2',
  k: '1.5,0 1.5,10;6,4 2,7.5;3,6.5 6.5,10',
  l: '3,0 3,10',
  m: '1,10 1,4;1,6 3,4.5 4.5,5.5 4.5,10;4.5,6 6,4.5 7.5,5.5 7.5,10',
  n: '1.5,10 1.5,4;1.5,6.5 4,4.5 6.5,5.5 6.5,10',
  o: '3,4.2 5.5,4.2 7,5.8 7,8.5 5,10 2.5,10 1,8.5 1,5.8 2.5,4.2 3,4.2',
  p: '1.5,13 1.5,4;1.5,6 4,4.2 6.5,5.5 6.5,8.5 4,10 1.5,9',
  q: '6.5,13 6.5,4;6.5,6 4,4.2 1.5,5.5 1.5,8.5 4,10 6.5,9',
  r: '1.5,10 1.5,4;1.5,6.5 3.5,4.5 6,4.8',
  s: '6,5.5 4,4.2 2,5 2.5,6.8 5.5,7.5 6,9 4,10 2,9',
  t: '3.5,1.5 3.5,9 5,10;1.5,4.5 5.5,4.5',
  u: '1.5,4 1.5,8.5 3.5,10 6.5,8.5 6.5,4;6.5,4 6.5,10',
  v: '1,4 4,10 7,4',
  w: '0.5,4 1.8,10 4,5.5 6.2,10 7.5,4',
  x: '1.5,4 6.5,10;6.5,4 1.5,10',
  y: '1,4 4,9 7,4;4,9 2.5,13',
  z: '1.5,4 6.5,4 1.5,10 6.5,10',
  '0': '2.5,0 5,0 7,2 7,8 5,10 2.5,10 0.8,8 0.8,2 2.5,0',
  '1': '2.5,2 4.5,0 4.5,10;2,10 7,10',
  '2': '1.5,2 3,0.3 5.5,0.5 6.8,2.5 1.5,10 7,10',
  '3': '1.5,1.5 3.5,0.3 5.8,1 6.5,3 4.5,5 2.5,5;4.5,5 6.8,6.5 6.5,9 4,10 1.5,9',
  '4': '5.5,10 5.5,0 1,7 7.5,7',
  '5': '6.5,0 2,0 1.8,4.5 4.5,4 6.8,5.5 6.5,8.5 4,10 1.5,9',
  '6': '6,1.5 3.5,0.5 1.5,3 1.2,7.5 3,10 5.5,9.8 6.8,7.5 5.5,5.2 2.5,5 1.2,7',
  '7': '1,0 7,0 3.5,10',
  '8': '4,5 2,3.5 2.2,1 4,0.2 5.8,1 6,3.5 4,5 6.2,6.5 6,9 4,10 2,9 1.8,6.5 4,5',
  '9': '2,8.5 4.5,9.5 6.5,7 6.8,2.5 5,0.2 2.5,0.5 1.2,2.8 2.5,4.8 5.5,5 6.8,3',
  '.': '3,9.4 3,10',
  ',': '3.5,9 2.8,11',
  ':': '3,3 3,3.8;3,8.2 3,9',
  ';': '3,3 3,3.8;3.5,8.2 2.8,10.5',
  "'": '3,0 2.5,2',
  '"': '2,0 1.6,2;5,0 4.6,2',
  '-': '1,5 6,5',
  '/': '6,0 2,10',
  '(': '5,0 2.5,3 2.5,7 5,10',
  ')': '2,0 4.5,3 4.5,7 2,10',
  '%': '1,2.5 2.8,1 4,2.5 2.8,4 1,2.5;6.5,0 1.5,10;4,7.5 5.8,6 7,7.5 5.8,9 4,7.5',
  $: '6.5,2 4.5,0.5 2,1 1.2,3 2.5,4.8 5.5,5.5 6.5,7.5 5,9.5 2,9.5 1,8;4,0 4,10',
  '&': '6,9 2,3 4,0.5 6,2 2,8 6.5,10 7.5,8',
  '+': '4,2 4,8;1,5 7,5',
  '=': '1,3.5 7,3.5;1,6.5 7,6.5',
  '?': '1.5,2 3.5,0.3 6,1 6,3.5 4,5 4,6.5;4,9.2 4,10',
  '!': '4,0 4,7;4,9.2 4,10',
  '>': '1,2 6,5 1,8',
  '<': '6,2 1,5 6,8',
  '#': '3,0 2,10;6,0 5,10;1,3.5 7,3.5;1,6.5 7,6.5',
  '*': '4,2 4,8;1.5,3.5 6.5,6.5;6.5,3.5 1.5,6.5',
  '’': '3,0 2.5,2',
  '‘': '3,0 2.5,2',
  '“': '2,0 1.6,2;5,0 4.6,2',
  '”': '2,0 1.6,2;5,0 4.6,2',
  '−': '1,5 6,5',
  'ñ': '1.5,10 1.5,4;1.5,6.5 4,4.5 6.5,5.5 6.5,10;1.8,1.8 3.4,0.8 5,1.8 6.4,0.9',
  'é': '1.5,7 6.5,7 6.5,5.5 4,4.2 2,5.5 1.8,8.5 4,10 6.5,9;3,2.2 5,0.6',
};

const ADVANCE: Record<string, number> = {
  ' ': 4.6, i: 4.6, j: 4.8, l: 4.6, m: 10.2, w: 9.6, W: 9.8, M: 9.6,
  '.': 4.2, ',': 4.4, ':': 4.4, ';': 4.4, "'": 3.6, '!': 4.4, '1': 7.4,
  '(': 5.2, ')': 5.2, '-': 5.6, '/': 6.4,
};

function advance(ch: string): number {
  const fixed = ADVANCE[ch];
  if (fixed !== undefined) return fixed;
  const g = GLYPHS[ch];
  if (!g) return 8.6;
  let maxX = 0;
  for (const stroke of g.split(';')) {
    for (const p of stroke.trim().split(/\s+/)) {
      const gx = Number(p.split(',')[0]);
      if (gx > maxX) maxX = gx;
    }
  }
  return Math.max(4.2, maxX + 1.5);
}

function textWidth(s: string, size: number): number {
  let w = 0;
  for (const ch of s) w += advance(ch);
  return (w / 10) * size;
}

function drawText(x: number, yTop: number, s: string, size: number, c: Colour, bold = false): number {
  const scale = size / 10;
  const wdt = Math.max(1.3, size * (bold ? 0.235 : 0.17));
  let cx = x;
  for (const ch of s) {
    const g = GLYPHS[ch];
    if (g) {
      for (const stroke of g.split(';')) {
        const pts: [number, number][] = stroke.trim().split(/\s+/).map((p) => {
          const [gx, gy] = p.split(',').map(Number);
          return [cx + gx! * scale, yTop + gy! * scale] as [number, number];
        });
        if (pts.length === 1) disc(pts[0]![0], pts[0]![1], wdt / 2, c);
        else poly(pts, wdt, c);
      }
    } else if (ch === '·' || ch === '•') {
      disc(cx + 3 * scale, yTop + 5 * scale, wdt * 0.75, c);
    } else if (ch === '°') {
      ring(cx + 3.4 * scale, yTop + 1.8 * scale, 1.7 * scale, wdt * 0.9, c);
    } else if (ch === '—') {
      line(cx, yTop + 5 * scale, cx + 8 * scale, yTop + 5 * scale, wdt, c);
    } else if (ch === '–') {
      line(cx + 0.5 * scale, yTop + 5 * scale, cx + 6 * scale, yTop + 5 * scale, wdt, c);
    } else if (ch === '→') {
      line(cx, yTop + 5 * scale, cx + 7.4 * scale, yTop + 5 * scale, wdt, c);
      line(cx + 5 * scale, yTop + 2.6 * scale, cx + 7.6 * scale, yTop + 5 * scale, wdt, c);
      line(cx + 5 * scale, yTop + 7.4 * scale, cx + 7.6 * scale, yTop + 5 * scale, wdt, c);
    }
    cx += advance(ch) * scale;
  }
  return cx - x;
}

function drawCentred(cx: number, yTop: number, s: string, size: number, c: Colour, bold = false): void {
  drawText(cx - textWidth(s, size) / 2, yTop, s, size, c, bold);
}

function wrap(s: string, size: number, maxW: number): string[] {
  const words = s.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    const trial = cur ? cur + ' ' + word : word;
    if (textWidth(trial, size) <= maxW || !cur) cur = trial;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawWrapped(x: number, yTop: number, s: string, size: number, maxW: number, c: Colour, bold = false, leading = 1.28): number {
  const lines = wrap(s, size, maxW);
  lines.forEach((ln, i) => drawText(x, yTop + i * size * leading, ln, size, c, bold));
  return lines.length * size * leading;
}

// ------------------------------------------------------------------- layout

function card(x: number, y: number, w: number, h: number, accent: Colour): void {
  rect(x, y, w, h, CARD);
  rect(x, y, 6, h, accent);
  line(x, y, x + w, y, 1.4, FAINT);
  line(x, y + h, x + w, y + h, 1.4, FAINT);
  line(x + w, y, x + w, y + h, 1.4, FAINT);
}

interface Story {
  kicker: string;
  title: string;
  body: string;
  accent: Colour;
}

const MAJOR: Story[] = [
  {
    kicker: 'KYIV, UKRAINE — WAR IN EUROPE',
    title: 'Kyiv mall hit on 3rd day of strikes',
    body: 'Russian hit kills at least 4 at a Kyiv mall. UN: 33 civilians dead, 217 wounded in 3 days.',
    accent: RED,
  },
  {
    kicker: 'GAZA & JERUSALEM — MIDDLE EAST',
    title: 'Gaza force readies as floods bite',
    body: 'US-led force of 500 deploys within 60 days via Rafah. Floods swamp 20,000 tents; boy, 5, drowns.',
    accent: AMBER,
  },
  {
    kicker: 'WASHINGTON, USA — ECONOMY',
    title: 'US jobs fall as Fed decision nears',
    body: 'Payrolls drop 6,000 in November vs +90,000 expected; jobless rate 4.0%. The Fed meets 8–9 Dec.',
    accent: NAVY,
  },
  {
    kicker: 'MOSCOW · LONDON · PARIS — DIPLOMACY',
    title: 'Fake-call row; 5 die at Sarov',
    body: "Kremlin's Macron–Burnham transcript branded fake. Sarov blast kills 5; radiation said normal.",
    accent: PLUM,
  },
  {
    kicker: 'GENEVA, SWITZERLAND — CLIMATE',
    title: 'Strongest El Niño on record',
    body: 'WMO: strongest since 1950, peaking Dec–Jan. November tops 2°C above pre-industrial levels.',
    accent: TEAL,
  },
];

const ASIA: [string, string][] = [
  ['SEOUL, S. KOREA', 'Yoon’s sentence cut from 30 to 23 years.'],
  ['MANILA, PHILIPPINES', 'Duterte takes the stand at her trial.'],
  ['PAKISTAN', 'Mine attack kills 5; hostages seized.'],
  ['PHOENIX, USA', 'TSMC adds $100bn Arizona buildout.'],
];

const BRIEFS: [string, string, Colour][] = [
  ['BEIRUT, LEBANON', 'Grenade and gun attack wounds 3 soldiers near a Hezbollah protest.', RED],
  ['BAGHDAD, IRAQ', 'Tens of thousands fill Tahrir Square at Sadr’s call, backing anti-corruption drive.', AMBER],
  ['HAVANA, CUBA', 'Canadian pilot drops “freedom” leaflets over the capital; Cuba scrambles a jet.', NAVY],
  ['YEMEN · SAUDI ARABIA', 'Houthi strike kills Syria’s navy chief and 3 officers, officials tell AP.', RED],
  ['YANGON, MYANMAR', 'Monks lead protests against the ICJ’s Rohingya genocide ruling.', PLUM],
  ['BANJUL, THE GAMBIA', 'Voters ready to cast glass marbles in Saturday’s presidential election.', TEAL],
  ['PORT MORESBY, PNG', 'Parliament votes 81–25 against ratifying Bougainville independence.', NAVY],
  ['PARIS, FRANCE', 'Remains of 6 Amazon people shown in an 1892 “human zoo” are sent home.', PLUM],
  ['MAPUTO, MOZAMBIQUE', 'Debt-relief talks with Paris Club creditors at an “advanced stage”.', TEAL],
  ['BRUSSELS, EU', 'Anti-subsidy duties on Chinese tyres; Lagarde elected to chair the WEF.', NAVY],
  ['WASHINGTON, USA', 'Former security adviser John Bolton sentenced to 6 months in prison.', RED],
  ['ABU DHABI · MANCHESTER', 'Norris tops F1 practice; Haaland’s 178th City goal sinks Leeds 2–0.', AMBER],
];

function drawMasthead(): void {
  drawText(26, 14, 'THE WORLD IN ONE DAY', 20, NAVY, true);
  const right = '22 STORIES · ONE PAGE';
  drawText(998 - textWidth(right, 14), 18, right, 14, SLATE, true);
  line(26, 42, 998, 42, 2.2, INK);
  rect(26, 48, 972, 46, RED);
  drawCentred(512, 57, 'FRIDAY · 4 DECEMBER 2026', 30, WHITE, true);
  drawCentred(512, 100, 'As reported on 4 December 2026 · Reuters · AP · BBC · Al Jazeera · CNN · WSJ', 12.5, SLATE, false);
}

function drawHeadline(): void {
  drawText(26, 118, 'HEADLINE — TECHNOLOGY & MARKETS', 15, RED, true);
  drawText(26, 144, 'AI BOOM BLINKS', 47, INK, true);
  drawWrapped(
    26, 198,
    'OpenAI stalls at $50bn, 20% below target; Nvidia falls about 8% after Senate grilling. AI stocks slide.',
    15.5, 632, INK, false, 1.28,
  );
  // Selloff chart
  const x = 672;
  const y = 118;
  const w = 326;
  card(x, y, w, 132, RED);
  drawText(x + 16, y + 10, 'FRIDAY’S AI SELLOFF', 14.5, INK, true);
  const rows: [string, number][] = [['COREWEAVE', -12], ['BITCOIN', -12], ['ORACLE', -9], ['NVIDIA', -8], ['AMD', -5]];
  rows.forEach(([name, v], i) => {
    const ry = y + 36 + i * 20;
    drawText(x + 16, ry, name, 12.5, SLATE, true);
    const bw = Math.abs(v) * 9;
    rect(x + 118, ry + 2, bw, 11, RED);
    drawText(x + 124 + bw, ry, v + '%', 12.5, RED, true);
  });
}

function drawIcon(kind: number, cx: number, cy: number, c: Colour): void {
  if (kind === 0) {
    ring(cx, cy, 11, 2.2, c);
    line(cx - 16, cy, cx - 8, cy, 2.2, c);
    line(cx + 8, cy, cx + 16, cy, 2.2, c);
    line(cx, cy - 16, cx, cy - 8, 2.2, c);
    line(cx, cy + 8, cx, cy + 16, 2.2, c);
    disc(cx, cy, 2.6, c);
  } else if (kind === 1) {
    poly([[cx - 15, cy + 11], [cx, cy - 12], [cx + 15, cy + 11]], 2.4, c);
    line(cx - 15, cy + 11, cx + 15, cy + 11, 2.4, c);
    poly([[cx - 16, cy + 16], [cx - 8, cy + 12], [cx, cy + 16], [cx + 8, cy + 12], [cx + 16, cy + 16]], 2.2, c);
  } else if (kind === 2) {
    rect(cx - 14, cy - 2, 6, 13, c);
    rect(cx - 5, cy - 9, 6, 20, c);
    rect(cx + 4, cy - 14, 6, 25, c);
    line(cx - 16, cy + 13, cx + 16, cy + 13, 2.2, c);
  } else if (kind === 3) {
    disc(cx, cy, 3, c);
    ring(cx, cy, 12, 2, c);
    poly([[cx - 15, cy + 7], [cx - 5, cy - 12], [cx + 8, cy - 8], [cx + 15, cy + 6], [cx + 3, cy + 13], [cx - 9, cy + 11], [cx - 15, cy + 7]], 1.8, c);
  } else {
    disc(cx - 6, cy - 6, 6, c);
    poly([[cx - 16, cy + 10], [cx - 8, cy + 5], [cx, cy + 10], [cx + 8, cy + 5], [cx + 16, cy + 10]], 2.4, c);
    poly([[cx - 16, cy + 16], [cx - 8, cy + 11], [cx, cy + 16], [cx + 8, cy + 11], [cx + 16, cy + 16]], 2.2, c);
  }
}

function drawMajor(): void {
  MAJOR.forEach((s, i) => {
    const y = 252 + i * 82;
    card(26, y, 598, 78, s.accent);
    drawText(44, y + 5, s.kicker, 11.5, s.accent, true);
    drawText(44, y + 25, s.title, 18, INK, true);
    drawWrapped(44, y + 48, s.body, 12.4, 500, INK, false, 1.18);
    drawIcon(i, 592, y + 40, s.accent);
  });
}

function drawMap(): void {
  const x = 640;
  const y = 252;
  const w = 358;
  card(x, y, w, 136, NAVY);
  drawText(x + 16, y + 9, 'WHERE IT HAPPENED', 14.5, INK, true);
  const land = hex('#cfe0d8');
  const edge = hex('#7fa391');
  const blobs: [number, number][][] = [
    [[662, 302], [700, 288], [736, 294], [748, 314], [726, 330], [704, 334], [688, 322], [664, 318]],
    [[706, 336], [726, 336], [736, 358], [720, 382], [708, 376], [700, 352]],
    [[790, 292], [820, 286], [836, 298], [826, 314], [800, 314], [788, 304]],
    [[796, 318], [826, 316], [840, 338], [826, 368], [806, 372], [792, 342]],
    [[836, 288], [902, 282], [962, 292], [968, 316], [932, 332], [882, 328], [846, 312]],
    [[916, 354], [952, 350], [962, 368], [936, 378], [918, 370]],
  ];
  for (const b of blobs) {
    polygonFill(b, land);
    poly(b, 1.6, edge, true);
  }
  const pins: [number, number, string][] = [
    [714, 308, '3'], [826, 302, '1'], [842, 324, '2'], [854, 296, '4'],
    [946, 308, '5'], [954, 332, '6'], [792, 336, '7'], [866, 328, '8'],
  ];
  for (const [pxx, pyy, n] of pins) {
    disc(pxx, pyy, 7.5, RED);
    disc(pxx, pyy, 7.5, RED);
    drawCentred(pxx, pyy - 4.5, n, 10, WHITE, true);
  }
  drawText(x + 16, y + 104, '1 Kyiv  2 Gaza  3 Washington  4 Sarov', 11.5, SLATE, false);
  drawText(x + 16, y + 120, '5 Seoul  6 Manila  7 Banjul  8 Abu Dhabi', 11.5, SLATE, false);
}

function drawMarkets(): void {
  const x = 640;
  const y = 396;
  const w = 358;
  card(x, y, w, 104, AMBER);
  drawText(x + 16, y + 9, 'MARKETS IN 30 SECONDS', 14.5, INK, true);
  // Bitcoin sparkline
  const sx = x + 16;
  const sy = y + 32;
  line(sx, sy + 38, sx + 140, sy + 38, 1.2, FAINT);
  const pts: [number, number][] = [[0, 6], [20, 10], [40, 8], [60, 18], [80, 27], [100, 34], [120, 36], [140, 34]];
  poly(pts.map(([a, b]) => [sx + a, sy + b] as [number, number]), 2.4, RED);
  drawText(sx, sy + 42, 'BTC 1 DAY', 10.5, SLATE, true);
  drawWrapped(x + 172, y + 30, 'Bitcoin −12% to below $52,000 — a 2-year low.', 12.8, 172, INK, false, 1.24);
  drawText(x + 16, y + 88, 'Oil ~$84 · Gold ~$3,690', 12.5, SLATE, false);
}

function drawAsia(): void {
  const x = 640;
  const y = 508;
  const w = 358;
  card(x, y, w, 154, TEAL);
  drawText(x + 16, y + 9, 'ASIA-PACIFIC & BEYOND', 14.5, INK, true);
  ASIA.forEach(([place, text], i) => {
    const ry = y + 30 + i * 31;
    disc(x + 20, ry + 6, 3.2, TEAL);
    drawWrapped(x + 30, ry, place + ' — ' + text, 12.2, w - 46, INK, false, 1.2);
  });
}

function drawBriefs(): void {
  drawText(26, 666, 'AROUND THE WORLD — 12 MORE STORIES', 16, INK, true);
  line(26, 688, 998, 688, 2, INK);
  const colW = 318;
  BRIEFS.forEach(([place, text, accent], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 26 + col * (colW + 9);
    const y = 694 + row * 67;
    rect(x, y, colW, 64, CARD);
    rect(x, y, 5, 64, accent);
    drawText(x + 13, y + 6, place, 12, accent, true);
    drawWrapped(x + 13, y + 23, text, 12.4, colW - 24, INK, false, 1.22);
  });
}

function drawFooter(): void {
  drawCentred(512, 966, 'Sources: Reuters · AP · BBC · Al Jazeera · CNN · WSJ · WMO — full list in the README.', 11.5, SLATE, false);
  rect(26, 980, 972, 28, NAVY);
  drawCentred(512, 987, 'COMING UP → 5 Dec: Gambia votes · 6 Dec: Eisenkot deadline · 8–9 Dec: Fed · 14–15 Dec: G20, Miami', 12.8, WHITE, true);
}

fillAll(PAPER);
drawMasthead();
drawHeadline();
drawMajor();
drawMap();
drawMarkets();
drawAsia();
drawBriefs();
drawFooter();

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), encodePng(downsample(), W, H));
