// Безынерционная катушка: размеры, материалы и детали. По чертежам US 4,676,450 (фиг. 3), US 4,005,832 (фиг. 1), US 4,279,387 (фиг. 2). Миллиметры.
// Вперёд, к шпуле, это −X: чертёж ведём по u = −x. Y вверх, к удилищу. +Z — сторона ручки, −Z — боковая крышка. Начало на оси шпинделя, над валом ручки.
import * as T from '../../vendor/three.js';
import { cyl, lathe, box, brick, ext, tube, knurl, poly, hole, tubePath, spring, gearShape, turned, Build } from '../kit.js';
import { matcap, texture, inked, caps, loadCaps } from '../materials.js';

export const PI = Math.PI, TAU = PI * 2, K = .1, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), at = (x, y, z) => [x * K, y * K, z * K], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const B = () => new Build(K), W = { bore: 2.15 };
export const L = (pts, n = 64) => lathe(pts.map(([r, u]) => [r, -u]).reverse(), 'x', n), ring = (r0, r1, a, b, n = 64, c = .15) => tube(r0, r1, -b, -a, 'x', n, c);
const face = (s, h, u, bevel = .1, seg) => turned(ext(s, h, bevel, seg).rotateY(PI / 2).translate(-(u + h / 2), 0, 0), 'x');      // плоская деталь поперёк шпинделя: (a, b) листа → z = −a, y = b

/* ---------- размеры ---------- */
// Коническая пара: у шестерни вала N зубьев, у ведущей втулки n. Вал ниже шпинделя на A, поэтому зубья идут не к центру, а по касательной к кругу A: у точки зацепления зуб лежит вдоль шпинделя
export const N = 47, n = 9, A = 8, R = 21.5, S = Math.sqrt(R * R - A * A), RP = S * n / N, RATIO = N / n;
// Ход шпули: 12 зубьев на валу крутят 26, палец колеса ходит в пазу ползуна
export const Z1 = 12, Z2 = 26, MOD = .8, OX = 15, OY = -5.5, THROW = 6, SLOW = Z1 / Z2;
export const PIV = 64, ARM = 13.6, SHUT = 50 * PI / 180, OPEN = -70 * PI / 180, ROD = 66, CRANK = 46, GRIP = 62, RING = { u: 104, y: 52.6 }, DRUM = { a: 66.7, b: 79.3, r0: 14.5, r1: 20.4 }, PAWL = { r: 13.4, a: 30 * PI / 180 }, TEETH = 12, REST = Math.PI + .5;
export const HEAD0 = Math.PI / 2;      // положение пальца колеса качания при нулевом угле вала

/* ---------- материалы ---------- */
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);
const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const corkMap = () => texture(512, 256, (g, w, h) => {
  const r = seeded(41); g.fillStyle = '#d6ad78'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) { g.globalAlpha = .1 + r() * .22; g.fillStyle = r() < .55 ? '#a9763f' : '#f0d2a2'; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 7, 1 + r() * 4, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 230; i++) { g.globalAlpha = .35 + r() * .5; g.fillStyle = r() < .7 ? '#5d3a1b' : '#3a2310'; g.beginPath(); g.ellipse(r() * w, r() * h, .8 + r() * 4.5, .6 + r() * 1.3, (r() - .5) * .9 + (r() < .3 ? 1.5 : 0), 0, 7); g.fill(); } g.globalAlpha = 1;
});
const laid = () => texture(64, 512, (g, w, h) => { const r = seeded(9); g.fillStyle = '#ff7a3c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = `rgba(120,28,0,${.38 + r() * .2})`; g.fillRect(0, y, w, 2.4); g.fillStyle = `rgba(255,214,180,${.3 + r() * .25})`; g.fillRect(0, y + 4, w, 1.6); } });
const FONT = (s, w = 700) => `${w} ${s}px -apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif`;
const words = (list, w, h, tint) => inked(w, h, g => list.forEach(([s, x, y, size, wt, sp]) => { g.font = FONT(size, wt); if (sp && 'letterSpacing' in g) g.letterSpacing = sp + 'px'; g.fillText(s, x, y); }), tint);
export function looks(M) {
  if (M.rlBody) return; const teal = () => matcap('satin', { tint: [.13, .43, .5], shade: [.5, .54, .6] });
  Object.assign(M, {
    rlBody: teal(), rlShell: teal(), rlRotor: matcap('satin', { tint: [1.02, .95, .8], shade: [.62, .58, .54] }), polish: M.polish || matcap('polish', { shade: [.6, .6, .63] }), gilt: M.gilt || matcap('gilt', { grain: [.1, .04, 30], shade: [.56, .5, .42] }),
    satinAlu: matcap('satin', { grain: [.14, .06, 30], tint: [1.1, 1.1, 1.12], shade: [.58, .59, .62] }), blackAlu: M.blackAlu || matcap('blackAlu', { grain: [.1, .05, 28], tint: [1.35, 1.35, 1.4], shade: [.6, .6, .62] }),
    cork: matcap('porcelain', { map: corkMap(), tint: [1.02, 1, .98], shade: [.66, .62, .6] }), rlLine: matcap('porcelain', { map: laid(), tint: [1.05, 1, 1], shade: [.66, .58, .56] }), rlCord: matcap('porcelain', { color: 0xff5a20, tint: [1.15, 1.1, 1.1], shade: [.8, .74, .72] }),
    rlLid: matcap('satin', { grain: [.12, .05, 30], tint: [.84, .86, .9], shade: [.56, .57, .6] }),
    grease: matcap('porcelain', { color: 0xe9d08a, tint: [1.05, 1.02, .9], shade: [.75, .72, .66] }), felt: matcap('rubber', { tint: [2.5, 2.35, 2.2], shade: [.66, .66, .66] }), wrap: matcap('silicone', { shade: [.55, .45, .45] }),
    rlInk: words([['0.25 mm  /  150 m', 512, 64, 62, 700, 3]], 1024, 128, [.96, .98, 1]), rlGear: words([['5.2 : 1', 256, 96, 92, 700, 2], ['ONE BALL BEARING', 256, 176, 30, 600, 5]], 512, 256, [.92, .98, 1]), rlDrag: inked(256, 256, g => { g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(128, 128, 98, -2.5, -.64); g.stroke(); g.beginPath(); g.moveTo(206, 52); g.lineTo(207, 71); g.lineTo(188, 68); g.stroke(); g.font = FONT(34, 700); g.fillText('DRAG', 128, 206); }, [1.05, .98, .82]),
  });
}

/* ---------- тела по сечениям ---------- */
export function loft(rings, { ends = [1, 1], crease = .6, skip, along = 'x' } = {}) {
  let P = []; const m = rings[0].length, tri = (...q) => P.push(q), mid = r => r.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m, s[2] + p[2] / m], [0, 0, 0]);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < m; i++) { if (skip?.(i, j)) continue; const e = (i + 1) % m, a = rings[j][i], b = rings[j][e], c = rings[j + 1][e], d = rings[j + 1][i]; tri(a, b, c); tri(a, c, d); }
  if (ends[0]) { const r = rings[0], c = mid(r); for (let i = 0; i < m; i++) tri(c, r[(i + 1) % m], r[i]); } if (ends[1]) { const r = rings.at(-1), c = mid(r); for (let i = 0; i < m; i++) tri(c, r[i], r[(i + 1) % m]); }
  let vol = 0; for (const [a, b, c] of P) vol += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); if (vol < 0) P = P.map(([a, b, c]) => [a, c, b]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P.flat(2), 3)); const q = T.toCreasedNormals(g, crease); q.userData.along = along; return q;
}
export const curve = (keys, m) => { const c = keys[0].map((_, i) => new T.CatmullRomCurve3(keys.map((k, j) => V(j, k[i], 0)), false, 'catmullrom', .5)); return Array.from({ length: m + 1 }, (_, i) => c.map(q => q.getPoint(i / m).y)); };      // плавно через ключевые сечения
export const oval = (a, b, m = 40, e = 2.6) => Array.from({ length: m }, (_, i) => { const t = i / m * TAU, c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** (2 / e) * a, Math.sign(s) * Math.abs(s) ** (2 / e) * b]; });
// дно и стенки корпуса: выпуклая оболочка четырёх кругов, k — отступ внутрь
const BODY = [[0, -8, 28.5], [22.5, 4, 12], [-27, 16, 4], [-27, -20, 4]], M0 = 132;
const outline = (k, z) => Array.from({ length: M0 }, (_, i) => { const a = i / M0 * TAU, c = Math.cos(a), s = Math.sin(a), q = BODY.reduce((b, w) => w[0] * c + w[1] * s + w[2] > b[0] * c + b[1] * s + b[2] + 1e-6 ? w : b); return [q[0] + c * (q[2] - k), q[1] + s * (q[2] - k), z]; });
const circle = (x, y, r, z) => Array.from({ length: M0 }, (_, i) => { const a = i / M0 * TAU; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; });
const FRONT = (() => { const o = outline(0, 0); return i => o[i][0] < -30.5 && Math.abs(o[i][1] - o[(i + 1) % M0][1]) > 20; })();      // передняя стенка плоская и с отверстием, её делаем отдельно
export const SCREWS = [[-25.3, 14.2], [-25.3, -18.2], [27, 7.2]];
const flats = (r, f, h = []) => { const a = Math.acos(f / r), s = new T.Shape(); s.absarc(0, 0, r, a, PI - a, false); s.absarc(0, 0, r, PI + a, TAU - a, false); s.closePath(); s.holes.push(...h); return s; };      // круг с двумя лысками, лыски вверху-внизу листа повёрнуты к оси a
const flatHole = (r, f) => new T.Path(flats(r, f).getPoints(10).reverse());

/* ---------- детали ---------- */
function frame(M) {
  const b = B(), X = 'rlShell', Y = 'rlBody';
  b.add(loft([circle(0, -8, 7, 14.4), outline(7.3, 14.4), outline(7, 14.1), outline(6.4, 14.1), outline(6.1, 14.4), outline(5.4, 14.4), outline(5, 14.4), outline(2.6, 14.2), outline(1, 13.3), outline(0, 11.6), outline(0, -13.5), outline(3, -13.5), outline(3, 11), outline(3.4, 11), circle(0, -8, 7, 11)], { ends: [0, 0], skip: (i, j) => (j === 9 || j === 11) && FRONT(i), crease: .5 }), X);
  const wall = new T.Shape([[-11, -20.6], [13.5, -20.6], [13.5, 16.6], [-11, 16.6]].map(p => new T.Vector2(...p))); wall.holes.push(hole(0, 0, 6.2)); b.add(face(wall, 3, 28, 0), X);
  b.add(tube(6.4, 9.6, 10.4, 19.4, 'z', 48, .5), X, [0, -8, 0]).add(tube(9.4, 11.6, 14, 15.1, 'z', 64, .3), 'satinAlu', [0, -8, 0]).add(tube(4.6, 6.4, 10.4, 16, 'z', 40), 'brassSatin', [0, -8, 0]);
  for (const [x, y] of SCREWS) b.add(tube(1.1, 2.6, -13.4, 11.2, 'z', 24), X, [x, y, 0]).add(cyl(1.1, 1.1, .3, 'z', 20), 'dark', [x, y, -8]);
  b.add(cyl(4, 4, 1.5, 'z', 32), X, [OX, OY, 10.4]).add(cyl(2.1, 2.1, 5.4, 'z', 28), 'ground', [OX, OY, 8.4]).add(box(25, 2.2, 5.4, .4), X, [15.4, 8.5, 8.5]);      // ось колеса качания и направляющая ползуна
  // фланец с гнездом подшипника и упор, о который захлопывается дужка
  b.add(L([[6.2, 28.4], [26.9, 28.4], [27.5, 29], [27.5, 30.9], [26.9, 31.5], [16, 31.5], [15.5, 32], [15.5, 37.6], [15.1, 38], [11.3, 38], [11.05, 37.7], [11.05, 31], [6.2, 31], [6.2, 28.4]], 96), Y);
  b.add(loft(Array.from({ length: 19 }, (_, i) => { const a = (215 - i * 3.6) * PI / 180, h = 31.2 + 2.7 * smooth(0, 13, i) * (1 - smooth(16.5, 18, i)); return [[24.4, 31.2], [27.3, 31.2], [27.3, h + .01], [24.4, h + .01]].map(([r, u]) => [-u, Math.cos(a) * r, Math.sin(a) * r]); }), { crease: .5 }), 'polish');
  b.add(loft(curve([[16.9, .25, 15.6, 7.1], [20, .4, 14.4, 6.9], [27, 0, 9.6, 5.8], [36, -1.4, 6.6, 4.7], [46, -3, 6.2, 4.3], [51.5, -3.8, 8, 4.7], [55.4, -4, 13.5, 6.2]], 24).map(([y, x, a, c]) => oval(a, c).map(([p, q]) => [x + p, y, .4 + q]))), Y);
  // лапка: жёлоб под трубку удилища, к концам тоньше и уже
  b.add(loft(Array.from({ length: 33 }, (_, i) => { const k = i / 16 - 1, w = .8 * (1 - Math.abs(k) ** 3 * .56), t = 2.6 - 1.7 * k * k, x = -4 + 30 * Math.sign(k) * Math.abs(k), p = []; for (let j = 0; j <= 12; j++) { const a = lerp(-w, w, j / 12); p.push([x, ROD - Math.cos(a) * 9.15, Math.sin(a) * 9.15]); } for (let j = 12; j >= 0; j--) { const e = j / 12 * 2 - 1, a = w * e * .985, q = 9.15 + t * (1 - e ** 4 * .75); p.push([x, ROD - Math.cos(a) * q, Math.sin(a) * q]); } return p; }), { crease: .7 }), Y);
  return b.done(M);
}
function bearing(M) {
  const b = B().add(L([[9.5, 31.1], [10.7, 31.1], [11, 31.4], [11, 37.6], [10.7, 37.9], [9.5, 37.9], [9.3, 37.6], [9.3, 36], [9.7, 34.5], [9.3, 33], [9.3, 31.4], [9.5, 31.1]], 72), 'ground').add(L([[4.05, 31.3], [4.3, 31.1], [5.5, 31.1], [5.7, 31.4], [5.7, 33], [5.3, 34.5], [5.7, 36], [5.7, 37.6], [5.5, 37.9], [4.3, 37.9], [4.05, 37.7], [4.05, 31.3]], 56), 'ground').add(ring(6.7, 8.4, 33.1, 35.9, 56), 'brassSatin');
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.add(new T.SphereGeometry(1.95, 20, 14), 'polish', [-34.5, Math.cos(a) * 7.5, Math.sin(a) * 7.5]); } return b.done(M);
}
export const PS = [90, 210, 330].map(a => [Math.cos(a * PI / 180) * 13.3, Math.sin(a * PI / 180) * 13.3]), PP = [Math.cos(PAWL.a) * PAWL.r, Math.sin(PAWL.a) * PAWL.r];      // винты шайбы и ось собачки: [y, z]
function plate(M) {
  const s = new T.Shape(); s.absarc(0, 0, 15.3, 0, TAU, false); s.holes.push(hole(0, 0, 9.3), ...PS.map(([y, z]) => hole(-z, y, 1)), hole(-PP[1], PP[0], .9));
  return B().add(face(s, 1.2, 38, .15, 40), 'satinAlu').done(M);
}
const wormy = (r, a, b, p) => { const o = [[0, a]]; for (let u = a; u < b - .01; u += p) o.push([r - .28, u], [r, u + p / 2]); o.push([r - .28, b], [0, b]); return o; };      // резьба: гребешки вдоль u
const threads = (r, a, b, p, r0) => { const o = [[r0, a]]; for (let u = a; u < b - .01; u += p) o.push([r - .3, u], [r, u + p / 2]); o.push([r - .3, b], [r0, b], [r0, a]); return L(o, 40); };
function pinion(M) {
  const m = 2 * RP / n, g = new T.Shape(); for (let i = 0; i < n; i++) for (const [k, q] of [[-.28, RP - 1.15 * m], [-.12, RP + .95 * m], [.12, RP + .95 * m], [.28, RP - 1.15 * m]]) { const a = PI / n + (i + k) / n * TAU; g[i || k > -.28 ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }      // зуб тоньше обычного: иначе задевает зубья колеса
  g.closePath(); g.holes.push(hole(0, 0, W.bore));
  return B().add(face(g, 11, 14.6, .12), 'brass').add(L([[W.bore, 25.4], [5, 25.4], [5.3, 25.7], [5.3, 30.6], [5, 30.95], [4, 31], [4, 38.4], [W.bore, 38.4], [W.bore, 25.4]], 48), 'brass').add(face(flats(4, 3.1, [hole(0, 0, W.bore)]), 9.6, 38.2, .12), 'brass').add(cyl(.42, .42, .16, 'x', 14), 'mark', [-54.25, 0, 2.75]).add(threads(3.45, 47.6, 54.2, .8, W.bore), 'brass').done(M);
}
function ratchet(M) {
  const s = new T.Shape(), st = TAU / TEETH; for (let i = 0; i < TEETH; i++) for (let j = 0; j <= 6; j++) { const a = (i + j / 6) * st + PI / 2, r = 7 + 1.8 * j / 6; i + j ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); s.holes.push(flatHole(4.12, 3.2));
  return B().add(face(s, 1.7, 39.6, .12), 'steel').add(ring(4.12, 5.5, 38, 39.7, 40), 'steel').done(M);
}
// Собачка в покое: кончик на дне зуба. Начало в оси, лист (z, y)
export const TIP = (() => { const a = PAWL.a - 41 * PI / 180, r = 7.15; return [Math.cos(a) * r - PP[0], Math.sin(a) * r - PP[1]]; })();
function pawl(M) {
  const [y, z] = TIP, l = Math.hypot(y, z), d = [-z / l, y / l], q = [-d[1], d[0]], P = (f, s) => new T.Vector2(d[0] * f + q[0] * s, d[1] * f + q[1] * s), s = new T.Shape(), a0 = Math.atan2(d[1], d[0]); s.absarc(0, 0, 2.3, a0 + 1.1, a0 + TAU - 1.1, false); for (const p of [P(l - 2.2, -1.5), P(l, -1), P(l, .15), P(l - 2.2, 1.5)]) s.lineTo(p.x, p.y); s.closePath(); s.holes.push(hole(0, 0, 1));
  const o = B().add(face(s, 1.6, 0, .15), 'steel').done(M), w = [], c = 5; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 2.2 + a0 + PI; w.push([-1.75 - i / 40 * .9, Math.sin(a) * 1.75, -Math.cos(a) * 1.75]); } const tail = [d[0] * c + q[0] * 1.7, d[1] * c + q[1] * 1.7]; w.push([-2.3, tail[1], -tail[0]], [-1.2, tail[1], -tail[0]]);
  o.add(B().add(tubePath(w, .24, 120, 6), 'spring').done(M)); return o;
}
function osc(M) {      // колесо качания с пальцем и стопорной шайбой
  const g = gearShape(Z2, MOD, PI / Z2 + Math.atan2(OY + A, OX) + PI); g.holes.push(hole(0, 0, 2.15)); for (let i = 0; i < 5; i++) { const a = HEAD0 + (i + .5) / 5 * TAU + .1; g.holes.push(hole(Math.cos(a) * 6.3, Math.sin(a) * 6.3, 1.7)); }
  const o = B().add(turned(ext(g, 2.4, .12), 'z'), 'brassSatin', [0, 0, 8.25]).add(tube(2.15, 3.8, 6.9, 9.5, 'z', 32), 'brassSatin').add(cyl(1.5, 1.5, 5.2, 'z', 28), 'ground', [Math.cos(HEAD0) * THROW, Math.sin(HEAD0) * THROW, 5.4]).add(cyl(2.3, 2.3, .8, 'z', 28), 'brassSatin', [Math.cos(HEAD0) * THROW, Math.sin(HEAD0) * THROW, 6.8]).done(M);
  const c = new T.Shape(); c.absarc(0, 0, 3.5, .45, TAU - .45, false); c.absarc(0, 0, 1.75, TAU - .75, .75, true); c.closePath(); const clip = B().add(turned(ext(c, .6, .08), 'z'), 'spring', [0, 0, 6.35]).done(M); o.add(clip); o.userData.clip = clip; return o;
}
function slider(M) {
  const s = new T.Shape([[-4, -15], [4, -15], [4, 12], [-4, 12]].map(p => new T.Vector2(...p))), h = new T.Path(), y0 = OY - THROW - .3, y1 = OY + THROW + .3, r = 1.62; h.absarc(0, y0, r, 0, -PI, true); h.absarc(0, y1, r, -PI, -TAU, true); h.closePath(); s.holes.push(h);
  const c = new T.Shape([[-4.4, -3.4], [2.7, -3.4], [2.7, 3.2], [-4.4, 3.2]].map(p => new T.Vector2(...p))), b = B(); c.holes.push(hole(0, 0, 1.95));      // две щёки, между ними скоба держит шпиндель
  for (const x of [-2.6, 2.6]) b.add(ext(c, 2.8, .25).rotateY(PI / 2), 'zinc', [x, 0, 0]);
  return b.add(ext(s, 2.2, .25), 'zinc', [0, 0, 4.3]).add(box(8, 1.8, 6, .3), 'zinc', [0, 6.3, 6]).add(box(8, 1.8, 6.4, .3), 'zinc', [0, 10.7, 5.4]).done(M);
}
function spindle(M) {      // за канавку у хвоста его держит скоба, как на фиг. 3
  const o = B().add(L([[0, -20.5], [1.6, -20.5], [1.9, -20.1], [1.9, -OX - .55], [1.4, -OX - .55], [1.4, -OX + .55], [1.9, -OX + .55], [1.9, 61.6], [0, 61.6]], 32), 'ground').add(L([[0, 61.4], [3.9, 61.4], [4.3, 61.8], [4.3, 63.3], [3.9, 63.8], [0, 63.8]], 40), 'ground').add(face(flats(2.9, 2.2), 16.4, 63.6, .15), 'ground').add(L(wormy(2.1, 80, 88, .8), 32), 'ground').done(M);
  const c = new T.Shape(); c.moveTo(-3, -2.9); c.lineTo(0, -2.9); c.absarc(0, 0, 2.9, -PI / 2, PI / 2, false); c.lineTo(-3, 2.9); c.lineTo(-3, 1.45); c.lineTo(0, 1.45); c.absarc(0, 0, 1.45, PI / 2, -PI / 2, true); c.lineTo(-3, -1.45); c.closePath();
  const clip = B().add(ext(c, .8, .1).rotateY(PI / 2), 'blued', [OX, 0, 0]).done(M); o.add(clip); o.userData.clip = clip; return o;
}
function gear(M) {      // вал ручки: торцевая шестерня и малая шестерня хода
  const b = B(), sq = new T.Path([[-2.65, -2.65], [-2.65, 2.65], [2.65, 2.65], [2.65, -2.65]].map(p => new T.Vector2(...p))), c = new T.Shape(); c.absarc(0, 0, 4.5, 0, TAU, false); c.holes.push(sq);
  b.add(turned(ext(c, 32, .2, 32), 'z'), 'steel', [0, 0, -1.2]);
  b.add(lathe([[4.4, -9.4], [6.6, -9.4], [7, -9], [8, -7.4], [17.6, -7.1], [18.2, -7.7], [23.2, -7.7], [23.6, -7.3], [23.6, -5.1], [23.4, -4.9], [18, -4.9], [17.6, -5.3], [8.4, -5.3], [7.2, -4.4], [6.4, -3], [4.4, -3], [4.4, -9.4]], 'z', 96), 'zinc');
  // зуб: брусок вдоль касательной к кругу A, к центру уже, как у настоящей торцевой шестерни
  const tooth = (() => { const q = (s, z, k) => { const w = s * TAU / N * k / 2; return [[-s, A - w, z], [-s, A + w, z]]; }, ring4 = s => { const [a, d] = q(s, -5, .6), [b2, c2] = q(s, -3.05, .22); return [a, d, c2, b2]; }; return loft([ring4(17.1), ring4(19.2), ring4(22)], { crease: .3 }); })();
  for (let i = 0; i < N; i++) b.add(tooth, 'zinc', [0, 0, 0], [0, 0, i / N * TAU]);
  const g = gearShape(Z1, MOD, Math.atan2(OY + A, OX)); g.holes.push(hole(0, 0, 4)); b.add(turned(ext(g, 2.6, .12), 'z'), 'steel', [0, 0, 8.25]);
  const o = b.done(M), r = seeded(5), f = B(); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + r() * .2, q = 19 + r() * 2.6; f.add(new T.SphereGeometry(1, 14, 10), 'grease', [Math.cos(a) * q, Math.sin(a) * q, -3.3], [0, 0, a + r()], [1.5 + r() * 1.4, .9 + r() * .7, .62]); }
  const fat = f.done(M); o.add(fat); o.userData.fat = fat; return o;
}
function cover(M) {
  const edge = (k, z) => outline(k, z).map(([x, y, q]) => [Math.max(x, k * 1.3 - 28.5), y, q]);      // спереди стоит фланец, крышка встаёт к нему вплотную
  const b = B().add(loft([circle(0, -8, 7, -13.5), edge(.2, -13.5), edge(.2, -15.4), edge(.9, -16.3), edge(2, -16.6), edge(2.5, -16.6), edge(4.6, -16.6), edge(5, -16.2), edge(5.6, -16.2), edge(6, -16.6), circle(0, -8, 7, -16.6)], { ends: [0, 0], crease: .5 }), 'rlShell');
  b.add(tube(6.4, 9.4, -19.6, -12, 'z', 48, .5), 'rlBody', [0, -8, 0]).add(tube(4.6, 6.4, -17.4, -11, 'z', 40), 'brassSatin', [0, -8, 0]);
  const o = b.done(M), p = new T.Mesh(new T.PlaneGeometry(23 * K, 11.5 * K), M.rlGear); p.rotation.y = PI; p.position.set(...at(1.5, -24, -16.68)); p.userData.noGhost = true; o.add(p); return o;
}
// Ротор: чашка на втулке с лысками и два плеча. Плечо с роликом смотрит в +Z
function rotor(M) {
  const b = B(), Y = 'rlRotor', c = new T.Shape(); c.absarc(0, 0, 5.7, 0, TAU, false); c.holes.push(flatHole(4.12, 3.2));
  b.add(L([[5.5, 41.5], [7.2, 41.5], [7.4, 41.8], [7.6, 44.3], [18.3, 44.3], [18.6, 44], [18.6, 35.9], [18.9, 35.7], [25.8, 35.7], [26.2, 36], [26.2, 37.4], [25.6, 38], [21, 38.5], [20.5, 39], [20.5, 51.5], [20.1, 52], [19, 52], [18.6, 51.6], [18.6, 47.4], [18.2, 47], [7.6, 47], [7.2, 47.8], [5.5, 47.8], [5.5, 41.5]], 96), Y).add(face(c, 6.3, 41.5, .1, 24), 'satinAlu').add(cyl(.6, .6, .2, 'x', 16), 'mark', [-47.85, 0, 6.6]);
  const arm = (s, groove) => { const us = [35.7, 36.6, 38.4, 38.5, 41, 45, 50, 55, 60, 65.4, 68.4, 70.4, 72, 72.1, 73.1, 73.6], half = u => u < 45 ? lerp(12, 9, smooth(35.7, 45, u)) : u < 65.4 ? lerp(9, 8.4, (u - 45) / 20.4) : 8.4 * Math.sqrt(Math.max(.02, 1 - ((u - 65.4) / 8.4) ** 2));
    const rings = []; for (const u of us) { const w = half(u), r0 = u < 38.45 ? 21 : 25.6, top = 31 - (u < 36 ? .5 : u > 73 ? .5 : 0), q = Math.min(6.7, w - 1.2), cut = groove && u <= 72 ? 26.4 : top, p = []; for (let i = 0; i <= 8; i++) { const t = lerp(-w, w, i / 8); p.push([t * (u < 38.45 ? .82 : .97), Math.sqrt(Math.max(1, r0 * r0 - t * t))]); } const edge = 29.6; p.push([w, Math.max(edge, p[8][1] + .2)], [w - .9, top], [q, top], [q, cut], [q - .01, cut], [-q + .01, cut], [-q, cut], [-q, top], [-w + .9, top], [-w, Math.max(edge, p[0][1] + .2)]); rings.push(p.map(([t, z]) => [-u, t * s, z * s])); if (groove && u === 69) rings.push(p.map(([t, z], i) => [-u - .01, t * s, (i >= 12 && i <= 15 ? top : z) * s])); }
    return loft(rings, { crease: .5 }); };
  b.add(arm(1, true), Y).add(tube(1.3, 2.9, 26.3, 31, 'z', 32, .25), Y, [-PIV, 0, 0]).add(arm(-1), Y).add(box(1.6, 5, 3.6, .3), Y, [-41, 0, 28]).add(tube(.8, 2, 26, 30.95, 'z', 24, .1), Y, [-38.6, 0, 0]);      // стойка под винт крышки
  for (const s of [-1, 1]) b.add(box(15, 3, 1.4, .5), 'satinAlu', [-51, s * 4, -31]);      // накладки на втором плече
  return b.done(M);
}
const nut = M => { const s = new T.Shape(); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6, r = 6.3; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); s.holes.push(hole(0, 0, 3.4)); const o = B().add(face(s, 4, 48, .4), 'polish').add(ring(3.4, 5.2, 51.9, 52.3, 40), 'ground').done(M), g = new T.Group(); g.add(o); g.userData.in = o; return g; };
/* Мёртвая точка. Пружина упирается одним концом в гнездо SEAT, другим в палец на диске дужки: пройдя линию «гнездо — шарнир», она толкает уже в другую сторону.
   Открываясь, кулачок CAM отодвигает рычаг назад, к упору на корпусе; ротор повернулся — упор возвращает рычаг, тот проталкивает дужку за мёртвую точку. Углы от рычага дужки, как фиг. 2 у US 4,279,387 */
export const SEAT = 42, PIN = { r: 4.5, a: 238 * PI / 180 }, CAM = { r: 6.9, a: 293 * PI / 180, w: 1.2 }, COIL = 17, NOSE = 59.85, HEEL = 34.1;
export const pinAt = q => [PIV + Math.cos(q + PIN.a) * PIN.r, Math.sin(q + PIN.a) * PIN.r], pushed = q => q > -.6 ? 0 : Math.max(0, NOSE - (PIV + Math.cos(q + CAM.a) * CAM.r - CAM.w));
export const STOP = a => { const i = (215 - a * 180 / PI) / 3.6; return i < 0 || i > 18 ? 31.5 : 31.2 + 2.7 * smooth(0, 13, i) * (1 - smooth(16.5, 18, i)); };      // высота упора под углом a от верха к +Z
function snap(M) {
  const o = new T.Group(), s = B().add(spring(1.5, COIL, 9, .32), 'spring').done(M), r = B().add(cyl(.7, .7, 12, 'x', 16), 'ground', [6, 0, 0]).add(cyl(1.8, 1.8, .7, 'x', 24), 'ground', [.1, 0, 0]).done(M), e = B().add(cyl(.7, .7, 6, 'x', 16), 'ground', [-3.4, 0, 0]).add(cyl(1.8, 1.8, .7, 'x', 24), 'ground', [-1.7, 0, 0]).add(tube(1, 1.7, -1, 1, 'z', 24, .1), 'ground').done(M);
  s.position.x = .5 * K; o.add(s, r, e); o.userData.s = s; o.userData.e = e; return o;
}
const kick = M => B().add(box(NOSE - HEEL, 4.2, .9, .2), 'steel', [-(NOSE + HEEL) / 2, 0, 26.95]).add(box(1.4, 4.2, 4, .3), 'steel', [-HEEL - .7, 0, 25.4]).done(M);
// Крышка плеча закрывает канал пружины и рычага
const lid = M => { const s = new T.Shape(), p = [[-55.6, -6.5], [-37, -6.5], [-36, -5.6], [-36, 5.6], [-37, 6.5], [-55.6, 6.5]]; s.moveTo(...p[0]); p.slice(1).forEach(q => s.lineTo(...q)); s.absarc(-PIV, 0, 10.6, .66, -.66, true); s.closePath(); s.holes.push(hole(-38.6, 0, .95)); return B().add(ext(s, .9, .2), 'rlLid', [0, 0, 31.4]).done(M); };
/* Дужка. Нулевое положение — рычаг вперёд, начало в оси шпинделя против шарниров; крутится вокруг Z */
function arm(M) {
  const b = B();
  b.add(lathe([[1.95, 31.95], [7.4, 31.95], [7.8, 32.3], [7.8, 34.4], [7, 35.4], [3.9, 35.6], [3.9, 34.6], [1.95, 34.6], [1.95, 31.95]], 'z', 56), 'satinAlu');
  b.add(loft(curve([[0, 33.4, 6.6, 1.6], [4, 33.6, 6.2, 1.7], [8, 33.9, 4.9, 1.6], [11.4, 34.1, 4.3, 1.5], [ARM, 34.2, 4.1, 1.4], [ARM + 3, 34.2, 2.9, 1.1], [ARM + 4.1, 34.2, 1.2, .7]], 22).map(([f, z, w, t]) => oval(w, t, 28, 3).map(([a, c]) => [-f, a, z + c]))), 'satinAlu');
  const e = (d, r, z0, z1, rr, m) => b.add(cyl(rr, rr, z1 - z0, 'z', 24), m, [-Math.cos(d) * r, Math.sin(d) * r, (z0 + z1) / 2]);
  e(PIN.a, PIN.r, 28, 32.1, .95, 'ground'); e(CAM.a, CAM.r, 26.7, 32.1, CAM.w, 'satinAlu');      // палец пружины и кулачок рычага
  return b.add(cyl(1.7, 1.7, 5.4, 'z', 24), 'ground', [-ARM, 0, 31]).done(M);
}
const roller = M => B().add(lathe([[1.75, 28.3], [3.6, 28.3], [3.8, 28.6], [3.1, 29.3], [2.7, 30.4], [3.1, 31.5], [3.8, 32.2], [3.6, 32.5], [1.75, 32.5], [1.75, 28.3]], 'z', 48), 'gilt', [-ARM, 0, 0]).done(M);
export const WIRE = [[ARM, 26.4], [ARM + 3.4, 26.6], [24, 23.8], [32.4, 16.5], [37, 6.5], [38, -4], [35.2, -15.6], [28, -24.6], [17, -30.6], [8, -33], [2.6, -33.4]];
function bail(M) {
  const b = B().add(lathe([[0, 24.4], [2, 24.5], [3.2, 25.4], [3.7, 27], [3.7, 27.9], [3.4, 28.2], [0, 28.2]], 'z', 40), 'polish', [-ARM, 0, 0]).add(tubePath(WIRE.map(([f, z]) => [-f, 0, z]), .95, 110, 12), 'polish').add(cyl(1.5, .95, 5, 'x', 20), 'polish', [-ARM - 4.6, 0, 26.7], [0, -.05, 0]);
  return b.add(lathe([[1.95, -34.6], [3.9, -34.6], [3.9, -35.6], [7, -35.4], [7.8, -34.4], [7.8, -32], [7.4, -31.6], [1.95, -31.6], [1.95, -34.6]], 'z', 56), 'satinAlu').done(M);
}
// Шпуля стоит на месте: юбка, барабан с леской, передний борт
function spool(M) {
  const o = B().add(L([[22.4, 45], [23.7, 45], [24, 45.3], [24, 47], [23.75, 47.2], [23.75, 48], [24, 48.2], [24, 60], [23.75, 60.2], [23.75, 61], [24, 61.2], [24, 64.6], [23.5, 65.6], [21, 66.2], [DRUM.r0 + .6, 66.6], [DRUM.r0, 67.2], [DRUM.r0, 78.8], [DRUM.r0 + .6, 79.4], [21.6, 79.8], [22.4, 80.2], [22.4, 83], [20.6, 85.4], [18.4, 86], [14.6, 86], [14.2, 85.6], [12.4, 85], [12.2, 84.6], [12.2, 70.6], [12, 70.4], [3.05, 70.4], [3.05, 64], [21.4, 64], [22.4, 63], [22.4, 45]], 96), 'satinAlu').add(ring(22.2, 23.5, 80.1, 83.1, 96, .5), 'gilt').done(M);
  const pack = B().add(L([[DRUM.r0 - .2, DRUM.a], [DRUM.r1 - .5, DRUM.a], [DRUM.r1 + .1, DRUM.a + 3], [DRUM.r1 + .15, (DRUM.a + DRUM.b) / 2], [DRUM.r1 + .1, DRUM.b - 3], [DRUM.r1 - .5, DRUM.b], [DRUM.r0 - .2, DRUM.b]], 96), 'rlLine').done(M), g = pack.children[0].geometry, p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, Math.atan2(p.getZ(i), p.getY(i)) / TAU, -p.getX(i) / K / 6.4);
  pack.children[0].castShadow = false; const w = new T.Group(); w.add(pack); o.add(w); o.userData.pack = w;
  o.add(band(24.06, 40, 5, 54.5, 1.05, M.rlInk)); return o;
}
// надпись по окружности юбки: верх букв вперёд, a — угол середины от верха к зрителю
function band(r, w, h, u, a, mat) {
  const P = [], U = [], I = [], m = 28; for (let i = 0; i <= m; i++) for (const k of [0, 1]) { const q = a - (i / m - .5) * w / r; P.push(-(u + (k - .5) * h) * K, Math.cos(q) * r * K, Math.sin(q) * r * K); U.push(i / m, k); } for (let i = 0; i < m; i++) { const j = i * 2; I.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const o = new T.Mesh(g, mat); o.userData.noGhost = true; return o;
}
// Пакет тормоза: сукно, шайба с лысками на шпинделе, сукно, шайба, сукно
export const PACK = [[70.5, 1.1, 'felt'], [71.65, .8, 'ground'], [72.5, 1.1, 'felt'], [73.65, .8, 'ground'], [74.5, 1.1, 'felt']];
function washers(M) {
  const o = new T.Group(); PACK.forEach(([u, h, m]) => { const s = new T.Shape(); s.absarc(0, 0, m === 'felt' ? 11.6 : 11.3, 0, TAU, false); s.holes.push(m === 'felt' ? hole(0, 0, 4.2) : flatHole(3, 2.3)); if (m !== 'felt') for (let i = 0; i < 6; i++) s.holes.push(hole(Math.cos(i * PI / 3) * 7.6, Math.sin(i * PI / 3) * 7.6, 1.3)); const w = B().add(face(s, h, u, .1, 36), m).done(M); o.add(w); }); return o;
}
function knob(M) {
  const b = B().add(L([[2.2, 75.8], [10.8, 75.8], [11.2, 76.2], [11.2, 85], [2.2, 85], [2.2, 75.8]], 64), 'satinAlu').add(L([[2.2, 86.6], [13, 86.6], [13.4, 87], [13.4, 90], [12.6, 90.9], [2.2, 91.2], [2.2, 86.6]], 72), 'blackAlu').add(L([[11, 84.8], [11.6, 85], [11.6, 86.8], [11, 86.8]], 64), 'blackAlu').add(knurl(13.75, -89.8, -87.2, 60, 2, .42, 'x'), 'blackAlu');
  b.add(box(3.4, 5.4, 21, 1.3), 'gilt', [-91.8, 0, 0]).add(cyl(1.9, 1.9, .3, 'x', 24), 'dark', [-93.45, 0, 0]); const o = b.done(M);
  const p = new T.Mesh(new T.PlaneGeometry(24 * K, 24 * K), M.rlDrag); p.rotation.y = -PI / 2; p.position.x = -91.28 * K; p.userData.noGhost = true; o.add(p); return o;
}
// Ручка: гранёный вал насквозь через шестерню, рычаг отогнут наружу, чтобы не задеть ротор. Начало на оси вала, рычаг вверх по +Y
function handle(M) {
  const b = B().add(ext(new T.Shape([[-2.5, -2.5], [2.5, -2.5], [2.5, 2.5], [-2.5, 2.5]].map(p => new T.Vector2(...p))), 37, .5), 'ground', [0, 0, 1.2], [0, 0, -REST]).add(lathe([[0, 19.8], [6.3, 19.8], [6.6, 20.2], [6.6, 21.6], [5.6, 22.6], [4.7, 26], [4.6, 31], [5.4, 32.4], [0, 32.4]], 'z', 48), 'satinAlu').add(cyl(1.5, 1.5, .4, 'z', 20), 'dark', [0, 0, -17.35]);
  b.add(loft(curve([[-6.4, 34.6, 2.6, 1.4], [-5, 34.6, 4.6, 2.2], [0, 34.7, 5.7, 2.6], [9, 35.6, 4.9, 2.4], [21, 39.4, 4.2, 2.2], [33, 43, 4, 2.1], [CRANK - 4, 44.6, 4.4, 2.1], [CRANK + 2, 44.8, 4.2, 2], [CRANK + 5, 44.8, 2, 1.2]], 40).map(([y, z, w, t]) => oval(w, t, 32, 3.4).map(([a, c]) => [a, y, z + c])), { along: 'y' }), 'satinAlu');
  return b.add(lathe([[0, 37], [3, 37], [3.3, 37.3], [2.6, 38], [0, 38.1]], 'z', 32), 'satinAlu').add(cyl(2, 2, 27, 'z', 28), 'ground', [0, CRANK, 59.5]).add(cyl(3.6, 3.6, 1, 'z', 32), 'ground', [0, CRANK, 47.2]).done(M);
}
const grip = M => B().add(lathe([[2.1, 48], [5, 48], [5.8, 48.6], [7, 52], [8.7, 58], [9.3, 64], [8.7, 70], [7, 74], [5.4, 75.4], [2.1, 75.4], [2.1, 48]], 'z', 56), 'walnut').add(tube(4.2, 5.7, 47.4, 48.9, 'z', 48, .3), 'gilt').add(tube(1.4, 5, 75, 76.2, 'z', 48, .35), 'gilt').done(M);
const cap = M => B().add(lathe([[0, -23.4], [6.4, -23.4], [7.2, -22.8], [7.4, -22.4], [7.4, -20], [7, -19.7], [0, -19.7]], 'z', 56), 'satinAlu').add(knurl(7.75, -22.3, -20.1, 40, 2, .4, 'z'), 'satinAlu').add(cyl(1.6, 1.6, 6, 'z', 20), 'ground', [0, 0, -17]).add(box(8, 1.5, .5, .1), 'dark', [0, 0, -23.3]).done(M);

/* ---------- удилище ---------- */
// Передний карман с гайкой: наворачивается и прижимает нос лапки
function hood(M) {
  const pocket = loft(Array.from({ length: 13 }, (_, i) => { const u = lerp(23.5, 38.4, i / 12), w = 1.35 - .35 * (1 - i / 12) ** 2, p = []; for (let j = 0; j <= 14; j++) { const a = lerp(-w, w, j / 14); p.push([-u, -Math.cos(a) * 10.9, Math.sin(a) * 10.9]); } for (let j = 14; j >= 0; j--) { const e = j / 7 - 1, a = w * e, q = 10.95 + (1 + .5 * i / 12) * (1 - e ** 6); p.push([-u, -Math.cos(a) * q, Math.sin(a) * q]); } return p; }), { crease: .7 });
  const o = new T.Group(), p = B().add(pocket, 'satinAlu').add(ring(9.6, 12, 37.6, 40, 64, .4), 'satinAlu').done(M), q = B().add(ring(9.6, 11.8, 40.1, 48.6, 64, .5), 'blackAlu').add(knurl(12.4, -48, -40.8, 54, 4, .7, 'x'), 'blackAlu').done(M); o.add(p, q); o.userData.pocket = p; return o;
}
function rod(M) {
  const X = (p, m) => L(p, 72), b = B();
  b.add(L([[0, -72], [9, -72], [10.8, -71], [11.3, -69], [11.3, -65], [0, -65]], 56), 'rubber').add(X([[0, -65.2], [11, -65.2], [11.2, -64.8], [11.6, -52], [11.4, -40], [11, -33.4], [10.6, -33], [0, -33]]), 'cork').add(X([[0, 57], [10.8, 57], [11.3, 57.6], [11.4, 60], [10.6, 68], [8.6, 76], [6.6, 81], [5.6, 82.4], [0, 82.4]]), 'cork');
  b.add(L([[0, -33.2], [9, -33.2], [9, 57.2], [0, 57.2]], 64), 'blackAlu').add(L([[9, -33.1], [11.6, -33.1], [11.9, -32.8], [11.9, -30.6], [11.4, -30], [9, -30]], 64), 'satinAlu').add(threads(9.45, 35.5, 56.8, 1.5, 8), 'satinAlu').add(L([[9, 54.8], [11.3, 54.8], [11.6, 55.1], [11.6, 56.8], [11.3, 57.1], [9, 57.1]], 64), 'satinAlu');
  // задний карман: в него заходит хвост лапки
  b.add(loft(Array.from({ length: 13 }, (_, i) => { const u = lerp(-31, -18.5, i / 12), w = 1.35 - .35 * (i / 12) ** 2, p = []; for (let j = 0; j <= 14; j++) { const a = lerp(-w, w, j / 14); p.push([-u, ROD - Math.cos(a) * 10.9, Math.sin(a) * 10.9]); } for (let j = 14; j >= 0; j--) { const e = j / 7 - 1, a = w * e, q = 10.95 + (1.5 - .5 * i / 12) * (1 - e ** 6); p.push([-u, ROD - Math.cos(a) * q, Math.sin(a) * q]); } return p; }), { crease: .7 }), 'satinAlu', [0, -ROD, 0]);
  b.add(L([[0, 82], [5.2, 82], [5, 83.4], [4.4, 84], [4.2, 112], [3.9, 112.6], [0, 112.6]], 40), 'rlBody').add(ring(4, 5.4, 82.2, 84.4, 40, .4), 'gilt').add(L([[0, 112.4], [4.4, 112.4], [4.6, 112.7], [4.6, 115], [4, 115.6], [0, 115.6]], 40), 'gilt');
  for (const u of [96, 108.4]) b.add(ring(4.1, 4.75, u, u + 5.4, 40, .35), 'wrap').add(ring(4.2, 4.85, u - .5, u + .1, 40, .1), 'gilt').add(ring(4.2, 4.85, u + 5.3, u + 5.9, 40, .1), 'gilt');
  const y = RING.y - ROD; b.add(tubePath([[-97, -4.7, 0], [-99.6, -5.2, 0], [-102.4, y + 8.3, 0], [-104, y + 7.7, 0], [-105.6, y + 8.3, 0], [-108.6, -5.2, 0], [-111.6, -4.7, 0]], .75, 60, 8), 'polish').add(new T.TorusGeometry(7.2, .85, 14, 56).rotateY(PI / 2), 'polish', [-RING.u, y, 0]).add(new T.TorusGeometry(6.4, .75, 14, 56).rotateY(PI / 2), 'blackAlu', [-RING.u, y, 0]);
  const o = b.done(M); o.traverse(m => { if (m.isMesh && m.material === M.cork) { const p = m.geometry.attributes.position, u = m.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * .34, Math.atan2(p.getZ(i), p.getY(i)) / TAU * 1.0); } }); const h = hood(M); o.add(h); o.userData.hood = h; return o;
}

/* ---------- поплавок, грузило и крючок ---------- */
function lure(M) {      // висит под кольцом: начало в середине поплавка, ось вверх
  const b = B().add(lathe([[0, -9.4], [.9, -9.3], [2.4, -8], [4.6, -4], [5.4, 0], [5.4, .2]], 'y', 48), 'porcelain').add(lathe([[5.4, .2], [5.2, 2.6], [3.9, 6.2], [2, 8.4], [1, 9], [0, 9]], 'y', 48), 'silicone').add(cyl(.7, .7, 11, 'y', 16), 'silicone', [0, 13.6, 0]).add(cyl(1, 1, 2.6, 'y', 16), 'porcelain', [0, 17.6, 0]).add(tube(5.2, 5.55, -.5, .8, 'y', 48, .1), 'dark').add(tubePath([[0, -9, 0], [0, -14.6, 0], [-.25, -16.6, 0], [-1.6, -18, 0], [-3.3, -17.4, 0], [-3.9, -15.8, 0], [-3.7, -14.4, 0]].map(p => p.map(q => q * K)), .042, 30, 8).scale(1 / K, 1 / K, 1 / K), 'ground').add(new T.TorusGeometry(.95, .26, 10, 24), 'ground', [0, 19.7, 0]);
  // узел: петли сходятся, когда его затягивают
  const o = b.done(M), n = tubePath(Array.from({ length: 61 }, (_, i) => { const a = i / 60 * TAU * 5; return [Math.cos(a) * .085, i / 60 * .3, Math.sin(a) * .085]; }), .03, 120, 7), k = new T.Mesh(n, M.rlCord); k.position.y = 2.03; o.add(k); o.userData.knot = k; return o;
}
export const MAKE = { frame, bearing, plate, pinion, ratchet, pawl, osc, slider, spindle, gear, cover, rotor, nut, snap, kick, lid, arm, roller, bail, spool, washers, knob, handle, grip, cap, rod, lure };
