// Архив для Playgama: node tools/playgama/build.mjs [название] [папка]
// Та же игра, но с Bridge SDK вместо браузерных сохранений, без чужих марок и без комментариев в коде.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { transform } from 'esbuild';
const here = new URL('.', import.meta.url).pathname, root = path.resolve(here, '../..'), name = process.argv[2] || 'Sparescrew', out = path.resolve(process.argv[3] || path.join(root, 'dist/playgama')), SDK = 'https://bridge.playgama.com/v2/stable/playgama-bridge.js';
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const read = f => fs.readFileSync(path.join(root, f), 'utf8'), put = (f, s) => { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.writeFileSync(path.join(out, f), s); };
// модули: только те, до которых доходит цепочка импортов
const seen = new Map(), walk = f => { if (seen.has(f)) return; const s = f === 'js/host.js' ? fs.readFileSync(here + 'host.js', 'utf8') : read(f); seen.set(f, s); for (const m of s.matchAll(/^\s*(?:import|export)\b[^'"\n]*?from\s*['"](\.[^'"]+)['"]/gm)) walk(path.join(path.dirname(f), m[1])); };
walk('js/shelf.js'); walk('js/game.js');
for (const [f, s] of seen) put(f, f.startsWith('vendor/') ? s : (await transform(s, { minify: true, format: 'esm', target: 'es2022', legalComments: 'none' })).code);
const page = read('index.html'), files = [...[...seen.keys()], ...[...page.matchAll(/rel="preload" as="image" href="([^"]+)"/g)].map(m => m[1])];
put('js/main.js', (await transform(fs.readFileSync(here + 'main.js', 'utf8').replace('= FILES;', `= ${JSON.stringify(files)};`).replace('= VERSION;', `= ${JSON.stringify(JSON.parse(read('package.json')).version)};`), { minify: true, format: 'esm', target: 'es2022' })).code);
put('index.html', page.replace(/<!--(?!\[)[\s\S]*?-->\n?/g, '').replace(/<link rel="(module)?preload"[^>]*>\n/g, '').replace(/<meta name="description"[^>]*>\n/, '').replace(/<(?:link rel="(?:canonical|icon|apple-touch-icon)"|meta (?:property="og:|name="twitter:))[^>]*>\n/g, '').replace(/<script id="early">.*<\/script>\n/, '')
  .replace('<head>\n', `<head>\n<script src="${SDK}"></script>\n`).replace('<html lang="en">', '<html lang="en" class="early">').replace('</style>', 'html.early body{visibility:hidden}</style>')
  .replaceAll('Sparescrew', name).replace('js/all-main.js', 'js/main.js'));
fs.copyFileSync(here + 'playgama-bridge-config.json', path.join(out, 'playgama-bridge-config.json'));
for (const d of ['css', 'fonts', 'img', 'sfx']) fs.cpSync(path.join(root, d), path.join(out, d), { recursive: true });
for (const f of ['og.jpg', 'cover.jpg', 'icon.png']) fs.rmSync(path.join(out, 'img', f)); // картинки для ссылок на сайт
fs.cpSync(here + 'img', path.join(out, 'img'), { recursive: true }); // те же картинки, но без чужих марок
// лишнее для площадки: звуки и картинки, на которые никто не ссылается
const code = [...seen.values()].join('\n') + page; for (const f of fs.readdirSync(path.join(out, 'sfx'))) if (!code.includes(`'${f.replace('.mp3', '')}'`) && !code.includes(`"${f.replace('.mp3', '')}"`)) console.log('звук нигде не назван:', f);
for (const f of fs.readdirSync(path.join(out, 'js'), { recursive: true })) { const p = path.join(out, 'js', f); if (fs.statSync(p).isFile() && /localStorage|sessionStorage|indexedDB|document\.cookie/.test(fs.readFileSync(p, 'utf8'))) { console.error('мимо Bridge сохраняет:', f); process.exitCode = 1; } }
const zip = out + '.zip'; fs.rmSync(zip, { force: true }); execFileSync('python3', ['-c', 'import sys,zipfile,os\no,z=sys.argv[1:]\nw=zipfile.ZipFile(z,"w",zipfile.ZIP_DEFLATED,compresslevel=9)\nfor d,_,fs in sorted(os.walk(o)):\n  for f in sorted(fs):\n    p=os.path.join(d,f); w.write(p,os.path.relpath(p,o))\nw.close()', out, zip]);
console.log(`${name}: ${seen.size} модулей, архив ${(fs.statSync(zip).size / 1048576).toFixed(2)} МБ → ${zip}`);
