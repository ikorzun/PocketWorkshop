// Ракурс игрока. Перед каждым действием вещь поворачивают пальцем как попало; камера не должна крутить её обратно, пока место видно, а сборка обязана дойти до конца.
// node own.mjs outDir мотор w h [сид] [снимки]
import { createRequire } from 'module'; import fs from 'fs'; const { chromium } = createRequire(import.meta.url)('playwright');
const [,, dir, id0, w = 402, h = 763, seed0 = 3, shots = ''] = process.argv; fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const cx = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: true, isMobile: true }), p = await cx.newPage(), cdp = await cx.newCDPSession(p); let bad = 0, n = 0, seed = +seed0;
const fail = (...a) => { bad++; console.log('FAIL', ...a); }, rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
p.on('console', m => m.type() === 'error' && fail('console', m.text().slice(0, 300))); p.on('pageerror', e => fail('page', e.message, e.stack?.split('\n').slice(1, 4).join('|')));
await p.addInitScript(() => { window.__manual = 1; }); await p.goto(`http://localhost:${process.env.PORT}/`); await p.waitForFunction('window.game', null, { timeout: 9000 });
const ev = f => p.evaluate(f), tick = async s => { await p.evaluate(async n => { for (let i = 0; i < n; i++) { game.tick(.033); await null; await null; await null; } }, Math.ceil(s / .033)); };
const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q.x, y: q.y, id: i })) }); let at;
const down = q => send('touchStart', [at = q]), move = q => send('touchMove', [at = q]), up = () => send('touchEnd', []), glide = async (q, k = 6, dt = .04) => { const a = at; for (let i = 1; i <= k; i++) { await move({ x: a.x + (q.x - a.x) * i / k, y: a.y + (q.y - a.y) * i / k }); await tick(dt); } };
const shot = async name => { if (!shots) return; await ev('game.render()'); await p.screenshot({ path: `${dir}/${String(n++).padStart(2, '0')}-${name}.png` }); };
const top = +w > +h ? 12 : 40, side = () => ev('game.dock.col'), st = () => ev('({mode:game.S.mode,busy:game.S.busy,placed:game.LEVEL.order.filter(i=>game.P[i].placed).length})'), angle = () => ev('(()=>{const q=game.stage.turn.quaternion;return[q.x,q.y,q.z,q.w]})()'), apart = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.reduce((s, x, i) => s + x * b[i], 0))));
const same = async (a, what) => { const d = apart(a, await angle()); if (d > .02) fail('камера повернула сама:', what, (d * 57.3).toFixed(0) + '°'); return d < .02; };
// повернуть пальцем: проводим по пустому месту у края, инерцию гасим касанием
async function swing(k = 1) { const x = w * (rnd() < .5 ? .35 : .65), y = h * .22; await down({ x, y: y + 4 }); await ev('game.S.act="orbit"'); await glide({ x: x + (rnd() - .5) * 420 * k, y: y + (rnd() - .5) * 220 * k }, 6, .03); await tick(.3); await up(); await tick(.8); return angle(); }
await ev(`CFG.open=99;game.purse.own.add("${id0}");game.toTitle("${id0}")`); await tick(1); await p.tap('#play'); await tick(5); const stat = { kept: 0, turned: 0, holds: 0, back: 0, spins: 0 }; let step = 0;
for (let guard = 0; guard < 240 && bad < 6; guard++) {
  const s = await st(); step++; await ev('game.render()');      // как в игре: кадр нарисован до того, как она решает, видно ли место
  if (s.mode === 'build') {
    const id = await ev('game.next()'); if (!id || s.busy) { await tick(.3); continue; } await tick(.6); let a = await swing(); if (step % 6 === 1) { await tick(6.5); await same(a, 'пауза перед ' + id); }
    const see = await ev(`game.open(game.P["${id}"].def.view,game.P["${id}"],.34)`), mine = await ev('game.stage.mine'), z = await ev('(game.stage.zoomBy(.9),game.stage.zoom)'), c = await ev(`game.cellPx(game.cellOf("${id}"))`); await down(c); await tick(.1); const col = await side(); await glide(col ? { x: c.x - 40, y: c.y } : { x: c.x, y: c.y - 30 }, 3); await tick(.2);
    if (mine && see) { if (await same(a, 'взял ' + id)) stat.kept++; if (Math.abs(await ev('game.stage.zoom') - z) > .001) fail('масштаб игрока сбросился', id); } else { stat.turned++; await tick(1); a = await angle(); }
    const aim = () => ev(`(()=>{const q=game.slotPx(game.P["${id}"]);return{x:q.x,y:game.fingerFor(q.y,${col ? c.y : c.y - 30})}})()`); await tick(.6); const q0 = await ev(`game.slotPx(game.P["${id}"])`); if (q0.x < 0 || q0.x > w || q0.y < top || q0.y > (col ? h : c.y)) fail('место за краем', id, q0.x | 0, q0.y | 0); if (step % 4 === 0) await shot('drag-' + id);
    for (let i = 0; i < 60 && await ev('!!game.S.drag'); i++) { const t = await aim(); await move({ x: at.x + (t.x - at.x) * .35, y: at.y + (t.y - at.y) * .35 }); await tick(.05); }
    if (await ev('!!game.S.drag')) fail('не встала под пальцем', id); await up(); if (await ev('!game.S.holds&&!game.S.rock&&!game.S.align&&!game.S.turn')) await same(a, 'ставил ' + id); await tick(1); for (let i = 0; i < 10 && (await st()).busy; i++) await tick(.4); const e = await st(); if (e.placed <= s.placed && e.mode === 'build') fail('не встала', id);
  } else if (s.mode === 'holds') {
    await tick(.8); await swing(.8); await ev('window.__h=game.S.holds,0'); let sec = 0;
    while (sec < 60 && await ev('!!game.S.holds&&game.S.holds===window.__h')) {
      const a = await angle(), g = await ev('(()=>{const g=game.group(),q=game.holdPx(g[0]);window.__i=g[0];return{x:q.x,y:q.y,mine:game.stage.mine,left:g.length,all:game.S.holds.items.filter(i=>!i.ok).length}})()'); if (g.left < g.all) stat.back++; if (g.x < 6 || g.x > w - 6 || g.y < top || g.y > h - 10) { await swing(.5); if (sec++ > 20) { fail('точка за краем', g.x | 0, g.y | 0); break; } continue; }
      await down(g); if (!await ev('!!game.S.holds?.act||game.S.act==="hold"')) { fail('точка не нажимается', await ev('game.S.holds?.tool'), g.x | 0, g.y | 0); await up(); break; }
      let z = a; for (let i = 0; i < 80 && await ev('!!game.S.holds&&!window.__i.ok'); i++) { z = await angle(); await tick(.1); sec += .1; } if (await ev('!window.__i.ok')) { fail('не затянулся'); await up(); break; } if (g.mine && apart(a, z) > .02) fail('камера повернула сама: держал точку'); if (g.mine && g.left > 1) await same(a, 'следующая точка'); stat.holds++; if (step % 4 === 0) await shot('hold'); await up(); await tick(.4);
    }
  } else if (['rock', 'align', 'turn', 'start'].includes(s.mode)) {
    await tick(1); const touch = s.mode === 'start' && await ev('!!(game.LEVEL.start.touch||game.LEVEL.start.flick)'); if (touch) { await ev('game.win()'); continue; }
    const a = await swing(.9), q = await ev('(()=>{const g=game.spot();return{x:g.x,y:g.y}})()'); await shot(s.mode); if (!(q.x > 4 && q.x < w - 4 && q.y > top && q.y < h - 10)) fail('крутилка за краем', s.mode, q.x, q.y); await down(q); if (!await ev('["rock","align","turn","spin"].includes(game.S.act)')) { fail('не нажимается', s.mode, q.x | 0, q.y | 0, await ev('game.S.act')); }
    // сначала пальцем туда-сюда, потом просто держим
    const flat = await ev('!!game.S.flat'); for (let i = 0; i < 20 && await ev(`game.S.mode==="${s.mode}"`); i++) { const t = i * .3; await move({ x: q.x + Math.cos(t) * 40, y: q.y + Math.sin(t) * 40 }); await tick(.05); } await move(q);
    let z = a; for (let i = 0; i < 100 && await ev(`game.S.mode==="${s.mode}"&&!(game.S.align?.over||game.S.turn?.over||game.S.rock?.over)`); i++) { z = await angle(); await tick(.15); } if (apart(a, z) > .02) fail('камера повернула сама:', s.mode + (flat ? ' с ребра' : '')); if (flat) stat.flat = (stat.flat || 0) + 1; stat.spins++; await up(); await tick(1); if ((await st()).mode === s.mode && (await st()).placed === s.placed && await ev('!!(game.S.align||game.S.turn||game.S.rock)')) fail('не докрутилось', s.mode);
  } else if (s.mode === 'won' || s.mode === 'run') { await tick(6); break; } else await tick(.4);
}
const f = await st(); if (f.mode !== 'run') fail('не собрано до конца', JSON.stringify(f)); console.log('ракурс', id0, `${w}×${h}`, JSON.stringify(stat), 'проблем', bad); await b.close(); process.exit(bad ? 1 : 0);
