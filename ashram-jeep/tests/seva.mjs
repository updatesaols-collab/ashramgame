// An autopilot plays all ten sevas from start to end. Fails if it cannot finish.
import {open,finish} from './lib.mjs';const [b,g]=await open({width:400,height:300});
let done=false;await g.evaluate(()=>{__game.manual=true;document.querySelector('#go').click()});
const t0=Date.now();
for(let r=0;r<400&&Date.now()-t0<90000;r++){const o=await g.evaluate(()=>{const G=__game,J=G.J,k=G.keys,log=[];const cd=document.querySelector('#card');if(cd.classList.contains('on')){log.push('CARD '+cd.innerText.replace(/\n+/g,' | '));cd.querySelector('button').click()}
 window.T=window.T||0;for(let i=0;i<300;i++){if(cd.classList.contains('on'))break;const t=G.target;if(!t){return{done:G.S.m>=10,log,T}}
  if(i%10==0){window.R=G.route(J.pos.x,J.pos.z,J.pos.y,t.x,t.z)}const p=R.path;let L=null,ds=0;const look=5+Math.abs(J.u)*.55;for(const n of p){const d=Math.hypot(n.x-J.pos.x,n.z-J.pos.z);if(d>look){L=n;break}}L=L||t;let F=null;for(const n of p){if(Math.hypot(n.x-J.pos.x,n.z-J.pos.z)>look+9){F=n;break}}F=F||t;
  const an=q=>{let a=Math.atan2(q.x-J.pos.x,q.z-J.pos.z)-J.heading;return Math.atan2(Math.sin(a),Math.cos(a))};const e=an(L),f=Math.abs(an(F)),dt=Math.hypot(t.x-J.pos.x,t.z-J.pos.z);
  let v=Math.min((G.guard.limit-1.5)/2.2,Math.max(3.5,12-f*14));if(dt<20)v=Math.min(v,Math.max(0,(dt-3)*.6));if(dt<4.5)v=0;
  if(window.back>0){back--;k.KeyW=0;k.KeyS=1;k.KeyA=e<0?1:0;k.KeyD=e>0?1:0}else{k.KeyW=J.u<v-.3?1:0;k.KeyS=J.u>v+1?1:0;k.KeyA=e>.06?1:0;k.KeyD=e<-.06?1:0;if(v==0){k.KeyW=0;k.KeyS=J.u>.5?1:0}
   if(v>1&&Math.abs(J.u)<.6){window.stuck=(window.stuck||0)+1;if(stuck===50){const d=J.u<-.2?-1:1;log.push('WAIT people '+G.people.hazard(J,d).toFixed(1)+' guard '+G.guard.hazard(J,d).toFixed(1)+' near '+G.traffic.list.filter(c=>Math.hypot(c.x-J.pos.x,c.z-J.pos.z)<14).length+' px '+(J.pos.x/.6+1000|0)+','+(J.pos.z/.6+740|0))}if(stuck>240){log.push('STUCK '+J.pos.x.toFixed(0)+','+J.pos.z.toFixed(0)+' y'+J.pos.y.toFixed(1)+' px '+(J.pos.x/.6+1000|0)+','+(J.pos.z/.6+740|0));back=55;stuck=0}}else stuck=0}
  G.sim(1/30);T+=1/30;if(G.target&&J.cargoName==='visitor'&&G.step<3&&dt<20&&Math.abs(J.u)<3){G.photo()}if(!isFinite(J.pos.x))return{log:['NAN'],done:true,T}}
 return{log:[...log],T,m:G.S.m,s:G.step,pos:[J.pos.x|0,J.pos.z|0],sp:G.spill|0,calm:G.S.calm|0}});
 if(o.log.length)console.log(o.T.toFixed(0)+'s',o.log.join('\n  '),'spill',o.sp,'calm',o.calm);if(o.done){console.log('DONE',o.T);done=!o.log.includes('NAN');break}if(r%25==0)console.log(JSON.stringify(o))}
console.log(await g.evaluate(()=>JSON.stringify({seen:Object.keys(__game.S.seen),d:__game.S.diyas.length,m:__game.S.m})));finish(b,done);
