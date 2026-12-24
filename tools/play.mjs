// Полное прохождение мотора настоящими касаниями одного пальца.
// node play.mjs outDir мотор w h [all|none|префикс,префикс] [dpr] [страница]
import { createRequire } from 'module'; import fs from 'fs'; const { chromium } = createRequire(import.meta.url)('playwright');
const [,, dir, id0, w, h, shots = 'all', dpr = 1, page = ''] = process.argv; fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const cx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr, hasTouch: true, isMobile: !process.env.MOUSE, locale: 'ru-RU' }), p = await cx.newPage(), cdp = await cx.newCDPSession(p); let bad = 0;
const fail = (...a) => { bad++; console.log('FAIL', ...a); };
p.on('console', m => m.type() === 'error' && fail('console', m.text().slice(0, 300))); p.on('pageerror', e => fail('page', e.message, e.stack?.split('\n').slice(1, 4).join('|')));
await p.addInitScript(() => { window.__manual = 1; }); await p.goto(`http://localhost:${process.env.PORT || 8123}/` + page); await p.waitForFunction('window.game', { timeout: 40000 });
const ev = f => p.evaluate(f), tick = async s => { await p.evaluate(async n => { for (let i = 0; i < n; i++) { game.tick(.033); await null; await null; await null; } }, Math.ceil(s / .033)); };
let n = 0; const shot = async name => { if (shots === 'none' || (shots !== 'all' && !shots.split(',').some(s => name.startsWith(s)))) return; await ev('game.render()'); await p.screenshot({ path: `${dir}/${String(n++).padStart(2, '0')}-${name}.png` }); };
const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q.x, y: q.y, id: q.id ?? i })) });
const F = { at: null, down: q => send('touchStart', [F.at = q]), move: q => send('touchMove', [F.at = q]), up: () => send('touchEnd', []), async glide(q, steps = 6, dt = .05) { const a = F.at; for (let i = 1; i <= steps; i++) { await F.move({ x: a.x + (q.x - a.x) * i / steps, y: a.y + (q.y - a.y) * i / steps }); await tick(dt); } } };
// MOUSE=1 — всё мышью, как на компьютере: деталь бросают на силуэт неточно и сразу отпускают
if (process.env.MOUSE) Object.assign(F, { down: async q => { F.at = q; await p.mouse.move(q.x, q.y); await p.mouse.down(); }, move: q => p.mouse.move((F.at = q).x, q.y), up: () => p.mouse.up() }); let seed = 7, least = 1e9, most = 1, away = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const ghost = id => ev(`(()=>{const p=game.P["${id}"],q=[0,1,2,3,4,5,6,7].map(i=>game.stage.px(game.local(game.V(p.box[i&1?'max':'min'].x,p.box[i&2?'max':'min'].y,p.box[i&4?'max':'min'].z).applyQuaternion(p.q).add(p.home)))),X=q.map(a=>a.x),Y=q.map(a=>a.y);return{x0:Math.min(...X),x1:Math.max(...X),y0:Math.min(...Y),y1:Math.max(...Y),dock:game.dock.y}})()`);
const st = () => ev('({mode:game.S.mode,err:game.S.err,placed:game.LEVEL.order.filter(i=>game.P[i].placed).length,service:game.S.service,busy:game.S.busy,hint:game.S.hint})');
const cell = id => ev(`game.cellPx(game.cellOf("${id}"))`), hubPx = (o, ax = '[0,0,1]') => ev(`(()=>{const {V,local,stage,engine}=game,h=${o},q=stage.px(local(V(...h)));q.s=Math.sign(V(...${ax}).transformDirection(engine.matrixWorld).z)||1;return q})()`);
// CHAIN=1 — по-честному, без открытия всей полки, и в конце переход к следующей вещи
if (id0) await ev(`${process.env.CHAIN ? "" : "CFG.open=99;"}game.purse.own.add("${id0}");game.toTitle("${id0}")`); const total = await ev('game.LEVEL.order.length');
await tick(2); await shot('title'); await p.tap('#play'); await tick(1.4); await shot('explode'); await tick(3.4); await shot('build0');
// ошибка: деталь не по порядку; касание без движения — только имя
const wrong = await ev('game.S.cells.map(c=>c.id).find(i=>game.P[i].def.needs.length)'); let c = await cell(wrong); await F.down(c); await tick(.05); await F.up(); await tick(.3); await shot('tapname'); if ((await st()).err) fail('касание засчитано ошибкой');
await F.down(c); await F.glide({ x: c.x, y: c.y - 40 }, 3); await shot('refuse'); await F.up(); if ((await st()).err !== 1) fail('ошибка не засчитана', JSON.stringify(await st()));
// вращение: сверху, снизу, с инерцией, возврат двойным касанием
const mid = { x: w / 2, y: h * .3 }, view = () => ev('({az:game.stage.view.az,el:game.stage.view.el})'); let v0 = await view();
await F.down(mid); await F.glide({ x: mid.x + 90, y: mid.y + 260 }, 8, .02); await shot('orbit-top'); let v1 = await view(); if (v1.el < v0.el + .5) fail('не крутится вверх', v0, v1); await F.up(); await tick(.5); const v2 = await view(); if (Math.abs(v2.az - v1.az) < .02) fail('нет инерции');
for (let i = 0; i < 2; i++) { await F.down(mid); await F.up(); } await tick(1.5); v1 = await view(); if (Math.abs(v1.el - v0.el) > .1) fail('двойное касание не вернуло ракурс', v0, v1);
// сначала бросаем деталь в стороне от места: она обязана вернуться в лоток. Потом рядом, с промахом до пятой части силуэта: обязана встать
async function aside(id, s, g, a, hand) {
  const box = { x: (g.x0 + g.x1) / 2, y: (g.y0 + g.y1) / 2, s: Math.min(g.x1 - g.x0, g.y1 - g.y0) }, way = await ev(`(()=>{const p=game.P["${id}"],a=game.stage.px(game.local(p.mid(0))),b=game.slotPx(p),l=Math.hypot(a.x-b.x,a.y-b.y);return{x:b.x,y:b.y,l,nx:l>8?(b.y-a.y)/l:1,ny:l>8?(a.x-b.x)/l:0,twin:!!p.def.twin,path:p.us.map(u=>{const q=game.stage.px(game.local(p.mid(u)));return{x:q.x,y:q.y}})}})()`);
  if (way.twin) return { box, way }; const off = Math.max(100, box.s * .6), at = [1, -1].map(k => ({ x: way.x + way.nx * off * k, y: way.y + way.ny * off * k })).filter(q => way.path.every((b, i) => { const a = way.path[i - 1] || b, X = b.x - a.x, Y = b.y - a.y, k = Math.min(1, Math.max(0, ((q.x - a.x) * X + (q.y - a.y) * Y) / (X * X + Y * Y || 1))); return Math.hypot(q.x - a.x - X * k, q.y - a.y - Y * k) > off * .9; })).find(q => q.x > 10 && q.x < w - 10 && q.y > 50 && q.y < g.dock - 20);
  if (at) { away++; await F.glide(hand(at), 6, .035); await tick(.2); await F.up(); await tick(1); const e = await st(); if (e.placed > s.placed || e.busy || e.mode !== 'build') { fail('притянулась издалека', id, off | 0); return null; } const c = await cell(id); await F.down(c); await F.glide({ x: c.x, y: c.y - (process.env.MOUSE ? 60 : 30) }, 3, .05); await tick(.4); }
  return { box, way };
}
let sec = 0, twist = 0; const t0 = await ev('game.S.time');
for (let guard = 0; guard < 220 && bad < 5; guard++) {
  const s = await st();
  if (s.mode === 'build') {
    const id = await ev('game.next()'); if (!id || s.busy) { await tick(.3); continue; }
    await tick(1); await shot('step-' + id); const a = await cell(id), sp = await ev(`game.slotPx(game.P["${id}"])`); if (sp.x < 0 || sp.x > w || sp.y < 60 || sp.y > a.y - 30) fail('место вне видимой зоны', id, sp.x | 0, sp.y | 0);
    if (process.env.MOUSE) {
      let g = await ghost(id); if (g.x0 < -2 || g.x1 > w + 2 || g.y0 < 30 || g.y1 > Math.max(g.dock + 24, sp.y)) fail('силуэт не помещается', id, JSON.stringify(g)); least = Math.min(least, Math.max(g.x1 - g.x0, g.y1 - g.y0));
      await F.down(a); await F.glide({ x: a.x, y: a.y - 60 }, 3, .05); await tick(.35); g = await ghost(id); const k = await ev('(()=>{const d=game.S.drag;return d&&!d.snap?game.P[d.id].obj.scale.x*game.stage.ppuAt(game.local(d.pos).z)/game.stage.ppuAt(game.local(game.P[d.id].home.clone().add(game.P[d.id].m)).z):1})()'); most = Math.max(most, k, 1 / k); if (Math.abs(k - 1) > .12) fail('в руке не того размера', id, k.toFixed(2));
      const r = await aside(id, s, g, a, q => q); if (!r) continue; const { box, way } = r;
      const m = Math.max(8, box.s * .2), t = rnd() * 6.283; await F.glide({ x: way.x + Math.cos(t) * m, y: way.y + Math.sin(t) * m }, 6, .035); await shot('drag-' + id); await F.up(); await tick(1.1); await shot('done-' + id);
      for (let i = 0; i < 8 && (await st()).busy; i++) await tick(.4); const e = await st(); if (e.placed <= s.placed && e.mode !== 'holds') fail('не притянулась', id, JSON.stringify(e)); continue;
    }
    await F.down(a); await tick(.1); await F.glide({ x: a.x, y: a.y - 30 }, 3); await tick(.4);
    { const lift = await ev(`(y0=>[0,${h}].map(y=>game.fingerFor(y,y0)))(${a.y - 30})`), r = await aside(id, s, await ghost(id), a, q => ({ x: q.x, y: lift[0] + (lift[1] - lift[0]) * q.y / h })); if (!r) continue;
      if (guard % 2) { const m = Math.max(8, r.box.s * .2), t = rnd() * 6.283, q = { x: r.way.x + Math.cos(t) * m, y: r.way.y + Math.sin(t) * m }; await F.glide({ x: q.x, y: await ev(`game.fingerFor(${q.y},${a.y - 30})`) }, 6, .035); await F.up(); await tick(1.1); for (let i = 0; i < 8 && (await st()).busy; i++) await tick(.4); const e = await st(); if (e.placed <= s.placed && e.mode !== 'holds') fail('не притянулась под пальцем', id, JSON.stringify(e)); continue; } }
    const aim = () => ev(`(()=>{const q=game.slotPx(game.P["${id}"]);return{x:q.x,y:game.fingerFor(q.y,${a.y - 30})}})()`); let t = await aim(); const from = F.at;
    await F.glide({ x: from.x + (t.x - from.x) * .45, y: from.y + (t.y - from.y) * .45 }, 4); await shot('drag-' + id); let caught = false;
    for (let i = 0; i < 50 && await ev('!!game.S.drag'); i++) { t = await aim(); const q = F.at; await F.move({ x: q.x + (t.x - q.x) * .3, y: q.y + (t.y - q.y) * .3 }); await tick(.05); if (!caught && await ev('game.S.drag?.snap')) { caught = true; await tick(.12); await shot('rail-' + id); } }
    if (await ev('!!game.S.drag')) fail('не защёлкнулась под пальцем', id, JSON.stringify(await ev('({u:game.S.drag.u,n:game.S.drag.n,snap:game.S.drag.snap,slot:game.S.drag.slot.id})'))); await F.up(); await tick(1.1); await shot('done-' + id); for (let i = 0; i < 8 && (await st()).busy; i++) await tick(.4); const e = await st(); if (e.placed <= s.placed && e.mode !== 'holds') fail('не встала', id, JSON.stringify(e));
  } else if (s.mode === 'holds') {
    await tick(1.2); const q = await ev('game.S.holds&&game.group()[0]&&game.holdPx(game.group()[0])'), tool = await ev('game.S.holds?.tool'), tag = tool + s.placed; if (!q) continue; if (q.x < 20 || q.x > w - 20 || q.y < 90 || q.y > h - 24) fail('точка у края', tag, q.x | 0, q.y | 0);
    await ev('window.__h=game.S.holds,0'); const round = tool === 'hand' && twist++ % 2 === 0; await F.down(round ? { x: q.x + 45, y: q.y } : q); await tick(.3); await shot('hold-' + tag); let k = 0, a = 0; sec = 0;
    while (sec < 40 && await ev('!!game.S.holds&&game.S.holds===window.__h')) { if (round) { a += .5; await F.move({ x: q.x + Math.cos(a) * 45, y: q.y + Math.sin(a) * 45 }); await tick(.05); sec += .05; } else { await tick(.3); sec += .3; } if (++k === (round ? 9 : 4)) await shot('mid-' + tag); }
    if (sec >= 40) fail('прижатие не прошло все точки', tag); else console.log(' ', tag, round ? 'рукой по кругу' : 'держал', sec.toFixed(1), 'с'); await F.up(); await tick(.5);
  } else if (s.mode === 'rock') {
    await tick(1); const tag = 'rock' + s.placed; await shot(tag); const q = await ev('(()=>{const g=game.spot();return{x:g.x,y:g.y}})()'), up = s.placed % 2; if (q.x < 40 || q.x > w - 40 || q.y < 90 || q.y > h - 60) fail('качать неудобно', tag, q.x | 0, q.y | 0); await F.down(q); let i = 0;
    for (; i < 60 && await ev('game.S.mode==="rock"&&!!game.S.rock'); i++) { const d = (i % 8 < 4 ? 1 : -1) * 34 * ((i % 4) + 1) / 4; await F.move(up ? { x: q.x, y: q.y + d } : { x: q.x + d, y: q.y }); await tick(.05); if (i === 6) await shot('mid-' + tag); } await F.up(); await tick(.6); if (await ev('!!game.S.rock')) fail('не укачалась на место', tag); else console.log(' ', tag, 'качал', i, 'движений');
  } else if (s.mode === 'align') {
    await tick(1); const tag = 'align' + s.placed; await shot(tag); let k = 0; const hub = await hubPx('game.S.align.hub.toArray()', JSON.stringify(await ev('game.S.align.ax.toArray()'))), r = await ev('(game.S.align.a.guide||[0,0,1.1])[2]*game.stage.ppu'); 
    for (let a = 2.4; a > -5 && await ev('game.S.mode==="align"&&game.S.align&&!game.S.align.over'); a -= .05) { const q = { x: hub.x + Math.cos(a) * r, y: hub.y - Math.sin(a) * hub.s * r }; await (k++ ? F.move(q) : F.down(q)); await tick(.033); } await F.up(); await tick(1.4);
    if (await ev('game.S.mode==="align"')) fail('метки не сошлись', tag);
  } else if (s.mode === 'turn') {
    await tick(1); if (!await ev('game.S.turn')) continue; const tag = 'turn' + s.placed; await shot(tag); const q = await hubPx('game.S.turn.hub.toArray()', JSON.stringify(await ev('game.S.turn.ax.toArray()'))), key = await ev('game.S.turn.t.key||""'), dir = await ev('game.S.turn.t.dir||1'); let a = 0; const r = key ? 62 : 95;
    await F.down({ x: q.x + r, y: q.y }); for (let i = 0; i < 400 && await ev('!!game.S.turn'); i++) { if (key && await ev(`!!game.S.turn?.on`)) { await tick(.2); continue; } a += .16 * dir * q.s; await F.move({ x: q.x + Math.cos(a) * r, y: q.y - Math.sin(a) * r }); await tick(.033); if (i === 20) await shot('mid-' + tag); } await F.up(); if (await ev('!!game.S.turn')) fail('не провернулся', tag, JSON.stringify(await ev('({sum:game.S.turn.sum,th:game.sim.th})'))); await tick(.5);
  } else if (s.mode === 'start') {
    await tick(1.2); await shot('start'); const L = await ev('({hub:game.LEVEL.start.hub,r:game.LEVEL.start.r,flick:!!game.LEVEL.start.flick,dir:game.LEVEL.start.dir||1})'), q = await hubPx(JSON.stringify(L.hub)), r = L.r * .7 * await ev('game.stage.ppu');
    if (await ev('!!game.LEVEL.start.touch')) for (let i = 0; i < 12 && (await st()).mode === 'start'; i++) { const a = await ev('(()=>{const q=game.stage.px(game.local(game.V(...game.sim.aim())));return{x:q.x,y:q.y}})()'); await F.down(a); await tick(.4); if (i === 2) await shot('type'); await F.up(); await tick(.35); }
    else if (L.flick) for (let i = 0; i < 6 && (await st()).mode === 'start'; i++) { let a = 2; await F.down({ x: q.x + Math.cos(a) * r, y: q.y - Math.sin(a) * r }); for (let k = 0; k < 6; k++) { a += .22; await F.move({ x: q.x + Math.cos(a) * r, y: q.y - Math.sin(a) * r }); await p.waitForTimeout(12); await tick(.033); } await F.up(); await tick(.25); await shot('flick' + i); await tick(1); }
    else { let a = 0; await F.down({ x: q.x + r, y: q.y }); for (let i = 0; i < 260 && (await st()).mode === 'start'; i++) { a += .3 * L.dir; await F.move({ x: q.x + Math.cos(a) * r, y: q.y - Math.sin(a) * r }); await tick(.033); if (i === 12) await shot('spin'); } await F.up(); }
  } else if (s.mode === 'won') {
    const time = await ev('game.S.time'); await tick(1); await shot('won'); await tick(5); await shot('run'); console.log('итог', JSON.stringify(await st()), 'деталей', total, 'время', (time - t0).toFixed(0), 'с;', await p.textContent('#score'), '|', await p.textContent('#earn'), '|', await p.textContent('#home'));
    if (process.env.CHAIN) { await p.tap('#home'); await tick(1.5); await shot('next'); const r = await ev('({now:game.E.id,want:CFG.engines[CFG.engines.findIndex(e=>e.id==="'+id0+'")+1].id,play:document.getElementById("play").textContent,open:[...document.querySelectorAll("#bays button:not(.locked)")].map(b=>b.dataset.id)})'); if (r.now !== r.want || r.play !== 'Assemble') fail('следующая не открылась'); console.log('цепочка', JSON.stringify(r), 'проблем', bad); await b.close(); process.exit(bad ? 1 : 0); }
    const x = await p.$('#controls input[switch]'); if (x) { await ev('document.querySelector("#controls input[switch]").click()'); await tick(1.5); await shot('xray'); }
    const g = await p.locator('#sheet .grabber').boundingBox(); await p.touchscreen.tap(g.x + g.width / 2, g.y + 10); await p.waitForTimeout(500); await tick(1); await shot('folded'); await p.tap('#more'); await p.waitForTimeout(450); await shot('menu'); await p.tap('#restart'); await p.waitForTimeout(450); await shot('ask'); await p.tap('#askYes'); await tick(5); await shot('again'); break; }
  else await tick(.4);
}
const f = await st(), snd = await ev('({c:game.heard.count,lost:game.heard.lost,buf:Object.entries(game.heard.buf).filter(([k,v])=>!v).map(([k])=>k)})'); if (snd.lost.length) fail('звук не загрузился', snd.lost.join());
console.log('звуки', Object.entries(snd.c).map(([k, v]) => k + v).join(' '), '| не раскодированы:', snd.buf.join() || 'нет'); if (process.env.MOUSE) console.log('самый мелкий силуэт', least | 0, 'px; размер в руке расходится не больше чем в', most.toFixed(3)); console.log('бросков в стороне', away); console.log('финал', id0, `${w}×${h}`, JSON.stringify(f), 'проблем', bad); await b.close(); process.exit(bad || f.mode !== 'build' || f.placed ? 1 : 0);
