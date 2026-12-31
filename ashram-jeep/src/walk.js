// Getting down from the jeep: walking, going inside, sitting to meditate, and the people who walk along with you.
import * as THREE from 'three';
import { PLACES, W } from '../../shared/ashram-map.js';
import { Builder, clamp } from './util.js';
import { height, surface, lakeDist, inBridge, bridge, deckY, lift, HALF } from './ground.js';
import { hit } from './campus.js';
import { FOLK, folk, figure, NW, FAR } from './folk.js';

const turnTo = (a, b, k) => { let e = b - a; e = Math.atan2(Math.sin(e), Math.cos(e)); return a + e * Math.min(1, k); };
const ITEMS = { // things carried by hand
  chai(B) { B.cyl(.085, .1, .26, '#d5d2cb', 0, -.36, 0, { seg: 16, mat: 'dome' }); B.cyl(.05, .085, .06, '#b9b6ae', 0, -.1, 0, { seg: 14, mat: 'dome' }); B.put(new THREE.TorusGeometry(.085, .008, 5, 14, Math.PI), '#8a8780', 0, -.08, 0, { mat: 'dome' }); },
  bucket(B) { B.cyl(.15, .115, .27, '#c9ced2', 0, -.42, 0, { seg: 18, mat: 'dome' }); B.cyl(.135, .135, .012, '#d98a1e', 0, -.18, 0, { seg: 16 }); B.put(new THREE.TorusGeometry(.15, .007, 5, 16, Math.PI), '#8a8f93', 0, -.16, 0, { mat: 'dome' }); B.limb([.08, -.2, 0], [.1, .02, .05], .009, .009, '#b9bec2', { seg: 5, nj: 1, mat: 'dome' }); },
  bag(B) { B.sph(.17, '#c9a56b', 0, -.24, 0, { s: [1, 1.15, .8], seg: 12 }); B.cyl(.05, .09, .1, '#b08d55', 0, -.1, 0, { seg: 9 }); },
};
export const LITTER = B => { B.rbox(.2, .05, .15, .02, '#f4f1e8', 0, 0, 0, { rz: .2 }); B.cyl(.05, .04, .11, '#e8e2d2', .2, 0, .1, { rz: 1.3, seg: 9 }); B.box(.14, .02, .2, '#d98a3a', -.18, .01, .06, { ry: .7 }); };

export function createWalk(scene, people, rooms) {
  const you = FOLK[0], me = figure(you, 'stand'); me.visible = false; scene.add(me); const hand = {}; for (const k in ITEMS) { const b = new Builder(); ITEMS[k](b); hand[k] = b.build(); hand[k].visible = false; hand[k].position.set(-.3, .78, .06); me.add(hand[k]); }
  const pot = new THREE.Mesh(rooms.rooms.shiva.pot, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .75 })); pot.position.set(0, 1.12, .42); pot.visible = false; me.add(pot);
  const E = { x: 0, z: 0 };
  // keep a circle out of walls, water, the jeep and other people
  const solid = (P, r, J, others) => {
    const deck = inBridge(P.x, P.z, .6) && P.y > deckY(P.x) - 1.7; for (let k = 0; k < 3; k++) { if (deck && lift(P.x) > .5) break; const h = hit(P.x, P.z, r); if (!h) break; P.x += h.nx * h.d; P.z += h.nz * h.d; }
    if (deck && lift(P.x) > .3) { const lim = bridge.half - .7, dz = P.z - bridge.z; if (Math.abs(dz) > lim) P.z = bridge.z + Math.sign(dz) * lim; } else if (!deck && inBridge(P.x, P.z, .3) && lift(P.x) > .7 && !(P.x > bridge.x1 + 1 && P.x < bridge.x2 - 1)) { const s = Math.sign(P.z - bridge.z) || 1; P.z = bridge.z + s * (bridge.half + .35); }
    const ld = lakeDist(P.x, P.z); if (ld < .9) { const e = .5, nx = lakeDist(P.x + e, P.z) - lakeDist(P.x - e, P.z), nz = lakeDist(P.x, P.z + e) - lakeDist(P.x, P.z - e), l = Math.hypot(nx, nz) || 1; P.x += nx / l * (.9 - ld); P.z += nz / l * (.9 - ld); }
    if (J) { const s = Math.sin(J.heading), c = Math.cos(J.heading), dx = P.x - J.pos.x, dz = P.z - J.pos.z, f = dx * s + dz * c, q = dx * c - dz * s, of = 2.15 + r - Math.abs(f), oq = 1 + r - Math.abs(q); if (of > 0 && oq > 0 && Math.abs(P.y - J.pos.y) < 2) { if (oq < of) { P.x += c * Math.sign(q || 1) * oq; P.z -= s * Math.sign(q || 1) * oq; } else { P.x += s * Math.sign(f) * of; P.z += c * Math.sign(f) * of; } } }
    if (others) for (const m of others) { const dx = P.x - m.position.x, dz = P.z - m.position.z, d = Math.hypot(dx, dz); if (m.visible && d < r + .32 && d > .001 && Math.abs(m.position.y - P.y) < 1.6) { P.x += dx / d * (r + .32 - d); P.z += dz / d * (r + .32 - d); } }
    P.x = clamp(P.x, -HALF[0], HALF[0]); P.z = clamp(P.z, -HALF[1], HALF[1]);
  };
  const free = (x, z, r = .4) => !hit(x, z, r) && lakeDist(x, z) > 1.2;
  const doorAt = new Map(), door = k => { // the last clear step on the way from a place's stop to its building
    if (doorAt.has(k)) return doorAt.get(k); const p = PLACES[k], [x, z] = W(...p.stop), [X, Z] = W(...p.at), L = Math.hypot(X - x, Z - z), ux = (X - x) / L, uz = (Z - z) / L; let t = 0; while (t < L - 2 && t < 60 && free(x + ux * (t + .4), z + uz * (t + .4), .55)) t += .4; t = Math.max(0, t - .5); const o = { x: x + ux * t, z: z + uz * t, face: Math.atan2(-ux, -uz), far: t }; doorAt.set(k, o); return o; };
  const person = (i, x, z, ry, mode) => { const m = figure(folk(i), 'stand'); m.position.set(x, surface(x, z, 99) , z); m.position.y = height(x, z) + .1; m.rotation.y = ry; scene.add(m); return { i, m, w: folk(i), mode, ph: 0, v: 0 }; };
  const drop = l => { l.forEach(p => scene.remove(p.m)); l.length = 0; };
  const G = { on: false, foot: true, pos: me.position, heading: 0, yaw: 0, u: 0, vx: 0, vz: 0, bump: 0, jolt: 0, st: 0, mode: 'walk', room: null, back: null, held: null, t: 0, brisk: 0, ph: 0, trail: [], party: [], hosts: [], bye: [], spot: null, door: null, steps: 0, me, person, free,
    get figures() { return [...G.party, ...G.hosts, ...G.bye].map(p => p.m); }, get outside() { return G.room && !G.room.world ? G.back : G.pos; },
    where: s => { if (typeof s === 'string') return door(s); const [x, z] = W(...s); let b = { x, z, face: 0 }; if (!free(x, z)) for (let r = .6; r < 9; r += .6) { let ok = 0; for (let i = 0; i < 16 && !ok; i++) { const X = x + Math.sin(i * .3927) * r, Z = z + Math.cos(i * .3927) * r; if (free(X, Z, .6)) { b = { x: X, z: Z, face: 0 }; ok = 1; } } if (ok) break; } return b; },
    clear() { drop(G.party); drop(G.hosts); drop(G.bye); G.hold(null); }, hold(k) { G.held = k; for (const i in hand) hand[i].visible = i === k; },
    exit(J) { // step down on the driver's side, or wherever there is room
      const s = Math.sin(J.heading), c = Math.cos(J.heading); let p = null; for (const [q, f] of [[-1.65, 0], [1.65, 0], [-1.65, -1.6], [1.65, -1.6], [0, -3], [0, 3]]) { const x = J.pos.x + c * q + s * f, z = J.pos.z - s * q + c * f; if (free(x, z, .38)) { p = { x, z }; break; } } if (!p) return false;
      G.pos.set(p.x, surface(p.x, p.z, J.pos.y + .6), p.z); G.heading = G.yaw = J.heading; G.on = true; G.mode = 'walk'; G.u = G.vx = G.vz = G.brisk = 0; G.trail = [{ x: p.x, z: p.z }]; me.visible = true; return true; },
    enter() { G.on = false; G.u = 0; me.visible = false; G.room = null; },
    unload(ids, J, bye) { const s = Math.sin(J.heading), c = Math.cos(J.heading); ids.forEach((id, i) => { let p = null; for (const [q, f] of [[1.9, .2 - i * 1.1], [2.6, -.4 - i], [-2.2, -.9 - i], [0, -3.2 - i]]) { const x = J.pos.x + c * q + s * f, z = J.pos.z - s * q + c * f; if (free(x, z, .35)) { p = { x, z }; break; } } p = p || { x: J.pos.x - s * (3.2 + i), z: J.pos.z - c * (3.2 + i) }; const o = person(id, p.x, p.z, Math.atan2(J.pos.x - p.x, J.pos.z - p.z)); o.m.position.y = surface(p.x, p.z, J.pos.y + .6); (bye ? G.bye : G.party).push(o); }); },
    host(ids, p, near) { drop(G.hosts); const f = near ? Math.atan2(near.x - p.x, near.z - p.z) : p.face; ids.forEach((id, i) => { const q = (i - (ids.length - 1) / 2) * .9; G.hosts.push(person(id, p.x + Math.cos(f) * q, p.z - Math.sin(f) * q, f)); }); },
    join() { G.party.push(...G.hosts); G.hosts = []; }, part() { G.bye.push(...G.party); G.party = []; },
    into(room, from) { room.make?.(); G.back = { x: from.x, z: from.z, h: from.h, y: G.pos.y }; G.room = room; const s = room.spawn; G.pos.set(s.x, room.floor(s.x, s.z), s.z); G.heading = G.yaw = s.h; G.u = 0; G.mode = 'walk'; },
    outside_() { const b = G.back; G.room = null; G.mode = 'walk'; const x = b.x + Math.sin(b.h) * .4, z = b.z + Math.cos(b.h) * .4; G.pos.set(x, surface(x, z, b.y + 1), z); G.heading = G.yaw = b.h; },
    sit(s) { G.mode = 'sit'; G.t = 0; G.seat = s.pose; G.pos.set(s.x, s.y ?? G.room.floor(s.x, s.z), s.z); G.heading = s.h; G.u = 0; }, pour(s) { G.mode = 'pour'; G.t = 0; G.pos.x = s.x; G.pos.z = s.z; G.heading = s.h; G.u = 0; }, serve() { if (G.mode === 'walk') { G.mode = 'serve'; G.t = 0; G.u = 0; } }, namaste() { if (G.mode === 'walk') { G.mode = 'namaste'; G.t = 0; G.u = 0; } },
    tick(dt, dir, J) { // dir: x right, y forward, as seen by the camera
      G.t += dt; const P = G.pos, amt = Math.min(1, Math.hypot(dir.x, dir.y)), bare = !!(G.room && !G.room.world);
      if (G.mode === 'sit' && amt > .3 && G.t > 1) { G.mode = 'walk'; P.x -= Math.sin(G.heading) * .15; } if (G.mode === 'namaste' && G.t > 1.6 || G.mode === 'pour' && G.t > 7 || G.mode === 'serve' && G.t > .9) G.mode = 'walk';
      if (G.mode === 'walk') {
        G.brisk = amt > .8 ? Math.min(1, G.brisk + dt / 2.5) : Math.max(0, G.brisk - dt * 2); const top = G.room && !G.room.world ? 1.9 : 1.75 + 2.1 * G.brisk; G.u += clamp(amt * top - G.u, -9 * dt, 5 * dt); if (G.u < .04) G.u = 0;
        if (amt > .1) { const want = G.yaw - Math.atan2(dir.x, dir.y); G.heading = turnTo(G.heading, want, dt * 9); if (dir.y > -.5) G.yaw = turnTo(G.yaw, G.heading, dt * 1.5 * amt); }
        const ox = P.x, oz = P.z, n = Math.max(1, Math.ceil(G.u * dt / .08)); for (let i = 0; i < n; i++) { P.x += Math.sin(G.heading) * G.u * dt / n; P.z += Math.cos(G.heading) * G.u * dt / n; if (G.room) G.room.solid(P, .32); else solid(P, .34, J, i ? null : [...G.hosts, ...G.bye].map(p => p.m).concat(people.still)); }
        const go = Math.hypot(P.x - ox, P.z - oz); G.vx = (P.x - ox) / Math.max(dt, .001); G.vz = (P.z - oz) / Math.max(dt, .001); const a = G.ph; G.ph += go / 1.15; if (Math.floor(G.ph * 2) !== Math.floor(a * 2)) G.steps++;
        const y = G.room ? G.room.floor(P.x, P.z) : surface(P.x, P.z, P.y + .6); P.y += (y - P.y) * Math.min(1, dt * 14); const moving = go / Math.max(dt, .001) > .25; me.geometry = moving ? you.g('walk', Math.floor(G.ph * NW) % NW, false, bare) : you.g('stand', 0, false, bare);
        const l = G.trail[G.trail.length - 1]; if (!l || Math.hypot(l.x - P.x, l.z - P.z) > .3) { G.trail.push({ x: P.x, z: P.z }); if (G.trail.length > 90) G.trail.shift(); }
      } else me.geometry = you.g({ sit: G.seat || 'lotus', pour: G.t < 5 ? 'pour' : 'namaste', namaste: 'namaste', serve: 'serve' }[G.mode], 0, false, bare);
      pot.visible = G.mode === 'pour' && G.t < 5; pot.rotation.x = clamp((G.t - .5) * 1.6, 0, 1.15); me.rotation.set(0, G.heading, 0); rooms.rooms.shiva.pouring = G.mode === 'pour' && G.t > 1 && G.t < 5 ? 1 : 0;
      // the footbridges to the roof garden: step on, step off
      if (G.mode === 'walk') { const roof = rooms.rooms.roof; if (!G.room) { for (const q of roof.ways) { const [s, o] = q.to(P.x, P.z); if (s > .15 && s < 1.6 && Math.abs(o) < 1.2 && Math.abs(P.y - q.at(s)) < 1.2) G.room = roof; } } else if (G.room === roof) for (const q of roof.ways) { const [s, o] = q.to(P.x, P.z); if (s < 0 && Math.abs(o) < 2) G.room = null; } }
      // where a door or a mat is close enough to use
      G.spot = G.door = null; if (G.mode === 'walk') { if (G.room) { let b = 9; for (const s of G.room.spots) { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < s.r && d < b) { b = d; G.spot = s; } } } else { let b = 9; for (const s of rooms.open) { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < s.r && d < b) { b = d; G.spot = s; } } } if (!G.room) for (const d of rooms.doors) if (Math.hypot(d.x - P.x, d.z - P.z) < 2.3) G.door = d; }
    },
    others(dt, J, near) { // people who follow you, wait for you, or have just said goodbye
      const P = G.pos; G.party.forEach((p, i) => { const m = p.m.position; let need = 1.25 + i * .85, k = G.trail.length - 1, x = P.x, z = P.z; while (k >= 0 && need > 0) { const q = G.trail[k], d = Math.hypot(q.x - x, q.z - z); need -= d; x = q.x; z = q.z; k--; } const dx = x - m.x, dz = z - m.z, l = Math.hypot(dx, dz), me_ = Math.hypot(P.x - m.x, P.z - m.z), go = G.on && !G.room && l > .25 && me_ > 1.05; const v = go ? Math.min(l * 2.4, Math.max(1.5, G.u * 1.2 + (me_ > 4 ? 1 : 0))) : 0; p.v += clamp(v - p.v, -8 * dt, 5 * dt);
        if (p.v > .15 && l > .02) { const s = Math.min(l, p.v * dt); m.x += dx / l * s; m.z += dz / l * s; p.ph += s / (p.w.sari ? .74 : 1.15); p.m.rotation.y = turnTo(p.m.rotation.y, Math.atan2(dx, dz), dt * 8); } else p.m.rotation.y = turnTo(p.m.rotation.y, Math.atan2(P.x - m.x, P.z - m.z), dt * 4); G.party.forEach((o, j) => { if (j < i) { const ex = m.x - o.m.position.x, ez = m.z - o.m.position.z, d = Math.hypot(ex, ez) || .01; if (d < .7) { m.x += ex / d * (.7 - d); m.z += ez / d * (.7 - d); } } });
        E.x = m.x; E.z = m.z; E.y = m.y; solid(E, .28, J); m.x = E.x; m.z = E.z; m.y = surface(m.x, m.z, m.y + .6); p.m.geometry = p.v > .25 ? p.w.g('walk', Math.floor(p.ph * NW) % NW) : p.w.g('stand'); });
      for (const l of [G.hosts, G.bye]) l.forEach(p => { const d = p.m.position.distanceTo(near); p.m.visible = d < 170; p.m.geometry = p.w.g(d < 14 ? 'namaste' : 'stand', 0, d > FAR); if (d < 14) p.m.rotation.y = turnTo(p.m.rotation.y, Math.atan2(near.x - p.m.position.x, near.z - p.m.position.z), dt * 4); });
      for (let i = G.bye.length - 1; i >= 0; i--) if (G.bye[i].m.position.distanceTo(near) > 75) { scene.remove(G.bye[i].m); G.bye.splice(i, 1); } },
  }; return G;
}
