// Площадка Playgama: сохранения, реклама, пауза и звук идут через Bridge. Заменяет js/host.js в сборке.
const bridge = globalThis.bridge, KEYS = ['pocket-workshop', 'desk-lock-code', 'desk-curta-tip'];
const kept = {}, sent = {}; let timer = 0, due = false;
const read = v => { if (typeof v !== 'string') return v ?? null; try { return JSON.parse(v); } catch { return null; } };
// Записываем раз в несколько секунд и одним вызовом: только то, что правда изменилось
export function flush() {
  clearTimeout(timer); timer = 0; const keys = KEYS.filter(k => kept[k] !== undefined && kept[k] !== sent[k]); if (!keys.length) return;
  const values = keys.map(k => kept[k]); keys.forEach((k, i) => { sent[k] = values[i]; }); bridge.storage.set(keys, values).catch(() => { for (const k of keys) delete sent[k]; });
}
// Один раз на старте: всё сохранённое одним запросом
export async function restore() { try { const a = await bridge.storage.get(KEYS); KEYS.forEach((k, i) => { const v = read(a?.[i]); if (v != null) kept[k] = sent[k] = JSON.stringify(v); }); } catch {} }
const say = (name, id) => { try { bridge.platform.sendMessage(name, { world: 'workshop', level: id })?.catch?.(() => {}); } catch {} };
// Реклама — ровно одна за собранную вещь и только когда игрок уже уходит от неё сам
const ad = () => { if (!due) return; due = false; try { if (bridge.advertisement.isInterstitialSupported) bridge.advertisement.showInterstitial('build_done'); } catch {} };
/* ---------- события для аналитики ----------
   Начало и конец сборки Bridge записывает сам вместе с level_started и level_completed; здесь только то, чего он не знает.
   Имена постоянные, всё, что меняется, лежит в данных. Проиграть нельзя, поэтому level_failed — бросил недостроенным */
const send = (name, data) => { try { bridge.analytics.send(name, data); } catch {} };
const place = (id, d) => ({ level_id: id, step_id: `${id}.${d.step}`, step_index: d.index, steps_total: d.total, seconds: Math.round(d.seconds), misses: d.misses, helps: d.helps });
const events = {
  step: (id, d) => send('step_completed', place(id, d)),
  stuck: (id, d) => send('step_stuck', { ...place(id, d), action: d.action, cause: d.cause }),
  quit: (id, d) => send('level_failed', { ...place(id, d), reason: d.reason, total_seconds: Math.round(d.all) }),
  learned: (id, d) => { send('tutorial_step', { step_id: d.step, step_index: d.index, level_id: id }); if (d.last) send('tutorial_completed', { level_id: id }); },
};
/* Плавность: примерно раз в 30 секунд игры — одна сводка по кадрам. Полка, пауза, реклама и свёрнутая вкладка не считаются */
let playing = false, halted = false, raf = 0, last = 0, from = 0, active = 0, sec = 0, count = 0, ms = [], fps = [];
const rank = (a, q) => a[Math.max(0, Math.ceil(q * a.length) - 1)], r1 = x => Math.round(x * 10) / 10, over = t => ms.filter(x => x > t).length;
function sample(now) {
  if (active >= 1e4) {
    ms.sort((a, b) => a - b); fps.sort((a, b) => a - b);
    send('performance_sample', { target_fps: 60, window_ms: Math.round(now - from), active_ms: Math.round(active), frame_count: ms.length, fps_avg: r1(ms.length * 1000 / active), fps_p10: r1(rank(fps, .1)),
      frame_time_p50_ms: r1(rank(ms, .5)), frame_time_p95_ms: r1(rank(ms, .95)), frame_time_p99_ms: r1(rank(ms, .99)), frame_time_max_ms: r1(ms[ms.length - 1]),
      frames_over_50ms: over(50), frames_over_100ms: over(100), frames_over_250ms: over(250), frames_over_500ms: over(500), frames_over_1000ms: over(1000), game_version: globalThis.GAME_VERSION });
  }
  from = active = sec = count = 0; ms = []; fps = [];
}
function frame(now) {
  raf = requestAnimationFrame(frame); if (halted || document.hidden) { last = 0; return; }
  if (last) { const d = now - last; if (!from) from = last; ms.push(d); active += d; sec += d; count++; if (sec >= 1000) { fps.push(count * 1000 / sec); sec = count = 0; } if (active >= 3e4) sample(now); }
  last = now;
}
function measure(on) { if (on === playing) return; playing = on; last = 0; if (on) raf = requestAnimationFrame(frame); else { cancelAnimationFrame(raf); sample(performance.now()); } }

export const host = {
  get: k => read(kept[k]),
  set(k, v) { kept[k] = JSON.stringify(v); if (kept[k] !== sent[k] && !timer) timer = setTimeout(flush, 3000); },
  tell(what, id, d) { if (events[what]) return events[what](id, d); if (what !== 'built') measure(what === 'started'); if (what === 'built') { due = true; say('level_completed', id); flush(); } else { ad(); if (what === 'started') say('level_started', id); else flush(); } },
  watch({ pause, sound }) {
    const on = (name, f) => bridge.platform.on(bridge.EVENT_NAME[name], f), ads = bridge.advertisement; let paused = false;
    on('PAUSE_STATE_CHANGED', v => { paused = halted = v; pause(v); if (v) flush(); }); on('AUDIO_STATE_CHANGED', sound); sound(bridge.platform.isAudioEnabled !== false);
    if (ads.interstitialState === 'opened') { pause(true); const off = s => { if (s !== 'opened' && !paused) pause(false); }; ads.on(bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, off); }
  },
};
document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) flush(); });
