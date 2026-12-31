// Camera look for Graphics: Best. One pass over the picture, using scene depth: soft shade where things meet, and sunbeams through the trees.
import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
export function createCinema(cam) {
  const pass = new ShaderPass(new THREE.ShaderMaterial({ depthWrite: false, depthTest: false,
    uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, inv: { value: new THREE.Matrix4() }, proj: { value: new THREE.Vector4() }, size: { value: new THREE.Vector2() }, sun: { value: new THREE.Vector3() }, tint: { value: new THREE.Color() }, beams: { value: 0 }, shade: { value: 1 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse,tDepth;uniform mat4 inv;uniform vec4 proj;uniform vec2 size;uniform vec3 sun,tint;uniform float beams,shade;varying vec2 u;
    vec3 at(vec2 q){float d=texture2D(tDepth,q).r;vec4 v=inv*vec4(vec3(q,d)*2.-1.,1.);return v.xyz/v.w;}
    void main(){vec4 c=texture2D(tDiffuse,u);float d=texture2D(tDepth,u).r;float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if(d<.99999){vec3 p=at(u);float z=-p.z;if(z<90.){vec2 e=1./size;
      vec3 r=at(u+vec2(e.x,0.))-p,l=p-at(u-vec2(e.x,0.)),t=at(u+vec2(0.,e.y))-p,b=p-at(u-vec2(0.,e.y));
      vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
      float o=0.,R=clamp(.55+z*.02,.55,1.5);vec2 k=vec2(proj.x,proj.y)*R*.5/z;k=min(k,vec2(.12));
      for(int i=0;i<18;i++){float a=(float(i)+n)*2.39996,q=sqrt((float(i)+.5)/18.);vec3 s=at(u+vec2(cos(a),sin(a))*q*k)-p;float L=length(s);o+=max(0.,dot(N,s)/(L+1e-4)-mix(.26,.12,smoothstep(3.,14.,z))-.004*z)*smoothstep(R*1.6,R*.4,L);}
      float ao=1.-clamp(o/18.*1.9,0.,.72)*shade*smoothstep(90.,45.,z);c.rgb*=mix(vec3(ao),vec3(1.),(1.-ao)*vec3(.16,.08,.02));}}
    if(beams>.001){vec2 v=(sun.xy-u)*.75/22.,q=u+v*n;float g=0.,w=1.;for(int i=0;i<22;i++){vec2 k=clamp(q,0.,1.);g+=step(.99999,texture2D(tDepth,k).r)*w*step(abs(q.x-.5),.5)*step(abs(q.y-.5),.5);w*=.95;q+=v;}
      float near=smoothstep(1.15,0.,length((sun.xy-u)*vec2(proj.y/proj.x,1.)));c.rgb+=tint*g/22.*near*near*beams;}
    gl_FragColor=c;}` }));
  const v = new THREE.Vector3(), render = pass.render.bind(pass);
  pass.render = (r, w, read, ...a) => { const U = pass.uniforms; U.tDepth.value = read.depthTexture; U.size.value.set(read.width, read.height); render(r, w, read, ...a); };
  return { pass, tick(dir, colour, night) { const U = pass.uniforms; U.inv.value.copy(cam.projectionMatrixInverse); U.proj.value.set(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5], 0, 0);
    v.copy(dir).multiplyScalar(1000).add(cam.position).project(cam); cam.getWorldDirection(U.sun.value); const face = U.sun.value.dot(dir); U.sun.value.set(v.x * .5 + .5, v.y * .5 + .5, 0); U.tint.value.copy(colour); const off = Math.max(Math.abs(v.x), Math.abs(v.y)); U.beams.value = face > .1 && night < .5 ? .85 * (1 - night * 2) * THREE.MathUtils.smoothstep(face, .1, .5) * (1 - THREE.MathUtils.smoothstep(off, 1.1, 2)) : 0; U.shade.value = 1 - night * .35; } };
}
