import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W, SCALE, ROADS, LAKES, BRIDGE, BUILDINGS, OPEN, VM_STEPS } from '../../shared/ashram-map.js';
import { smooth, clamp, rng, canvasTex, Builder, clock } from './util.js';

const [VX, VZ] = W(866, 600);
const lakeBlobs = LAKES.flatMap(l => l.blobs.map(([x, y, r]) => [...W(x, y), r * SCALE]));
export const HALF = [660, 520];
export const lakeDist = (x, z) => { let d = 1e9; for (const [a, b, r] of lakeBlobs) d = Math.min(d, Math.hypot(x - a, z - b) - r); return d; }; // <0 = water
// Levels on the Dhyan Mandir side: down from Vrindavan to just below Dhyan Mandir, level past it, then down again to Gate 4.
const yagY = px => px > 1300 ? -.8 - 6.2 * clamp((1600 - px) / 300, 0, 1) : -7 - .3 * (1300 - px) / 287; // Yagnashala Road
const LOW_Y = -11.6, GAU_Y = -12.7, RSINK = 12.4, pipeY = (px, v) => px > 980 ? PIPE_Y + (v - PIPE_Y) * smooth(1350, 1680, px) : px > 800 ? LOW_Y + (PIPE_Y - LOW_Y) * (px - 800) / 180 : LOW_Y + (v - LOW_Y) * (1 - smooth(-60, 330, px)); // the public road runs down from Gate 4, then level past Radha Kunj and Panchakarma; RSINK: how far that side lies below the older ground
const PIPE_Y = -8.6, gate4Y = (py, top) => py < 461 ? PIPE_Y + (-7.3 - PIPE_Y) * clamp((py - 376) / 85, 0, 1) : -7.3 + (top + 7.3) * clamp((py - 461) / 264, 0, 1); // Gate 4 Road, top = level at the crossing
export const stepY = (s, L, end) => { const V = VM_STEPS, [a, b] = V.rest, f = (p, q, u, v) => u + (v - u) * clamp((s - p) / (q - p), 0, 1); return s < a ? f(0, a, V.low, V.restY) : s < b ? V.restY : s < V.flight ? f(b, V.flight, V.restY, V.mid) : f(V.flight, L, V.mid, end); }; // steps, a landing 5 m up at the juice center, steps again, then the path
const TOP = [[1060, -2], [1185, 2.6], [1212, 3.2], [1290, 8.2], [1318, 9.2], [1400, 13.6], [1450, 14.4]], SUMERU_Y = 18.2, climbY = y => { let k = 1; while (k < TOP.length - 1 && TOP[k][0] < y) k++; const [a, u] = TOP[k - 1], [b, v] = TOP[k]; return u + (v - u) * clamp((y - a) / (b - a), 0, 1); }; // the road climbs from Vasuki past Vasista and Mahalakshmi Mantap to the top of the hill at Sumeru Mantap and Gate 1
const GATE1_Y = 9.2, eastY = x => 14.4 + (GATE1_Y - 14.4) * clamp((x - 552) / 78, 0, 1); // from the hilltop the road runs down past the Post Office and SBI to Gate 1
const KUTIR_Y = -2, UNDER = 3.6; // level of the Kutir road along Vasuki, and how far the ground behind the building lies below it
const VDS_Y = 6.8, GPV = W(1500, 586), GATE5 = 14, SINK = 5, CLIMB = [1612, 1200, 6.7]; // GATE5: how far the main avenue drops from Gate 5 to Guru Paduka Vanam
function rawHeight(x, z) { // the natural lie of the land, before roads and building plots are levelled
  const ld = lakeDist(x, z), calm = smooth(6, 80, ld);
  let h = 4.6 * Math.sin(x / 104 + 1) * Math.cos(z / 118 + .4) + 2.3 * Math.sin(x / 55 + z / 72) + 1.1 * Math.sin(z / 37 - x / 61);
  h += 7.5 * (1 - smooth(-430, -215, z)); // western side climbs toward the Shiva temple and Gaushala
  h *= calm;
  const v = Math.hypot(x - VX, z - VZ); h += (13 - h * .6) * (1 - smooth(24, 98, v)); // Mantap hill
  if (Math.hypot(x - GPV[0], z - GPV[1]) < 160) h -= SINK * (1 - smooth(4, 52, ld)); // Guru Paduka Vanam lies in a hollow below the road
  h += 2.4 * (1 - smooth(60, 170, Math.hypot(x - 78, z + 24))); // the chowk and Dhyan Mandir stand higher
  h += GATE5 * clamp((z - 8) / 192, 0, 1) * (1 - smooth(80, 260, Math.abs(x - 378))); // Gate 5 stands high; the road runs gently down to the lake
  h += 4.2 * (1 - smooth(24, 85, Math.hypot(x - 441, (z + 135) * .7))); // Gate 7 offices sit one step up
  h += 8 * (1 - smooth(30, 105, Math.hypot(x - 168, z - 84))); // the rise with the upper Vishala Cafe
  { const X = x / SCALE + 1000, Y = z / SCALE + 740, k = smooth(740, 980, X) * (1 - smooth(1350, 1680, X)) * smooth(235, 335, Y) * (1 - smooth(410, 490, Y)) * smooth(6, 40, ld); h += (-8 + h * .2 - h) * k; } // low ground outside Gate 4
  { let k = 0; for (const [a, b] of [[480, 690], [510, 600], [560, 530], [620, 470], [700, 430], [780, 415]]) k = Math.max(k, 1 - smooth(22, 95, Math.hypot(x - (a - 1000) * SCALE, z - (b - 740) * SCALE))); h -= 3.6 * k * smooth(6, 40, ld); } // the land falls away along the kitchen road to Gate 3
  { let k = 0; for (const [a, b] of [[450, 780], [450, 860], [450, 940], [450, 1020], [450, 1100], [448, 1150]]) k = Math.max(k, 1 - smooth(20, 68, Math.hypot(x - (a - 1000) * SCALE, z - (b - 740) * SCALE))); h += (-5.9 + .2 * h - h) * k; } // low ground on the public side, from Gate 3 down to Gate 2
  { const X = x / SCALE + 1000, Y = z / SCALE + 740; h += 6 * smooth(541, 598, X) * (1 - smooth(628, 690, X)) * smooth(735, 775, Y) * (1 - smooth(1210, 1262, Y));
    const a = 455 - 60 * smooth(1200, 1420, Y), k = smooth(1060, 1130, Y) * (1 - smooth(1500, 1680, Y)) * smooth(a, a + 55, X) * (1 - smooth(680, 860, X)); h += (climbY(Y) - 5.2 * Math.max(smooth(1456, 1490, Y), smooth(560, 625, X) * smooth(1395, 1450, Y)) + (X > 545 ? h * .3 : h * .1) * (1 - smooth(1400, 1460, Y)) - h) * k; } // slope with the domes on the left of the Vasuki road
  { const X = x / SCALE + 1000, Y = z / SCALE + 740, k = smooth(385, 480, X) * (1 - smooth(840, 970, X)); h -= RSINK * k * smooth(30, 200, Y) * (1 - smooth(345, 372, Y)); h += (LOW_Y + .4 - h) * Math.max(k, smooth(270, 350, X) * (1 - smooth(480, 520, X))) * smooth(345, 368, Y) * (1 - smooth(385, 440, Y));
    h += (GAU_Y + .1 + .06 * h - h) * smooth(250, 335, X) * (1 - smooth(640, 770, X)) * smooth(-70, 15, Y) * (1 - smooth(340, 354, Y)) * smooth(4, 22, ld); } // the Gaushala and Gurukul side is flat and a little below the road // Radha Kunj and Panchakarma lie level with the public road
  h -= 2.2 * (1 - smooth(-5, 3, ld));
  const e = Math.max(Math.abs(x) - 690, Math.abs(z) - 550, 0);
  if (e > 0) h += smooth(0, 260, e) * (46 + 26 * Math.sin(x / 95) + 22 * Math.cos(z / 80 + x / 160));
  return h;
}
// The land is a grid that matches the ground mesh triangle for triangle, so nothing floats or sinks.
const GX = 340, GZ = 280, CS = 5, X0 = -850, Z0 = -700, grid = new Float32Array((GX + 1) * (GZ + 1));
export function height(x, z) {
  const fx = clamp((x - X0) / CS, 0, GX - .001), fz = clamp((z - Z0) / CS, 0, GZ - .001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * (GX + 1) + i, a = grid[k], d = grid[k + 1], b = grid[k + GX + 1], c = grid[k + GX + 2];
  return u + v <= 1 ? a + u * (d - a) + v * (b - a) : c + (1 - u) * (b - c) + (1 - v) * (d - c);
}
const eachNear = (x0, z0, x1, z1, f) => { for (let j = Math.max(0, Math.ceil((z0 - Z0) / CS)); j <= Math.min(GZ, (z1 - Z0) / CS); j++) for (let i = Math.max(0, Math.ceil((x0 - X0) / CS)); i <= Math.min(GX, (x1 - X0) / CS); i++) f(j * (GX + 1) + i, X0 + i * CS, Z0 + j * CS); };
function climbWest(line, p) { const [xa] = W(CLIMB[0], 0), [xb] = W(CLIMB[1], 0), k = line.findIndex(q => q.y < 12), lo = p[k]; line.forEach((q, i) => { if (i < k) return; const t = clamp((xa - q.x) / (xa - xb), 0, 1), y = lo + CLIMB[2] * t; p[i] = y + (p[i] - y) * smooth(0, 90, xb - q.x); }); }
const HILL_TOP = 12.5; // and again to the turn for the Trust Office and the Secretary Office
const CAFE_TOP = 10; // the left road before the Divine Services Hall climbs steadily to this level at the upper cafe
function climbCafe(line, p) { const [xa] = W(CLIMB[0], 0), [xb] = W(CLIMB[1], 0), y0 = height(378, 10) + CLIMB[2] * clamp((xa - line[0].x) / (xa - xb), 0, 1), a = line.findIndex(q => q.y > 58), b = line.findIndex(q => q.y > 100), c = line.findIndex(q => q.y > 72), n = p.length - 1, end = p[n]; for (let i = 0; i <= n; i++) p[i] = i < a ? y0 + (CAFE_TOP - y0) * clamp((i - 3) / (a - 3), 0, 1) : i < c ? CAFE_TOP : i < b ? CAFE_TOP + (HILL_TOP - CAFE_TOP) * (i - c) / (b - c) : HILL_TOP; }
const GAU_TOP = -7.9; // the Gaushala stands on its own raised block above the Gurukul; the road climbs to it
function shapeLand() {
  for (let j = 0; j <= GZ; j++) for (let i = 0; i <= GX; i++) grid[j * (GX + 1) + i] = rawHeight(X0 + i * CS, Z0 + j * CS);
  const plots = [...BUILDINGS.map(b => [b[2], b[3], b[4], b[5], ...(b[0].endsWith('Madhurya') ? [10.3] : b[0].startsWith('Yagnashala') ? [yagY(b[2])] : /^(Adishesha|Vasista|Shakti Kutir|Mahalakshmi Mantap)$/.test(b[0]) ? [climbY(b[3]) + .5] : /^(Post Office|State Bank)/.test(b[0]) ? [eastY(b[2]) + .1] : b[0] === 'Aparna Accommodation' ? [-8] : b[0] === 'VDS Office' ? [VDS_Y] : b[0] === 'B-Yogi' ? [7.8] : [])]), [1175, 562, 234, 78, -6.5], [1355, 570, 78, 96, -4.2], [1500, 985, 62, 68], [684, 313, 72, 46], [430, 78, 66, 46], [570, 1292, 44, 56, climbY(1292) + .4], [1559, 1066, 62, 26], [866, 776, 40, 40], [625, 122, 72, 100], [570, 134, 44, 30], [543, 163, 26, 20], [596, 168, 22, 16], [524, 130, 22, 16], [648, 203, 14, 26], [335, 832, 88, 114], [1722, 948, 60, 46], [1598, 972, 30, 48], [1602, 1012, 16, 16], [1603, 922, 22, 12], [1698, 812, 90, 84], [1120, 768, 34, 46], [1262, 751, 18, 14], [1106, 215, 90, 66], [1243, 76, 62, 64], [1336, 82, 76, 42], [1240, 132, 32, 32], [590, 1368, 42, 42, SUMERU_Y], [600, 230, 32, 26], [588, 300, 28, 24], [1537, 432, 36, 36, yagY(1537)], [478, 636, 30, 66, -7], [480, 768, 36, 46, -5], [387, 703, 66, 40, -6.7], [515, 930, 20, 240, KUTIR_Y], [511, 641, 44, 60, -7], [1175, 498, 234, 44, -6.6], [1050, 445, 44, 18, -7.2], [1271, 852, 38, 46, 10.05], [1577, 880, 24, 56], [378, 312, 54, 84], [1700, 1022, 60, 60], [432, 328, 34, 34], [640, 872, 26, 26], [960, 828, 150, 68, 3], [1105, 971, 90, 34, 8.9], [1168, 958, 36, 28, 8.9], [1105, 927, 86, 18, 12.35], [1297, 1068, 130, 74, 12.5], [1235, 932, 98, 26, 10.55], [932, 912, 104, 54, 10], [508, 160, 56, 76], [1335, 560, 84, 150, -4], [1398, 587, 16, 16], [1006, 761, 20, 18], [1047, 443, 46, 18], [728, 735, 96, 70]];
  for (const [px, py, w, d, set] of plots) { const [x, z] = W(px, py), hw = w * SCALE / 2 + 2, hd = d * SCALE / 2 + 2; if (lakeDist(x, z) < 6) continue; let s = 0, n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { s += height(x + a / 2 * hw, z + b / 2 * hd); n++; } const y = set ?? s / n, m = 15; // a fourth size value sets the floor level itself
    eachNear(x - hw - m, z - hd - m, x + hw + m, z + hd + m, (k, X, Z) => { const o = Math.hypot(Math.max(0, Math.abs(X - x) - hw), Math.max(0, Math.abs(Z - z) - hd)), t = (1 - smooth(3, m, o)) * smooth(2, 10, lakeDist(X, Z)); grid[k] += (y - grid[k]) * t; }); }
  for (let pass = 0; pass < 3; pass++) {
  const sw = new Float32Array(grid.length), sh = new Float32Array(grid.length), mw = new Float32Array(grid.length);
  for (const r of roads) { let p = r.line.map(q => height(q.x, q.y)); for (let it = 0; it < 12; it++) p = p.map((v, i) => { let s = 0, n = 0; for (let k = -6; k <= 6; k++) if (p[i + k] !== undefined) { s += p[i + k]; n++; } return s / n; });
    { const G = r.kind === 'public' ? .09 : .13; for (let it = 0; it < 60; it++) for (let i = 1; i < p.length; i++) { const L = r.line[i].distanceTo(r.line[i - 1]) * G, d = p[i] - p[i - 1]; if (Math.abs(d) > L) { const c = (Math.abs(d) - L) / 2 * Math.sign(d); p[i] -= c; p[i - 1] += c; } } } // keep gradients drivable
    if (r.name === 'Main Avenue') { const k = r.line.findIndex(q => q.y < 12), lo = p[k], hi = lo + GATE5; r.line.forEach((q, i) => { if (i < k) p[i] = lo + (hi - lo) * clamp((q.y - 12) / 180, 0, 1); }); climbWest(r.line, p); } // one steady downhill, then one steady gentle climb
    if (/^(Parking|Reception Road|Juice Center Road)$/.test(r.name)) p = p.map((v, i) => { const q = r.line[i], a = clamp((q.y - 12) / 180, 0, 1) * GATE5 + height(378, 10); return a + (v - a) * smooth(16, 34, Math.abs(q.x - 378)); }); // the car park meets the avenue without a dip
    if (r.name === 'Mantap Road') { const n = p.length - 1, f = g => r.line.findIndex(g), [mx, mz] = W(866, 600), a = f(q => q.y < W(0, 640)[1]), b = f(q => q.x < mx), c = f(q => q.x < mx - 30 && q.y > mz), end = height(W(794, 0)[0], -4), y0 = height(W(1006, 0)[0], -4), at = [[0, y0], [2, y0], [a, 8.5], [b, 8.5], [c, 7], [n - 2, end], [n, end]]; for (let i = 0; i <= n; i++) { let k = 1; while (at[k][0] < i) k++; const [u, v] = [at[k - 1], at[k]]; p[i] = u[1] + (v[1] - u[1]) * (i - u[0]) / (v[0] - u[0]); } } // round the Mantap and back down to the lower road
    if (r.name === 'Cafe Road') climbCafe(r.line, p); if (r.name === 'Saraswati Road') p = p.map((_, i) => HILL_TOP - .5 * i / (p.length - 1)); if (r.name === 'Madhurya Road') { const n = p.length - 1, a = r.line.findIndex(q => q.x > W(1445, 0)[0]), end = p[n]; for (let i = 0; i <= n; i++) p[i] = i < a ? CAFE_TOP : CAFE_TOP + (end - CAFE_TOP) * (i - a) / (n - a); } // level in front of the hall, then steadily down to the avenue
    if (r.name === 'Yagnashala Road') p = p.map((v, i) => yagY(r.line[i].x / SCALE + 1000));
    if (r.name === 'Gate 4 Road') { const top = height(...W(1013, 733)); p = p.map((v, i) => gate4Y(r.line[i].y / SCALE + 740, top)); }
    if (r.name === 'Pipeline Road') p = p.map((v, i) => { const q = r.line[i].x / SCALE + 1000; return pipeY(q, v); });
    if (/^(Radha Kunj Road|Gaushala Road|Cottage Road)$/.test(r.name)) p = p.map((v, i) => { const y = r.line[i].y / SCALE + 740; const t = r.name[0] === 'G' ? GAU_Y + (LOW_Y - GAU_Y) * smooth(350, 368, y) : LOW_Y; return v + (t - v) * smooth(285, 340, y); }); // each one meets the public road on the level
    if (r.name === 'Gaushala Road') { const at = m => r.line.findIndex(q => q.y < W(0, m)[1]), a = at(152), b = at(75), y0 = p[a]; p = p.map((v, i) => i < a ? v : y0 + (GAU_TOP - y0) * clamp((i - a) / (b - a), 0, 1)); }
    if (r.name === 'Ashram Kitchen Road') p = p.map((v, i) => { const y = r.line[i].y / SCALE + 740; return y < 510 ? LOW_Y + (-6.9 - LOW_Y) * clamp((y - 378) / 132, 0, 1) : v; });
    if (r.name === 'Mantap Ring') { const n = p.length - 1, top = gate4Y(502, height(...W(1013, 733))), L = [0]; for (let i = 1; i <= n; i++) L[i] = L[i - 1] + r.line[i].distanceTo(r.line[i - 1]); p = p.map((_, i) => -7.3 + (top + 7.3) * L[i] / L[n]); } // turns left off the Gate 4 road just before the washroom, then runs gently down through the jungle to Gate 3
    if (r.name === 'Kutir Road') p = p.map((v, i) => { const y = r.line[i].y / SCALE + 740; const x = r.line[i].x / SCALE + 1000; if (x > 537 && y > 1440) return eastY(x) + (v - eastY(x)) * smooth(1490, 1500, y); return y < 806 ? -6.1 + (KUTIR_Y + 6.1) * clamp((y - 728) / 78, 0, 1) : climbY(y) + (v - climbY(y)) * smooth(1474, 1500, y); }); // up from Gate 3, level along Vasuki, then up and up to Gate 1
    if (r.name === 'Annapoorna Kitchen Lane') p = p.map(() => -6.75);
    if (r.name === 'Gate 2 Road') { const n = p.length - 1, lo = height(r.line[0].x, r.line[0].y); p = p.map((_, i) => lo + (KUTIR_Y - lo) * clamp((i - 2) / (n - 5), 0, 1)); } // downhill curve to Gate 2
    if (r.name === 'Maitreyi Road') { const d = PIPE_Y - p[0], z0 = r.line[0].y; p = p.map((v, i) => v + d * (1 - smooth(0, 95, Math.abs(r.line[i].y - z0)))); }
    if (r.name === 'Vishala Lane') { const n = p.length - 1, a = 5; p = p.map((_, i) => CAFE_TOP + (VDS_Y - CAFE_TOP) * clamp((i - a) / (n - a), 0, 1)); } // steadily down past the chai and fruit counters
    if (r.name === 'VDS Road') { const y0 = height(...W(1240, 733)), [, za] = W(0, 739), [, zb] = W(0, 770); p = p.map((_, i) => y0 + (VDS_Y - y0) * clamp((r.line[i].y - za) / (zb - za), 0, 1)); }
    if (r.name === 'Juice Center Road') { const a = r.line.findIndex(q => q.x < 300), n = p.length - 1, end = height(...W(1491, 828)); for (let i = a, y0 = p[a]; i <= n; i++) p[i] = y0 + (end - y0) * (i - a) / (n - a); }
    const best = new Map(), R = r.w / 2 + 12; r.line.forEach((q, i) => eachNear(q.x - R, q.y - R, q.x + R, q.y + R, (k, X, Z) => { const d = Math.hypot(X - q.x, Z - q.y), o = best.get(k); if (d < R && (!o || d < o[0])) best.set(k, [d, p[i]]); }));
    for (const [k, [d, h]] of best) { const t = 1 - smooth(r.w / 2 + 3.5, R, d); sw[k] += t * t; sh[k] += h * t * t; mw[k] = Math.max(mw[k], t); } }
  for (let k = 0; k < grid.length; k++) if (sw[k] > 1e-4) { const X = X0 + (k % (GX + 1)) * CS, Z = Z0 + (k / (GX + 1) | 0) * CS; grid[k] += (sh[k] / sw[k] - grid[k]) * mw[k] * smooth(2, 7, lakeDist(X, Z)); }
  }
  { const lo = height(378, 10); eachNear(360, 8, 396, 206, (k, X, Z) => { const t = (1 - smooth(8, 16, Math.abs(X - 378))) * (1 - smooth(196, 206, Z)); grid[k] += (lo + GATE5 * clamp((Z - 12) / 180, 0, 1) - grid[k]) * t; }); } // last word on the main avenue: exactly one slope, whatever joins it
  { const lo = height(378, 10), [xa] = W(CLIMB[0], 0), [xb] = W(CLIMB[1], 0); eachNear(xb, -24, xa, 16, (k, X, Z) => { const t = (1 - smooth(9, 18, Math.abs(Z + 4.2))) * smooth(xb, xb + 24, X); grid[k] += (lo + CLIMB[2] * clamp((xa - X) / (xa - xb), 0, 1) - grid[k]) * t; }); }
  { const [ax, az] = W(965, 790); eachNear(ax - 62, az, ax + 62, az + 62, (k, X, Z) => { const r = Math.hypot(X - ax, Z - az), a = Math.abs(Math.atan2(X - ax, Z - az)), t = smooth(20, 24, r) * (1 - smooth(48, 61, r)) * (1 - smooth(1.18, 1.5, a)); grid[k] += (3 + clamp((r - 24) * .135, 0, 3.2) - grid[k]) * t; }); } // amphitheatre rows sit in the slope below the Secretary Office road
  eachNear(-47, 4, -13, 23, (k, X, Z) => { const o = Math.max(0, Math.abs(X + 30) - 9.5), y = Z < 12 ? 3.5 - clamp((Z - 5.4) / 6, 0, 1) * 4.7 : -1.2, t = (1 - smooth(0, 6, o)) * (1 - smooth(19.6, 22, Z)) * smooth(4, 6, Z); if (grid[k] > y) grid[k] += (y - grid[k]) * t; }); // sunken court of the office under the amphitheatre
  eachNear(107, -58, 214, -18, (k, X, Z) => { const o = Math.hypot(Math.max(0, 118 - X, X - 204), Math.max(0, -47 - Z, Z + 28.4)); grid[k] += (.6 - grid[k]) * (1 - smooth(0, 9, o)); }); // open ground in front of the lower floor of the Divine Services Hall
  { const A = roads.find(r => r.name === 'Mantap Ring').line, M = roads.find(r => r.name === 'Mantap Road').line, K = roads.find(r => r.name === 'Kutir Road').line, [x0, z0] = W(480, 400), [x1, z1] = W(985, 740), near = (L, X, Z) => { let d = 1e9, i = 0; L.forEach((q, k) => { const e = Math.hypot(X - q.x, Z - q.y); if (e < d) d = e, i = k; }); return [d, i]; }, up = [];
    eachNear(x0, z0, x1, z1, (k, X, Z) => { const [d, i] = near(A, X, Z), a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)]; if (d < 5 || d > 80 || (b.x - a.x) * (Z - A[i].y) - (b.y - a.y) * (X - A[i].x) < 0) return; const px = A[i].x / SCALE + 1000, pz = A[i].y / SCALE + 740, back = 5 + 12.5 * smooth(585, 612, pz), jc = W(566, 692), t = smooth(8, 18, Math.hypot(Math.max(0, Math.abs(X - jc[0]) - 6), Math.max(0, Math.abs(Z - jc[1]) - 4))) * (1 - smooth(925, 975, px)) * (1 - smooth(46, 80, d)) * smooth(8, 22, near(M, X, Z)[0]) * (1 - smooth(-42, -18, Z) * smooth(975, 900, px)) * smooth(7, 26, near(K, X, Z)[0]), y = height(A[i].x, A[i].y) + Math.min(.33 * (d - back), 11.5); if (y > grid[k]) up.push([k, (y - grid[k]) * t]); });
    for (const [k, v] of up) grid[k] += v; } // jungle bank rising on the left of the kitchen road, up towards the Mantap
  { const [xa, za] = W(468, 681), [xb, zb] = W(524, 718); eachNear(xa - 4, za - 8, xb + 8, zb + 8, (k, X, Z) => { const o = Math.hypot(Math.max(0, xa - X, X - xb), Math.max(0, za - Z, Z - zb)); grid[k] += (VM_STEPS.low - grid[k]) * (1 - smooth(0, 8, o)); }); } // open level space inside Gate 3
  eachNear(-331, -26, -295, 2, (k, X, Z) => { const o = Math.hypot(Math.max(0, -323 - X, X + 304), Math.max(0, -18 - Z, Z + 5)); grid[k] += (-6.15 - grid[k]) * (1 - smooth(0, 7, o)); }); // level corner beside Gate 3 for scooters and bikes
  { const L = roads.find(r => r.name === 'Ashram Kitchen Road').line, [cx, cz] = W(428, 522), ry = L.map(q => height(q.x, q.y)), cut = []; eachNear(cx - 90, cz - 90, cx + 60, cz + 90, (k, X, Z) => { const t = 1 - smooth(34, 82, Math.hypot(X - cx, Z - cz)); if (t <= 0) return; let d = 1e9, i = 0; L.forEach((q, n) => { const e = Math.hypot(X - q.x, Z - q.y); if (e < d) d = e, i = n; }); const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)]; if ((b.x - a.x) * (Z - L[i].y) - (b.y - a.y) * (X - L[i].x) > 0) return; const y = ry[i] - 3.2 * smooth(5, 25, d); cut.push([k, (y - grid[k]) * t * smooth(4, 8, d)]); }); for (const [k, v] of cut) grid[k] += v; } // Aparna Gate lies below the road: the way in runs down to it
  { const [xa, za] = W(466, 812), [xb, zb] = W(503, 1048); eachNear(xa - 6, za - 8, xb + 6, zb + 8, (k, X, Z) => { const o = Math.hypot(Math.max(0, xa - X, X - xb), Math.max(0, za - Z, Z - zb)); grid[k] += (KUTIR_Y - UNDER - .1 - grid[k]) * (1 - smooth(0, 5.5, o)); }); } // Vasuki: the lowest floor opens to the ground behind, one storey below the road
  { const [ax, az] = W(...VM_STEPS.a), [bx, bz] = W(...VM_STEPS.b), L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, end = height(bx, bz); eachNear(ax - 12, Math.min(az, bz) - 14, bx, Math.max(az, bz) + 14, (k, X, Z) => { const s = (X - ax) * ux + (Z - az) * uz, o = Math.abs((X - ax) * uz - (Z - az) * ux); if (s < -2 || s > L) return; grid[k] += (stepY(s, L, end) - grid[k]) * (1 - smooth(5, 13, o)) * (1 - smooth(L - 8, L, s)); });
    eachNear(ax + 8, az - 24, ax + 48, az + 24, (k, X, Z) => { const s = (X - ax) * ux + (Z - az) * uz, o = (X - ax) * uz - (Z - az) * ux, out = Math.hypot(Math.max(0, 21 - s, s - 31), Math.max(0, -14.5 - o, o + 2)); if (o > -5 && (s < 20 || s > 32)) return; grid[k] += (VM_STEPS.restY - .3 - grid[k]) * (1 - smooth(0, 6, out)); }); } // terrace for the juice center; even slope for the steps and the path to the Mantap
  { const [xa, za] = W(1187, 758), [xb, zb] = W(1232, 822); eachNear(xa - 7, za - 7, xb + 7, zb + 7, (k, X, Z) => { const o = Math.hypot(Math.max(0, xa - X, X - xb), Math.max(0, za - Z, Z - zb)); grid[k] += (VDS_Y - grid[k]) * (1 - smooth(0, 7, o)); }); } // VDS yard, a little above the avenue and Ojas, well below the cafe
  eachNear(203, -46, 248, -12, (k, X, Z) => { const o = Math.hypot(Math.max(0, X - 237), Math.max(0, -30 - Z, Z + 15)); grid[k] += ((X < 212 ? -.8 : 2.3) - grid[k]) * (1 - smooth(0, 9, o)); }); // Sumeru Holidays: parking a little below the road, the office below the parking
  { const [xa, za] = W(944, 578), [xb, zb] = W(970, 626); eachNear(xa, za - 9, xb + 7, zb + 9, (k, X, Z) => { const o = Math.hypot(Math.max(0, X - xb), Math.max(0, za - Z, Z - zb)); grid[k] += (8.45 - grid[k]) * (1 - smooth(0, 7, o)); }); } // level parking beside the Mantap road, above the Gate 3 road
  eachNear(14, -124, 38, -90, (k, X, Z) => { const t = 1 - smooth(7, 14, Math.abs(Z + 106.8)); if (X > 16) grid[k] += (Math.max(-6.5, -3.6 - (X - 16) * .24) - grid[k]) * t; }); // room for the steps down to Dhyan Mandir
  { const [x0, z] = [W(535, 0)[0] + 4.6, W(0, 1368)[1]], x1 = W(590, 0)[0] - 12, a = height(x0, z), b = height(x1 + .5, z); eachNear(x0 - 1, z - 10, x1, z + 10, (k, X, Z) => { const t = 1 - smooth(3.2, 9, Math.abs(Z - z)); grid[k] += (a + (b - a) * clamp((X - x0) / (x1 - x0), 0, 1) - grid[k]) * t; }); } // an even slope under the Sumeru steps, so they can be climbed
  { const [xa, za] = W(516, 24), [xb, zb] = W(608, 72); eachNear(xa - 10, za - 26, xb + 10, zb + 8, (k, X, Z) => { const o = Math.hypot(Math.max(0, xa - X, X - xb), Math.max(0, (za - Z) * .4, Z - zb)); grid[k] += (GAU_TOP - grid[k]) * (1 - smooth(0, 7.5, o)); }); } // the raised block of the Gaushala
  // cut the hillside to an even slope beneath the Mantap steps
  const top = height(VX, VZ) + 1.1, end = height(VX, VZ + 71); eachNear(VX - 22, VZ + 24, VX + 22, VZ + 72, (k, X, Z) => { const t = 1 - smooth(12, 21, Math.abs(X - VX)); grid[k] += (top + (end - top) * clamp((Z - VZ - 29) / 40, 0, 1) - 1.1 * (1 - smooth(64, 71, Z - VZ)) - grid[k]) * t; });
}

// ---- roads -------------------------------------------------------------
function resample(pts, round, step) {
  const p = pts.map(q => new THREE.Vector2(...q)), out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1].clone().sub(p[i]), b = p[i + 1].clone().sub(p[i]), r = Math.min(round, a.length() * .45, b.length() * .45);
    const s = p[i].clone().add(a.setLength(r)), e = p[i].clone().add(b.setLength(r));
    for (let k = 0; k <= 8; k++) { const t = k / 8; out.push(new THREE.Vector2((1 - t) ** 2 * s.x + 2 * t * (1 - t) * p[i].x + t * t * e.x, (1 - t) ** 2 * s.y + 2 * t * (1 - t) * p[i].y + t * t * e.y)); }
  }
  out.push(p[p.length - 1]);
  const res = [out[0]];
  for (let i = 1; i < out.length; i++) { const d = out[i].distanceTo(out[i - 1]), n = Math.max(1, Math.round(d / step)); if (d < .01) continue; for (let k = 1; k <= n; k++) res.push(out[i - 1].clone().lerp(out[i], k / n)); }
  return res;
}
export const roads = ROADS.map(r => ({ ...r, line: resample(r.pts.map(p => W(...p)), r.kind === 'public' ? 34 : 16, 3) }));
shapeLand();
const CELL = 14, hash = new Map(), hk = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
for (const r of roads) for (const p of r.line) { const k = hk(p.x, p.y); if (!hash.has(k)) hash.set(k, []); hash.get(k).push([p.x, p.y, r.w / 2, r]); }
export function roadDist(x, z) { // distance to nearest road edge, <0 = on road
  let d = 99, cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of hash.get((cx + i) + ',' + (cz + j)) || []) d = Math.min(d, Math.hypot(x - q[0], z - q[1]) - q[2]);
  return d;
}

export function roadDir(x, z) { // tangent and side offset of the nearest road, for gentle steering help
  let d = 1e9, b = null, cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of hash.get((cx + i) + ',' + (cz + j)) || []) { const e = Math.hypot(x - q[0], z - q[1]); if (e < d) d = e, b = q; }
  if (!b) return null; const L = b[3].line, k = L.findIndex(p => p.x === b[0] && p.y === b[1]), a = L[Math.max(0, k - 1)], c = L[Math.min(L.length - 1, k + 1)], l = a.distanceTo(c) || 1; return { x: (c.x - a.x) / l, z: (c.y - a.y) / l };
}
export function onMud(x, z) { let d = 1e9, m = false, cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of hash.get((cx + i) + ',' + (cz + j)) || []) { const e = Math.hypot(x - q[0], z - q[1]) - q[2]; if (e < d) d = e, m = !!q[3].mud; } return m && d < .6; }
export function roadKind(x, z) { let d = 1e9, k = 'none', cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of hash.get((cx + i) + ',' + (cz + j)) || []) { const e = Math.hypot(x - q[0], z - q[1]) - q[2]; if (e < d) d = e, k = q[3].kind; } return k; }
const otherRoad = (x, z, r) => { let d = 99, cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of hash.get((cx + i) + ',' + (cz + j)) || []) if (q[3] !== r) d = Math.min(d, Math.hypot(x - q[0], z - q[1]) - q[2]); return d; };
// ---- Setu Bridge ---------------------------------------------------------
const bx = p => W(p, 0)[0]; export const bridge = { z: W(0, BRIDGE.y)[1], x0: bx(BRIDGE.to), x1: bx(BRIDGE.downStart), x2: bx(BRIDGE.upEnd), x3: bx(BRIDGE.from), half: BRIDGE.half };
export const lift = x => BRIDGE.lift * Math.min(smooth(bridge.x0, bridge.x1, x), 1 - smooth(bridge.x2, bridge.x3, x));
export const deckY = x => height(x, bridge.z) + lift(x);
export const inBridge = (x, z, m = 0) => x > bridge.x0 && x < bridge.x3 && Math.abs(z - bridge.z) < bridge.half + m;
// Which surface is a thing at height y standing on?
export function surface(x, z, y) {
  if (inBridge(x, z)) { const d = deckY(x); if (y > d - 1.7) return d + .1; }
  return height(x, z) + .1;
}

// ---- meshes --------------------------------------------------------------
const noise = (g, w, h, n, cols, r, s = 1) => { const R = rng(7); for (let i = 0; i < n; i++) { g.fillStyle = cols[R() * cols.length | 0]; g.globalAlpha = .1 + R() * .3; const q = 1 + R() * r; g.fillRect(R() * w, R() * h, q, q * s); } g.globalAlpha = 1; };
export function buildGround(scene) {
  const grass = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#cfd8b4'; g.fillRect(0, 0, w, h); const R = rng(12); for (let i = 0; i < 7000; i++) { g.strokeStyle = ['#8fa468', '#f4f6dc', '#a9bb80', '#dfe3b8', '#7d9558'][R() * 5 | 0]; g.globalAlpha = .25 + R() * .4; g.lineWidth = 1; const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 6, y - 3 - R() * 7); g.stroke(); } g.globalAlpha = 1; }, true); grass.repeat.set(1, 1);
  const pave = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8f6a5c'; g.fillRect(0, 0, w, h); const R = rng(3); for (let y = -2; y < 18; y++) for (let x = -2; x < 18; x++) { const m = ((x - y) % 4 + 4) % 4; if (m > 1) continue; g.fillStyle = ['#b8685a', '#ad5f52', '#c2766a', '#a65a50', '#bd7063', '#b06a60'][(((x * 7 + y * 13) % 6) + 6) % 6]; m === 0 ? g.fillRect(x * 16 + 1, y * 16 + 1, 30, 14) : g.fillRect(x * 16 + 1, y * 16 + 1, 14, 30); } noise(g, w, h, 3500, ['#8a5a46', '#f0cdb8', '#a3705a'], 1.4); }, true);
  const tar = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6b6560'; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, ['#4a4541', '#8d857d', '#5a544f'], 2); }, true);
  const nx = GX, nz = GZ, w = GX * CS, d = GZ * CS, geo = new THREE.PlaneGeometry(w, d, nx, nz); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const g1 = new THREE.Color('#7c9f45'), g2 = new THREE.Color('#a2b35a'), g3 = new THREE.Color('#55803a'), soil = new THREE.Color('#b9744a'), mud = new THREE.Color('#8a6a48');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); p.setY(i, height(x, z)); uv.setXY(i, x / 11, z / 11);
    const n = Math.sin(x / 31 + Math.sin(z / 23) * 2) * .5 + Math.sin(z / 17 + x / 41) * .5; c.copy(g1).lerp(n > 0 ? g2 : g3, Math.abs(n) * .8);
    const rd = roadDist(x, z); if (rd < 7) c.lerp(soil, .55 * (1 - clamp(rd, 0, 7) / 7));
    if (Math.sin(x / 57 - z / 43) > .82) c.lerp(soil, .45);
    if (lakeDist(x, z) < 3) c.lerp(mud, .8);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, map: grass, roughness: 1 }); gm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec3 t1=texture2D(map,vMapUv*2.2).rgb,t2=texture2D(map,vMapUv*.31+.37).rgb;float tl=dot(texture2D(map,vMapUv*.043).rgb,vec3(.333));diffuseColor.rgb*=t1*t2*1.45*(.55+tl*.6);'); }; const ground = new THREE.Mesh(geo, gm); ground.receiveShadow = true; scene.add(ground);

  const ribbon = (line, half, y, scale, yf = height) => {
    const v = [], u = [], idx = [], C = half > 4.6 ? 10 : 4, T = new THREE.Vector2();
    line.forEach((q, i) => {
      T.copy(line[Math.min(i + 1, line.length - 1)]).sub(line[Math.max(i - 1, 0)]).normalize();
      for (let k = 0; k <= C; k++) { const o = (k / C * 2 - 1) * half, x = q.x - T.y * o, z = q.y + T.x * o; v.push(x, yf(x, z) + y, z); u.push(x / scale, z / scale); }
      if (i) for (let k = 0; k < C; k++) { const a = (i - 1) * (C + 1) + k, b = a + C + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
    return g;
  };
  const conc = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c3bdb4'; g.fillRect(0, 0, w, h); const R = rng(9); for (let i = 0; i < 60; i++) { const x = R() * w, y = R() * h, r = 30 + R() * 90, q = g.createRadialGradient(x, y, 0, x, y, r), d = R() < .5; q.addColorStop(0, d ? 'rgba(120,108,98,.13)' : 'rgba(255,248,238,.13)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } noise(g, w, h, 5000, ['#8f877c', '#e6dfd4', '#a79e92'], 1.6); g.strokeStyle = 'rgba(86,76,68,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 2); g.lineTo(w, 2); g.moveTo(w * .5, 0); g.lineTo(w * .5, h); g.stroke(); }, true);
  const mk = (tex, f, color = 0xffffff) => new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 1.4, color, roughness: .88, polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -f * 4 });
  const greyTile = (() => { const s = pave.image, c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const q = c.getContext('2d'); q.drawImage(s, 0, 0); const d = q.getImageData(0, 0, c.width, c.height), D = d.data; let m = 0; for (let i = 0; i < D.length; i += 4) m += (D[i] + D[i + 1] + D[i + 2]) / 3; m /= D.length / 4; for (let i = 0; i < D.length; i += 4) { const v = 178 + ((D[i] + D[i + 1] + D[i + 2]) / 3 - m) * .95; D[i] = v; D[i + 1] = v * .985; D[i + 2] = v * .955; } q.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = pave.wrapS; t.wrapT = pave.wrapT; t.repeat.copy(pave.repeat); t.colorSpace = pave.colorSpace; t.anisotropy = pave.anisotropy; return t; })(); // whitish-grey pavers
  const mats = { grey: mk(greyTile, 3), public: mk(tar, 1.6), ashram: mk(pave, 3), walk: mk(pave, 2, 0xf0ddc4), concA: mk(conc, 3.6, 0xddd6cc), concW: mk(conc, 2, 0xddd6cc), edge: mk(null, .5, 0xd8c3a0), line: mk(null, 4, 0xf3e2b0) };
  const add = (g, m) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; scene.add(o); return o; };
  const lots = new Map(), lay = (g, m) => { if (!lots.has(m)) lots.set(m, []); lots.get(m).push(g); }; // one mesh per road surface
  for (const r of roads) {
    if (r.bridge || r.mud) continue;
    if (r.kind !== 'public') lay(ribbon(r.line, r.w / 2 + .5, .045, 5), mats.edge);
    const up = g => { if (r.name === 'Cafe Road') { const q = (g.geometry || g).attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + .09 * smooth(12, 24, q.getZ(i))); } return g; }; // sits a little proud where the lanes meet it
    const fine = r.kind === 'public' ? r.line.flatMap((q, i, L) => i ? [new THREE.Vector2().lerpVectors(L[i - 1], q, .34), new THREE.Vector2().lerpVectors(L[i - 1], q, .67), q] : [q]) : r.line; // wide roads follow the ground closely, so no grass shows through
    lay(up(ribbon(fine, r.w / 2, r.kind === 'public' ? .075 : r.kind === 'ashram' ? r.concrete ? .115 : .1 : .08, r.kind === 'public' ? 7 : 5)), mats[r.red ? 'ashram' : r.grey ? 'grey' : r.concrete ? r.kind === 'ashram' ? 'concA' : 'concW' : r.kind]);
    if (r.kind === 'public') for (let i = 4; i + 2 < r.line.length; i += 5) lay(ribbon(r.line.slice(i, i + 2), .11, .11, 1), mats.line);
  }
  for (const [m, l] of lots) add(mergeGeometries(l), m);
  // unmade roads: earth, gravel and worn concrete mixed, with wheel tracks, damp patches and ragged edges
  { const earth = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#99704e'; g.fillRect(0, 0, w, h); const R = rng(21); const blot = (n, r0, r1, cs) => { for (let i = 0; i < n; i++) { const r = r0 + R() * r1, x = R() * w, y = R() * h, c = cs[R() * cs.length | 0]; for (const X of [x - w, x, x + w]) for (const Y of [y - h, y, y + h]) { if (X < -r || X > w + r || Y < -r || Y > h + r) continue; const q = g.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X - r, Y - r, r * 2, r * 2); } } };
      blot(26, 40, 80, ['rgba(92,58,36,.5)', 'rgba(178,132,92,.45)', 'rgba(70,46,30,.42)']); blot(12, 24, 46, ['rgba(186,176,160,.7)', 'rgba(168,158,144,.6)']); for (let i = 0; i < 900; i++) { const r = .8 + R() * 3.2, x = R() * w, y = R() * h; g.fillStyle = 'rgba(45,28,18,.45)'; g.beginPath(); g.ellipse(x + 1, y + 1.4, r, r * .75, R() * 3, 0, 7); g.fill(); g.fillStyle = ['#a08a72', '#84705e', '#ab967d', '#7a5a44', '#957b62'][R() * 5 | 0]; g.beginPath(); g.ellipse(x, y, r, r * .75, R() * 3, 0, 7); g.fill(); } noise(g, w, h, 7000, ['#6b4730', '#b98e68', '#8a6244'], 1.8); }, true);
    const v = [], u = [], c = [], idx = [], wet = [], N = 14, wob = (x, z) => Math.sin(x * .9 + z * .7) * .35 + Math.sin(x * .37 - z * 1.3) * .4;
    for (const r of roads) { if (!r.mud) continue; const base = v.length / 3; r.line.forEach((q, i) => { const a = r.line[Math.max(i - 1, 0)], b = r.line[Math.min(i + 1, r.line.length - 1)], l = a.distanceTo(b) || 1, tx = (b.x - a.x) / l, tz = (b.y - a.y) / l, H = r.w / 2 + .9;
      for (let k = 0; k <= N; k++) { const o = (k / N * 2 - 1) * H, x = q.x - tz * o, z = q.y + tx * o, track = Math.exp(-((Math.abs(o) - .95) ** 2) / .16), join = clamp((otherRoad(x, z, r) + 1.4 + wob(x, z)) / 1.6, 0, 1), edge = clamp((H - Math.abs(o) - .25 + wob(x, z) * .6) / .9, 0, 1), s = 1 - track * .26 + wob(x * .3, z * .3) * .12; v.push(x, height(x, z) + .085, z); u.push(x / 6, z / 6); c.push(s, s * .98, s * .95, k === 0 || k === N ? 0 : join * edge); }
      if (i) for (let k = 0; k < N; k++) { const p = base + (i - 1) * (N + 1) + k, n = p + N + 1; idx.push(p, p + 1, n, p + 1, n + 1, n); }
      if (i % 9 === 4 && otherRoad(q.x, q.y, r) > 3) wet.push([q.x - tz * (i % 2 ? .95 : -1), q.y + tx * (i % 2 ? .95 : -1), Math.atan2(tx, tz), .6 + (i * 7 % 5) * .12]); }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
    const o = add(g, new THREE.MeshStandardMaterial({ map: earth, vertexColors: true, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -20 })); o.renderOrder = 1;
    const pv = []; for (const [x, z, a, s] of wet) for (let i = 0; i < 18; i++) { const P = t => { const e = t / 18 * Math.PI * 2, w = 1 + Math.sin(e * 3 + x) * .16, p = Math.cos(e) * s * .62 * w, q = Math.sin(e) * s * 1.7 * w, X = x + Math.cos(a) * p + Math.sin(a) * q, Z = z - Math.sin(a) * p + Math.cos(a) * q; return [X, height(X, Z) + .1, Z]; }; pv.push(x, height(x, z) + .1, z, ...P(i), ...P(i + 1)); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); pg.setAttribute('normal', new THREE.Float32BufferAttribute(pv.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const pd = add(pg, new THREE.MeshStandardMaterial({ color: 0x5b3f2b, transparent: true, opacity: .6, depthWrite: false, roughness: .22, side: 2, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -28 })); pd.renderOrder = 2; }
  // painted red-and-white kerb stones, as on the real campus roads
  { const v = [], n = [], c = [], red = new THREE.Color('#b5382a'), wh = new THREE.Color('#f3ece0'), b1 = new THREE.Color('#8d5843'), b2 = new THREE.Color('#7a4a38'); for (const r of roads) { if (r.bridge || r.mud || r.kind === 'public') continue; for (const s of [-1, 1]) { let k = 0; for (let i = 0; i < r.line.length - 1; i++) { const a = r.line[i], b = r.line[i + 1], l = a.distanceTo(b); if (l < .05) continue; const tx = (b.x - a.x) / l, tz = (b.y - a.y) / l, m = Math.max(1, Math.round(l / 1)); for (let q = 0; q < m; q++, k++) { const P = (t, o) => { const x = a.x + (b.x - a.x) * t - tz * s * o, z = a.y + (b.y - a.y) * t + tx * s * o; return [x, height(x, z), z]; }, t0 = q / m, t1 = (q + .96) / m, h = r.w / 2, A = P(t0, h), B2 = P(t1, h), C = P(t1, h + .26), D = P(t0, h + .26); if (r.name !== 'Main Avenue' && OPEN.some(([ox, oy, ow, od, os]) => { const [X, Z] = W(ox, oy); return (os === 0 || (Math.abs(os) > 1 ? D[2] - A[2] : D[0] - A[0]) * os > .1) && Math.abs(A[0] - X) < ow * .3 && Math.abs(A[2] - Z) < od * .3; }) || r.name === 'Main Avenue' && A[2] > -3 && A[2] < 2 && A[0] > -13 && A[0] < 84 || otherRoad(A[0], A[2], r) < .5 || otherRoad(B2[0], B2[2], r) < .5 || inBridge(A[0], A[2], 1)) continue; const up = (p, y) => [p[0], p[1] + y, p[2]], col = r.concrete ? k % 2 ? b1 : b2 : k % 2 ? wh : red, quad = (p, q2, r2, s2, nx, ny, nz) => { const e = s > 0 ? [p, q2, r2, p, r2, s2] : [p, r2, q2, p, s2, r2]; for (const w of e) { v.push(...w); n.push(nx, ny, nz); c.push(col.r, col.g, col.b); } }; quad(up(D, .2), up(C, .2), up(B2, .2), up(A, .2), 0, 1, 0); quad(up(A, .2), up(B2, .2), up(B2, -.05), up(A, -.05), tz * s, .2, -tx * s); quad(up(C, .2), up(D, .2), up(D, -.1), up(C, -.1), -tz * s, .2, tx * s); } } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); add(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: 2 })); }
  // bridge deck, arches, parapets
  const line = []; for (let x = bridge.x0; x <= bridge.x3 + .1; x += 2) line.push(new THREE.Vector2(x, bridge.z));
  add(ribbon(line, bridge.half, .1, 5, x => deckY(x)), mats.ashram);
  const B = new Builder(), cream = '#efdcb8';
  for (let i = 0; i < line.length - 1; i++) {
    const x = line[i].x + 1, y = deckY(x), L = lift(x), a = Math.atan2(deckY(x + 1) - deckY(x - 1), 2); if (L < .25) continue;
    for (const s of [-1, 1]) { B.box(2.1, .8, .35, cream, x, y, bridge.z + s * (bridge.half - .1), { rz: a }); if (i % 3 == 0) B.box(.5, 1.25, .5, '#d9a566', x, y, bridge.z + s * (bridge.half - .1)); }
    const open = x > bridge.x1 - 1 && x < bridge.x2 + 1;
    if (open) B.box(2.1, .5, bridge.half * 2, cream, x, y - .55, bridge.z);
    else if (L > .4) B.box(2.05, L + .6, bridge.half * 2 - .3, '#e2c79b', x, y - L - .65, bridge.z);
  }
  for (const px of [425, 456, 497, 560]) { const x = bx(px); B.box(1.6, 7, bridge.half * 2 - .2, '#e2c79b', x, deckY(x) - 7.3, bridge.z); B.box(3, .5, bridge.half * 2, '#c98d56', x, deckY(x) - 1.05, bridge.z); }
  scene.add(B.build());

  // water
  const water = new THREE.MeshStandardMaterial({ color: 0x1f5a55, roughness: .08, metalness: 0, transparent: true, opacity: .94 }), wt = { value: 0 }; water.onBeforeCompile = s => { s.uniforms.wt = wt; // two sets of ripples crossing, green in the shallows' shade and blue-green further out
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float wt;').replace('#include <normal_fragment_maps>', 'vec2 wu=vNormalMapUv;wu+=.09*vec2(sin(wu.y*2.3+wt*.05),cos(wu.x*1.9));mat2 ra=mat2(.829,.559,-.559,.829),rb=mat2(.391,-.920,.920,.391);vec2 r1=texture2D(normalMap,ra*wu*.61+wt*vec2(.012,.007)).xy*2.-1.,r2=texture2D(normalMap,rb*wu*1.37-wt*vec2(.019,-.013)).xy*2.-1.,r3=texture2D(normalMap,wu*2.93+wt*vec2(-.03,.026)).xy*2.-1.;float far=smoothstep(110.,12.,length(vViewPosition));vec3 mapN=normalize(vec3((r1*.15+r2*.13+r3*.12*far)*(.3+.7*far),1.));normal=normalize(tbn*mapN);').replace('#include <opaque_fragment>', 'float fr=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);outgoingLight=mix(outgoingLight*.8+vec3(.004,.03,.03),outgoingLight,fr);\n#include <opaque_fragment>'); };
  const wn = canvasTex(256, 256, (g) => { const im = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4, k = Math.PI / 128; im.data[i] = 128 + 40 * Math.sin(x * k * 5 + 2 * Math.sin(y * k * 3)); im.data[i + 1] = 128 + 40 * Math.sin(y * k * 6 + 2 * Math.cos(x * k * 4)); im.data[i + 2] = 235; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }, true); wn.colorSpace = THREE.NoColorSpace; wn.repeat.set(6, 6); water.normalMap = wn; water.normalScale.set(.11, .11);
  for (const l of LAKES) { const c = l.blobs.map(b => W(b[0], b[1])), x = c.reduce((s, q) => s + q[0], 0) / 3, z = c.reduce((s, q) => s + q[1], 0) / 3; const m = new THREE.Mesh(new THREE.PlaneGeometry(130, 90), water); m.rotation.x = -Math.PI / 2; m.position.set(x, waterY(x, z), z); 
    // clip the plane to the lake outline
    const g = new THREE.BufferGeometry(), v = [], uvs = []; for (let i = -70; i < 70; i += 2) for (let j = -50; j < 50; j += 2) if (lakeDist(x + i + 1, z + j + 1) < 1.5) { v.push(i, 0, j, i, 0, j + 2, i + 2, 0, j, i + 2, 0, j, i, 0, j + 2, i + 2, 0, j + 2); for (const q of [[0, 0], [0, 2], [2, 0], [2, 0], [0, 2], [2, 2]]) uvs.push((i + q[0]) / 60, (j + q[1]) / 60); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.computeVertexNormals(); m.geometry = g; m.rotation.x = 0; scene.add(m); }
  return { tick: t => { wt.value = clock.value = t; } };
}
export const waterY = x => x > 150 ? -.75 - SINK : -.75 - RSINK; // Guru Paduka Vanam's lake is the lower one
