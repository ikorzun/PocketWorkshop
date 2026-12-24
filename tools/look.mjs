// Посмотреть на вещь со всех сторон без прохождения: node tools/look.mjs лист.png вещь "az,el,r (градусы)[,x,y,z];…" [all|до:деталь|одна:деталь,деталь] [w] [h] [dpr]
// Координаты цели — в единицах сцены. Без ракурсов берутся overview, title, play и четыре стороны.
import { createRequire } from 'module'; import fs from 'fs'; import { execFileSync } from 'child_process'; const { chromium } = createRequire(import.meta.url)('playwright');
const [,, out, id, views = '', what = 'all', w = 520, h = 640, dpr = 1] = process.argv, dir = `${out}.d`; fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
p.on('pageerror', e => console.log('ОШИБКА', e.message, e.stack?.split('\n').slice(1, 4).join('|'))); p.on('console', m => m.type() === 'error' && console.log('консоль', m.text().slice(0, 400)));
await p.addInitScript(() => { window.__manual = 1; }); await p.goto(`http://localhost:${process.env.PORT || 8123}/`); await p.waitForFunction('window.game', { timeout: 40000 }); await p.addStyleTag({ content: '#ui,#app::before{display:none!important}#c{opacity:1!important;filter:none!important}' });
const info = await p.evaluate(([id, what]) => {
  CFG.open = 99; game.purse.own.add(id); game.purse.built.add(id); game.toTitle(id); for (let i = 0; i < 60; i++) game.tick(.033);
  const [mode, list = ''] = what.split(':'), ids = list.split(','), ord = game.LEVEL.order; if (mode !== 'all') { const n = ord.indexOf(ids[0]); ord.forEach((k, i) => { const keep = mode === 'до' ? i <= n : ids.includes(k); if (!keep) { game.P[k].placed = false; game.P[k].obj.removeFromParent(); } }); }
  let tri = 0, calls = 0; game.engine.traverse(o => { if (o.isMesh && o.visible) { calls++; const g = o.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); game.stage.pad.top = game.stage.pad.bottom = 0; return { tri: tri | 0, calls, parts: ord.length };
}, [id, what]); console.log(JSON.stringify(info));
const list = views ? views.split(';').map(s => s.split(',').map(Number)) : ['overview', 'title', 'play', [-90, 5], [180, 10], [0, 85], [0, -60]]; let n = 0;
for (const v of list) { await p.evaluate(v => { const L = game.LEVEL, o = L.overview, q = typeof v === 'string' ? L[v] || o : { az: v[0], el: v[1], r: v[2] || o.r, h: o.h, t: v.length > 5 ? v.slice(3, 6) : o.t }; game.stage.look(q, true); for (let i = 0; i < 3; i++) game.tick(.016); game.stage.view.az = game.stage.goal.az; game.stage.view.el = game.stage.goal.el; game.stage.off = 0; game.stage.update(0); game.render(); }, v); await p.screenshot({ path: `${dir}/${String(n++).padStart(2, '0')}.png` }); }
await b.close(); execFileSync('python3', ['-c', `
import glob,sys
from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'/*.png'))[:int(sys.argv[3])]; im=[Image.open(x).convert('RGB') for x in f]; n=len(im); c=min(4,n); r=-(-n//c); W,H=im[0].size; s=Image.new('RGB',(W*c,H*r),'white'); [s.paste(x,((i%c)*W,(i//c)*H)) for i,x in enumerate(im)]; s.thumbnail((2000,2000)); s.save(sys.argv[2])
`, dir, out, String(n)], { stdio: 'inherit' }); fs.rmSync(dir, { recursive: true });
