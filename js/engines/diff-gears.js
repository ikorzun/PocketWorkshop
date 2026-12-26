// Конические шестерни дифференциала: настоящие зубья, которые сужаются к общей вершине.
import * as T from '../../vendor/three.js';

const PI = Math.PI, TAU = PI * 2, AL = 20 / 180 * PI, inv = a => Math.tan(a) - a;

/* Числа зубьев. Главная пара 41 : 11 (спиральный зуб), внутри 16 и 10 (прямой). Вершины всех конусов — в центре корпуса.
   RO — длина образующей до толстого конца, F — ширина зуба, x — сдвиг профиля: у малой шестерни зуб выше, иначе подрежет ножку. */
export const Z = { ring: 41, pin: 11, side: 16, sat: 10 }, RATIO = Z.ring / Z.pin, SPIN = Z.side / Z.sat;
const pair = (a, b, r, F, x, beta, play) => { const da = Math.atan(a / b), RO = r / Math.sin(da), m = 2 * r / a, o = { RO, F, m, beta, play }; return [{ ...o, z: a, d: da, x: -x, s: -1 }, { ...o, z: b, d: PI / 2 - da, x, s: 1 }]; };
export const [RING, PIN] = pair(Z.ring, Z.pin, 88, 26, .36, 32 / 180 * PI, .09), [SIDE, SAT] = pair(Z.side, Z.sat, 36, 15, .3, 0, .09);

/* Профиль зуба строится на развёртке дополнительного конуса (приём Тредголда): там это обычный эвольвентный зуб.
   half(g, h) — половина толщины зуба в радианах поворота на высоте h от делительного конуса, h и ответ — для толстого конца. */
export function half(g, h) {
  const rv = g.RO * Math.tan(g.d), rb = rv * Math.cos(AL), q = Math.max(rv + h, rb), a = Math.acos(rb / q);
  return ((g.m * (PI / 4 + g.x * Math.tan(AL)) - g.play * g.m / 2) / rv + inv(AL) - inv(a)) / Math.cos(g.d);
}
export const top = g => (.96 + g.x) * g.m, root = g => (g.x - 1.2) * g.m, twist = (g, R) => g.beta ? g.s * Math.tan(g.beta) * Math.log(R / (g.RO - g.F / 2)) / Math.sin(g.d) : 0;
// Точка на расстоянии R от вершины, на высоте h (в мерке толстого конца), под углом f. Ось шестерни — +Y, вершина в нуле
export const spot = (g, R, h, f) => { const k = R / g.RO, a = R * Math.cos(g.d) - h * k * Math.sin(g.d), r = R * Math.sin(g.d) + h * k * Math.cos(g.d); return [r * Math.sin(f), a, r * Math.cos(f)]; };
// Радиус и отметка по оси: по ним точится остальное тело
export const mark = (g, R, h) => { const p = spot(g, R, h, 0); return [p[2], p[1]]; };

/* Венец: боковины, впадины, вершины и оба торца. f0 — где стоит середина первого зуба, n — сечений вдоль зуба, deep — докуда торец уходит под впадину */
export function crown(g, f0 = 0, n = g.beta ? 9 : 2, deep = .35) {
  const st = TAU / g.z, hr = root(g), ht = top(g), hs = [], line = [], N = 5, rf = g.m * .22; for (let i = 0; i <= N; i++) hs.push(hr + rf + (ht - hr - rf) * (i / N) ** .85);
  for (let t = 0; t < g.z; t++) {
    const c = f0 + t * st, w = hs.map(h => half(g, h)), foot = Math.min(st * .485, w[0] + rf / (g.RO * Math.sin(g.d)));
    line.push([hr, c - foot]); hs.forEach((h, i) => line.push([h, c - w[i]])); [...hs.keys()].reverse().forEach(i => line.push([hs[i], c + w[i]])); line.push([hr, c + foot]);
  }
  const P = [], U = [], put = (...q) => q.forEach(v => { P.push(v[0], v[1], v[2]); U.push(0, v[3] ?? 0); }), at = (i, k) => { const [h, f] = line[i % line.length], R = g.RO - g.F + g.F * k / (n - 1); return [...spot(g, R, h, f + twist(g, R)), (h - hr) / (ht - hr)]; };      // четвёртое число — высота на зубе: по ней впадины темнее
  for (let i = 0; i < line.length; i++) for (let k = 0; k < n - 1; k++) { const a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1); put(a, b, c, a, c, d); }
  // торцы: от линии зуба вниз до кольца под впадинами
  const low = hr - deep * g.m; for (const [k, s] of [[0, 1], [n - 1, -1]]) { const R = g.RO - g.F + g.F * k / (n - 1), tw = twist(g, R), up = i => [...at(i, k).slice(0, 3), .86], dn = i => [...spot(g, R, low, line[i % line.length][1] + tw + (i >= line.length ? TAU : 0)), .86];
    for (let i = 0; i < line.length; i++) { const a = dn(i), b = up(i), c = up(i + 1), d = dn(i + 1); s > 0 ? put(a, c, b, a, d, c) : put(a, b, c, a, c, d); } }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.computeVertexNormals(); const c = T.toCreasedNormals(G, .6); c.userData.axis = 'y'; return c;
}
