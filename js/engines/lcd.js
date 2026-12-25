// Экран электронных часов: сегменты рисуются многоугольниками на прозрачном холсте. Размеры в миллиметрах экрана.
export const W = 21.6, H = 11.6, S = 30;
// отрезки знака: узлы (0..1, 0..2), семь обычных и ещё семь внутренних для букв
const L = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, 1, 1], i: [.5, 0, .5, 1], l: [.5, 1, .5, 2], h: [0, 0, .5, 1], k: [1, 0, .5, 1], m: [.5, 1, 1, 2], n: [.5, 1, 0, 2] };
const DIG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', C: 'adef', A: 'abcefg', S: 'acdfg', I: 'bc', o: 'cdeg', H: 'bcefg', E: 'adefg', L: 'def', '-': 'g', ' ': '' };
const LET = { S: 'acdfg', U: 'bcdef', M: 'bcefhk', O: 'abcdef', T: 'ail', W: 'bcefmn', E: 'adefg', H: 'bcefg', F: 'aefg', R: 'abefgm', A: 'abcefg', L: 'def', ' ': '' };
const BIG = [.75, 4.42, 9.1, 12.75], FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif';
export function draw(g, s) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W * S, H * S); if (s.off) return; g.setTransform(S, 0, 0, S, 0, 0); g.fillStyle = g.strokeStyle = '#10171a';
  const ink = on => { g.globalAlpha = s.all || on ? .93 : .035; };
  const bar = (x, y, w, h, t, q) => {      // отрезок с острыми концами и зазором у стыка
    const a = [x + q[0] * w, y + q[1] * h / 2], b = [x + q[2] * w, y + q[3] * h / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-u[1] * t / 2, u[0] * t / 2], p = (d, k) => [a[0] + u[0] * d + n[0] * k, a[1] + u[1] * d + n[1] * k], z = t * .11, e = z + t / 2;
    g.beginPath(); [p(z, 0), p(e, 1), p(l - e, 1), p(l - z, 0), p(l - e, -1), p(e, -1)].forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](...v)); g.fill();
  };
  const sign = (c, x, y, w, h, t, map, all) => { g.save(); g.transform(1, 0, -.06, 1, .06 * (y + h), 0); for (const k of all) { ink((map[c] || '').includes(k)); bar(x, y, w, h, t, L[k]); } g.restore(); };
  BIG.forEach((x, i) => sign(s.main[i], x, 4.75, 2.6, 5.95, .72, DIG, 'abcdefg')); [16.55, 18.9].forEach((x, i) => sign(s.sec[i], x, 6.5, 1.62, 4.25, .54, DIG, 'abcdefg'));
  ink(s.colon); for (const y of [6.5, 8.9]) { g.beginPath(); g.arc(8.2 - (y - 7) * .06, y, .42, 0, 7); g.fill(); }
  [8.5, 11.05].forEach((x, i) => sign(s.day[i], x, .95, 1.62, 2.5, .36, LET, 'abcdefgilhkmn')); [16.3, 18.75].forEach((x, i) => sign(s.date[i], x, .95, 1.5, 2.5, .4, DIG, 'abcdefg'));
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `700 1.25px ${FACE}`; ink(s.pm); g.fillText('PM', .75, 3.45); ink(s.h24); g.fillText('24H', 3.05, 3.45); ink(s.lap); g.fillText('LAP', 5.75, 3.45);
  ink(s.signal); g.beginPath(); g.moveTo(1, 2.05); g.quadraticCurveTo(1.35, 1.85, 1.35, 1.35); g.quadraticCurveTo(1.4, .75, 1.95, .75); g.quadraticCurveTo(2.5, .75, 2.55, 1.35); g.quadraticCurveTo(2.55, 1.85, 2.9, 2.05); g.closePath(); g.fill(); g.beginPath(); g.arc(1.95, 2.22, .26, 0, 7); g.fill();
  ink(s.alarm); g.beginPath(); g.arc(5, 1.5, .34, 0, 7); g.fill(); g.lineWidth = .2; for (const r of [.72, 1.1]) for (const a of [0, Math.PI]) { g.beginPath(); g.arc(5, 1.5, r, a - .7, a + .7); g.stroke(); }
}
