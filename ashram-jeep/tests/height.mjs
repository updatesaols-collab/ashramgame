// Ground level at map points: node tests/height.mjs 1013,370 632,350
import {open,W,finish} from './lib.mjs';const [b,g]=await open({width:400,height:300});
for(const a of process.argv.slice(2)){const [x,z]=W(...a.split(',').map(Number));console.log(a,await g.evaluate((x,z)=>{const G=__game;G.manual=true;G.J.place(x,z,0);return (G.J.pos.y-.1).toFixed(1)},x,z))}finish(b,true);
