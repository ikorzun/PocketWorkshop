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
export const host = {
  get: k => read(kept[k]),
  set(k, v) { kept[k] = JSON.stringify(v); if (kept[k] !== sent[k] && !timer) timer = setTimeout(flush, 3000); },
  tell(what, id) { if (what === 'built') { due = true; say('level_completed', id); flush(); } else { ad(); if (what === 'started') say('level_started', id); else flush(); } },
  watch({ pause, sound }) {
    const on = (name, f) => bridge.platform.on(bridge.EVENT_NAME[name], f), ads = bridge.advertisement; let paused = false;
    on('PAUSE_STATE_CHANGED', v => { paused = v; pause(v); if (v) flush(); }); on('AUDIO_STATE_CHANGED', sound); sound(bridge.platform.isAudioEnabled !== false);
    if (ads.interstitialState === 'opened') { pause(true); const off = s => { if (s !== 'opened' && !paused) pause(false); }; ads.on(bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, off); }
  },
};
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
