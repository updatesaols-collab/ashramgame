// Real grass blades on the lawns around the jeep, plus drifting pollen in daylight. Shown with Graphics: Best only.
import * as THREE from 'three';
import { height, roadDist } from './ground.js';
import { rng } from './util.js';
const CELL = 8, FAR = 38, PER = 620, BLADES = 5; // cell size and reach in metres, tufts in a full cell, blades in a tuft

function tuft() { // a few bent blades, dark at the root
  const p = [], n = [], c = [], R = rng(5), V = (x, y, z, s) => { p.push(x, y, z); n.push(0, 1, 0); c.push(s * .96, s, s * .9); };
  for (let i = 0; i < BLADES; i++) { const a = i * 2.4 + R(), r = R() * .13, x = Math.sin(a) * r, z = Math.cos(a) * r, h = .7 + R() * .5, b = .12 + R() * .2, w = .017 + R() * .008, dx = Math.cos(a) * w, dz = -Math.sin(a) * w, mx = x + Math.sin(a) * b * .35, mz = z + Math.cos(a) * b * .35, tx = x + Math.sin(a) * b, tz = z + Math.cos(a) * b, my = h * .55;
    V(x - dx, 0, z - dz, .42); V(x + dx, 0, z + dz, .42); V(mx + dx * .8, my, mz + dz * .8, .85); V(x - dx, 0, z - dz, .42); V(mx + dx * .8, my, mz + dz * .8, .85); V(mx - dx * .8, my, mz - dz * .8, .85); V(mx - dx * .8, my, mz - dz * .8, .85); V(mx + dx * .8, my, mz + dz * .8, .85); V(tx, h, tz, 1.2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
export function buildMeadow(scene, ok) {
  const u = { wt: { value: 0 }, eye: { value: new THREE.Vector3() }, jeep: { value: new THREE.Vector3() } }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wt;uniform vec3 eye,jeep;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vec3 ro=instanceMatrix[3].xyz;float fade=1.-smoothstep(${(FAR * .55).toFixed(1)},${FAR.toFixed(1)},distance(ro.xz,eye.xz));transformed*=fade;
    float bend=position.y*position.y,gust=sin(wt*1.1+ro.x*.13+ro.z*.09);transformed.x+=(gust*.16+sin(wt*3.1+ro.x*1.7+ro.z)*.06)*bend;transformed.z+=(gust*.09+cos(wt*2.7+ro.z*1.9)*.05)*bend;
    float near=1.-smoothstep(1.1,2.3,distance(ro.xz,jeep.xz));transformed.y*=1.-near*.82;`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.03;'); };
  const geo = tuft(), live = new Map(), pool = [], O = new THREE.Object3D(), c = new THREE.Color(), g1 = new THREE.Color('#5f8a2c'), g2 = new THREE.Color('#8aa03c'), g3 = new THREE.Color('#3f6c26'), dry = new THREE.Color('#a08a4a');
  const grow = (i, j) => { // plant one cell; same cell, same grass every time
    const m = pool.pop() || new THREE.InstancedMesh(geo, mat, PER); m.receiveShadow = true; m.frustumCulled = true; const R = rng(i * 7349 + j * 9151 + 11), free = []; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) free.push(ok(i * CELL + a + .5, j * CELL + b + .5, .75)); let n = 0;
    if (free.some(Boolean)) for (let k = 0; k < PER; k++) { const a = R() * 8, b = R() * 8, r = R(), q = R(), h = R(); if (!free[(a | 0) * 8 + (b | 0)]) continue; const x = i * CELL + a, z = j * CELL + b, wild = Math.sin(x / 9 + Math.sin(z / 7)) * .5 + .5; O.position.set(x, height(x, z) - .02, z); O.rotation.set(0, r * 6.283, 0); const s = .95 + q * .5; O.scale.set(s, (.13 + h * .11 + wild * .1), s); O.updateMatrix(); m.setMatrixAt(n, O.matrix);
      const t = Math.sin(x / 31 + Math.sin(z / 23) * 2) * .5 + Math.sin(z / 17 + x / 41) * .5; c.copy(g1).lerp(t > 0 ? g2 : g3, Math.abs(t) * .8); if (roadDist(x, z) < 4) c.lerp(dry, .22); c.multiplyScalar(.8 + q * .4); m.setColorAt(n++, c); }
    m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3((i + .5) * CELL, height((i + .5) * CELL, (j + .5) * CELL), (j + .5) * CELL), CELL); scene.add(m); return m; };
  // pollen: tiny warm specks that wrap around the camera
  const N = 170, pp = new Float32Array(N * 3), R = rng(3); for (let i = 0; i < N * 3; i++) pp[i] = R(); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: u.wt, eye: u.eye, k: { value: 0 }, h: { value: 800 } }, vertexShader: 'uniform float t,h;uniform vec3 eye;varying float a;void main(){vec3 L=vec3(26.,9.,26.),p=position*L+vec3(t*.35+sin(t*.5+position.z*30.)*.5,sin(t*.4+position.x*40.)*.5,t*.18);p=mod(p-eye+L*.5,L)-L*.5;a=(.5+.5*sin(t*1.3+position.y*50.))*smoothstep(13.,8.,length(p.xz))*smoothstep(1.,3.,length(p));vec4 v=viewMatrix*vec4(p+eye,1.);gl_PointSize=min(.045*h/-v.z,7.);gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform float k;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.86,.55)*smoothstep(1.,.1,d)*a*k,1.);}' });
  const pollen = new THREE.Points(pg, pm); pollen.frustumCulled = false; scene.add(pollen);
  let on = true;
  return { tick(t, cam, P, show, night) {
    pollen.visible = show && night < .6; if (!show) { if (on) for (const m of live.values()) m.visible = false; on = false; return; } if (!on) for (const m of live.values()) m.visible = m.count > 0; on = true;
    u.wt.value = t; u.eye.value.copy(cam); u.jeep.value.copy(P); pm.uniforms.k.value = .5 * (1 - night); pm.uniforms.h.value = innerHeight;
    const ci = Math.floor(cam.x / CELL), cj = Math.floor(cam.z / CELL), r = Math.ceil(FAR / CELL), d = (i, j) => Math.hypot((i + .5) * CELL - cam.x, (j + .5) * CELL - cam.z);
    for (const [k, m] of live) if (d(m.userData.i, m.userData.j) > FAR + CELL * 1.4) { live.delete(k); scene.remove(m); pool.push(m); }
    const want = []; for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) if (d(i, j) < FAR + CELL * .7 && !live.has(i + ',' + j)) want.push([d(i, j), i, j]);
    want.sort((a, b) => a[0] - b[0]); for (const [, i, j] of want.slice(0, live.size < 20 ? 80 : 3)) { const m = grow(i, j); m.userData = { i, j }; live.set(i + ',' + j, m); } // a few cells a frame, so driving stays smooth
  } };
}
