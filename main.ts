// The World in One Day — Friday 4 December 2026
// One 1024x1024 front-page image summing up the day's world news in
// 32 sourced stories. Dependency-free: own PNG encoder, supersampled
// drawing surface, 5x7 typeface, dotted world map, charts and scenes.
// Node 22+ standard library only, no network, deterministic output.
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

// ---------- PNG encoding ----------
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
  for (let i = 0; i < buf.length; i++)
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}
function encodePng(w: number, h: number, rgb: Uint8Array): Buffer {
  const raw = Buffer.alloc(h * (1 + w * 3));
  const stride = w * 3;
  for (let y = 0; y < h; y++) {
    const ro = y * (1 + stride);
    // pick the filter (Sub / Up / Paeth) with the smallest residual sum
    let bestType = 1, bestScore = Infinity;
    const cand: Buffer[] = [];
    for (const ft of [1, 2, 4]) {
      const row = Buffer.alloc(stride);
      let score = 0;
      for (let x = 0; x < stride; x++) {
        const cur = rgb[y * stride + x];
        const a = x >= 3 ? rgb[y * stride + x - 3] : 0;
        const b = y > 0 ? rgb[(y - 1) * stride + x] : 0;
        const c = y > 0 && x >= 3 ? rgb[(y - 1) * stride + x - 3] : 0;
        const pred = ft === 1 ? a : ft === 2 ? b : paeth(a, b, c);
        const v = (cur - pred) & 0xff;
        row[x] = v;
        score += v < 128 ? v : 256 - v;
      }
      cand.push(row);
      if (score < bestScore) { bestScore = score; bestType = ft; }
    }
    raw[ro] = bestType;
    cand[[1, 2, 4].indexOf(bestType)].copy(raw, ro + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- deterministic PRNG (paper grain, waves) ----------
let seed = 20261204;
function rnd(): number {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

// ---------- drawing surface, 2x supersampled ----------
const W = 1024, H = 1024, SS = 2;
const SW = W * SS, SH = H * SS;
const px = new Uint8ClampedArray(SW * SH * 3);
type RGB = [number, number, number];
function setPx(x: number, y: number, c: RGB, a = 1) {
  if (x < 0 || y < 0 || x >= SW || y >= SH) return;
  const i = (y * SW + x) * 3;
  px[i] = px[i] * (1 - a) + c[0] * a;
  px[i + 1] = px[i + 1] * (1 - a) + c[1] * a;
  px[i + 2] = px[i + 2] * (1 - a) + c[2] * a;
}
function rect(x: number, y: number, w: number, h: number, c: RGB, a = 1) {
  const x0 = Math.round(x * SS), y0 = Math.round(y * SS);
  const x1 = Math.round((x + w) * SS), y1 = Math.round((y + h) * SS);
  for (let yy = y0; yy < y1; yy++)
    for (let xx = x0; xx < x1; xx++) setPx(xx, yy, c, a);
}
function circle(cx: number, cy: number, r: number, c: RGB, a = 1) {
  const x0 = Math.floor((cx - r) * SS), x1 = Math.ceil((cx + r) * SS);
  const y0 = Math.floor((cy - r) * SS), y1 = Math.ceil((cy + r) * SS);
  for (let yy = y0; yy <= y1; yy++)
    for (let xx = x0; xx <= x1; xx++) {
      const dx = xx / SS - cx, dy = yy / SS - cy;
      if (dx * dx + dy * dy <= r * r) setPx(xx, yy, c, a);
    }
}
function line(x0: number, y0: number, x1: number, y1: number, wdt: number, c: RGB, a = 1) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(d * SS * 2));
  for (let i = 0; i <= steps; i++)
    circle(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, wdt / 2, c, a);
}
function poly(pts: [number, number][], c: RGB, a = 1) {
  let minY = 1e9, maxY = -1e9;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  for (let yy = Math.floor(minY * SS); yy <= Math.ceil(maxY * SS); yy++) {
    const y = yy / SS;
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [xa, ya] = pts[i], [xb, yb] = pts[(i + 1) % pts.length];
      if ((ya <= y && yb > y) || (yb <= y && ya > y))
        xs.push(xa + ((y - ya) / (yb - ya)) * (xb - xa));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let xx = Math.round(xs[k] * SS); xx < Math.round(xs[k + 1] * SS); xx++)
        setPx(xx, yy, c, a);
  }
}
function gradRect(x: number, y: number, w: number, h: number, top: RGB, bot: RGB) {
  for (let yy = 0; yy < h * SS; yy++) {
    const t = yy / (h * SS);
    const c: RGB = [
      Math.round(top[0] + (bot[0] - top[0]) * t),
      Math.round(top[1] + (bot[1] - top[1]) * t),
      Math.round(top[2] + (bot[2] - top[2]) * t),
    ];
    for (let xx = 0; xx < w * SS; xx++)
      setPx(Math.round(x * SS) + xx, Math.round(y * SS) + yy, c);
  }
}

// ---------- 5x7 typeface (rows are 5-bit masks, MSB = left) ----------
const FONT: Record<string, number[]> = {
  A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[14,17,16,16,16,17,14],
  D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
  G:[14,17,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[14,4,4,4,4,4,14],
  J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], N:[17,25,21,19,17,17,17], O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,27,17], X:[17,10,4,4,4,10,17],
  Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
  "0":[14,17,19,21,25,17,14], "1":[4,12,4,4,4,4,14], "2":[14,17,1,2,4,8,31],
  "3":[14,17,1,6,1,17,14], "4":[2,6,10,18,31,2,2], "5":[31,16,30,1,1,17,14],
  "6":[6,8,16,30,17,17,14], "7":[31,1,2,4,8,8,8], "8":[14,17,17,14,17,17,14],
  "9":[14,17,17,15,1,2,12],
  ".":[0,0,0,0,0,12,12], ",":[0,0,0,0,12,4,8], ":":[0,12,12,0,12,12,0],
  ";":[0,12,12,0,12,4,8], "'":[4,4,8,0,0,0,0], "-":[0,0,0,31,0,0,0],
  "/":[1,1,2,4,8,16,16], "%":[24,25,2,4,8,19,3], "+":[0,4,4,31,4,4,0],
  "(": [2,4,8,8,8,4,2], ")":[8,4,2,2,2,4,8], "&":[12,18,20,8,21,18,13],
  "!":[4,4,4,4,4,0,4], "?":[14,17,1,2,4,0,4], "°":[14,17,17,14,0,0,0],
  "•":[0,0,14,14,14,0,0], '"':[10,10,10,0,0,0,0], "=":[0,0,31,0,31,0,0],
  ">":[8,4,2,1,2,4,8], "<":[2,4,8,16,8,4,2], "*":[0,21,14,31,14,21,0],
  "$":[4,15,20,14,5,30,4], " ":[0,0,0,0,0,0,0],
};
function norm(s: string): string {
  return s.toUpperCase()
    .replace(/—|–/g, "-").replace(/’/g, "'").replace(/×/g, "X")
    .replace(/“|”/g, '"').replace(/→/g, ">");
}
function textW(s: string, size: number): number {
  return norm(s).length * 6 * (size / 7);
}
function text(x: number, y: number, s: string, size: number, c: RGB, bold = false, align: "l" | "c" | "r" = "l") {
  const str = norm(s);
  const u = size / 7;
  let cx = align === "c" ? x - textW(str, size) / 2 : align === "r" ? x - textW(str, size) : x;
  for (const ch of str) {
    const g = FONT[ch] ?? FONT[" "];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r] & (16 >> col)) {
          rect(cx + col * u, y + r * u, u * 0.94, u * 0.94, c);
          if (bold) rect(cx + col * u + u * 0.38, y + r * u, u * 0.94, u * 0.94, c);
        }
    cx += 6 * u;
  }
}
function wrap(s: string, size: number, maxW: number): string[] {
  const words = norm(s).split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const wd of words) {
    const trial = cur ? cur + " " + wd : wd;
    if (textW(trial, size) <= maxW || !cur) cur = trial;
    else { lines.push(cur); cur = wd; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function para(x: number, y: number, s: string, size: number, maxW: number, c: RGB, bold = false, lh = 1.28): number {
  const ls = wrap(s, size, maxW);
  ls.forEach((l, i) => text(x, y + i * size * lh, l, size, c, bold));
  return y + ls.length * size * lh;
}

// ---------- palette ----------
const PAPER: RGB = [246, 241, 228];
const INK: RGB = [24, 24, 28];
const RED: RGB = [178, 34, 34];
const NAVY: RGB = [22, 44, 82];
const TEAL: RGB = [14, 96, 104];
const GOLD: RGB = [196, 132, 26];
const GREY: RGB = [92, 90, 86];
const RULE: RGB = [150, 142, 126];
const SKY1: RGB = [250, 196, 110], SKY2: RGB = [238, 120, 70];
const SEA1: RGB = [30, 90, 120], SEA2: RGB = [16, 54, 86];

function hrule(x: number, y: number, w: number, c: RGB = RULE, t = 1) {
  rect(x, y, w, t, c);
}
function tag(x: number, y: number, s: string, c: RGB) {
  text(x, y, s, 8.5, c, true);
}
function story(x: number, y: number, w: number, title: string, body: string, src: string, accent: RGB): number {
  rect(x, y + 1, 3.5, 24, accent);
  let cy = para(x + 8, y, title, 12, w - 8, INK, true, 1.12);
  cy = para(x + 8, cy + 0.5, body, 9.1, w - 8, [52, 50, 48], false, 1.16);
  tag(x + 8, cy + 1, "4 DEC • " + src, GREY);
  return cy + 10.5;
}

// ---------- dotted world map (rough continent polygons, lon/lat) ----------
const LAND: [number, number][][] = [
  [[-168,66],[-140,70],[-125,71],[-110,68],[-95,69],[-85,66],[-80,62],[-78,58],[-85,55],[-92,57],[-95,50],[-97,46],[-89,48],[-84,46],[-76,44],[-70,44],[-66,45],[-60,46],[-65,50],[-60,52],[-64,58],[-68,58],[-78,62],[-85,66],[-95,69],[-110,68],[-125,71],[-140,70],[-155,71],[-165,68],[-168,66],[-162,60],[-158,58],[-152,60],[-145,60],[-140,60],[-135,57],[-130,54],[-125,49],[-124,42],[-120,35],[-117,33],[-110,24],[-105,20],[-97,16],[-94,17],[-90,14],[-83,9],[-79,9],[-77,7],[-80,8],[-83,10],[-87,13],[-90,14],[-92,15],[-97,16],[-97,26],[-90,29],[-84,30],[-81,26],[-80,32],[-76,35],[-74,40],[-70,42],[-66,45],[-60,46],[-65,44],[-70,44],[-76,44],[-84,46],[-89,48],[-97,46],[-95,50],[-92,57],[-85,55],[-78,58],[-80,62],[-85,66]],
  [[-77,7],[-72,12],[-64,10],[-55,6],[-50,0],[-44,-3],[-35,-8],[-39,-13],[-40,-21],[-48,-26],[-52,-33],[-58,-39],[-65,-41],[-65,-45],[-67,-50],[-69,-54],[-71,-54],[-74,-50],[-73,-44],[-72,-37],[-70,-30],[-70,-20],[-75,-15],[-79,-8],[-81,-4],[-80,1],[-77,4],[-77,7]],
  [[-10,36],[-2,37],[3,42],[7,44],[10,44],[12,42],[18,40],[19,42],[23,36],[26,38],[28,41],[30,46],[28,45],[23,40],[22,37],[19,40],[15,38],[12,44],[10,44],[3,43],[0,46],[-2,44],[-9,43],[-9,37],[-10,36],[-9,43],[-5,48],[-1,49],[2,51],[5,53],[8,55],[8,57],[10,59],[5,60],[5,62],[10,64],[14,67],[18,69],[25,71],[31,70],[40,67],[45,68],[55,69],[66,69],[75,72],[85,73],[95,76],[105,77],[115,73],[130,72],[145,72],[160,70],[170,67],[178,66],[178,64],[162,60],[158,52],[156,51],[142,50],[140,40],[135,35],[129,33],[122,31],[120,26],[110,20],[108,12],[104,9],[100,7],[98,10],[94,17],[91,22],[88,22],[85,19],[80,13],[77,8],[73,18],[70,22],[66,25],[61,25],[57,27],[52,26],[50,29],[48,30],[43,12],[40,15],[38,20],[35,28],[34,31],[36,36],[30,36],[27,37],[23,36],[19,42],[18,40],[12,42],[10,44],[7,44],[3,42],[-2,37],[-10,36]],
  [[-17,15],[-10,31],[-6,35],[10,37],[11,34],[20,32],[30,31],[34,28],[35,24],[38,20],[40,15],[43,12],[48,11],[51,12],[48,5],[42,-2],[40,-8],[39,-15],[36,-20],[33,-26],[28,-33],[20,-35],[17,-32],[14,-22],[13,-12],[9,-1],[9,4],[4,6],[-8,5],[-13,8],[-17,15]],
  [[113,-22],[114,-28],[115,-34],[118,-35],[124,-33],[130,-32],[135,-35],[138,-35],[140,-38],[145,-38],[150,-37],[153,-32],[153,-27],[151,-24],[149,-20],[146,-19],[142,-11],[142,-14],[141,-17],[136,-15],[132,-11],[130,-12],[126,-14],[122,-17],[118,-20],[113,-22]],
  [[167,-45],[172,-41],[174,-37],[178,-37],[176,-40],[174,-42],[169,-46],[167,-45]],
  [[130,31],[133,34],[137,35],[140,36],[141,40],[142,44],[140,43],[139,38],[135,34],[131,33],[130,31]],
  [[95,5],[100,0],[104,-3],[110,-7],[115,-8],[120,-9],[125,-9],[130,-3],[136,-2],[141,-3],[146,-6],[150,-9],[147,-9],[141,-8],[136,-4],[131,-3],[125,-8],[118,-8],[110,-6],[102,-3],[97,2],[95,5]],
  [[-52,60],[-44,60],[-40,63],[-32,68],[-22,70],[-20,76],[-25,80],[-35,80],[-45,78],[-55,72],[-58,64],[-52,60]],
];
function inPoly(lon: number, lat: number, p: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}
function drawMap(x: number, y: number, w: number, h: number) {
  rect(x, y, w, h, [232, 238, 240]);
  rect(x, y, w, 1.5, RULE); rect(x, y + h - 1.5, w, 1.5, RULE);
  const lon0 = -170, lon1 = 190, lat0 = 82, lat1 = -58;
  const step = 3.4;
  for (let gy = 0; gy < h / step; gy++)
    for (let gx = 0; gx < w / step; gx++) {
      const lon = lon0 + (gx * step / w) * (lon1 - lon0);
      const lat = lat0 - (gy * step / h) * (lat0 - lat1);
      if (LAND.some((p) => inPoly(lon, lat, p)))
        circle(x + gx * step + step / 2, y + gy * step + step / 2, 1.25, [120, 140, 150]);
    }
  const marks: [number, number, string, RGB, number, number][] = [
    [56, 27, "HORMUZ", RED, 5, 3], [139, -4, "PAPUA", RED, -38, 5], [32, 49, "UKRAINE", NAVY, -52, -6],
    [34, 31, "GAZA", RED, -30, 3], [-99, 39, "USA", NAVY, 5, -4], [121, 14, "MANILA", TEAL, 5, 3],
    [147, -6, "PNG", TEAL, 5, -10], [-17, 15, "GAMBIA", GOLD, 5, -4], [151, -34, "SYDNEY", GOLD, -46, 2],
    [-82, 23, "HAVANA", NAVY, 5, 3], [127, 37, "SEOUL", TEAL, 5, -6], [95, 17, "MYANMAR", TEAL, -56, -4],
  ];
  for (const [lon, lat, label, c, dx, dy] of marks) {
    const mx = x + ((lon - lon0) / (lon1 - lon0)) * w;
    const my = y + ((lat0 - lat) / (lat0 - lat1)) * h;
    circle(mx, my, 3.4, c);
    circle(mx, my, 1.4, PAPER);
    text(mx + dx, my + dy, label, 8, INK, true);
  }
  text(x + 6, y + 4, "WHERE IT HAPPENED", 9.5, NAVY, true);
}

// ---------- hero scene: tanker, jet, rescue boat at Hormuz ----------
function heroScene(x: number, y: number, w: number, h: number) {
  gradRect(x, y, w, h * 0.55, SKY1, SKY2);
  gradRect(x, y + h * 0.55, w, h * 0.45, SEA1, SEA2);
  circle(x + w * 0.8, y + h * 0.24, 26, [255, 230, 150]);
  circle(x + w * 0.8, y + h * 0.24, 19, [255, 244, 190]);
  // distant headland
  poly([[x, y + h * 0.55], [x + w * 0.3, y + h * 0.42], [x + w * 0.55, y + h * 0.55]], [120, 70, 60]);
  // waves
  for (let i = 0; i < 46; i++) {
    const wx = x + rnd() * w, wy = y + h * 0.6 + rnd() * h * 0.36;
    line(wx, wy, wx + 12 + rnd() * 18, wy, 1.6, [170, 210, 225], 0.75);
  }
  // tanker
  const tx = x + w * 0.1, ty = y + h * 0.62, tw = w * 0.52;
  poly([[tx, ty], [tx + tw, ty], [tx + tw * 0.94, ty + 20], [tx + tw * 0.1, ty + 20]], [40, 40, 48]);
  rect(tx + tw * 0.08, ty - 12, tw * 0.5, 12, [70, 74, 84]);
  rect(tx + tw * 0.62, ty - 22, tw * 0.1, 22, [200, 200, 205]);
  rect(tx + tw * 0.62, ty - 26, tw * 0.1, 5, RED);
  for (let i = 0; i < 6; i++) rect(tx + tw * (0.12 + i * 0.08), ty - 9, tw * 0.045, 6, [240, 210, 120]);
  text(tx + tw * 0.18, ty + 5, "TANKER", 9, [230, 230, 230], true);
  // jet going down with smoke trail
  const jx = x + w * 0.66, jy = y + h * 0.3;
  for (let i = 0; i < 9; i++)
    circle(jx + i * 9, jy - i * 6.5, 3 + i * 1.1, [90, 88, 92], 0.5);
  poly([[jx - 26, jy + 12], [jx - 8, jy + 4], [jx + 14, jy - 6], [jx + 22, jy - 2], [jx + 4, jy + 5], [jx - 4, jy + 14], [jx - 14, jy + 13]], [35, 38, 46]);
  poly([[jx - 6, jy + 4], [jx - 20, jy + 18], [jx - 8, jy + 17]], [35, 38, 46]);
  poly([[jx + 12, jy - 5], [jx + 20, jy - 13], [jx + 22, jy - 4]], [35, 38, 46]);
  circle(jx + 10, jy - 1, 2.6, [150, 200, 230]);
  // parachute + rescue boat
  const pxp = x + w * 0.52, pyp = y + h * 0.38;
  poly([[pxp - 13, pyp], [pxp, pyp - 9], [pxp + 13, pyp], [pxp, pyp + 3]], [250, 250, 250]);
  line(pxp - 12, pyp + 1, pxp, pyp + 14, 1, INK);
  line(pxp + 12, pyp + 1, pxp, pyp + 14, 1, INK);
  circle(pxp, pyp + 16, 2.4, INK);
  const bx = x + w * 0.5, by = y + h * 0.82;
  poly([[bx - 16, by], [bx + 18, by], [bx + 12, by + 7], [bx - 10, by + 7]], [240, 240, 240]);
  rect(bx - 4, by - 6, 9, 6, RED);
  // mine markers
  for (const [mx, my] of [[0.72, 0.78], [0.86, 0.68], [0.3, 0.88]] as [number, number][]) {
    circle(x + w * mx, y + h * my, 3.2, [20, 20, 24]);
    line(x + w * mx - 5, y + h * my, x + w * mx + 5, y + h * my, 1.2, [20, 20, 24]);
    line(x + w * mx, y + h * my - 5, x + w * mx, y + h * my + 5, 1.2, [20, 20, 24]);
  }
  text(x + 8, y + h - 14, "STRAIT OF HORMUZ - TANKERS UNDER GUNFIRE AND MINES, OIL STILL FLOWING", 8.5, [255, 255, 255], true);
}

// ---------- front page ----------
function drawPage() {
  rect(0, 0, W, H, PAPER);
  const M = 24, CW = W - M * 2;

  // masthead
  rect(M, 12, CW, 3, INK);
  text(W / 2, 22, "THE WORLD IN ONE DAY", 34, INK, true, "c");
  text(M, 24, "32 STORIES", 11, RED, true);
  text(W - M, 24, "SIX CONTINENTS", 11, RED, true, "r");
  text(M, 40, "EVERY STORY SOURCED", 9, GREY, true);
  text(W - M, 40, "NO PHOTOGRAPHS", 9, GREY, true, "r");
  hrule(M, 66, CW, INK, 1.6);
  text(W / 2, 70, "FRIDAY 4 DECEMBER 2026", 17, RED, true, "c");
  hrule(M, 92, CW, INK, 3);

  // hero: Hormuz
  const hy = 100, hw = 556;
  heroScene(M, hy, hw, 148);
  let cy = para(M, hy + 154, "F-16 DOWN NEAR HORMUZ - PILOT RESCUED", 23, hw, INK, true, 1.12);
  cy = para(M, cy + 2, "A US F-16 goes down near the Strait of Hormuz and its pilot is rescued. Whether it was shot down is unclear. Tankers face gunfire and mines as oil keeps flowing.", 11, hw, [40, 38, 36], false, 1.25);
  tag(M, cy + 2, "4 DEC • REUTERS • SHOT DOWN? UNCLEAR", RED);

  // right panels: Papua + Ukraine
  const rx = M + hw + 16, rw = W - M - rx;
  rect(rx, hy, rw, 116, [252, 244, 232]);
  rect(rx, hy, rw, 3, RED);
  text(rx + 10, hy + 8, "PAPUA, INDONESIA", 11, RED, true);
  text(rx + 10, hy + 26, "62", 38, RED, true);
  para(rx + 84, hy + 30, "DEAD IN UNREST", 15, rw - 94, INK, true, 1.15);
  para(rx + 84, hy + 62, "69 injured, about 11,000 displaced; 39 deaths in Wamena.", 9.8, rw - 94, [40, 38, 36], false, 1.22);
  tag(rx + 10, hy + 98, "4 DEC • AP / POLICE", GREY);

  const uy = hy + 124;
  rect(rx, uy, rw, 128, [236, 240, 248]);
  rect(rx, uy, rw, 3, NAVY);
  text(rx + 10, uy + 8, "UKRAINE AND RUSSIA", 11, NAVY, true);
  let uy2 = para(rx + 10, uy + 24, "Russian strikes kill at least 11 in a day (AP).", 10.2, rw - 20, INK, true, 1.2);
  uy2 = para(rx + 10, uy2 + 1, "Kyiv claims a record 68,104 Russian losses in November for under 20 sq km gained - unverified.", 9.8, rw - 20, [40, 38, 36], false, 1.2);
  uy2 = para(rx + 10, uy2 + 1, "Sarov nuclear centre blast kills 5; radiation said normal (AP/BBC).", 9.8, rw - 20, [40, 38, 36], false, 1.2);
  para(rx + 10, uy2 + 1, "London and Paris call a Kremlin Burnham-Macron call transcript a forgery.", 9.8, rw - 20, [40, 38, 36], false, 1.2);

  // the day in numbers
  const ny = 360;
  hrule(M, ny, CW, INK, 2);
  text(M, ny + 6, "THE DAY IN NUMBERS", 13, NAVY, true);
  text(W - M, ny + 6, "ALL 4 DEC UNLESS NOTED", 9, GREY, true, "r");
  const stats: [string, string, number, RGB][] = [
    ["62", "PAPUA DEAD", 0.62, RED], ["11,000", "DISPLACED", 1, RED],
    ["-6,000", "US JOBS, NOV", 0.6, NAVY], ["4.0%", "US JOBLESS", 0.4, NAVY],
    ["3.7%", "EURO INFLATION", 0.37, TEAL], ["+2.05°", "NOV WARMING", 0.82, GOLD],
    ["39°", "SYDNEY HEAT", 0.78, GOLD], ["700K", "FORD RECALL", 0.95, NAVY],
  ];
  const bw = CW / stats.length;
  stats.forEach(([num, label, frac, c], i) => {
    const bx = M + i * bw;
    if (i > 0) rect(bx - 0.75, ny + 26, 1.5, 52, RULE);
    text(bx + bw / 2, ny + 27, num, 17, c, true, "c");
    text(bx + bw / 2, ny + 48, label, 8.2, GREY, true, "c");
    rect(bx + 10, ny + 66, bw - 20, 5, [224, 218, 200]);
    rect(bx + 10, ny + 66, (bw - 20) * frac, 5, c);
  });
  text(M, ny + 82, "NOVEMBER +2.05°: FIRST MONTH PAST 2° (COPERNICUS, PRELIMINARY, 4 DEC)", 8.6, GOLD, true);
  text(W - M, ny + 82, "SYDNEY 39° UNDER FIRE BANS (WIRE, 4 DEC)", 8.6, GOLD, true, "r");
  hrule(M, ny + 94, CW, INK, 1.6);

  // world map strip
  drawMap(M, 462, CW, 98);

  // three story columns
  const colY = 568, colW = (CW - 24) / 3;
  const cols: [string, RGB, [string, string, string][]][] = [
    ["MIDDLE EAST", RED, [
      ["GAZA FORCE READIES", "A 500-strong stabilisation force readies for Gaza.", "AL JAZEERA"],
      ["GAZA FLOODS SWAMP TENTS", "Floods swamp 20,000 tents; a boy aged 5 dies.", "AL JAZEERA"],
      ["BEIRUT ROADS BLOCKED", "Roads blocked and soldiers wounded in Beirut attacks.", "AP"],
      ["SADR FILLS TAHRIR SQUARE", "Sadr supporters fill Baghdad's Tahrir Square for prayer.", "AL JAZEERA"],
      ["EISENKOT NEARS GOVERNMENT", "Eisenkot nears forming a government without Netanyahu.", "FRANCE 24"],
      ["SYRIA NAVY CHIEF KILLED", "A Houthi strike kills Syria's navy commander.", "AP"],
    ]],
    ["AMERICAS, MONEY AND TECH", NAVY, [
      ["US PAYROLLS FALL 6,000", "November payrolls fall 6,000; unemployment 4.0%.", "BBC"],
      ["TRUMP DEFENDS IRAN WAR", "At the Reagan Library, Trump defends the Iran war.", "AP"],
      ["TRUMP BACKS JENSEN HUANG", "Trump backs Nvidia chief Jensen Huang.", "BBC"],
      ["ANTHROPIC JOINS NASDAQ-100", "Joins the Nasdaq-100 on 21 December.", "NASDAQ"],
      ["FORD RECALLS 700,000", "Ford recalls about 700,000 vehicles.", "BOSTON REPORT"],
      ["LEAFLETS OVER HAVANA", "Leaflets rain over Havana.", "AP"],
      ["DRONE-BOMB VIDEO: MEXICO", "A cartel drone-bombing video grips Mexico.", "AP"],
    ]],
    ["ASIA-PACIFIC, AFRICA, PLANET", TEAL, [
      ["YOON SENTENCE CUT 30 TO 23", "Yoon's sentence is cut from 30 to 23 years.", "AL JAZEERA / YONHAP"],
      ["SARA DUTERTE TESTIFIES", "Sara Duterte takes the stand.", "AL JAZEERA"],
      ["MONKS PROTEST ICJ RULING", "Myanmar monks protest the ICJ ruling.", "AL JAZEERA"],
      ["PNG VOTES 81-25", "Papua New Guinea votes against Bougainville independence.", "RNZ"],
      ["GAMBIA READIES ITS MARBLES", "Marbles readied for Saturday's vote.", "AL JAZEERA"],
      ["FRANCE SENDS SIX HOME", "Returns Amazonian remains after 134 years.", "AL JAZEERA"],
      ["75 STATES: NUCLEAR CONTROL", "75 states urge human control of nuclear weapons.", "AP"],
    ]],
  ];
  cols.forEach(([head, c, items], ci) => {
    const cx = M + ci * (colW + 12);
    if (ci > 0) rect(cx - 6.75, colY, 1.5, 344, RULE);
    text(cx, colY, head, 11.5, c, true);
    hrule(cx, colY + 16, colW, c, 2);
    let sy = colY + 22;
    for (const [t, b, s] of items) {
      sy = story(cx, sy, colW, t, b, s, c);
      sy += 1.5;
    }
  });

  // editor's note + wire
  const ey = 912;
  hrule(M, ey, CW, INK, 2);
  text(M, ey + 7, "EDITOR'S NOTE", 11, RED, true);
  para(M, ey + 22, "A jet down at Hormuz, 62 dead in Papua and a planet past 2°: Friday ran from war to weather. Casualty and war claims are shown as reported, with sources; Kyiv's November figure is unverified.", 9.8, 452, [40, 38, 36], false, 1.25);
  const wx = M + 468;
  rect(wx - 8, ey + 4, 1.5, 74, RULE);
  text(wx, ey + 7, "ALSO ON THE WIRE - 4 DEC", 11, NAVY, true);
  let wy = ey + 22;
  for (const s of [
    "Europe clamps down on the shadow fleet (AP).",
    "Senegal asks TikTok to remove deadly boat-crossing posts (Reuters).",
    "Edmundo Gonzalez returns to Venezuela.",
    "Iran hosts a sanctions summit.",
  ]) wy = para(wx, wy, "• " + s, 9.8, W - M - wx, [40, 38, 36], false, 1.2) + 1;
  hrule(M, 992, CW, INK, 1.6);
  text(W / 2, 997, "AHEAD: GAMBIA VOTES SATURDAY • ANTHROPIC JOINS NASDAQ-100 21 DEC • ALL STORIES FRIDAY 4 DECEMBER 2026 UNLESS NOTED", 8.6, GREY, true, "c");
}

// ---------- downsample 2x, add paper grain, write PNG ----------
const GRAIN = 1;
function render(): Buffer {
  drawPage();
  const out = new Uint8Array(W * H * 3);
  // shared-luminance grain in 2x2 blocks: paper feel, modest entropy
  const grainMap = new Int8Array((W / 2) * (H / 2));
  for (let i = 0; i < grainMap.length; i++)
    grainMap[i] = Math.round((rnd() - 0.5) * 2 * GRAIN);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const g = grainMap[(y >> 1) * (W / 2) + (x >> 1)];
      for (let ch = 0; ch < 3; ch++) {
        let sum = 0;
        for (let dy = 0; dy < SS; dy++)
          for (let dx = 0; dx < SS; dx++)
            sum += px[((y * SS + dy) * SW + x * SS + dx) * 3 + ch];
        out[(y * W + x) * 3 + ch] = Math.max(0, Math.min(255, Math.round(sum / (SS * SS)) + g));
      }
    }
  return encodePng(W, H, out);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + "/entry.png", render());
