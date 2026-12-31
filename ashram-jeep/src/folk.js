// The people of the game. Seven modelled people (made in Blender by tools/make-people.py, stored inside the page) in fourteen
// sets of clothes, plus the guards. Poses are worked out once from the bones and kept as plain shapes, so a crowd stays cheap.
import * as THREE from 'three';
import { LITE } from './util.js';
/* global PEOPLE */
export const NW = 16, FAR = LITE ? 9 : 24; // steps in the walk; metres at which the light version takes over

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), models = new Map();
function model(name) {
  if (models.has(name)) return models.get(name);
  const raw = bytes(PEOPLE[name].bin), hl = new DataView(raw.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + hl))); let at = 4 + hl;
  const take = (T, n) => { const a = new T(raw.buffer, at, n); at += n * T.BYTES_PER_ELEMENT; return a; };
  const lods = h.lod.map(({ v, i }) => { const l = { v, pos: take(Int16Array, v * 4), nor: take(Int8Array, v * 4), uv: take(Uint16Array, v * 2), j: take(Uint8Array, v * 4), w: take(Uint8Array, v * 4) }; l.ix = take(Uint16Array, i); if (i % 2) at += 2; l.uvA = new THREE.BufferAttribute(l.uv, 2, true); l.ixA = new THREE.BufferAttribute(l.ix, 1); return l; });
  const m = { h, lods, fr: take(Int16Array, h.frames * h.joints * 12), made: new Map() }; models.set(name, m); return m;
}
// one pose as a finished shape
const shoeless = (l) => { if (l.bare) return l.bare; const o = [], q = 65535 / 1024, on = i => { const u = l.uv[i * 2] / q, v = l.uv[i * 2 + 1] / q; return u >= 352 && u <= 384 && v >= 464 && v <= 496; }; for (let i = 0; i < l.ix.length; i += 3) if (!(on(l.ix[i]) && on(l.ix[i + 1]) && on(l.ix[i + 2]))) o.push(l.ix[i], l.ix[i + 1], l.ix[i + 2]); return l.bare = new THREE.BufferAttribute(new Uint16Array(o), 1); }; // indoors the sandals come off
function shape(name, pose, k, far, bare) {
  const m = model(name), key = pose + k + (far ? 'f' : 'n') + (bare ? 'b' : ''); if (m.made.has(key)) return m.made.get(key);
  const l = m.lods[far ? 1 : 0], M = m.fr, o = (m.h.poses[pose][0] + k) * m.h.joints * 12, P = new Float32Array(l.v * 3), N = new Int8Array(l.v * 4), a = 4 / 32767, b = 2.5 / 32767;
  for (let i = 0; i < l.v; i++) {
    const x = l.pos[i * 4] * b, y = l.pos[i * 4 + 1] * b, z = l.pos[i * 4 + 2] * b, n0 = l.nor[i * 4], n1 = l.nor[i * 4 + 1], n2 = l.nor[i * 4 + 2];
    for (let r = 0; r < 3; r++) { let p = 0, n = 0; for (let q = 0; q < 4; q++) { const w = l.w[i * 4 + q]; if (!w) break; const e = o + l.j[i * 4 + q] * 12 + r * 4, s = w / 255 * a; p += s * (M[e] * x + M[e + 1] * y + M[e + 2] * z + M[e + 3]); n += s * (M[e] * n0 + M[e + 1] * n1 + M[e + 2] * n2); } P[i * 3 + r] = p; N[i * 4 + r] = Math.max(-127, Math.min(127, n)); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', l.uvA); g.setIndex(bare ? shoeless(l) : l.ixA); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .85, 0), 1.25); m.made.set(key, g); return g;
}

// Clothes. a: main cloth, a2: its second colour, b: sari end, dupatta or shawl, c: blouse or trousers, g: thread, sk: skin, hr: hair
const GOLD = '#d9a441', DARK = '#1d1714', GREY = '#b9b4ad';
const WEAR = [ // men on even numbers, women on odd
  ['kurta', { a: '#f4ecdb', c: '#efe6d3', g: '#d8c9a4' }], ['sari', { a: '#c23a6a', a2: '#6d1f52', c: '#e0b04c' }],
  ['shirt', { a: '#5f86ad', a2: '#dfe6ea', c: '#2f3440', sk: 1.08 }], ['salwar', { a: '#1f7f80', a2: '#f0d9a0', b: '#f3d98e', b2: '#1f7f80', c: '#f1e4c6' }],
  ['thatha', { a: '#f1e8d4', b: '#e8842a', b2: '#b8481c', c: '#efe6d3', hr: '#d6d2cb' }], ['amma', { a: '#6b3f8d', a2: '#c9853a', c: '#c9853a', hr: GREY }],
  ['kurta', { a: '#8fb4c9', c: '#f0eadc', sk: .84 }], ['sari', { a: '#b3202c', a2: '#5c1230', c: '#2f5a3a', sk: .84 }],
  ['kurta', { a: '#dc9a2e', c: '#f2e9d5', sk: 1.12 }], ['salwar', { a: '#d9668a', a2: '#fff0dc', b: '#fff0dc', b2: '#d9668a', c: '#8f2f58', sk: .86 }],
  ['shirt', { a: '#f0ece2', a2: '#b9c6cf', c: '#6a5a48', sk: .9 }], ['sari', { a: '#2f7a4a', a2: '#8f1f2c', c: '#8f1f2c', sk: 1.1 }],
  ['thatha', { a: '#c9d8df', b: '#f6f0e2', b2: '#8a2b2b', c: '#f3ecdc', hr: '#8d8a86', sk: .86 }], ['amma', { a: '#e6d5ac', a2: '#a5292f', c: '#a5292f', hr: '#8b8580', sk: .88 }]];
const FORCE = [1, 1.1, .9].map(sk => ['guard', { a: '#a9c4de', a2: '#e9eef2', c: '#1f2c47', sk }]);
const S = LITE ? 512 : 1024, K = S / 1024, AREA = { skin: [[0, 0, 352, 688], [352, 0, 320, 320]], hair: [[672, 0, 352, 352], [448, 320, 128, 128], [480, 464, 64, 32]], a: [[352, 528, 672, 496]], b: [[0, 688, 352, 336]], c: [[848, 352, 176, 176]] };
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function dye(img, w) { // the picture sheet holds shade and pattern; put the colours in
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, S, S);
  const each = (l, f) => { for (const r of l) { const [X, Y, W, H] = r.map(v => v * K), d = x.getImageData(X, Y, W, H); f(d.data); x.putImageData(d, X, Y); } };
  const sk = w.sk || 1; if (sk !== 1) each(AREA.skin, d => { for (let i = 0; i < d.length; i += 4) { d[i] *= sk; d[i + 1] *= sk * (sk < 1 ? .98 : 1); d[i + 2] *= sk * (sk < 1 ? .95 : 1); } });
  const hr = rgb(w.hr || DARK); each(AREA.hair, d => { for (let i = 0; i < d.length; i += 4) { const s = d[i] / 200; d[i] = hr[0] * s; d[i + 1] = hr[1] * s; d[i + 2] = hr[2] * s; } });
  const cloth = (l, c1, c2) => { const p = rgb(c1), q = rgb(c2), g = rgb(w.g || GOLD); each(l, d => { for (let i = 0; i < d.length; i += 4) { const s = d[i] / 204, G = d[i + 1] / 255, F = d[i + 2] / 255 * (1 - G), A = 1 - G - F; for (let k = 0; k < 3; k++) d[i + k] = s * (p[k] * A + q[k] * F + g[k] * G); } }); };
  cloth(AREA.a, w.a, w.a2 || w.a); cloth(AREA.b, w.b || w.a, w.b2 || w.a2 || w.a); cloth(AREA.c, w.c, w.c); return c;
}
const skins = new Map(), queue = []; let busy = false;
const pictures = new Map(), picture = n => pictures.get(n) || (pictures.set(n, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/webp;base64,' + PEOPLE[n].webp; })), pictures.get(n));
async function work() { if (busy) return; busy = true; while (queue.length) { const [name, w, m] = queue.shift(); try { const t = new THREE.CanvasTexture(dye(await picture(name), w)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; m.map = t; m.color.set(0xffffff); m.needsUpdate = true; } catch (e) { console.warn('person picture', name, e); } await new Promise(r => setTimeout(r)); } busy = false; }
function material(key, name, w) { if (!skins.has(key)) { const m = new THREE.MeshStandardMaterial({ color: w.a, roughness: .7, alphaTest: .35, side: THREE.DoubleSide }); skins.set(key, m); queue.push([name, w, m]); work(); } return skins.get(key); }

const kit = (key, [name, w]) => ({ name, woman: /sari|amma|salwar/.test(name), sari: /sari|amma/.test(name), get mat() { return material(key, name, w); }, g: (pose, k = 0, far = false, bare = false) => shape(name, pose, k, far, bare), hip: pose => model(name).h.hip[pose] });
export const FOLK = WEAR.map((w, i) => kit(i, w)), GUARDS = FORCE.map((w, i) => kit('g' + i, w));
export const folk = i => FOLK[i % FOLK.length];

export function figure(who, pose = 'stand') { const m = new THREE.Mesh(who.g(pose), who.mat); m.castShadow = m.receiveShadow = true; m.userData.who = who; m.userData.pose = pose; return m; }
// Someone sitting in a vehicle; x, y, z is the seat. Riders are added to the vehicle's own group, light version for passing traffic.
export function rider(group, i, x, y, z, pose = 'ride', far = false) { const w = folk(i), h = w.hip(pose), m = new THREE.Mesh(w.g(pose, 0, far), w.mat); m.position.set(x, y + .085 - h[1], z - .03 - h[2]); m.castShadow = m.receiveShadow = true; group.add(m); return m; }
