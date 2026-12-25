// Полка по цепочке: первые открыты, каждая следующая открывается после сборки предыдущей. node chain.mjs outPrefix w h
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright'); const [,, out, w = 402, h = 654] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); };
const start = async save => {      // новая вкладка с заданным сохранением
  const cx = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: true, isMobile: true }), p = await cx.newPage(); p.on('pageerror', e => fail('page', e.message)); p.on('response', r => r.status() > 399 && fail(r.status(), r.url()));
  await p.addInitScript(s => { window.__manual = 1; if (s && !localStorage.getItem('pocket-workshop')) localStorage.setItem('pocket-workshop', JSON.stringify(s)); }, save); await p.goto(`http://localhost:${process.env.PORT}/`); await p.waitForFunction('window.game'); await p.evaluate(() => { for (let i = 0; i < 30; i++) game.tick(.033); }); return p;
};
const open = p => p.evaluate(() => [...document.querySelectorAll('#bays button:not(.locked)')].map(b => b.dataset.id)), state = p => p.evaluate(() => { const b = document.getElementById('play'), r = document.createRange(); r.selectNodeContents(b); const q = r.getBoundingClientRect(), z = b.getBoundingClientRect(); return { id: game.E.id, mode: game.S.mode, name: document.getElementById('name').textContent, sub: document.getElementById('sub').textContent, play: b.textContent, fits: q.left >= z.left + 8 && q.right <= z.right - 8 && z.height <= 52, fresh: !document.getElementById('fresh').hidden }; });
const shot = async (p, n) => { await p.evaluate(() => { for (let i = 0; i < 60; i++) game.tick(.033); }); await p.waitForTimeout(500); await p.evaluate('game.render()'); await p.screenshot({ path: `${out}-${n}.png` }); }, same = (a, b, t) => { if (a.join() !== b.join()) fail(t, a.join(), '≠', b.join()); };

const p = await start(null), ids = await p.evaluate('CFG.engines.map(e=>e.id)'), names = await p.evaluate('CFG.engines.map(e=>e.name.length>18?e.short:e.name)'); console.log(ids.join(' → '));
let s = await state(p); if (s.id !== ids[0] || s.play !== 'Assemble') fail('новый игрок начинает не с первой', JSON.stringify(s)); same(await open(p), ids.slice(0, 2), 'открыто сразу'); await shot(p, '0-new');
for (let i = 2; i < ids.length; i++) {      // закрытая: надпись, касание ведёт к предыдущей, сборка не начинается
  await p.locator(`#bays [data-id=${ids[i]}]`).tap(); s = await state(p); if (s.id !== ids[i] || s.play !== `Build the ${names[i - 1]} to unlock`) fail('надпись', JSON.stringify(s)); if (!s.fits) fail('надпись не помещается', s.play); if (s.fresh) fail('лишняя кнопка', s.id); if (i === 2 || i === 5) await shot(p, `${i}-locked`);
  await p.tap('#play'); const t = await state(p); if (t.id !== ids[i - 1] || t.mode !== 'title') fail('касание закрытой', JSON.stringify(t));
}
for (let i = 1; i < ids.length; i++) { await p.evaluate(id => { game.purse.finish(id); game.toTitle(id); }, ids[i]); same(await open(p), ids.slice(0, Math.min(i + 2, ids.length)), 'после ' + ids[i]); }
await p.reload(); await p.waitForFunction('window.game'); same(await open(p), ids, 'после перезапуска');
{ const q = await start({ own: ids, built: [], pick: ids[5], cur: {} }); s = await state(q); same(await open(q), ids.slice(0, 2), 'старое сохранение, где было открыто всё'); if (s.id !== ids[0]) fail('старый выбор закрыт, а открылся', s.id); }
{ const q = await start({ own: ids, built: [ids[5]], pick: ids[5] }); same(await open(q), [ids[0], ids[1], ids[5], ids[6]], 'собранное раньше остаётся открытым'); s = await state(q); if (s.id !== ids[5]) fail('выбор потерян', s.id); }
{ const q = await start({ own: ids, built: [], pick: ids[5], cur: { [ids[5]]: { done: ['x'] } } }); same(await open(q), [ids[0], ids[1], ids[5]], 'начатая сборка остаётся открытой'); s = await state(q); if (s.id !== ids[5]) fail('начатая сборка потеряна', s.id); }
console.log('проблем', bad); await b.close(); process.exit(bad ? 1 : 0);
