// npm test: every check, a few browsers at a time (about half a minute).
import {spawn} from 'child_process';import {fileURLToPath} from 'url';
const todo=['seva 1/3','seva 2/3','seva 3/3','walk','drive','security','traffic','terrain','touch','fines','events'];let bad=0;
const run=n=>new Promise(r=>{const [f,...a]=n.split(' '),t0=Date.now();let o='';const c=spawn(process.execPath,[fileURLToPath(new URL(f+'.mjs',import.meta.url)),...a]);const t=setTimeout(()=>{o+='\ntimed out';c.kill()},300000);c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);c.on('close',k=>{clearTimeout(t);const ok=k===0;bad+=!ok;console.log((ok?'PASS ':'FAIL ')+n+' '+((Date.now()-t0)/1000|0)+'s'+(ok?'':'\n'+o.slice(-1500)));r()})});
await Promise.all([0,1,2].map(async()=>{while(todo.length)await run(todo.shift())}));console.log(bad?bad+' failed':'All checks passed');process.exit(bad?1:0);
