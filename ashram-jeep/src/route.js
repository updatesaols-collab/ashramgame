import { roads, roadDist, deckY, height, bridge, lift } from './ground.js';
const nodes = [];
for (const r of roads) { let prev = -1; for (let i = 0; i < r.line.length; i += (i + 2 < r.line.length || i == r.line.length - 1) ? 2 : 1) { const p = r.line[i], n = { x: p.x, z: p.y, y: r.bridge ? deckY(p.x) : height(p.x, p.y), r, e: [] }; if (Math.abs(p.x) > 640 || Math.abs(p.y) > 500) { prev = -1; continue; } nodes.push(n); const k = nodes.length - 1; if (prev >= 0) link(prev, k); prev = k; } }
function link(a, b) { const A = nodes[a], B = nodes[b], d = Math.hypot(A.x - B.x, A.z - B.z); A.e.push([b, d]); B.e.push([a, d]); }
for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { const a = nodes[i], b = nodes[j]; if (a.r !== b.r && Math.abs(a.y - b.y) < 1.5 && Math.hypot(a.x - b.x, a.z - b.z) < 7.5) link(i, j); }
export { nodes };
const nearest = (x, z, y) => { let b = 0, d = 1e9; nodes.forEach((n, i) => { const q = Math.hypot(n.x - x, n.z - z) + (y == null ? 0 : Math.abs(n.y - y) * 4); if (q < d) { d = q; b = i; } }); return b; };
export function route(x, z, y, tx, tz) {
  const s = nearest(x, z, y), g = nearest(tx, tz), D = new Float64Array(nodes.length).fill(1e9), P = new Int32Array(nodes.length).fill(-1), h = [[0, s]]; D[s] = 0;
  while (h.length) { let m = 0; for (let i = 1; i < h.length; i++) if (h[i][0] < h[m][0]) m = i; const [d, u] = h[m]; h[m] = h[h.length - 1]; h.pop(); if (u === g) break; if (d > D[u]) continue; for (const [v, w] of nodes[u].e) if (d + w < D[v]) { D[v] = d + w; P[v] = u; h.push([D[v], v]); } }
  const out = []; for (let u = g; u >= 0; u = P[u]) out.unshift(nodes[u]); return { path: out, dist: D[g] };
}
