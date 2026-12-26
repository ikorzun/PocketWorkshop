// Детали заднего моста. Размеры в миллиметрах: X — ось колёс (справа плюс), Y — вверх, +Z — крышка, −Z — хвостовик и мотор.
// Общий вид с US 2,016,343 (Oberem, 1935): задняя горловина, крышки подшипников, винтовые кольца, хвостовик на двух подшипниках, пробка в крышке.
// Коробка дифференциала с US 3,052,137 (Russell, 1962, фиг. 1 и 6): фланец под ведомую шестерню, палец, который держит стопорный винт. Кулачки блокировки — с US 1,682,386 (Lewis, 1928, фиг. 4).
import * as T from '../../vendor/three.js';
import { cyl, lathe, box, brick, ext, poly, hole, tube, rounded, tubePath, turned, knurl, inside, Build } from '../kit.js';
import { crown, mark, root, RING, PIN, SIDE, SAT, Z } from './diff-gears.js';

export const PI = Math.PI, TAU = PI * 2, K = 1 / 68, WX = 205, TR = 138, FLOOR = -176, BELT = { y: -139, r: 14, l: 104, w: 35 };
export const V = (x, y, z) => new T.Vector3(x, y, z), B = () => new Build(K), rim = (r, n, a0 = 0) => [...Array(n)].map((_, i) => [Math.cos(a0 + i / n * TAU) * r, Math.sin(a0 + i / n * TAU) * r]);
const ZL = [0, 0, PI / 2], ZR = [0, 0, -PI / 2], ZF = [-PI / 2, 0, 0], both = [1, -1], mir = (p, s) => p.map(([r, x]) => [r, x * s])[s > 0 ? 'slice' : 'reverse']();      // ось детали +Y → −X, +X, −Z

/* ---------- литьё: лист с круглыми отверстиями, натянутый на любую поверхность ---------- */
const lines = (a, b, st, at = []) => { const k = [a, ...at.filter(v => v > a && v < b), b].sort((p, q) => p - q), o = [k[0]]; for (let i = 1; i < k.length; i++) { const d = k[i] - k[i - 1]; if (d < 1e-6) continue; const n = Math.ceil(d / st); for (let j = 1; j <= n; j++) o.push(k[i - 1] + d * j / n); } return o; };
// сетка xs × ys; у отверстия {x, y, r, h, k} квадрат со стороной 2h заменён кольцом от края к кругу. Возвращает треугольники и кромки отверстий
function sheet(xs, ys, holes = []) {
  const tri = [], rims = [], eq = (a, b) => Math.abs(a - b) < 1e-6, ix = (l, v) => l.findIndex(q => eq(q, v));
  const cut = holes.map(h => ({ ...h, i0: ix(xs, h.x - h.h), i1: ix(xs, h.x + h.h), j0: ix(ys, h.y - h.h), j1: ix(ys, h.y + h.h) }));
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { if (cut.some(c => i >= c.i0 && i < c.i1 && j >= c.j0 && j < c.j1)) continue; const a = [xs[i], ys[j]], b = [xs[i + 1], ys[j]], c = [xs[i + 1], ys[j + 1]], d = [xs[i], ys[j + 1]]; tri.push(a, b, c, a, c, d); }
  for (const c of cut) { const e = []; for (let i = c.i0; i < c.i1; i++) e.push([xs[i], ys[c.j0]]); for (let j = c.j0; j < c.j1; j++) e.push([xs[c.i1], ys[j]]); for (let i = c.i1; i > c.i0; i--) e.push([xs[i], ys[c.j1]]); for (let j = c.j1; j > c.j0; j--) e.push([xs[c.i0], ys[j]]);
    const at = (p, k) => { const a = Math.atan2(p[1] - c.y, p[0] - c.x), q = [c.x + Math.cos(a) * c.r, c.y + Math.sin(a) * c.r * (c.k || 1)]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }, n = 3;
    e.forEach((p, i) => { const q = e[(i + 1) % e.length]; for (let k = 0; k < n; k++) { const a = at(p, k / n), b = at(q, k / n), d = at(q, (k + 1) / n), f = at(p, (k + 1) / n); tri.push(a, b, d, a, d, f); } }); rims.push(e.map(p => at(p, 1))); }
  return { tri, rims };
}
const skin = (tri, map, flip) => { const o = []; for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]].map(p => map(...p)); o.push(...a, ...(flip ? c : b), ...(flip ? b : c)); } return o; };
const wall = (a, b, closed) => { const o = [], n = a.length; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n; o.push(...a[i], ...a[j], ...b[j], ...a[i], ...b[j], ...b[i]); } return o; };
const solid = (list, crease = .6) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list.flat(), 3)); g.computeVertexNormals(); return T.toCreasedNormals(g, crease); };
// тело вращения вокруг Z по замкнутому контуру [r, z] с отверстиями в боку: at — [угол, отметка по контуру, радиус]
function shell(pts, step, at) {
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const G = 110, L = len.at(-1);
  const where = v => { let i = 0; while (i < len.length - 2 && v > len[i + 1] + 1e-7) i++; const k = (v - len[i]) / (len[i + 1] - len[i]); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; };
  const holes = at.map(([a, z, side, r, h]) => { let y = 0; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i]; if (Math.sign(q[1] - p[1]) === side && (z - p[1]) * (z - q[1]) <= 0 && p[1] !== q[1] && p[0] > 60) y = len[i - 1] + (len[i] - len[i - 1]) * (z - p[1]) / (q[1] - p[1]); } return { x: a * G, y, r, h }; });
  const xs = lines(0, TAU * G, step, holes.flatMap(h => [h.x - h.h, h.x, h.x + h.h])), ys = lines(0, L, step, [...len.slice(1, -1), ...holes.flatMap(h => [h.y - h.h, h.y + h.h])]);
  return solid([skin(sheet(xs, ys, holes).tri, (u, v) => { const [r, z] = where(v), a = u / G - PI / 2; return [Math.cos(a) * r, Math.sin(a) * r, z]; })], .5);
}
// плита в плоскости YZ: точки [y, z], толщина от x0 до x1
export const slab = (pts, x0, x1, bevel = .8, holes = [], seg = 14) => { const s = new T.Shape(pts.map(p => new T.Vector2(-p[1], p[0]))); holes.forEach(([y, z, r]) => s.holes.push(hole(-z, y, r))); const g = ext(s, Math.abs(x1 - x0), bevel, seg).rotateY(PI / 2).translate((x0 + x1) / 2, 0, 0); g.userData = { along: 'y' }; return g; };
const arc = (cy, cz, r, a, b, n = 14) => [...Array(n + 1)].map((_, i) => { const t = a + (b - a) * i / n; return [cy + Math.cos(t) * r, cz + Math.sin(t) * r]; });      // дуга в плоскости YZ: 0 — вверх, π/2 — к крышке
const lug = (r0, r1, a, b, d, bevel = .4) => { const s = new T.Shape(); s.absarc(0, 0, r1, a, b, false); s.absarc(0, 0, r0, b, a, true); s.closePath(); return ext(s, d, bevel, 4); };      // кусок кольца, толщина по Z
const TOX = [0, PI / 2, 0];

/* ---------- конический подшипник: внутреннее кольцо с роликами и наружное кольцо. a = 0 — толстый торец ---------- */
function taper(rb, ro, w, ax = 'x') {
  const D = ro - rb, r = (k, a) => [rb + D * k, a * w], tilt = Math.atan2(.17 * D, .72 * w), rm = rb + D * .52, rl = .175 * D, n = Math.floor(TAU * rm / (rl * 2.32));
  const cone = lathe([r(0, 0), r(.5, 0), r(.54, .03), r(.54, .1), r(.42, .11), r(.27, .88), r(.36, .89), r(.36, .97), r(.33, 1), r(0, 1), r(0, 0)], 'y', 56), cage = lathe([r(.6, .04), r(.7, .04), r(.7, .08), r(.6, .08), r(.6, .04)], 'y', 56), cage2 = lathe([r(.42, .9), r(.53, .9), r(.53, .94), r(.42, .94), r(.42, .9)], 'y', 56), cup = lathe([r(1, .1), r(1, .97), r(.97, 1), r(.62, 1), r(.6, .97), r(.79, .1), r(1, .1)], 'y', 64);
  const rolls = T.mergeGeometries([...Array(n)].map((_, i) => new T.CylinderGeometry(rl * .82, rl, w * .74, 12, 1).rotateZ(tilt).translate(rm, w * .5, 0).rotateY(i / n * TAU).toNonIndexed()));
  return { cone, cage: T.mergeGeometries([cage, cage2]), rolls: turned(rolls, 'y'), cup };
}
// a — где стоит толстый торец, s — куда растёт ось вдоль X или Z
const race = (b, g, what, r, p) => { if (what !== 'cup') b.add(g.cone, 'ground', p, r).add(g.rolls, 'rollS', p, r).add(g.cage, 'cageS', p, r); if (what !== 'cone') b.add(g.cup, 'ground', p, r); return b; };
const SB = taper(20, 34, 15), IN = taper(15, 31, 16), OUT = taper(13.5, 27, 14);
export const splines = (r, h, a, b, n, w = 1.9) => T.mergeGeometries([...Array(n)].map((_, i) => new T.BoxGeometry(h, b - a, w).translate(r, (a + b) / 2, 0).rotateY(i / n * TAU)));      // шлицы вокруг Y

/* ---------- стенд ---------- */
// резьбовое гнездо в сплошной стенке: тёмное дно и светлая фаска; видно, куда пойдёт винт
const drill = (b, r, ax, ps, rim = 'steel') => { for (const p of ps) { b.add(cyl(r, r, .16, ax, 22), 'dark', p); if (rim) b.add(tube(r - .05, r + .8, -.12, .12, ax, 22, .1), rim, p); } };
function stand(M) {
  const b = B(), leg = s => { const x = s * 130; b.add(slab([[-161, -58], [-150, -58], ...[[-22, -46], [0, -46], [0, -27.3]], ...arc(0, 0, 27.3, -PI / 2, -PI * 1.5, 20), [0, 46], [-22, 46], [-150, 58], [-161, 58]].map(p => [p[0], p[1]]), x - 7, x + 7, 1, [[-104, 0, 24]], 28), 'redStand').add(brick(5, 116, 70), 'redStand', [x - s * 9, -103, 0]).add(slab([[-161, -30], [-161, 30], [-60, 12], [-60, -12]], x - s * 7, x - s * 26, .8), 'redStand'); };
  b.add(ext(rounded(-152, -112, 152, 112, 16), 12, 1.2), 'redStand', [0, -166, 0], [PI / 2, 0, 0]).add(ext(rounded(-90, -112, 90, 112, 14), 12, 1.2), 'redStand', [0, -166, -210], [PI / 2, 0, 0]); both.forEach(leg);
  for (const s of both) for (const z of [-62, 62]) b.add(box(100, 9, 22, 1.4), 'redStand', [s * 195, -166.5, z]);
  for (const [x, z] of [[-132, -92], [132, -92], [-132, 92], [132, 92], [-72, -302], [72, -302]]) b.add(cyl(11, 13, 4, 'y', 28), 'rubber', [x, -174, z]);
  // дорожки: боковины, валики, лента отдельно
  for (const s of both) { for (const q of [-1, 1]) b.add(slab([[-172, -106], [-160, -119], [-147, -119], [-142, -112], [-142, 112], [-147, 119], [-160, 119], [-172, 106]], s * WX + q * 36.4 - 1.6, s * WX + q * 36.4 + 1.6, .6), 'railS'); for (const z of both) b.add(cyl(BELT.r - 1.6, BELT.r - 1.6, 69, 'x', 32), 'steel', [s * WX, BELT.y - BELT.r, z * BELT.l]).add(cyl(4.5, 4.5, 79, 'x', 20), 'ground', [s * WX, BELT.y - BELT.r, z * BELT.l]); b.add(brick(68, 3, 196), 'railS', [s * WX, BELT.y - 3.4, 0]); }
  // стойки тормозных колодок стоят за колёсами
  for (const s of both) b.add(box(16, 9, 60, 1.4), 'redStand', [s * WX, -166.5, -146]).add(slab([[-168, -186], [-168, -146], [34, -164], ...arc(40, -172, 9, PI * .62, -PI * .62, 14)], s * WX - 6, s * WX + 6, .8), 'redStand').add(cyl(3.4, 3.4, 27, 'x', 20), 'steel', [s * WX, 40, -172]);
  // пульт со счётчиками
  b.add(slab([[-172, 104], [-172, 131], [-164, 131], [-139, 117], [-137, 113], [-137, 104]], -120, 120, 1), 'redStand');
  drill(b, 3, 'y', both.map(x => [x * 130, .1, 39.4])); drill(b, 3.4, 'y', both.map(x => [x * 68, -159.85, -261]));
  const o = b.done(M), list = [], face = new T.Mesh(new T.PlaneGeometry(222 * K, 25 * K), M.countS), a = Math.atan2(25, 14); face.position.set(0, -151.3 * K, 124.55 * K); face.rotation.x = a - PI / 2 - .003; face.position.z += .01; face.position.y += .006; face.userData.noGhost = true; face.receiveShadow = true; o.add(face);
  const arms = both.map(s => { const g = new T.Group(), R = 151, q = B(); q.add(slab([...arc(-40, 172, R + 6, -PI * .4155, PI * .06, 26), ...arc(-40, 172, R - 5, PI * .06, -PI * .4155, 26)], -5, 5, .8), 'leverS').add(cyl(9, 9, 13, 'x', 28), 'leverS').add(cyl(3.6, 3.6, 13.4, 'x', 20), 'steel').add(slab([...arc(-40, 172, TR + 8, -.36, .36, 14), ...arc(-40, 172, TR + 1.4, .36, -.36, 14)], -20, 20, .8), 'padS').add(box(9, 7, 20, 1), 'leverS', [0, 106.5, 172]); const m = q.done(M); g.add(m); g.position.set(s * WX * K, 40 * K, -172 * K); g.userData.s = s; o.add(g); list.push(g); return g; });
  const belts = both.map(s => { const m = new T.Mesh(loop(BELT.w, 0), s < 0 ? M.beltL : M.beltR); m.position.x = s * WX * K; m.receiveShadow = true; m.castShadow = true; o.add(m); return m; });
  const ice = new T.Mesh(loop(BELT.w - 1.5, .5, 70), M.iceS); ice.position.x = -WX * K; ice.visible = false; ice.userData.noGhost = ice.userData.noBox = true; o.add(ice);
  Object.assign(o.userData, { arms, belts, ice, face }); return o;
}
// лента транспортёра: s — путь по ленте, 0 под колесом, плюс — к зрителю
export const LOOP = BELT.l * 4 + TAU * BELT.r;
export function along(s, up = 0) {
  const L = BELT.l, r = BELT.r, h = PI * r; s = ((s % LOOP) + LOOP * 1.5) % LOOP - LOOP / 2; const q = Math.abs(s), k = Math.sign(s) || 1;
  if (q <= L) return [BELT.y + up, s, 0, 1, 0]; if (q < L + h) { const a = (q - L) / r; return [BELT.y - r + Math.cos(a) * (r + up), k * (L + Math.sin(a) * (r + up)), k, Math.cos(a), Math.sin(a) * k]; } return [BELT.y - 2 * r - up, k * (L - (q - L - h)), 0, -1, 0];
}
function loop(w, up, span) {      // span — кусок ленты такой полудлины, его точки потом двигает sim
  const n = span ? 28 : 72, g = new T.BufferGeometry(), P = [], N = [], uv = [], ix = [], grain = []; for (let i = 0; i <= n; i++) { const t = i / n, s = span ? (t - .5) * 2 * span : (t - .5) * LOOP, a = along(s, up); for (const x of [-1, 1]) { P.push(x * w * K, a[0] * K, a[1] * K); N.push(0, a[3], a[4]); uv.push((x + 1) / 2, t * (span ? 1 : 2)); grain.push(1, 0, 0, a[1]); } if (i) { const q = i * 2; ix.push(q - 2, q, q + 1, q - 2, q + 1, q - 1); } }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('grain', new T.Float32BufferAttribute(grain, 4)); g.setIndex(ix); return g;
}

/* ---------- картер ---------- */
const INNER = [[108, 36], [108, 10], [107, -8], [104, -28], [98, -48], [88, -66], [76, -79], [62, -89], [48, -93.6], [31, -94]], OUTER = [[36, -152], [36, -140], [39, -113], [43, -106.5], [52, -102], [65, -97], [80, -87], [93, -73], [104, -54], [111, -31], [114.4, -10], [115.4, 8], [115.6, 26]];
export const bowl = r => { let i = 0; const P = INNER; while (i < P.length - 2 && r < P[i + 1][0]) i++; const k = Math.min(1, Math.max(0, (r - P[i][0]) / (P[i + 1][0] - P[i][0]))); return P[i][1] + (P[i + 1][1] - P[i][1]) * k; };      // глубина чаши на радиусе r
export const CB = rim(115, 6, PI / 6), HUB = { nose: -152 };
function housing(M) {
  const b = B(), prof = [...INNER, [31, -110], [24, -110], [24, -132], [27, -132], [27, -152], ...OUTER, [122, 26.6], [122.6, 28], [122.6, 35.2], [121.8, 36], [108, 36]];
  b.add(shell(prof, 8.5, [[PI / 2, 0, -1, 25.5, 32], [PI * 1.5, 0, -1, 25.5, 32], [PI / 2, 0, 1, 25.5, 32], [PI * 1.5, 0, 1, 25.5, 32], [PI / 2 + Math.asin(40 / 107.5), 0, -1, 4.6, 7], [PI / 2 + Math.asin(40 / 114.8), 0, 1, 4.6, 7]]), 'redHous');
  for (const s of both) {      // чулки: раструб, труба, фланец; внутри расточка
    b.add(lathe(mir([[23.5, 101], [31, 101], [31, 104], [33.4, 105.5], [31.4, 112], [28.2, 119], [27, 126], [27, 138.6], [28, 139.8], [30.4, 140.4], [31.4, 141.4], [31.4, 149], [30.4, 150], [23.5, 150], [23.5, 101]], s), 'x', 64), 'redHous');
    // щёки под подшипники: растут из чаши до плоскости разъёма, дальняя кромка лежит внутри стенки
    const g = slab([[-54, -2], [-54, 0], [-34, 0], ...arc(0, 0, 34, PI, PI * 2, 22).slice(1, -1), [34, 0], [54, 0], [54, -2], ...lines(-54, 54, 6).reverse().map(y => [y, -90])], s * 62, s * 86.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < -60) p.setZ(i, bowl(Math.hypot(p.getX(i), p.getY(i))) - 3); b.add(T.toCreasedNormals(g, .5), 'redHous');
    b.add(slab([[34, -.2], ...arc(0, 0, 34.1, 0, -PI, 24), [-34, -.2], ...arc(0, 0, 33.7, -PI, 0, 24)], s * 62.3, s * 86.3, 0), 'steel');      // расточка постели блестит
    for (const y of both) b.add(brick(17, 14, .5), 'milled', [s * 71, y * 46.5, .05]);
  }
  race(b, IN, 'cup', ZF, [0, 0, -94]); race(b, OUT, 'cup', [PI / 2, 0, 0], [0, 0, -146]);
  for (let i = 0; i < 4; i++) b.add(ext(poly([[34, -148], [38, -146], [45, -120], [62, -100], [84, -80], [60, -86], [34, -100]]), 6.5, 1.4).rotateX(PI / 2), 'redHous', [0, 0, 0], [0, 0, i * PI / 2]);      // рёбра хвостовика
  b.add(lathe([[122, 36.02], [108.6, 36.02], [108.6, 36.15], [122, 36.15]].reverse(), 'z', 96), 'milled');      // притёртая плоскость под прокладку
  for (const x of both) b.add(ext((() => { const s = new T.Shape(); s.absarc(0, 0, 7, 0, PI, false); s.lineTo(-9.6, -22); s.lineTo(9.6, -22); s.closePath(); s.holes.push(hole(0, 0, 3.2)); return s; })(), 7, 1), 'redHous', [x * 47.5, 116, -14], [0, 0, 0]);      // ушки: за них мост вывешивают
  b.add(cyl(7, 7, 9, 'y', 6), 'zinc', [0, -115, 4]).add(cyl(12, 13, 6, 'y', 32), 'redHous', [0, -111, 4]);      // сливная пробка
  drill(b, 2.6, 'z', CB.map(([x, y]) => [x, y, 36.2])); for (const s of both) drill(b, 3.6, 'z', both.map(y => [s * 71, y * 47, .36]));
  const o = b.done(M), st = B(); for (const s of both) st.add(slab([[0, -46], [7, -46], [8, -45], [8, -33], ...arc(0, 0, 32.6, -PI * .42, PI * .42, 22), [8, 33], [8, 45], [7, 46], [0, 46], [0, 27.3], ...arc(0, 0, 27.3, PI * .5, -PI * .5, 24).slice(1, -1), [0, -27.3]], s * 130 - 6.4, s * 130 + 6.4, .7), 'clampS').add(cyl(3.6, 3.6, 18, 'x', 20), 'steel', [s * 130, 4, -40]); const straps = st.done(M); o.add(straps); o.userData.straps = straps; return o;
}

/* ---------- хвостовик ---------- */
export const PHI = { ring: 0, pin: 0 };      // фазы зубьев считает сборка ниже
const lit = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 1); return g; };      // не зуб: без затемнения впадин
const body = (b, g, mat, f0, pts, r) => { const low = root(g) - .35 * g.m, h = mark(g, g.RO, low), t = mark(g, g.RO - g.F, low); return b.add(crown(g, f0), mat, [0, 0, 0], r).add(lit(lathe([h, ...pts, t], 'y', 72)), mat, [0, 0, 0], r); };
/* Угол первого зуба. Ось +Y → −X (ZL): нулевой угол шестерни (+Z чертежа) так и остаётся +Z. Точка зацепления для ведомой — −Z, для ведущей — −X, внутри — ±Y и ±X.
   f — куда смотрит нужное направление в осях самой шестерни. */
const face = (r, d) => { const v = V(...d).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...r)).invert()); return Math.atan2(v.x, v.z); };
export const PINR = ZF, SATS = [[0, 0, 0], [PI, 0, 0]];
const F0 = { ring: face(ZL, [0, 0, -1]), pin: face(ZF, [-1, 0, 0]) + PI / Z.pin, a: face(ZL, [0, 1, 0]) + PI / Z.side, b: face(ZR, [0, 1, 0]) + PI / Z.side, s0: face(SATS[0], [1, 0, 0]), s1: face(SATS[1], [1, 0, 0]) };
function pinion(M) {
  const low = root(PIN) - .35 * PIN.m, h = mark(PIN, PIN.RO, low), t = mark(PIN, PIN.RO - PIN.F, low), b = B().add(crown(PIN, F0.pin), 'gearS', [0, 0, 0], ZF).add(lit(lathe([[0, t[1] + .4], [6, t[1] + .4], [6.6, t[1]], t], 'y', 56)), 'gearS', [0, 0, 0], ZF).add(lit(lathe([h, [19.6, 91.6], [18.8, 94], [15, 94]], 'y', 56)), 'gearS', [0, 0, 0], ZF);
  b.add(lathe([[15, 93.8], [15, 110], [13.5, 110.6], [13.5, 146], [11, 146.6], [11, 160], [9.6, 160.6]], 'y', 48), 'ground', [0, 0, 0], ZF).add(splines(11.4, 1.5, 147, 160, 20, 1.6), 'ground', [0, 0, 0], ZF);
  const th = [[9.6, 160.4]]; for (let a = 161; a < 177; a += 1.6) th.push([9.7, a], [10.3, a + .8]); b.add(lathe([...th, [9.6, 177.4], [8.4, 178.6], [0, 178.6]], 'y', 32), 'steel', [0, 0, 0], ZF).add(cyl(2.2, 2.2, .4, 'z', 16), 'dark', [0, 0, -178.7]);
  return race(b, IN, 'cone', ZF, [0, 0, -94]).done(M);
}
const front = M => race(B().add(lathe([[13.7, 110.2], [17.4, 110.2], [18, 110.8], [18, 131], [17.4, 131.8], [13.7, 131.8], [13.7, 110.2]], 'y', 48), 'zinc', [0, 0, 0], ZF), OUT, 'cone', [PI / 2, 0, 0], [0, 0, -146]).done(M);      // распорная втулка и передний подшипник
const seal = M => B().add(lathe([[16.2, 147.4], [24.6, 147.4], [26.9, 147.8], [26.9, 152], [28.6, 152.2], [28.6, 153.6], [19, 153.6], [18.4, 152.6], [18.4, 150], [16.2, 147.4]], 'y', 64), 'zinc', [0, 0, 0], ZF).add(lathe([[15.7, 149.4], [16.6, 148.2], [18.8, 148.2], [18.8, 152.8], [17, 152.6], [15.7, 151.2], [15.7, 149.4]], 'y', 56), 'rubber', [0, 0, 0], ZF).done(M);
function flange(M) {
  const s = new T.Shape(); s.absarc(0, 0, 34, 0, TAU, false); s.holes.push(hole(0, 0, 14.4)); rim(26, 4, PI / 4).forEach(([x, y]) => s.holes.push(hole(x, y, 3)));
  const b = B().add(lathe([[12.6, 146.4], [15, 146.4], [15.6, 147], [15.6, 157], [18, 160], [12.6, 160], [12.6, 146.4]], 'y', 56), 'ground', [0, 0, 0], ZF).add(ext(s, 7, .8, 40), 'steel', [0, 0, -163.5]).add(splines(12.6, 1.2, 146.6, 159.8, 20, 1.6), 'steel', [0, 0, 0], ZF); return b.done(M);
}
function nut(M) { const s = new T.Shape(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 13.6, Math.sin(a) * 13.6); } s.closePath(); s.holes.push(hole(0, 0, 10.4)); return B().add(ext(s, 9, .8, 24), 'nutS', [0, 0, -166.4]).add(tube(10.4, 14.2, -161.9, -160, 'z', 40, .3), 'zinc').done(M); }

/* ---------- коробка дифференциала ---------- */
export const LUGS = 6, LOCKP = [46, 51.4, 0];
function cage(M) {
  const b = B(), X = 35.4, wide = 29.5, RO = 57, inn = x => { const q = Math.abs(x); return q < 20 ? Math.sqrt(46.05 ** 2 - q * q) : 41.5 - (q - 20) * .13; }, flare = x => { const e = X - Math.abs(x), f = 8; return wide + (e < f ? f - Math.sqrt(f * f - (f - e) ** 2) : 0); };
  // две перемычки с круглыми углами окон и отверстием под палец
  const xs = lines(-X, X, 3.4, [-X + .3, -X + 1, -X + 2.2, -X + 4, X - 4, X - 2.2, X - 1, X - .3, -13, 13, 0]), ys = lines(-wide, wide, 3.4, [-13, 13, 0]), at = (r, cut = 0) => (x, s) => { const a = s / wide * (flare(x) - cut) / RO, q = typeof r === 'function' ? r(x) : r; return [x, Math.cos(a) * q, Math.sin(a) * q]; };
  const o = sheet(xs, ys, [{ x: 0, y: 0, r: 8.05, h: 13 }]), i = sheet(xs, ys, [{ x: 0, y: 0, r: 8.05, h: 13, k: RO / 46 }]), P = [skin(o.tri, at(RO, 1.4), true), skin(i.tri, at(inn))]; P.push(wall(o.rims[0].map(p => at(RO, 1.4)(...p)), i.rims[0].map(p => at(inn)(...p)), true));
  for (const s of both) { const e = r => xs.map(x => r(x, s * wide)), q = [e(at(RO, 1.4)), e(at(RO - 1.4)), e(at(inn))]; const w = (a, b) => s > 0 ? wall(b, a) : wall(a, b); P.push(w(q[0], q[1]), w(q[1], q[2])); }
  const bridge = solid(P, .5); b.add(bridge, 'redIron').add(bridge, 'redIron', [0, 0, 0], [PI, 0, 0]);
  b.add(lathe([[21.2, X], [55.6, X], [57, X], [57, 43.6], [54.6, 46], [36, 46.4], [28.5, 50], [25.6, 57], [25, 61.2], [24.2, 62], [20, 62]], 'x', 72), 'redIron').add(lathe([[20, 62], [20, 76], [15.6, 76], [15.6, 48], [21.2, 48], [21.2, X]], 'x', 64), 'ground');
  b.add(lathe([[21.2, -X], [57, -X], [58.7, -37.4], [58.7, -46], [77.4, -46], [78, -46.8], [78, -52], [76.6, -53.4], [40, -53.4], [29, -55.6], [25.6, -59], [25, -61.2], [24.2, -62], [20, -62]].reverse(), 'x', 80), 'redIron').add(lathe([[20, -62], [20, -80.6], [19.4, -81.2], [15.6, -81.2], [15.6, -48], [21.2, -48], [21.2, -X]].reverse(), 'x', 64), 'ground').add(lathe([[58.8, -45.4], [58.8, -37.6]], 'x', 80), 'steel').add(lathe([[77, -45.97], [59.4, -45.97]], 'x', 80), 'milled');
  for (let i = 0; i < LUGS; i++) b.add(lug(15.6, 20, (i - .24) / LUGS * TAU, (i + .24) / LUGS * TAU, 5.4), 'ground', [78.5, 0, 0], TOX);
  for (let i = 0; i < 4; i++) b.add(ext(poly([[44, 22], [61, 22], [61, 26], [48, 52], [44, 52]]), 7, 1.2), 'redIron', [0, 0, 0], [PI / 4 + i * PI / 2, 0, 0]);
  drill(b, 3, 'x', rim(69, 8, PI / 8).map(([y, z]) => [-45.9, y, z]));
  const o2 = b.done(M), dot = new T.Mesh(new T.CylinderGeometry(1.5 * K, 1.5 * K, .7 * K, 20), M.mark); dot.position.set(12.2 * K, 57 * K, 0); o2.add(dot); o2.userData.mark = [12.2 * K, 57.3 * K, 0]; return o2;
}
const sideGear = (s, bush) => M => { const b = body(B(), SIDE, 'gearS', s > 0 ? F0.b : F0.a, [[31.6, 33], [30.4, 34.2], [21, 34.2], [21, 46.4], [20.2, 47.2], [15.6, 47.2], [15.2, 46.6], [15.2, 20], [16, 19.2]], s > 0 ? ZR : ZL).add(lit(splines(14.95, .8, 20, 46.4, 20, 2)), 'gearS', [0, 0, 0], s > 0 ? ZR : ZL); return b.add(tube(21.4, 32, s > 0 ? 34.25 : -35.35, s > 0 ? 35.35 : -34.25, 'x', 56, .25), 'bronze').done(M); };
function spiders(M) {
  const o = new T.Group(), roll = new T.Group(), dome = (R, a, n = 8) => [...Array(n + 1)].map((_, i) => { const t = a[0] + (a[1] - a[0]) * i / n; return [Math.sin(t) * R, Math.cos(t) * R]; }); o.add(roll);
  o.userData.list = SATS.map((r, i) => { const back = Math.asin(19 / 44.8), b = body(B(), SAT, 'gearS', i ? F0.s1 : F0.s0, [...dome(44.8, [back, Math.asin(8.3 / 44.8)]), [8.2, 44], [8.2, 24], [8.6, 23.4]], [0, 0, 0]); b.add(lathe([...dome(44.9, [Math.asin(8.4 / 44.9), Math.asin(20.5 / 44.9)]), ...dome(45.95, [Math.asin(20.5 / 45.95), Math.asin(8.4 / 45.95)])].concat([dome(44.9, [Math.asin(8.4 / 44.9), 0], 1)[0]]), 'y', 48), 'bronze'); const m = b.done(M), g = new T.Group(), spin = new T.Group(); spin.add(m); g.add(spin); g.rotation.set(...r); g.userData.spin = spin; roll.add(g); return g; }); o.userData.roll = roll; return o;
}
function cross(M) {
  const b = B().add(lathe([[0, -57], [7, -57], [8, -56], [8, 56.4], [7, 57.4], [0, 57.4]], 'y', 40), 'ground').add(brick(1.4, .3, 11), 'dark', [-2, 57.45, 0], [0, PI / 2, 0]); for (const s of both) b.add(cyl(2.7, 2.7, .3, 'x', 20), 'dark', [s * 7.95, LOCKP[1], 0]);
  const o = b.done(M), dot = new T.Mesh(new T.CylinderGeometry(1.3 * K, 1.3 * K, .7 * K, 20), M.mark); dot.position.set(5 * K, 57.5 * K, 0); o.add(dot); o.userData.mark = [5 * K, 57.7 * K, 0]; return o;
}
const ring = M => { const b = body(B(), RING, 'gearS', F0.ring, [[85.9, 44.4], [84.4, 45.9], [60.2, 45.9], [59, 44.8], [59, 23.6]], ZL); drill(b, 3, 'x', rim(69, 8, PI / 8).map(([y, z]) => [-46, y, z]), ''); return b.done(M); };
const pairOf = f => M => { const o = new T.Group(); o.userData.list = both.map(s => { const g = f(M, s); o.add(g); return g; }); return o; };      // правая деталь, потом левая
const cones = pairOf((M, s) => inside(race(B(), SB, 'cone', s > 0 ? ZR : ZL, [s * 62, 0, 0]).done(M))), cups = pairOf((M, s) => race(B(), SB, 'cup', s > 0 ? ZR : ZL, [s * 62, 0, 0]).done(M));
const adjusters = pairOf((M, s) => {
  const th = [[23, 77.6], [33, 77.6]]; for (let a = 78; a < 84; a += 2) th.push([33.2, a], [33.9, a + 1]); th.push([33.2, 84.2], [23, 84.2], [23, 77.6]); const b = B().add(lathe(mir(th, s), 'x', 60), 'milled'); for (let i = 0; i < 12; i++) b.add(lug(23, 33, (i - .3) / 12 * TAU, (i + .3) / 12 * TAU, 3.4, 0), 'milled', [s * 85.4, 0, 0], TOX); const g = new T.Group(); g.add(b.done(M)); g.userData.turn = g.children[0]; return g;
});
const caps = pairOf((M, s) => {
  const b = B().add(slab([[54, 0], [54, 12], [52, 14], [41, 14], ...arc(0, 0, 43.4, .36, PI - .36, 26), [-41, 14], [-52, 14], [-54, 12], [-54, 0], ...arc(0, 0, 34, PI, 0, 28)], s * 62, s * 80, 1.2), 'redCap').add(slab([...arc(0, 0, 43.2, .05, PI - .05, 28), ...arc(0, 0, 34, PI - .05, .05, 28)], s * 79, s * 86.5, 1), 'redCap');
  for (const y of both) b.add(cyl(8.2, 8.2, .5, 'z', 32), 'milled', [s * 71, y * 47, 14.1]); return b.done(M);
});

/* ---------- блокировка: кулачковая муфта, вилка и катушка ---------- */
function locker(M) {
  const o = new T.Group(), c = B().add(lathe([[14.9, 87.4], [21.4, 87.4], [22, 88], [22, 90.6], [18.6, 91], [18.6, 95], [22, 95.4], [22, 98.4], [21.4, 99], [14.9, 99], [14.9, 87.4]], 'x', 56), 'forgeS').add(splines(14.95, .8, 87.6, 98.8, 20, 2), 'forgeS', [0, 0, 0], ZR); for (let i = 0; i < LUGS; i++) c.add(lug(15.6, 20, (i + .5 - .22) / LUGS * TAU, (i + .5 + .22) / LUGS * TAU, 6), 'forgeS', [84.8, 0, 0], TOX);
  const f = B().add(slab([[-6, 19.2], [-6, 25], ...arc(0, 0, 27, 1.35, .3, 10), [34, 7.5], ...arc(40, 0, 8, PI * .62, -PI * .62, 14), [34, -7.5], ...arc(0, 0, 27, -.3, -1.35, 10), [-6, -25], [-6, -19.2], ...arc(0, 0, 19.2, -PI * .5, PI * .5, 20)], 91.5, 94.5, .5), 'forkS').add(tube(4.6, 8, 88, 98, 'x', 32, .5), 'forkS', [0, 40, 0]);
  const a = B().add(cyl(3.6, 3.6, 32, 'x', 24), 'ground', [100, 40, 0]).add(cyl(5, 5, 3, 'x', 24), 'steel', [87, 40, 0]), sh = B().add(lathe([[3.8, 105.5], [11.4, 105.5], [11.4, 109], [9.8, 109.4], [9.8, 138], [9, 139.4], [0, 139.4]], 'x', 40), 'coilS', [0, 44, 0]).add(tube(9.7, 10.2, 114, 134, 'x', 40, .1), 'brassSatin', [0, 44, 0]).add(tubePath([[132, 53.4, 0], [134, 61, -4], [126, 72, -16], [106, 80, -34], [86, 80, -52], [72, 71, -65], [64, 63, -72]], 1.5, 40, 8), 'rubber').add(cyl(4, 5, 7, 'y', 20).rotateX(-1.1).rotateY(-.75), 'rubber', [71, 70, -66]);
  const g = [c.done(M), f.done(M), new T.Group()], rod = a.done(M); g[2].add(rod, sh.done(M)); g[2].userData.rod = rod; o.add(...g); o.userData.list = g; return o;
}

/* ---------- полуоси и колёса ---------- */
export const STUD = rim(34, 4, PI / 4);
const axle = s => M => {
  const r = s > 0 ? ZR : ZL, p = [[0, 13.4], [12.6, 13.4], [13.4, 14.2], [13.4, 47], [12.4, 48.6], [12.4, 126], [14, 127.4], [14, 142], [17, 143], [17, 157], [30, 158.4], [47, 159.4], [48, 160.4], [48, 167], [47, 168], [24, 168], [24, 171], [22.6, 172.4], [0, 172.4]], b = B().add(lathe(p, 'y', 64), 'shaftS', [0, 0, 0], r).add(splines(13.9, 1.3, 14.4, 46.6, 20, 1.9), 'shaftS', [0, 0, 0], r); if (s > 0) b.add(splines(13.5, 2.2, 80, 100, 20, 1.9), 'shaftS', [0, 0, 0], r);
  b.add(tube(14, 23.4, s * (s > 0 ? 128 : 142), s * (s > 0 ? 142 : 128), 'x', 48, .5), 'ground').add(tube(17, 25, s > 0 ? 150.2 : -154.2, s > 0 ? 154.2 : -150.2, 'x', 48, .5), 'zinc'); STUD.forEach(([y, z]) => b.add(cyl(7.4, 7.4, 9.4, 'x', 24), 'shaftS', [s * 155.4, y, z])); drill(b, 3.6, 'x', STUD.map(([y, z]) => [s * 168.1, y, z]), 'zinc'); return b.done(M);
};
function tread() {      // протектор: блоки между канавками, уголком
  const n = 38, us = [0, .4, .46, .94], vs = [-31.5, -28.5, -19, -17.6, -14.4, -13, -3, -1.6, 1.6, 3, 13, 14.4, 17.6, 19, 28.5, 31.5], gv = v => { const q = Math.abs(v); return q > 14 && q < 18 || q < 2; }, tri = [], at = (i, v) => { const m = Math.floor(i / 4), k = us[((i % 4) + 4) % 4], cut = k > .41 && k < .5 || k > .9, q = Math.abs(v), low = q < 30 && (gv(v) || cut && q > 2.5), a = (m + k + q * .022) / n * TAU, r = TR - (q > 30 ? 6 : 0) - (low ? 4.6 : 0); return [v, Math.cos(a) * r, Math.sin(a) * r]; };
  for (let i = 0; i < n * 4; i++) for (let j = 0; j < vs.length - 1; j++) { const a = at(i, vs[j]), b = at(i + 1, vs[j]), c = at(i + 1, vs[j + 1]), d = at(i, vs[j + 1]); tri.push(...a, ...b, ...c, ...a, ...c, ...d); } return solid([tri], .5);
}
const wheel = s => M => {
  const TYRE = [[84, -26], [88, -30], [100, -33.4], [114, -34], [126, -33], [132.3, -31.5], [128, -29]], b = B(), p = [s * WX, 0, 0], side = q => lathe(TYRE.map(([r, x]) => [r, x * q])[q < 0 ? 'reverse' : 'slice'](), 'x', 80), mk = (pts, a) => { const g = new T.LatheGeometry(pts.map(t => new T.Vector2(...t)), 4, PI / 2 - a / 2, a).rotateZ(-PI / 2); return T.toCreasedNormals(g, .5); };
  b.add(tread(), 'tyreS', p); for (const q of both) b.add(side(-q), 'tyreS', p).add(lathe([[116, 34.25], [122, 33.75], [122, 33.4], [116, 33.8]].map(([r, x]) => [r, x * q])[q > 0 ? 'slice' : 'reverse'](), 'x', 80), 'chalkS', p); 
  b.add(mk([[90, -31], [100, -33.8], [114, -34.4], [126, -33.4], [131.9, -31.7], [138.3, -28.4], [138.3, 28.4], [131.9, 31.7], [126, 33.4], [114, 34.4], [100, 33.8], [90, 31]], .075), 'chalkS', p);
  // стальной диск: обод и тарелка с окнами
  b.add(lathe([[88, -31.5], [90, -30.4], [90, -28], [85, -25], [84, -16], [76, -10], [76, 10], [84, 16], [85, 25], [90, 28], [90, 30.4], [88, 31.5], [83, 26], [81.6, 16], [73, 9], [73, -9], [81.6, -16], [83, -26], [88, -31.5]].map(([r, x]) => [r, x]), 'x', 96), 'wheelS', p);
  const hub = new T.Shape(), belt = new T.Shape(), lie = [0, PI / 2, 0]; hub.absarc(0, 0, 47, 0, TAU, false); hub.holes.push(hole(0, 0, 24.4)); STUD.forEach(([y, z]) => hub.holes.push(hole(-z, y, 3.6))); belt.absarc(0, 0, 73, 0, TAU, false); belt.holes.push(hole(0, 0, 53));
  for (let i = 0; i < 8; i++) { const h = new T.Path(), a = i / 8 * TAU, w = .19; h.absarc(0, 0, 70, a - w, a + w, false); h.absarc(0, 0, 60, a + w * .92, a - w * .92, true); h.closePath(); belt.holes.push(h); }
  b.add(tube(70.7, 73.1, s > 0 ? 177 : -202, s > 0 ? 202 : -177, 'x', 96, .5), 'wheelS').add(ext(hub, 4, .6, 16), 'wheelS', [s * 170.2, 0, 0], lie).add(ext(belt, 4, .6, 16), 'wheelS', [s * 179, 0, 0], lie).add(lathe([[45, 168.2], [47.4, 168.8], [54.5, 177.2], [54.5, 181], [52, 180.4], [46, 172.6], [45, 172.2], [45, 168.2]].map(([r, x]) => [r, x * s])[s > 0 ? 'slice' : 'reverse'](), 'x', 72), 'wheelS');
  return b.add(lathe([[24.2, 172], [25.6, 173], [25, 180], [21, 184.6], [12, 187], [0, 187.6]], 'y', 48), 'chromeS', [0, 0, 0], s > 0 ? ZR : ZL).done(M);
};

/* ---------- прокладка, крышка, мотор ---------- */
function gasket(M) { const s = new T.Shape(); s.absarc(0, 0, 121.6, 0, TAU, false); s.holes.push(hole(0, 0, 108.4)); CB.forEach(([x, y]) => s.holes.push(hole(x, y, 3.4))); return B().add(ext(s, 1.1, .2, 20), 'gaskS', [0, 0, 36.7]).done(M); }
export const PLUG = { p: [34, -42, 97.6], d: [.3, -.37, .88] };
function cover(M) {
  const DOME = [[108.2, 41.4], [108, 43.6], [103, 50.5], [95, 62], [79, 80.5], [70, 87.9], [67.4, 89.6], [65.6, 92.4], [63.4, 94], [48, 100.2], [30, 103], [0, 103.6]], IN2 = [[0, 101], [29.6, 100.4], [47.2, 97.6], [60.8, 91.6], [77.4, 78.8], [93.2, 60.8], [101, 49.6], [106, 41.6]], b = B().add(lathe([...DOME, ...IN2], 'z', 96), 'redLid').add(lathe([[122, 37.4], [122.4, 38], [122.4, 40.4], [121.6, 41.2], [111, 41.4], [109.4, 42], [108.2, 43.2], [106.2, 43.2], [105.6, 42.6], [105.8, 37.8], [106.2, 37.4], [122, 37.4]], 'z', 96), 'redRim');
  const d = V(...PLUG.d).normalize(), q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d)), r = [q.x, q.y, q.z]; b.add(tube(8, 14, -7, 1.6, 'y', 40, .8), 'redLid', PLUG.p, r).add(cyl(8.2, 8.2, .4, 'y', 32), 'dark', PLUG.p, r);
  const o = b.done(M), plug = B().add(lathe([[0, -6], [7.8, -6], [7.8, 1.8], [11, 1.8], [11.6, 2.4], [11.6, 5], [11, 5.6], [0, 5.6]], 'y', 40), 'zinc').add(cyl(5.4, 5.4, 6, 'y', 6), 'zinc', [0, 8, 0]).done(M), g = new T.Group(); g.add(plug); g.position.set(...PLUG.p.map(v => v * K)); g.quaternion.setFromUnitVectors(V(0, 1, 0), d); o.add(g); o.userData.plug = g; return o;
}
function motor(M) {
  const o = new T.Group(), turn = B().add(tube(0.1, 33, -174, -168.2, 'z', 48, .8), 'steel').add(tube(8, 32, -183, -174, 'z', 48, 1.6), 'rubber').add(tube(0.1, 33, -190, -183, 'z', 48, .8), 'steel').add(tube(0.1, 17, -204, -190, 'z', 40, .8), 'steel').add(cyl(8, 8, 14, 'z', 28), 'ground', [0, 0, -208]); for (const [x, y] of rim(26, 4, PI / 4)) turn.add(cyl(4.6, 4.6, 5, 'z', 6), 'nutS', [x, y, -192]).add(cyl(2.6, 2.6, 30, 'z', 16), 'ground', [x, y, -177]);
  const b = B().add(lathe([[9, -211], [24, -211], [26, -213], [27, -218], [42, -221], [47, -224], [47, -230], [45, -231], [45, -292], [47, -293], [47, -299], [44, -308], [38, -311], [0, -311]].reverse(), 'z', 72), 'motorS'); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; if (Math.abs(((a + PI / 2 + PI) % TAU) - PI) < .5) continue; if (Math.abs(((a - PI / 2 + PI * 3) % TAU) - PI) < .36) continue; b.add(brick(7, 1.8, 60), 'motorS', [Math.cos(a) * 47.6, Math.sin(a) * 47.6, -261.5], [0, 0, a]); }
  for (let i = 0; i < 4; i++) b.add(tube(10 + i * 8, 12.4 + i * 8, -311.6, -310.6, 'z', 40, .2), 'dark');
  for (const z of [-238, -284]) b.add(slab2([[-38, -160], [-38, -152], [-30, -60], [-40, -26], [-28, -36], [28, -36], [40, -26], [30, -60], [38, -152], [38, -160]], z - 4, z + 4), 'motorS'); b.add(ext(poly([[-42, -36], [42, -36], [70, -14], [78, -10], [81, -4], [81, 4], [78, 10], [70, 14], [42, 36], [-42, 36], [-70, 14], [-78, 10], [-81, 4], [-81, -4], [-78, -10], [-70, -14]]), 7, 1), 'motorS', [0, -156.4, -261], [PI / 2, 0, 0]).add(box(38, 18, 34, 2.4), 'motorS', [0, 54, -262]).add(box(34, 3, 30, 1.4), 'zinc', [0, 64, -262]).add(tubePath([[-14, 54, -258], [-30, 54, -256], [-50, 44, -248], [-60, 10, -238], [-59, -60, -232], [-61, -130, -228], [-62, -158, -226]], 3, 60, 10), 'rubber').add(cyl(5.4, 6.4, 7, 'y', 24), 'zinc', [-62, -156.6, -226]).add(cyl(6, 6, 6, 'x', 24), 'zinc', [-21, 54, -257]);
  const t = turn.done(M); o.add(t, b.done(M)); o.userData.turn = t; return o;
}
const slab2 = (pts, z0, z1, bevel = .8) => ext(poly(pts), Math.abs(z1 - z0), bevel).translate(0, 0, (z0 + z1) / 2);

/* ---------- утка ---------- */
function blob(n, m, f) { const g = new T.SphereGeometry(1, n, m), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } const q = g.toNonIndexed(); q.deleteAttribute('normal'); q.deleteAttribute('uv'); return T.toCreasedNormals(q, 1.2); }
export const DUCK = [0, 114, -14];
function duck(M) {
  const all = new T.Group(), o = new T.Group(), sit = new T.Group(), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const bod = blob(48, 32, v => { const t = sm(-.2, -1, v.z), c = sm(.2, .9, v.z); v.set(v.x * 25 * (1 - t * .45), v.y * (v.y < 0 ? 15 : 18) + 16 + t * t * 13 + c * 2, v.z * 34); if (v.y < 2) v.y = 1 + (v.y - 2) * .1; }), wing = s => blob(24, 16, v => { const t = sm(-.1, -1, v.z); v.set(s * (22 + s * v.x * 6 - t * 5), 20 + v.y * 9 + t * 8, v.z * 18 - 5); });
  const body = B().add(bod, 'duckS').add(wing(1), 'duckS').add(wing(-1), 'duckS').done(M), head = new T.Group(), h = B().add(blob(40, 28, v => { v.set(v.x * 16.4, v.y * 16, v.z * 16.6); if (v.y > 12) v.y += (v.y - 12) * .2; }), 'duckS', [0, 12, 0]).add(blob(28, 14, v => { const f = sm(0, 1, v.z); v.set(v.x * 9.4 * (1 - f * .22), v.y * 3.4 + 1.6 + f * 2, v.z * 13); }), 'beakS', [0, 8.6, 13]).add(blob(24, 12, v => { v.set(v.x * 7.4, v.y * 2.4 - 1.6, v.z * 10); }), 'beakS', [0, 7.6, 13]).add(new T.CylinderGeometry(.2, 2.6, 7, 14).rotateX(-.7), 'duckS', [0, 29.6, -3]), hm = h.done(M);
  const eyes = both.map(s => { const g = new T.Group(), n = V(s * .5, .3, .8).normalize(), a = B().add(blob(16, 10, v => v.multiplyScalar(3)), 'dark').add(blob(10, 8, v => v.multiplyScalar(.95)), 'mark', [s * -.2 - .8, 1.2, 2.5]).done(M), sp = new T.Mesh(new T.CircleGeometry(4.6 * K, 28), M.dizzyS); a.scale.z = .55; sp.position.z = 1.1 * K; sp.visible = false; g.add(a, sp); g.position.set(n.x * 16 * K, (12 + n.y * 15.6) * K, n.z * 16 * K); g.quaternion.setFromUnitVectors(V(0, 0, 1), n); g.userData = { a, sp }; hm.add(g); return g; });
  head.add(hm); head.position.set(0, 31 * K, 13 * K); sit.add(body, head); o.add(sit);
  // бечёвка: от ушка к ушку через спину и бантик
  const rope = (p, n = 60) => { const m = new T.Mesh(tubePath(p, 1.35, n, 8).scale(K, K, K), M.ropeS); m.castShadow = true; o.add(m); return m; }, over = (z, k) => { const p = [[-38, 1.5, 0]]; for (let i = 0; i <= 10; i++) { const a = PI * (1 - i / 10); p.push([Math.cos(a) * 27, 14 + Math.sin(a) * 21.5, z * (.4 + .6 * Math.sin(a)) - 4]); } p.push([38, 1.5, 0]); return p; };
  o.userData.ropes = [rope(over(-6)), rope(over(5)), rope([[-1, 35.6, -9], [-8, 40.4, -11], [-14, 38.6, -12], [-10, 35.4, -10], [0, 36.2, -9]], 30), rope([[1, 35.6, -9], [8, 40.4, -11], [14, 38.6, -12], [10, 35.4, -10], [0, 36.2, -9]], 30), rope([[0, 36.2, -9], [-5, 36, -14], [-9, 33.6, -20]], 16), rope([[0, 36.2, -9], [6, 36, -14], [11, 32.6, -19]], 16)];
  for (const s of both) o.userData.ropes.push(...[new T.Mesh(new T.TorusGeometry(4.6 * K, 1.35 * K, 8, 28).rotateY(PI / 2), M.ropeS)].map(m => { m.position.set(s * 38 * K, 0, 0); m.castShadow = true; o.add(m); return m; }));
  // узел завязывают по очереди: две петли через спину, потом бантик
  const ropes = o.userData.ropes, len = ropes.map(m => (m.geometry.index || m.geometry.attributes.position).count); o.userData.tie = k => { all.userData.tied = k; ropes.forEach((m, i) => { const a = i > 5 ? 0 : i < 2 ? i * .25 : .5 + (i - 2) * .11, q = Math.min(1, Math.max(0, (k - a) / (i < 2 ? .3 : .16))); m.visible = q > .01; m.geometry.setDrawRange(0, q < 1 ? Math.floor(len[i] * q / 48) * 48 : Infinity); }); };
  o.scale.setScalar(1.25); all.add(o); Object.assign(all.userData, o.userData, { sit, head, eyes, body }); return all;
}

/* ---------- индикатор зазора: приходит на регулировку ---------- */
export function gauge(M) {
  const o = B().add(box(26, 20, 16, 2), 'leverS', [-96, 92, 46]).add(cyl(3, 3, 40, 'z', 20), 'ground', [-96, 92, 66]).add(tubePath([[-96, 92, 84], [-88, 90, 90], [-66, 82, 104], [-54, 79, 108]], 3, 24, 12), 'ground').add(lathe([[0, -5], [23, -5], [24.4, -4], [24.4, 3], [23.6, 4], [22, 3], [22, 2], [0, 2]], 'z', 56), 'steel', [-40, 76, 108]).add(cyl(3.4, 3.4, 20, 'z', 20), 'ground', [-40, 76, 96]).add(cyl(1.5, 1.5, 14, 'z', 16), 'ground', [-40, 76, 80]).add(new T.SphereGeometry(2.2, 16, 12), 'ground', [-40, 76, 72]).done(M);
  const f = new T.Mesh(new T.CircleGeometry(21.9 * K, 48), M.dialS), n = B().add(brick(1, 16, .5), 'dark', [0, 6, 0]).add(cyl(2, 2, 1, 'z', 20), 'dark').done(M); f.position.set(-40 * K, 76 * K, 110.2 * K); n.position.set(-40 * K, 76 * K, 110.8 * K); o.add(f, n); o.userData.needle = n; o.traverse(c => { c.userData.noGhost = c.userData.noBox = true; }); o.visible = false; return o;
}
// масло в картере: гладь на высоте y и то, что под ней. Уровни посчитаны заранее, при заливке они сменяют друг друга
export function pool(M, top = -64) {
  const C = [[106, 36], [106, 42], [101, 49.6], [93.2, 60.8], [77.4, 78.8], [60.8, 91.6]], pick = (L, z, up) => { let i = 0; while (i < L.length - 2 && (up ? z > L[i + 1][1] : z < L[i + 1][1])) i++; const a = L[i], b = L[i + 1]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) - .8; }, R = z => z < 36 ? pick(INNER, z) : pick(C, z, true), n = 36, m = 12, o = new T.Group();
  for (let q = 0; q < 8; q++) {
    const y = -104 + (top + 104) * q / 7, zs = []; for (let z = -92; z <= 96; z += 1) if (R(z) > -y + .2) zs.push(z); const z0 = zs[0], z1 = zs.at(-1), P = [], at = (i, j) => { const z = z0 + (z1 - z0) * i / n, r = Math.max(R(z), -y), h = Math.acos(Math.min(1, -y / r)), a = -h + 2 * h * j / m; return [Math.sin(a) * r, -Math.cos(a) * r, z]; };
    for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); P.push(...a, ...c, ...b, ...a, ...d, ...c); } const a = at(i, 0), b = at(i + 1, 0), c = at(i + 1, m), d = at(i, m); P.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const g = solid([P], .6); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.setAttribute('grain', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); g.scale(K, K, K); const w = new T.Mesh(g, M.oilS); w.visible = false; w.renderOrder = 1; o.add(w);
  }
  o.traverse(c => { c.userData.noGhost = c.userData.noBox = true; }); return o;
}

export const MAKE = { stand, housing, pinion, front, seal, flange, nut, cage, sideA: sideGear(1), sideB: sideGear(-1), spiders, cross, ring, cones, cups, adjusters, caps, locker, axleR: axle(1), axleL: axle(-1), gasket, cover, motor, wheelR: wheel(1), wheelL: wheel(-1), duck };

