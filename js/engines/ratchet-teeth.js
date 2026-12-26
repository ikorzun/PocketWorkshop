// Механизм трещотки в чистых числах, миллиметры, вид сверху (со стороны рычажка): u вправо, v вверх, рукоятка смотрит влево.
// По рис. 4 патента US 6,109,140: колесо 21 с треугольными зубьями, собачка 25 на оси рычажка, шарик 26 с пружиной 27 упирается ей в спину.
const PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
export const N = 36, PITCH = TAU / N, RT = 11.4, RR = 10.3, D = 18.5, PHI = 16 * RAD, BALL = 1.4, BACK = 7.2;      // зубьев, шаг, радиус вершин и впадин; до оси собачки; её поворот в обе стороны; шарик; радиус спины
const mix = (a, b, k) => a + (b - a) * k, sat = x => Math.min(1, Math.max(0, x));
// радиус колеса под углом a: вершина в a = 0, PITCH, …
export const wheelR = a => { const k = Math.abs(a / PITCH - Math.round(a / PITCH)); return mix(RT, RR, sat((k - .06) / .38)); };
export const wheelPts = (d = 0) => { const p = []; for (let i = 0; i < N; i++) for (const k of [-.44, -.06, .06, .44]) { const a = (i + k) * PITCH, r = (Math.abs(k) < .1 ? RT : RR) + d; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
const turn = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const ring = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [Math.cos(a) * r, Math.sin(a) * r]; });
// одна сторона собачки в её осях: от середины вверх и назад. Зубья — отпечаток впадин колеса, когда собачка прижата
const GAP = .05, teeth = (() => { const p = []; for (let a = 3.6 * RAD; a < 19.4 * RAD; a += .4 * RAD) { const r = wheelR(PI - a) + GAP, w = [D - Math.cos(a) * r, Math.sin(a) * r]; p.push(turn(w, PHI)); } return p; })();
const LOBE = 9.1, end = Math.atan2(...teeth.at(-1).slice().reverse()), half = [...ring(D - RT - .25, 0, PHI + 1 * RAD, 8), ...teeth, ...ring(LOBE, end + 1.5 * RAD, end + 14 * RAD, 6), ...ring(BACK, end + 24 * RAD, PI - 34 * RAD, 14)];
const notch = b => { const k = Math.abs(b) / PHI; return k < 1 ? mix(BACK + .1, 5.7, 1 - Math.abs(1 - k) ** 1.15) : mix(5.7, BACK, sat((k - 1) / .95)); };
const back = Array.from({ length: 29 }, (_, i) => { const b = mix(32, -32, i / 28) * RAD, r = notch(b); return [-Math.cos(b) * r, Math.sin(b) * r]; });
export const pawlPts = [...half, ...back, ...half.slice(1).reverse().map(([x, y]) => [x, -y])];
// полость в головке: круг колеса, веер собачки, паз под пружину
export const BORE = 12.2, SLOT = 1.75, SLOT_X = -D - 13.7;
export const cavity = (() => { const f = 9.55, a = (D * D + BORE * BORE - f * f) / (2 * D), A = Math.acos(a / BORE), y = Math.sin(A) * BORE, b = Math.atan2(y, D - a), g = 7.65, s = Math.asin(SLOT / g), up = [...ring(f, b, 86 * RAD, 14), ...ring(g, 95 * RAD, PI - s, 16)].map(([x, y]) => [x - D, y]); return [...ring(BORE, -(PI - A), PI - A, 90), ...up.slice(1), [SLOT_X, SLOT], [SLOT_X, -SLOT], ...up.slice(1).reverse().map(([x, y]) => [x, -y])]; })();
// насколько собачка отжата, если колесо отстало от зацепления на долю зуба: от нуля растём, пока зубья перестанут задевать
const hits = (lift, rel) => teeth.some(q => { const [x, y] = turn(q, -PHI + lift), u = x - D, r = Math.hypot(u, y); return r < wheelR(Math.atan2(y, u) - rel) + GAP - .035; });
const LIFT = Array.from({ length: 61 }, (_, i) => { if (i === 0 || i === 60) return 0; const rel = -i / 60 * PITCH; let a = 0; while (a < .5 && hits(a, rel)) a += .002; return a; });
export const lift = back => { const x = (back / PITCH - Math.floor(back / PITCH)) * 60, i = Math.floor(x); return mix(LIFT[i], LIFT[Math.min(60, i + 1)], x - i); };      // back ≥ 0 — на сколько колесо ушло от последнего щелчка
export const LIFTS = LIFT;
// шарик: ближайшее к оси собачки место, где он ещё не врезается ей в спину
const fine = []; for (let i = 0; i < 400; i++) { const b = mix(-60, 60, i / 399) * RAD, r = Math.abs(b) < 32 * RAD ? notch(b) : BACK; fine.push([r, b]); }
export const ballAt = a => { let m = 0; for (const [r, b] of fine) { const s = r * Math.sin(b - a); if (Math.abs(s) < BALL) m = Math.max(m, r * Math.cos(b - a) + Math.sqrt(BALL * BALL - s * s)); } return -D - m; };
