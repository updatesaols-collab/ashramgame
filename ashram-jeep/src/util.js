import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const flat = (min, mag = min) => ({ min, mag });
// Shared materials. All colour is in vertex colours, so the whole campus merges into few draw calls.
const NOISE = `float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`;
// Adds world-space surface detail, so merged geometry needs no UVs.
const detail = (m, code, key) => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP,wN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;wN=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wP,wN;' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\n' + code); }; m.customProgramCacheKey = () => key; return m; };
const PLASTER = `vec2 q=abs(wN.y)>.6?wP.xz:vec2(wP.x+wP.z,wP.y);float pn=vn(q*.35)*.5+vn(q*2.3)*.3+vn(q*9.)*.2;float st=vn(vec2(q.x*1.7,q.y*.16));diffuseColor.rgb*=.86+.2*pn;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.8,.76,.7),smoothstep(.62,.95,st)*.55*step(abs(wN.y),.6));float dr=vn(vec2(q.x*6.5,q.y*.3))*vn(vec2(q.x*.8,q.y*.5+7.));diffuseColor.rgb*=1.-.14*smoothstep(.42,.8,dr)*step(abs(wN.y),.6);diffuseColor.rgb*=1.+.05*(vn(q*34.)-.5)*(1.-smoothstep(.02,.08,fwidth(q.x)));`;
const ROOF = `if(wN.y>-.1){vec2 tg=normalize(vec2(-wN.z,wN.x)+1e-4);float a=dot(wP.xz,tg)*2.6,b=wP.y/max(.25,length(wN.xz))*2.4;float fd=1.-smoothstep(.25,.9,max(fwidth(a),fwidth(b)));float r=.72+.28*abs(sin(a*3.1416))-.22*smoothstep(.75,1.,fract(b));diffuseColor.rgb*=mix(.88,r*(.84+.3*hh(floor(vec2(a,b)))),fd);diffuseColor.rgb*=.82+.3*vn(wP.xz*.5);}`;
export const clock = { value: 0 }; // seconds, for materials that move
export const LITE = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches; const UNLIT = '#24363e';
// Panes: faint streaks of sky and curtains; a dark pane colour stays dark at night, so not every room has its light on.
const PANE = 'vec2 q=vec2(wP.x+wP.z,wP.y);diffuseColor.rgb*=.62+.75*vn(vec2(q.x*.9+q.y*.7,q.y*.35))+.25*step(.5,vn(q*vec2(7.,.4)));float ct=step(.56,vn(vec2(floor(q.x*.55)*3.7,floor(q.y*.3)*5.1)))*smoothstep(.1,.25,abs(fract(q.x*.55)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.43,.33)*(.72+.28*sin(q.x*42.+vn(q*3.)*2.)),ct*.62);';
const POOL = 'diffuseColor.rgb*=.8+.35*vn(wP.xz*1.3+clk*.25);';
export const M = {
  pool: detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: .05 }), POOL, 'po'),
  plaster: detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), PLASTER, 'pl'),
  roof: detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 }), ROOF, 'rf'),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
  body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .74 }), // people: soft creases in cloth, below
  coach: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .36, metalness: .08, clearcoat: 1, clearcoatRoughness: .05 }), // the jeep's own paint
  leather: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .56 }),
  rubber: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93 }),
  glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .05, metalness: .55 }), // vehicle windows; never lit at night
  two: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }),
  vm: detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0xf0cf48, emissiveIntensity: 0 }), PLASTER, 'pl'),
  paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: .12, clearcoat: 1, clearcoatRoughness: 0.06 }),
  window: detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.35, emissive: 0xffc070, emissiveIntensity: 0 }), PANE, 'wi'),
  gold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.75, emissive: 0xc07010, emissiveIntensity: 0.15 }),
  dome: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .85, emissive: 0x5a7da0, emissiveIntensity: .05 }),
  tail: new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xff1808, emissiveIntensity: .5 }),
  lamp: new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffd9a0, emissiveIntensity: 0 }),
};
{ const f = M.pool.onBeforeCompile; M.pool.onBeforeCompile = s => { f(s); s.uniforms.clk = clock; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float clk;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(sin(wP.x*5.+wP.z*2.+clk*1.7)*.05+sin(wP.z*9.-clk*2.3)*.03,0.,cos(wP.z*6.-wP.x*3.+clk*1.4)*.05,0.)).xyz);'); }; }
{ const f = M.window.onBeforeCompile; M.window.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=smoothstep(.043,.05,vColor.g)*(.75+.5*vn(vec2(wP.x+wP.z,wP.y)*.8));'); }; }
// Detail fixed to the object itself, so it does not swim on things that move. lP: position on the object.
const fixed = (m, key, color, normal = '', emit = '', kind = 0) => { m.onBeforeCompile = s => {
  const v = 'varying vec3 lP;' + (kind ? 'varying float kd;' : '');
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (kind ? 'attribute float kind;' : '') + v).replace('#include <begin_vertex>', '#include <begin_vertex>\nlP=position;' + (kind ? 'kd=kind;' : ''));
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + v + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\n' + color).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (kind ? 'roughnessFactor=cloth>.5?.88:hair>.5?.46:.52;' : '')).replace('#include <normal_fragment_maps>', normal).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emit); }; m.customProgramCacheKey = () => key; };
// People. kind 0 = cloth with creases and weave, 1 = skin with a soft warm edge, 2 = hair in fine strands
fixed(M.body, 'body', `float cloth=1.-step(.5,kd),hair=step(1.5,kd),skin=1.-cloth-hair;
  vec2 cq=vec2(lP.x*17.+lP.z*13.,lP.y*5.+lP.x*4.);float cr=vn(cq)*.65+vn(cq*2.3)*.35,near=1.-smoothstep(1.,4.,fwidth(lP.y)*900.);
  diffuseColor.rgb*=1.+cloth*((cr-.5)*.24+near*.07*(sin(lP.y*2400.)*sin((lP.x+lP.z)*2400.)));
  diffuseColor.rgb*=1.+skin*(vn(vec2(lP.x*60.+lP.z*40.,lP.y*60.))-.5)*.1;
  float st=vn(vec2((lP.x*1.3+lP.z*.5)*210.,lP.y*16.+lP.z*14.));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(.45+1.5*st)+vec3(.012,.008,.005)*st,hair);`,
  `float fw=1.-smoothstep(.15,.6,fwidth(lP.y)*30.);normal=normalize(normal+cloth*fw*.5*(vec3(vn(cq+vec2(.35,0.)),vn(cq+vec2(0.,.35)),cr)-vec3(vn(cq-vec2(.35,0.)),vn(cq-vec2(0.,.35)),cr))+hair*.3*(st-.5)*vec3(1.,0.,0.));`,
  `{float rim=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.5);vec3 sun=vec3(0.);
  #if NUM_DIR_LIGHTS>0
  sun=directionalLights[0].color;
  #endif
  totalEmissiveRadiance+=diffuseColor.rgb*sun*(skin*vec3(.026,.013,.008)+rim*(skin*vec3(.05,.026,.018)+cloth*.022));}`, 1);
fixed(M.coach, 'coach', 'float du=smoothstep(.95,.3,lP.y)*(.35+.65*vn(vec2(lP.x+lP.z,lP.y)*7.));diffuseColor.rgb=mix(diffuseColor.rgb*(.95+.1*vn(vec2(lP.z,lP.x+lP.y)*3.)),vec3(.36,.25,.16),du*.2);');
fixed(M.leather, 'leather', 'float le=vn(vec2(lP.x+lP.z*.7,lP.y+lP.z*.7)*9.),lg=vn(vec2(lP.x+lP.z,lP.y-lP.z)*150.);diffuseColor.rgb*=.78+.34*le+.14*(lg-.5);', 'normal=normalize(normal+.1*(vec3(vn(lP.xy*170.),vn(lP.yz*170.),vn(lP.xz*170.))-.5));');
fixed(M.rubber, 'rubber', 'diffuseColor.rgb=diffuseColor.rgb*(.8+.5*vn(vec2(lP.x+lP.y,lP.z-lP.y)*24.))+vec3(.03,.022,.014)*vn(vec2(lP.x-lP.y,lP.z)*9.);');
const _c = new THREE.Color();
// One smooth limb through several points, thicker and thinner along the way: no visible joints.
export function sweep(pts, radii, { n = 16, seg = 12, flat = 1 } = {}) {
  const C = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), F = C.computeFrenetFrames(n, false), pos = [], idx = [], v = new THREE.Vector3(), m = radii.length - 1;
  for (let i = 0; i <= n; i++) { const t = i / n, c = C.getPoint(t), q = t * m, k = Math.min(m - 1, Math.floor(q)), r = lerp(radii[k], radii[k + 1], smooth(0, 1, q - k)); const N = F.normals[i], B = F.binormals[i]; for (let j = 0; j < seg; j++) { const a = j / seg * 6.283185; v.copy(c).addScaledVector(N, -Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r * flat); pos.push(v.x, v.y, v.z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const A = i * seg + j, b = i * seg + (j + 1) % seg, c = A + seg, d = b + seg; idx.push(A, c, b, b, c, d); }
  const e = pos.length / 3, end = i => { const c = C.getPoint(i); pos.push(c.x, c.y, c.z); }; end(0); end(1); for (let j = 0; j < seg; j++) { idx.push(e, j, (j + 1) % seg, e + 1, n * seg + (j + 1) % seg, n * seg + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// Skin stretched over a row of rounded outlines: bodies, clothes and car shells. Each ring is { c: centre, w: half width, d: half depth or height }.
export function loft(rings, { axis = 'y', seg = 20, n = 2, fold = 0, folds = 7, bend } = {}) {
  const pos = [], idx = [], N = rings.length, p = new THREE.Vector3(), e = 2 / n, y = axis === 'y';
  rings.forEach((r, i) => { const t = r.t ?? 1 - i / (N - 1); for (let j = 0; j < seg; j++) { const a = j / seg * 6.283185, S = Math.sin(a), C = Math.cos(a), k = 1 + fold * t * Math.sin(a * folds), u = Math.sign(S) * Math.pow(Math.abs(S), e) * r.w * k, v = Math.sign(C) * Math.pow(Math.abs(C), e) * r.d * k; y ? p.set(r.c[0] + u, r.c[1], r.c[2] + v) : p.set(r.c[0] + u, r.c[1] + v, r.c[2]); if (bend) bend(p); pos.push(p.x, p.y, p.z); } });
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < seg; j++) { const A = i * seg + j, b = i * seg + (j + 1) % seg, c = A + seg, d = b + seg; y ? idx.push(A, b, c, b, d, c) : idx.push(A, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
export class Builder {
  constructor(cell = 0, def = 'matte') { this.cell = cell; this.def = def; this.b = new Map(); this.base = new THREE.Matrix4(); this.tris = 0; }
  origin(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.base.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)); return this; }
  put(geo, color, x = 0, y = 0, z = 0, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const s = o.s || [1, 1, 1];
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new THREE.Vector3(...s));
    g.applyMatrix4(m.premultiply(this.base));
    const n = g.attributes.position.count, col = new Float32Array(n * 3); _c.set(color);
    for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if ((o.mat || this.def) === 'body') g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(n).fill(this.kind || 0), 1));
    const p = new THREE.Vector3(x, y, z).applyMatrix4(this.base);
    const key = (o.mat || this.def) + (this.cell ? '|' + Math.floor(p.x / this.cell) + ',' + Math.floor(p.z / this.cell) : '');
    if (!this.b.has(key)) this.b.set(key, []); this.b.get(key).push(g); this.tris += n / 3; return this;
  }
  add(geo, x = 0, y = 0, z = 0) { const g = geo.clone(), k = this.def; g.translate(x, y, z); g.applyMatrix4(this.base); if (!this.b.has(k)) this.b.set(k, []); this.b.get(k).push(g); return this; } // a finished, coloured piece
  box(w, h, d, c, x, y, z, o) { // y = bottom
    if (c === '#4a6b78' && o?.mat === 'window' && Math.min(w, d) <= .3 && Math.max(w, d) >= .8 && Math.max(w, d) <= 3 && h >= .8 && h <= 3.4) c = this.casement(w, h, d, c, x, y, z, o);
    return this.put(BOX, c, x, y + h / 2, z, { ...o, s: [w, h, d] }); }
  // Every wall window gets a white frame, glazing bars, a sill and a small sun shade.
  casement(w, h, d, c, x, y, z, o) {
    const side = w < d, L = side ? d : w, T = side ? w : d, ry = o.ry || 0, cs = Math.cos(ry), sn = Math.sin(ry), bar = (l, hh, t, u, yy, col) => { const X = side ? 0 : u, Z = side ? u : 0; this.put(BOX, col, x + X * cs + Z * sn, yy + hh / 2, z - X * sn + Z * cs, { ry, s: side ? [t, hh, l] : [l, hh, t] }); };
    const F = '#fbf6ea', b = .09, t = T + .12; bar(L + b * 2, .14, T + .34, 0, y - .14, '#e6d3ad'); bar(L + b * 2, b, t, 0, y + h, F); for (const s of [-1, 1]) bar(b, h, t, s * (L + b) / 2, y, F); bar(L + .55, .09, T + .95, 0, y + h + .2, '#cf8f5e');
    if (!LITE) { bar(.055, h, T + .06, 0, y, F); bar(L, .055, T + .06, 0, y + h * .66, F); }
    const k = Math.sin((x + this.base.elements[12]) * 12.9898 + y * 37.7 + (z + this.base.elements[14]) * 78.233) * 43758.5453; return k - Math.floor(k) < .38 ? UNLIT : c; }
  cyl(rt, rb, h, c, x, y, z, o = {}) { return this.put(new THREE.CylinderGeometry(rt, rb, h, o.seg || 16, 1, !!o.open), c, x, y + h / 2, z, o); }
  sph(r, c, x, y, z, o = {}) { return this.put(new THREE.SphereGeometry(r, o.seg || 14, o.seg2 || 10, 0, 6.2832, 0, o.arc || Math.PI), c, x, y, z, o); }
  // ridge tiles, a gutter and a painted board under the eaves finish every tiled roof
  hip(w, d, h, c, x, y, z, o = {}) {
    if (!o.ry && !o.rx && !o.rz && !o.plain && Math.min(w, d) > 2.4) { const a = w / 2, b = d / 2, r = Math.max(0, Math.abs(a - b) * .95), X = a >= b ? r : 0, Z = a >= b ? 0 : r, big = Math.min(w, d) > 7, t = big ? .15 : .07, R = '#a8431f', q = { seg: LITE ? 5 : 7, mat: 'roof', nj: 1 }, T = y + h + t * .3; if (X || Z) this.limb([x - X, T, z - Z], [x + X, T, z + Z], t, t, R, q);
      for (const s of [-1, 1]) for (const u of [-1, 1]) this.limb([x + s * a, y + t * .3, z + u * b], [x + (a >= b ? s * X : 0), T, z + (a >= b ? 0 : u * Z)], t, t, R, q);
      if (big) { const g = { seg: 6, mat: 'matte', nj: 1 }; for (const s of [-1, 1]) { this.limb([x - a, y - .02, z + s * (b + .07)], [x + a, y - .02, z + s * (b + .07)], .085, .085, '#8f4a30', g); this.limb([x + s * (a + .07), y - .02, z - b], [x + s * (a + .07), y - .02, z + b], .085, .085, '#8f4a30', g); } for (const s of X || Z ? [-1, 1] : [0]) { this.sph(t * 1.7, R, x + s * X, T + t, z + s * Z, { seg: 8, seg2: 6, mat: 'roof' }); this.cyl(.01, t * .8, t * 4, R, x + s * X, T + t * 2, z + s * Z, { seg: 7, mat: 'roof' }); } } }
    return this.put(hipGeo(w, d, h), c, x, y, z, { mat: this.def === 'plaster' ? 'roof' : undefined, ...o }); }
  rbox(w, h, d, r, c, x, y, z, o) { const big = Math.max(w, h, d); return this.put(new RoundedBoxGeometry(w, h, d, big < .45 || r < .012 ? 1 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), c, x, y + h / 2, z, o); }
  limb(a, b, r1, r2, c, o = {}) { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length(), g = new THREE.CylinderGeometry(r2, r1, L, o.seg || 8, 1); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize())); this.put(g, c, ...a, o); return o.nj ? this : this.sph(r2, c, ...b, { seg: Math.min(8, o.seg || 7), seg2: 4, ...o, }); }
  lathe(pts, c, x, y, z, o = {}) { return this.put(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), o.seg || 14), c, x, y, z, o); }
  tube(pts, r, c, o = {}) { return this.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', o.t ?? .25), o.n || 24, r, 7), c, 0, 0, 0, o); }
  geometry() { return mergeGeometries([...this.b.values()].flat()); }
  build(shadow = true) {
    const g = new THREE.Group();
    for (const [k, list] of this.b) { const m = new THREE.Mesh(mergeGeometries(list), M[k.split('|')[0]]); m.castShadow = m.receiveShadow = shadow; g.add(m); }
    this.b.clear(); return g;
  }
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
function hipGeo(w, d, h) { // tiled hip roof with a ridge along the long side
  const a = w / 2, b = d / 2, r = Math.max(0, Math.abs(a - b) * 0.95), X = a >= b ? r : 0, Z = a >= b ? 0 : r;
  const v = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], [-X, h, -Z], [X, h, Z]], t = a >= b
    ? [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [0, 3, 4], [2, 1, 5], [0, 1, 2], [0, 2, 3]]
    : [[2, 1, 4], [2, 4, 5], [0, 3, 5], [0, 5, 4], [1, 0, 4], [3, 2, 5], [0, 1, 2], [0, 2, 3]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.flat().flatMap(i => v[i]), 3)); g.computeVertexNormals(); return g;
}
export function canvasTex(w, h, draw, repeat) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
