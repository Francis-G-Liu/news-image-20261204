// The World in One Day — Friday 4 December 2026 (r6)
// Dependency-free Node program: own PNG encoder, canvas, bitmap typeface.
// Writes a deterministic 1024x1024 front-page infographic to entry.png.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024, H = 1024;
const px = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
const C = {
  paper: [246, 242, 233] as RGB, ink: [22, 26, 34] as RGB,
  navy: [13, 33, 62] as RGB, navy2: [18, 52, 96] as RGB,
  red: [178, 34, 34] as RGB, gold: [196, 138, 28] as RGB,
  teal: [14, 116, 120] as RGB, green: [34, 120, 70] as RGB,
  purple: [92, 62, 140] as RGB, slate: [74, 84, 98] as RGB,
  light: [255, 253, 248] as RGB, mid: [232, 226, 212] as RGB,
  sky: [150, 196, 228] as RGB, sea: [38, 110, 168] as RGB,
  sand: [226, 199, 143] as RGB, orange: [216, 110, 34] as RGB,
};

function setP(x: number, y: number, c: RGB) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) setP(i, j, c);
}
function frame(x: number, y: number, w: number, h: number, c: RGB, t = 2) {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 2) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let k = 0; k <= n; k++) {
    const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n);
    rect(x - (t >> 1), y - (t >> 1), t, t, c);
  }
}
function disc(cx: number, cy: number, r: number, c: RGB) {
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++)
    if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) setP(x, y, c);
}
function ring(cx: number, cy: number, r: number, c: RGB, t = 3) {
  for (let y = cy - r - t; y <= cy + r + t; y++) for (let x = cx - r - t; x <= cx + r + t; x++) {
    const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
    if (Math.abs(d - r) <= t / 2) setP(x, y, c);
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB) {
  const minx = Math.min(x0, x1, x2), maxx = Math.max(x0, x1, x2);
  const miny = Math.min(y0, y1, y2), maxy = Math.max(y0, y1, y2);
  const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  if (den === 0) return;
  for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
    const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / den;
    const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / den;
    if (a >= 0 && b >= 0 && a + b <= 1) setP(x, y, c);
  }
}

// 5x7 bitmap typeface (rows top to bottom, 5 bits each)
const FONT: Record<string, number[]> = {
  "A": [14,17,17,31,17,17,17], "B": [30,17,17,30,17,17,30], "C": [14,17,16,16,16,17,14],
  "D": [30,17,17,17,17,17,30], "E": [31,16,16,30,16,16,31], "F": [31,16,16,30,16,16,16],
  "G": [14,17,16,23,17,17,15], "H": [17,17,17,31,17,17,17], "I": [14,4,4,4,4,4,14],
  "J": [7,2,2,2,2,18,12], "K": [17,18,20,24,20,18,17], "L": [16,16,16,16,16,16,31],
  "M": [17,27,21,21,17,17,17], "N": [17,25,21,19,17,17,17], "O": [14,17,17,17,17,17,14],
  "P": [30,17,17,30,16,16,16], "Q": [14,17,17,17,21,18,13], "R": [30,17,17,30,20,18,17],
  "S": [15,16,16,14,1,1,30], "T": [31,4,4,4,4,4,4], "U": [17,17,17,17,17,17,14],
  "V": [17,17,17,17,17,10,4], "W": [17,17,17,21,21,27,17], "X": [17,10,4,4,4,10,17],
  "Y": [17,17,10,4,4,4,4], "Z": [31,1,2,4,8,16,31],
  "0": [14,17,19,21,25,17,14], "1": [4,12,4,4,4,4,14], "2": [14,17,1,6,8,16,31],
  "3": [31,2,4,2,1,17,14], "4": [2,6,10,18,31,2,2], "5": [31,16,30,1,1,17,14],
  "6": [6,8,16,30,17,17,14], "7": [31,1,2,4,8,8,8], "8": [14,17,17,14,17,17,14],
  "9": [14,17,17,15,1,2,12],
  " ": [0,0,0,0,0,0,0], ".": [0,0,0,0,0,12,12], ",": [0,0,0,0,12,4,8],
  ":": [0,12,12,0,12,12,0], ";": [0,12,12,0,12,4,8], "!": [4,4,4,4,4,0,4],
  "?": [14,17,1,6,4,0,4], "'": [4,4,8,0,0,0,0], '"': [10,10,10,0,0,0,0],
  "-": [0,0,0,31,0,0,0], "/": [1,1,2,4,8,16,16], "(": [2,4,8,8,8,4,2],
  ")": [8,4,2,2,2,4,8], "+": [0,4,4,31,4,4,0], "%": [24,25,2,4,8,19,3],
  "&": [12,18,20,8,21,18,13], "$": [4,15,20,14,5,30,4], "#": [10,10,31,10,31,10,10],
  "*": [0,21,14,31,14,21,0], "=": [0,0,31,0,31,0,0], "<": [2,4,8,16,8,4,2],
  ">": [8,4,2,1,2,4,8], "_": [0,0,0,0,0,0,31], "@": [14,17,23,21,23,16,14],
};
function textW(s: string, sc: number) { return s.length * 6 * sc - sc; }
function text(x: number, y: number, s: string, c: RGB, sc = 2, bold = false) {
  let cx = x;
  for (const chRaw of s.toUpperCase()) {
    const g = FONT[chRaw] ?? FONT["?"];
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
      if ((g[r] >> (4 - col)) & 1) {
        rect(cx + col * sc, y + r * sc, sc, sc, c);
        if (bold) rect(cx + col * sc + 1, y + r * sc, sc, sc, c);
      }
    }
    cx += 6 * sc;
  }
}
function textC(cx: number, y: number, s: string, c: RGB, sc = 2, bold = false) {
  text(Math.round(cx - textW(s, sc) / 2), y, s, c, sc, bold);
}
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(" "); const out: string[] = []; let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars && cur) { out.push(cur); cur = w; }
    else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  return out;
}

// Deterministic grain so flat panels do not look sterile (seeded, same every run)
let seed = 20261204;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
function grain(x: number, y: number, w: number, h: number, amt: number) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    const v = Math.round((rnd() - 0.5) * 2 * amt);
    const k = (j * W + i) * 3;
    px[k] = Math.max(0, Math.min(255, px[k] + v));
    px[k + 1] = Math.max(0, Math.min(255, px[k + 1] + v));
    px[k + 2] = Math.max(0, Math.min(255, px[k + 2] + v));
  }
}

// ---- Story data: every item happened or was first reported 4 Dec 2026 ----
type Story = { tag: string; title: string; src: string; col: RGB };
const COL1: Story[] = [
  { tag: "UKRAINE", title: "RUSSIAN STRIKES KILL AT LEAST 11 IN A DAY", src: "AP", col: C.red },
  { tag: "UKRAINE", title: "KYIV CLAIMS 68,104 RUSSIAN LOSSES IN NOV", src: "KYIV CLAIM, UNVERIFIED", col: C.red },
  { tag: "RUSSIA", title: "SAROV NUCLEAR BLAST KILLS 5, LEVELS NORMAL", src: "AP / BBC", col: C.red },
  { tag: "EUROPE", title: "LONDON + PARIS CALL KREMLIN TRANSCRIPT FAKE", src: "AP", col: C.navy2 },
  { tag: "EUROPE", title: "EUROPE TIGHTENS SHADOW-FLEET CLAMPDOWN", src: "AP", col: C.navy2 },
  { tag: "EUROPE", title: "EURO INFLATION SEEN EASING TO 3.7%", src: "EUROSTAT", col: C.navy2 },
  { tag: "WORLD", title: "75 STATES URGE HUMAN CONTROL OF NUKES", src: "AP / UN", col: C.teal },
  { tag: "PLANET", title: "NOVEMBER PASSES 2C AT ABOUT +2.05C", src: "COPERNICUS, PRELIM", col: C.green },
  { tag: "AUSTRALIA", title: "SYDNEY BAKES AT 39C UNDER FIRE BANS", src: "AP", col: C.orange },
  { tag: "FRANCE", title: "REMAINS SENT HOME AFTER 134 YEARS", src: "AL JAZEERA", col: C.navy2 },
];
const COL2: Story[] = [
  { tag: "GAZA", title: "500-STRONG STABILISATION FORCE READIES", src: "AL JAZEERA", col: C.teal },
  { tag: "GAZA", title: "FLOODS SWAMP 20,000 TENTS, BOY 5 DIES", src: "AP", col: C.teal },
  { tag: "LEBANON", title: "BEIRUT ROADS BLOCKED, SOLDIERS WOUNDED", src: "AP / AL JAZEERA", col: C.teal },
  { tag: "IRAQ", title: "SADR FILLS BAGHDAD TAHRIR SQUARE", src: "AL JAZEERA", col: C.teal },
  { tag: "ISRAEL", title: "EISENKOT NEARS GOVT WITHOUT NETANYAHU", src: "FRANCE 24", col: C.teal },
  { tag: "RED SEA", title: "HOUTHI STRIKE KILLS SYRIA NAVY CHIEF", src: "AP", col: C.red },
  { tag: "USA JOBS", title: "PAYROLLS FALL 6,000, JOBLESS AT 4.0%", src: "BBC", col: C.navy2 },
  { tag: "USA", title: "TRUMP DEFENDS IRAN WAR AT REAGAN LIBRARY", src: "AP", col: C.navy2 },
  { tag: "USA TECH", title: "TRUMP BACKS NVIDIA CHIEF JENSEN HUANG", src: "BBC", col: C.purple },
  { tag: "USA", title: "FORD RECALLS ABOUT 700,000 VEHICLES", src: "AP", col: C.slate },
];
const COL3: Story[] = [
  { tag: "TECH", title: "ANTHROPIC JOINS NASDAQ-100 ON 21 DEC", src: "NASDAQ", col: C.purple },
  { tag: "CUBA", title: "LEAFLETS RAIN OVER HAVANA FROM PLANE", src: "AP", col: C.orange },
  { tag: "VENEZUELA", title: "EDMUNDO GONZALEZ RETURNS HOME", src: "AP", col: C.orange },
  { tag: "MEXICO", title: "CARTEL DRONE-BOMB VIDEO GRIPS NATION", src: "AP", col: C.red },
  { tag: "S KOREA", title: "YOON SENTENCE CUT FROM 30 TO 23 YEARS", src: "AL JAZEERA / YONHAP", col: C.teal },
  { tag: "PHILIPPINES", title: "SARA DUTERTE TAKES THE STAND", src: "AL JAZEERA", col: C.teal },
  { tag: "MYANMAR", title: "MONKS PROTEST ICJ RULING IN STREETS", src: "AL JAZEERA", col: C.teal },
  { tag: "OCEANIA", title: "PNG VOTES 81-25 AGAINST BOUGAINVILLE", src: "RNZ", col: C.green },
  { tag: "GAMBIA", title: "MARBLES READY FOR SATURDAY VOTE", src: "AL JAZEERA / FRANCE 24", col: C.gold },
  { tag: "SENEGAL", title: "TIKTOK ASKED TO CUT DEADLY BOAT VIDEOS", src: "REUTERS", col: C.gold },
];

function storyCard(x: number, y: number, w: number, s: Story, n: number) {
  rect(x + 3, y + 3, w, 48, C.mid); // soft drop shadow
  rect(x, y, w, 48, C.light);
  rect(x, y, 8, 48, s.col);
  frame(x, y, w, 48, C.mid, 1);
  // tag chip
  const chip = `${n} ${s.tag}`;
  rect(x + 12, y + 3, textW(chip, 1) + 10, 11, s.col);
  text(x + 17, y + 5, chip, C.light, 1, true);
  const lines = wrap(s.title, 24).slice(0, 2);
  lines.forEach((ln, i) => text(x + 12, y + 16 + i * 15, ln, C.ink, 2, true));
  if (lines.length === 1) text(x + 12, y + 31, "", C.ink, 2, true);
  text(x + w - textW(`4 DEC 2026 - ${s.src}`, 1) - 8, y + 5, `4 DEC 2026 - ${s.src}`, C.slate, 1, false);
}
function sectionHead(x: number, y: number, w: number, label: string, c: RGB) {
  rect(x, y, w, 22, c);
  text(x + 8, y + 4, label, C.light, 2, true);
  text(x + w - textW("4 DEC 2026", 1) - 8, y + 7, "4 DEC 2026", C.light, 1, true);
}

function drawHero() {
  // Left hero: Hormuz
  const hx = 16, hy = 124, hw = 600, hh = 176;
  rect(hx, hy, hw, hh, C.light); frame(hx, hy, hw, hh, C.navy, 3);
  rect(hx, hy, hw, 26, C.red);
  text(hx + 10, hy + 5, "TOP STORY - STRAIT OF HORMUZ", C.light, 2, true);
  text(hx + hw - textW("4 DEC 2026", 2) - 10, hy + 5, "4 DEC 2026", C.light, 2, true);
  // sea + strait illustration: sky gradient, strait, tanker, jet, parachute
  for (let j = 0; j < 78; j++) {
    const t = j / 78;
    const cc: RGB = [Math.round(150 - 90 * t), Math.round(196 - 70 * t), Math.round(228 - 40 * t)];
    rect(hx + 10, hy + 34 + j, 300, 1, cc);
  }
  disc(hx + 282, hy + 48, 11, C.gold); ring(hx + 282, hy + 48, 15, C.gold, 2);
  tri(hx + 10, hy + 34, hx + 150, hy + 34, hx + 90, hy + 84, C.sand);
  tri(hx + 310, hy + 112, hx + 190, hy + 112, hx + 250, hy + 62, C.sand);
  tri(hx + 10, hy + 34, hx + 150, hy + 34, hx + 90, hy + 84, C.sand);
  // waves
  for (let k = 0; k < 14; k++) {
    const wx = hx + 30 + (k % 5) * 58, wy = hy + 96 + Math.floor(k / 5) * 6;
    line(wx, wy, wx + 22, wy, C.light, 2);
  }
  // tanker (large, centre of strait)
  rect(hx + 140, hy + 88, 110, 14, C.ink);
  tri(hx + 250, hy + 88, hx + 262, hy + 95, hx + 250, hy + 102, C.ink);
  rect(hx + 150, hy + 80, 52, 8, C.orange); rect(hx + 206, hy + 80, 30, 8, C.red);
  rect(hx + 232, hy + 74, 16, 14, C.light); frame(hx + 232, hy + 74, 16, 14, C.ink, 1);
  // F-16 silhouette diving left, parachute + rescue ring right
  tri(hx + 58, hy + 62, hx + 118, hy + 50, hx + 70, hy + 74, C.navy);
  tri(hx + 78, hy + 60, hx + 66, hy + 44, hx + 92, hy + 58, C.navy);
  tri(hx + 104, hy + 54, hx + 124, hy + 60, hx + 106, hy + 64, C.navy);
  line(hx + 52, hy + 66, hx + 34, hy + 72, C.light, 3);
  for (let a = 0; a <= 10; a++) {
    const ang = Math.PI * a / 10;
    disc(Math.round(hx + 196 + Math.cos(ang) * 16), Math.round(hy + 58 - Math.sin(ang) * 8), 2, C.red);
  }
  line(hx + 182, hy + 58, hx + 196, hy + 74, C.ink, 1);
  line(hx + 210, hy + 58, hx + 196, hy + 74, C.ink, 1);
  disc(hx + 196, hy + 76, 4, C.ink);
  ring(hx + 196, hy + 86, 8, C.gold, 3);
  text(hx + 10, hy + 116, "TANKERS FACE GUNFIRE", C.red, 2, true);
  // hero text right of illustration
  const tx = hx + 322;
  wrap("US F-16 GOES DOWN NEAR HORMUZ", 21).forEach((ln, i) =>
    text(tx, hy + 36 + i * 20, ln, C.ink, 2, true));
  text(tx, hy + 82, "PILOT RESCUED. SHOT DOWN?", C.slate, 1, true);
  text(tx, hy + 94, "STILL UNCLEAR. TANKERS FACE", C.slate, 1, false);
  text(tx, hy + 106, "GUNFIRE + MINES AS OIL FLOWS.", C.slate, 1, false);
  rect(tx, hy + 122, 258, 20, C.navy);
  text(tx + 8, hy + 126, "4 DEC 2026 - REUTERS", C.light, 1, true);
  text(hx + 10, hy + 150, "OIL KEEPS FLOWING THROUGH THE STRAIT", C.navy2, 2, true);
  text(hx + 10, hy + 166, "", C.ink, 1, false);

  // Right hero: Papua + day in numbers
  const rx = 624, ry = 124, rw = 384;
  rect(rx, ry, rw, 88, C.navy); frame(rx, ry, rw, 88, C.gold, 3);
  text(rx + 10, ry + 6, "PAPUA, INDONESIA", C.gold, 2, true);
  text(rx + rw - textW("4 DEC 2026", 1) - 10, ry + 9, "4 DEC 2026", C.light, 1, true);
  text(rx + 10, ry + 28, "UNREST TOLL RISES TO 62 DEAD", C.light, 2, true);
  text(rx + 10, ry + 50, "69 INJURED - 11,000 DISPLACED", C.sky, 1, true);
  text(rx + 10, ry + 64, "39 DEATHS IN WAMENA - POLICE / AP", C.sky, 1, false);
  rect(rx, ry + 96, rw, 80, C.light); frame(rx, ry + 96, rw, 80, C.navy, 2);
  text(rx + 10, ry + 102, "THE DAY IN NUMBERS", C.navy, 2, true);
  const nums: [string, string][] = [["62", "PAPUA DEAD"], ["20K", "TENTS FLOODED"], ["-6K", "US JOBS"], ["+2.05C", "NOV HEAT"]];
  nums.forEach((nm, i) => {
    const nx = rx + 12 + i * 94;
    text(nx, ry + 126, nm[0], C.red, 2, true);
    text(nx, ry + 148, nm[1], C.slate, 1, true);
    if (i < 3) rect(nx + 84, ry + 126, 2, 36, C.mid);
  });
  // mini bars under numbers
  [62, 48, 30, 70].forEach((v, i) => rect(rx + 12 + i * 94, ry + 166, Math.round(v * 0.9), 5, C.teal));
}

function drawMap(y: number) {
  rect(16, y, 992, 58, C.navy2); frame(16, y, 992, 58, C.navy, 2);
  text(26, y + 5, "WHERE IT HAPPENED", C.light, 2, true);
  text(26 + textW("WHERE IT HAPPENED ", 2), y + 5, "- 4 DEC 2026", C.gold, 2, true);
  // dotted continents kept below the title line
  const blobs: [number, number, number][] = [
    [110, 33, 10], [170, 38, 7], [330, 32, 9], [390, 36, 11], [510, 33, 8],
    [565, 37, 9], [665, 33, 9], [740, 38, 6], [845, 35, 7], [935, 39, 5],
  ];
  for (const [bx, by, br] of blobs) {
    for (let j = -br; j <= br; j += 4) for (let i = -br; i <= br; i += 4)
      if (i * i + j * j <= br * br) disc(16 + bx + i, y + by + j, 1, C.sky);
  }
  const pins: [number, string][] = [[140, "AMERICAS"], [360, "EUROPE"], [535, "AFRICA"], [685, "ASIA"], [875, "OCEANIA"]];
  for (const [pxx, lab] of pins) {
    disc(16 + pxx, y + 38, 4, C.gold); ring(16 + pxx, y + 38, 7, C.gold, 2);
    text(16 + pxx - Math.round(textW(lab, 1) / 2), y + 48, lab, C.light, 1, true);
  }
  text(16 + 992 - textW("6 CONTINENTS", 1) - 12, y + 5, "6 CONTINENTS", C.sky, 1, true);
}

function draw() {
  rect(0, 0, W, H, C.paper);
  grain(0, 0, W, H, 3); // newsprint texture under everything, text stays crisp on top
  // Masthead
  rect(0, 0, W, 92, C.navy);
  rect(0, 88, W, 4, C.gold);
  textC(512, 10, "THE WORLD IN ONE DAY", C.light, 5, true);
  textC(512, 52, "FRIDAY 4 DECEMBER 2026 - WORLD NEWS SUMMED UP", C.gold, 2, true);
  text(16, 74, "ONE DAY - ONE IMAGE", C.sky, 1, true);
  const rtxt = "32 STORIES - 6 CONTINENTS";
  text(W - 16 - textW(rtxt, 1), 74, rtxt, C.sky, 1, true);
  // Date bar
  rect(16, 100, 992, 18, C.gold);
  textC(512, 104, "EVERY STORY BELOW HAPPENED OR WAS FIRST REPORTED ON 4 DECEMBER 2026", C.navy, 1, true);

  drawHero();

  // Three columns of story cards
  const colX = [16, 356, 696], colW = 312, top = 308;
  sectionHead(colX[0], top, colW, "EUROPE + PLANET", C.navy2);
  sectionHead(colX[1], top, colW, "MIDDLE EAST + USA", C.teal);
  sectionHead(colX[2], top, colW, "ASIA + WORLD", C.purple);
  COL1.forEach((s, i) => storyCard(colX[0], top + 28 + i * 51, colW, s, i + 3));
  COL2.forEach((s, i) => storyCard(colX[1], top + 28 + i * 51, colW, s, i + 13));
  COL3.forEach((s, i) => storyCard(colX[2], top + 28 + i * 51, colW, s, i + 23));

  drawMap(852);

  // Wire ticker
  rect(16, 918, 992, 62, C.ink); frame(16, 918, 992, 62, C.gold, 2);
  rect(16, 918, 150, 62, C.red);
  text(28, 928, "THE WIRE", C.light, 2, true);
  text(28, 950, "4 DEC 2026", C.light, 1, true);
  text(178, 924, "ALSO ON 4 DEC: IRAN SANCTIONS SUMMIT - THAMES WATER - ITALY STRIKE - ENGLAND FLU", C.light, 1, true);
  text(178, 938, "SUDAN - HERSHEY - ENCRYPTION + UK RANSOM PLANS - COMING: GAMBIA VOTE SAT, ANTHROPIC 21 DEC", C.sky, 1, false);
  text(178, 952, "CASUALTY + WAR CLAIMS SHOWN AS REPORTED, WITH SOURCES NAMED ON EVERY STORY", C.gold, 1, true);
  text(178, 966, "", C.light, 1, false);

  // Footer
  textC(512, 988, "SOURCES: REUTERS - AP - BBC - AL JAZEERA - FRANCE 24 - RNZ - EUROSTAT - COPERNICUS - NASDAQ", C.slate, 1, true);
  textC(512, 1002, "FRIDAY 4 DECEMBER 2026 - THE WORLD IN ONE DAY", C.navy, 1, true);

  // print grain on the big dark panels (drawn after, kept off body text)
  grain(0, 0, W, 92, 3);
  grain(624, 124, 384, 88, 3);
  grain(16, 918, 992, 62, 3);
}

// ---- PNG encoder (filter 0 rows, zlib deflate) ----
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
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0)),
  ]);
}

draw();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePNG());
console.log("wrote entry.png 1024x1024");
