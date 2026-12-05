// The World in One Day - Friday 4 December 2026
// Dependency-free Node program: own PNG encoder, drawing surface,
// 5x7 stroke typeface, map, charts and illustrations. No network.
// Two runs write byte-identical output (seeded texture, no clock).
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024, H = 1024;
const px = new Uint8Array(W * H * 4);

// ---------- deterministic rng ----------
let seed = 20261204;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

// ---------- colour helpers ----------
function C(r, g, b, a = 255) { return [r, g, b, a]; }
const INK = C(16, 22, 34), PAPER = C(246, 241, 230), NAVY = C(11, 31, 58);
const GOLD = C(232, 176, 32), RED = C(178, 34, 34), TEAL = C(13, 110, 116);
const SAND = C(216, 178, 112), SKY = C(150, 200, 225), SEA = C(24, 92, 122);
const GREY = C(90, 98, 110), LGREY = C(210, 204, 188), GREEN = C(38, 122, 62);
const PURPLE = C(96, 62, 140), ORANGE = C(214, 110, 28), WHITE = C(255, 255, 255);

function setPx(x, y, c) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = c[3];
}
function blendPx(x, y, c, t) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = px[i] + (c[0] - px[i]) * t;
  px[i + 1] = px[i + 1] + (c[1] - px[i + 1]) * t;
  px[i + 2] = px[i + 2] + (c[2] - px[i + 2]) * t;
  px[i + 3] = 255;
}
function rect(x, y, w, h, c) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) setPx(i, j, c);
}
function rectB(x, y, w, h, c, t) { // blended rect
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) blendPx(i, j, c, t);
}
function frame(x, y, w, h, c, t = 2) {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function line(x0, y0, x1, y1, c, t = 1) {
  const dx = x1 - x0, dy = y1 - y0, n = Math.max(Math.abs(dx), Math.abs(dy), 1);
  for (let i = 0; i <= n; i++) {
    const x = x0 + dx * i / n, y = y0 + dy * i / n;
    for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) setPx(x + a, y + b, c);
  }
}
function disc(cx, cy, r, c) {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++)
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) setPx(x, y, c);
}
function ring(cx, cy, r, c, t = 2) {
  for (let a = 0; a < 360; a += 2) {
    const x = cx + r * Math.cos(a * Math.PI / 180), y = cy + r * Math.sin(a * Math.PI / 180);
    disc(x, y, t, c);
  }
}
function tri(x0, y0, x1, y1, x2, y2, c) {
  const minx = Math.min(x0, x1, x2), maxx = Math.max(x0, x1, x2);
  const miny = Math.min(y0, y1, y2), maxy = Math.max(y0, y1, y2);
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
    const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
    const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
    const g = 1 - a - b;
    if (a >= 0 && b >= 0 && g >= 0) setPx(x, y, c);
  }
}
function poly(pts, c) { for (let i = 1; i + 1 < pts.length; i++) tri(pts[0][0], pts[0][1], pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c); }

// ---------- 5x7 typeface (rows as 5-bit numbers) ----------
const GLYPH = {
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],
  D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
  G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],
  J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,10,4,4,4,10,17],
  Y:[17,10,4,4,4,4,4],Z:[31,1,2,4,8,16,31],
  "0":[14,17,19,21,25,17,14],"1":[4,12,4,4,4,4,14],"2":[14,17,1,2,4,8,31],
  "3":[31,2,4,2,1,17,14],"4":[2,6,10,18,31,2,2],"5":[31,16,30,1,1,17,14],
  "6":[6,8,16,30,17,17,14],"7":[31,1,2,4,8,8,8],"8":[14,17,17,14,17,17,14],
  "9":[14,17,17,15,1,2,12],
  " ":[0,0,0,0,0,0,0],".":[0,0,0,0,0,12,12],",":[0,0,0,0,12,4,8],
  ":":[0,12,12,0,12,12,0],";":[0,12,12,0,12,4,8],"'":[4,4,8,0,0,0,0],
  "-":[0,0,0,31,0,0,0],"/":[1,1,2,4,8,16,16],"(":[2,4,8,8,8,4,2],
  ")":[8,4,2,2,2,4,8],"%":[24,25,2,4,8,19,3],"+":[0,4,4,31,4,4,0],
  "&":[12,18,20,8,21,18,13],"!":[4,4,4,4,4,0,4],"?":[14,17,1,2,4,0,4],
  '"':[10,10,10,0,0,0,0],"<":[2,4,8,16,8,4,2],">":[8,4,2,1,2,4,8],
  "*":[0,21,14,31,14,21,0],"=":[0,0,31,0,31,0,0],"#":[10,31,10,10,31,10,0],
  "°":[14,17,14,0,0,0,0],"$":[4,15,20,14,5,30,4]
};
function textW(s, p) { return s.length * 6 * p - p; }
function drawText(x, y, s, p, c, bold = false) {
  s = s.toUpperCase();
  for (let k = 0; k < s.length; k++) {
    const g = GLYPH[s[k]] || GLYPH[" "];
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
      if (g[r] & (16 >> col)) {
        rect(x + k * 6 * p + col * p, y + r * p, p, p, c);
        if (bold) rect(x + k * 6 * p + col * p + Math.max(1, p >> 1), y + r * p, p, p, c);
      }
    }
  }
}
function wrap(s, maxChars) {
  const words = s.toUpperCase().split(" "), lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; }
    else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawWrapped(x, y, s, p, c, maxChars, lh, bold = false, maxLines = 99) {
  const ls = wrap(s, maxChars).slice(0, maxLines);
  ls.forEach((ln, i) => drawText(x, y + i * lh, ln, p, c, bold));
  return ls.length;
}

// ---------- background ----------
rect(0, 0, W, H, PAPER);
// subtle paper columns shading
for (let x = 0; x < W; x += 8) rectB(x, 0, 1, H, LGREY, 0.10);

// ---------- masthead ----------
rect(0, 0, W, 104, NAVY);
rect(0, 104, W, 5, GOLD);
drawText(22, 14, "THE WORLD IN ONE DAY", 5, WHITE, true);
drawText(22, 58, "FRIDAY 4 DECEMBER 2026", 4, GOLD, true);
drawText(700, 16, "GLOBAL", 3, SKY, true);
drawText(700, 42, "EDITION", 3, SKY, true);
drawText(700, 70, "39 STORIES - 6 CONTINENTS", 1, WHITE, true);
drawText(22, 88, "ALL NEWS FIRST REPORTED 4 DECEMBER 2026 - SOURCED ON PAGE", 1, SKY, true);
ring(968, 42, 26, GOLD, 2); ring(968, 42, 17, SKY, 1);
line(942, 42, 994, 42, SKY, 1); line(968, 16, 968, 68, SKY, 1);

// ---------- hero: Hormuz ----------
const HY = 109, HH = 190;
rect(0, HY, W, HH, C(250, 246, 236));
// illustration left
const IX = 10, IY = HY + 8, IW = 500, IH = HH - 16;
rect(IX, IY, IW, IH, SKY);
for (let j = 0; j < IH; j++) rectB(IX, IY + j, IW, 1, SEA, j / IH * 0.55);
disc(IX + 428, IY + 40, 26, GOLD); ring(IX + 428, IY + 40, 34, GOLD, 2);
// land masses: Arabia (left/bottom) and Iran (top/right)
poly([[IX, IY + 120], [IX + 150, IY + 96], [IX + 240, IY + 128], [IX + 300, IY + 196], [IX, IY + 196]], SAND);
poly([[IX + 250, IY], [IX + 500, IY], [IX + 500, IY + 92], [IX + 380, IY + 66], [IX + 300, IY + 30]], C(196, 152, 96));
for (let i = 0; i < 90; i++) setPx(IX + rnd() * IW, IY + 96 + rnd() * 96, SAND);
// strait label
drawText(IX + 270, IY + 152, "STRAIT OF HORMUZ", 2, WHITE, true);
drawText(IX + 14, IY + 150, "ARABIA", 1, INK, true);
drawText(IX + 400, IY + 14, "IRAN", 1, INK, true);
// tanker
const TX = IX + 120, TY = IY + 108;
rect(TX, TY, 170, 16, C(40, 48, 60)); tri(TX + 170, TY, TX + 196, TY + 8, TX + 170, TY + 16, C(40, 48, 60));
rect(TX + 18, TY - 14, 26, 14, RED); rect(TX + 60, TY - 8, 60, 8, C(70, 80, 95));
for (let i = 0; i < 6; i++) rect(TX + 12 + i * 26, TY + 4, 14, 7, GOLD);
for (let i = 0; i < 14; i++) line(TX - 10 - i * 3, TY + 22 + (i % 3) * 3, TX + 60, TY + 22 + (i % 3) * 3, WHITE, 1);
// mines
for (const [mx, my] of [[330, 120], [360, 140], [300, 150], [390, 118]]) {
  disc(IX + mx, IY + my, 5, INK);
  for (let a = 0; a < 8; a++) line(IX + mx, IY + my, IX + mx + 9 * Math.cos(a), IY + my + 9 * Math.sin(a), INK, 1);
}
// F-16 silhouette + parachute
const JX = IX + 300, JY = IY + 44;
poly([[JX + 84, JY + 13], [JX + 34, JY + 5], [JX + 8, JY + 2], [JX + 2, JY + 15], [JX + 20, JY + 17], [JX + 38, JY + 32], [JX + 60, JY + 19]], C(28, 34, 48));
disc(JX + 58, JY + 10, 3, SKY);
line(JX + 84, JY + 13, JX + 100, JY + 9, C(28, 34, 48), 2);
for (let i = 0; i < 5; i++) line(JX - 30 - i * 9, JY + 16 + i * 2, JX - 22 - i * 9, JY + 20 + i * 2, GREY, 1);
disc(IX + 250, IY + 92, 13, ORANGE);
for (let a = 0; a < 5; a++) line(IX + 238 + a * 6, IY + 96, IX + 250, IY + 112, INK, 1);
rect(IX + 247, IY + 112, 6, 9, RED);
drawText(IX + 168, IY + 140, "PILOT RESCUED", 1, WHITE, true);
frame(IX, IY, IW, IH, NAVY, 2);
// hero text right
const RX = 528;
rect(RX, HY + 8, 486, 26, RED);
drawText(RX + 12, HY + 15, "HEADLINE - ENERGY AT RISK", 2, WHITE, true);
drawWrapped(RX + 4, HY + 44, "US F-16 DOWN NEAR HORMUZ, PILOT RESCUED", 3, INK, 26, 26, true, 3);
rect(RX + 4, HY + 124, 478, 2, GOLD);
drawText(RX + 4, HY + 132, "REUTERS: JET DOWN BY THE STRAIT. SHOT DOWN? UNCLEAR.", 1, INK, true);
drawText(RX + 4, HY + 146, "TANKERS FACE GUNFIRE AND MINES - BUT OIL KEEPS FLOWING.", 1, INK, true);
drawText(RX + 4, HY + 160, "WHY IT MATTERS: THE WORLD'S OIL CHOKEPOINT, TESTED IN A DAY.", 1, TEAL, true);
// chips
for (const [cx, lab] of [[528, "1 PILOT SAFE"], [680, "OIL FLOWING"], [826, "MINES REPORTED"]]) {
  rect(cx, HY + 174, 140, 16, NAVY);
  drawText(cx + 8, HY + 179, lab, 1, GOLD, true);
}

// ---------- map + numbers strip ----------
const SY = HY + HH + 6, SH = 100;
rect(0, SY, 640, SH, NAVY);
drawText(14, SY + 8, "WHERE IT HAPPENED - SIX CONTINENTS", 2, GOLD, true);
// simplified continents (dot-polygons)
function blob(cx, cy, rx, ry, c, n = 260) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
    setPx(cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr, c);
    if (i % 3 === 0) setPx(cx + Math.cos(a) * rx * rr + 1, cy + Math.sin(a) * ry * rr, c);
  }
}
blob(120, SY + 56, 66, 22, TEAL, 900); blob(168, SY + 82, 30, 16, TEAL, 500);      // Americas
blob(320, SY + 42, 46, 13, SAND, 700); blob(330, SY + 74, 34, 18, SAND, 700);      // Europe/Africa
blob(450, SY + 46, 88, 20, GREEN, 1200); blob(530, SY + 76, 32, 13, GREEN, 500);    // Asia/Oceania
blob(592, SY + 86, 18, 8, GREEN, 300);
const marks = [[110, 52, "USA"], [165, 78, "VENEZUELA"], [285, 36, "EUROPE"], [310, 72, "GAMBIA"],
  [405, 44, "HORMUZ"], [445, 34, "UKRAINE"], [500, 52, "SEOUL"], [545, 70, "PAPUA"], [580, 82, "SYDNEY"], [380, 62, "GAZA"]];
for (const [mx, my, lab] of marks) {
  disc(mx, SY + my, 4, RED); ring(mx, SY + my, 7, GOLD, 1);
  drawText(mx + 9, SY + my - 3, lab, 1, WHITE, true);
}
drawText(14, SY + SH - 14, "ASIA - EUROPE - AFRICA - N + S AMERICA - OCEANIA", 1, SKY, true);
// numbers panel
rect(646, SY, 378, SH, C(255, 252, 244)); frame(646, SY, 378, SH, NAVY, 2);
drawText(658, SY + 8, "THE DAY IN NUMBERS", 2, INK, true);
drawText(658, SY + 26, "LOG SCALE *UNVERIFIED - 4.0% JOBLESS +2.05C 39C", 1, GREY, true);
const bars = [
  ["700,000 FORD RECALL", 700000, ORANGE], ["68,104 KYIV CLAIM*", 68104, RED],
  ["20,000 GAZA TENTS", 20000, TEAL], ["11,000 PAPUA FLED", 11000, PURPLE],
  ["6,000 US JOBS LOST", 6000, NAVY], ["500 GAZA FORCE", 500, GREEN],
  ["62 PAPUA DEAD", 62, RED], ["11 UKRAINE DEAD", 11, INK]
];
bars.forEach((b, i) => {
  const y = SY + 38 + i * 7;
  drawText(658, y, b[0], 1, INK, true);
  const bw = Math.max(8, (Math.log10(b[1]) - 1) / 5 * 130);
  rect(850, y, bw, 5, b[2]);
});

// ---------- story grid ----------
const GY = SY + SH + 6;
const stories = [
  ["ASIA", "PAPUA TOLL RISES TO 62", "POLICE/AP: 69 HURT, 11,000 FLED; 39 IN WAMENA", PURPLE],
  ["EUROPE", "RUSSIAN STRIKES KILL 11", "AP: AT LEAST 11 DEAD IN A DAY OF STRIKES", RED],
  ["EUROPE", "KYIV CLAIMS 68,104", "KYIV CLAIM, UNVERIFIED: NOV LOSSES, <20 SQ KM", RED],
  ["EUROPE", "SAROV BLAST KILLS 5", "BBC/AP: NUCLEAR BLAST; RADIATION SAID NORMAL", ORANGE],
  ["EUROPE", "'FORGED' KREMLIN CALL", "LONDON+PARIS: CALL TRANSCRIPT A FORGERY", NAVY],
  ["MIDEAST", "GAZA FORCE OF 500", "AL JAZEERA: STABILISATION FORCE READIES TO DEPLOY", TEAL],
  ["MIDEAST", "GAZA FLOODS SWAMP TENTS", "20,000 TENTS FLOODED; BOY AGED 5 DIES", TEAL],
  ["MIDEAST", "BEIRUT ROADS BLOCKED", "AP: SOLDIERS WOUNDED AS LEBANON ROADS CLOSE", TEAL],
  ["MIDEAST", "SADR FILLS TAHRIR SQUARE", "AL JAZEERA: MASS PRAYER IN BAGHDAD, IRAQ", TEAL],
  ["MIDEAST", "EISENKOT NEARS POWER", "FRANCE24: NEARS GOVERNMENT WITHOUT NETANYAHU", NAVY],
  ["MIDEAST", "HOUTHI KILLS NAVY CHIEF", "AP: SYRIA NAVY COMMANDER KILLED IN STRIKE", RED],
  ["AMERICAS", "US PAYROLLS FALL 6,000", "BBC: NOVEMBER JOBS DOWN; UNEMPLOYMENT 4.0%", NAVY],
  ["AMERICAS", "TRUMP DEFENDS IRAN WAR", "AP: REAGAN LIBRARY SPEECH BACKS WAR POLICY", NAVY],
  ["MONEY", "TRUMP BACKS JENSEN HUANG", "BBC: PRESIDENT DEFENDS NVIDIA CHIEF", GREEN],
  ["MONEY", "ANTHROPIC JOINS INDEX", "NASDAQ: JOINS NASDAQ-100 ON 21 DECEMBER", GREEN],
  ["MONEY", "FORD RECALLS 700,000", "FORD: ABOUT 700K VEHICLES RECALLED", ORANGE],
  ["AMERICAS", "LEAFLETS OVER HAVANA", "AP: LEAFLETS RAIN OVER CUBA CAPITAL", PURPLE],
  ["S AMERICA", "GONZALEZ RETURNS HOME", "EDMUNDO GONZALEZ BACK IN VENEZUELA", PURPLE],
  ["AMERICAS", "CARTEL DRONE-BOMB VIDEO", "AP: MEXICO GRIPPED BY DRONE ATTACK FOOTAGE", RED],
  ["EUROPE", "EURO INFLATION AT 3.7%", "EUROSTAT: NOVEMBER RATE SEEN EASING TO 3.7%", GREEN],
  ["ASIA", "YOON TERM CUT TO 23 YRS", "YONHAP: EX-PRESIDENT SENTENCE CUT FROM 30 YEARS", NAVY],
  ["ASIA", "DUTERTE TAKES THE STAND", "AL JAZEERA: SARA DUTERTE TESTIFIES", NAVY],
  ["ASIA", "MONKS PROTEST ICJ RULING", "AL JAZEERA: MYANMAR MONKS REJECT ICJ RULING", ORANGE],
  ["OCEANIA", "PNG VOTES 81-25", "RNZ: BOUGAINVILLE INDEPENDENCE REJECTED", TEAL],
  ["AFRICA", "GAMBIA MARBLE VOTE NEARS", "AL JAZEERA: MARBLES READY FOR SATURDAY POLL", GOLD],
  ["S AMERICA", "FRANCE RETURNS REMAINS", "AL JAZEERA: SIX SENT HOME AFTER 134 YEARS", PURPLE],
  ["PLANET", "NOVEMBER PAST 2C: +2.05C", "COPERNICUS: FIRST MONTH PAST 2C WARMING", RED],
  ["OCEANIA", "SYDNEY BAKES AT 39C", "FIRE BANS AS HEAT HITS 39 DEGREES", ORANGE],
  ["PLANET", "75 STATES ON NUCLEAR", "AP/UN: KEEP HUMAN CONTROL OF NUCLEAR WEAPONS", NAVY],
  ["EUROPE", "SHADOW FLEET CLAMPDOWN", "AP: EUROPE CLAMPS DOWN ON SHADOW FLEET", TEAL]
];
const colX = [8, 346, 684], colW = 332, cardH = 44;
const colHeads = ["WAR + MIDEAST", "WORLD + MONEY", "ASIA-PACIFIC + PLANET"];
// reorder into columns: col0 war/mideast (stories 0..10 -> 10), col1 world/money, col2 asia-pacific
const cols = [
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  [11, 12, 13, 14, 15, 16, 17, 18, 19, 29],
  [0, 20, 21, 22, 23, 24, 25, 26, 27, 28]
];
cols.forEach((idxs, ci) => {
  const x = colX[ci];
  rect(x, GY, colW, 22, NAVY);
  drawText(x + 10, GY + 6, colHeads[ci], 2, GOLD, true);
  idxs.forEach((si, ri) => {
    const y = GY + 26 + ri * cardH;
    const [region, title, detail, col] = stories[si];
    rect(x, y, colW, cardH - 3, WHITE);
    rect(x, y, 6, cardH - 3, col);
    frame(x, y, colW, cardH - 3, LGREY, 1);
    disc(x + 20, y + 11, 8, col);
    drawText(x + 17, y + 8, String(si + 2), 1, WHITE, true);
    drawText(x + 34, y + 5, region, 1, col, true);
    drawText(x + 34, y + 14, title.slice(0, 24), 2, INK, true);
    drawText(x + 34, y + 31, detail.slice(0, 49), 1, GREY, true);
  });
});

// ---------- editor's note ----------
const EY = GY + 26 + 10 * cardH + 4;
rect(8, EY, 1008, 44, C(255, 248, 220)); frame(8, EY, 1008, 44, GOLD, 2);
drawText(20, EY + 7, "EDITOR'S NOTE", 2, RED, true);
drawWrapped(20, EY + 24, "HORMUZ SHOWED HOW FAST ENERGY, WAR AND TRADE COLLIDE. FROM PAPUA TO GAZA TO SYDNEY, 4 DECEMBER WAS A DAY OF STRAITS UNDER PRESSURE, CITIES UNDER STRAIN, AND A PLANET PAST 2C.", 1, INK, 164, 10, true, 2);

// ---------- wire ticker ----------
const TY2 = EY + 50;
rect(0, TY2, W, H - TY2, RED);
drawText(14, TY2 + 8, "THE WIRE - ALSO ON 4 DECEMBER", 2, GOLD, true);
drawWrapped(14, TY2 + 28, "THAMES WATER CRISIS - ITALY STRIKE - ENGLAND FLU SURGE - SUDAN UPDATE - HERSHEY MOVE - UK RANSOM PLAN - IRAN SANCTIONS SUMMIT - SENEGAL ASKS TIKTOK TO CUT DEADLY BOAT VIDEOS (REUTERS)", 1, WHITE, 164, 11, true, 2);
drawText(14, H - 16, "SOURCES: REUTERS - AP - BBC - AL JAZEERA - FRANCE24 - RNZ - EUROSTAT - COPERNICUS - NASDAQ - CASUALTY CLAIMS AS REPORTED", 1, GOLD, true);

// ---------- print texture (seeded grain + halftone) ----------
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 4;
  const g = (rnd() - 0.5) * 1.1 + ((x * 7 + y * 13) % 5 - 2) * 1.2 + ((x + y) % 4 === 0 ? 2 : 0);
  px[i] = Math.max(0, Math.min(255, px[i] + g));
  px[i + 1] = Math.max(0, Math.min(255, px[i + 1] + g * 0.8));
  px[i + 2] = Math.max(0, Math.min(255, px[i + 2] + g * 0.6));
}

// ---------- PNG encoder ----------
const CRC_T = new Int32Array(256);
for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c; }
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC_T[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  const ro = y * (1 + W * 4);
  raw[ro] = 1; // Sub filter
  for (let x = 0; x < W * 4; x++) {
    const cur = px[y * W * 4 + x];
    const left = x >= 4 ? px[y * W * 4 + x - 4] : 0;
    raw[ro + 1 + x] = (cur - left) & 255;
  }
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0))
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log("wrote entry.png", png.length, "bytes");
