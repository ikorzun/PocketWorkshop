// Механизм поющего яйца: барабан с пружиной, колёса, ветряк, кулачки, свисток и мехи. Миллиметры, Y вверх, ось яйца — x = z = 0.
import * as T from '../../vendor/three.js';
import { cyl, lathe, box, brick, ext, tube, hole, link, turned, tubePath, gearShape, Build } from '../kit.js';
const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, UP = [-PI / 2, 0, 0];
export const LOW = 52.5, TOP = 66.5, KEYAZ = 67.5, KEYY = 57.7;      // низ нижней платы, низ верхней, где торчит заводной квадрат
const dir = a => [Math.sin(a * RAD), Math.cos(a * RAD)], add = (p, a, r) => [p[0] + dir(a)[0] * r, p[1] + dir(a)[1] * r], polar = (a, r) => add([0, 0], a, r);
// места осей на плате: считаются из числа зубьев (модуль 0,5)
export const AX = { b: polar(KEYAZ, 13.2) }; AX.w2 = add(AX.b, -35, 12); AX.w3 = add(AX.w2, -100, 8.25); AX.fan = add(AX.w3, -120, 7); AX.idle = polar(165.7, 12.6); AX.cam = polar(240.2, 13.4); AX.lev = [-12.5, 4.2];
export const POST = [[-18.5, 1.5], [13.6, 17], [15.5, -13.5]], LUG = [20, 140, 260].map(a => polar(a, 29.4));
export const disc = (r, n, C = T.Shape, x = 0, y = 0) => new C(Array.from({ length: n }, (_, i) => new T.Vector2(x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r)));      // круг точками: сколько граней надо, столько и будет
const at = (q, y) => [q[0], y, q[1]];
// зубчатое колесо со спицами, лёжа: y — низ, h — толщина
function wheel(b, teeth, y, h, mat, spokes = 5, q = [0, 0], hub = 1.4) {
  const s = gearShape(teeth, .5, 0), rp = teeth * .25, r1 = rp - 1.5; if (spokes && r1 > 2.6) for (let i = 0; i < spokes; i++) { const a0 = i * TAU / spokes + .55 / r1 + .02, a1 = (i + 1) * TAU / spokes - .55 / r1 - .02, p = new T.Path(), i0 = i * TAU / spokes + .42, i1 = (i + 1) * TAU / spokes - .42; p.absarc(0, 0, r1, a0, a1, false); p.absarc(0, 0, hub + .5, i1, i0, true); p.closePath(); s.holes.push(p); }
  return b.add(ext(s, h, .1, 6), mat, [q[0], y + h / 2, q[1]], UP);
}
const jewel = (b, q, y, r = 1.5) => b.add(tube(r * .42, r, 0, .5, 'y', 28, .12), 'rubyT', at(q, y)).add(tube(r, r + .45, -.1, .62, 'y', 32, .12), 'gold', at(q, y));

export function plate(M, K) {
  const b = new Build(K), s = disc(23, 80); for (const [q, r] of [[[0, 0], 2.7], [AX.b, 1.1], [AX.w2, .8], [AX.w3, .8], [AX.fan, .7], [AX.idle, .9], [AX.cam, 1]]) s.holes.push(hole(q[0], -q[1], r));
  b.add(ext(s, 1.5, .25, 10), 'perl', [0, LOW + .75, 0], UP); for (const k of ['w2', 'w3', 'fan', 'idle', 'cam']) jewel(b, AX[k], LOW + 1.4, 1.25);
  for (const p of POST) b.add(lathe([[0, 0], [1.9, 0], [1.9, .6], [1.5, 1], [1.5, 11.6], [1.8, 12], [1.8, 12.5], [.62, 12.5], [.62, 9], [0, 9]], 'y', 28), 'brassP', [p[0], LOW + 1.5, p[1]]);
  return b.done(M);
}
// барабан: крутится группа spin, заводной вал с шестерёнкой — отдельно
export function barrel(M, K) {
  const o = new T.Group(), spin = new T.Group(), crown = new T.Group(), stem = new T.Group(), b = new Build(K);
  b.add(lathe([[0, 56], [7.3, 56], [7.6, 56.3], [7.6, 61.6], [7.3, 61.9], [0, 61.9]], 'y', 64), 'brassP').add(tube(6.1, 6.6, 0, .35, 'y', 56, .1), 'gold', [0, 61.75, 0]); wheel(b, 40, 62.2, 1.1, 'brassP', 6); b.add(cyl(1.5, 1.5, 1.7, 'y', 24), 'steelP', [0, 62.8, 0]).add(cyl(.95, .95, 13.4, 'y', 20), 'steelP', [0, 60, 0]);
  for (let i = 0; i < 6; i++) b.add(cyl(.45, .45, .3, 'y', 14), 'blued', [Math.sin(i * TAU / 6) * 4.4, 62, Math.cos(i * TAU / 6) * 4.4]); spin.add(b.done(M));
  const c = new Build(K); wheel(c, 40, 54.5, 1, 'steelP', 0); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; c.add(brick(.42, .5, 1.5), 'steelP', [Math.sin(a) * 9.1, 55.7, Math.cos(a) * 9.1], [0, a, 0]); } c.add(tube(7.9, 8.2, 0, .2, 'y', 60, .06), 'brassP', [0, 55.4, 0]); crown.add(c.done(M));
  const w = new Build(K), sh = gearShape(12, .42, 0); w.add(ext(sh, 2, .15, 16), 'steelP', [0, 0, 8.8]).add(cyl(.95, .95, 3.4, 'z', 18), 'steelP', [0, 0, 9.4]).add(box(1.35, 1.35, 3.4, .12), 'steelP', [0, 0, 11.8]); stem.add(w.done(M)); stem.position.y = KEYY * K;
  const g = new T.Group(); g.position.set(AX.b[0] * K, 0, AX.b[1] * K); g.rotation.y = KEYAZ * RAD; g.add(spin, crown, stem); o.add(g);
  // собачка на пружине
  const d = new T.Group(), k = new Build(K); k.add(ext(link(0, 0, 1.1, 3.6, 0, .5, [[0, 0, .5]]), .8, .1), 'steelP', [0, 54.9, 0], UP).add(cyl(.5, .5, 2.2, 'y', 14), 'blued', [0, 55, 0]); d.add(k.done(M)); { const q = add(AX.b, 148, 12.4); d.position.set(q[0] * K, 0, q[1] * K); d.rotation.y = -2.62; } o.add(d);
  o.userData = { spin, crown, stem, click: d }; return o;
}
export function train(M, K) {
  const o = new T.Group(), one = (q, f) => { const g = new T.Group(), b = new Build(K); f(b); g.add(b.done(M)); g.position.set(q[0] * K, 0, q[1] * K); const w = new T.Group(); w.add(g); o.add(w); return g; };
  const w2 = one(AX.w2, b => { b.add(ext(gearShape(8, .5, .2), 1.9, .12, 12), 'steelP', [0, 62.9, 0], UP).add(cyl(.62, .62, 12.6, 'y', 16), 'steelP', [0, 60.3, 0]); wheel(b, 26, 64.4, .9, 'brassP', 5); }), w3 = one(AX.w3, b => { b.add(ext(gearShape(7, .5, .2), 1.5, .12, 12), 'steelP', [0, 64.8, 0], UP).add(cyl(.6, .6, 12.6, 'y', 16), 'steelP', [0, 60.3, 0]); wheel(b, 22, 58, .9, 'brassP', 5); }), idle = one(AX.idle, b => { b.add(cyl(.75, .75, 12.6, 'y', 16), 'steelP', [0, 60.3, 0]).add(cyl(1.5, 1.5, 2.2, 'y', 20), 'steelP', [0, 62.7, 0]); wheel(b, 38, 62.25, 1, 'brassP', 6); });
  o.userData = { w2, w3, idle }; return o;
}
export function fan(M, K) {      // ветряк: воздух держит скорость, чтобы песня не убегала
  const o = new T.Group(), g = new T.Group(), b = new Build(K); b.add(cyl(.45, .45, 12.4, 'y', 14), 'steelP', [0, 60.3, 0]).add(ext(gearShape(6, .5, .2), 1.6, .1, 10), 'steelP', [0, 58.5, 0], UP).add(lathe([[0, 60.2], [1.1, 60.2], [1.3, 60.5], [1.3, 63.7], [1.1, 64], [0, 64]], 'y', 24), 'gold');
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, s = new T.Shape(); s.moveTo(1, -1.4); s.lineTo(4.5, -1.75); s.quadraticCurveTo(5.3, -1.7, 5.3, -.9); s.lineTo(5.3, .9); s.quadraticCurveTo(5.3, 1.7, 4.5, 1.75); s.lineTo(1, 1.4); s.closePath(); b.add(ext(s, .32, .06), 'brassP', [0, 62.1, 0], [0, a, 0]); }
  g.add(b.done(M)); g.position.set(AX.fan[0] * K, 0, AX.fan[1] * K); o.add(g); o.userData = { spin: g }; return o;
}
// профили кулачков: радиус от угла. Первый — ноты и клюв, второй — крылья и хвост, третий — подъём
const lift = x => { const c = Math.cos(x); return 7.35 - 1.5 * Math.max(0, c - .72) / .28; };
export const CAM = [x => 7.1 + .32 * Math.sin(x * 31) * (.6 + .4 * Math.sin(x * 5)) + .22 * Math.sin(x * 13 + 1), x => 6.9 + .5 * Math.sin(x * 9) + .2 * Math.sin(x * 4 + 2), lift];
export function cams(M, K) {
  const o = new T.Group(), g = new T.Group(), b = new Build(K); b.add(cyl(.8, .8, 12.6, 'y', 18), 'steelP', [0, 60.3, 0]).add(box(2, 9, 2, .15), 'steelP', [0, 58.4, 0]); wheel(b, 25, 62.25, 1, 'brassP', 5);
  CAM.forEach((f, k) => { const s = new T.Shape(), n = 92; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = f(a); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); for (let i = 0; i < 4; i++) s.holes.push(hole(Math.cos(i * PI / 2 + k * .4) * 3.9, Math.sin(i * PI / 2 + k * .4) * 3.9, 1.15)); b.add(ext(s, 1.15, .12), k & 1 ? 'gold' : 'steelP', [0, 55.4 + k * 1.95, 0], UP).add(cyl(2.2, 2.2, .8, 'y', 24), 'brassP', [0, 56.4 + k * 1.95, 0]); });
  g.add(b.done(M)); g.position.set(AX.cam[0] * K, 0, AX.cam[1] * K); o.add(g);
  const levers = [], post = new Build(K); post.add(cyl(.6, .6, 12.4, 'y', 14), 'blued', at(AX.lev, 60.3)); o.add(post.done(M)); const L = Math.hypot(...AX.lev);
  for (let k = 0; k < 3; k++) { const q = new T.Group(), c = new Build(K), to = Math.atan2(AX.lev[1], -AX.lev[0]), down = Math.atan2(-(AX.cam[1] - AX.lev[1]), AX.cam[0] - AX.lev[0]); c.add(ext(link(0, 0, 1.15, Math.cos(to) * (L - 3.6), Math.sin(to) * (L - 3.6), .5, [[0, 0, .62]]), .7, .1), 'steelP', [0, 0, 0], UP).add(ext(link(0, 0, 1.1, Math.cos(down) * 2.5, Math.sin(down) * 2.5, .55), .7, .1), 'steelP', [0, 0, 0], UP).add(cyl(.62, .62, 1, 'y', 14), 'rubyT', [Math.cos(down) * 2.6, 0, -Math.sin(down) * 2.6]); q.add(c.done(M)); q.position.set(AX.lev[0] * K, (55.4 + k * 1.95) * K, AX.lev[1] * K); o.add(q); levers.push(q); }
  o.userData = { spin: g, levers }; return o;
}
export function bridge(M, K) {
  const b = new Build(K), s = disc(31.2, 96); const P = (q, r) => s.holes.push(hole(q[0], -q[1], r));
  P([0, 0], 2.7); for (const p of POST) P(p, .62); for (const p of LUG) P(p, 1.05); P(AX.fan, 5.9); P(AX.w2, .8); P(AX.idle, .9); P(AX.b, 1.2); P(AX.cam, 1); P(AX.w3, .75);
  const slot = (q, r, a0, a1, w) => { const p = new T.Path(), c = [q[0], -q[1]]; p.absarc(c[0], c[1], r + w, a0, a1, false); p.absarc(c[0], c[1], r, a1, a0, true); p.closePath(); s.holes.push(p); };      // окна: сквозь них видно барабан, кулачки и колесо
  for (let i = 0; i < 3; i++) { slot(AX.b, 3.4, i * TAU / 3 + .2, (i + 1) * TAU / 3 - .2, 3.4); slot(AX.cam, 3.2, i * TAU / 3 + .7, (i + 1) * TAU / 3 + .28, 3); slot(AX.idle, 3.1, i * TAU / 3 + .5, (i + 1) * TAU / 3 + .05, 3); }
  for (let i = 0; i < 3; i++) slot([0, 0], 25, i * TAU / 3 + [.42, .5, .5][i], i * TAU / 3 + [.98, 1.25, 1.2][i], 2.2);
  b.add(ext(s, 1.5, .28, 8), 'rayed', [0, TOP + .75, 0], UP); for (const [q, r] of [[AX.w2, 1.6], [AX.idle, 1.6], [AX.b, 2], [AX.cam, 1.7], [AX.w3, 1.5]]) jewel(b, q, TOP + 1.38, r);
  b.add(tube(5.9, 6.5, 0, .5, 'y', 48, .15), 'gold', at(AX.fan, TOP + 1.4)).add(cyl(.4, .4, .7, 'y', 12), 'gold', at(AX.fan, TOP - .7));
  { const c = [Math.sin(-1), Math.cos(-1)]; b.add(box(12.4, .55, 1.5, .1), 'gold', at(AX.fan, TOP + .1), [0, .5, 0]).add(tube(.45, 1.1, -.4, .5, 'y', 20, .1), 'gold', at(AX.fan, TOP + .2)); }
  { const [x, z] = polar(KEYAZ, 24.9), f = new T.Shape(); f.moveTo(-3.2, 0); f.lineTo(3.2, 0); f.lineTo(2.4, -10.4); f.lineTo(1.15, -10.4); f.lineTo(1.15, -8.8); f.absarc(0, -8.8, 1.15, 0, PI, false); f.lineTo(-1.15, -10.4); f.lineTo(-2.4, -10.4); f.closePath(); b.add(ext(f, 1.2, .15), 'gold', [x, TOP + .2, z], [0, KEYAZ * RAD, 0]); }      // подвес: держит заводной вал
  return b.done(M);
}
/* ---------- голос ---------- */
export const PIPE = { p: [20.5, 72.6, 2], az: 0 }, LUNG = { p: [-20.2, 68, 3] };
export function whistle(M, K) {      // серебряный свисток: поршень внутри меняет ноту
  const o = new T.Group(), b = new Build(K), [x, y, z] = PIPE.p, s = new T.Shape(), r = 2.9;
  b.add(tube(1.95, r, -9.5, 4.6, 'z', 40, .2), 'silver', [x, y, z]).add(lathe([[1.95, 7.2], [r, 7.2], [r + .3, 7.5], [r + .3, 9.2], [r, 9.5], [.9, 9.5], [.9, 7.4]], 'z', 40), 'silver', [x, y, z]).add(cyl(1.93, 1.93, .4, 'z', 28), 'onyx', [x, y, z + 7.3]);
  { const h = new T.Shape(); h.absarc(0, 0, r, -PI * .82, -PI * .18 + PI, false); h.absarc(0, 0, 1.95, PI * .82, -PI * .82, true); b.add(ext((() => { const q = new T.Shape(); q.absarc(0, 0, r, PI * .86, PI * 2.14, false); q.absarc(0, 0, 1.95, PI * 2.14, PI * .86, true); q.closePath(); return q; })(), 3, .1, 28), 'silver', [x, y, z + 5.9]); }      // окно: край, о который режется воздух
  b.add(box(3.4, .3, 2, .08), 'silver', [x, y + 2.2, z + 4], [-.34, 0, 0]); for (const q of [-7.6, 2.2]) b.add(tube(r, r + .45, 0, 1, 'z', 40, .15), 'gold', [x, y, z + q]).add(box(5.2, 2.2, 1.6, .3), 'gold', [x, 69.1, z + q + .5]).add(cyl(.55, .55, .5, 'y', 14), 'blued', [x + 2, 70.4, z + q + .5]).add(cyl(.55, .55, .5, 'y', 14), 'blued', [x - 2, 70.4, z + q + .5]);
  o.add(b.done(M)); const rod = new T.Group(), c = new Build(K); c.add(cyl(.55, .55, 9, 'z', 14), 'steelP', [x, y, z - 11]).add(lathe([[0, -16.6], [.9, -16.6], [1.35, -16.2], [1.35, -15.2], [.9, -14.8], [0, -14.8]], 'z', 24), 'rubyT', [x, y, z]).add(cyl(1.9, 1.9, 1.6, 'z', 28), 'brassP', [x, y, z - 6.6]); rod.add(c.done(M)); o.add(rod); o.userData = { rod }; return o;
}
// мехи: две дощечки и кожаная гармошка между ними; открываются углом
const BW = 11.5, BL = 17, FOLDS = 5;
export function bellows(M, K) {
  const o = new T.Group(), g = new T.Group(), b = new Build(K), sh = new T.Shape(); const L = BL, W = BW; sh.moveTo(-L / 2, -W / 2 + .8); sh.quadraticCurveTo(-L / 2, -W / 2, -L / 2 + .8, -W / 2); sh.lineTo(L / 2 - 3, -W / 2); sh.quadraticCurveTo(L / 2, -W / 2, L / 2, 0); sh.quadraticCurveTo(L / 2, W / 2, L / 2 - 3, W / 2); sh.lineTo(-L / 2 + .8, W / 2); sh.quadraticCurveTo(-L / 2, W / 2, -L / 2, W / 2 - .8); sh.closePath();
  b.add(ext(sh, .9, .2), 'gold', [0, .45, 0], UP); g.add(b.done(M)); const lid = new T.Group(), c = new Build(K); c.add(ext(sh, .9, .2), 'gold', [L / 2, .45, 0], UP).add(tube(1.5, 2.6, 0, .4, 'y', 28, .12), 'silver', [L / 2 + 1, .85, 0]).add(cyl(1.5, 1.5, .3, 'y', 24), 'leather', [L / 2 + 1, .95, 0]).add(cyl(.45, .45, .4, 'y', 12), 'blued', [2.4, .95, 3.6]).add(cyl(.45, .45, .4, 'y', 12), 'blued', [2.4, .95, -3.6]); lid.add(c.done(M)); lid.position.set(-L / 2 * K, 1 * K, 0); g.add(lid);
  const n = 28, m = FOLDS * 2, geo = new T.BufferGeometry(), P = new Float32Array((n + 1) * (m + 1) * 3), ix = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, d = a + n + 1; ix.push(a, d, a + 1, a + 1, d, d + 1); } geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.length), 3)); geo.setAttribute('grain', new T.BufferAttribute(new Float32Array(P.length / 3 * 4), 4)); geo.setIndex(ix);
  const ring = Array.from({ length: n + 1 }, (_, i) => { const p = sh.getPointAt(i / n % 1); return [p.x * .93, -p.y * .9]; }), skin = new T.Mesh(geo, M.leather); skin.castShadow = skin.receiveShadow = true; g.add(skin);
  const set = open => { const A = .06 + open * .34, ca = Math.cos(A), sa = Math.sin(A); lid.rotation.z = A; let k = 0; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [x, z] = ring[i], q = j & 1 ? 1 : .86, X = (x * q + L / 2), a = A * j / m; P[k++] = (-L / 2 + X * Math.cos(a)) * K; P[k++] = (.9 + .15 * j / m + X * Math.sin(a)) * K; P[k++] = z * q * K; } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); };
  set(.5); o.userData = { set }; g.position.set(LUNG.p[0] * K, LUNG.p[1] * K, LUNG.p[2] * K); g.rotation.y = PI - .15; o.add(g);
  // воздушная трубка к свистку: огибает птичку спереди
  o.add(new Build(K).add(tubePath([[-19.5, 69, 9.4], [-15.5, 70.2, 15.6], [-6, 70.6, 20.6], [6, 71, 20.4], [14, 72, 16.8], [18.4, 72.5, 13.6], [20.4, 72.6, 11.2]], .85, 48, 12), 'copper').add(cyl(1.25, 1.25, 1.4, 'z', 20), 'gold', [20.5, 72.6, 11.6]).done(M)); return o;
}
export function ring(M, K) { const s = disc(31.4, 96); s.holes.push(disc(27.7, 96, T.Path)); for (const p of LUG) s.holes.push(hole(p[0], -p[1], .62)); return new Build(K).add(ext(s, 1.3, .3, 9), 'gold', [0, TOP + 2.15, 0], UP).done(M); }
// подъёмная колонна: гильза неподвижна, шток с веточкой ходит на 23 мм
export const PERCH = 70.4, TRAVEL = 23.4;
export function column(M, K) {
  const o = new T.Group(), b = new Build(K); b.add(lathe([[1.65, 46], [2.35, 46], [2.5, 46.3], [2.5, 68], [5.2, 68], [5.5, 68.3], [5.5, 68.9], [5.1, 69.3], [3, 69.5], [1.65, 69.5], [1.65, 46]], 'y', 40), 'gold'); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5; b.add(cyl(.55, .55, .45, 'y', 14), 'blued', [Math.sin(a) * 4.2, 69.3, Math.cos(a) * 4.2]); } o.add(b.done(M));
  const rod = new T.Group(), c = new Build(K); c.add(cyl(1.5, 1.5, 23.4, 'y', 28), 'goldP', [0, PERCH - 12.2, 0]).add(lathe([[0, -1.1], [1.6, -1.1], [2.6, -.5], [2.9, -.1], [2.6, 0], [0, 0]], 'y', 32), 'gold', [0, PERCH, 0]);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .3, s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(1.3, 1.3, 0, 3.4); s.quadraticCurveTo(-1.3, 1.3, 0, 0); c.add(ext(s, .3, .08), 'gold', [Math.sin(a) * 2, PERCH - .5, Math.cos(a) * 2], [PI / 2 - .35, 0, -a, 'YXZ']); }
  c.add(tubePath([[-2.5, PERCH + .1, .5], [-.6, PERCH + .35, .5], [1.4, PERCH + .2, .5], [2.7, PERCH + .35, .5]], .42, 16, 8), 'gold'); rod.add(c.done(M)); o.add(rod); o.userData = { rod }; return o;
}
