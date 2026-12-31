import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'fs';
const photo = 'assets/gurudev.jpg'; // official photo for the Gate 5 board, optional
const logo = 'assets/aol-logo.png'; // official logo for the jeep's spare wheel, optional
// the seven people made by tools/make-people.py
const people = Object.fromEntries(readdirSync('assets/people').filter(f => f.endsWith('.bin')).map(f => f.slice(0, -4)).map(n => [n, { bin: readFileSync(`assets/people/${n}.bin`).toString('base64'), webp: readFileSync(`assets/people/${n}.webp`).toString('base64') }]));
const uri = (f, type) => JSON.stringify(existsSync(f) ? `data:${type};base64,` + readFileSync(f).toString('base64') : '');
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', nodePaths: ['node_modules'], define: { GURUDEV_PHOTO: uri(photo, 'image/jpeg'), AOL_LOGO: uri(logo, 'image/png'), PEOPLE: 'PEOPLE_DATA' } });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => readFileSync('src/style.css', 'utf8')).replace('/*JS*/', () => `const PEOPLE_DATA=${JSON.stringify(people)};\n` + js);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
