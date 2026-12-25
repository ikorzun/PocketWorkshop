// Картинки моторов для гаража: рендер на белом и на чёрном → прозрачность. node thumbs.mjs [страница] [какие через запятую]
// PLAIN=1 — без чужих марок (для площадки), OUT=папка — куда класть вместо img
import { createRequire } from 'module'; import { execFileSync } from 'child_process'; import fs from 'fs'; const { chromium } = createRequire(import.meta.url)('playwright');
const DIR = `${process.env.TMPDIR || '/tmp'}/thumbs-${process.pid}`; const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1200, height: 1000 } });
await p.addInitScript(x => { window.__manual = 1; if (x) window.PLAIN = true; }, !!process.env.PLAIN); const OUT = process.env.OUT || 'img'; fs.mkdirSync(OUT, { recursive: true }); await p.goto(`http://localhost:${process.env.PORT || 8123}/${process.argv[2] || ''}`); await p.waitForFunction('window.game', { timeout: 40000 }); fs.mkdirSync(DIR, { recursive: true });
await p.addStyleTag({ content: '#ui,.edge,#app::before{display:none!important}#c{opacity:1!important;filter:none!important;}' }); const T = `http://localhost:${process.env.PORT || 8123}/vendor/three.js`, only = (process.argv[3] || '').split(',').filter(Boolean);
for (const id of await p.evaluate('CFG.engines.map(e=>e.id)')) if (!only.length || only.includes(id)) {
  await p.evaluate(async ([id, T, Z]) => { const { Color } = await import(T); window.C = Color; game.purse.own.add(id); game.purse.built.add(id); game.toTitle(id); for (let i = 0; i < 40; i++) game.tick(.033); game.sim.w = 0; const s = game.stage, v = CFG.engines.find(e => e.id === id).level.overview; s.blob.visible = false; Object.assign(s.pad, { top: 0, bottom: 0, left: 0, right: 0 }); s.off = s.offX = 0; s.fade.visible = false; s.look({ ...v, el: v.el }, true); s.goal.r = s.view.r = v.r * Z; s.update(0); }, [id, T, +process.env.ZOOM || 1.5]);
  for (const c of ['ffffff', '000000']) { await p.evaluate(c => { game.stage.scene.background = new C('#' + c); game.stage.r.toneMapping = 0; game.render(); }, c); await p.screenshot({ path: `${DIR}/${id}-${c}.png` }); }
}
await b.close();
execFileSync('python3', ['-c', `
import glob,numpy as np
from PIL import Image
for f in glob.glob('${DIR}/*-ffffff.png'):
    w=np.asarray(Image.open(f).convert('RGB')).astype(float); k=np.asarray(Image.open(f.replace('ffffff','000000')).convert('RGB')).astype(float)
    a=np.clip(1-(w-k).mean(2)/255,0,1); c=np.where(a[...,None]>.01,k/np.maximum(a[...,None],.01),0).clip(0,255); im=Image.fromarray(np.dstack([c,a*255]).astype('uint8'),'RGBA'); m=Image.fromarray((a>.35).astype('uint8')*255).getbbox(); assert m[0]>4 and m[1]>4 and m[2]<im.width-4 and m[3]<im.height-4, 'обрезано '+f; im=im.crop((m[0]-3,m[1]-3,m[2]+3,m[3]+3)); im.thumbnail((330,216),Image.LANCZOS); im.save('${OUT}/'+f.split('/')[-1].split('-')[0]+'.webp',quality=86); print(f,im.size)
`], { stdio: 'inherit' });
