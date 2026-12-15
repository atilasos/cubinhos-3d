import { build } from 'esbuild';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ATLASES } from '../src/atlas.js';

const text = (path) => readFileSync(path, 'utf8');
const embed = (path, type) => 'data:' + type + ';base64,' + readFileSync(path).toString('base64');

let html = text('index.html');
const { imports } = JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/)[1]);
const result = await build({
  entryPoints: ['src/app.js'],
  alias: { three: resolve(imports.three) },
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  target: 'es2022',
});
let js = result.outputFiles[0].text.replaceAll('./assets/icons.svg#', '#icon-');
for (const { path } of Object.values(ATLASES)) {
  if (!js.includes(path)) throw new Error('Falta o atlas ' + path);
  js = js.replaceAll(path, embed(path, 'image/png'));
}

const css = text('styles.css').replace(
  /url\((assets\/[^)]+)\)/g,
  (_, path) => 'url(' + embed(path, path.endsWith('.svg') ? 'image/svg+xml' : 'font/woff2') + ')',
);
const icons = text('assets/icons.svg')
  .replaceAll('id="', 'id="icon-')
  .replace('<svg ', '<svg style="display:none" ');
const licenses = ['three', 'lucide', 'fredoka', 'nunito']
  .map((name) => text('assets/vendor/' + name + '-LICENSE.txt'))
  .join('\n');
html = html
  .replace(/<link rel="preload"[^>]+>/, '')
  .replace(/<script type="importmap">.*?<\/script>/, '')
  .replaceAll('./assets/logo.svg', embed('assets/logo.svg', 'image/svg+xml'))
  .replace('<link rel="stylesheet" href="./styles.css">', () => '<style>' + css + '</style>')
  .replace('<body>', () => '<body>' + icons)
  .replace('<script type="module" src="./src/app.js"></script>', () => '<script>' + js + '</script>')
  .replace('</body>', () => '<script type="text/plain" id="licenses">' + licenses + '</script></body>');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/Cubinhos-3D.html', html);
