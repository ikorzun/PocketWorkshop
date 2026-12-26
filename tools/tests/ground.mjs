// Тень лежит под собранной вещью, а не висит за ней; бритва разбирается со своего места, где бы ни застал её палец. Без аргументов — все вещи
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright'), only = process.argv.slice(2); let bad = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => fail('page', e.message));
await p.addInitScript(() => { window.__manual = 1; }); await p.goto(`http://localhost:${process.env.PORT}/`); await p.waitForFunction('window.game'); await p.evaluate('CFG.open=99'); const ids = only.length ? only : await p.evaluate('CFG.engines.map(e=>e.id)');
const tick = s => p.evaluate(async n => { for (let i = 0; i < n; i++) { game.tick(.033); for (let k = 0; k < 4; k++) await null; } }, Math.ceil(s / .033));
for (const id of ids) {
  await p.evaluate(i => game.toTitle(i), id); await tick(.3);
  const d = await p.evaluate(() => { const e = game.engine, B = game.S.view?.body || game.E.body, v = e.position.clone(); let lo = 1e9; e.updateWorldMatrix(true, true); const inv = e.matrixWorld.clone().invert(); e.traverseVisible(o => { const P = o.isMesh && o.geometry?.attributes.position; if (!P) return; const m = inv.clone().multiply(o.matrixWorld), s = Math.max(1, Math.floor(P.count / 300)); for (let i = 0; i < P.count; i += s) lo = Math.min(lo, v.fromBufferAttribute(P, i).applyMatrix4(m).y); }); return lo - (B.c[1] - B.low); });
  if (d < (id === 'watch' ? -1.5 : -.1) || d > 3) fail(id, 'тень не под вещью: до низа', d.toFixed(2));      // у часов ремешок свисает ниже корпуса
}
if (ids.includes('shaver')) for (const [how, wait] of [['витрина', .5], ['витрина', 2.6], ['витрина', 5], ['игра', 3]]) {
  await p.evaluate(() => { for (const k of ['own', 'built']) game.purse[k].add('shaver'); game.toTitle('shaver'); }); await tick(wait); if (how === 'игра') { await p.evaluate(() => document.getElementById('play').click()); await tick(3); }
  await p.evaluate(run => { const s = game.sim, R = s.reset.bind(s); window.__far = null; s.reset = () => { R(); window.__far ??= Math.max(...Object.values(game.P).map(q => q.obj.position.distanceTo(q.home))); }; if (run) document.getElementById('restart').click(); else { game.purse.built.delete('shaver'); document.getElementById('play').click(); } }, how === 'игра');
  if (how === 'игра') { await tick(.1); await p.evaluate(() => document.getElementById('askYes').click()); await tick(.1); }
  let near = 9; for (let i = 0; i < 40 && await p.evaluate('window.__far') == null; i++) { near = await p.evaluate(() => game.P.back.obj.position.length()); await tick(.033); }
  const far = await p.evaluate('window.__far'); if (far == null || far > .02) fail('shaver', how, wait, 'разбирается не со своего места', far); if (near > 1.6) fail('shaver', how, wait, 'прыгает, а не летит на место', near.toFixed(2)); else console.log('shaver', how, wait, 'перед разборкой до места', near.toFixed(2)); await tick(3); await p.evaluate('delete game.sim.reset');
}
console.log('вещей', ids.length, 'проблем', bad); await b.close(); process.exitCode = bad ? 1 : 0;
