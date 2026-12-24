// Звуки записаны в ElevenLabs (папка sfx), проигрываются через WebAudio.
let ctx, out, names = [], muted = false, still = false, held = false; const buf = {}, loops = {};
export const wanted = list => { names = [...new Set([...names, ...list])]; if (ctx) load(); };
const load = () => { for (const n of names) if (!(n in buf)) { buf[n] = null; fetch(new URL(`../sfx/${n}.mp3`, import.meta.url)).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).then(b => { buf[n] = b; }).catch(e => { delete buf[n]; heard.lost.push(n); }); } };
export const heard = { count: {}, lost: [], buf };                        // что звучало: для проверки
export function initAudio() {
  if (ctx) { if (ctx.state !== 'running' && !held) ctx.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ctx = new A(); out = ctx.createGain(); out.gain.value = muted || still ? 0 : .9;
  const c = ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination); wake(); load();
}
export function play(n, vol = 1, rate = 1, delay = 0, exact = false) {
  heard.count[n] = (heard.count[n] || 0) + 1; if (!ctx || !buf[n]) return; const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buf[n]; s.playbackRate.value = exact ? rate : rate * (.97 + Math.random() * .06); g.gain.value = vol; s.connect(g); g.connect(out); s.start(ctx.currentTime + delay);
}
// Непрерывный звук: громкость и высоту можно менять на ходу, при нуле он затихает
export function loop(n, vol = 0, rate = 1, song) {      // song — { at, len }: музыка стартует с нужной секунды, петля точно в целое число тактов
  const l = loops[n];
  if (vol <= .004) { if (l) { l.g.gain.setTargetAtTime(0, ctx.currentTime, .035); l.s.stop(ctx.currentTime + .2); delete loops[n]; } return; }
  if (l) { l.g.gain.setTargetAtTime(vol, ctx.currentTime, .03); l.s.playbackRate.setTargetAtTime(rate, ctx.currentTime, .04); return; }
  heard.count[n] = (heard.count[n] || 0) + 1; if (!ctx || !buf[n]) return; const s = ctx.createBufferSource(), g = ctx.createGain(), d = buf[n].duration;
  s.buffer = buf[n]; s.loop = true; s.loopStart = song ? .1 : .03; s.loopEnd = song ? .1 + song.len : d - .03; s.playbackRate.value = rate; g.gain.value = 0; g.gain.setTargetAtTime(vol, ctx.currentTime, .02); s.connect(g); g.connect(out); s.start(0, song ? .1 + song.at % song.len : .03 + Math.random() * d * .5); loops[n] = { s, g };
}
export const hush = () => { for (const n of Object.keys(loops)) loop(n); };
const level = () => { if (out) out.gain.setTargetAtTime(muted || still ? 0 : .9, ctx.currentTime, .02); }, wake = () => { if (ctx) document.hidden || held ? ctx.suspend() : ctx.resume(); };
export function setMuted(m) { muted = m; level(); }
export function quiet(on) { still = on; level(); }          // замолчать просит площадка, кнопка игрока при этом не меняется
export function hold(on) { held = on; wake(); }              // пауза: реклама или свёрнутая вкладка
export const isMuted = () => muted;
document.addEventListener('visibilitychange', wake);

// Тактильный отклик. В Safari на iPhone нет вибрации, но щёлкает системный переключатель
const tap = document.createElement('label'); tap.style.display = 'none'; tap.setAttribute('aria-hidden', 'true'); tap.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(tap);
let felt = 0;
export function buzz(ms) { const n = performance.now(); if (n - felt < 24) return; felt = n; try { navigator.vibrate ? navigator.vibrate(ms) : tap.click(); } catch {} }
