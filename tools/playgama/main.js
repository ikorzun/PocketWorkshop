// Порядок запуска, который требует Playgama: Bridge, потом сохранения, потом игра и её загрузка, потом game_ready
globalThis.PLAIN = true; globalThis.GAME_VERSION = VERSION;      // версия из package.json: по ней ошибки и плавность разных сборок не смешиваются
try { bridge.gameVersion = GAME_VERSION; } catch {}
const files = FILES;          // список подставляет build.mjs
const step = p => { try { bridge.setGameLoadingProgress(p); } catch {} };
try { await bridge.initialize(); } catch (e) { console.warn(e); }
document.documentElement.classList.remove('early'); step(0);
let n = 0; for (const f of files) { const l = document.createElement('link'); l.rel = f.endsWith('.js') ? 'modulepreload' : 'preload'; if (l.rel === 'preload') { l.as = 'image'; } l.href = f; l.onload = l.onerror = () => step(Math.round(++n / files.length * 90)); document.head.append(l); }
try {
  const { restore, host } = await import('./host.js'); await restore(); if (host.get('pocket-workshop')?.dark) document.documentElement.dataset.theme = 'dark'; await import('./shelf.js'); await import('./game.js'); step(100);
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))); bridge.platform.sendMessage('game_ready');
} catch (e) {
  const $ = id => document.getElementById(id), b = $('play').cloneNode(); console.error(e);
  $('sub').textContent = 'Some parts did not load. Check your connection'; b.textContent = 'Try Again'; b.addEventListener('click', () => location.reload()); $('play').replaceWith(b); $('begin').hidden = false;
}
