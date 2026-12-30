import * as THREE from 'three';
import { smooth, lerp, M } from './util.js';
const K = [ // hour, zenith, horizon, sun colour, sun intensity, ambient, exposure
  [5.4, '#1b2550', '#d98a72', '#ffb48a', .5, .55, .95], [7, '#5b9bd0', '#ffd9b0', '#ffdcae', 3.2, 1.35, 1.12], [10, '#3f8fd4', '#d8ecf2', '#fff3dd', 3.7, 1.5, 1.08],
  [15, '#4593d2', '#e6ecdf', '#fff0d2', 3.6, 1.45, 1.08], [17.2, '#5d86bd', '#ffc98c', '#ffc27d', 3.4, 1.2, 1.1], [18.1, '#4c4d86', '#ff8d50', '#ff8a45', 1.7, .8, 1.05],
  [18.8, '#1c2354', '#a8566a', '#ff8a60', .25, .6, 1.1], [19.6, '#0a1130', '#27305c', '#9db4ff', .45, .5, 1.15], [24, '#060b22', '#1c2650', '#9db4ff', .45, .5, 1.15],
];
export function createSky(scene, renderer) {
  const u = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, sc: { value: new THREE.Color() }, night: { value: 0 }, t: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun,sc;uniform float night,t;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.5,y),.55));
    float s=max(dot(v,sun),0.);float up=smoothstep(-.12,.05,sun.y);c+=sc*(pow(s,900.)*4.+pow(s,24.)*.28+pow(s,5.)*.12)*up;
    vec2 p=v.xz/(y+.16)*1.5+t*.006;float k=smoothstep(.5,.85,fb(p))*smoothstep(.02,.2,y);c=mix(c,mix(hor*1.08,vec3(1.),.8*(1.-night))+sc*pow(s,4.)*.3*up,k*(.75-.6*night));
    vec2 q=floor(v.xz/(y+.3)*150.);float st=step(.9965,h(q))*night*smoothstep(.05,.3,y);c+=st*vec3(.9,.95,1.)*(.5+.5*sin(t*2.+h(q+3.)*40.));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), ed = new THREE.Mesh(dome.geometry, dome.material), gd = new THREE.Mesh(new THREE.CircleGeometry(1200, 24), new THREE.MeshBasicMaterial({ color: 0x6b6a48 })); gd.rotation.x = -Math.PI / 2; gd.position.y = -30; es.add(ed, gd); let rt = null, envH = -9;
  const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0xb08a5a, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 420 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .35;
  scene.add(sun, sun.target, hemi); scene.fog = new THREE.Fog(0xffffff, 160, 900);
  const a = new THREE.Color(), b = new THREE.Color(), mix = (o, i, j, t) => o.set(i).lerp(b.set(j), t);
  return { sun, night: 0, update(hour, focus, camPos, time) {
    let i = 0; while (i < K.length - 2 && hour > K[i + 1][0]) i++; const p = K[i], q = K[i + 1], t = smooth(p[0], q[0], hour);
    mix(u.top.value, p[1], q[1], t); mix(u.hor.value, p[2], q[2], t); mix(a, p[3], q[3], t);
    this.night = smooth(17.9, 19, hour) + (1 - smooth(5.4, 6.4, hour)); u.night.value = this.night; u.t.value = time; u.sc.value.copy(a).multiplyScalar(1 - this.night * .9);
    const an = (hour - 6) / 12 * Math.PI; u.sun.value.set(-.35, Math.sin(an), Math.cos(an)).normalize(); // east = +z, west = -z
    const L = u.sun.value.clone(); if (hour > 18.6 || hour < 5.8) L.set(-.4, .8, .45).normalize(); else if (L.y < .13) { L.y = .13; L.normalize(); }
    sun.color.copy(a); sun.intensity = lerp(p[4], q[4], t); sun.position.copy(focus).addScaledVector(L, 200); sun.target.position.copy(focus);
    hemi.color.copy(u.hor.value).lerp(u.top.value, .35).lerp(b.set('#fff'), .3); hemi.intensity = lerp(p[5], q[5], t) * .95; if (Math.abs(hour - envH) > .3) { envH = hour; gd.material.color.set('#7c7a50').multiplyScalar(1 - this.night * .9); const n = pm.fromScene(es, 0, 1, 2000); scene.environment = n.texture; rt && rt.dispose(); rt = n; } scene.environmentIntensity = .62; scene.fog.color.copy(u.hor.value).lerp(u.top.value, .12);
    renderer.toneMappingExposure = lerp(p[6], q[6], t); dome.position.copy(camPos);
    const n = this.night; M.window.emissiveIntensity = n * .85; M.vm.emissiveIntensity = n * .27; M.lamp.emissiveIntensity = n * 3; M.tail.emissiveIntensity = .4 + n * 1.6; M.gold.emissiveIntensity = .15 + n * .7;
  } };
}
