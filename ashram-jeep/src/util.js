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
const PLASTER = `vec2 q=abs(wN.y)>.6?wP.xz:vec2(wP.x+wP.z,wP.y);float pn=vn(q*.35)*.5+vn(q*2.3)*.3+vn(q*9.)*.2;float st=vn(vec2(q.x*1.7,q.y*.16));diffuseColor.rgb*=.86+.2*pn;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.8,.76,.7),smoothstep(.62,.95,st)*.55*step(abs(wN.y),.6));`;
const ROOF = `if(wN.y>-.1){vec2 tg=normalize(vec2(-wN.z,wN.x)+1e-4);float a=dot(wP.xz,tg)*2.6,b=wP.y/max(.25,length(wN.xz))*2.4;float fd=1.-smoothstep(.25,.9,max(fwidth(a),fwidth(b)));float r=.72+.28*abs(sin(a*3.1416))-.22*smoothstep(.75,1.,fract(b));diffuseColor.rgb*=mix(.88,r*(.84+.3*hh(floor(vec2(a,b)))),fd);diffuseColor.rgb*=.82+.3*vn(wP.xz*.5);}`;
export const M = {
  plaster: detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), PLASTER, 'pl'),
  roof: detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 }), ROOF, 'rf'),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
  two: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }),
  vm: detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0xf0cf48, emissiveIntensity: 0 }), PLASTER, 'pl'),
  paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
  window: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.3, emissive: 0xffc070, emissiveIntensity: 0 }),
  gold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.75, emissive: 0xc07010, emissiveIntensity: 0.15 }),
  dome: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .85, emissive: 0x5a7da0, emissiveIntensity: .05 }),
  tail: new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xff1808, emissiveIntensity: .5 }),
  lamp: new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffd9a0, emissiveIntensity: 0 }),
};
const _c = new THREE.Color();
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
    const p = new THREE.Vector3(x, y, z).applyMatrix4(this.base);
    const key = (o.mat || this.def) + (this.cell ? '|' + Math.floor(p.x / this.cell) + ',' + Math.floor(p.z / this.cell) : '');
    if (!this.b.has(key)) this.b.set(key, []); this.b.get(key).push(g); this.tris += n / 3; return this;
  }
  box(w, h, d, c, x, y, z, o) { return this.put(BOX, c, x, y + h / 2, z, { ...o, s: [w, h, d] }); } // y = bottom
  cyl(rt, rb, h, c, x, y, z, o = {}) { return this.put(new THREE.CylinderGeometry(rt, rb, h, o.seg || 16, 1, !!o.open), c, x, y + h / 2, z, o); }
  sph(r, c, x, y, z, o = {}) { return this.put(new THREE.SphereGeometry(r, o.seg || 14, o.seg2 || 10, 0, 6.2832, 0, o.arc || Math.PI), c, x, y, z, o); }
  hip(w, d, h, c, x, y, z, o) { return this.put(hipGeo(w, d, h), c, x, y, z, { mat: this.def === 'plaster' ? 'roof' : undefined, ...o }); }
  rbox(w, h, d, r, c, x, y, z, o) { return this.put(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), c, x, y + h / 2, z, o); }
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
