// how=help: вся машина только кнопкой-помощью; how=hold: детали ставит кнопка, а все действия руками — одно неподвижное долгое нажатие
import { createRequire } from 'module'; import fs from 'fs'; const { chromium } = createRequire(import.meta.url)('playwright');
const [,, out, how, id, w, h, ...shots] = process.argv; fs.mkdirSync(out, { recursive: true }); let bad = 0; const fail = (...a) => { bad++; console.log('FAIL', id, how, ...a); };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const cx = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await cx.newPage(), cdp = await cx.newCDPSession(p);
p.on('pageerror', e => fail('page', e.message, e.stack?.split('\n').slice(1, 4).join('|'))); p.on('console', m => m.type() === 'error' && fail('console', m.text().slice(0, 200)));
await p.addInitScript(() => { window.__manual = 1; }); await p.goto(`http://localhost:${process.env.PORT}/`); await p.waitForFunction('window.game');
const ev = f => p.evaluate(f), tick = s => p.evaluate(async n => { for (let i = 0; i < n; i++) { game.tick(.033); await null; await null; await null; } }, Math.ceil(s / .033)), send = (type, q) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ ...q, id: 0 }] : [] });
const st = () => ev('({mode:game.S.mode,placed:game.LEVEL.order.filter(i=>game.P[i].placed).length,busy:!!game.S.busy,sub:document.getElementById("sub").textContent,name:document.getElementById("name").textContent})');
const shot = async n => { await p.waitForTimeout(500); await ev('game.render()'); await p.screenshot({ path: `${out}/${id}-${n}.png` }); };
await ev(`CFG.open=99;game.toTitle("${id}")`); await tick(1.5); await p.tap('#play'); await tick(5);
const seen = {}, lag = {}, box = async () => ev(`(()=>{const e=document.getElementById('help');if(e.hidden)return null;const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return{x,y,r:28,top:document.elementFromPoint(x,y)?.closest('#help')?1:0,out:r.left<8||r.right>innerWidth-8||r.bottom>innerHeight-4,cells:game.S.mode!=='build'?0:game.S.cells.map((c,i)=>game.cellPx(i)).filter(q=>Math.hypot(q.x-x,q.y-y)<58).length,pts:(game.S.holds?game.group().map(game.holdPx):['rock','align','turn','start'].includes(game.S.mode)?[game.spot()]:[]).filter(q=>Math.hypot(q.x-x,q.y-y)<52).length}})()`);
for (let g = 0; g < 260 && bad < 4; g++) {
  const s = await st(); if (s.mode === 'won') break; if (s.busy || !['build', 'holds', 'rock', 'align', 'turn', 'start'].includes(s.mode)) { await tick(.3); continue; }
  await tick(.1); const tag = `${s.mode}${s.placed}`, by = how === 'help' || s.mode === 'build';
  if (by) {
    let t = 0, q = null; while (!(q = await box()) && t < 16) { await tick(.5); t += .5; } const now = await st(); if (now.mode !== s.mode || now.placed !== s.placed) continue; if (!q) { fail('кнопка не появилась', tag); break; }
    lag[s.mode] ??= t; if (!q.top) fail('кнопка закрыта', tag); if (q.out) fail('кнопка у края', tag, JSON.stringify(q)); if (q.cells) fail('кнопка на детали лотка', tag); if (q.pts) fail('кнопка на точке', tag, JSON.stringify(q)); if (shots.includes(tag) || shots.includes(s.mode) && !seen[s.mode]) await shot(tag); seen[s.mode] = 1;
    await p.touchscreen.tap(q.x, q.y); await tick(.1); if (await box()) fail('кнопка не спряталась', tag); if (shots.includes(tag)) { await tick(.6); await shot(tag + '-go'); }
    let k = 0; for (; k < 60; k++) { await tick(.5); const n = await st(); if (n.mode !== s.mode || n.placed !== s.placed || n.name !== s.name) break; } if (k === 60) fail('кнопка не довела до конца', tag, s.name);
  } else {
    await tick(1.4); if ((await st()).mode !== s.mode || await ev('game.S.mode==="turn"&&(!game.S.turn||!!game.S.turn.over)')) { await tick(.3); continue; } const q = await ev('game.S.holds?game.group()[0]&&game.holdPx(game.group()[0]):game.LEVEL.start.touch&&game.S.mode==="start"?(()=>{const q=game.stage.px(game.local(game.V(...game.sim.aim())));return{x:q.x,y:q.y}})():(()=>{const q=game.spot();return{x:q.x,y:q.y}})()'); if (!q) continue;
    if (s.mode !== 'holds' && !(s.mode === 'start' && await ev('!!(game.LEVEL.start.touch||game.LEVEL.start.flick)'))) { if (!/press and hold/i.test(s.sub)) fail('в подсказке нет «Press and hold»', tag, s.sub); if (await ev('document.getElementById("spot").className')) fail('точка не показана', tag); }
    if (q.x < 24 || q.x > w - 24 || q.y < 80 || q.y > h - 24) fail('точка у края', tag, q.x | 0, q.y | 0); if (shots.includes(tag) || shots.includes(s.mode) && !seen[s.mode]) await shot(tag); seen[s.mode] = 1;
    await send('touchStart', q); let k = 0; for (; k < 80; k++) { await tick(.25); if (shots.includes(tag) && k === 2) await shot(tag + '-go'); const n = await st(); if (n.mode !== s.mode || n.placed !== s.placed || n.name !== s.name) break; if (s.mode === 'start' && k % 3 === 2) { await send('touchEnd'); await tick(.2); await send('touchStart', q); } } await send('touchEnd'); lag[tag] = +(k * .25).toFixed(1); if (k === 80) fail('удержание не довело', tag, s.name);
  }
}
const e = await st(); if (e.mode !== 'won') fail('не дошли до конца', JSON.stringify(e)); else if (shots.includes('won')) { await tick(7); await shot('won'); } console.log(id, how, `${w}x${h}`, JSON.stringify(lag), await p.textContent('#score'), 'проблем', bad); await b.close(); process.exit(bad ? 1 : 0);
