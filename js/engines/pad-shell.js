// Корпус геймпада: силуэт из мягко слитых кругов и капсул, выпуклость по расстоянию до края, отверстия со скруглёнными кромками.
// Миллиметры: X вправо, Y к шифтам, Z к игроку. Плоскость разъёма z = 0, рожки уходят от неё назад.
import * as T from '../../vendor/three.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k; export const S = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const DISC = [52, 9], STICK = [25.5, -13.5], HOLE = 12.4, PLATE = 20.4, WALL = 2, FLAT = 14.6, COLLAR = 16.4, SHOULDER = 14.6, NOTCH = 4.3;
export const circ = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r;
export const rbox = (cx, cy, w, h, r) => (x, y) => { const a = Math.abs(x - cx) - w + r, b = Math.abs(y - cy) - h + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const core = rbox(0, 4, 38, 23.5, 12), round = circ(...DISC, 26.4), brow = rbox(52, 23.5, 19, 12.5, 9), bowl = circ(...STICK, 20.4);
export function F(x, y) {      // < 0 внутри
  x = Math.abs(x); const h = clamp(((x - 54.5) * 7 + (y - 2) * -44) / (49 + 1936), 0, 1), horn = Math.hypot(x - 54.5 - 7 * h, y - 2 + 44 * h) - (22.5 - 5.4 * h);
  return smin(smin(smin(core(x, y), bowl(x, y), 8), smin(round(x, y), brow(x, y), 5), 9), horn, 9);
}
export const mid = y => -.0052 * Math.max(0, -y - 6) ** 2;
const P = 2.25, R = 16, prof = t => { t = clamp(t, 0, 1); return (1 - (1 - t) ** P) ** (1 / P); };
export function front(x, y, w = 0) {
  const X = Math.abs(x), H = 12.4 + 2.6 * S(-6, -26, y) - w; let z = mid(y) + H * prof((-F(x, y) - w) / (R - w)); z = mix(z, FLAT - w, S(26.3, 21.5, Math.hypot(X - DISC[0], y - DISC[1]))); return mix(z, COLLAR - w, S(18.6, 13.8, Math.hypot(X - STICK[0], y - STICK[1])));
}
export const back = (x, y, w = 0) => mid(y) - (13.6 + 4 * S(-6, -26, y) - w) * prof((-F(x, y) - w) / (R - w));

const grad = (f, x, y, e = .02) => [(f(x + e, y) - f(x - e, y)) / (2 * e), (f(x, y + e) - f(x, y - e)) / (2 * e)];
const norm = (Z, x, y, s, e = .04) => { const [a, b] = grad(Z, x, y, e), l = Math.hypot(a, b, 1) * s; return [-a / l, -b / l, 1 / l]; };
const slide = (f, p, d) => { for (let i = 0; i < 4; i++) { const g = grad(f, p[0], p[1]), k = (f(p[0], p[1]) + d) / Math.max(.2, g[0] ** 2 + g[1] ** 2); p = [p[0] - g[0] * k, p[1] - g[1] * k]; } return p; };      // до линии f = −d
// обход контура против часовой: точка и наружная нормаль
export function trace(f, x, y, ds) {
  let p = slide(f, [x, y], 0); const o = [], p0 = p; for (let i = 0; i < 4000; i++) { const g = grad(f, ...p), l = Math.hypot(...g), n = [g[0] / l, g[1] / l]; o.push([...p, ...n]); const h = typeof ds === 'function' ? ds(...p) : ds; p = slide(f, [p[0] - n[1] * h, p[1] + n[0] * h], 0); if (i > 3 && Math.hypot(p[0] - p0[0], p[1] - p0[1]) < h * .8) break; } return o;
}
const geo = (p, n, ix) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; };
// полотно из рядов вершин [x, y, z, nx, ny, nz]; ряды замкнуты по кругу
export function sheet(rows, flip, open) {
  const p = [], n = [], ix = [], m = rows[0].length; for (const r of rows) for (const v of r) { p.push(v[0], v[1], v[2]); n.push(v[3], v[4], v[5]); }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < m - (open ? 1 : 0); i++) { const a = j * m + i, b = j * m + (i + 1) % m, c = a + m, d = b + m; flip ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); } return geo(p, n, ix);
}
// лоскут поверхности z = Z(x, y) там, где Q < 0: сетка с точно подрезанным краем
export function zone(Q, Z, s, [x0, y0, x1, y1], h) {
  const W = Math.round((x1 - x0) / h) + 1, Hn = Math.round((y1 - y0) / h) + 1, val = new Float32Array(W * Hn), p = [], n = [], ix = [], seen = new Map(), X = i => x0 + (x1 - x0) * i / (W - 1), Y = j => y0 + (y1 - y0) * j / (Hn - 1);
  for (let j = 0; j < Hn; j++) for (let i = 0; i < W; i++) val[j * W + i] = Q(X(i), Y(j)); const put = (key, x, y) => { let k = seen.get(key); if (k === undefined) { k = p.length / 3; seen.set(key, k); p.push(x, y, Z(x, y)); n.push(...norm(Z, x, y, s)); } return k; };
  const cut = (a, b) => { const [i, j] = a, [u, v] = b, ka = j * W + i, kb = v * W + u, key = Math.min(ka, kb) * 2 + (i === u ? 1 : 0) + 1e7; if (seen.has(key)) return seen.get(key); let l = 0, r = 1, fl = val[ka], fr = val[kb], t = .5; for (let k = 0; k < 7; k++) { t = l + (r - l) * clamp(fl / (fl - fr), .05, .95); const q = Q(X(i) + (X(u) - X(i)) * t, Y(j) + (Y(v) - Y(j)) * t); if ((q < 0) === (fl < 0)) { l = t; fl = q; } else { r = t; fr = q; } } return put(key, X(i) + (X(u) - X(i)) * t, Y(j) + (Y(v) - Y(j)) * t); };
  for (let j = 0; j < Hn - 1; j++) for (let i = 0; i < W - 1; i++) { const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(q => val[q[1] * W + q[0]]), o = []; if (v.every(q => q >= 0)) continue; for (let k = 0; k < 4; k++) { const b = (k + 1) % 4; if (v[k] < 0) o.push(put(c[k][1] * W + c[k][0], X(c[k][0]), Y(c[k][1]))); if ((v[k] < 0) !== (v[b] < 0)) o.push(cut(c[k], c[b])); } for (let k = 1; k < o.length - 1; k++) s > 0 ? ix.push(o[0], o[k], o[k + 1]) : ix.push(o[0], o[k + 1], o[k]); }
  return geo(p, n, ix);
}
// кромка отверстия: четверть круга радиуса c, потом стенка до Zi
export function rim(f, loop, Zo, Zi, c, s, n = 3) {
  const rows = [loop.map(([x, y, a, b]) => { const X = x + a * (c + .14), Y = y + b * (c + .14); return [X, Y, Zo(X, Y), 0, 0, s]; })]; for (let k = 0; k <= n; k++) { const t = k / n * Math.PI / 2, o = c * (1 - Math.sin(t)), d = c * (1 - Math.cos(t)); rows.push(loop.map(([x, y, a, b]) => { const X = x + a * o, Y = y + b * o; return [X, Y, Zo(X, Y) - s * d, -a * Math.sin(t), -b * Math.sin(t), s * Math.cos(t)]; })); }
  rows.push(loop.map(([x, y, a, b]) => [x, y, Zi(x, y), -a, -b, 0])); return sheet(rows, s < 0);
}
// глубина бока: у больших вырезов сверху глубже, внизу, где рожок узкий, мельче
export const deep = (lo, hi) => (x, y) => lo + (hi - lo) * S(11, 21, y) * S(28, 38, Math.abs(x));
// нахлёст крышки на бок: во вогнутых углах у плеч шире
export const lap = (x, y) => { x = Math.abs(x); return .8 + 2.4 * S(25, 30, x) * S(38, 35, x) * S(13, 17, y) + 2.6 * S(31, 35, x) * S(47, 43, x) * S(-15, -20, y); };
// бок половины корпуса: от разъёма вверх по выпуклости. lim — высота выреза над разъёмом в точке (шифты, кабель)
export function skirt(loop, Zf, s, lim, dOut, dIn, q) {
  const col = (p0, w, D) => { let p = slide(F, p0, w), d0 = w; for (let i = 0, a = p; i < 60; i++) { const d = w + (i + 1) * .2, b = slide(F, a, d); if (d >= D(b[0], b[1])) { let l = d - .2, r = d; for (let k = 0; k < 8; k++) { const m = (l + r) / 2, c = slide(F, a, m); m >= D(c[0], c[1]) ? r = m : l = m; } d0 = (l + r) / 2; break; } a = b; d0 = d; } const o = []; for (let k = 0; k <= 44; k++) { const d = w + (d0 - w) * (k / 44) ** 2; p = slide(F, p, d); o.push([p[0], p[1], Zf(p[0], p[1], w), d]); } return o; };
  const pick = (c, zl) => { let i = 0; const h = v => (v[2] - mid(v[1])) * s; while (i < c.length - 2 && h(c[i + 1]) < zl) i++; const a = c[i], b = c[i + 1], t = clamp((zl - h(a)) / Math.max(1e-6, h(b) - h(a)), 0, 1); return [a.map((v, k) => mix(v, b[k], t)), ...c.slice(i + 1)]; };
  const even = (c, m) => { const l = [0]; for (let i = 1; i < c.length; i++) l.push(l[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1], c[i][2] - c[i - 1][2])); return Array.from({ length: m + 1 }, (_, j) => { const t = l.at(-1) * j / m; let i = 0; while (i < l.length - 2 && l[i + 1] < t) i++; const k = clamp((t - l[i]) / Math.max(1e-6, l[i + 1] - l[i]), 0, 1); return c[i].map((v, e) => mix(v, c[i + 1][e], k)); }); };
  const vert = (v, w, S1) => { const e = Math.min(.05, (v[3] - w) * .45); if (e < .004) { const g = grad(F, v[0], v[1]), l = Math.hypot(...g) * (S1 === s ? 1 : -1); return [v[0], v[1], v[2], g[0] / l, g[1] / l, 0]; } return [v[0], v[1], v[2], ...norm((x, y) => Zf(x, y, w), v[0], v[1], S1, e)]; };
  const O = [], I = [], C = [], n1 = 7, n2 = 4; for (const [x, y] of loop) { const zl = Math.max(.05, lim(x, y)), o = pick(col([x, y], 0, dOut), zl + .42), i = pick(col([x, y], WALL, dIn), zl); O.push(even(o, n1).map(v => vert(v, 0, s))); I.push(even(i, n2).map(v => vert(v, WALL, -s))); const e = slide(F, [o[0][0], o[0][1]], o[0][3] + .42); C.push([O.at(-1)[0], [e[0], e[1], mid(e[1]) + s * zl], I.at(-1)[0]]); }
  const T1 = a => a[0].map((_, j) => a.map(r => r[j])); q.push(sheet(T1(O), s < 0), sheet(T1(I), s > 0));
  // фаска и торец: плоские грани
  const p = [], m = C.length; for (let i = 0; i < m; i++) { const a = C[i], b = C[(i + 1) % m]; for (let k = 0; k < 2; k++) { const t = [a[k], b[k], a[k + 1], b[k], b[k + 1], a[k + 1]]; if (s > 0) t.reverse(); for (const v of t) p.push(v[0], v[1], v[2]); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); q.push(T.toCreasedNormals(g, .6)); return q;
}
export const outline = () => trace(F, 0, 27.5, (x, y) => { const a = Math.abs(x), e = Math.min(Math.abs(a - 52 - SHOULDER), Math.abs(a - 52 + SHOULDER), Math.abs(a - NOTCH)); return y > 20 && e < 2 ? .4 : a < NOTCH && y > 20 || y > 17 && a > 25 && a < 40 ? .7 : y < -24 && a > 35 && a < 42 ? .4 : y < -4 && a < 50 ? 1.3 : 2.5; });
export const gate = (h, n) => (x, y) => { if (y < 20) return 0; const a = Math.abs(x), t = Math.abs(a - 52) / SHOULDER; if (t < 1) return h * (1 - t ** 14) ** (1 / 5); return a < n ? Math.sqrt(n * n - a * a) : 0; };
// ребро по ломаной: от внутренней стенки z0 до края z1, толщина t
export function wall(path, z0, z1, t) {
  const p = [], n = path.length, side = path.map((q, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l * t / 2, (b[0] - a[0]) / l * t / 2]; });
  const V = path.map(([x, y], i) => [[x + side[i][0], y + side[i][1], z0(x, y)], [x - side[i][0], y - side[i][1], z0(x, y)], [x - side[i][0], y - side[i][1], z1(x, y)], [x + side[i][0], y + side[i][1], z1(x, y)]]), quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d), up = V[0][0][2] < V[0][3][2];
  const Q = (a, b, c, d) => up ? quad(a, b, c, d) : quad(d, c, b, a); for (let i = 0; i < n - 1; i++) { const a = V[i], b = V[i + 1]; Q(b[0], a[0], a[3], b[3]); Q(a[1], b[1], b[2], a[2]); Q(a[2], b[2], b[3], a[3]); } Q(V[0][0], V[0][1], V[0][2], V[0][3]); Q(V[n - 1][1], V[n - 1][0], V[n - 1][3], V[n - 1][2]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return T.toCreasedNormals(g, .5);
}
// наклейка по поверхности
export function decal(w, h, x, y, Z, s, up = .07) { const g = new T.PlaneGeometry(w, h, Math.ceil(w / 2), Math.ceil(h / 2)), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const X = x + p.getX(i) * s, Y = y + p.getY(i), m = norm(Z, X, Y, s); p.setXYZ(i, X + m[0] * up, Y + m[1] * up, Z(X, Y) + m[2] * up); n.setXYZ(i, ...m); } return g; }
