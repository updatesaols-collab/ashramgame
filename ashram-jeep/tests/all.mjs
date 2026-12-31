// npm test: every check, two browsers at a time (about half a minute).
import {spawn} from 'child_process';import {fileURLToPath} from 'url';
const todo=['seva','drive','security','traffic','terrain','touch','fines'];let bad=0;
const run=n=>new Promise(r=>{let o='';const c=spawn(process.execPath,[fileURLToPath(new URL(n+'.mjs',import.meta.url))]);const t=setTimeout(()=>{o+='\ntimed out';c.kill()},300000);c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);c.on('close',k=>{clearTimeout(t);const ok=k===0;bad+=!ok;console.log((ok?'PASS ':'FAIL ')+n+(ok?'':'\n'+o.slice(-1500)));r()})});
await Promise.all([0,1].map(async()=>{while(todo.length)await run(todo.shift())}));console.log(bad?bad+' failed':'All checks passed');process.exit(bad?1:0);
