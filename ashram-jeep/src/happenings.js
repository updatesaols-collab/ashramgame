// Little things that happen while you drive: someone waves for help, a group waits to cross the road.
import * as THREE from 'three';
import { height, roadDist } from './ground.js';
import { figure, folk, NW } from './folk.js';
import { clear } from './campus.js';
import { nodes } from './route.js';

export function createHappenings(scene) {
  let ev = null, wait = 40; const any = l => l[Math.random() * l.length | 0], gone = () => { ev?.who.forEach(p => scene.remove(p.m)); ev = null; };
  // a clear spot beside the road, some way ahead of the jeep
  const ahead = J => { const fx = Math.sin(J.heading), fz = Math.cos(J.heading), l = nodes.filter(n => { const dx = n.x - J.pos.x, dz = n.z - J.pos.z, d = Math.hypot(dx, dz); return !n.r.bridge && n.r.kind === 'ashram' && n.e.length === 2 && d > 42 && d < 85 && (dx * fx + dz * fz) / d > .8 && Math.abs(n.y - J.pos.y) < 6; }).sort(() => Math.random() - .5);
    for (const n of l) { const q = nodes[n.e[0][0]], L = Math.hypot(q.x - n.x, q.z - n.z) || 1, tx = (q.x - n.x) / L, tz = (q.z - n.z) / L, o = n.r.w / 2 + 1; for (const s of [1, -1]) { const at = k => [n.x - tz * o * k, n.z + tx * o * k], a = at(s), b = at(-s); if (clear(...a, 1) && clear(...b, 1) && roadDist(...a) > .4 && roadDist(...b) > .4) return { n, a, b }; } } return null; };
  const person = (i, x, z, ry) => { const m = figure(folk(i), 'stand'); m.position.set(x, height(x, z) + .1, z); m.rotation.y = ry; scene.add(m); return { m, i, w: folk(i), ph: Math.random() }; };
  const H = { get event() { return ev; }, get figures() { return ev ? ev.who.map(p => p.m) : []; }, stop: gone, crossed: 0,
    start(kind, J) { gone(); const s = ahead(J); if (!s) return false; const [x, z] = s.a, face = Math.atan2(s.b[0] - x, s.b[1] - z), side = [Math.cos(face), -Math.sin(face)]; ev = { kind, x, z, ...s, face, t: 0, go: 0, who: kind === 'cross' ? [4, 5, 1, 0].map((i, k) => person(i, x + side[0] * (k - 1.5) * .85, z + side[1] * (k - 1.5) * .85, face)) : [person(any([1, 2, 3, 7, 8, 9]), x, z, face)] }; return true; },
    near: P => ev?.kind === 'wave' && Math.hypot(P.x - ev.x, P.z - ev.z) < 9,
    take() { const i = ev.who[0].i; gone(); wait = 70 + Math.random() * 50; return i; },
    // busy: nothing new may start now. Returns 'crossed' when a group has reached the other side
    tick(dt, t, J, busy, crossOnly) { if (!ev) { if (busy) return; wait -= dt; if (wait < 0 && Math.abs(J.u) > 3) { wait = H.start(!crossOnly && Math.random() < .6 ? 'wave' : 'cross', J) ? 60 + Math.random() * 45 : 6; if (ev) return ev.kind; } return; }
      ev.t += dt; const d = Math.hypot(J.pos.x - ev.x, J.pos.z - ev.z), W2 = Math.hypot(ev.b[0] - ev.a[0], ev.b[1] - ev.a[1]);
      if (ev.kind === 'wave') { const p = ev.who[0]; p.m.geometry = p.w.g(d < 40 && Math.sin(t * 1.4) > -.5 ? 'namaste' : 'stand'); p.m.rotation.y = Math.atan2(J.pos.x - ev.x, J.pos.z - ev.z); }
      else { if (!ev.go && d < 24 && d > 3 && Math.abs(J.u) < .8) ev.go = .01; if (ev.go && ev.go < W2 + 3) { ev.go += dt * 1.25; ev.who.forEach((p, k) => { const s = Math.max(0, Math.min(W2 + .8, ev.go - k * .35)), side = [Math.cos(ev.face), -Math.sin(ev.face)], x = ev.a[0] + Math.sin(ev.face) * s + side[0] * (k - 1.5) * .85, z = ev.a[1] + Math.cos(ev.face) * s + side[1] * (k - 1.5) * .85, m = s > 0 && s < W2 + .8; p.m.position.set(x, height(x, z) + .1, z); p.m.geometry = m ? p.w.g('walk', Math.floor((t * 1.1 + p.ph) * NW) % NW) : p.w.g(s ? 'namaste' : 'stand'); if (s >= W2 + .8) p.m.rotation.y = Math.atan2(J.pos.x - x, J.pos.z - z); }); if (ev.go >= W2 + 2) { ev.go = 99; ev.kind = 'done'; return 'crossed'; } } }
      if (d > 100 || ev.t > 150) gone(); } };
  return H;
}
