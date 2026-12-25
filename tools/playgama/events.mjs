// События для аналитики Playgama: node tools/playgama/events.mjs [вещь] — собирает первую вещь до конца, застревает и бросает вторую, меряет плавность.
// Проверяет сборку в dist/playgama, поэтому сначала build.mjs
import { createRequire } from 'module'; import { spawn } from 'child_process'; const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../..', import.meta.url).pathname, PORT = 20000 + Math.floor(Math.random() * 20000), srv = spawn('node', [root + 'tools/serve.mjs', root + 'dist/playgama', PORT]); await new Promise(r => setTimeout(r, 700));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); };
const FAKE = `(() => { const kept = {}, sent = window.__sent = [], on = {}; window.__emit = (e, v) => on[e]?.(v); window.bridge = { set gameVersion(v) { window.__ver = v + (window.__inited ? ' поздно' : ''); }, EVENT_NAME: { PAUSE_STATE_CHANGED: 'pause', AUDIO_STATE_CHANGED: 'audio', INTERSTITIAL_STATE_CHANGED: 'ad' },
  initialize: async () => { window.__inited = true; }, setGameLoadingProgress() {}, analytics: { send: (n, d) => sent.push([n, d]) }, platform: { language: 'en', isAudioEnabled: true, on: (e, f) => { on[e] = f; }, sendMessage: async (m, o) => { sent.push(['message:' + m, o]); } },
  storage: { get: async k => k.map(x => kept[x] ?? null), set: async (k, v) => k.forEach((x, i) => { kept[x] = v[i]; }) }, advertisement: { isInterstitialSupported: false, interstitialState: 'closed', on() {} } }; })();`;
const open = async manual => { const p = await b.newPage({ viewport: { width: 402, height: 763 } }); if (manual) await p.addInitScript(() => { window.__manual = 1; }); p.on('pageerror', e => ok('ошибка на странице', false, e.message)); await p.route('https://bridge.playgama.com/**', r => r.fulfill({ contentType: 'text/javascript', body: FAKE })); await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction('window.game&&__sent.some(e=>e[0]==="message:game_ready")', null, { timeout: 30000 }); return p; };
const flat = d => Object.values(d).every(v => ['string', 'number', 'boolean'].includes(typeof v) && v === v);

const smooth = (async () => {      // настоящее время: сводка по кадрам приходит через полминуты игры, пауза в неё не входит
  const p = await open(false); await p.waitForTimeout(1500); const n0 = await p.evaluate('__sent.filter(e=>e[0]==="performance_sample").length'); await p.click('#play'); await p.waitForTimeout(6000); await p.evaluate('__emit("pause",true)'); await p.waitForTimeout(3000); await p.evaluate('__emit("pause",false)');
  await p.waitForFunction('__sent.some(e=>e[0]==="performance_sample")', null, { timeout: 45000 }); const d = await p.evaluate('__sent.find(e=>e[0]==="performance_sample")[1]');
  ok('плавность: сводка раз в 30 секунд', n0 === 0 && d.active_ms >= 3e4 && d.active_ms < 33000 && d.window_ms - d.active_ms > 2500 && flat(d), JSON.stringify(d)); ok('пауза не стала зависшим кадром', d.frame_time_max_ms < 2500); await p.close();
})();

const p = await open(true), ev = f => p.evaluate(f), tick = s => p.evaluate(async n => { for (let i = 0; i < n; i++) { game.tick(.033); await null; await null; await null; } }, Math.ceil(s / .033)), sent = async n => (await ev('__sent')).filter(e => !n || e[0] === n);
ok('версия задана до запуска Bridge', /^\d+\.\d+\.\d+$/.test(await ev('__ver')), await ev('__ver'));
const place = async () => { const i = await ev('game.S.cells.findIndex(c=>c.id===game.next())'); if (i >= 0) await ev(`document.querySelectorAll("#dock button")[${i}].dispatchEvent(new MouseEvent("click",{detail:0,bubbles:true}))`); };
if (process.argv[2]) await ev(`CFG.open=99;game.toTitle('${process.argv[2]}')`);
await tick(1); await p.click('#play'); await tick(6);
const first = await ev('game.E.id'), total = await ev('game.LEVEL.order.length+(game.LEVEL.service||[]).length+1');
for (let i = 0; i < 700 && await ev('game.S.mode!=="won"'); i++) { if (await ev('game.S.mode==="build"&&!game.S.busy')) { await place(); await tick(.6); } else { await p.keyboard.down(' '); await tick(.5); if (await ev('game.S.mode==="build"')) await p.keyboard.up(' '); } }
await p.keyboard.up(' '); const steps = (await sent('step_completed')).map(e => e[1]);
ok('первая вещь собрана', await ev('game.S.mode==="won"'), first); ok('каждый шаг отправлен один раз и по порядку', steps.length === total && steps.every((d, i) => d.step_index === i + 1 && d.steps_total === total && d.level_id === first && d.step_id.startsWith(first + '.')) && new Set(steps.map(d => d.step_id)).size === total, steps.map(d => `${d.step_index} ${d.step_id} ${d.seconds}s`).join(', '));
const tut = await sent('tutorial_step'); ok('обучение: четыре приёма по разу', new Set(tut.map(e => e[1].step_id)).size === tut.length && (process.argv[2] || tut.length === 4) && (await sent('tutorial_completed')).length === +(tut.length === 4), tut.map(e => `${e[1].step_index} ${e[1].step_id}`).join(', '));
ok('начало и победа — один раз, через сообщения площадке', (await sent('message:level_started')).length === 1 && (await sent('message:level_completed')).length === 1 && !(await sent('level_started')).length && !(await sent('level_completed')).length); ok('собрал — это не «бросил»', !(await sent('level_failed')).length);

await tick(5); await p.click('#home'); await tick(1); const second = await ev('game.E.id'); await p.click('#play'); await tick(6); await place(); for (let i = 0; i < 40 && await ev('game.S.mode!=="build"||!!game.S.busy'); i++) { await p.keyboard.down(' '); await tick(.5); } await p.keyboard.up(' ');
const at = await ev('game.next()'); await tick(14); await tick(14); const stuck = (await sent('step_stuck')).map(e => e[1]).filter(d => d.step_id === `${second}.${at}`); ok('застрял: одно событие на шаг', second && stuck.length === 1 && stuck[0].step_id === `${second}.${at}` && stuck[0].cause === 'time', JSON.stringify(stuck));
await ev('game.toTitle()'); const quit = await sent('level_failed'); ok('бросил: известно, на каком шаге', quit.length === 1 && quit[0][1].reason === 'left' && quit[0][1].step_id === `${second}.${at}` && quit[0][1].seconds >= 27, JSON.stringify(quit[0]?.[1]));
await tick(1); await ev('game.toTitle()'); ok('на полке уходить не от чего', (await sent('level_failed')).length === 1); const all = (await sent()).filter(e => !e[0].startsWith('message:')); ok('данные плоские', all.every(e => flat(e[1])), [...new Set(all.map(e => e[0]))].join(' '));
await smooth; await b.close(); srv.kill(); console.log(bad ? `НЕ ПРОШЛО: ${bad}` : 'всё прошло'); process.exit(bad ? 1 : 0);
