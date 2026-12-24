// Собирает vendor/three.js только из того, что игра берёт (T.Имя). Появилось новое имя — запустить снова: npm run vendor
import fs from 'fs'; import { build } from 'esbuild';
const EXTRA = { mergeGeometries: 'utils/BufferGeometryUtils', toCreasedNormals: 'utils/BufferGeometryUtils', RoundedBoxGeometry: 'geometries/RoundedBoxGeometry' }, used = new Set(['Color']);      // Color нужен tools/thumbs.mjs
for (const d of ['js', 'js/engines']) for (const f of fs.readdirSync(d)) if (f.endsWith('.js') && f !== 'eclipse.js') for (const m of fs.readFileSync(`${d}/${f}`, 'utf8').matchAll(/\bT\.([A-Za-z]\w*)/g)) used.add(m[1]);
const names = [...used].sort(), entry = `export { ${names.filter(n => !EXTRA[n]).join(', ')} } from 'three';\n` + Object.entries(EXTRA).map(([n, f]) => `export { ${n} } from 'three/examples/jsm/${f}.js';`).join('\n');
await build({ stdin: { contents: entry, resolveDir: '.' }, bundle: true, minify: true, format: 'esm', outfile: 'vendor/three.js' }); console.log(names.length, 'имён,', fs.statSync('vendor/three.js').size >> 10, 'КБ');
