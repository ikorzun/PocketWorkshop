// Ювелирное яйцо с поющей птичкой, вещь начала XX века своего рисунка: 150 мм с подставкой. Эмаль поверх гравировки, решётка с алмазами, внутри — настоящий механизм поющей табакерки.
// X вправо, Y вверх, Z к зрителю, ось яйца x = z = 0, стол y = 0. Углы по кругу — от зрителя к правой стороне. Механизм собирают над яйцом и опускают внутрь целиком.
import * as T from '../../vendor/three.js';
import { matcap, paint, texture, caps, loadCaps } from '../materials.js';
import { cyl, lathe, box, ext, tube, hole, poly, tubePath, Build, click, plain } from '../kit.js';
import { host } from '../host.js';
import { chased, smooth, N, BELT, rAt, nAt, sAt, yAt, AZ, spot, crust, knots, lattice, enamel, COLORS, ink, rose, gem, LAMPS } from './egg-shell.js';
import { clay, sm, ball, egg3, limb } from './clay.js';
import * as W from './egg-works.js';
import * as B from './egg-bird.js';
import { SONGS } from './birdsongs.js';
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, K = .05, at = (x, y, z) => [x * K, y * K, z * K], V = (x, y, z) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;
const kit = { cyl, tubePath, lathe }, b = () => new Build(K), UP = [-PI / 2, 0, 0], ring3 = (r, w, y, n = 96) => [new T.TorusGeometry(r, w, 10, n), 'gold', [0, y, 0], [PI / 2, 0, 0]], around = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
export const LIFT = 232, HINGE = [0, 90, -38.8], RUBY = [0, 88.1, 38.6], PR = 1.72, PEARL = 36.9, GAP = 11.6 * RAD, FRONT = [0, 1], KEYR = 31.4;
const wall = (y0, y1, off, n) => Array.from({ length: n + 1 }, (_, i) => { const y = y0 + (y1 - y0) * i / n, [nr, ny] = nAt(y); return [Math.max(0, rAt(y) + off * nr), y + off * ny]; });
const beads = (q, r, y, n, w, mat = 'gold', a0 = 0) => { const s = new T.SphereGeometry(w, 7, 4); for (let i = 0; i < n; i++) q.add(s, mat, around(r, a0 + i * TAU / n, y)); return q; };

/* ---------- подставка: три львиные лапы ---------- */
const paw = (() => { let g; return () => g ||= (() => {
  const f = (x, y, z) => { const X = Math.abs(x); let d = egg3(x, y - 3.5, z - 24.6, 4.7, 3.7, 5.6); d = sm(d, limb(x, y, z, [0, 4.6, 22.2], [0, 9.6, 19.6], 3.7, 2.9), 2); d = sm(d, limb(x, y, z, [0, 9.6, 19.6], [0, 13.6, 19.4], 2.9, 4.6), 2);
    const toe = sm(egg3(X - 1.45, y - 2.5, z - 30.6, 1.5, 2.3, 2.9), egg3(X - 4, y - 2.3, z - 28.9, 1.45, 2.1, 2.8), .7); d = sm(d, toe, 1.3); d = sm(d, ball(X - 5, y - 1.9, z - 23, 1.3), 1.2); return Math.max(d, -y); };
  return clay(f, [-7.4, -.6, 13, 7.4, 13.4, 35], .6); })(); })();
function base(M) {
  const o = new T.Group(), q = b(); q.add(lathe([[0, 10.4], [21, 10.4], [22.4, 10.8], [24.4, 11.4], [26.2, 12.4], [26.6, 13.2], [26.2, 14], [24.9, 14.5], [24, 14.7], [24, 20.4], [24.9, 20.6], [26, 21], [26.2, 21.6], [25.6, 22.2], [24, 22.5], [23.4, 22.3], [20.6, 22.9], [16.6, 23.7], [12.6, 25.1], [11.9, 25.6], [11.7, 26.4], [10.4, 27], [9.4, 27.8], [8.2, 28.1], [3.1, 28.1], [3.1, 34.6], [2.7, 35], [0, 35]], 'y', 96), 'gold');
  for (let i = 0; i < 6; i++) q.add(new T.TorusGeometry(3.12, .28, 5, 26), 'goldP', [0, 29.2 + i, 0], [PI / 2 + .05, 0, 0]);
  beads(q, 25.1, 14.95, 88, .72); beads(q, 25.1, 20.2, 88, .72); beads(q, 23.6, 22.6, 80, .55, 'goldP');
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3; q.add(paw(), 'gold', [0, 0, 0], [0, a, 0]); const c = cyl(0, .62, 2.3, 'y', 10); for (const x of [-4.1, -1.5, 1.5, 4.1]) { const z = Math.abs(x) > 3 ? 31.4 : 33.2; q.add(c, 'goldP', [Math.sin(a) * z + Math.cos(a) * x, 1.25, Math.cos(a) * z - Math.sin(a) * x], [1.95, a, 0, 'YXZ']); } const s = new T.Shape(); s.moveTo(-4.8, 0); s.quadraticCurveTo(-5.4, -5, 0, -8.6); s.quadraticCurveTo(5.4, -5, 4.8, 0); s.closePath(); q.add(ext(s, 1.2, .4), 'goldP', around(24.4, a, 13), [.32, a, 0, 'YXZ']).add(new T.SphereGeometry(1.15, 14, 10), 'goldP', around(24.9, a, 9.6)); }
  o.add(q.done(M)); const n = 16, w = TAU * 24.3 / n, g = new T.CylinderGeometry(24.35 * K, 24.35 * K, 5.1 * K, 96, 4, true), p = g.attributes.position, uv = g.attributes.uv, t = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const a = uv.getX(i) * TAU; uv.setXY(i, uv.getX(i) * n, p.getY(i) / K / w); t.set([Math.cos(a), 0, -Math.sin(a), 0], i * 4); } g.setAttribute('grain', new T.BufferAttribute(t, 4)); g.translate(0, 17.55 * K, 0); const m = new T.Mesh(g, M.band); m.receiveShadow = m.castShadow = true; o.add(m);
  { const g = new T.LatheGeometry([[23.3, 22.45], [20.6, 23.05], [18.4, 23.45], [16.6, 23.85], [14.4, 24.5], [12.6, 25.25], [11.8, 25.7]].map(p => new T.Vector2(...p)), 80), p = g.attributes.position, uv = g.attributes.uv, t = new Float32Array(p.count * 4); { const n = g.attributes.normal; if (n.getY(10) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); } } for (let i = 0; i < p.count; i++) { uv.setXY(i, .5 + p.getX(i) / 60, -p.getZ(i) / 60); t.set([1, 0, 0, 0], i * 4); } g.setAttribute('grain', new T.BufferAttribute(t, 4)); o.add(skin(g, M.band)); }      // купол: лучи расходятся от ножки
  return o;
}
/* ---------- чашечка из золотых листьев ---------- */
function leaf(uc, y0, y1, half, low, thick, curl) {
  const A = 18, C = 10, P = [], uv = [], ix = [], put = (t, q, back) => { const w = half * Math.max(0, 1 - t ** 2.1) ** .92 * (1 + .05 * Math.sin(t * 34) * smooth(.4, .6, t) * (1 - t)), y = y0 + (y1 - y0) * t, rib = Math.exp(-((q * 7) ** 2)), off = low + thick * (1 - q * q) * (1 - .35 * t) + .3 * rib * (1 - t * .6) + curl * clamp((t - .62) / .38, 0, 1) ** 2, [nr, ny] = nAt(y), r = rAt(y), a = AZ(uc + q * w), d = back ? Math.max(.12, off - .62) : off; return [Math.sin(a) * (r + d * nr), y + d * ny, Math.cos(a) * (r + d * nr)]; };
  for (const back of [false, true]) { const o = P.length / 3; for (let i = 0; i <= A; i++) for (let j = 0; j <= C; j++) P.push(...put(i / A, j / C * 2 - 1, back)), uv.push(i / A, back ? -2 : j / C * 2 - 1); for (let i = 0; i < A; i++) for (let j = 0; j < C; j++) { const a = o + i * (C + 1) + j, d = a + C + 1; back ? ix.push(a, d, a + 1, a + 1, d, d + 1) : ix.push(a, a + 1, d, a + 1, d + 1, d); } }
  const m = (A + 1) * (C + 1), e = (i, j) => i * (C + 1) + j; for (let i = 0; i < A; i++) for (const j of [0, C]) { const a = e(i, j), d = e(i + 1, j); j ? ix.push(a, a + m, d, d, a + m, d + m) : ix.push(a, d, a + m, d, d + m, a + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function calyx(M) {
  const q = b(); q.add(lathe([[3.4, 28.4], [7, 28.4], [7.4, 28.8], [7.2, 29.6], [5, 30.2], [4.6, 31], [5.4, 31.7], [8.4, 32.2], [9.2, 33.4], [8.4, 34.8], [5.6, 35.4], [5.1, 36], [5.6, 36.8], [7.2, 37.6], [9.4, 38.9], [11.4, 40.6], [12, 41.7], [11.6, 42], ...wall(40.8, 41.8, .16, 3).reverse().map(([r, y]) => [Math.max(r, 4.3), y]), [4.3, 40], [4.3, 35.6], [3.4, 35.4], [3.4, 28.4]], 'y', 80), 'gold');
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16; q.add(new T.SphereGeometry(1, 12, 8), 'goldP', around(8.5, a, 33.5), [0, a, 0], [1.15, 1.25, .75]); }
  for (let i = 0; i < N; i++) q.add(leaf(i + .5, 41, 54, .46, .3, .55, .9), 'leaf').add(leaf(i, 40.7, 59.4, .47, 1, 1.3, 3), 'leaf'); return q.done(M);
}
/* ---------- скорлупа ---------- */
const skin = (g, m) => { g.scale(K, K, K); const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const seat = (q, u, s, r) => { const { p, n } = spot(u, s, .1), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...n))); q.add(tube(r * .82, r * 1.22, -.5, .55, 'y', r === BIG ? 48 : 20, .16), 'goldP', p, [e.x, e.y, e.z]); };
export const size = r => 1.15 + 1.15 * r / 35;
const LOWK = knots(60, 84), UPK = knots(94, 135.5), isFront = ([u, s]) => u === FRONT[0] && s === FRONT[1], GEMS = [...UPK.filter(q => !isFront(q)).map(q => [...q, 1]), ...LOWK.map(q => [...q, 0])];
const front = spot(...FRONT, .1), BIG = 2.75;
function shell(M) {
  const o = new T.Group(), q = b(), a = W.KEYAZ * RAD; for (const g of lattice(45.5, 86.8, .12, .46)) q.add(g, 'gold');
  q.add(lathe([[0, 37], [3.7, 37], [4, 37.3], [4, 39.7], ...wall(40.6, 45.4, .02, 6), ...wall(40.6, 45.4, -1.4, 6).reverse(), [0, 41.4]], 'y', 72), 'gold');
  q.add(lathe([[32.3, 85.7], [35, 85.7], [36.4, 86], [37, 86.4], [36.7, 86.7], [35.75, 87.3], [35.45, 88.1], [35.75, 88.9], [36.7, 89.5], [37, 89.8], [36.6, 90], [33.5, 90], [33.5, 87.5], [32.3, 87.5], [32.3, 85.7]], 'y', 120), 'gold');
  q.add(lathe([[28.4, 65.2], [30.7, 63.6], [31.2, 66.5], [28.4, 66.5], [28.4, 65.2]], 'y', 96), 'gold'); for (const p of W.LUG) q.add(cyl(1.7, 1.7, 1.6, 'y', 20), 'gold', [p[0], 65.65, p[1]]);
  q.add(tube(1.65, 2.8, 33, 37.2, 'z', 32, .25), 'goldP', [0, RUBY[1], 0]);      // втулка под шток рубина
  q.add(tube(1.75, 3.3, 0, 5, 'z', 36, .3), 'goldP', [Math.sin(a) * 26.6, W.KEYY, Math.cos(a) * 26.6], [0, a, 0]).add(tube(3.2, 4.4, 2.4, 3.6, 'z', 40, .4), 'gold', [Math.sin(a) * 26.6, W.KEYY, Math.cos(a) * 26.6], [0, a, 0]); for (let i = 0; i < 10; i++) { const t = i * TAU / 10, [x, y] = [Math.cos(t) * 3.85, Math.sin(t) * 3.85]; q.add(new T.SphereGeometry(.42, 8, 6), 'goldP', [Math.sin(a) * 30.1 + Math.cos(a) * x, W.KEYY + y, Math.cos(a) * 30.1 - Math.sin(a) * x]); }
  for (const s of [1, -1]) q.add(tube(.8, 1.9, s > 0 ? 3.1 : -8, s > 0 ? 8 : -3.1, 'x', 28, .2), 'goldP', HINGE).add(box(4.9, 2.6, 3.4, .4), 'gold', [s * 5.55, 88.5, -37.2]);
  for (const [u, s] of LOWK) seat(q, u, s, size(spot(u, s).r) * .92); o.add(q.done(M), skin(crust(44.6, 86.6, 0, 96, 22), M.enamel)); const l = skin(crust(44.4, 86.2, -1.4, 48, 12, true), M.lining); l.userData.noGhost = true; o.add(l); o.userData.lining = l; return o;
}
function lid(M) {
  const o = new T.Group(), q = b(); for (const g of lattice(93.4, yAt(Math.floor(sAt(135.5) * 2) / 2), .12, .46)) q.add(g, 'gold');
  q.add(lathe([[33.2, 90.2], [36.2, 90.2], [36.8, 90.5], [36.6, 91], [35.7, 91.3], [35.7, 92.7], [36.3, 93], [36.1, 93.5], [34.8, 94], [33, 94], [33.2, 90.2]], 'y', 120), 'gold'); beads(q, 35.75, 92, 112, .62, 'goldP');
  q.add(lathe([...wall(134.6, 138.6, .25, 5), [8.4, 139.8], [7.2, 140.6], [4.2, 141], [3.4, 141.4], [2.6, 142.2], [2.4, 143], [3.3, 143.6], [3.5, 144.1], [2.6, 144.7], [0, 144.9], [0, 138], ...wall(134.6, 137.6, -1.3, 4).reverse()], 'y', 72), 'gold');
  for (let i = 0; i < 16; i++) { const a = AZ(i / 2 + .25), y = 136.4, [nr, ny] = nAt(y); q.add(new T.SphereGeometry(1, 12, 8), 'goldP', around(rAt(y) + .2, a, y), [Math.atan2(ny, nr) * -1 + PI / 2, a, 0, 'YXZ'], [1.35, .7, 3.1]); }
  q.add(new T.SphereGeometry(3.05, 28, 20), 'pearl', [0, 147, 0]).add(new T.TorusGeometry(2.05, .3, 8, 32), 'goldP', [0, 144.9, 0], [PI / 2, 0, 0]); for (let i = 0; i < 4; i++) { const a = i * PI / 2; q.add(tubePath([around(2.1, a, 144.7), around(3.1, a, 146.2), around(3.15, a, 147.6), around(2.7, a, 148.7)], .3, 12, 7), 'goldP'); }
  q.add(tube(.8, 1.9, -3, 3, 'x', 28, .2), 'goldP', HINGE).add(box(5.6, 2.4, 3.6, .4), 'gold', [0, 91.7, -37]);
  for (const k of UPK) if (!isFront(k)) seat(q, k[0], k[1], size(spot(...k).r)); else seat(q, k[0], k[1], BIG);
  o.add(q.done(M), skin(crust(93.6, 137, 0, 96, 26), M.enamel)); const l = skin(crust(90.4, 137.2, -1.35, 64, 18, true), M.liner); { const { uv, position: q } = l.geometry.attributes; for (let i = 0; i < uv.count; i++) { const a = Math.atan2(q.getX(i), q.getZ(i)), k = (sAt(137.2) - sAt(q.getY(i) / K)) * .62 + .08; uv.setXY(i, k * Math.cos(a), k * Math.sin(a)); } }      // изнутри — одно большое солнце от макушки
  o.add(l); l.userData.noGhost = true;
  // четыре лапки переднего камня: стоят открытыми, пока их не прижмут
  const claws = []; { const f = V(...front.n), e1 = V(1, 0, 0), e2 = f.clone().cross(e1); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, d = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)), g = new T.Group(), c = b(); c.add(tubePath([[0, -.6, 0], [0, .9, .05], [0, 1.6, -.35], [0, 1.95, -1.1]], .42, 12, 8), 'goldP').add(new T.SphereGeometry(.5, 10, 8), 'goldP', [0, 1.95, -1.1]); g.add(c.done(M)); const y = f, z = d, x = y.clone().cross(z); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); g.position.set(...front.p).addScaledVector(d, BIG * 1.12).multiplyScalar(K); g.userData.q = g.quaternion.clone(); o.add(g); claws.push(g); } } o.userData.claws = claws; o.userData.liner = l; return o;
}
/* ---------- кнопка-рубин, решётка, крышечка ---------- */
function ruby(M) {
  const o = new T.Group(), g = new T.Group(), q = b(), z = RUBY[2], y = RUBY[1]; q.add(lathe([[3.9, -2.4], [6.2, -2.4], [6.7, -2], [6.7, -1.2], [6.1, -.6], [4.7, -.2], [4.3, .6], [3.9, .6], [3.9, -2.4]], 'z', 64), 'gold', [0, y, z]); for (let i = 0; i < 14; i++) { const a = (i + .5) * TAU / 14; q.add(tube(.8, 1.15, -.3, .3, 'z', 16, .1), 'goldP', [Math.cos(a) * 5.45, y + Math.sin(a) * 5.45, z - .75]).add(rose(.88, .6), 'gem', [Math.cos(a) * 5.45, y + Math.sin(a) * 5.45, z - .7], [PI / 2, 0, 0]); }
  o.add(q.done(M)); const c = b(); c.add(rose(3.95, .66, 8), 'ruby', [0, y, z - .1], [PI / 2, 0, PI / 8, 'ZXY']).add(cyl(4, 3.6, .7, 'z', 40), 'goldP', [0, y, z - .45]).add(cyl(1.5, 1.5, 6.4, 'z', 24), 'steelP', [0, y, z - 4]); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + PI / 8; c.add(tubePath([[Math.cos(a) * 4, Math.sin(a) * 4, -.6], [Math.cos(a) * 4.1, Math.sin(a) * 4.1, .5], [Math.cos(a) * 3.5, Math.sin(a) * 3.5, .95]].map(p => [p[0], y + p[1], z + p[2]]), .3, 8, 6), 'goldP'); } g.add(c.done(M)); o.add(g); o.userData.gem = g; const w = new T.Group(); w.add(o); w.userData = { in: o, gem: g }; return w;
}
const HOLE = 14.6;
function grille(M) {
  const s = W.disc(33.2, 96); s.holes.push(W.disc(HOLE, 64, T.Path)); const drop = (r, a, w, h) => { const p = new T.Path(), f = (x, y) => [Math.cos(a) * (r + y) - Math.sin(a) * x, Math.sin(a) * (r + y) + Math.cos(a) * x]; p.moveTo(...f(0, -h)); p.quadraticCurveTo(...f(w * 1.5, 0), ...f(0, h)); p.quadraticCurveTo(...f(-w * 1.5, 0), ...f(0, -h)); s.holes.push(p); };      // узор: лепестки, капли и точки
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24; drop(20.6, a, 1.7, 2.9); drop(27.6, a + PI / 24, 1.9, 2.5); s.holes.push(hole(Math.cos(a + PI / 24) * 23.7, Math.sin(a + PI / 24) * 23.7, .95), hole(Math.cos(a) * 25.6, Math.sin(a) * 25.6, .8), hole(Math.cos(a) * 29.6, Math.sin(a) * 29.6, .85)); }
  const q = b().add(ext(s, 1.4, .24, 5), 'gold', [0, 88.2, 0], UP).add(...ring3(15.6, .45, 88.9)).add(...ring3(31.7, .5, 88.95, 110)); beads(q, 16.8, 88.95, 60, .42, 'goldP'); for (const x of [2.9, -2.9]) q.add(tube(.42, .95, -.9, .9, 'x', 18, .12), 'goldP', [x, 89.6, -HOLE - .9]).add(box(1.7, .8, 1.6, .2), 'goldP', [x, 89, -HOLE - 1.4]); return q.done(M);
}
export const CAPH = [0, 89.6, -HOLE - .9];
const dial = (r, y, m, down) => { const g = new T.CircleGeometry(r, 64), p = g.attributes.position, uv = g.attributes.uv, t = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { uv.setXY(i, .5 + p.getX(i) / (r * 2.6), p.getY(i) / (r * 2.6)); t.set([1, 0, 0, 0], i * 4); } g.setAttribute('grain', new T.BufferAttribute(t, 4)); g.rotateX(down ? PI / 2 : -PI / 2); g.translate(0, y, 0); return skin(g, m); };
function cap(M) {      // крышечка над птичкой: сверху эмаль, снизу золотое солнце
  const o = new T.Group(), q = b(); q.add(lathe([[0, 87.9], [12.2, 87.9], [12.5, 87.6], [13.9, 87.6], [14.3, 88], [14.3, 88.7], [13.8, 89.1], [12.6, 89.2], [12.2, 88.9], [0, 88.9]], 'y', 80), 'gold').add(tube(.42, .95, -1.9, 1.9, 'x', 18, .12), 'goldP', CAPH).add(box(3, .7, 2, .2), 'goldP', [0, 89.3, -HOLE + .4]).add(cyl(.4, .4, 7.8, 'x', 14), 'steelP', CAPH); beads(q, 13.2, 89.1, 48, .42, 'goldP');
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; q.add(new T.SphereGeometry(1, 10, 7), 'goldP', around(1.9, a, 89.05), [0, a, 0], [.42, .3, 1.3]); } q.add(rose(1.05, .6), 'gem', [0, 89.1, 0]);
  o.add(q.done(M), dial(12.4, 88.96, M.band), dial(12.3, 87.86, M.sun, true)); return o;
}
const pin = M => b().add(cyl(.76, .76, 17.6, 'x', 20), 'steelP', [.2, HINGE[1], HINGE[2]]).add(new T.SphereGeometry(1.5, 18, 12), 'goldP', [9.4, HINGE[1], HINGE[2]], [0, 0, 0], [.75, 1, 1]).done(M);
/* ---------- камни, жемчуг, ключ ---------- */
const stone = (q, [u, s], r, mat = 'gem') => { const { p, n } = spot(u, s, .42), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...n))); return q.add(rose(r, .62), mat, p, [e.x, e.y, e.z]); };
const gemOne = M => stone(b(), FRONT, BIG).done(M);
function gems(M) {
  const o = new T.Group(), list = [], all = [b(), b()]; for (const [u, s, up] of GEMS) { const r = size(spot(u, s).r) * (up ? 1 : .92), g = stone(b(), [u, s], r).done(M); list.push({ o: g, n: spot(u, s).n }); o.add(g); stone(all[up], [u, s], r); }
  const packs = all.map(q => { const g = q.done(M); g.visible = false; g.traverse(m => { m.userData.noGhost = true; }); g.userData.noBox = true; o.add(g); return g; });
  const map = texture(128, 128, (g, w, h) => { g.translate(w / 2, h / 2); const c = g.createRadialGradient(0, 0, 0, 0, 0, 20); c.addColorStop(0, 'rgba(255,255,255,1)'); c.addColorStop(.3, 'rgba(255,255,255,.55)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(-64, -64, 128, 128); for (const [a, l, t] of [[0, 62, 2.6], [PI / 2, 62, 2.6], [PI / 4, 26, 1.6], [-PI / 4, 26, 1.6]]) { g.save(); g.rotate(a); const q = g.createLinearGradient(-l, 0, l, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(-l, 0); g.lineTo(0, -t); g.lineTo(l, 0); g.lineTo(0, t); g.fill(); g.restore(); } }, { repeat: false });
  const stars = Array.from({ length: 9 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); s.visible = false; Object.assign(s.userData, { noGhost: true, noBox: true }); o.add(s); return s; }); o.userData = { list, packs, stars }; return o;
}
const NP = Math.floor((TAU - GAP * 2) / (2 * Math.asin((PR + .03) / PEARL))) + 1, PITCH = (TAU - GAP * 2) / (NP - 1);
function pearls(M) {      // нитка лежит вокруг яйца свободно (loose), а под пальцем жемчужины одна за другой садятся в жёлоб
  const o = new T.Group(), q = b(), s = new T.SphereGeometry(PR, 13, 8); for (let i = 0; i < NP; i++) q.add(s, 'pearl', around(PEARL, GAP + i * PITCH, 88.1)); const m = q.done(M).children[0], l = new T.Mesh(m.geometry.clone(), M.pearl); l.castShadow = l.receiveShadow = true; l.scale.set(1.062, 1, 1.062); m.userData.noBox = l.userData.noGhost = true; o.add(m, l); o.userData = { mesh: m, loose: l, per: s.index.count }; return o;
}
function key(M) {
  const q = b(); q.add(tube(.78, 1.55, -6.6, 6.4, 'z', 28, .2), 'goldP').add(lathe([[1.5, .4], [2.4, .8], [2.5, 1.5], [1.6, 2], [1.5, 2.6], [2.1, 3.1], [2.1, 3.7], [1.5, 4.2], [1.5, .4]], 'z', 32), 'goldP').add(lathe([[0, 6], [1.9, 6], [2.5, 6.6], [2.6, 7.4], [1.9, 8.2], [0, 8.4]], 'z', 32), 'gold');
  for (const [y, z, r] of [[5.1, 10.9, 3.5], [-5.1, 10.9, 3.5], [0, 16.7, 3.7]]) q.add(new T.TorusGeometry(r, .92, 10, 36), 'gold', [0, y, z], [0, PI / 2, 0], [1, 1, 1.15]).add(new T.SphereGeometry(.95, 12, 9), 'goldP', y ? [0, y * 1.78, z + .8] : [0, 0, 21.4]);
  q.add(new T.SphereGeometry(2.1, 20, 14), 'gold', [0, 0, 11.6], [0, 0, 0], [.8, 1, 1]); for (const s of [1, -1]) q.add(rose(1.45, .62, 8), 'ruby', [s * 1.35, 0, 11.6], [0, 0, -s * PI / 2]); return q.done(M);
}
// сюрприз: золотое яичко с гайкой
function toy(M) {
  const o = new T.Group(), prof = (a, z) => Array.from({ length: 11 }, (_, i) => { const t = a + (z - a) * i / 10, y = 4.6 - 4.6 * Math.cos(t); return [Math.sin(t) * 3.35 * (1 + .1 * Math.cos(t)), y]; }), low = b().add(lathe([...prof(0, PI * .5), ...prof(0, PI * .5).reverse().map(([r, y]) => [Math.max(0, r - .4), y + .3])], 'y', 40), 'goldP').add(tube(3.1, 3.65, 4.3, 4.75, 'y', 40, .12), 'gold').add(tube(1.2, 1.9, -.4, .5, 'y', 24, .15), 'gold').done(M), up = new T.Group(), q = b();
  q.add(lathe([...prof(PI * .5, PI), ...prof(PI * .5, PI).reverse().map(([r, y]) => [Math.max(0, r - .4), y - .3])], 'y', 40), 'goldP').add(tube(3.1, 3.65, 4.75, 5.2, 'y', 40, .12), 'gold').add(new T.SphereGeometry(.5, 10, 8), 'ruby', [0, 9.4, 0]); const inn = q.done(M); inn.position.set(0, -4.75 * K, 3.5 * K); up.add(inn); up.position.set(0, 4.75 * K, -3.5 * K);
  const s = new T.Shape(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; i ? s.lineTo(Math.cos(a) * 2.35, Math.sin(a) * 2.35) : s.moveTo(2.35, 0); } s.closePath(); s.holes.push(hole(0, 0, 1.2)); const nut = b().add(ext(s, 1.9, .22, 24), 'steelP', [0, 0, 0], UP).add(tube(1.02, 1.3, -.8, .8, 'y', 24, .1), 'steelP').done(M); o.add(low, up, nut); o.userData = { up, nut }; o.traverse(m => { m.userData.noGhost = m.userData.noBox = true; }); return o;
}

// деталь на шарнире: начало переносим на ось, чтобы она открывалась простым поворотом
const hang = (o, h) => { const w = new T.Group(); o.position.set(-h[0] * K, -h[1] * K, -h[2] * K); w.add(o); w.userData = { ...o.userData }; return w; };
export const MAKE = {
  base, calyx, shell, plate: M => W.plate(M, K), train: M => W.train(M, K), barrel: M => W.barrel(M, K), fan: M => W.fan(M, K), cams: M => W.cams(M, K), bridge: M => W.bridge(M, K), whistle: M => W.whistle(M, K), bellows: M => W.bellows(M, K), ring: M => W.ring(M, K), ruby,
  column: M => { const o = W.column(M, K), t = toy(M); t.position.set(0, W.PERCH * K, 0); t.visible = false; o.userData.rod.add(t); o.userData.toy = t; return o; },
  bird: M => { const o = B.birdBody(M, K, Build, kit), q = b(); for (const s of [1, -1]) q.add(tube(.42, .95, -.8, .5, 'x', 18, .15), 'goldP', [s * 3.5, B.WING[1], B.WING[2]]); q.add(tube(.55, 1.15, -.6, .5, 'z', 18, .15), 'goldP', [0, 4.8, -7.15]); o.add(q.done(M)); return o; }, wings: M => { const o = new T.Group(); for (const s of [1, -1]) { const g = new T.Group(); g.add(B.wing(M, K, s, Build, kit)); g.position.set(s * B.WING[0] * K, B.WING[1] * K, B.WING[2] * K); o.add(g); } return o; }, tail: M => { const o = new T.Group(), g = B.tail(M, K, Build, kit); g.position.set(...B.RUMP.map(v => v * K)); o.add(g); return o; },
  grille, cap: M => hang(cap(M), CAPH), lid: M => hang(lid(M), HINGE), pin, gem: gemOne, gems, pearls, key,
};

let MAT;
export function looks(M) {
  MAT = M;
  if (M.gold) return; M.gold = matcap('gilt', { tint: [1.3, 1.06, .74], shade: [.56, .46, .36], grain: [.05, .02, 30] }); M.goldP = matcap('brass', { tint: [1.16, .98, .78], shade: [.56, .46, .36] });
  M.leaf = chased({ tint: [1.3, 1.06, .74], shade: [.56, .46, .36] }); M.brassP = matcap('gilt', { tint: [1.16, 1.06, .84], grain: [.14, .05, 34], shade: [.55, .5, .42] }); M.perl = matcap('gilt', { tint: [1.16, 1.06, .86], grain: [.34, .05, 30], field: ['perl', 1.9 * K, 1.35 * K], shade: [.55, .5, .42] }); M.rayed = matcap('satin', { tint: [1.3, 1.27, 1.2], grain: [.3, .06, 26], field: ['ray', 22], shade: [.58, .57, .58] });
  M.steelP = matcap('rhodium', { grain: [.12, .05, 34], tint: [1.12, 1.12, 1.14], shade: [.54, .55, .58] }); M.silver = matcap('satin', { tint: [1.36, 1.34, 1.3], grain: [.08, .03, 30], shade: [.56, .56, .6] }); M.copper = matcap('bronze', { tint: [1.3, 1.02, .86], shade: [.54, .46, .42] });
  M.rubyT = matcap('ruby', { tint: [1.6, 1.2, 1.3], shade: [.6, .5, .5] }); M.leather = matcap('porcelain', { tint: [1.02, .95, .84], shade: [.66, .6, .54], side: T.DoubleSide }); M.ivory = matcap('porcelain', { tint: [1.04, .95, .78], shade: [.66, .6, .54], side: T.DoubleSide }); M.maw = new T.MeshBasicMaterial({ color: 0x7a1622, side: T.DoubleSide }); M.onyx = matcap('lacquer', { tint: [1.5, 1.5, 1.6] });
  M.pearl = matcap('porcelain', { tint: [1.03, .985, .95], shade: [.7, .66, .68] }); { const m = M.pearl, f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace(/vec3 outgoingLight=([^;]*);/, 'vec3 outgoingLight=$1;{float q=1.-abs(dot(normal,V));outgoingLight=outgoingLight*mix(vec3(1.),vec3(.80,.72,.74),q*q)+vec3(.10,.02,.06)*smoothstep(.2,.6,q)*(1.-smoothstep(.6,.9,q))+vec3(.0,.05,.05)*smoothstep(.65,1.,q);}'); }; m.customProgramCacheKey = () => 'pearl'; }
  M.gem = gem([.96, .98, 1.04], [.16, .17, .19]); M.ruby = gem([1.3, .03, .075], [.12, .0, .006], 1.5, .2); M.plume = B.plumeMaterial();
  M.enamel = enamel(); M.band = enamel(true); M.liner = enamel('dome'); M.sun = enamel(true); for (const m of [M.liner, M.sun]) { m.userData.ink.inkA.value.set(.02, .22, .78); m.userData.ink.inkB.value.set(1.15, 1.42, 1, 0); } M.lining = matcap('gilt', { tint: [1.24, 1.04, .74], shade: [.5, .42, .34] });
}

/* ---------- сборка ---------- */
/* Мелочь в лотке: перо в сантиметр на телефоне не разглядеть, поэтому там она крупнее, а в пальцах сразу становится своей */
const GROW = { ruby: 1.5, column: 1.35, bird: 1.6, wings: 2.6, tail: 2.3, gem: 2.6 }, kids = o => (o.userData.big || o).children, blow = (o, s) => { const g = o.userData.big, c = o.userData.mid; o.userData.s = s; g.scale.setScalar(s); g.position.copy(c).multiplyScalar(1 - s); };
const make = (id, M) => { const o = MAKE[id](M); if (GROW[id]) { const g = new T.Group(); g.add(...o.children); o.add(g); o.userData.big = g; } return o; };
const MOV = ['plate', 'barrel', 'cams', 'train', 'fan', 'bridge', 'whistle', 'bellows', 'ring'], HIGH = W.PERCH + W.TRAVEL, HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, [0, 0, 0]])), KD = [Math.sin(W.KEYAZ * RAD), 0, Math.cos(W.KEYAZ * RAD)], KEYP = [KD[0] * KEYR, W.KEYY, KD[2] * KEYR];
for (const k of MOV) HOME[k] = at(0, LIFT, 0); for (const k of ['bird', 'wings', 'tail']) HOME[k] = at(0, HIGH, 0); HOME.cap = at(...CAPH); HOME.lid = at(...HINGE); HOME.key = at(...KEYP);
const v = (az, el, w, x = 0, y = 0, z = 0, h = 1.15) => ({ az, el, r: w * K, h, t: at(x, y, z) }), bench = (az, el, w, x = 0, y = 60, z = 0, h) => v(az, el, w, x, y + LIFT, z, h), top = (q, y, lift = LIFT) => at(q[0], y + lift, q[1]), Y = [0, 1, 0], CAPO = -1.78, LIDO = -1.98;
const HOVER = 1 - 46 / LIFT;      // собранный механизм сам спускается к яйцу и ждёт над ним
const LEVEL = {
  driver: 'driver', order: ['base', 'calyx', 'shell', 'plate', 'barrel', 'cams', 'train', 'fan', 'bridge', 'whistle', 'bellows', 'ring', 'ruby', 'column', 'bird', 'wings', 'tail', 'grille', 'cap', 'lid', 'pin', 'gem', 'gems', 'pearls', 'key'],
  trays: [['base', 'calyx', 'shell'], ['plate', 'barrel', 'cams'], ['train', 'fan', 'bridge'], ['whistle', 'bellows', 'ring'], ['ruby', 'column'], ['bird', 'wings', 'tail'], ['grille', 'cap', 'lid', 'pin'], ['gem', 'gems', 'pearls', 'key']],
  parts: {
    base: { name: 'Golden base', task: 'Stand the base on its lion paws', tip: 'Three feet never wobble', first: 'golden base', snd: 'brass', take: 'brass', heavy: true, needs: [], ins: [0, 2.2, 0], show: [.3, .4, 0], view: v(-14, 16, 41, 0, 26, 0) },
    calyx: { name: 'Golden leaves', task: 'Set the leaves on the thread', tip: 'Eight big leaves and eight small ones', first: 'golden leaves', snd: 'egold', take: 'brass', needs: ['base'], ins: [0, 1.9, 0], show: [.3, .3, 0], view: v(-14, 18, 44, 0, 34, 0), twist: { d: Y, travel: 5.6 * K, turns: 3, time: 2, task: 'Screw the leaves down tight', view: v(-14, 14, 38, 0, 34, 0) } },
    shell: { name: 'Enamel shell', task: 'Lower the shell into the leaves', tip: 'Under the enamel, every ray is engraved', first: 'enamel shell', snd: 'egold', take: 'glass', needs: ['calyx'], ins: [0, 2.3, 0], show: [.3, .4, 0], view: v(-10, 16, 52, 0, 56, 0), align: { key: 'face', axis: Y, hub: at(0, 66, 0), off: 1.12, win: .07, teeth: 44, reach: 2.6, guide: [0, 0, 2.05], marks: [['shell', at(0, 63.4, spot(0, sAt(63.4)).p[2] + .6)], ['calyx', at(0, 57.4, spot(0, sAt(57.4)).p[2] + 2.6)]], tick: 'wtick', snd: 'egold', task: 'Line up the two dots', tip: 'The ruby must face the front', view: v(-10, 10, 46, 0, 62, 0) } },
    plate: { name: 'Brass plate', task: 'Now the works. Lay out the plate', tip: 'Five small rubies carry the wheels', first: 'brass plate', snd: 'thin', take: 'thin', needs: ['shell'], ins: [0, 1.5, 0], show: [.5, .3, 0], view: bench(-22, 36, 30, 0, 58) },
    barrel: { name: 'Spring barrel', task: 'Set the spring barrel in place', tip: 'The mainspring is coiled inside', first: 'spring barrel', snd: 'barrel', take: 'brass', needs: ['plate'], ins: [0, 1.5, 0], show: [.5, .3, 0], view: bench(-38, 34, 27, 4, 60, 2), rock: { axis: Y, d: Y, a: .3, travel: .16, n: 4, hub: top(W.AX.b, 62), tick: 'wtick', snd: 'wbridge', task: 'Turn it until the pivot drops', tip: 'The pin must find its hole' } },
    cams: { name: 'Cam stack', task: 'Drop the cams onto their pivot', tip: 'Beak, wings and lift, cut in steel', first: 'cam stack', snd: 'wbridge', take: 'steel', needs: ['barrel'], ins: [0, 1.6, 0], show: [.5, .5, 0], view: bench(28, 34, 27, -5, 60, 0), detents: { at: [.5, .76], snd: 'wtick' } },
    train: { name: 'Three wheels', task: 'Lower three wheels onto their pivots', tip: 'Each one turns faster than the last', first: 'three wheels', snd: 'wwheel', take: 'thin', needs: ['cams'], ins: [0, 1.2, 0], show: [.6, .3, 0], view: bench(-14, 40, 27, 1, 61, 2), each: o => o.children.map((g, i) => ({ o: g, d: Y, len: 1.1 + i * .35 })) },
    fan: { name: 'Air fan', task: 'Fit the fan by the last wheel', tip: 'Air slows it, so the song keeps time', first: 'air fan', snd: 'wwheel', take: 'thin', needs: ['train'], ins: [0, 1.3, 0], show: [.5, .6, 0], view: bench(18, 32, 20, -5, 60, 6), rock: { axis: Y, d: Y, a: .34, travel: .12, n: 4, hub: top(W.AX.fan, 62), tick: 'wtick', snd: 'mesh', task: 'Wiggle it until the teeth meet' }, turn: { var: 'breeze', free: true, axis: Y, dir: 1, hub: top(W.AX.fan, 63), dial: top(W.AX.fan, 64), r: .42, reach: 1.7, turns: 2, clicks: 16, tick: 'wtick', end: 'wwheel', task: 'Spin the fan with a finger', tip: 'It runs on a ruby, so it hardly slows', view: bench(18, 44, 17, -8, 60, 8) } },
    bridge: { name: 'Upper bridge', task: 'Close the works with the bridge', tip: 'Every pivot must find its jewel', first: 'upper bridge', snd: 'wbridge', take: 'brass', heavy: true, needs: ['fan'], ins: [0, 1.6, 0], show: [.6, .2, 0], view: bench(-14, 42, 37, 0, 62), rock: { axis: [1, 0, 0], d: Y, a: .05, travel: .14, n: 4, tick: 'wtick', snd: 'wbridge', task: 'Rock it down onto the pivots' }, bolts: W.POST.map(p => ({ p: top(p, 68), d: Y, look: 'blue', s: .42, view: bench(-14, 52, 27, p[0] * .4, 66, p[1] * .4) })) },
    whistle: { name: 'Silver whistle', task: 'Clip the whistle to the bridge', tip: 'A sliding piston makes every note', first: 'silver whistle', snd: 'tube', take: 'tube', needs: ['bridge'], ins: [.3, .9, 0], show: [.5, .7, 0], view: bench(-34, 34, 30, 8, 68, 2) },
    bellows: { name: 'Leather bellows', task: 'Seat the bellows and their air pipe', tip: 'So small, and it has lungs of its own', first: 'leather bellows', snd: 'cap', take: 'wood', needs: ['whistle'], ins: [0, 1.3, 0], show: [.6, .4, 0], view: bench(22, 32, 32, -4, 68, 4), press: { points: [{ p: at(...[-22, 74.5 + LIFT, 4]), d: Y }], task: 'Press the bellows, let it breathe', tip: 'Soft leather that breathes for the bird', time: .75, snd: 'ebellows', view: bench(26, 26, 22, -12, 70, 4), move: (o, k, s) => { s.air = 1 - k[0]; } }, then: (s, tw) => tw(.9, k => { s.air = k; }) },
    ring: { name: 'Holding ring', task: 'Lay the ring over the bridge', tip: 'It carries the works into the egg', first: 'holding ring', snd: 'ring', take: 'thin', needs: ['bellows'], ins: [0, 1.4, 0], show: [.6, .2, 0], view: bench(-16, 36, 40, 0, 62), carry: MOV, post: async (s, tw) => { s.lower = 0; await tw(1, k => { s.lower = HOVER * k; }); }, press: { points: [{ p: at(0, 70 + 46, 0), d: Y }], task: 'Lower the works into the egg', tip: 'Press and hold', time: 1.7, snd: 'egold', view: v(-16, 22, 56, 0, 90, 0, 1.3), move: (o, k, s) => { s.lower = HOVER + (1 - HOVER) * k[0]; } }, bolts: W.LUG.map(p => ({ p: at(p[0], 69.3, p[1]), d: Y, look: 'blue', s: .4, len: .6, host: P => P.shell.obj, view: v(-16, 76, 36, p[0] * .25, 74, p[1] * .25) })) },
    ruby: { name: 'Ruby button', task: 'Push the ruby in from the front', tip: 'It works the lock inside', first: 'ruby button', snd: 'steel', take: 'glass', needs: ['ring'], ins: [0, 0, 1.4], show: [0, .5, 0], view: v(-22, 14, 28, 2, 86, 30), ...click([0, 0, 2.6 * K], { points: [{ p: at(0, RUBY[1], RUBY[2] + 3), d: [0, 0, 1] }], task: 'Press it until it clicks', time: .3, snd: 'ejewel', view: v(-22, 12, 18, 0, 87, 36) }) },
    column: { name: 'Lifting column', task: 'Slide the column down the middle', tip: 'The perch will rise by itself', first: 'lifting column', snd: 'piston', take: 'brass', slow: true, needs: ['ring'], ins: [0, 1.7, 0], show: [.4, .3, 0], view: v(-16, 40, 40, 0, 78, 0), then: async (s, tw) => { s.b.sound('clift', .5); await tw(.8, k => { s.perch = k; }); } },
    bird: { name: 'The bird', task: 'Set the bird on its perch', tip: 'Every feather is laid one by one', first: 'bird', snd: 'thin', take: 'thin', needs: ['column'], ins: [0, 1.1, 0], show: [.2, -.7, 0], view: v(-32, 14, 20, 0, HIGH + 7, 0), rock: { axis: [1, 0, 0], d: Y, a: .14, travel: .1, n: 4, hub: at(0, HIGH + 1, 0), tick: 'wtick', snd: 'wbezel', task: 'Rock its feet onto the perch' } },
    wings: { name: 'Two wings', task: 'Put a wing on each side', tip: 'A pin at each shoulder', first: 'two wings', snd: 'wtick', take: 'thin', needs: ['bird'], ins: [0, .3, 0], show: [.2, -.7, 0], view: v(-32, 16, 19, 0, HIGH + 7, 0), each: o => kids(o).map((g, i) => ({ o: g, d: [i ? -1 : 1, 0, 0], len: .8 })), fit: o => kids(o).forEach((g, i) => { g.children[0].position.x = (i ? -1 : 1) * 1.5 * K; }), fitted: o => kids(o).forEach(g => { g.children[0].position.x = 0; }), press: { points: [1, -1].map(s => ({ p: at(s * 6, HIGH + B.WING[1], B.WING[2] - .5), d: [s, 0, 0], view: v(s * -58, 10, 15, 0, HIGH + 8, 0) })), task: 'Press the shoulder pins in', tip: 'One on each side', time: .25, snd: 'wbezel', move: (o, k) => kids(o).forEach((g, i) => { g.children[0].position.x = (i ? -1 : 1) * 1.5 * K * (1 - k[i]); }) } },
    tail: { name: 'Tail feathers', task: 'Slip the tail in at the back', tip: 'It will pump along with the song', first: 'tail', snd: 'wtick', take: 'thin', needs: ['bird'], ins: [0, .1, -1], show: [.3, 2.5, 0], view: v(-122, 16, 19, 0, HIGH + 6, -3), detents: { at: [.8], snd: 'wpick' } },
    grille: { name: 'Pierced grille', task: 'Pass the grille over the bird', tip: 'The song comes out through the holes', first: 'grille', snd: 'egold', take: 'thin', slow: true, needs: ['wings', 'tail'], ins: [0, 2.1, 0], show: [.7, .2, 0], view: v(-16, 30, 45, 0, 96, 0) },
    cap: { name: 'Round lid', task: 'Hook the round lid on its hinge', tip: 'The bird pushes it open and shut', first: 'round lid', snd: 'wtick', take: 'glass', needs: ['grille'], ins: [0, .9, -.5], rot: [CAPO, 0, 0], show: [.4, .4, 0], view: v(-22, 26, 32, 0, 98, -4), press: { points: [{ p: at(0, HIGH + 17.4, 4), d: Y }], task: 'Press the bird down inside', tip: 'Gently, by the head', time: 1.1, snd: 'wbezel', view: v(-22, 24, 30, 0, 98, 0), move: (o, k, s) => { s.perch = 1 - k[0]; s.flap = 1 - ease((k[0] - .72) / .28); } } },
    lid: { name: 'Upper half', task: 'Close the egg with the upper half', tip: 'Gold rim to gold rim', first: 'upper half', snd: 'egold', take: 'glass', heavy: true, needs: ['cap', 'ruby'], ins: [0, 2.3, 0], show: [.3, .4, 0], view: v(-14, 14, 56, 0, 92, 0) },
    pin: { name: 'Hinge pin', task: 'Slide the pin into the hinge', tip: 'The hinge hides at the back', first: 'hinge pin', snd: 'shaft', take: 'thin', needs: ['lid'], ins: [1.2, 0, 0], show: [.3, .5, 0], view: v(-160, 20, 38, 3, 97, -30), tap: { points: [at(10.6, HINGE[1], HINGE[2])], d: [1, 0, 0], travel: .16, hits: 3, s: .34, size: .5, snd: 'tap', end: 'wbezel', task: 'Tap the pin home', view: v(-160, 20, 34, 3, 99, -30) }, then: async (s, tw) => { s.b.sound('eopen', .8); await tw(.9, k => { s.lidA = .34 * ease(k); }); await tw(.8, k => { s.lidA = .34 * (1 - ease(k)); }); s.b.sound('eclose', .8); } },
    gem: { name: 'The big diamond', task: 'Set the big diamond in front', tip: 'Rose cut, flat below and domed above', first: 'big diamond', snd: 'ejewel', take: 'glass', needs: ['pin'], ins: front.n.map(q => q * 1.1), show: [.9, .3, 0], view: v(-8, 20, 27, 0, front.p[1] - 1, front.p[2] - 10), press: { points: [0, 1, 2, 3].map(i => { const f = V(...front.n), e1 = V(1, 0, 0), e2 = f.clone().cross(e1), a = PI / 4 + i * PI / 2; return { p: V(...front.p).addScaledVector(e1, Math.cos(a) * BIG * 1.15).addScaledVector(e2, Math.sin(a) * BIG * 1.15).addScaledVector(f, 1.8).multiplyScalar(K).toArray(), d: front.n }; }), task: 'Bend the four gold claws over it', tip: 'They hold the stone, there is no glue', time: .22, snd: 'wpick', view: v(-4, 22, 19.5, 0, front.p[1] + 6, front.p[2] - 2), move: (o, k, s) => { s.claw = [...k]; } } },
    gems: { name: 'All the diamonds', task: 'Now the rest of the diamonds', tip: 'One for every crossing of the net', first: 'diamonds', snd: 'ejewel', take: 'glass', slow: true, needs: ['gem'], ins: [0, 0, .8], show: [.4, .3, 0], view: v(-14, 16, 54, 0, 94, 0), each: o => o.userData.list.map((g, i) => ({ o: g.o, d: g.n, len: 1 + i * 37 % 11 * .09 })), post: s => { s.set = 1; } },
    pearls: { name: 'String of pearls', task: 'Lay the pearls around the egg', tip: `${NP} pearls, all of one size`, first: 'pearls', snd: 'epearl', take: 'glass', needs: ['pin', 'ruby'], ins: [0, 3.3, 0], rail: 3.4, show: [.6, .3, 0], view: v(-18, 28, 48, 0, 96, 0, 1.5), post: s => { s.fill = 0; }, turn: { var: 'roll', free: true, axis: Y, dir: 1, hub: at(0, 88.1, 0), dial: at(0, 88.1, 0), r: 2.2, reach: 3.2, turns: .92, clicks: 26, tick: 'wtick', hum: 'epearl', end: 'epearl', task: 'Press the pearls into the groove', tip: 'Go round the egg with a finger', view: v(-18, 34, 48, 0, 88, 0) } },
    key: { name: 'Golden key', task: 'Slide the key onto its square', tip: 'It fits only this egg', first: 'golden key', snd: 'ckey', take: 'brass', needs: ['gem', 'gems', 'pearls'], ins: KD.map(q => q * 1.5), rot: [0, W.KEYAZ * RAD, 0], show: [.5, .9, 0], view: v(-42, 14, 50, 12, 84, 4), turn: { var: 'wound', free: true, axis: KD, dir: -1, hub: at(...KEYP), dial: at(KEYP[0] + KD[0] * 14, KEYP[1], KEYP[2] + KD[2] * 14), r: .72, reach: 2.6, turns: 2, clicks: 24, hum: 'ewind', end: 'tight', task: 'Wind the spring', tip: 'Turn the key like the arrow shows', view: v(-40, 12, 44, 18, 86, 8) } },
  },
  start: { touch: true, task: 'Press the ruby', tip: 'Not even the tsar knew the surprise', view: v(-20, 14, 60, 0, 88, -4, 1.42), hub: at(...RUBY), r: .5 }, wonWait: 3.4, won: ['It sings!', 'A bird with its own lungs of leather'], wonTitle: 'It sings',
  overview: v(-26, 12, 64, 4, 84, -18, 1.5), title: v(-26, 12, 66, 2, 76, 0, 1.5), play: v(-26, 13, 68, 3, 74, 0, 1.3), idle: 'Press the ruby and it will sing',
};

/* ---------- жизнь ----------
   o — сколько секунд прошло с начала открывания: сперва крышка яйца, за ней круглая крышечка, за ней птичка. Закрывается тем же путём обратно. */
for (const [id, n] of Object.entries(GROW)) { const d = LEVEL.parts[id], { fit, fitted } = d; d.fit = o => { fit?.(o); if (o.userData.mid) return blow(o, o.parent ? 1 : n); o.userData.mid = new T.Box3().setFromObject(o.userData.big).getCenter(V()); }; d.fitted = o => { fitted?.(o); if (o.userData.mid) blow(o, 1); }; }
const LIDT = 1.5, CAPT = 1.05, UPT = 1.2, OPEN = 2.25, FULL = 3.45, PINK = 14, SAVE = 'egg-enamel', near = v(-20, 12, 43, 2, 101, -6, 1.2), solo = v(-16, 9, 23, 3, 104.5, 0, 1.25), closeUp = v(-14, 10, 17, 0, HIGH + 5, 0, 1.2);
const back = x => { x = clamp(x, 0, 1); return 1 + 2.1 * (x - 1) ** 3 + 1.1 * (x - 1) ** 2; };
const FACETS = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [.5, i * TAU / 6]), ...Array.from({ length: 6 }, (_, i) => [.93, (i + .5) * TAU / 6])];
class Sim {
  constructor(p, b) { this.p = p; this.b = b; this.color = clamp(+host.get(SAVE) || 0, 0, COLORS.length - 1); this.from = this.color; this.mix = 1; this.reset(); this.stars = [...GEMS, [...FRONT, 1]].map(([u, s, up]) => { const { p: q, n } = spot(u, s, 3), f = V(...n), e1 = V(Math.cos(AZ(u)), 0, -Math.sin(AZ(u))), e2 = f.clone().cross(e1); return { up, p: V(...q).multiplyScalar(K), n: f, k: 0, r: size(spot(u, s).r) * (u === FRONT[0] && s === FRONT[1] ? 1.6 : 1), f: FACETS.map(([t, a]) => f.clone().multiplyScalar(Math.cos(t)).addScaledVector(e1, Math.sin(t) * Math.cos(a)).addScaledVector(e2, Math.sin(t) * Math.sin(a))) }; }); }
  reset() { Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, demo: false, face: 0, lower: 1, air: .5, breeze: 0, perch: 0, flap: 0, lidA: 0, claw: [1, 1, 1, 1], set: 1, fill: 1, roll: 0, wound: 0, spring: FULL, o: 0, want: false, S: null, n: 0, count: 0, rate: 1, vol: 0, stuck: false, bow: 0, yaw: 0, tilt: 0, beak: 0, flutter: 0, pump: 0, fly: 0, push: 0, toy: 0, crack: 0, wait: 0, msg: null, clock: 0, poke: 0, wv: 0, kv: 0, hush: true, shutS: true }); }
  stop() { this.running = false; }
  run() { Object.assign(this, { running: true, demo: true, o: OPEN, want: true, ready: true, S: { s: SONGS[0], t: .4 } }); }
  enter() { this.running = true; if (this.demo) { this.demo = false; this.want = false; this.S = null; this.count = 0; this.n = 0; } else if (this.want) this.near = 1.2; }      // игра сама ставит общий вид, к птичке подходим чуть погодя
  say(t, s = 4) { this.msg = { t, s }; }
  hand(d, t) { if (t.var === 'breeze') { this.breeze += d; this.w = 0; } else if (t.var === 'roll') { this.roll += d; this.fill = clamp(this.roll / (TAU * t.turns), 0, 1); } else if (t.var === 'wound') { if (d < 0) this.wind(-d); } return d; }
  wind(a) { this.wound -= a; this.spring = Math.min(FULL, this.spring + a / TAU); }
  /* ---------- управление ---------- */
  aim() { return V(...at(...RUBY)); }
  kick() { if (this.since > .4) this.press(); }      // помощь, что крутила ключ, не должна заодно нажать и рубин
  progress() { return this.count || this.S ? 1 : 0; }
  press() {
    if (!this.ready || this.demo) return; this.push = 1; this.b.sound('ejewel', .7); this.b.buzz(12);
    if (this.toy) { if (this.want) { this.want = false; this.wait = 0; this.b.look(true); } return; }
    if (this.want) { if (!this.running) return; if (this.stuck) return this.say('Out of breath. Wind the golden key'); this.S = null; this.want = false; this.b.look(true); return; }
    if (this.spring < .1) return this.say('Wind the golden key first'); this.go();
  }
  go() { this.want = true; this.b.sound('eopen', .9); if (!this.toy) { this.S = null; this.b.look(near); } else this.b.look(near); }
  paint() { this.from = this.color; this.color = (this.color + 1) % COLORS.length; this.mix = 0; host.set(SAVE, this.color); this.b.sound('egold', .45); this.say(COLORS[this.color].n, 2.4); }
  /* ---------- время ---------- */
  step(dt) { this.since = this.ready ? (this.since || 0) + dt : 0;
    this.clock += dt; this.push = Math.max(0, this.push - dt * 4); if (this.msg && (this.msg.s -= dt) <= 0) this.msg = null; if (this.mix < 1) this.mix = Math.min(1, this.mix + dt * 1.6);
    const b = this.b, was = this.o; if (!this.ready) return;
    // пружина: полный завод — три песни и ещё чуть-чуть; под конец ход падает прямо посреди трели
    if (this.S && !this.demo) this.spring = Math.max(0, this.spring - dt * Math.max(this.rate, .3) / this.S.s.len); const goal = this.demo ? 1 : clamp((this.spring - .02) / .16, 0, 1), slow = goal <= 0 ? 0 : .42 + .58 * goal; this.rate += (slow - this.rate) * (1 - Math.exp(-dt * 6));
    const alive = this.want && !this.toy ? this.rate : this.o > 0 ? 1 : 0, w = alive * (this.o > 0 || this.want ? 1 : 0); this.w += (w - this.w) * (1 - Math.exp(-dt * (w > this.w ? 6 : 3))); if (this.w < .004) this.w = 0; this.th += this.w * dt * .32;
    this.o = clamp(this.o + (this.want ? dt : -dt * 1.15), 0, OPEN);
    if (this.o < was) { if (was > .1 && this.o <= .1) { b.sound('eclose', .95); b.buzz(20); b.shake(.25); } if (this.o === 0 && was > 0) this.shut(); }
    if (this.want && was < CAPT && this.o >= CAPT) b.sound('wbezel', .35);
    // видно внутренности — смотрим на всё яйцо, поёт — на птичку
    { const q = !!MAT && MAT.enamel.opacity < .99; if (q !== !!this.seen) { this.seen = q; if (this.running && this.want && !this.toy) b.look(q || !this.S ? near : solo); } }
    // песня
    const S = this.S; if (this.want && !this.toy && this.o >= OPEN && !S && this.bow === 0) { const s = SONGS[this.n % SONGS.length]; this.S = { s, t: -.25 }; if (this.running && !this.seen) b.look(solo); b.started(); this.n++; }
    if (S) {
      S.t += dt * this.rate; { const q = this.stuck; this.stuck = !this.demo && this.rate < .3; if (this.running && q !== this.stuck) { if (this.stuck) { b.look(true); this.near = 0; } else this.near = 1.1; } if (this.near > 0 && (this.near -= dt) <= 0 && this.want) b.look(this.seen ? near : solo); } const on = S.t > 0 && !this.stuck; b.loop(S.s.n, on ? .95 * clamp((this.rate - .3) / .15, 0, 1) : 0, Math.max(.35, this.rate), { at: Math.max(0, S.t), len: S.s.len + 2 }); this.said = S.s.n;
      if (S.t > S.s.len - .1) { b.loop(S.s.n); if (this.demo) S.t = .1; else { this.S = null; this.count++; this.bow = .001; } }
    } else if (this.said) { b.loop(this.said); this.said = null; }
    if (this.stuck && !S) this.stuck = false; if (this.bow > 0) { this.bow += dt / 1.5; if (this.bow >= 1) { this.bow = 0; this.want = false; b.look(true); } }
    b.loop('erun', this.w > .05 ? .22 * this.w : 0, .75 + .3 * this.w);
    // завод: треск собачки идёт за скоростью ключа
    this.wv += (this.kv / Math.max(dt, .004) - this.wv) * (1 - Math.exp(-dt * 12)); this.kv = 0; if (this.running) b.loop('ewind', clamp(this.wv * .14, 0, .7), clamp(.7 + this.wv * .06, .7, 1.4));
    this.live(dt, S);
    if (this.toy) { if (this.crack > 0 && this.crack < 1) this.crack = Math.min(1, this.crack + dt / .7); if (this.crack === 1 && this.want && (this.wait -= dt) <= 0) { this.want = false; b.look(true); } }
    else if (this.wait > 0 && (this.wait -= dt) <= 0 && this.running) { this.toy = 1; this.crack = 0; this.go(); this.say('That is not the bird. Tap it', 60); }
  }
  shut() { this.stuck = false; if (this.toy) { this.toy = 0; this.crack = 0; this.count = 0; this.say('The bird is back', 3); return; } if (this.count === 3) this.wait = .7; }
  // птичка: клюв точно по нотам, в паузах голова, хвост и поклоны
  live(dt, S) {
    const t = S ? S.t : -1, sing = S && t > 0 && !this.stuck, i = Math.floor((t + .1) * 40), m = sing ? (+(S.s.beak[i] || 0)) / 9 : 0; this.beak += (m - this.beak) * (1 - Math.exp(-dt * 46)); const rest = sing && !S.s.say.some(([a, c]) => t + .1 > a - .12 && t + .1 < c + .05), c = this.clock, k = q => 1 - Math.exp(-dt * q);
    const look = !this.want ? 0 : sing ? rest ? Math.sin(c * 2.3) * .75 : .5 * Math.sin(t * .9) + .16 * Math.sin(t * 2.7) : .3 * Math.sin(c * .8); this.yaw += (look - this.yaw) * k(rest ? 7 : 4);
    this.tilt += ((sing ? -.16 - .12 * m : this.stuck ? .34 : 0) - this.tilt) * k(6); if (this.poke > 0) this.poke = Math.max(0, this.poke - dt * 1.3); const trill = sing ? clamp(m * 1.3 - .35, 0, 1) * (.5 + .5 * Math.sin(t * 1.7) > .32 ? 1 : .15) : 0; this.flutter += (Math.max(trill, this.poke) - this.flutter) * k(trill > this.flutter || this.poke > this.flutter ? 14 : 5); this.fly += dt * this.rate * 34;
    this.pump += ((sing ? .5 * Math.sin(t * 7.4) * (rest ? 1.2 : .5 + .5 * m) + .18 * m : this.stuck ? -.5 : 0) - this.pump) * k(16); const air = this.w > .05 && this.running ? .5 + .42 * Math.sin(this.th * 26) * this.w + .08 * m : .5; this.air += (air - this.air) * k(10);
  }
  /* ---------- поза ---------- */
  pose(dt = 0) {
    const p = this.p, live = id => p[id].placed && !p[id].loose, run = this.ready, L1 = run ? ease(this.o / LIDT) : this.lidA, F1 = run ? back((this.o - CAPT) / .42) * (this.o > CAPT ? 1 : 0) : this.flap, U1 = run ? ease((this.o - UPT) / (OPEN - UPT)) : this.perch, M = MAT;
    if (!run) for (const id in GROW) { const o = p[id].obj; if (!o.parent) continue; if (o.parent !== p.base.obj.parent) blow(o, GROW[id]); else if (o.userData.s > 1) blow(o, Math.max(1, o.userData.s - dt * 5)); }
    if (live('shell')) p.shell.obj.rotation.y = this.face;
    { const low = live('ring') ? this.lower * LIFT * K : 0; for (const id of MOV) if (live(id)) p[id].obj.position.y = p[id].home.y - low; }
    if (run) { const see = MAT.enamel.opacity < .99, deep = { plate: 1, barrel: 1, cams: 1, train: 1, fan: 1 }; for (const id of MOV) p[id].obj.visible = see || this.o > 0 && !deep[id]; } else for (const id of MOV) p[id].obj.visible = true;      // закрытое яйцо механизм не рисует, а под мостом его не видно и в открытом
    { const a = this.th, u = p.barrel.obj.userData, w = this.wound; u.spin.rotation.y = a; u.stem.rotation.z = -w; u.crown.rotation.y = w * .3; const t = p.train.obj.userData; t.w2.rotation.y = -a * 5; t.w3.rotation.y = a * 5 * 26 / 7; t.idle.rotation.y = -a * 40 / 38 + .06; p.fan.obj.userData.spin.rotation.y = -a * 5 * 26 / 7 * 22 / 6 + this.breeze; const c = p.cams.obj.userData, q = a * 1.6; c.spin.rotation.y = q; c.levers.forEach((g, i) => { g.rotation.y = (W.CAM[i](-q + 1.4) - 7) * .16; }); }
    p.whistle.obj.userData.rod.position.z = (run && this.S ? (.5 - this.beak) * 3.2 * Math.min(1, this.w * 2) : 0) * K; if (Math.abs(this.air - (this.air0 ?? 9)) > .004) p.bellows.obj.userData.set(this.air0 = this.air);
    p.ruby.obj.userData.gem.position.z = -1.5 * K * Math.sin(Math.min(1, this.push) * PI / 2);
    const rise = U1 * W.TRAVEL * K; if (live('column')) p.column.obj.userData.rod.position.y = rise; const cu = p.column.obj.userData; cu.toy.visible = !!this.toy; if (this.toy) { cu.toy.userData.up.rotation.x = -1.9 * back(this.crack); cu.toy.userData.nut.position.set(0, (3.2 + 2.4 * ease(this.crack)) * K, 0); cu.toy.userData.nut.rotation.set(.5 * ease(this.crack), this.clock * 1.1, 0); cu.toy.rotation.y = -.25; }
    // птичка: сидит на веточке, при спуске пригибается
    { const bow = this.bow > 0 ? Math.sin(this.bow * PI) ** .8 : 0, tuck = 1 - ease(U1 * 1.6), Q = this.q0 ||= new T.Quaternion(), e = this.e0 ||= new T.Euler(), base = this.v0 ||= V(0, 0, 0), yaw = this.yaw * .55 * U1, hop = this.poke > 0 ? Math.sin(this.poke * PI) * .7 : 0; base.set(0, (HIGH - W.TRAVEL * (1 - U1) + hop) * K, 0); Q.setFromEuler(e.set(.62 * bow + .3 * tuck * (run || live('cap') ? 1 : 0), yaw, 0, 'YXZ'));
      const put = (id, at0) => { if (!live(id)) return; const o = p[id].obj; o.position.copy(base); o.quaternion.copy(Q); o.visible = !this.toy; }; put('bird'); put('wings'); put('tail');
      const bu = p.bird.obj.userData; bu.head.rotation.set(this.tilt + .3 * bow, this.yaw * .75, this.poke * .25 * Math.sin(this.clock * 20), 'YXZ'); bu.low.rotation.x = .62 * this.beak; bu.top.rotation.x = -.2 * this.beak;
      const f = this.flutter, wv = Math.sin(this.fly) * f; kids(p.wings.obj).forEach((g, i) => { const s = i ? -1 : 1, w = g.children[0]; w.rotation.set(-.22 * f - .1 * Math.max(0, wv), s * (.34 * f + .1 * wv), s * (.62 * f + .5 * wv), 'YXZ'); }); if (live('tail')) kids(p.tail.obj)[0].rotation.x = .1 + this.pump * .42 + .34 * tuck * (run || live('cap') ? 1 : 0); }
    if (live('cap')) p.cap.obj.rotation.x = CAPO * F1; if (live('lid')) p.lid.obj.rotation.x = LIDO * L1; const lm = p.lid.obj;
    { const c = p.lid.obj.userData.claws; c.forEach((g, i) => { g.quaternion.copy(g.userData.q); g.rotateX(.62 * (1 - this.claw[i])); }); }
    // камни на крышке открываются вместе с ней
    { const u = p.gems.obj.userData, on = live('gems') && this.set, A = this.m4 ||= new T.Matrix4(), I = this.m5 ||= new T.Matrix4(); A.makeRotationX(LIDO * L1).setPosition(...at(...HINGE)); A.multiply(I.makeTranslation(...at(...HINGE.map(x => -x)))); u.list.forEach(q => { q.o.visible = !on; }); u.packs.forEach((g, i) => { g.visible = !!on; if (i) { g.position.setFromMatrixPosition(A); g.quaternion.setFromRotationMatrix(A); } }); if (live('gem')) { p.gem.obj.position.setFromMatrixPosition(A); p.gem.obj.quaternion.setFromRotationMatrix(A); } this.shine(on, A, u.stars, dt); }
    { const u = p.pearls.obj.userData, n = p.pearls.placed ? clamp(Math.floor(this.fill * NP + .001), 0, NP) : 0; if (n !== this.np) { this.np = n; u.mesh.visible = n > 0; u.mesh.geometry.setDrawRange(0, n * u.per); u.loose.visible = n < NP; u.loose.geometry.setDrawRange(n * u.per, (NP - n) * u.per); } }
    if (live('key')) { p.key.obj.quaternion.copy(p.key.q).multiply(this.q1 ||= new T.Quaternion()); this.q1.setFromAxisAngle(this.zz ||= V(0, 0, 1), this.wound); p.key.obj.quaternion.copy(p.key.q).multiply(this.q1); }
    if (M) { const x = M.enamel.opacity < .97; p.shell.obj.userData.lining.visible = !x; if (this.mix !== this.mix0 || this.color !== this.col0) { this.mix0 = this.mix; this.col0 = this.color; for (const m of [M.enamel, M.band]) ink(m, this.from, this.color, ease(this.mix)); } }
  }
  // алмаз вспыхивает, когда одна из его граней смотрит точно в лампу: зависит только от поворота вещи
  shine(on, A, pool, dt) {
    const root = this.p.gems.obj, m = root.matrixWorld, n = this.n3 ||= V(0, 0, 0), best = this.best ||= []; best.length = 0; if (on) for (const s of this.stars) {
      let k = 0; for (const f of s.f) { n.copy(f); if (s.up) n.transformDirection(A); n.transformDirection(m); if (n.z < .1) continue; for (const l of LAMPS) { const d = n.dot(l); if (d > .985) k = Math.max(k, (d - .985) / .015); } } if (k > .02) { n.copy(s.n); if (s.up) n.transformDirection(A); n.transformDirection(m); if (n.z > .12) best.push([k * Math.min(1, n.z * 2.4), s]); }
    }
    best.sort((a, c) => c[0] - a[0]); pool.forEach((q, i) => { const e = best[i]; q.visible = !!e; if (!e) return; const [k, s] = e; q.position.copy(s.p); if (s.up) q.position.applyMatrix4(A); const z = s.r * K * (1.6 + 5.2 * k); q.scale.set(z, z, 1); q.material.opacity = Math.min(1, k * 1.5); });
  }
  /* ---------- палец ---------- */
  touch(x, y, palm) {
    if (!this.ready || this.demo) return null; const me = this, d = q => { const c = palm.px(V(...at(...q))); return Math.hypot(x - c.x, y - c.y); }, u = palm.ppu;
    const kc = [KEYP[0] + KD[0] * 12, KEYP[1], KEYP[2] + KD[2] * 12], hits = [[d(RUBY) / Math.max(34, u * .5), 'ruby'], [d(kc) / Math.max(46, u * .72), 'key']]; if (this.want && this.o > 1.9) hits.push([d([0, HIGH + (this.toy ? 5 : 9), 0]) / Math.max(40, u * .62), 'bird']); hits.sort((a, c) => a[0] - c[0]); if (hits[0][0] > 1) return null; const what = hits[0][1];
    if (what === 'ruby') return { move() {}, up(moved) { if (!moved) me.press(); } };
    if (what === 'bird') return { orbit: true, move() {}, up(moved) { if (moved) return; if (me.toy) { if (!me.crack) { me.crack = .001; me.wait = 4.2; me.b.sound('eopen', .55, 1.5); me.b.look(closeUp); me.say('Inside the golden egg, a spare nut', 5); } else me.wait = 0; } else if (me.poke <= 0) { me.poke = 1; me.b.sound('bchirp', .6, 1.3); } } };
    const c = V(...at(...KEYP)), ax = V(...KD); let a = palm.angle(x, y, c, ax); return { move(X, Y) { const q = palm.angle(X, Y, c, ax), da = Math.atan2(Math.sin(q - a), Math.cos(q - a)); a = q; me.turnKey(-da); }, up() {}, tap() { me.auto = 1; } };
  }
  turnKey(a) { if (a <= 0) return; if (this.spring >= FULL) { if (!this.tightS) { this.tightS = 1; this.b.sound('tight', .5); this.say('Fully wound', 2); } return; } this.tightS = 0; this.wind(a); this.kv += a; if (this.near > 0) this.near = 1.1; }
  key(k, down, rep) { if (!down) return k === ' ' || k === 'Enter' || k === 'ArrowRight'; if (k === ' ' || k === 'Enter') { if (!rep) this.press(); return true; } if (k === 'ArrowRight' || k === 'w' || k === 'W') { this.turnKey(.35); return true; } return false; }
  read() { const s = Math.max(0, Math.floor(this.spring + .02)); return [['Spring', `${Math.min(3, this.spring).toFixed(1)} turns`], ['Songs left', this.S ? Math.max(0, Math.floor(this.spring)) : Math.min(3, s)]]; }
  lesson() {
    if (this.msg) return this.msg.t; if (this.toy) return this.crack ? 'Inside the golden egg, a spare nut' : 'That is not the bird. Tap it'; if (this.stuck) return 'It ran down. Turn the golden key';
    if (this.S) return this.count ? 'Tap the bird, or look inside' : 'It sings with real air, not a comb'; if (this.want || this.o > 0) return ' '; if (this.spring < 1) return 'Drag the golden key round to wind it';
    return ['Press the ruby', 'Try another enamel, then press again', 'One more song. Something is hidden'][this.count] ?? 'Press the ruby. Spin it for the sparkle';
  }
  teach() { this.say(this.spring < 1 ? 'Drag the golden key round' : 'Press the ruby in front', 4); }
}
export const egg = {
  id: 'egg', short: plain ? 'Jewel Egg' : 'Fabergé Egg', name: plain ? 'Jeweled Egg' : 'Fabergé Egg', about: 'Wind it and a bird sings', price: 0, rate: 0, level: LEVEL, make, home: HOME, Sim, looks, still: true, upright: true,
  words: { apart: 'The egg will come apart into pieces.', go: 'Controls', take: 'brass', heavy: 'brass' }, xray: ['enamel'], body: { c: at(0, 78, 0), w: 4.4, d: 4.2, low: 4.3 },
  sounds: [...new Set('brass egold glass thin barrel wbridge wwheel mesh wtick tube cap wood ebellows ring ejewel steel piston clift wbezel wpick shaft tap eopen eclose epearl ckey ewind tight erun esong1 esong2 bchirp wscrew wtight bell'.split(' '))],
  controls: [{ label: 'Sing', act: s => s.press(), get: s => s.toy ? 'Close' : s.want ? 'Stop' : 'Sing' }, { label: 'Enamel', act: s => s.paint() }, { label: 'See inside' }], note: 'Press the ruby',
};
