// Место следующей детали подсвечено, пока её не взяли; взяли другую — светится её место; вернули — снова прежнее: node outline.mjs
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright'); let bad = 0; const ok = (c, ...a) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', ...a); };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const cx = await b.newContext({ viewport: { width: 402, height: 654 }, hasTouch: true, isMobile: true }), p = await cx.newPage(), cdp = await cx.newCDPSession(p); p.on('pageerror', e => ok(false, 'page', e.message));
await p.addInitScript(() => { window.__manual = 1; }); const ev = f => p.evaluate(f), tick = s => p.evaluate(async n => { for (let i = 0; i < n; i++) { game.tick(.033); await null; await null; await null; } }, Math.ceil(s / .033)), send = (type, q) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ ...q, id: 0 }] : [] });
const lit = () => ev('game.LEVEL.order.filter(i=>game.P[i].ghost.visible).join()'), hint = () => ev('game.S.hint');
async function at(id, part) {
  await p.goto(`http://localhost:${process.env.PORT}/`); await p.waitForFunction('window.game');
  await p.evaluate(([id, part]) => { const o = CFG.engines.find(e => e.id === id).level.order; localStorage.setItem(CFG.key, JSON.stringify({ cur: { [id]: { done: o.slice(0, o.indexOf(part)), time: 60, err: 0, hint: 0 } }, own: CFG.engines.map(e => e.id), built: CFG.engines.map(e => e.id).filter(x => x !== id), coins: 0, at: Date.now(), pick: id })); }, [id, part]);
  await p.reload(); await p.waitForFunction('window.game'); await tick(1); await p.tap('#play'); await tick(5); }
const cell = id => ev(`(()=>{const q=game.cellPx(game.cellOf('${id}'));return{x:q.x,y:q.y}})()`);
await at('cassette', 'halfA'); ok(await lit() === 'halfA', 'пустая сцена: силуэт', await lit()); ok(await ev('!!game.S.guide&&game.S.guide.until>1e8'), 'палец показывает движение, пока деталь не взяли'); ok(await ev('game.stage.bare') === true, 'тени ни под чем нет'); await tick(8); ok(await ev('!!game.S.guide'), 'и не пропадает'); ok(await hint() === 0, 'показ не считается подсказкой');
await at('cassette', 'motor'); ok(await lit() === 'motor', 'светится место мотора', await lit()); ok(!await ev('!!game.S.guide'), 'палец не спешит'); await tick(5); ok(await ev('!!game.S.guide'), 'через 5 с показывает'); ok(await hint() === 0, 'и это не подсказка');
const c = await cell('fly'); await send('touchStart', c); for (let k = 1; k < 7; k++) { await send('touchMove', { x: c.x, y: c.y - 15 * k }); await tick(.05); } ok(await lit() === 'fly', 'взяли маховик — светится его место', await lit()); await send('touchMove', { x: 60, y: c.y - 60 }); await tick(.3); await send('touchEnd'); await tick(1.2); ok(await lit() === 'motor', 'вернули — снова мотор', await lit());
await p.tap('#more'); await p.waitForTimeout(300); await p.tap('#garage'); await tick(1.5); ok(await lit() === '', 'на полке силуэтов нет', await lit());
console.log('проблем', bad); await b.close(); process.exit(bad ? 1 : 0);
