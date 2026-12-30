import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
const photo = 'assets/gurudev.jpg'; // official photo for the Gate 5 board, optional
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', nodePaths: ['node_modules'], define: { GURUDEV_PHOTO: JSON.stringify(existsSync(photo) ? 'data:image/jpeg;base64,' + readFileSync(photo).toString('base64') : '') } });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => readFileSync('src/style.css', 'utf8')).replace('/*JS*/', () => js);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
