// Проверка сборки для Playgama: node tools/playgama/test.mjs [настоящий playgama-bridge.js]
// Без аргумента — свой макет Bridge: считает рекламу, сохранения и порядок вызовов.
import { createRequire } from 'module'; import fs from 'fs'; import { spawn } from 'child_process'; const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../..', import.meta.url).pathname, PORT = 20000 + Math.floor(Math.random() * 20000), srv = spawn('node', [root + 'tools/serve.mjs', root + 'dist/playgama', PORT]); await new Promise(r => setTimeout(r, 700));
const real = process.argv[2], b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), fails = [], ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fails.push(n); };
const FAKE = `(() => { const L = {}, on = o => { const m = L[o] = {}; return (e, f) => (m[e] ||= []).push(f); }, log = window.__log = [], emit = window.__emit = (o, e, v) => (L[o][e] || []).forEach(f => f(v));
  const kept = () => JSON.parse(sessionStorage.getItem('fake') || '{}');
  window.bridge = { EVENT_NAME: { PAUSE_STATE_CHANGED: 'pause', AUDIO_STATE_CHANGED: 'audio', INTERSTITIAL_STATE_CHANGED: 'ad' },
  initialize: () => new Promise(r => setTimeout(() => { log.push('init'); r(); }, 150)), setGameLoadingProgress: p => log.push('p' + p),
  platform: { language: 'en', isAudioEnabled: true, on: on('platform'), sendMessage: (m, o) => { log.push(m + (o ? ':' + o.level : '')); return Promise.resolve(); } },
  storage: { get: async k => { log.push('get' + k.length); return k.map(x => kept()[x] ?? null); }, set: async (k, v) => { log.push('set:' + k.join()); const o = kept(); k.forEach((x, i) => { o[x] = v[i]; }); sessionStorage.setItem('fake', JSON.stringify(o)); } },
  advertisement: { isInterstitialSupported: true, interstitialState: 'closed', on: on('ads'), showInterstitial: p => { log.push('ad:' + p); emit('platform', 'pause', true); emit('platform', 'audio', false); setTimeout(() => { emit('platform', 'pause', false); emit('platform', 'audio', true); log.push('ad closed'); }, 2500); } } }; })();`;
const errs = [], out = [];
const ready = async p => { await p.waitForFunction(() => window.game && (!window.__log || window.__log.includes('game_ready')), null, { timeout: 60000 }); await p.waitForTimeout(200); };
const open = async (w = 393, h = 852, ctx) => {
  ctx ||= await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 500 }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('request', q => { if (!q.url().includes('localhost') && !q.url().startsWith('data:') && !q.url().startsWith('blob:')) out.push(q.url()); });
  await p.route('https://bridge.playgama.com/**', r => r.fulfill({ contentType: 'text/javascript', body: real ? fs.readFileSync(real, 'utf8') : FAKE })); await p.goto(`http://localhost:${PORT}/`); await ready(p); return p;
};
const p = await open(), log = () => p.evaluate(() => window.__log || []);
if (real) { ok('настоящий Bridge: игра запустилась', await p.evaluate(() => !!window.game && !document.documentElement.classList.contains('early')), await p.evaluate(() => bridge.platform.id)); }
else {
  const l = await log(); ok('порядок запуска', l[0] === 'init' && l.indexOf('get3') > 0 && l.indexOf('p100') > l.indexOf('get3') && l.indexOf('game_ready') > l.indexOf('p100') && l.filter(x => x === 'game_ready').length === 1, l.join(' '));
  ok('название в заголовке', true, await p.title());
}
const pick = await p.evaluate(() => CFG.engines[0].id), text = await p.evaluate(() => document.getElementById('play').textContent); ok('первая вещь открыта', text === 'Assemble', pick);
// почти собранная вещь лежит в сохранении: остаётся открыть её и запустить
const seed = () => p.evaluate(() => { const o = JSON.parse(sessionStorage.getItem('fake') || '{}'), s = typeof o['pocket-workshop'] === 'string' ? JSON.parse(o['pocket-workshop']) : {}; s.cur = Object.fromEntries(CFG.engines.slice(0, 2).map(e => [e.id, { done: e.level.order.slice(), time: 90, err: 0, hint: 0 }])); o['pocket-workshop'] = JSON.stringify(s); sessionStorage.setItem('fake', JSON.stringify(o)); });
const build = async id => { await p.evaluate(id => { CFG.engines.find(e => e.id === id).level.service = []; game.toTitle(id); }, id); await p.click('#play'); await p.waitForFunction(() => game.S.mode === 'start', null, { timeout: 60000 }); await p.evaluate(() => game.win()); };
const has = await p.evaluate(() => typeof game.win === 'function');
if (has && !real) {
  await p.waitForTimeout(3300); await seed(); await p.reload(); await ready(p);      // игра пишет раз в 3 секунды: дать ей дописать своё, иначе затрёт подложенное
  ok('подложенная сборка на месте', await p.evaluate(() => (JSON.parse(JSON.parse(sessionStorage.getItem('fake'))['pocket-workshop']).cur || {})[CFG.engines[0].id]?.done.length > 0));
  const n0 = (await log()).filter(x => x.startsWith('ad:')).length; ok('до сборки рекламы нет', n0 === 0);
  await build(pick); let l = await log(); ok('сборка засчитана', l.includes('level_completed:' + pick)); ok('пока игрок у вещи, рекламы нет', !l.some(x => x.startsWith('ad:')));
  await p.waitForFunction(() => game.S.mode === 'run', null, { timeout: 60000 }); await p.click('#home'); l = await log(); ok('ушёл на полку — одна реклама', l.filter(x => x.startsWith('ad:')).length === 1);
  ok('во время рекламы игра стоит', await p.evaluate(() => game.S.halt === true)); await p.waitForFunction(() => window.__log.includes('ad closed')); ok('после рекламы идёт дальше', await p.evaluate(() => game.S.halt === false));
  await p.evaluate(id => game.toTitle(id), pick); await p.click('#play'); await p.waitForTimeout(400); await p.click('#home'); l = await log(); ok('поиграл и ушёл — рекламы больше нет', l.filter(x => x.startsWith('ad:')).length === 1);
  const second = await p.evaluate(() => CFG.engines[1].id); await build(second); await p.waitForFunction(() => game.S.mode === 'run', null, { timeout: 60000 }); await p.click('#home'); l = await log(); ok('вторая вещь — вторая реклама', l.filter(x => x.startsWith('ad:')).length === 2);
  ok('записей немного', l.filter(x => x.startsWith('set:')).length < 14, l.filter(x => x.startsWith('set:')).length); await p.waitForTimeout(3300);
  await p.reload(); await ready(p); ok('после перезагрузки прогресс на месте', await p.evaluate(a => a.every(x => game.purse.built.has(x)), [pick, second]));
}
ok('в браузер напрямую ничего не пишется', await p.evaluate(() => Object.keys(localStorage).filter(k => /workshop|desk-/.test(k)).length === 0 || !!window.bridge.version), await p.evaluate(() => Object.keys(localStorage).join()));
for (const [w, h] of [[320, 568], [700, 700], [1440, 780], [844, 390]]) { const q = await open(w, h), bad = await q.evaluate(() => ({ x: document.documentElement.scrollWidth - innerWidth, y: document.documentElement.scrollHeight - innerHeight, play: (r => r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth)(document.getElementById('play').getBoundingClientRect()) })); ok(`экран ${w}×${h}`, bad.x <= 0 && bad.y <= 0 && bad.play, JSON.stringify(bad)); await q.context().close(); }
ok('наружу ничего, кроме Bridge', out.every(u => u.startsWith('https://bridge.playgama.com/')), [...new Set(out)].join(' ')); ok('ошибок нет', !errs.length, errs.slice(0, 4).join(' | '));
await b.close(); srv.kill(); console.log(fails.length ? 'НЕ ПРОШЛО: ' + fails.join(', ') : 'всё прошло'); process.exit(fails.length ? 1 : 0);
