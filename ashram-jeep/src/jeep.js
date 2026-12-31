import * as THREE from 'three';
import { Builder, M, clamp, lerp, canvasTex } from './util.js';
import { onMud, surface, height, roadDist, roadDir, lakeDist, bridge, inBridge, lift, deckY, HALF } from './ground.js';
import { hit } from './campus.js';
import { rider } from './folk.js';
import { jeepBody, tyre } from './jeep-body.js';

const Y = '#f2a31b', Y2 = '#d98508', K = '#2b2623', TAN = '#a8683c', STEEL = '#d5d2cb', WH = '#fff8ea';
const LOGO = typeof AOL_LOGO === 'string' ? AOL_LOGO : ''; // assets/aol-logo.png, embedded by build.mjs
const CARGO = {
  flowers(B) { for (const [x, z, c] of [[-.4, -.85, '#ff9d1e'], [.4, -.85, '#ffd23a'], [0, -1.2, '#e8436f'], [.42, .05, '#ff9d1e']]) { B.cyl(.33, .24, .3, '#a8743d', x, .95, z, { seg: 12 }); for (let i = 0; i < 12; i++) B.sph(.11, c, x + Math.sin(i * 2.4) * .22 * Math.sqrt(i / 12), 1.27, z + Math.cos(i * 2.4) * .22 * Math.sqrt(i / 12), { seg: 6, seg2: 5 }); } },
  prasad(B) { for (const [x, z, s] of [[-.38, -.95, 1], [.38, -.95, 1.1], [.42, .05, .85]]) { B.cyl(.3 * s, .26 * s, .5 * s, STEEL, x, .95, z, { seg: 18, mat: 'gold' }); B.cyl(.32 * s, .32 * s, .06, '#efede8', x, .95 + .5 * s, z, { seg: 18 }); B.sph(.06, '#efede8', x, 1.05 + .5 * s, z, { seg: 6 }); } },
  hay(B) { for (const [x, y, z] of [[-.4, .92, -.95], [.4, .92, -.95], [0, 1.4, -.98]]) { B.box(.75, .46, .75, '#d9b84f', x, y, z); B.box(.77, .48, .06, '#9b7a2c', x, y - .01, z - .2); B.box(.77, .48, .06, '#9b7a2c', x, y - .01, z + .2); } },
  mats(B) { for (let i = 0; i < 9; i++) { const c = ['#7a5aa8', '#2f8a8a', '#d9577d'][i % 3]; B.cyl(.11, .11, 1.1, c, 0, 1.03 + (i / 3 | 0) * .2, -.68 - (i % 3) * .24, { rz: 1.5708, seg: 14 }); } },
  chai(B) { B.cyl(.12, .14, .34, STEEL, .42, .95, .08, { seg: 18, mat: 'dome' }); B.cyl(.07, .12, .08, '#b9b6ae', .42, 1.29, .08, { seg: 14, mat: 'dome' }); for (let i = 0; i < 4; i++) B.cyl(.045, .035, .08, '#c9773f', .25 + i * .1, .95, -.12, { seg: 10 }); },
  bag(B) { B.sph(.3, '#c9a56b', 0, 1.18, -.95, { s: [1, .95, .85], seg: 14 }); B.cyl(.07, .14, .16, '#b08d55', 0, 1.42, -.95, { seg: 10 }); },
  slipper(B) { for (const s of [-1, 1]) { B.rbox(.11, .035, .28, .015, '#2f6fb0', .4 + s * .07, .95, .1); B.tube([[.4 + s * .07 - .05, .97, .1], [.4 + s * .07, 1.03, .16], [.4 + s * .07 + .05, .97, .1]], .012, '#f2c14e'); } },
  lamps(B) { for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * .42, z = -.75 - (i / 3 | 0) * .45; B.cyl(.14, .07, .12, '#c98230', x, .95, z, { seg: 10, mat: 'gold' }); B.sph(.07, '#ffd27a', x, 1.13, z, { s: [.7, 1.5, .7], seg: 7, mat: 'lamp' }); } },
};
// passengers: which person, then the seat
export const RIDERS = { elders: [[4, .42, .92, .02], [5, -.42, .92, -.95]], students: [[0, .42, .92, .02], [8, -.45, .92, -.95], [6, 0, .92, -1], [0, .45, .92, -.95]], visitor: [[9, .4, .94, .02]], guests: [[3, .42, .92, .02], [10, -.42, .92, -.95], [1, .4, .92, -.95]] };
export function createJeep(scene) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); scene.add(root);
  const B = new Builder(), p = { mat: 'paint' }, CH = { mat: 'dome' };
  jeepBody(B);
  for (let i = 0; i < 33; i++) { const t = i / 32 * 2 - 1; for (let k = 0; k < 2; k++) B.sph(.05, (i + k) % 3 ? '#ff9d1e' : '#ffe14a', t * .5, 1.12 - (1 - t * t) * .2 + k * .045, 1.9 + (1 - t * t) * .03 + k * .018, { seg: 6, seg2: 5 }); }
  const driver = rider(body, 0, -.4, .94, .02, 'drive'); { const s = tyre(1).geometry(); s.scale(.96, .96, .96); s.rotateX(-Math.PI / 2); s.translate(.1, 1.0, -1.985); const m = new THREE.Mesh(s, M.rubber); m.castShadow = m.receiveShadow = true; body.add(m); }; body.add(B.build());
  const plate = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#fdfdf5'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#1b1b1b'; g.font = '700 42px "Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.fillText('SEVA 108', w / 2, 47); }); for (const [z, r] of [[2.085, 0], [-1.995, Math.PI]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.52, .13), new THREE.MeshStandardMaterial({ map: plate, color: '#c4c4c0' })); m.position.set(0, z > 0 ? .5 : .475, z); m.rotation.y = r; body.add(m); }
  { // official Art of Living logo, unaltered, on the white disc of the spare wheel
    const tex = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); }), img = new Image();
    img.onload = () => { const w = 920, h = w * img.height / img.width; tex.image.getContext('2d').drawImage(img, (1024 - w) / 2, (1024 - h) / 2 - 20, w, h); tex.needsUpdate = true; }; if (LOGO) img.src = LOGO;
    const m = new THREE.Mesh(new THREE.CircleGeometry(.245, 56), new THREE.MeshStandardMaterial({ map: tex, roughness: .8, color: '#b9b9b9' })); m.position.set(.1, 1.0, -2.162); m.rotation.y = Math.PI; body.add(m); }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.34, .7), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ee, transparent: true, opacity: .2, roughness: .05, side: 2 })); glass.position.set(0, 1.5, .4); glass.rotation.x = -.2; body.add(glass);
  const steer = new THREE.Mesh(new THREE.TorusGeometry(.19, .025, 7, 20), new THREE.MeshStandardMaterial({ color: 0x2b2623 })); steer.position.set(-.42, 1.19, .27); steer.rotation.order = 'XYZ'; body.add(steer);
  const cargo = {}; for (const k in CARGO) { const b = new Builder(); CARGO[k](b); cargo[k] = b.build(); cargo[k].visible = false; body.add(cargo[k]); } for (const k in RIDERS) { const g = cargo[k] = new THREE.Group(); for (const [i, x, y, z] of RIDERS[k]) rider(g, i, x, y, z); g.visible = false; body.add(g); }
  { const g = cargo.party = new THREE.Group(); g.visible = false; body.add(g); }
  const deck = [B => { for (let i = 0; i < 40; i++) { const a = i / 39, x = (a - .5) * 1.4; B.sph(.045, i % 3 ? '#ff9d1e' : '#fff6ee', x, 1.93 - Math.sin(a * Math.PI * 4) ** 2 * .1, .36, { seg: 6, seg2: 4 }); } }, B => { B.cyl(.03, .075, .11, '#d9a441', .55, 1.0, 1.98, { seg: 12, mat: 'gold' }); B.sph(.03, '#d9a441', .55, .99, 1.98, { seg: 7, mat: 'gold' }); }, B => { for (const s of [-1, 1]) { B.cyl(.012, .012, 1.3, '#c9ccd0', s * .78, .95, -1.9, { seg: 6 }); const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(-.55, -.17); f.lineTo(0, -.36); f.closePath(); B.put(new THREE.ShapeGeometry(f), '#f2821b', s * .78, 2.22, -1.9, { ry: Math.PI / 2, mat: 'two' }); } }, B => { for (let i = 0; i < 13; i++) B.sph(.035, ['#ffd27a', '#ff9a4a', '#fff3d0'][i % 3], (i / 12 - .5) * 1.34, 1.9 + Math.abs(i % 2) * .03, -.62, { seg: 7, seg2: 5, mat: 'lamp' }); }].map(f => { const b = new Builder(); f(b); const g = b.build(); g.visible = false; body.add(g); return g; });
  const WB = tyre(), wg = WB.build(); wg.children.forEach(m => m.geometry.rotateZ(Math.PI / 2));
  const wheels = [[-.82, 1.2], [.82, 1.2], [-.82, -1.2], [.82, -1.2]].map(([x, z]) => { const h = new THREE.Group(), w = wg.clone(); h.add(w); h.position.set(x, .42, z); root.add(h); return { h, w, x, z }; });
  const beam = new THREE.SpotLight(0xffe2b0, 0, 60, .55, .6, 1.2); beam.position.set(0, 1, 1.9); beam.target.position.set(0, -.6, 14); root.add(beam, beam.target);
  // dust
  const N = 70, dg = new THREE.BufferGeometry(), dp = new Float32Array(N * 3).fill(-99), da = new Float32Array(N), dl = new Float32Array(N); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('a', new THREE.BufferAttribute(da, 1)); dg.setAttribute('l', new THREE.BufferAttribute(dl, 1));
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { b: { value: 1 } }, vertexShader: 'attribute float a,l;varying float v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=a;gl_PointSize=(1.-l)*900./-p.z+4.;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float b;varying float v;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.78,.6,.44)*b,smoothstep(1.,0.,d)*v);}' })); dust.frustumCulled = false; scene.add(dust); let di = 0;

  const mg = new THREE.PlaneGeometry(.22, 1); mg.rotateX(-Math.PI / 2); const marks = new THREE.InstancedMesh(mg, new THREE.MeshBasicMaterial({ color: 0x2a1d16, transparent: true, opacity: .28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -20 }), 400); marks.frustumCulled = false; marks.renderOrder = 2; const O = new THREE.Object3D(); O.position.y = -99; O.updateMatrix(); for (let i = 0; i < 400; i++) marks.setMatrixAt(i, O.matrix); scene.add(marks); let mi = 0;
  const J = { root, pos: root.position, heading: Math.PI, vx: 0, vz: 0, vy: 0, u: 0, w: 0, st: 0, gear: 1, sp: [0, 0, 0, 0, 0, 0], onRoad: true, bump: 0, jolt: 0, air: false, cargoName: null,
    place(x, z, h) { this.pos.set(x, height(x, z) + .1, z); this.heading = h; this.vx = this.vz = this.vy = 0; this.boost = 0; q.setFromAxisAngle(up, h); root.quaternion.copy(q); },
    seat(ids) { const g = cargo.party; g.clear(); ids.forEach((i, n) => rider(g, i, ...[[.42, .92, .02], [-.42, .92, -.95], [.4, .92, -.95]][n % 3])); this.carry('party'); },
    park() { this.vx = this.vz = this.vy = this.u = this.w = this.boost = this.acc = 0; dl.fill(0); da.fill(0); dg.attributes.a.needsUpdate = true; beam.intensity = 0; driver.visible = false; }, unpark() { driver.visible = true; },
    deck(n) { deck.forEach((g, i) => { g.visible = n > i; }); },
    carry(k) { for (const c in cargo) cargo[c].visible = c === k; this.cargoName = k; },
    update(dt, inp, night) {
      const P = this.pos; let fx = Math.sin(this.heading), fz = Math.cos(this.heading), u = this.vx * fx + this.vz * fz, w = this.vx * fz - this.vz * fx; const u0 = u;
      this.onRoad = roadDist(P.x, P.z) < .6 || inBridge(P.x, P.z); this.mud = this.onRoad && onMud(P.x, P.z); // Hold the pedal, or keep tapping it, and the jeep keeps building speed: about 33 km/h at first, nearly 70 with full boost.
      const tap = inp.gas > 0 && !this.gasOn; this.gasOn = inp.gas > 0; this.held = inp.gas > 0 ? (this.held || 0) + dt : 0; this.tapT = Math.max(0, (this.tapT || 0) - dt); let bo = this.boost || 0; if (tap && !this.tapT && u > 3) { bo += .09; this.tapT = .15; } if (this.held > 1) bo += dt / 6; else if (!inp.gas) bo -= dt * .22; if (inp.brake || inp.hand) bo -= dt * 2; if (!this.onRoad || this.mud) bo -= dt * .8; this.boost = bo = clamp(bo, 0, 1);
      const max = this.mud ? 13 : this.onRoad ? 20 + 22 * bo : 11.5, rev = 5.5; const G0 = this.gear; { const UP = [0, 5.2, 10, 15, 22, 1e9]; while (u > UP[this.gear]) this.gear++; while (this.gear > 1 && u < UP[this.gear - 1] - 1.6) this.gear--; } // changes down later than up, so it never flickers between two gears
      if (this.gear > G0 && inp.gas) { this.shift = .2; this.shifted = 1; } this.shift = Math.max(0, (this.shift || 0) - dt); const pull = this.shift ? .15 : 1;
      if (inp.gas > 0) u += (u < -.3 ? 16 : 9.6 * (1 - Math.pow(clamp(u / max, 0, 1), 1.6))) * inp.gas * pull * dt; if (inp.brake > 0) u -= (u > .3 ? 17 : 6 * (1 - clamp(-u / rev, 0, 1))) * inp.brake * dt;
      const sl = (surface(P.x + fx * 1.4, P.z + fz * 1.4, P.y + .5) - surface(P.x - fx * 1.4, P.z - fz * 1.4, P.y + .5)) / 2.8; if (!this.air) u -= clamp(sl, -.4, .4) * (Math.abs(u) < .3 && !inp.gas && !inp.brake ? 0 : 7.5) * dt;
      const drag = (this.onRoad ? .22 - .1 * bo : .7) + (inp.gas || inp.brake ? 0 : .55) + (inp.hand ? 1.3 : 0) + (u > max ? 1.2 : 0); u *= Math.exp(-drag * dt); if (!inp.gas && !inp.brake && Math.abs(u) < .25) u = 0;
      this.st = lerp(this.st, inp.steer, 1 - Math.exp(-(Math.abs(inp.steer) > .01 ? 7.5 - Math.min(3.5, Math.abs(u) * .2) : 9) * dt)); const ang = this.st * .64 / (1 + Math.abs(u) * .08);
      if (Math.abs(inp.steer) < .05 && this.onRoad && u > 4) { const d = roadDir(P.x, P.z); if (d) { let e = Math.atan2(d.x, d.z) - this.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) > Math.PI / 2) e -= Math.sign(e) * Math.PI; if (Math.abs(e) < .3) this.heading += e * Math.min(1, dt * 1.1); } }
      const latA = Math.abs(u * u * Math.tan(ang) / 2.4), over = clamp((latA - 9.5) / 9, 0, 1);
      w *= Math.exp(-(inp.hand ? 1.7 : (this.onRoad ? 8.5 : 5) * (1 - over * .55)) * dt); this.vx = fx * u + fz * w; this.vz = fz * u - fx * w;
      this.heading += u * Math.tan(ang) / 2.4 * dt * (inp.hand ? 1.35 : 1); P.x += this.vx * dt; P.z += this.vz * dt; this.jolt = Math.max(0, this.jolt - dt * 2);
      // collisions
      fx = Math.sin(this.heading); fz = Math.cos(this.heading); const push = (nx, nz, d, soft) => { P.x += nx * d; P.z += nz * d; const vn = this.vx * nx + this.vz * nz; if (vn < 0) { const k = soft ? .4 : 1.25; this.vx -= nx * vn * k; this.vz -= nz * vn * k; if (-vn > 1.6) { this.bump = Math.max(this.bump, -vn); this.jolt = 1; } } };
      const deck = inBridge(P.x, P.z, 1.5) && P.y > deckY(P.x) - 1.7;
      for (const o of [1.15, -1.15]) { const x = P.x + fx * o, z = P.z + fz * o; if (!deck || lift(P.x) < .6) { const h = hit(x, z, 1.02); if (h) push(h.nx, h.nz, h.d, h.soft); }
        if (deck && lift(x) > .35) { const lim = bridge.half - 1.35, dz = z - bridge.z; if (Math.abs(dz) > lim) push(0, -Math.sign(dz), Math.abs(dz) - lim); }
        else if (!deck && inBridge(x, z, 1) && lift(x) > .7 && !(x > bridge.x1 + 1 && x < bridge.x2 - 1)) { const s = Math.sign(z - bridge.z) || 1; push(0, s, bridge.half + 1 - Math.abs(z - bridge.z)); }
        const ld = lakeDist(x, z); if (ld < 2.2) { const e = .5, nx = lakeDist(x + e, z) - lakeDist(x - e, z), nz = lakeDist(x, z + e) - lakeDist(x, z - e), l = Math.hypot(nx, nz) || 1; push(nx / l, nz / l, 2.2 - ld, 1); } }
      this.edge = false; if (Math.abs(P.x) > HALF[0]) { push(-Math.sign(P.x), 0, Math.abs(P.x) - HALF[0], 1); this.edge = true; } if (Math.abs(P.z) > HALF[1]) { push(0, -Math.sign(P.z), Math.abs(P.z) - HALF[1], 1); this.edge = true; }
      // ground contact
      const hy = o => surface(P.x + fx * o[1] + fz * o[0], P.z + fz * o[1] - fx * o[0], P.y + .6); const H = [[-.82, 1.2], [.82, 1.2], [-.82, -1.2], [.82, -1.2]].map(hy), g = (H[0] + H[1] + H[2] + H[3]) / 4;
      this.vy -= 22 * dt; let ny = P.y + this.vy * dt; if (ny <= g + .02) { if (this.vy < -5) { this.bump = Math.max(this.bump, -this.vy * .5); this.jolt = 1; } ny = lerp(P.y, g, 1 - Math.exp(-22 * dt)); if (ny < g - .25) ny = g - .25; this.vy = clamp((ny - P.y) / Math.max(dt, .001), -4, 4); this.air = false; } else this.air = ny > g + .15; if (!(Math.abs(ny - g) < 12)) { ny = g; this.vy = 0; this.air = false; } P.y = ny;
      if (!this.air) { const pitch = Math.atan2((H[2] + H[3] - H[0] - H[1]) / 2, 2.4), roll = Math.atan2((H[1] + H[3] - H[0] - H[2]) / 2, 1.64); E.set(pitch, this.heading, roll, 'YXZ'); q.setFromEuler(E); root.quaternion.slerp(q, 1 - Math.exp(-14 * dt)); } else { E.setFromQuaternion(root.quaternion, 'YXZ'); E.y = this.heading; root.quaternion.setFromEuler(E); }
      this.u = this.vx * fx + this.vz * fz; this.w = this.vx * fz - this.vz * fx; this.acc = lerp(this.acc || 0, (this.u - u0) / Math.max(dt, .004), .15);
      // sprung body: the cabin pitches, rolls and heaves on its own springs
      const t = this.dist = (this.dist || 0) + Math.abs(this.u) * dt, S = this.sp, v = Math.min(1, Math.abs(this.u) / 7), rough = this.mud ? 1.9 : this.onRoad ? .5 : 3.2, gv = (g - (this.lg ?? g)) / Math.max(dt, .004); this.lg = g; const ga = clamp(gv - (this.lv || 0), -1.2, 1.2); this.lv = gv;
      const yaw = this.u * this.st * .64 / (1 + Math.abs(this.u) * .08) / 2.4, F = [-this.acc * .75 + Math.sin(t * 1.9) * rough * v * .5, clamp(this.u * yaw * .62, -7, 7) + Math.sin(t * 1.33 + 1) * rough * v * .6, Math.sin(t * 2.7) * rough * v * .22 - ga * 2.4];
      for (let i = 0; i < 3; i++) { S[i + 3] += (F[i] - S[i] * 95 - S[i + 3] * 8.5) * dt; S[i] = clamp(S[i] + S[i + 3] * dt, i == 2 ? -.12 : -.13, i == 2 ? .12 : .13); } if (this.jolt === 1) { S[3] += .5; S[5] -= .6; }
      body.rotation.x = S[0]; body.rotation.z = S[1]; body.position.y = S[2] + (inp.gas ? 0 : Math.sin(performance.now() * .06) * .0016);
      wheels.forEach((o, i) => { o.w.rotation.x += this.u * dt / .42; o.h.position.y = .42 + clamp(Math.sin(t * 2.3 + i * 1.9) * rough * v * .012 - S[2] * .25, -.06, .06); if (i < 2) o.h.rotation.y = this.st * .5; }); steer.rotation.set(-.5, 0, -this.st * 2.2);
      beam.intensity = night > .25 ? 210 * night : 0; dust.material.uniforms.b.value = 1 - night * .75;
      const slip = Math.abs(this.w) > 2.2; this.slip = slip; if (slip && this.onRoad && !this.air && Math.abs(this.u) > 3) for (const s of [-1, 1]) { O.position.set(P.x - fx * 1.2 + fz * .82 * s, P.y + .03, P.z - fz * 1.2 - fx * .82 * s); O.rotation.set(-Math.PI / 2, 0, Math.atan2(this.vx, this.vz), 'YXZ'); O.rotation.set(0, Math.atan2(this.vx, this.vz), 0); O.scale.set(1, 1, Math.hypot(this.vx, this.vz) * dt * 1.6); O.updateMatrix(); marks.setMatrixAt(mi, O.matrix); mi = (mi + 1) % 400; marks.instanceMatrix.needsUpdate = true; }
      if ((slip || !this.onRoad || (this.mud && Math.random() < .4)) && Math.abs(this.u) > 3 && !this.air) { const s = di % 2 ? 1 : -1; dp.set([P.x - fx * 1.3 + fz * .8 * s, P.y + .25, P.z - fz * 1.3 - fx * .8 * s], di * 3); dl[di] = 1; di = (di + 1) % N; }
      for (let i = 0; i < N; i++) { dl[i] = Math.max(0, dl[i] - dt * 1.3); da[i] = dl[i] * .3; dp[i * 3 + 1] += dt * .8; } for (const k of ['position', 'a', 'l']) dg.attributes[k].needsUpdate = true;
    } };
  const q = new THREE.Quaternion(), E = new THREE.Euler(), up = new THREE.Vector3(0, 1, 0); return J;
}
