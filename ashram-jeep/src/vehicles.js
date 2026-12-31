// Shared vehicle parts: curved car bodies with real windows, arches and alloy wheels. No real makes or badges.
import * as THREE from 'three';
import { LITE, loft } from './util.js';
let few = LITE; // parked vehicles are drawn by the dozen, so they use fewer facets
const K = '#1d1b1a', CHROME = '#d3d6d8', GL = '#1c2830';

export function wheel(B, x, y, z, r, w, o = {}) { // centre of the wheel; the finished face looks away from the middle of the car
  const s = Math.sign(x) || 1, seg = few ? 16 : 24, X = x + s * w * .44, rim = o.rim || CHROME, n = o.spokes || 5;
  B.lathe([[r * .6, -w / 2], [r * .9, -w / 2], [r * .985, -w * .4], [r, -w * .2], [r, w * .2], [r * .985, w * .4], [r * .9, w / 2], [r * .6, w / 2]], K, x, y, z, { rz: 1.5708, seg });
  B.cyl(r * .64, r * .64, w * .7, '#2c2d2f', x, y - w * .35, z, { rz: 1.5708, seg }); B.put(new THREE.TorusGeometry(r * .6, r * .045, few ? 4 : 6, seg), rim, X, y, z, { ry: 1.5708, mat: 'dome' });
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + .3, h = r * .58; B.box(w * .12, h, r * (n > 6 ? .1 : .17), rim, X - s * w * .02, y + Math.cos(a) * r * .32 - h / 2, z + Math.sin(a) * r * .32, { rx: a, mat: 'dome' }); }
  B.cyl(r * .15, r * .15, w * .2, rim, X, y - w * .1, z, { rz: 1.5708, seg: 12, mat: 'dome' }); }

export const arch = (B, x, y, z, r, c) => { const s = Math.sign(x); B.cyl(r, r, .1, '#0f0e0e', x - s * .045, y - .05, z, { rz: 1.5708, seg: few ? 16 : 24 }); const g = new THREE.TorusGeometry(r, .022, few ? 4 : 5, few ? 12 : 20, Math.PI); B.put(g, c, x, y, z, { ry: 1.5708, mat: 'paint' }); };
export const mirror = (B, x, y, z, c) => { const s = Math.sign(x); B.limb([x, y, z], [x + s * .1, y + .03, z], .014, .014, K, { seg: 5 }); B.sph(.075, c, x + s * .15, y + .05, z, { s: [1, .72, .5], seg: 10, seg2: 7, mat: 'paint' }); B.sph(.06, CHROME, x + s * .15, y + .05, z - .016, { s: [1, .7, .45], seg: 9, seg2: 6, mat: 'dome' }); };

const TYPES = { // body and cabin outlines from the rear bumper to the nose: [z, height]; cabin outline; rear, front and middle pillars
  suv: { r: .33, top: 1.62, deck: [[-1.93, .86], [-1.86, .97], [-1.3, 1], [.6, .99], [.95, .98], [1.5, .93], [1.8, .84], [1.93, .72]], cab: [[-1.84, .97], [-1.72, 1.32], [-1.5, 1.52], [-.8, 1.6], [-.1, 1.6], [.18, 1.54], [.98, .97]], roof: [-1.66, .16], mid: [-1.12, -.36] },
  hatch: { r: .3, top: 1.5, deck: [[-1.8, .8], [-1.72, .93], [-1.1, .95], [.6, .93], [1, .9], [1.45, .82], [1.7, .72], [1.82, .6]], cab: [[-1.68, .92], [-1.48, 1.24], [-1.15, 1.42], [-.6, 1.48], [-.05, 1.47], [.22, 1.4], [1.05, .9]], roof: [-1.3, .2], mid: [-1.0, -.32] },
  sedan: { r: .31, top: 1.44, deck: [[-2.0, .82], [-1.92, .92], [-1.3, .95], [.5, .92], [.95, .89], [1.55, .82], [1.85, .72], [2.0, .6]], cab: [[-1.6, .92], [-1.1, 1.3], [-.8, 1.4], [-.4, 1.43], [0, 1.42], [.22, 1.36], [1, .9]], roof: [-.95, .2], mid: [-.9, -.3] },
};
// Finished car facing +z with its wheels on y = 0. k: width, height and length factors. lit: lamps that glow at night.
export function carBody(B, c, type = 'suv', { k = [1, 1, 1], lit = 0, rim } = {}) { few = LITE || !lit;
  const T = TYPES[type], [a, b, l] = k, P = { mat: 'paint' }, seg = LITE ? 14 : few ? 20 : 28, y0 = .27, W = .8, n = 4.2, tum = p => { p.x *= 1 - .22 * Math.max(0, p.y / b - .95) / .6; };
  const wide = z => W * (1 - .1 * Math.pow(Math.abs(z / T.deck[T.deck.length - 1][0]), 5)), ring = ([z, h], q = 1) => ({ c: [0, (y0 + h) / 2 * b, z * l], w: wide(z) * q * a, d: (h - y0) / 2 * q * b }), D = T.deck, e = D.length - 1, close = i => ({ ...ring(D[i], .86), c: [0, (y0 + D[i][1]) / 2 * b, (D[i][0] + (i ? .035 : -.035)) * l] }), end = i => ({ ...close(i), w: .001, d: .001 });
  B.put(loft([end(0), close(0), ...D.map(q => ring(q)), close(e), end(e)], { axis: 'z', seg, n }), c, 0, 0, 0, P);
  const deckAt = z => { for (let i = 1; i <= e; i++) if (z <= D[i][0]) { const t = (z - D[i - 1][0]) / (D[i][0] - D[i - 1][0]); return D[i - 1][1] + (D[i][1] - D[i - 1][1]) * t; } return D[e][1]; }, sideX = (y, z) => { const h = deckAt(z), t = Math.abs((y - (y0 + h) / 2) / ((h - y0) / 2)); return wide(z) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, t), n)), 1 / n); };
  // cabin glass, painted roof and pillars
  const cab = T.cab.map(([z, h]) => { const lo = deckAt(z) - .12; return { c: [0, (lo + h) / 2 * b, z * l], w: .735 * a, d: (h - lo) / 2 * b }; }); B.put(loft([{ ...cab[0], w: .001 }, ...cab, { ...cab[cab.length - 1], w: .001 }], { axis: 'z', seg, n: 5, bend: tum }), GL, 0, 0, 0, { mat: 'glass' });
  const cabAt = z => { const C = T.cab; for (let i = 1; i < C.length; i++) if (z <= C[i][0]) { const t = (z - C[i - 1][0]) / (C[i][0] - C[i - 1][0]); return C[i - 1][1] + (C[i][1] - C[i - 1][1]) * t; } return .9; }, [r0, r1] = T.roof, R = []; for (let i = 0; i <= 6; i++) { const z = r0 + (r1 - r0) * i / 6; R.push({ c: [0, (cabAt(z) - .012) * b, z * l], w: .72 * a, d: .042 * b }); } B.put(loft([{ ...R[0], w: .001, d: .001 }, ...R, { ...R[6], w: .001, d: .001 }], { axis: 'z', seg, n: 3.4, bend: tum }), c, 0, 0, 0, P);
  const pil = (z0, h0, z1, h1, r, col) => { for (const s of [-1, 1]) { const X = h => .738 * (1 - .22 * Math.max(0, h - .95) / .6) * a * s; B.limb([X(h0), h0 * b, z0 * l], [X(h1), h1 * b, z1 * l], r, r, col, { seg: 6, mat: 'paint' }); } }, C = T.cab, ce = C.length - 1;
  pil(C[ce][0] - .03, C[ce][1] + .02, r1 - .02, cabAt(r1) - .03, .03, c); pil(C[0][0] + .06, C[0][1] + .04, r0 + .04, cabAt(r0) - .03, .045, c); for (const z of T.mid) pil(z, deckAt(z) - .03, z, cabAt(z) - .05, .024, K);
  // shut lines, handles, sills, arches, wheels, lamps, bumpers and mirrors
  const axle = [e > 0 ? D[e][0] - .7 : 1.2, D[0][0] + .72], at = (y, z, s, o = .001) => [s * (sideX(y, z) + o) * a, y * b, z * l];
  for (const s of [-1, 1]) {
    if (!few) for (const z of [T.mid[0] + .02, T.mid[1], .62]) for (let q = 0; q < 4; q++) { const h = deckAt(z) - .06, u = .36, v = i => u + (h - u) * i / 4; B.limb(at(v(q), z, s), at(v(q + 1), z, s), .0045, .0045, '#161514', { seg: 4, nj: 1 }); }
    for (const z of [T.mid[1] + .14, T.mid[0] + .16]) { const p = at(deckAt(z) - .17, z, s, .008); B.rbox(.022, .026, .15, .008, CHROME, p[0], p[1], p[2], { mat: 'dome' }); }
    B.rbox(.05 * a, .1 * b, 1.55 * l, .02, K, s * .775 * a, .26 * b, (axle[0] + axle[1]) / 2 * l);
    for (const z of axle) { arch(B, s * .81 * a, T.r * b, z * l, T.r * 1.17 * b, type === 'suv' ? K : c); wheel(B, s * .735 * a, T.r * b, z * l, T.r * b, .19 * a, { rim }); }
    B.limb([s * .752 * a, (deckAt(C[0][0] + .12) + .004) * b, (C[0][0] + .12) * l], [s * .752 * a, (deckAt(.8) + .012) * b, .8 * l], .01, .01, CHROME, { seg: 4, mat: 'dome' }); // bright line under the windows
    mirror(B, s * .74 * a, (deckAt(.6) + .03) * b, .72 * l, c); const f = D[e], g = D[0];
    { const lx = s * .545 * a, ly = (f[1] - .035) * b, lz = (f[0] - .07) * l, ry = s * .42; B.rbox(.34 * a, .13 * b, .16, .05, '#15181b', lx, ly - .06 * b, lz, { ry, mat: 'glass' }); for (const q of few ? [0] : [-.075, .075]) B.sph(few ? .07 : .052, '#f6f8f8', lx + q * Math.cos(ry), ly + .015 * b, lz + .062 - q * Math.sin(ry), { s: [few ? 1.6 : 1, .85, .5], seg: 12, seg2: 7, mat: lit ? 'lamp' : 'dome' }); B.rbox(.3 * a, .014, .02, .006, '#ffb24a', lx, ly - .055 * b, lz + .078, { ry, mat: 'paint' }); if (!few) { B.cyl(.05, .05, .03, K, s * .56 * a, .4 * b, (f[0] + .005) * l, { rx: 1.5708, seg: 12 }); B.sph(.04, '#f3f6f7', s * .56 * a, .4 * b, (f[0] + .03) * l, { s: [1, 1, .4], seg: 10, seg2: 6, mat: 'dome' }); } }
    B.rbox(.2 * a, .16 * b, .1, .03, '#b3170f', s * .59 * a, (g[1] - .14) * b, (g[0] + .03) * l, { ry: s * .22, mat: lit ? 'tail' : 'paint' }); }
  for (const [z, d] of [[D[e][0], 1], [D[0][0], -1]]) { B.rbox(1.42 * a, .15 * b, .13, .05, d > 0 && type !== 'suv' ? c : K, 0, .3 * b, z * l, type !== 'suv' ? P : {}); B.box(.42, .1, .012, '#f4f3ec', 0, .43 * b, z * l + d * .045); }
  { const f = D[e], h = Math.max(.1, f[1] - .54); B.rbox(.74 * a, h * b, .04, .015, '#101112', 0, .53 * b, (f[0] + .018) * l); for (let i = 0; i < 3; i++) B.box(.7 * a, .012, .01, CHROME, 0, (.55 + i * h / 3.2) * b, (f[0] + .042) * l, { mat: 'dome' }); }
  if (type === 'suv') for (const s of [-1, 1]) B.limb([s * .5 * a, 1.645 * b, -1.3 * l], [s * .5 * a, 1.645 * b, -.1 * l], .014, .014, '#8f9497', { seg: 5 });
  if (few) for (const s of [-1, 1]) for (const z of [T.mid[0] + .02, T.mid[1], .62]) { const h = deckAt(z) - .06, p = at(.36, z, s, -.004); B.box(.014, (h - .36) * b, .01, '#161514', p[0], p[1], p[2]); }
  few = LITE;
  for (const s of [-1, 1]) B.limb([s * .06 - .3 * a, (deckAt(.95) + .03) * b, .97 * l], [s * .06 + .2 * a, (deckAt(.95) + .09) * b, .87 * l], .007, .005, K, { seg: 4 }); }

export function scooter(B, c) { few = true; // parked scooter, front at +z
  const P = { mat: 'paint' }; for (const z of [.56, -.55]) wheel(B, .001, .235, z, .235, .1, { spokes: 5 });
  B.put(loft([{ c: [0, .5, -.86], w: .001, d: .001 }, { c: [0, .52, -.8], w: .08, d: .07 }, { c: [0, .5, -.5], w: .16, d: .15 }, { c: [0, .47, -.2], w: .15, d: .17 }, { c: [0, .42, 0], w: .11, d: .12 }, { c: [0, .42, .02], w: .001, d: .001 }], { axis: 'z', seg: 16, n: 2.6 }), c, 0, 0, 0, P);
  B.rbox(.3, .07, .44, .03, '#2b2a29', 0, .25, .16); B.put(loft([{ c: [0, .27, .33], w: .15, d: .03 }, { c: [0, .6, .39], w: .19, d: .045 }, { c: [0, .86, .34], w: .13, d: .05 }, { c: [0, .93, .3], w: .06, d: .04 }, { c: [0, .94, .3], w: .001, d: .001 }], { axis: 'y', seg: 16, n: 2.4 }), c, 0, 0, 0, P);
  B.put(loft([{ c: [0, .69, -.78], w: .001, d: .001 }, { c: [0, .69, -.74], w: .1, d: .035 }, { c: [0, .68, -.4], w: .135, d: .05 }, { c: [0, .67, -.08], w: .1, d: .045 }, { c: [0, .66, -.04], w: .001, d: .001 }], { axis: 'z', seg: 14, n: 2.6 }), '#1d1a19'); B.sph(.13, c, 0, .42, .58, { s: [.6, .5, 1.25], seg: 12, seg2: 7, ...P }); for (const s of [-1, 1]) B.limb([s * .06, .26, .56], [s * .04, .62, .42], .017, .02, '#8d9194', { seg: 6 });
  B.limb([-.3, .97, .25], [.3, .97, .25], .015, .015, '#3a3a3a', { seg: 6 }); for (const s of [-1, 1]) { B.limb([s * .22, .97, .25], [s * .33, .97, .23], .021, .021, '#141313', { seg: 7 }); B.limb([s * .2, .97, .26], [s * .27, 1.13, .28], .006, .006, '#333', { seg: 4 }); B.sph(.045, CHROME, s * .28, 1.16, .28, { s: [1, .75, .3], seg: 9, seg2: 6, mat: 'dome' }); } B.sph(.075, '#eef2f4', 0, .9, .37, { s: [1, .85, .5], seg: 12, seg2: 7, mat: 'dome' }); B.box(.16, .05, .03, '#b3170f', 0, .55, -.86); B.limb([.1, .22, -.1], [.17, .28, -.62], .03, .042, '#6d7073', { seg: 7 }); few = LITE; }
