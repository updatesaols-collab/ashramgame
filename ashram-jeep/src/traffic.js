// Ashram shuttles: white electric buggies, a yellow bus and the orange-and-white van. They keep left.
import * as THREE from 'three';
import { Builder, rng, canvasTex, clamp } from './util.js';
import { surface } from './ground.js';
import { nodes, route } from './route.js';
import { rider } from './folk.js';
import { bus, van, buggy } from './shuttles.js';
export const KINDS = {
  buggy: { len: 2.2, v: 6, riders: [[10, -.4, .96, .55, 'drive'], [1, .35, .96, -.45], [4, -.38, .96, -.45], [8, .3, .96, -1.45]], make: buggy, glass: [1.36, 1.0, 1.55, 1.42, -.34] },
  bus: { len: 4.4, v: 8.5, make: bus, text: ['JAI GURUDEV', '#fff', '#c8321f', 1.9, .3, 2.805, 4.332] },
  van: { len: 1.9, v: 7, make: van, text: ['SHUTTLE SERVICE', '#4a4a4a', '#f7f7f4', 1.06, .165, 1.96, .888] },
};
export function buildTraffic(scene, low) {
  const R = rng(31), list = (low ? ['buggy', 'buggy', 'van', 'bus'] : ['buggy', 'buggy', 'buggy', 'buggy', 'van', 'bus', 'bus']).map((k, i) => { const D = KINDS[k], B = new Builder(), g = new THREE.Group(); D.make(B); g.add(B.build()); (D.riders || []).forEach(([n, x, y, z, p], q) => rider(g, q ? n + i * 3 : n + i * 2, x, y, z, p, true)); if (D.glass) { const [w, h, y, z, rx] = D.glass, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: 0xbfd6df, transparent: true, opacity: .35, roughness: .05, side: 2 })); m.position.set(0, y, z); m.rotation.x = rx; g.add(m); } if (D.text) { const [t, c, b, w, h, y, z] = D.text, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: canvasTex(512, 80, (q, W, H) => { q.fillStyle = b; q.fillRect(0, 0, W, H); q.fillStyle = c; q.font = '700 54px Arial,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, W / 2, H / 2 + 3, 490); }) })); m.position.set(0, y, z); g.add(m); } scene.add(g); return { g, k, D, x: 0, z: 0, y: 0, h: 0, v: 0, path: [], i: 0, wait: 0, off: 0 }; });
  const pub = nodes.filter(n => n.r.kind === 'public'), ash = nodes.filter(n => n.r.kind === 'ashram' && !n.r.bridge && n.r.w >= 7), pick = c => { const l = c.k === 'bus' ? pub : ash; return l[R() * l.length | 0]; };
  const plan = c => { for (let k = 0; k < 6; k++) { const t = pick(c), p = route(c.x, c.z, c.y, t.x, t.z); if (p.path.length > 12 && p.dist < 9e8 && !(c.k === 'bus' && p.path.some(n => n.r.kind !== 'public'))) { c.path = p.path; c.i = 1; return; } } c.path = []; };
  list.forEach(c => { let s, k = 0; do s = pick(c); while (Math.hypot(s.x - 378, s.z - 147) < 90 && ++k < 40); c.x = s.x; c.z = s.z; c.y = s.y; plan(c); const n = c.path[2]; if (n) c.h = Math.atan2(n.x - c.x, n.z - c.z); });
  return { list, beep: 0, tick(dt, J) {
    this.beep = 0; const P = J.pos;
    for (const c of list) {
      if (c.i >= c.path.length) { plan(c); if (!c.path.length) continue; }
      while (c.i < c.path.length - 1 && Math.hypot(c.path[c.i].x - c.x, c.path[c.i].z - c.z) < 6.5) c.i++; if (c.i >= c.path.length - 1) { c.i = c.path.length; continue; }
      const n = c.path[c.i], q = c.path[Math.min(c.i + 1, c.path.length - 1)], l = Math.hypot(q.x - n.x, q.z - n.z) || 1, dx = (q.x - n.x) / l, dz = (q.z - n.z) / l, o = Math.min(2.3, n.r.w / 4) * (1 - 2 * c.off), tx = n.x + dz * o, tz = n.z - dx * o; let e = Math.atan2(tx - c.x, tz - c.z) - c.h; e = Math.atan2(Math.sin(e), Math.cos(e));
      const fx = Math.sin(c.h), fz = Math.cos(c.h), ahead = (x, z, m) => { const ax = x - c.x, az = z - c.z, f = ax * fx + az * fz, s = Math.abs(ax * fz - az * fx); return f > 0 && f < c.D.len + m && s < 2.1; };
      const block = ahead(P.x, P.z, 6 + c.v * .6) && Math.abs(P.y - c.y) < 2.5, other = !block && c.wait < 5 && list.some(d => d !== c && Math.abs(d.y - c.y) < 2 && ahead(d.x, d.z, 4) && Math.cos(d.h - c.h) > -.3);
      let v = c.D.v * clamp(1.15 - Math.abs(e) * 1.3, .25, 1); if (block || other) { v = 0; c.wait += dt; if (block && c.wait > 2.5 && c.wait - dt <= 2.5) this.beep = 1; } else c.wait = Math.max(0, c.wait - dt * .6); c.off = clamp(c.off + (block && c.wait > 3.5 ? 1 : -.25) * dt, 0, 1); if (block && c.off > .9 && Math.abs(J.u) < 1) v = 1.6;
      c.v += clamp(v - c.v, -11 * dt, 3 * dt); c.h += clamp(e, -1, 1) * Math.min(1, dt * 2.2) * Math.min(1, c.v / 2 + .1); c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; const y = surface(c.x, c.z, c.y + .6), a = surface(c.x + fx * 1.4, c.z + fz * 1.4, c.y + .8), b = surface(c.x - fx * 1.4, c.z - fz * 1.4, c.y + .8); c.y = y; c.g.position.set(c.x, y, c.z); c.g.rotation.set(-Math.atan2(a - b, 2.8), c.h, 0, 'YXZ');
      if (Math.abs(P.y - y) < 2.2) for (let k = -1; k < 2; k++) { const X = c.x + fx * k * (c.D.len - 1), Z = c.z + fz * k * (c.D.len - 1); for (const s of [-1.1, 1.1]) { const jx = P.x + Math.sin(J.heading) * s, jz = P.z + Math.cos(J.heading) * s, ex = jx - X, ez = jz - Z, d = Math.hypot(ex, ez) || 1, r = c.k === 'bus' ? 2.35 : 1.95; if (d < r) { const ux = ex / d, uz = ez / d; P.x += ux * (r - d); P.z += uz * (r - d); const vn = J.vx * ux + J.vz * uz; if (vn < 0) { J.vx -= ux * vn * 1.2; J.vz -= uz * vn * 1.2; if (vn < -1.6) { J.bump = Math.max(J.bump, -vn); J.jolt = 1; } } c.v = Math.min(c.v, .5); } } }
    }
  } };
}
