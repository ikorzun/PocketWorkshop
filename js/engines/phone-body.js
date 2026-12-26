// Корпус телефона: стальное дно, звонок, сеть, рычаг, скорлупа, вилки, трубка, витой шнур. Миллиметры: x вправо, y вверх, z к человеку; 0 — верх дна.
import * as T from '../../vendor/three.js';
import { cyl, lathe, box, ext, tube, brick, turned, rounded, tubePath, spring as helix, Build } from '../kit.js';
import { K, PI, TAU, RAD, EARS, hole } from './phone-dial.js';
import { CW, CH } from './phone-book.js';

const B = () => new Build(K), up = [-PI / 2, 0, 0], V = (x, y, z) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mesh = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
/* лицо: плоскость y + z = 110 под 45°, набор сидит на ней */
export const TILT = 45 * RAD, D0 = [0, 51 - 20 * Math.SQRT1_2, 59 - 20 * Math.SQRT1_2], ZF = -20, FX = 36, GX = 33, GZ = -50, ECC = 3, RIM = 31, JACK = [-103.4, 16, -44];
const lerpT = (t, y) => { let i = 0; while (i < t.length - 2 && y > t[i + 1][0]) i++; const [a, b] = [t[i], t[i + 1]], P = t[i - 1] || a, N = t[i + 2] || b, u = clamp((y - a[0]) / (b[0] - a[0]), 0, 1), h = b[0] - a[0], m = (b[1] - a[1]) / h, m0 = P === a ? m : ((a[1] - P[1]) / (a[0] - P[0]) + m) / 2, m1 = N === b ? m : ((N[1] - b[1]) / (N[0] - b[0]) + m) / 2, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * h * m1; };
const A = [[-4, 105], [2, 104.6], [16, 101], [32, 92.5], [51, 80], [66, 68], [79, 57.6], [88, 51.6], [96, 47]], ZB = [[-4, -90], [4, -90], [20, -87], [44, -79], [70, -68], [96, -60]], RC = [[-4, 30], [20, 28], [51, 23], [79, 17], [96, 15]];
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const sec = y => ({ a: lerpT(A, y), f: smin(98 - Math.max(0, y) * .02, 110 - y, 3), b: lerpT(ZB, y), r: lerpT(RC, y) });
// кольцо сечения: одинаковое число точек на каждом ряду, спереди сетка гуще — там круглое окно
const NF = 64, NC = 9, NS = 18, NB = 16;
function ring({ a, f, b, r }, y, k = 0) {
  const p = [], A = a - k, F = f - k, Q = b + k, R = Math.max(1.5, r - k * .6), side = (x0, z0, x1, z1, n) => { for (let i = 0; i < n; i++) p.push([x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * i / n]); }, arc = (cx, cz, a0) => { for (let i = 0; i < NC; i++) { const t = a0 - i / NC * PI / 2; p.push([cx + Math.cos(t) * R, y, cz + Math.sin(t) * R]); } };
  side(-A + R, F, A - R, F, NF); arc(A - R, F - R, PI / 2); side(A, F - R, A, Q + R, NS); arc(A - R, Q + R, 0); side(A - R, Q, -A + R, Q, NB); arc(-A + R, Q + R, -PI / 2); side(-A, Q + R, -A, F - R, NS); arc(-A + R, F - R, PI); return p;
}
function loft(rows, cut) {
  const n = rows[0].length, P = [], ix = []; rows.forEach(r => r.forEach(q => P.push(...q))); const at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; for (const t of [[a, b, d], [a, d, c]]) { if (cut) { const m = t.map(at).reduce((s, q) => [s[0] + q[0] / 3, s[1] + q[1] / 3, s[2] + q[2] / 3], [0, 0, 0]); if (cut(m)) continue; } ix.push(...t); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export const FACE = [0, 51, 59], onFace = (x, y, z = 0) => [x, FACE[1] + y * Math.SQRT1_2 + z * Math.SQRT1_2, FACE[2] - y * Math.SQRT1_2 + z * Math.SQRT1_2];      // точка на лице: z — над поверхностью
export function shell(M) {
  const rows = [], YT = 88, R = 8; rows.push(ring(sec(-3), -3, 1.6), ring(sec(-3.4), -3.4, .7), ring(sec(-3), -3)); for (let y = -1.6; y < YT; y += 1.9) rows.push(ring(sec(y), y)); const top = sec(YT), T0 = (y, k) => { const s = sec(y); return ring(s, y, k); };
  for (let i = 0; i <= 8; i++) { const t = i / 8 * PI / 2; rows.push(T0(YT + R * Math.sin(t), R * .55 * (1 - Math.cos(t)))); }
  const last = rows.at(-1), c = [0, 0, 0]; last.forEach(q => q.forEach((v, i) => { c[i] += v / last.length; })); for (const s of [.86, .66, .4, .16, .001]) rows.push(last.map(q => [c[0] + (q[0] - c[0]) * s, c[1] + (1 - s) * .9, c[2] + (q[2] - c[2]) * s]));
  const cut = m => { const q = [m[0], (m[1] - FACE[1]) * Math.SQRT1_2 - (m[2] - FACE[2]) * Math.SQRT1_2, (m[1] - FACE[1] + m[2] - FACE[2]) * Math.SQRT1_2]; return Math.abs(q[2]) < 6 && Math.hypot(q[0], q[1]) < 50.2; };
  const b = B().add(loft(rows, cut), 'shellF').add(lathe([[48.3, -5], [51.4, -4], [51.9, .6], [51.3, 2], [49.9, 2.7], [48.7, 2.1], [48.2, .8], [48.3, -5]], 'z', 96), 'bezF', FACE, [-TILT, 0, 0]);
  for (const s of [1, -1]) b.add(lathe([[4.4, 94], [7.4, 94], [7.4, 97], [6.9, 97.8], [5, 98], [4.4, 97.4], [4.4, 94]], 'y', 40), 'bezF', [s * FX, 0, ZF]).add(cyl(4.6, 4.6, .1, 'y', 24), 'dark', [s * FX, 96.9, ZF]);
  for (let i = 0; i < 6; i++) { const y = 26 + i * 6.4, q = sec(y), t = Math.atan((sec(y + 1).b - sec(y - 1).b) / 2); b.add(ext(rounded(-26, -1.3, 26, 1.3, 1.25), .5, .1, 4), 'dark', [0, y, q.b - .05], [t, 0, 0]).add(ext(rounded(-26.8, -.5, 26.8, .5, .45), .8, .2, 2), 'shellF', [0, y - 1.9, q.b - .4], [t, 0, 0]); }      // щели для звонка
  b.add(lathe([[2.7, 0], [7.4, 0], [7.4, 1.4], [6.6, 2.4], [3.4, 2.4], [2.7, 1.8], [2.7, 0]], 'x', 36).scale(-1, 1, 1), 'capF', JACK).add(cyl(2.8, 2.8, .1, 'x', 20), 'dark', [JACK[0] - .9, JACK[1], JACK[2]]);
  for (const [x, z] of SHELLS) { const x0 = Math.abs(x) + 3.4, q = sec(13.8), dz = Math.max(0, z + 1 - q.f + q.r, q.b + q.r - z + 1), x1 = q.a - q.r + Math.sqrt(q.r * q.r - dz * dz) - .8; b.add(tube(1.5, 4.2, .2, 16, 'y', 24, .4), 'shellF', [x, 0, z]).add(box(x1 - x0, 8, 2, .5), 'shellF', [Math.sign(x) * (x0 + x1) / 2, 9.6, z]); }
  return b.done(M);
}
export const SHELLS = [[-72, 58], [72, 58], [-70, -72], [70, -72]], TERM = [[-87, 0], [-87, 13], [-87, 26], [-87, 39], [-71, 0], [-71, 13], [-71, 26], [-71, 39]], TY = 27.4, PY = 72, DOWN = 5;

export function base(M) {
  const s = rounded(-101.4, -95, 101.4, 86, 27), rim = rounded(-101.4, -95, 101.4, 86, 27); rim.holes.push(rounded(-100, -93.6, 100, 84.6, 25.8, T.Path));
  s.holes.push(...SHELLS.map(([x, z]) => hole(x, -z, 1.9))); for (const k of [1, -1]) for (let i = 0; i < 7; i++) { const a = i * TAU / 6; s.holes.push(hole(k * GX + (i < 6 ? Math.cos(a) * 11 : 0) - k * 3, -GZ + (i < 6 ? Math.sin(a) * 11 : 0) - 0, i < 6 ? 2.6 : .01)); }
  const b = B().add(ext(s, 1.6, .25, 10), 'zincF', [0, -.8, 0], up).add(ext(rim, 4.4, .2, 10), 'zincF', [0, 1.8, 0], up);
  for (const [x, z] of [[-83, 74], [83, 74], [-84, -62], [84, -62]]) b.add(lathe([[0, -13], [7.6, -13], [8.8, -11.8], [9.6, -1.6], [0, -1.6]], 'y', 36), 'rubF', [x, 0, z]).add(cyl(3, 3, .2, 'y', 20), 'dark', [x, -13, z]);
  for (const k of [1, -1]) b.add(box(1.4, 9.4, 76, .4), 'zincF', [k * 60.4, -6.3, 56]).add(box(5, 1.2, 76, .4), 'zincF', [k * 58.4, -11.2, 56]).add(lathe([[1.1, 38], [1.1, 43.6], [2.6, 43.6], [3, 43.2], [3, 4], [5.6, 3], [6.4, 1], [6.4, 0]].reverse(), 'y', 32), 'brassF', [k * (GX + ECC), 0, GZ]).add(cyl(1.1, 1.1, .1, 'y', 14), 'dark', [k * (GX + ECC), 38.1, GZ]);
  b.add(cyl(1.3, 1.3, .24, 'y', 20), 'mark', MARKB);
  // сетевой шнур никуда не воткнут: вилка лежит рядом на столе
  b.add(tubePath([[62, -1, -84], [62, -5, -92], [66, -10.6, -103], [84, -10.8, -112], [108, -10.8, -106], [122, -10.8, -88], [124, -10.8, -66], [122, -10.6, -50]], 2.1, 90, 10), 'rubF').add(cyl(3.4, 3.4, 5, 'z', 24), 'rubF', [62, -4, -88.5]);
  const plug = [[0, 0], [3, 0], [3.6, 1], [4.6, 8], [9.4, 13], [10.6, 15], [10.6, 27], [9.8, 28], [0, 28]]; b.add(lathe(plug, 'z', 40), 'capF', [122, -3.4, -52]).add(tube(10.3, 11.2, 17, 25, 'z', 40, .4), 'capF', [122, -3.4, -52]);
  for (const [x, y] of [[-4.4, -4.4], [4.4, -4.4], [-4.4, 4.4], [4.4, 4.4]]) b.add(lathe([[0, 9.4], [.9, 9.4], [1.5, 8.6], [1.5, 0]].reverse(), 'z', 16), 'brassF', [122 + x, -3.4 + y, -24.4]);
  return b.done(M);
}
export const MARKB = [GX, .1, GZ + 31];
const DW = 116.6, DZ = 53;
export function drawer(M) {      // выдвижная книжка номеров: начало координат — передняя кромка
  const o = B().add(box(DW, 1, DZ, .3), 'steelF', [0, -9.7, -DZ / 2]).add(box(1, 4.6, DZ, .3), 'steelF', [-DW / 2 + .5, -7.6, -DZ / 2]).add(box(1, 4.6, DZ, .3), 'steelF', [DW / 2 - .5, -7.6, -DZ / 2]).add(box(DW, 4.6, 1, .3), 'steelF', [0, -7.6, -DZ + .5]).add(box(DW + 3, 7.4, 1.6, .7), 'bezF', [0, -7.3, .2])
    .add(ext(rounded(-14, -4, 14, 5, 2.4), 1.4, .4, 6), 'bezF', [0, -9, 4], up).add(box(DW - 2.4, .5, DZ - 2.2, .2), 'paperF', [0, -9, -DZ / 2 - .2]).done(M);
  const c = new T.Mesh(new T.PlaneGeometry(CW * K, CH * K), M.bookF); c.rotation.x = -PI / 2; c.position.set(0, -8.68 * K, (-DZ / 2 - .2) * K); c.receiveShadow = true; c.userData.noGhost = true; o.add(c); return o;
}
export function ringer(M) {      // электромагнит и якорь с молоточком; якорь качается на стойке между чашками
  const b = B().add(ext(rounded(-27, 1, 27, 27, 3), 1.6, .25, 5), 'steelF', [0, .8, 0], up).add(box(1.8, 26, 17, .4), 'steelF', [-21.5, 13.8, -13]).add(box(1.8, 26, 17, .4), 'steelF', [21.5, 13.8, -13]).add(cyl(3, 3, 47, 'x', 24), 'steelF', [0, 16.5, -13]);
  for (const x of [-19.2, 0, 19.2]) b.add(cyl(11, 11, 1.6, 'x', 48), 'fibF', [x, 16.5, -13]); for (const x of [-9.6, 9.6]) b.add(lathe([[0, -8.6], [9.3, -8.6], [9.7, -7.6], [9.7, 7.6], [9.3, 8.6], [0, 8.6]], 'x', 48), 'copF', [x, 16.5, -13]).add(lathe([[9.75, -3.4], [9.95, -3.2], [9.95, 3.2], [9.75, 3.4]], 'x', 48), 'tapeF', [x, 16.5, -13]);
  for (const k of [1, -1]) b.add(cyl(2.4, 2.4, .8, 'x', 6), 'pinF', [k * 23, 16.5, -13]).add(cyl(1.1, 1.1, 5, 'y', 14), 'goldF', [k * 14, 29, -13]); b.add(cyl(1.5, 1.5, 3.6, 'y', 14), 'wireD', [-14, 31.4, -13]);
  b.add(box(14, 1.6, 6, .3), 'steelF', [0, 28, -21.4]).add(box(1.6, 27, 6, .3), 'steelF', [0, 14, -4.2]).add(cyl(1.2, 1.2, 28, 'y', 16), 'pinF', [0, 14.6, -24]);
  const o = b.done(M), g = new T.Group(), r = B().add(tube(1.3, 2.8, 8, 25, 'y', 24, .3), 'brassF').add(box(34, 9, 1.8, .4), 'steelF', [0, 16.5, 1.1]).add(tubePath([[0, 20, -2], [0, 20.6, -9], [0, 25, -17], [0, 32, -22], [0, 34, -26]], .9, 40, 10), 'pinF').add(new T.SphereGeometry(5, 32, 24), 'brassF', [0, 34, -26]).done(M);
  g.add(r); g.position.set(0, 0, -24 * K); o.add(g); o.userData.arm = g; return o;
}
const gongShape = () => lathe([[2, 14.4], [6, 14.2], [12, 12.9], [17, 10.2], [20.6, 6.4], [22.8, 2.4], [23.9, 0], [23.4, -.3], [22.2, 1.6], [19.8, 5.6], [16.4, 9.2], [11.6, 11.8], [6, 13], [2, 13.2], [2, 14.4]], 'y', 80);
export function gong(M, k) {      // чашка звонка сидит на стойке не по центру: поворотом ставят зазор
  const x = -k * ECC, o = B().add(gongShape(), 'gongF', [x, 0, 0]).add(lathe([[2.2, 14.3], [5, 14.3], [5, 14.9], [4.6, 15.2], [2.2, 15.2]], 'y', 32), 'pinF', [0, 0, 0]).add(tube(1.4, 5.4, 12.3, 13.5, 'y', 28, .3), 'brassF');
  if (k > 0) o.add(cyl(1.3, 1.3, .3, 'y', 20), 'mark', [x, 4.6, 21.4], [.95, 0, 0]); return o.done(M);
}
export function network(M) {      // катушка, конденсатор и винтовые клеммы в чёрной коробке
  const b = B().add(box(31, 22, 54, 2), 'bakF', [-79, 12.4, 19]).add(box(26, 2, 49, .8), 'bakF', [-79, 24, 19]).add(ext(rounded(-98, -52, -60, 14, 3), 1.6, .25, 5), 'steelF', [0, .9, 0], up);
  for (const [x, z] of TERM) b.add(lathe([[0, 27.2], [2.4, 27.2], [2.6, 26.9], [2.6, 25], [3.4, 24.9]].reverse(), 'y', 24), 'brassF', [x, 0, z]).add(brick(3.8, .3, .6), 'dark', [x, 27.2, z], [0, x * 7 + z, 0]);
  const o = b.done(M), i = new T.Mesh(new T.PlaneGeometry(12 * K, 48 * K), M.netInkF); i.rotation.x = -PI / 2; i.position.set(-79 * K, 25.05 * K, 19 * K); i.userData.noGhost = true; const f = new T.Mesh(new T.PlaneGeometry(40 * K, 12 * K), M.netTagF); f.rotation.y = PI / 2; f.position.set(-63.44 * K, 12.4 * K, 19 * K); f.userData.noGhost = true; o.add(i, f); return o;
}
export function cradle(M) {      // рычажный переключатель: трубка давит на планку, планка размыкает контакты
  const b = B().add(box(118, 1.8, 14, .5), 'steelF', [0, 50, -20]); for (const k of [1, -1]) b.add(box(1.8, 50, 14, .5), 'steelF', [k * 58.4, 25, -20]).add(ext(rounded(k > 0 ? 57.5 : -73, 13, k > 0 ? 73 : -57.5, 27, 2.4), 1.8, .25, 4), 'steelF', [0, .9, 0], up).add(cyl(1.7, 1.7, 32, 'y', 20), 'pinF', [k * 21, 66, -20]).add(cyl(3, 3, 1.2, 'y', 24), 'brassF', [k * 21, 51.4, -20]).add(cyl(2.6, 2.6, 1, 'y', 6), 'pinF', [k * 21, 82.4, -20]);
  [53.6, 56.7, 59.4].forEach((y, i) => b.add(box(12, 2.6, 9, .3), 'fibF', [52, y - 1.5, -20]).add(brick(i === 1 ? 15 : 19, .4, 5), 'leafF', [i === 1 ? 38.6 : 36.6, y - .2, -20]).add(brick(5, .4, 3), 'leafF', [60, y - .2, -20]).add(cyl(1, 1, .7, 'y', 16), 'goldF', [31.4, y - .2 + (i ? -.5 : .5), -20])); b.add(cyl(1.1, 1.1, 13, 'y', 14), 'pinF', [52, 56, -20]).add(cyl(2, 2, 1, 'y', 6), 'pinF', [52, 60.4, -20]).add(cyl(1.5, 1.5, 4.6, 'x', 14), 'wireC', [63.4, 56.5, -20]);
  const o = b.done(M), g = new T.Group(), s = new T.Shape(rounded(-44, -5, 44, 5, 4.6).getPoints(12)); s.holes.push(hole(-21, 0, 2), hole(21, 0, 2)); const r = B().add(ext(s, 2, .3, 6), 'steelF', [0, 0, 0], up); for (const k of [1, -1]) r.add(tube(3.1, 5, .8, 6, 'y', 28, .4), 'brassF', [k * FX, 0, 0]); const q = r.add(cyl(1.6, 1.6, 7, 'y', 18), 'nylF', [30, -4, 0]).done(M); g.add(q); g.position.set(0, PY * K, -20 * K); o.add(g);
  const sp = [1, -1].map(k => { const m = mesh(helix(3, 20, 6.5, .42).rotateZ(PI / 2).scale(K, K, K), M.pinF); m.position.set(k * 21 * K, 52 * K, -20 * K); o.add(m); return m; }); o.userData.bar = g; o.userData.sp = sp; return o;
}
export function mount(M) {      // стойка набора: две отогнутые лапы под 45°
  const w = 1.8, y0 = D0[1], z0 = D0[2], foot = ext(rounded(-60, -50, 60, -32, 3), w, .25, 5), b = B().add(foot, 'steelF', [0, w / 2, 0], up);
  for (const [ex, ey] of EARS) { const c = [y0 + ey * Math.SQRT1_2 - (1.6 + w / 2) * Math.SQRT1_2, z0 - ey * Math.SQRT1_2 - (1.6 + w / 2) * Math.SQRT1_2], s = Math.sign(ex); b.add(box(11, 14, w, .5), 'steelF', [ex, c[0], c[1]], [-TILT, 0, 0]).add(tube(1.4, 3.4, -1, 2, 'z', 24, .3), 'brassF', [ex, c[0] - 1.6 * Math.SQRT1_2, c[1] - 1.6 * Math.SQRT1_2], [-TILT, 0, 0]);
    const top = [c[0] - 6.6 * Math.SQRT1_2, c[1] + 6.6 * Math.SQRT1_2]; b.add(box(11, top[0], w, .5), 'steelF', [ex, top[0] / 2, top[1] - .3]); }
  return b.done(M);
}
export function prongs(M) {      // две вилки: стержень уходит в корпус до планки
  const s = new T.Shape(), o = new T.Group(); s.moveTo(-8, -5.4); s.lineTo(8, -5.4); s.bezierCurveTo(17, -5.4, 21.5, 1, 22.6, 15); s.quadraticCurveTo(22.6, 17.6, 20.4, 17.6); s.quadraticCurveTo(18.6, 17.6, 18.2, 15.4); s.bezierCurveTo(17.4, 4, 13, 0, 7, 0); s.lineTo(-7, 0); s.bezierCurveTo(-13, 0, -17.4, 4, -18.2, 15.4); s.quadraticCurveTo(-18.6, 17.6, -20.4, 17.6); s.quadraticCurveTo(-22.6, 17.6, -22.6, 15); s.bezierCurveTo(-21.5, 1, -17, -5.4, -8, -5.4);
  o.userData.list = [1, -1].map(k => { const g = B().add(ext(s, 8, 1.6, 16), 'bezF', [0, 0, 0], [0, PI / 2, 0]).add(cyl(4, 4, 38, 'y', 32), 'bezF', [0, -23, 0]).add(lathe([[4, -9], [6, -8.4], [6.4, -5.4], [4, -4.6]], 'y', 32), 'bezF').add(cyl(3, 3, 3, 'y', 28), 'bezF', [0, -42.4, 0]).add(box(4.6, 1.2, 14, .5), 'rubF', [0, .2, 0]).done(M); g.position.x = k * FX * K; o.add(g); return g; }); return o;
}
export const SEAT = PY + 45;      // дно вилки, когда она поднята: стержень стоит на планке

/* ---------- трубка ----------
   Местные оси: x вдоль, y от человека (спинка), чашки смотрят в −y; слева микрофон, справа телефон */
export const HX = 86, HT = 5 * RAD, tiltOf = k => [0, 0, k * -HT], cupAt = (k, y) => [k * (HX - Math.sin(HT) * -y * -1), y, 0];
function grip() {      // ручка: сечение — сплюснутый овал, ось — пологая дуга
  const n = 64, m = 36, P = [], ix = []; for (let j = 0; j <= n; j++) { const x = -84 + 168 * j / n, u = Math.abs(x) / 84, y = 7 * (1 - u * u), w = 11.4 + 5.4 * u ** 3, h = 9 + 2.4 * u ** 3, a = -Math.atan(-2 * 7 * x / 84 / 84); for (let i = 0; i < m; i++) { const t = i / m * TAU, c = Math.cos(t), s = Math.sin(t), q = v => Math.sign(v) * Math.abs(v) ** .82; P.push(x + q(s) * h * Math.sin(a), y + q(s) * h * Math.cos(a), q(c) * w); } }
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m; ix.push(a, b, b + m, a, b + m, a + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function handset(M) {
  const b = B().add(grip(), 'shellF'), cup = [[0, 13.4], [8, 13], [15, 11.2], [20, 7.4], [22.6, 2], [23.2, -4], [23.4, -12.6], [23, -13.4], [21.4, -13.6], [21.4, -20.6], [20.8, -21], [20, -21], [20, -9], [0, -9]].reverse();
  for (const k of [1, -1]) { b.add(lathe(cup, 'y', 72), 'shellF', [k * HX, 0, 0], tiltOf(k)); for (let i = 0; i < 3; i++) b.add(new T.TorusGeometry(21.4, .42, 8, 64).rotateX(PI / 2), 'shellF', [k * HX - k * Math.sin(HT) * (15.4 + i * 1.9), -15.4 - i * 1.9, 0], tiltOf(k)); b.add(cyl(1.4, 1.4, 1, 'y', 16), 'brassF', [k * (HX - .6) + 8, -9.2, 4], tiltOf(k)).add(cyl(1.4, 1.4, 1, 'y', 16), 'brassF', [k * (HX - .6) - 8, -9.2, 4], tiltOf(k)); }
  b.add(lathe([[1.6, -4], [6, -4], [6, 1], [5, 3], [3.4, 4], [1.6, 4]], 'x', 32).scale(-1, 1, 1), 'rubF', [-HX - 22.6, 2, 0]);
  return b.done(M);
}
export const PLUG = [-HX - 26.6, 2, 0];
const rings = (b, r, n, y, m, q, R = 1.5) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + .2; b.add(cyl(R, R, .16, 'y', 14), m, [Math.cos(a) * r, y, Math.sin(a) * r]); } };
export function capsules(M) {      // телефонный капсюль — алюминий с мембраной, микрофон — угольный порошок в чёрной банке
  const o = new T.Group(); o.userData.list = [1, -1].map(k => { const ear = k > 0, b = B().add(lathe([[0, -8.4], [17, -8.4], [18.6, -8], [19.2, -7], [19.2, 0], [15, .4], [15, 5], [14.4, 5.4], [0, 5.4]], 'y', 64), ear ? 'canF' : 'bakF', [0, -14.4, 0]).add(lathe([[14.6, -8.6], [16.4, -8.8], [16.8, -8.3]], 'y', 56), ear ? 'canF' : 'brassF', [0, -14.4, 0]);
    if (ear) { b.add(cyl(14.4, 14.4, .2, 'y', 56), 'leadF', [0, -22.9, 0]); rings(b, 0, 1, -23, 'dark'); rings(b, 5, 6, -23, 'dark'); rings(b, 9.6, 12, -23, 'dark'); } else { b.add(cyl(14.4, 14.4, .2, 'y', 56), 'bakF', [0, -22.9, 0]); rings(b, 0, 1, -23.02, 'brassF', 0, 2.4); rings(b, 6, 7, -23.02, 'dark', 0, 1.2); rings(b, 10.6, 14, -23.02, 'dark', 0, 1.2); }
    const g = new T.Group(); g.add(b.done(M)); g.position.x = k * HX * K; g.rotation.z = -k * HT; o.add(g); return g; }); return o;
}
export function caps(M) {
  const o = new T.Group(); o.userData.list = [1, -1].map(k => { const b = B(), ear = k > 0, p = ear ? [[20.9, -14], [23.6, -14], [24.2, -14.8], [24.4, -28], [23.4, -31.4], [20, -33.4], [15, -33.2], [9, -30.4], [4, -29.2], [0, -29]] : [[20.9, -14], [23.6, -14], [24.2, -14.8], [24.4, -28], [23.6, -32], [20.6, -34.6], [16, -35.4], [8, -35.8], [0, -36]]; b.add(lathe([...p, [0, -26.4], [19.6, -26.4], [21.8, -24], [21.8, -14.4], [20.9, -14]], 'y', 72), 'shellF');
    const y = r => { for (let i = 1; i < p.length; i++) if (p[i][0] <= r) { const [a, c] = [p[i - 1], p[i]]; return a[1] + (c[1] - a[1]) * (r - a[0]) / (c[0] - a[0]) - .04; } return p.at(-1)[1] - .04; };
    for (const [r, n] of ear ? [[0, 1], [4.4, 6]] : [[0, 1], [5, 6], [10, 12]]) rings(b, r, n, y(r), 'dark', 0, ear ? 1.3 : 1.2); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; b.add(brick(.7, 9, .9), 'shellF', [Math.cos(a) * 24.3, -21, Math.sin(a) * 24.3], [0, -a, 0]); }
    const g = new T.Group(); g.add(b.done(M)); g.position.x = k * HX * K; g.rotation.z = -k * HT; o.add(g); return g; }); return o;
}
// жгут: четыре провода с наконечниками; сами провода прорастают, когда наконечники сели на клеммы
const dl = (x, y, z) => [x, D0[1] + (y + z) * Math.SQRT1_2, D0[2] + (z - y) * Math.SQRT1_2];
export const LUGS = [[-71, 39], [-71, 26], [-71, 13], [-71, 0]];
const COMB = -57.4, WAY = [['wireA', [dl(-29.6, -25.1, 14.2), dl(-40, -25, 13), [-50, 31, 66], [-51, 31, 52]]], ['wireB', [dl(-29.6, -22.4, 14.2), dl(-41, -20, 12), [-49, 36, 56], [-51, 33, 38]]], ['wireC', [[65, 56.5, -20], [68, 54, -12], [58, 47, -4], [30, 45, -3], [-20, 44, -3], [-44, 38, 5], [-51, 31, 11]]], ['wireD', [[-14, 32, -13], [-17, 36, -9], [-30, 35, -6], [-46, 32, -3], [-51, 30, -1]]]];
export function loom(M) {      // гребёнка из фибры держит четыре наконечника в шаге клемм
  const b = B().add(box(4.6, 3.4, 50, .7), 'fibF', [COMB - 1.4, 28.3, 19.5]);
  WAY.forEach(([m], i) => { const [x, z] = LUGS[i]; b.add(tube(1.5, 3, 27.3, 28.1, 'y', 24, .15), 'pinF', [x, 0, z]).add(box(5, .8, 2.6, .2), 'pinF', [x + 4, 27.7, z]).add(cyl(1.5, 1.5, 5, 'x', 16), m, [x + 8, 28.3, z]).add(cyl(1.5, 1.5, 3.4, 'x', 16), m, [COMB + 2.2, 28.3, z]); });
  const o = b.done(M); o.userData.wires = WAY.map(([m, p], i) => { const w = mesh(tubePath([[COMB + 2, 28.3, LUGS[i][1]], [COMB + 6, 28.8, LUGS[i][1]], ...p.slice().reverse()].map(v => v.map(n => n * K)), 1.05 * K, 80, 8), M[m]); w.userData.wire = true; o.add(w); return w; }); return o;
}
class Bez extends T.Curve { constructor(...p) { super(); this.p = p; } getPoint(t, o = V(0, 0, 0)) { const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; o.set(0, 0, 0); this.p.forEach((q, i) => o.addScaledVector(q, w[i])); return o; } }
/* витой шнур: спираль вокруг кривой между гнездом и трубкой, пересчитывается, когда трубка движется */
export class Curl {
  constructor(M, turns = 30, seg = 12, m = 6) {
    this.n = turns * seg; this.turns = turns; this.m = m; const N = this.n + 1, ix = []; const g = this.g = new T.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, new T.BufferAttribute(new Float32Array(N * m * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(N * m * 2), 2)); g.setAttribute('grain', new T.BufferAttribute(new Float32Array(N * m * 4), 4));
    for (let j = 0; j < this.n; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m; ix.push(a, b, b + m, a, b + m, a + m); } g.setIndex(ix); this.mesh = mesh(g, M.cordF); this.mesh.frustumCulled = false; this.a = V(0, 0, 0); this.b = V(0, 0, 0);
  }
  // концы и направления в единицах сцены относительно детали; sag — насколько провисает, r — радиус витка
  set(a, da, b, db, sag, r = 4.4, w = 1.35) {
    const n = this.n, m = this.m, p = this.g.attributes.position.array, q = this.g.attributes.normal.array, c = new Bez(a, a.clone().addScaledVector(da, 1).add(V(0, -sag, 0)), b.clone().addScaledVector(db, 1).add(V(0, -sag, 0)), b), C = [], tm = V(), N = V(), X = V(), Y = V(), O = V(), D = V(), e = V();
    const L = c.getLengths(80), all = L[80], at = s => { let i = 1; while (i < 80 && L[i] < s * all) i++; return clamp((i - 1 + (s * all - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1])) / 80, 0, 1); };
    for (let j = 0; j <= n; j++) { const s = j / n, k = Math.min(1, s / .07, (1 - s) / .07), R = r * k * k * (3 - 2 * k) * K, t = at(s), o = c.getPoint(t), d = c.getTangent(t); if (!j) { X.set(0, 1, 0).addScaledVector(d, -d.y); if (X.lengthSq() < .01) X.set(0, 0, 1); X.normalize(); } else X.addScaledVector(d, -X.dot(d)).normalize(); Y.crossVectors(d, X); const f = s * this.turns * TAU; C.push(o.addScaledVector(X, Math.cos(f) * R).addScaledVector(Y, Math.sin(f) * R)); }
    for (let j = 0; j <= n; j++) { D.subVectors(C[Math.min(n, j + 1)], C[Math.max(0, j - 1)]).normalize(); if (!j) N.set(0, 1, .2); N.addScaledVector(D, -N.dot(D)).normalize(); O.crossVectors(D, N); for (let i = 0; i < m; i++) { const f = i / m * TAU, x = (j * m + i) * 3; e.copy(N).multiplyScalar(Math.cos(f)).addScaledVector(O, Math.sin(f)); q[x] = e.x; q[x + 1] = e.y; q[x + 2] = e.z; p[x] = C[j].x + e.x * w * K; p[x + 1] = C[j].y + e.y * w * K; p[x + 2] = C[j].z + e.z * w * K; } }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; this.g.computeBoundingSphere(); this.g.boundingBox = null;
  }
}
export function cord(M) {
  const o = new T.Group(), plug = () => B().add(lathe([[1.4, 0], [3.2, .4], [3.6, 2], [3.6, 9], [3, 11], [1.4, 12]], 'x', 28), 'rubF').add(cyl(2.2, 2.2, 7, 'x', 24), 'bezF', [-3, 0, 0]).add(cyl(1.4, 1.4, .3, 'x', 16), 'bakF', [-4, 0, 0]).done(M), a = plug(), b = plug(), c = new Curl(M);      // вилка смотрит в −x, шнур выходит в +x
  o.add(a, b, c.mesh); Object.assign(o.userData, { a, b, c }); return o;
}
