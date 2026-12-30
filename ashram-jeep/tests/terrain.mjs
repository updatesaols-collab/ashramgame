// No broken numbers in any mesh, road node or ground height.
import {open,finish} from './lib.mjs';const [b,g]=await open({width:400,height:300});
const r=await g.evaluate(()=>{const G=__game;const o=[];G.scene.traverse(m=>{const p=m.geometry&&m.geometry.attributes.position;if(!p)return;let f=-1,n=0;for(let i=0;i<p.count;i++)if(!isFinite(p.getX(i)+p.getY(i)+p.getZ(i))){if(f<0)f=i;n++}if(n)o.push([m.type,m.material.name||m.material.color?.getHexString(),p.count,f,n,[-2,-1].map(k=>[p.getX(f+k),p.getY(f+k),p.getZ(f+k)])])});
const nd=G.nodes.filter(n=>!isFinite(n.x+n.y+n.z)).length;return JSON.stringify([o,nd])});
const h=await g.evaluate(()=>{const G=__game;G.manual=true;const bad=[];for(let x=20;x<1980;x+=8)for(let y=10;y<1500;y+=8){G.J.place((x-1000)*.6,(y-740)*.6,0);const h=G.J.pos.y;if(!(Math.abs(h)<90))bad.push([x,y,h])}return bad});
console.log('broken meshes and nodes',r,'broken heights',h.length);finish(b,r==='[[],0]'&&!h.length);
