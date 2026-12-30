// Pictures from behind the jeep, saved in tests/out: node tests/photo.mjs 632,335,3.14 497,362,3.14
// Each one is px,py,heading. Heading 0 looks down the map, 3.14 up, 1.57 right, -1.57 left.
import {open,D,W,finish} from './lib.mjs';const [b,g]=await open({width:1000,height:560});
await g.evaluate(()=>{const G=__game;G.manual=true;document.querySelector('#go').click();document.querySelector('#card button').click();G.hour=9});await g.addStyleTag({content:'#toast,#hud,#card,#say{display:none!important}'});
let i=1;for(const a of process.argv.slice(2)){const [x,y,h=0]=a.split(',').map(Number);await g.evaluate(([x,z],h)=>{const G=__game;G.J.place(x,z,h);G.setView(0);for(let i=0;i<10;i++){G.sim(.03);G.draw(.03)}},W(x,y),h);const f=D+`photo${i++}.png`;await g.screenshot({path:f});console.log(f)}finish(b,true);
