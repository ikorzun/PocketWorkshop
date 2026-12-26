// Экран драм-машины: 248×60 точек, тёмно-синие по бледной зелени. Буквы 5×7 берём у экранчика клавиатуры и печатаем вдвое крупнее: на телефоне мельче не прочесть.
import { draw as glyphs, S as GS } from './oled.js';
export const W = 248, H = 60, S = 4; const INK = '#1d2a66', PAPER = '#b9d3bf', FONT = new Map();
const pix = c => { let f = FONT.get(c); if (!f) { f = []; const g = { set fillStyle(_) {}, set globalAlpha(_) {}, fillRect(x, y, w) { if (w < GS) f.push([Math.round(x / GS), Math.round(y / GS)]); } }; glyphs(g, [[c, 0, 0]]); FONT.set(c, f); } return f; };
export const wide = (s, k = 2) => s.length * 6 * k - k;
// кисть с точками: line — строка, box — полоска, flip — вывернуть строку светлым по тёмному
export function lcd(g, light, paint) {
  g.globalAlpha = 1; g.fillStyle = light > 0 ? PAPER : '#7f958a'; g.fillRect(0, 0, W * S, H * S); if (light > 0) { const q = g.createRadialGradient(W * S / 2, H * S / 2, 40, W * S / 2, H * S / 2, W * S * .6); q.addColorStop(0, 'rgba(236,250,226,.55)'); q.addColorStop(1, 'rgba(236,250,226,0)'); g.fillStyle = q; g.fillRect(0, 0, W * S, H * S); }
  g.fillStyle = 'rgba(29,42,102,.05)'; for (let x = 0; x < W; x += 2) g.fillRect(x * S, 0, S - 1, H * S); if (!paint) return; g.fillStyle = INK;
  const box = (x, y, w, h) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (x + i >= 0 && x + i < W && y + j >= 0 && y + j < H) g.fillRect((x + i) * S, (y + j) * S, S - .7, S - .7); }, solid = (x, y, w, h) => g.fillRect(x * S, y * S, w * S, h * S);
  paint({ box, solid, line(s, x, y, k = 2, flip) { if (flip) { solid(x - 3, y - 2, wide(s, k) + 6, 7 * k + 4); g.fillStyle = PAPER; } [...s].forEach((c, n) => { for (const [i, j] of pix(c)) box(x + n * 6 * k + i * k, y + j * k, k, k); }); g.fillStyle = INK; } });
}
