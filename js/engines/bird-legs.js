// Нога шагающей птицы: плоский механизм с одной степенью свободы, снят с рисунка партнёра и доведён перебором (tools/tests/bird.mjs проверяет весь оборот).
// Миллиметры, начало — ось бедра, X вперёд, Y вверх. Кривошип O–A, тёмная тяга A–C с пальцем B, светлое бедро H–C–F–E, жёлтая пластина E–D–K, светлая тяга B–D, чёрная дуга F–G, оранжевая голень G–K–Q, ступня на пальце Q.
const PI = Math.PI, TAU = PI * 2, hyp = Math.hypot;
export const LEG = { O: [-41.35, -10.25], r: 9.5, AC: 48.8, HC: 31.82, B: [17.68, -2.59], L: 57.77, E: [79.47, -11.57], F: [53.35, -4.59], ED: 13.78, K: [16.08, 45], KG: 39.59, FG: 73.7, Q: [-49.27, 16.16], SOLE: 11 };
const rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)], add = (p, q) => [p[0] + q[0], p[1] + q[1]], ang = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
function meet(p, r, q, R, side) { const dx = q[0] - p[0], dy = q[1] - p[1], L = hyp(dx, dy), a = (r * r - R * R + L * L) / (2 * L), h = Math.sqrt(Math.max(0, r * r - a * a)) * side; return [p[0] + (dx * a - dy * h) / L, p[1] + (dy * a + dx * h) / L]; }
// положение всех пальцев и углы звеньев при повороте кривошипа f
export function solve(f) {
  const g = LEG, A = add(g.O, [g.r * Math.cos(f), g.r * Math.sin(f)]), C = meet(A, g.AC, [0, 0], g.HC, -1), thigh = Math.atan2(C[1], C[0]), E = rot(g.E, thigh), F = rot(g.F, thigh), link = ang(A, C), B = add(A, rot(g.B, link)), D = meet(B, g.L, E, g.ED, -1), fan = ang(E, D), K = add(E, rot(g.K, fan)), G = meet(K, g.KG, F, g.FG, 1), shank = ang(K, G), Q = add(K, rot(g.Q, shank));
  return { A, B, C, D, E, F, G, K, Q, thigh, link, fan, shank, rod: ang(B, D), rocker: ang(F, G) };
}
/* ---------- ходьба: пол неподвижен под опорной ногой ----------
   th растёт вперёд, кривошип при этом идёт по часовой. Левая нога отстаёт на пол-оборота */
export const F0 = 30 * PI / 180;
const N = 720, low = new Float32Array(N + 1), way = new Float32Array(N + 1), foot = new Uint8Array(N + 1);
{ let q0 = null; for (let i = 0; i <= N; i++) { const a = F0 - i / N * TAU, R = solve(a).Q, S = solve(a + PI).Q, s = R[1] <= S[1] ? 0 : 1; low[i] = Math.min(R[1], S[1]); foot[i] = s; if (i) { const now = s ? S : R, was = q0[s]; way[i] = way[i - 1] + was[0] - now[0]; } q0 = [R, S]; } }
export const CYCLE = way[N], GROUND = low[0] - LEG.SOLE;
const read = (t, th) => { const x = ((th / TAU) % 1 + 1) % 1 * N, i = Math.floor(x), k = x - i; return t[i] + (t[Math.min(N, i + 1)] - t[i]) * k; };
export const lowest = th => read(low, th), walked = th => Math.floor(th / TAU) * CYCLE + read(way, th), standing = th => foot[Math.floor(((th / TAU) % 1 + 1) % 1 * N)];
export const tilt = lift => Math.min(.3, Math.max(0, lift) * .02);      // в воздухе носок подтянут пружинкой

/* ---------- контуры ---------- */
const arcs = (c, r, a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => [c[0] + Math.cos(a + (b - a) * i / n) * r, c[1] + Math.sin(a + (b - a) * i / n) * r]);
// ремень вокруг кругов против часовой; sag > 0 вдавливает сторону внутрь, < 0 выгибает наружу
export function belt(cs, sag = []) {
  const n = cs.length, t = cs.map((c, i) => { const d = cs[(i + 1) % n], L = hyp(d[0] - c[0], d[1] - c[1]); return Math.atan2(d[1] - c[1], d[0] - c[0]) - Math.acos((c[2] - d[2]) / L); }), out = [];      // угол внешней касательной
  for (let i = 0; i < n; i++) {
    const c = cs[i], d = cs[(i + 1) % n]; let a = t[(i + n - 1) % n], b = t[i]; while (b < a) b += TAU; if (b - a > PI * 1.9) b = a; out.push(...arcs(c, c[2], a, b, Math.max(6, Math.ceil((b - a) * 9))));
    const s = sag[i]; if (!s) continue; const p = out[out.length - 1], q = [d[0] + Math.cos(t[i]) * d[2], d[1] + Math.sin(t[i]) * d[2]], nx = -Math.cos(t[i]), ny = -Math.sin(t[i]);
    for (let k = 1; k < 14; k++) { const u = k / 14, w = 4 * u * (1 - u) * s; out.push([p[0] + (q[0] - p[0]) * u + nx * w, p[1] + (q[1] - p[1]) * u + ny * w]); }
  }
  return out;
}
// полоса переменной ширины вдоль плавной линии: [x, y, полуширина]
export function band(pts, n = 44) {
  const cr = (a, b, c, d, u) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3), m = pts.length - 1, P = Array.from({ length: n + 1 }, (_, i) => { const x = i / n * m, k = Math.min(m - 1, Math.floor(x)), u = x - k, g = j => pts[Math.max(0, Math.min(m, j))]; return [0, 1, 2].map(q => cr(g(k - 1)[q], g(k)[q], g(k + 1)[q], g(k + 2)[q], u)); });
  const T = P.map((_, i) => ang(P[Math.max(0, i - 1)], P[Math.min(n, i + 1)])), L = P.map((p, i) => [p[0] - Math.sin(T[i]) * p[2], p[1] + Math.cos(T[i]) * p[2]]), R = P.map((p, i) => [p[0] + Math.sin(T[i]) * p[2], p[1] - Math.cos(T[i]) * p[2]]);
  return [...R, ...arcs(P[n], P[n][2], T[n] - PI / 2, T[n] + PI / 2, 14).slice(1, -1), ...L.reverse(), ...arcs(P[0], P[0][2], T[0] + PI / 2, T[0] + PI * 1.5, 14).slice(1, -1)];
}
const fanA = Math.atan2(LEG.K[1], LEG.K[0]), fanL = hyp(...LEG.K), inFan = (u, v) => rot([u * fanL, v * fanL], fanA);
export const STOP = inFan(.64, -.42);      // угол жёлтой пластины с заклёпкой, как на рисунке
export const SHAPE = {
  thigh: band([[0, 0, 12.5], [16, .6, 13], [31.82, -.4, 13], [53.35, -4.4, 11.5], [68, -8.4, 9.6], [79.47, -11.57, 8.4]]),
  link: band([[0, 0, 7.2], [17.68, -.6, 8], [48.8, 0, 7.2]]),
  rocker: band([[0, 0, 6.6], [10, -9.5, 7.2], [30, -19.5, 7.9], [52, -19.5, 7.6], [68, -9.5, 6.8], [73.7, 0, 6.2]]),
  fan: belt([[0, 0, 7.6], [LEG.ED, 0, 6.8], [...STOP, 5.2], [...LEG.K, 8.4]], [0, 3.4, 1.6, -7]),
  rod: band([[0, 0, 6.2], [LEG.L / 2, 0, 5.6], [LEG.L, 0, 6.2]]),
  shank: band([[LEG.KG, 0, 6.4], [20, .4, 5.8], [0, 0, 8.2], [-24, 7.2, 6.4], [...LEG.Q, 5.4]]),
  wheel: belt([[0, 0, 15.5], [LEG.r + .6, 0, 7]], []),
};
export const place = (id, s) => ({ thigh: [[0, 0], s.thigh], link: [s.A, s.link], rocker: [s.F, s.rocker], fan: [s.E, s.fan], rod: [s.B, s.rod], shank: [s.K, s.shank], foot: [s.Q, 0] })[id];
