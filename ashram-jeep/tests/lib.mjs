// Opens the built game (dist/index.html) in a hidden Chrome. Build first: npm run build
import p from 'puppeteer-core';
import { mkdirSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
const here = f => fileURLToPath(new URL(f, import.meta.url));
export const D = here('./out/'); mkdirSync(D, { recursive: true });
const chrome = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(f => f && existsSync(f));
if (!chrome) throw new Error('Chrome not found. Set CHROME=/path/to/chrome');
export const problems = []; // page errors and console warnings
export const W = (px, py) => [(px - 1000) * .6, (py - 740) * .6]; // map px -> world x, z
export async function open(vp = { width: 1280, height: 760 }) {
  const b = await p.launch({ executablePath: chrome, headless: 'new', args: [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--mute-audio'] }), g = await b.newPage(); await g.setViewport(vp);
  const bad = s => { problems.push(s); console.log(s); }; g.on('pageerror', e => bad('ERR ' + (e.stack || e.message))); g.on('console', m => ['error', 'warn'].includes(m.type()) && bad('LOG ' + m.text().slice(0, 600)));
  await g.goto(new URL('../dist/index.html', import.meta.url).href); await g.waitForFunction(() => window.__game, { timeout: 60000 }); return [b, g];
}
export const finish = (b, ok) => { b.process()?.kill(); process.exit(ok ? 0 : 1); };
