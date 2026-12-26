// Детали бионической кисти. Миллиметры, правая рука ладонью к зрителю: X — к большому пальцу, Y — к кончикам, Z — из ладони.
// Начало координат кисти — центр запястья. Палец считается в своей системе: начало в суставе у ладони, Y вдоль пальца, сгибается к +Z.
import * as T from '../../vendor/three.js';
import { cyl, lathe, box, ext, tube, link, hole, poly, rounded, gearShape, spring, knurl, tubePath, brick, Build } from '../kit.js';
import { trace, zone, rim, circ, rbox, smin, decal, S } from './pad-shell.js';

export const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, K = .03, Y0 = 96, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const YZ = [PI / 2, PI / 2, 0], XZ = [PI / 2, 0, 0], val = (f, v) => typeof f === 'function' ? f(v) : f, sg = (c, e) => Math.sign(c) * Math.abs(c) ** e;      // YZ: фигура (y, z) выдавлена вдоль X; XZ: фигура (x, z) вдоль Y

/* ---------- размеры ----------
   x, y — сустав у ладони, s — развал пальца в градусах, L — три косточки, w — полширины, wheel — латунное колесо его мотора */
export const FINGERS = [
  { x: 25, y: 86, s: -3.4, L: [42, 27, 23], w: 8.4, wheel: [28.6, 54] },
  { x: 6, y: 90, s: -.6, L: [45, 30, 24], w: 8.6, wheel: [9.6, 56.5] },
  { x: -13, y: 86, s: 2.6, L: [41, 28, 24], w: 8.3, wheel: [-9.4, 53.5] },
  { x: -31.5, y: 78, s: 6.6, L: [33, 21, 21], w: 7.6, wheel: [-26.3, 48] },
  { L: [34, 31, 27], w: 9.2, thumb: true },
];
export const TURRET = [34, 22.5, 4], PIVOT = [11, 3, 0], CORD = 5.4, BACK = 6.9, SPOOL = 3.2, WORM = 8.2, BUTTON = [5, 25], ARMR = 26;
const BLACK = 'blackH', ALU = 'aluH', STEEL = 'steelH', BRASS = 'brassH';

/* ---------- сборка: матовые цвета сливаются в одну сетку с цветом в вершинах ---------- */
const FLAT = { whiteP: 0xf3f2ee, padP: 0x8b9198, inkP: 0x26282c, orangeP: 0xf08030, redP: 0xc8392e, bluP: 0x2c62c8, goldP: 0xd9b45a, chipP: 0x17181b, boardP: 0x123c34, tapeP: 0xd9a03a, foilP: 0xb9bec6, greyP: 0xc3c6ca };
export class Kit extends Build {
  constructor() { super(K); }
  done(M) {
    const l = []; for (const k in FLAT) if (this.m[k]) { const c = new T.Color(FLAT[k]); for (const g of this.m[k]) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); l.push(g); } delete this.m[k]; }
    if (l.length) this.m.packH = l; const o = super.done(M); if (this.calm) for (const m of o.children) if (m.material === M.packH) m.receiveShadow = false; return o;      // calm: на тонкой скорлупке тень от самой себя рябит
  }
}
const Q = () => new Kit();

/* ---------- гладкие формы ---------- */
function weave(rows, ends = true, crease = 0) {      // замкнутые кольца точек → оболочка
  const n = rows[0].length, p = rows.flat(2), ix = []; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
  if (ends) [0, rows.length - 1].forEach(j => { const c = p.length / 3, m = [0, 1, 2].map(k => rows[j].reduce((s, v) => s + v[k], 0) / n); p.push(...m); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; j ? ix.push(a, b, c) : ix.push(a, c, b); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return crease ? T.toCreasedNormals(g, crease) : g;
}
// камешек вдоль Y: сечение — сверхэллипс, f — вперёд (+Z), b — назад; торцы скруглены радиусом r, у кончика пальца — купол длиной dome
export function bean({ y0, y1, w, f, b, p = 2.6, r = 1.2, r1 = r, n = 24, m = 5, x = 0, z = 0, dome = 0 }) {
  const rows = [], row = (y, v, d, s = 1) => rows.push(Array.from({ length: n }, (_, i) => { const a = -i / n * TAU, c = Math.cos(a), q = Math.sin(a); return [x + sg(c, 2 / p) * Math.max(.05, val(w, v) - d) * s, y, z + sg(q, 2 / p) * Math.max(.05, val(q > 0 ? f : b, v) - d) * s]; })), at = y => (y - y0) / (y1 - y0);
  for (let k = 0; k <= 3; k++) { const a = k / 3 * PI / 2; row(y0 + r * (1 - Math.cos(a)), at(y0 + r * (1 - Math.cos(a))), r * (1 - Math.sin(a))); } const e = dome ? y1 - dome : y1 - r1; for (let k = 1; k < m; k++) { const y = lerp(y0 + r, e, k / m); row(y, at(y), 0); }
  if (dome) for (let k = 0; k <= 8; k++) { const u = Math.sin(k / 8 * PI / 2), y = e + dome * u; row(y, at(y), 0, Math.max(.02, (1 - u ** 2.15) ** (1 / 2.15))); } else for (let k = 0; k <= 3; k++) { const a = k / 3 * PI / 2, y = e + r1 * Math.sin(a); row(y, at(y), r1 * (1 - Math.cos(a))); }
  return weave(rows);
}
// скорлупка на тыльной стороне: дуга толщиной t, посередине длиннее, чем по бокам (b0, b1)
export function shell({ y0, y1, w, h, z0 = 0, t = 1.5, b0 = 0, b1 = 0, p = 2.7, n = 18, m = 7, c = .45 }) {
  const rows = [], arc = (v, dy, d) => { const o = [], q = []; for (let i = 0; i <= n; i++) { const a = PI * i / n, s = Math.sin(a), y = lerp(y0 - b0 * s * s, y1 + b1 * s * s, v) + dy, pt = k => [sg(Math.cos(a), 2 / p) * (val(w, v) - k), y, z0 - Math.max(0, s) ** (2 / p) * (val(h, v) - k)]; o.push(pt(d)); q.push(pt(t)); } return [...o, ...q.reverse()]; };
  rows.push(arc(0, 0, c)); rows.push(arc(0, c, 0)); for (let j = 1; j < m; j++) rows.push(arc(j / m, 0, 0)); rows.push(arc(1, -c, 0)); rows.push(arc(1, 0, c)); const g = weave(rows, false), L = 2 * n + 2, ix = [...g.index.array], end = (rows.length - 1) * L;
  for (let i = 0; i < n; i++) { const a = i, b = i + 1, c1 = L - 1 - i, d = L - 2 - i; ix.push(a, c1, b, b, c1, d, end + a, end + b, end + c1, end + b, end + d, end + c1); } g.setIndex(ix); return T.toCreasedNormals(g, .95);
}
let fine = 12; export const detail = n => { fine = n; };      // готовым пальцам хватает граней поменьше
const plate = (s, t, c = .35) => ext(s, t, c, fine);

/* ---------- косточка пальца ----------
   Язычок (чёрный) входит между щёк предыдущей, между половинками язычка — латунный ролик для троса, у дальнего конца — щёки из алюминия. */
const roller = w => { const e = w - 5.3; return lathe([[2.05, -e], [5.5, -e], [5.7, -e + .3], [5.7, -e + .8], [4.3, -.9], [4.3, .9], [5.7, e - .8], [5.7, e - .3], [5.5, e], [2.05, e], [2.05, -e]], 'x', fine * 3); };
export function bone(q, L, w, o = {}) {
  const l = L - (o.end ?? 9), bulge = o.pad || 0; for (const s of [1, -1]) q.add(plate(link(0, 0, 5.9, 13, -.4, 4.1, [[0, 0, 2.05]]), 2.2), 'inkP', [s * (w - 3.7), 0, 0], YZ); q.add(roller(w), BRASS);
  q.add(box(2 * (w - 2.3), l - 8.6, 8, .7), 'inkP', [0, (l + 8.6) / 2, -.7]);
  if (!o.last) { const sh = link(13, .3, 3.8, L, 0, 6.5, [[L, 0, 2.05]]), a = 15.5, b = L - 10.5; if (b - a > 1) sh.holes.push(rounded(a - 1.5, -1.9, b + 1.5, 1.1, 1.49, T.Path)); for (const s of [1, -1]) q.add(plate(sh, 2.3, .45), ALU, [s * (w - 1.15), 0, 0], YZ); }
  // мягкие подушечки по обе стороны от канавки с тросом
  for (const s of [1, -1]) q.add(bean({ y0: 9.4, y1: l + .6, w: (w - 2.2) / 2, f: v => 5.1 + bulge * Math.sin(v * PI), b: .6, x: s * (w / 2 + .85), z: 3.1, r: 2, p: 2.5, n: 16, m: bulge ? 6 : 4 }), 'padP');
  for (const y of guides(L, o)) q.add(tube(1, 1.75, -1.3, 1.3, 'y', 16, .3), ALU, [0, y, CORD]).add(box(3, 2, 2.4, .3), 'inkP', [0, y, 3.6]);
  return q;
}
const guides = (L, o = {}) => o.last ? [10.5] : [11, L - 11];
export const cover = (L, w, o = {}) => shell({ y0: 7, y1: L - (o.end ?? 4.6), w: v => w + .62 - .22 * v, h: v => 9.6 - .7 * v + .5 * Math.sin(v * PI), z0: .4, b0: o.b0 ?? 7.4, b1: o.b1 ?? 3 });
export const pinOf = (q, w, y = 0, x = 0) => q.add(lathe([[0, -w - .15], [1.5, -w - .15], [1.98, -w + .3], [1.98, w - .3], [1.5, w + .15], [.8, w + .15], [.7, w - .5], [0, w - .5]], 'x', 24), fine < 12 ? ALU : STEEL, [x, y, 0]);
// кончик: сердечник с рёбрами, на него натягивают силикон
export function stub(q, L, w) { bone(q, L, w, { last: true, end: 8 }); q.m.padP.length -= 2; for (let y = 12; y < L - 6; y += 2.6) q.add(brick(2 * (w - 3) - (y - 12) * .3, 1.1, 8.4 - (y - 12) * .25), 'inkP', [0, y, -.4]); q.add(cyl(1.5, 1.5, 3, 'y', 16), ALU, [0, 13.6, CORD]); return q; }
const DOME = 10.5, SKIN = { y0: 6.6, w: (w, v) => w - .1 - .7 * v, b: v => 6.9 - .8 * v, p: 2.35 };
export const skin = (q, L, w) => q.add(bean({ y0: SKIN.y0, y1: L, w: v => SKIN.w(w, v), f: v => 7.3 + 1.5 * Math.sin(v * PI * .92), b: SKIN.b, p: SKIN.p, r: 1.1, n: 30, m: 5, dome: DOME }), 'padP').add(nail(L, w), 'whiteP');
function nail(L, w) {      // ноготь: лоскут той же поверхности, приподнятый на полмиллиметра
  const y0 = L * .53, y1 = L - 1.7, pos = (a, y, d) => { const v = (y - SKIN.y0) / (L - SKIN.y0), u = clamp((y - L + DOME) / DOME, 0, 1), s = Math.max(.02, (1 - u ** 2.15) ** (1 / 2.15)); return [sg(Math.cos(a), 2 / SKIN.p) * (SKIN.w(w, v) * s + d), y + d * u * u, -sg(Math.sin(a), 2 / SKIN.p) * (SKIN.b(v) * s + d)]; }, n = 32, rows = [];
  for (const [r, d] of [[0, .55], [.3, .55], [.6, .55], [.85, .53], [.96, .42], [1, .1], [1.01, -.4]]) rows.push(Array.from({ length: n }, (_, i) => { const t = i / n * TAU, x = sg(Math.cos(t), .62) * r, y = sg(Math.sin(t), .62) * r; return pos(PI / 2 - x * (1.02 - .12 * y), lerp(y0, y1, (y + 1) / 2), d); }));
  return weave(rows, false);
}

/* ---------- скелет в движении: три поворота → положение косточек и тросов ---------- */
const XX = V(1, 0, 0), ZZ = V(0, 0, 1), q0 = new T.Quaternion(), q1 = new T.Quaternion();
export function bones(F, q, spread = 0, out = [0, 1, 2].map(() => ({ p: V(), q: new T.Quaternion() }))) {
  out[0].p.set(0, 0, 0); out[0].q.setFromAxisAngle(ZZ, spread).multiply(q1.setFromAxisAngle(XX, q[0])); for (let i = 1; i < 3; i++) { out[i].p.set(0, F.L[i - 1], 0).applyQuaternion(out[i - 1].q).add(out[i - 1].p); out[i].q.copy(out[i - 1].q).multiply(q0.setFromAxisAngle(XX, q[i])); } return out;
}
const put = (B, i, y, z, x = 0) => V(x, y, z).applyQuaternion(B[i].q).add(B[i].p);
export function flexor(F, B, sag = 0, off = 0) {      // тянущий трос: катушка → гребёнка → ушки косточек → кончик; sag — провис до натяжки, off — конец ещё не на катушке
  const o = []; if (F.thumb) o.push(put(B, 0, 4, CORD - .4)); else { const s = -F.s * RAD, c = Math.cos(s), n = Math.sin(s), pt = (x, y, z = 0) => V(c * (x - F.x) - n * (y - F.y), n * (x - F.x) + c * (y - F.y), CORD + z); o.push(pt(F.wheel[0] - SPOOL - .4 - off * 2, F.wheel[1], off * 6), pt(F.x, F.y - 21), pt(F.x, F.y - 14)); if (sag > .01) o.push(V(0, -3, CORD + 7 * sag)); else if (B[0].q.x < .2) o.push(V(0, -1, CORD)); }
  for (let i = 0; i < 2; i++) { const [a, b] = guides(F.L[i]); o.push(put(B, i, a, CORD)); if (sag > .01) o.push(put(B, i, (a + b) / 2, CORD + 3.4 * sag)); o.push(put(B, i, b, CORD)); if (sag > .01) o.push(put(B, i, F.L[i], CORD + 4.5 * sag)); } o.push(put(B, 2, 10.5, CORD), put(B, 2, 14, CORD)); return o;
}
export function extensor(F, B, q, free = [0, 0]) {      // резинка по тыльной стороне: огибает каждый сустав; free — концы ещё не зацеплены
  const o = [], add = (v, k) => { const f = lerp(free[0], free[1], k); v.z -= f * 9; v.x += Math.sin(k * 9) * 2.6 * Math.max(...free); o.push(v); }; add(V(0, F.thumb ? -3 : -12, -BACK), 0); for (let i = 0; i < 3; i++) { for (const k of q[i] > .15 ? [0, .33, .66, 1] : [.5]) { const t = q[i] * (k - 1); add(V(0, BACK * Math.sin(t), -BACK * Math.cos(t)).applyQuaternion(B[i].q).add(B[i].p), (i + .3) / 3); } add(put(B, i, i < 2 ? F.L[i] - 9 : 9, -BACK + .1), (i + 1) / 3); } return o;
}
export class Rope {      // живой шнур: гладкая линия через точки
  constructor(mat, n, r, m = 7) {
    this.n = n; this.m = m; this.r = r; const g = this.g = new T.BufferGeometry(), N = (n + 1) * (m + 1), ix = []; for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(N * s), s));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(ix); this.mesh = new T.Mesh(g, mat); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.curve = new T.CatmullRomCurve3([], false, 'centripetal');
  }
  set(pts) {
    const { n, m, r, g } = this, p = g.attributes.position.array, q = g.attributes.normal.array, u = g.attributes.uv.array, c = this.curve; c.points = pts; const P = Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n)), t = V(), N = V(), B = V(); let l = 0;
    for (let i = 0; i <= n; i++) { t.copy(P[Math.min(n, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); N.crossVectors(XX, t).normalize(); B.crossVectors(t, N); if (i) l += P[i].distanceTo(P[i - 1]); for (let j = 0; j <= m; j++) { const a = j / m * TAU, x = Math.cos(a), y = Math.sin(a), k = (i * (m + 1) + j) * 3; for (let e = 0; e < 3; e++) { const v = N.getComponent(e) * x + B.getComponent(e) * y; q[k + e] = v; p[k + e] = (P[i].getComponent(e) + v * r) * K; } u[k / 3 * 2] = l / 3.2; u[k / 3 * 2 + 1] = j / m; } }
    for (const k of ['position', 'normal', 'uv']) g.attributes[k].needsUpdate = true; g.boundingSphere = null; g.boundingBox = null; return this;
  }
}

/* ---------- контур ладони ---------- */
const smax = (a, b, k) => -smin(-a, -b, k), PALM = [[-27, 5], [27, 5], [42, 15], [43.5, 33], [41.5, 58], [36, 72], [8, 79.5], [-14, 76], [-38.5, 65], [-44, 55], [-44, 27], [-41.5, 14]], EDGE = PALM.map((a, i) => { const b = PALM[(i + 1) % PALM.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0], a[1], (b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
export const F = (x, y) => EDGE.reduce((s, [a, b, n, m]) => smax(s, (x - a) * n + (y - b) * m, 6), -99);
const notch = rbox(46, 19.4, 18.6, 20.6, 7), Ff = (x, y) => smax(F(x, y), -notch(x, y), 4);
const seg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], h = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - a[0] - dx * h, y - a[1] - dy * h); }, W4 = FINGERS.slice(0, 4).map(f => f.wheel), chain = (x, y) => smin(smin(seg(x, y, W4[0], W4[1]), seg(x, y, W4[1], W4[2]), 2), seg(x, y, W4[2], W4[3]), 2), slot = (x, y) => chain(x, y) - 7.2;
const grad = (f, x, y, e = .02) => [(f(x + e, y) - f(x - e, y)) / (2 * e), (f(x, y + e) - f(x, y - e)) / (2 * e)], slide = (f, p, d) => { for (let i = 0; i < 5; i++) { const g = grad(f, ...p), k = (f(...p) + d) / Math.max(.2, g[0] ** 2 + g[1] ** 2); p = [p[0] - g[0] * k, p[1] - g[1] * k]; } return p; };
/* подушка по контуру f: край встаёт стенкой от base и закругляется к top; s = ±1 — в какую сторону выпуклость; holes: [f, x, y, скругление, дно] */
function pillow(f, seed, { base, top, R, P = 2.3, ds = 2, step = 2, holes = [], t = 1.5, s = 1, bounds = [-46, 0, 46, 82], lip = true, flat = 0 }) {
  const prof = u => { u = clamp(u, 0, 1); return (1 - (1 - u) ** P) ** (1 / P); }, Z = (x, y) => { const b = val2(base, x, y); return b + (val2(top, x, y) - b) * prof(-f(x, y) / R); }, D = [0, .12, .4, .9, 1.7, 2.9, 4.6].map(d => d * R / 12 * (flat || 1)), loop = trace(f, ...seed, ds), out = [], rows = []; let pts = loop.map(p => [p[0], p[1]]);
  if (lip) rows.push(...[[t, 5], [t, 0]].map(([d, h]) => loop.map(([x, y, a, b]) => { const p = slide(f, [x, y], d); return [p[0], p[1], Math.min(s * (val2(base, ...p) + s * h), s * Z(...p) - .4) * s, h ? -a : 0, h ? -b : 0, h ? 0 : -s]; })));
  if (lip) rows.push(loop.map(([x, y]) => [x, y, val2(base, x, y), 0, 0, -s])); const cut = rows.length;
  for (const d of D) { pts = pts.map(p => slide(f, p, d)); rows.push(pts.map(([x, y]) => { const g = grad(f, x, y), l = Math.hypot(...g), b = val2(base, x, y), h = Math.abs(val2(top, x, y) - b), u = Math.max(1e-3, d / R), k = h / R * (1 - u) ** (P - 1) * (1 - (1 - u) ** P) ** (1 / P - 1), q = Math.hypot(k, 1); return [x, y, Z(x, y), g[0] / l * k / q, g[1] / l * k / q, s / q]; })); }
  if (lip) out.push(sheetOf(rows.slice(0, cut), s < 0)); out.push(sheetOf(rows.slice(cut), s < 0)); const last = D.at(-1), q = (x, y) => Math.max(f(x, y) + last - (lip ? .1 : .95), ...holes.map(h => h[3] - h[0](x, y)));
  out.push(zone(q, lip ? Z : (x, y) => Z(x, y) - .08, s, bounds, step)); for (const [g, x, y, c, d, h = .8] of holes) out.push(rim(g, trace(g, x, y, h), Z, () => d, c, s, 3)); return { g: out, Z };
}
const val2 = (f, x, y) => typeof f === 'function' ? f(x, y) : f;
function sheetOf(rows, flip) { const p = [], n = [], ix = [], m = rows[0].length; for (const r of rows) for (const v of r) { p.push(v[0], v[1], v[2]); n.push(v[3], v[4], v[5]); } for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m, c = a + m, d = b + m; flip ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; }
const uvXY = (g, k) => { const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = p.getX(i) * k; u[i * 2 + 1] = p.getY(i) * k; } g.setAttribute('uv', new T.BufferAttribute(u, 2)); return g; };
const outline = (f, x, y, ds = 1.6) => new T.Shape(trace(f, x, y, ds).map(p => new T.Vector2(p[0], p[1])));
const sub = (M, q, u) => { const o = q.done(M); if (u) Object.assign(o.userData, u); return o; };

/* ---------- рама ---------- */
export const STRAPX = [10.9, -8.1, -26], BACKBOLT = [[26, 60], [-31, 50], [26, 19], [-29, 21]], MOTORX = W4.map(w => w[0] - WORM);
const NECK = [[-3.4, 24.4], [.2, 25], [3.8, 24.4]];
export function chassis(M) {
  const q = Q(), sh = outline((x, y) => F(x, y) + .5, -42, 40), slotH = (x0, y0, x1, y1, r = 2.4) => sh.holes.push(rounded(x0, y0, x1, y1, r, T.Path)); slotH(8, 12, 14, 40); slotH(-11, 12, -5, 40); slotH(-30, 14, -24, 36);
  for (const [x, y] of BACKBOLT) sh.holes.push(hole(x, y, 1.3)); for (const x of STRAPX) if (!sh.holes.some(() => 0)) sh.holes.push(hole(x, 44.5, 1)); q.add(ext(sh, 3, .5, 12), ALU, [0, 0, -7.5]);
  for (const f of FINGERS.slice(0, 4)) {      // проушины пальца и гребёнка для троса
    const a = f.s * RAD, add = (g, m, x, y, z, r) => { const p = V(x, y, 0).applyAxisAngle(ZZ, a), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromAxisAngle(ZZ, a).multiply(new T.Quaternion().setFromEuler(new T.Euler(...(r || [0, 0, 0]))))); q.add(g, m, [f.x + p.x, f.y + p.y, z], [e.x, e.y, e.z]); };
    for (const s of [1, -1]) add(plate(link(-21, -6.4, 2.6, 0, 0, 6.6, [[0, 0, 2.05]]), 2.2, .4), ALU, s * (f.w - 1.1), 0, 0, YZ);
    add(box(2 * f.w - 4.6, 5, 12.4, .6), BLACK, 0, -17.5, -.6); add(tube(1, 1.75, -3.2, 3.2, 'y', 20, .3), STEEL, 0, -17.5, CORD); add(box(2 * f.w - 4.6, 10, 2.4, .5), BLACK, 0, -12, -7.4); add(cyl(1.2, 1.2, 2.4, 'x', 14), 'orangeP', 0, -12, -7.6);
  }
  for (const y of [8.5, 36.5]) q.add(plate(link(34, -4, 6.8, 34, 4, 6.8, [[34, 4, 2.05]]), 3, .4), ALU, [0, y, 0], XZ);      // петли большого пальца
  q.add(cyl(1.35, 1.35, .7, 'z', 20), 'orangeP', [34, 36.5, 10.75]);
  for (const x of MOTORX) for (const y of [20, 40]) q.add(ext(poly([[x - 4.8, -6.2], [x + 4.8, -6.2], [x + 4.8, -2.4], ...Array.from({ length: 11 }, (_, i) => { const a = -PI * (.18 + .64 * i / 10); return [x + Math.cos(a) * 4.7, Math.sin(a) * 4.7]; }), [x - 4.8, -2.4]]), 3, .2), BLACK, [0, y, 0], XZ);
  for (const x of STRAPX) q.add(tube(1, 2.4, -6.1, 2.4, 'z', 24, .3), ALU, [x, 28, 0]); W4.forEach(([x, y]) => q.add(cyl(1.55, 1.55, 14, 'z', 20), STEEL, [x, y, .2]).add(tube(1.5, 3.4, -6.1, -2.3, 'z', 24, .3), ALU, [x, y, 0]));
  q.add(lathe([[0, 5.4], [23.4, 5.4], [24.6, 6], [24.6, 9.4], [23.8, 10], [0, 10]], 'y', 72), ALU, [0, 0, 0], [0, 0, 0], [1, 1, .62]);
  const o = q.done(M), neck = NECK.map(([y, r], i) => { const g = sub(M, Q().add(new T.TorusGeometry(r - 2.4, 2.6, 12, 64), 'rubH', [0, y, 0], [PI / 2, 0, 0], [1, .82 + .04 * i, 1]), { neck: (i + 1) / 4 }); o.add(g); return g; });
  const boss = sub(M, Q().add(lathe([[0, -10], [19, -10], [20.5, -9.4], [20.5, -6], [24, -6], [24, -4.6], [0, -4.6]], 'y', 72), ALU).add(cyl(21.2, 21.2, 7, 'y', 48), BLACK, [0, .4, 0], [0, 0, 0], [1, 1, .8]), { neck: 0 }); o.add(boss); o.userData.neck = [boss, ...neck]; return o;
}
/* ---------- моторы, колёса, хомут ---------- */
export function wheel(M) {      // червячное колесо и катушка с тросом
  const q = Q(), g = gearShape(22, .56, 0); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; g.holes.push(hole(Math.cos(a) * 3.55, Math.sin(a) * 3.55, 1.05)); } q.add(ext(g, 3.8, .25, 8), BRASS).add(tube(1.6, 2.4, 1.7, 2.8, 'z', 28, .2), BRASS);
  q.add(tube(1.6, 4.5, 2.6, 3.3, 'z', 40, .2), STEEL).add(tube(1.6, 4.5, 7.3, 8, 'z', 40, .2), STEEL).add(cyl(2.6, 2.6, 4.2, 'z', 28), STEEL, [0, 0, 5.3]); for (let i = 0; i < 4; i++) q.add(new T.TorusGeometry(SPOOL - .1, .75, 8, 36), STEEL, [0, 0, 3.95 + i * .92]);
  q.add(lathe([[0, 9.1], [1.7, 9.1], [2.2, 8.7], [2.2, 8], [0, 8]].reverse(), 'z', 28), BRASS).add(box(3.6, .7, .2, .05), 'inkP', [0, 0, 9.08]).add(cyl(.55, .55, 1.2, 'z', 12), 'redP', [3.5, 0, 7.8]); return q.done(M);
}
export function motor(M, wire) {      // начало — на оси мотора у зубьев колеса; y вниз к проводам
  const q = Q(); q.add(cyl(4.3, 4.3, 2.4, 'y', 36), 'inkP', [0, -32.4, 0]).add(lathe([[0, -31.2], [4.5, -31.2], [4.6, -31], [4.6, -19.2], [4.5, -19], [0, -19]], 'y', 44), 'canH').add(tube(3, 4.62, -22.6, -21.4, 'y', 44, .1), BRASS).add(tube(2, 4.6, -18.7, -11.4, 'y', 44, .3), BRASS); for (let i = 0; i < 3; i++) q.add(tube(4.2, 4.66, -17.4 + i * 2, -16.7 + i * 2, 'y', 44, .1), 'inkP');
  q.add(cyl(2.3, 2.6, 2.6, 'y', 30), STEEL, [0, -10.4, 0]); for (const [x, m] of [[-1.5, 'redP'], [1.5, 'inkP']]) q.add(tubePath([[x, -33, 0], [x, -35, -.4], [x * .8, -36.4, -3.2], [x * .8, -36.8, -5.8]], .65, 14, 8), m);
  const o = q.done(M), w = Q().add(cyl(1, 1, 20, 'y', 14), STEEL, [0, -2.5, 0]).add(cyl(1.75, 1.75, 9.4, 'y', 24), STEEL).add(spring(2, 9.4, 5, .42), STEEL, [0, -4.7, 0], [0, 0, PI / 2]).done(M); w.userData.worm = 1; o.add(w); return o;
}
export function strap(M) {
  const s = new T.Shape(), x0 = 27.6, x1 = -40; s.moveTo(x0, 3); s.lineTo(x0, 5); s.quadraticCurveTo(x0, 7, x0 - 2, 7); s.lineTo(x1 + 2, 7); s.quadraticCurveTo(x1, 7, x1, 5); s.lineTo(x1, 3); for (const x of [...MOTORX].reverse()) { s.lineTo(x - 4.1, 3); for (let i = 0; i <= 10; i++) { const a = PI * (1 - .235 - .53 * i / 10) ; s.lineTo(x + Math.cos(a) * 4.75, Math.max(3, Math.sin(a) * 4.75)); } s.lineTo(x + 4.1, 3); } s.lineTo(x0, 3);
  const q = Q().add(ext(s, 9, .4, 10), BLACK, [0, 28, 0], XZ); for (const x of STRAPX) q.add(tube(1.1, 3, 7, 7.7, 'z', 28, .25), ALU, [x, 28, 0]); return q.done(M);
}
/* ---------- основание большого пальца ---------- */
export function turret(M) {
  const w = FINGERS[4].w, q = Q().add(lathe([[0, -12.3], [6.6, -12.3], [7.5, -11.6], [7.5, -5], [7, -4.6], [7, 7.4], [7.5, 7.8], [7.5, 11.6], [6.6, 12.3], [0, 12.3]], 'y', 56), BLACK); for (const s of [1, -1]) q.add(plate(link(0, 1, 7.2, PIVOT[0], PIVOT[1], 6.6, [[PIVOT[0], PIVOT[1], 2.05]]), 2.3, .45), ALU, [0, 0, s * (w - 1.15)]);
  q.add(box(7, 13, 2 * w - 4, .8), BLACK, [2, 1, 0]); for (let i = 1; i < 26; i++) { const a = i / 26 * TAU; q.add(brick(.5, 1.5, .5), 'greyP', [Math.sin(a) * 7.45, 9.7, Math.cos(a) * 7.45]); } q.add(cyl(1.4, 1.4, .7, 'z', 20), 'orangeP', [0, 9.7, 7.5]);
  const o = q.done(M), pins = [1, -1].map(d => { const g = Q().add(lathe([[0, 6], [2, 6], [2, 15.1], [1.6, 15.5], [0, 15.5]].map(([r, y]) => [r, y]), 'y', 24), STEEL).done(M); if (d < 0) g.rotation.x = PI; o.add(g); return g; }); o.userData.pins = pins; return o;      // пальцы на пружинах: утоплены, пока основание едет между ушками
}
/* ---------- электроника ---------- */
export function board(M) {
  const f = (x, y) => Math.max(F(x, y) + 5, y - 48, 0), q = Q(), sh = outline((x, y) => smax(F(x, y) + 5.5, y - 47, 2), -36, 34); for (const [x, y] of BACKBOLT) if (y < 50) sh.holes.push(hole(x, y, 2.6)); q.add(ext(sh, 1.4, .1, 10), 'boardP', [0, 0, -11.2]);
  const c = (x, y, w, h, t, m = 'chipP') => q.add(brick(w, h, t), m, [x, y, -11.9 - t / 2]); c(-6, 30, 12, 12, 1.4); c(14, 30, 7, 7, 1.2); c(-22, 34, 6, 5, 1.1); c(-20, 24, 5, 5, 1.1); c(8, 16, 9, 5, 1.6, 'greyP'); let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const x = -34 + rnd() * 66, y = 10 + rnd() * 34; if (f(x, y) > 0 || Math.abs(x + 6) < 8 && Math.abs(y - 30) < 8 || Math.abs(x - 14) < 5.5 && Math.abs(y - 30) < 5.5 || Math.abs(x - 8) < 7 && Math.abs(y - 16) < 5 || BACKBOLT.some(b => Math.hypot(b[0] - x, b[1] - y) < 5) || y > 38 && Math.abs(x) < 20) continue; c(x, y, 1.9, 1, .7, i % 3 ? 'chipP' : 'tapeP'); }
  for (let i = -5; i < 6; i++) for (const s of [1, -1]) c(-6 + i, 30 + s * 6.6, .5, 1.3, .3, 'goldP'); for (const x of MOTORX) c(x > 0 ? x * .8 : x * .85, 12.4, 5, 3.4, 2.6, 'greyP');
  q.add(box(20, 4.4, 2.6, .3), 'greyP', [-6, 42.4, -13.2]).add(box(10.5, 3.4, 4.2, .3), 'inkP', [12, 45.2, -12.2]); const g = new T.PlaneGeometry(16, 1, 1, 14), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + .5, a = v * PI, y = 44 + Math.sin(a) * 6 + v * 1.4, z = lerp(-13.6, -9.2, v); p.setXYZ(i, p.getX(i) - 6, y, z); } g.computeVertexNormals(); q.add(g, 'flexH');
  const o = q.done(M), latch = Q().add(box(19, 1.8, 1.6, .3), 'inkP', [0, .4, -1]).add(box(2, 2.6, 1.2, .2), 'inkP', [9.6, .6, -.6]).add(box(2, 2.6, 1.2, .2), 'inkP', [-9.6, .6, -.6]).done(M); latch.position.set(-6 * K, 40.2 * K, -13.8 * K); o.add(latch); o.userData.latch = latch; return o;
}
export const battery = M => { const q = Q().add(box(40, 15, 5.2, 1.6), 'foilP', [0, 0, 0]).add(box(40.2, 2.6, 5.3, .5), 'tapeP', [0, 6.3, 0]); for (const [x, m] of [[12, 'redP'], [16, 'inkP']]) q.add(tubePath([[x, -7, .6], [x, -8.4, .6], [x, -10.6, .6]], .8, 6, 8), m); const o = q.done(M), l = new T.Mesh(new T.PlaneGeometry(34 * K, 8.5 * K), M.cellH); l.rotation.y = PI; l.position.set(0, -1.6 * K, -2.64 * K); l.userData.noGhost = true; o.add(l); const g = Q().add(box(9, 4, 3.4, .4), 'whiteP', [14, -10.6, .6]).add(box(5, 1.2, .5, .2), 'inkP', [14, -10.2, -1.2]).done(M); o.add(g); o.userData.plug = g; return o; };

/* ---------- крышки ---------- */
const hollow = (x, y) => 14.2 - 2.4 * Math.exp(-(((x + 2) / 22) ** 2) - ((y - 36) / 24) ** 2);
export const front = {};      // верх передней крышки понадобится кнопке и надписи
export function palm(M) {
  const q = Q(), { g, Z } = pillow(Ff, [-43, 40], { base: (x, y) => lerp(-6, 3.4, S(-4, 3, y - 64 - (x + 38) * .1)), top: hollow, R: 13, ds: 1.7, step: 1.7, holes: [[slot, W4[0][0] + 7.2, W4[0][1], .9, 6.4, 1], [circ(...BUTTON, 6.4), BUTTON[0] + 6.4, BUTTON[1], .5, 6]] }); front.Z = Z; g.forEach(x => q.add(x, 'whiteH'));
  const soft = (f, seed, h) => pillow(f, seed, { base: (x, y) => Z(x, y) - .25, top: (x, y) => Z(x, y) + h, R: 3.4, ds: 1.3, step: 1.4, lip: false, flat: 1.4 }).g.forEach(x => q.add(x, 'padP')), line = x => { const p = W4; for (let i = 0; i < 3; i++) if (x > p[i + 1][0] || i === 2) return lerp(p[i][1], p[i + 1][1], (x - p[i][0]) / (p[i + 1][0] - p[i][0])); };
  soft((x, y) => smax(smax(Ff(x, y) + 5.4, 9.8 - chain(x, y), 3), line(x) + 5 - y, 3), [6, 66], 1.5); soft((x, y) => smax(smax(Ff(x, y) + 5, circ(-24, 21, 18)(x, y), 5), 10 - chain(x, y), 3), [-7, 20], 2);
  const o = q.done(M), z = Z(...BUTTON), [x, y] = BUTTON, b = Q().add(lathe([[0, z - .2], [4.2, z - .2], [4.6, z - .6], [4.6, 6.5], [0, 6.5]].reverse(), 'z', 40), ALU, [0, 0, 0]).done(M), led = new T.Mesh(tube(4.75, 6.2, 6.4, z - .75, 'z', 48, .3).scale(K, K, K), M.ledH); led.userData.noGhost = true; for (const m of [b, led]) { m.position.set(x * K, y * K, 0); o.add(m); } o.userData.button = b;
  for (const [w, h, X, Y, m] of [[6, 6, x, y, 'iconH'], [26, 6.5, 2, 12.6, 'nameH']]) { const d = new T.Mesh(m === 'iconH' ? new T.PlaneGeometry(5 * K, 5 * K) : decal(w, h, X, Y, Z, 1, .06).scale(K, K, K), M[m]); if (m === 'iconH') { d.position.z = (z - .14) * K; b.add(d); } else o.add(d); d.userData.noGhost = d.userData.noBox = true; } return o;
}
export function back(M) {
  const q = Q(), top = (x, y) => -18.6 + .0011 * (x + 4) ** 2 * 1.4, { g, Z } = pillow(F, [-43, 40], { base: -9, top, R: 13, ds: 2, step: 2.4, s: -1, holes: BACKBOLT.map(([x, y]) => [circ(x, y, 3.3), x + 3.3, y, .5, -13.6, .7]) }); g.forEach(x => q.add(uvXY(x, 1 / 14), 'carbH')); for (const [x, y] of BACKBOLT) q.add(tube(1.2, 3.5, -13.6, -9.2, 'z', 28, .1), ALU, [x, y, 0]); const lin = outline((x, y) => F(x, y) + 7, -31, 34, 3); lin.holes.push(...BACKBOLT.map(([x, y]) => hole(x, y, 3.45))); q.add(uvXY(ext(lin, .3, 0, 6), 1 / 14), 'carbH', [0, 0, -15.3]);      // подкладка: сквозь прорези рамы не должно быть видно улицу
  front.B = Z; const o = q.done(M), d = new T.Mesh(decal(30, 9, 0, 40, Z, -1, .08).scale(K, K, K), M.backH); d.userData.noGhost = d.userData.noBox = true; o.add(d); return o;
}

/* ---------- запястье и гильза ---------- */
const SOCK = [[0, 38.5], [14, 38], [34, 35.6], [54, 32], [70, 28.6], [80, 26.4]], rAt = y => { let i = 0; while (i < SOCK.length - 2 && y > SOCK[i + 1][0]) i++; const [a, b] = [SOCK[i], SOCK[i + 1]], k = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[1], b[1], k * k * (3 - 2 * k) * .35 + k * .65); };
export const FLATZ = .9, ELECTRO = [[-27, 46], [27, 46]];
export function ring(M) {      // замок: рифлёное кольцо, внутри три зуба
  const q = Q().add(tube(21, 28.6, -14.6, -13.2, 'y', 96, .5), ALU).add(tube(21, 28.6, -5.2, -3.6, 'y', 96, .5), ALU).add(tube(21, 27.6, -13.4, -5, 'y', 96, .1), BLACK); const rib = ext(poly([[-.9, -.8], [.9, -.8], [.55, .7], [-.55, .7]]), 7.6, .12, 2); rib.rotateX(-PI / 2); for (let i = 0; i < 54; i++) { const a = i / 54 * TAU; q.add(rib, BLACK, [Math.sin(a) * 28, -9.2, Math.cos(a) * 28], [0, a, 0]); } for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; q.add(box(9, 2, 4, .4), STEEL, [Math.sin(a) * 20.4, -13, Math.cos(a) * 20.4], [0, a, 0]); }
  q.add(box(2.6, 7.7, .5, .2), 'orangeP', [0, -9.2, 28.75]); return q.done(M);
}
const wrap = (g, off = 0) => { const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2), a0 = V(), t = V(), pos = (x, y, z) => { const a = x / 35, r = rAt(y) + z + off; return [Math.sin(a) * r, y, Math.cos(a) * r * FLATZ]; }; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), A = pos(x, y, z), B = pos(x + .3, y, z), C = pos(x, y + .3, z); a0.set(B[0] - A[0], 0, B[2] - A[2]); t.set(C[0] - A[0], .3, C[2] - A[2]); a0.cross(t).normalize(); const w = V(n.getX(i), n.getY(i), n.getZ(i)); if (Math.abs(w.z) < .5) { const T1 = V(B[0] - A[0], 0, B[2] - A[2]).normalize(); a0.multiplyScalar(w.z).addScaledVector(T1, w.x).add(V(0, w.y, 0)).normalize(); } p.setXYZ(i, ...A); n.setXYZ(i, a0.x, a0.y, a0.z); u[i * 2] = x / 14; u[i * 2 + 1] = y / 14; } g.setAttribute('uv', new T.BufferAttribute(u, 2)); return g; };
const WIN = ELECTRO.map(([x, y]) => rbox(x * 1.0, y, 8.6, 13, 3));
export function socket(M) {
  const q = Q(), X = 35 * PI, Zero = () => 0; q.add(wrap(zone((x, y) => Math.max(...WIN.map(f => .7 - f(x, y)), -1), Zero, 1, [-X, 5, X, 79], 2.6)), 'carbH'); WIN.forEach((f, i) => q.add(wrap(rim(f, trace(f, ELECTRO[i][0] + 8.6, ELECTRO[i][1], 1), Zero, () => -4, .7, 1, 3)), 'carbH').add(wrap(zone((x, y) => f(x, y) - .5, () => -4, 1, [ELECTRO[i][0] - 11, 30, ELECTRO[i][0] + 11, 62], 2.4)), 'inkP'));
  const s = [1, 1, FLATZ], r = y => rAt(y); q.add(lathe([[0, 0], [38.8, 0], [40, 1], [40, 5], [39.2, 6.4], [36, 6.4]], 'y', 96), 'rubH', [0, 0, 0], [0, 0, 0], s).add(lathe([[r(78) - 2, 76.6], [r(77) + .9, 76.6], [r(77) + 1.4, 77.2], [27.8, 80.6], [27.4, 81.2], [0, 81.2]], 'y', 96), ALU, [0, 0, 0], [0, 0, 0], [1, 1, FLATZ + .03]).add(lathe([[0, 81], [19.4, 81], [19.4, 85.4], [18.8, 86], [0, 86]], 'y', 64), STEEL); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5 + PI / 3; q.add(box(8, 2, 3.4, .4), STEEL, [Math.sin(a) * 19.4, 84.8, Math.cos(a) * 19.4], [0, a, 0]); }
  return q.done(M);
}
export function electrode(M, i) {      // датчик мышцы: корпус в окно, три контакта внутрь, снаружи огонёк. Начало — на стенке гильзы
  const q = Q().add(bean({ y0: -12.2, y1: 12.2, w: 7.9, f: 2.2, b: 3.4, p: 5, r: 1, n: 40, m: 2 }), 'greyP').add(bean({ y0: -9, y1: 3, w: 5.4, f: 2.7, b: 1, p: 5, r: .5, n: 32, m: 2 }), 'inkP'); for (const y of [-8, 0, 8]) q.add(bean({ y0: y - 1.6, y1: y + 1.6, w: 5.6, f: 1, b: 3.9, p: 3, r: .6, n: 20, m: 2 }), 'goldP');
  const o = q.done(M), l = new T.Mesh(new T.SphereGeometry(1.25 * K, 18, 10), M['pulseH' + i]); l.position.set(0, 7.4 * K, 2 * K); l.scale.z = .5; l.userData.noGhost = true; o.add(l); const e = new T.Mesh(new T.PlaneGeometry(9 * K, 9 * K), M.waveH); e.position.set(0, -3 * K, 2.76 * K); e.userData.noGhost = true; o.add(e); return o;
}
export const seatOf = i => { const [x, y] = ELECTRO[i], a = x / 35, r = rAt(y), n = V(Math.sin(a) / 1, .16, Math.cos(a) / FLATZ).normalize(), q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(Math.cos(a), 0, -Math.sin(a) * FLATZ).normalize(), n.clone().cross(V(Math.cos(a), 0, -Math.sin(a) * FLATZ).normalize()), n)); return { p: [Math.sin(a) * (r - .5), y, Math.cos(a) * (r - .5) * FLATZ], n: n.toArray(), q }; };
