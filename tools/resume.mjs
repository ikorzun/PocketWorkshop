// Продолжение сборки после закрытия игры: на разных местах каждого мотора. node resume.mjs outDir мотор [страница]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [,, out, id, page = ''] = process.argv, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const cx = await b.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, locale: 'ru-RU' }), p = await cx.newPage(); let bad = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); };
p.on('pageerror', e => fail('page', e.message, e.stack?.split('\n')[1])); p.on('requestfailed', r => fail('net', r.url())); p.on('request', r => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) fail('внешний запрос', r.url()); }); p.on('response', r => { if (r.status() > 399) fail(r.status(), r.url()); });
await p.addInitScript(() => { window.__manual = 1; }); const go = async () => { await p.goto(`http://localhost:${process.env.PORT || 8123}/` + page); await p.waitForFunction('window.game', { timeout: 40000 }); };
const tick = s => p.evaluate(async n => { for (let i = 0; i < n; i++) { game.tick(.033); await null; await null; await null; } }, Math.ceil(s / .033)); await go();
const key = await p.evaluate('CFG.key'), order = await p.evaluate(`CFG.engines.find(e=>e.id==="${id}").level.order`), n = order.length;
for (const cut of [1, 3, Math.round(n * .4), Math.round(n * .65), n - 1, n]) {
  await p.evaluate(([k, id, done]) => localStorage.setItem(k, JSON.stringify({ cur: { [id]: { done, time: 60, err: 1, hint: 0 } }, own: CFG.engines.map(e => e.id), built: CFG.engines.map(e => e.id).slice(0, CFG.engines.findIndex(e => e.id === id)), coins: 0, at: Date.now(), pick: id })), [key, id, order.slice(0, cut)]);
  await go(); await tick(1); const t = await p.textContent('#play'); await p.tap('#play'); await tick(5); const s = await p.evaluate('({m:game.S.mode,n:game.LEVEL.order.filter(i=>game.P[i].placed).length,time:game.S.time|0,busy:game.S.busy,next:game.next()})');
  if (s.n !== cut || s.time < 60 || !['build', 'holds', 'align', 'turn', 'start'].includes(s.m)) fail('не продолжилось', cut, JSON.stringify(s)); else console.log('ок', cut, 'из', n, '|', t.trim(), '|', s.m, s.next); await p.evaluate('game.render()'); await p.screenshot({ path: `${out}/${id}-${String(cut).padStart(2, '0')}.png` });
}
console.log('проблем', bad); await b.close(); process.exit(bad ? 1 : 0);
