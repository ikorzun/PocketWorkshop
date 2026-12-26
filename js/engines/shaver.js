// Электробритва 1962 года: чёрный корпус из двух половин, качающийся якорь на листовых пружинах, 36 лезвий под сеткой. Собрали — бреем старика: волосатый кактус в горшке.
// Миллиметры: бритва стоит вертикально, X поперёк, Y вверх к сетке, Z к зрителю; все её детали нарисованы сразу на местах. Кактус — в своих осях, начало у дна горшка.
import * as T from '../../vendor/three.js';
import { cyl, lathe, brick, box, ext, tube, hole, rounded, spring, tubePath, poly, wire, plain, Build } from '../kit.js';
import { caps, loadCaps, matcap, paint, inked } from '../materials.js';
import { Customer, STYLES, SOIL, EYE, H, shellMat, steelMat, foilMat, face, pot, clay } from './shaver-looks.js';

const PI = Math.PI, TAU = PI * 2, K = .06, V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, at = (x, y, z = 0) => [x * K, y * K, z * K];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

/* ---------- размеры ---------- */
const TOP = 74, D0 = 15.2, E0 = 9, WALL = 1.7, wide = y => 31.3 - .0011 * (y - 48) ** 2, FOOT = 13;      // высота корпуса, полуглубина, скругление боков, стенка, полуширина
const VOLT = [0, 22], SCR = [[19.5, 20], [-19.5, 20]], KNOB = [27, 36], ARCH = [90, 10.6, 8.6], CAN = [-94, -52, -30], BLOCK = [48, -52, -40];      // селектор, винты сзади, ход выключателя, дуга сетки: центр, вбок, вверх
const FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif', XZ = [PI / 2, 0, 0];

/* ---------- краски ---------- */
function looks(M) {
  if (M.bodyS) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.54, .55, .58], ...o }), mm = 1 / K, ink = (w, h, draw, tint) => inked(w, h, draw, tint);
  Object.assign(M, {
    bodyS: shellMat(matcap('stove', { tint: [1.18, 1.18, 1.22], shade: [.62, .62, .64] }), mm), innerS: steelMat(matcap('rubber', { tint: [1.9, 1.85, 1.85], shade: [.62, .62, .62] }), mm), steelS: steelMat(met('satin', [.20, .07, 34], { tint: [1.06, 1.05, 1.04] }), mm),
    foilS: foilMat(met('satin', 0, { tint: [1.10, 1.09, 1.06], side: T.DoubleSide }), mm), bladeS: met('polish', 0), carrS: matcap('porcelain', { tint: [.90, .86, .76], shade: [.66, .64, .62] }), bakeS: paint(0x17120f), fibS: paint(0x7a3a1a), knobS: met('satin', [.10, .05, 40], { tint: [1.12, 1.12, 1.12] }),
    copS: met('bronze', 0, { tint: [1.34, .98, .78] }), ironS: met('oxide', 0, { tint: [1.75, 1.72, 1.7] }), plateS: met('zinc', 0, { tint: [1.28, 1.2, 1.1] }), springS: met('spring', 0), brassS: met('gilt', 0, { tint: [1.2, 1.05, .8] }), rubS: matcap('rubber', { shade: [.6, .6, .6] }), capS: paint(0xc7962b), releS: matcap('stove', { tint: [1.5, 1.5, 1.55], shade: [.6, .6, .62] }),
    coinS: met('gilt', 0, { tint: [1.08, 1, .9] }), redS: paint(0xa3201a), blueS: paint(0x1d4a93), whiteS: matcap('porcelain', { tint: [.95, .93, .86], shade: [.66, .66, .66] }), selS: matcap('porcelain', { tint: [.86, .85, .82], shade: [.62, .62, .64] }),
    potS: matcap('porcelain', { map: clay(), tint: [.74, .34, .185], shade: [.56, .50, .50] }), pebS: matcap('porcelain', { tint: [.86, .83, .76], shade: [.6, .6, .6] }), peb2S: matcap('stove', { tint: [2.1, 1.7, 1.4], shade: [.6, .6, .6] }), peb3S: matcap('porcelain', { tint: [.42, .34, .27], shade: [.55, .55, .55] }),
    eyeS: paint(0x050506), lipS: matcap('porcelain', { tint: [.09, .115, .06], shade: [.7, .7, .7] }), petS: matcap('porcelain', { tint: [1, .42, .56], shade: [.70, .56, .62], side: T.DoubleSide }), pistS: matcap('porcelain', { tint: [1, .82, .30], shade: [.7, .62, .5] }), stemS: matcap('porcelain', { tint: [.36, .46, .22], shade: [.6, .6, .55] }),
    nameS: ink(1024, 256, (g, w, h) => { if (plain) return; g.font = `600 132px ${FACE}`; g.letterSpacing = '14px'; g.fillText('BRAUN', w / 2, h / 2); }, [.50, .51, .53]),
    zeroS: ink(128, 128, (g, w) => { g.font = `600 104px ${FACE}`; g.fillText('0', w / 2, w / 2 + 6); }, [.52, .53, .55]), oneS: ink(128, 128, (g, w) => { g.font = `600 104px ${FACE}`; g.fillText('I', w / 2, w / 2 + 6); }, [.52, .53, .55]),
    voltS: ink(1024, 512, (g, w) => { g.font = `700 118px ${FACE}`; g.fillText('110', 196, 270); g.fillText('220', w - 196, 270); g.font = `600 60px ${FACE}`; g.fillText('V', 196, 372); g.fillText('V', w - 196, 372); }, [.62, .63, .65]),
    rateS: ink(1024, 640, (g, w) => { g.font = `700 84px ${FACE}`; g.fillText(plain ? 'FOIL SHAVER' : 'sixtant', w / 2, 90); g.font = `500 56px ${FACE}`; g.fillText('110 / 220 V  ~  50 Hz  8 W', w / 2, 210); g.fillText('For dry shaving only.', w / 2, 330); g.fillText('Faces, chins and cacti.', w / 2, 410); g.lineWidth = 5; g.strokeRect(w / 2 - 44, 496, 88, 88); g.strokeRect(w / 2 - 26, 514, 52, 52); }, [.46, .47, .49]),
  });
}
const decal = (M, w, h, mat, p, r = [0, 0, 0]) => { const o = new T.Mesh(new T.PlaneGeometry(w * K, h * K), M[mat]); o.geometry.setAttribute('grain', new T.BufferAttribute(new Float32Array(16), 4)); o.position.set(...p.map(q => q * K)); o.rotation.set(...r); o.userData.noGhost = o.userData.ink = true; o.receiveShadow = true; return o; };

/* ---------- кирпичики ---------- */
const group = (...a) => { const g = new T.Group(); g.add(...a); return g; }, holed = (s, ...h) => { s.holes.push(...h); return s; };
function grid(rows, close, flip, skip) {      // сетка из рядов точек { p, n }
  const P = [], N = [], ix = [], m = rows[0].length; for (const r of rows) for (const q of r) { P.push(...q.p); N.push(...q.n); }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < (close ? m : m - 1); i++) { const a = j * m + i, b = j * m + (i + 1) % m, c = a + m, d = b + m; if (skip?.(rows[j][i], rows[j + 1][(i + 1) % m])) continue; flip ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(ix); return g;
}
// замкнутый контур в плане: [x, z, nx, nz]; бока — половинки эллипса, перед и зад плоские
const oval = (w, d, e, n = 14) => { const q = []; for (let i = 0; i <= n; i++) { const a = -PI / 2 + PI * i / n, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(c / e, s / d); q.push([w - e + e * c, d * s, c / e / l, s / d / l]); } for (const k of [.5, 0, -.5]) q.push([(w - e) * k, d, 0, 1]); for (let i = 0; i <= n; i++) { const a = PI / 2 + PI * i / n, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(c / e, s / d); q.push([-(w - e) + e * c, d * s, c / e / l, s / d / l]); } for (const k of [-.5, 0, .5]) q.push([(w - e) * k, -d, 0, -1]); return q; };
const pill = (hw, hd, r, n = 5) => { const q = []; for (const [sx, sz, k] of [[1, -1, -1], [1, 1, 0], [-1, 1, 1], [-1, -1, 2]]) for (let i = 0; i <= n; i++) { const a = (k + i / n) * PI / 2; q.push([sx * (hw - r) + Math.cos(a) * r, sz * (hd - r) + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); } return q; };
const loft = (loop, prof, crease = .5) => { const g = grid(prof.map(([o, y]) => loop.map(([x, z, a, b]) => ({ p: [x + a * o, y, z + b * o], n: [a, 0, b] }))), true, false); g.deleteAttribute('normal'); return T.toCreasedNormals(g, crease); };
const plug = (loop, o, y, up) => { const g = new T.ShapeGeometry(new T.Shape(loop.map(([x, z, a, b]) => new T.Vector2(x + a * o, z + b * o))), 4).rotateX(PI / 2).translate(0, y, 0); if (!up) return g; const i = g.index.array, n = g.attributes.normal; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0); return g; };      // крышка на контур: вниз или вверх
// край корпуса в лоб: от правого верха вниз, вокруг дна, к левому верху; отступ внутрь o
function edge(o) {
  const q = [], c = wide(FOOT) - FOOT, r = FOOT - o; for (let i = 0; i <= 10; i++) { const y = TOP - (TOP - FOOT) * i / 10, k = -.0022 * (y - 48), l = Math.hypot(1, k); q.push([wide(y) - o, y, 1 / l, -k / l]); }
  for (let i = 1; i <= 10; i++) { const a = -PI / 2 * i / 10; q.push([c + Math.cos(a) * r, FOOT + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); } for (const x of [12, 6, 0, -6, -12]) q.push([x, o, 0, -1]); const left = q.slice(0, 21).reverse().map(([x, y, a, b]) => [-x, y, -a, b]); return [...q, ...left];
}
// половина корпуса: s = 1 перед, −1 зад. holes — отверстия в плоской стенке
function half(M, s, holes) {
  const q = B(), PH = [0, .035, .12, .22, .32, .4418, .56, .7, .82, .92, 1], skin = (off, e, d, inner) => grid(PH.map((h, j) => { const f = h * PI / 2, k = off + e * (1 - Math.cos(f)) + (!inner && !j ? .35 : 0), z = d * Math.sin(f); return edge(k).map(([x, y, a, b]) => { const c = Math.cos(f) / e, t = Math.sin(f) / d, l = Math.hypot(c, t), m = inner ? -1 : 1; return { p: [x, y, s * z], n: [a * c / l * m, b * c / l * m, s * t / l * m] }; }); }), false, (s > 0) === inner, (a, b) => a.p[1] < 4 && Math.abs((a.p[0] + b.p[0]) / 2) < 12 && Math.max(Math.abs(a.p[2]), Math.abs(b.p[2])) < 9.8);
  q.add(skin(0, E0, D0, false), 'bodyS').add(skin(WALL, E0 - .6, D0 - WALL, true), 'innerS');
  const flatOf = (off, d, dir, mat) => { const sh = new T.Shape(edge(off).map(([x, y]) => new T.Vector2(x * dir, y))); holes.forEach(h => sh.holes.push(h(dir))); const g = new T.ShapeGeometry(sh, 24); if (dir < 0) g.rotateY(PI); g.translate(0, 0, d); q.add(g, mat); };
  flatOf(E0, s * D0, s, 'bodyS'); flatOf(WALL + E0 - .6, s * (D0 - WALL), -s, 'innerS');
  const lip = edge(.35), lap = edge(WALL); q.add(grid([lip, lap].map(r => r.map(([x, y]) => ({ p: [x, y, 0], n: [0, 0, -s] }))), false, s > 0, a => a.p[1] < 4 && a.p[0] < 12.1 && a.p[0] > -11.9), 'bodyS');
  const top = (off, e, d) => PH.map(h => { const f = h * PI / 2; return [wide(TOP) - off - e * (1 - Math.cos(f)), s * d * Math.sin(f)]; }), a = top(0, E0, D0), b = top(WALL, E0 - .6, D0 - WALL); for (const m of [1, -1]) q.add(grid([a, b].map(r => r.map(([x, z]) => ({ p: [m * x, TOP, z], n: [0, 1, 0] }))), false, (s > 0) !== (m > 0)), 'bodyS'); q.add(brick(2 * (wide(TOP) - E0) + .4, .02, WALL), 'bodyS', [0, TOP - .01, s * (D0 - WALL / 2)]);
  return q;
}
const stack = (shape, n, t, gap, mat, q, z0) => { for (let i = 0; i < n; i++) q.add(ext(shape, t, .12, 4), mat, [0, 0, z0 + i * (t + gap)]); return q; };      // пакет железа из листов
const coil = (hw, hd, r, y0, y1, turns) => { const p = [[-1, y0]]; for (let i = 0; i <= turns * 4; i++) p.push([.62 * Math.abs(Math.sin(i / 4 * PI)) ** .7, y0 + (y1 - y0) * i / turns / 4]); p.push([-1, y1]); return loft(pill(hw, hd, r), p, 1.2); };

/* ---------- детали ---------- */
const SPAN = 46.4, foilGeo = () => { const nx = 6, na = 30, g = new T.PlaneGeometry(SPAN * K, 1, nx, na), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) - .5) * SPAN, u.getY(i) * 32); g.setAttribute('grain', new T.BufferAttribute(new Float32Array(u.count * 4), 4)); return g; };
// сетка: плоский лист, два края сгибаются вниз по отдельности; k = [перед, зад]
function bend(o, k) {
  const g = o.userData.foil.geometry, p = g.attributes.position, u = g.attributes.uv, L = 32; for (let i = 0; i < p.count; i++) { const s = u.getY(i) - L / 2, front = s > 0, b = clamp(k[front ? 0 : 1], .0001, 1), full = Math.abs(s) / (L / 2) * 1.62, a = full * b, R = L / 2 / 1.62 / b, z = R * Math.sin(a), y = R * (1 - Math.cos(a)), t = b ** 2, ze = ARCH[1] * Math.sin(full) * 1.0, ye = ARCH[2] * (1 - Math.cos(full)); p.setXYZ(i, u.getX(i) * K, (ARCH[0] + ARCH[2] + .04 - mix(y, ye, t)) * K, (front ? 1 : -1) * mix(z, ze, t) * K); }
  p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
}
const PITCH = 1.07, D_ARM = 23.9;      // листовые пружины от середины
const MAKE = {
  back: M => {
    const q = half(M, -1, [m => hole(VOLT[0] * m, VOLT[1], 7.25), ...SCR.map(([x, y]) => m => hole(x * m, y, 1.5))]); for (const [x, y] of SCR) q.add(tube(1.5, 3.1, -13.6, -.2, 'z', 28, .2), 'innerS', [x, y, 0]).add(lathe([[1.5, -14.6], [1.5, -14.9], [2.3, -15.25], [2.6, -15.24], [2.6, -15.1]], 'z', 28), 'bodyS', [x, y, 0]);
    for (const x of [22, -22]) q.add(tube(.9, 2.6, -13.6, -9.05, 'z', 24, .2), 'innerS', [x, 35.5, 0]); q.add(tube(7.25, 8.6, -13.6, -11.4, 'z', 48, .2), 'innerS', [...VOLT, 0]); for (const y of [46, 60]) q.add(brick(44, 1.1, 1.6), 'innerS', [0, y, -12.8]);
    const g = q.done(M); g.add(decal(M, 38, 19, 'voltS', [0, VOLT[1] - .3, -D0 - .04], [0, PI, 0]), decal(M, 34, 21.25, 'rateS', [0, 53, -D0 - .04], [0, PI, 0])); return g;
  },
  socket: M => {
    const q = B(), out = pill(11.7, 6.3, 3), cav = pill(9.2, 4.2, 3); q.add(loft(out, [[-.3, .6], [0, 1], [0, 12.6], [-.4, 13], [-1, 13]]), 'bakeS').add(plug(out, -.9, 13, true), 'bakeS').add(box(28, 1.2, 10, .3), 'bakeS', [0, 2.36, 0]).add(loft(cav, [[0, .6], [0, 11]].reverse()), 'bakeS'); const s = new T.Shape(out.map(([x, z, a, b]) => new T.Vector2(x - a * .3, z - b * .3))); s.holes.push(new T.Path(cav.map(([x, z]) => new T.Vector2(x, z)).reverse())); q.add(new T.ShapeGeometry(s, 4).rotateX(PI / 2).translate(0, .6, 0), 'bakeS').add(plug(cav, .1, 10.6), 'bakeS');
    for (const x of [-4.6, 4.6]) q.add(lathe([[0, 1.6], [.9, 1.7], [1.35, 2.4], [1.35, 13.4], [0, 13.4]], 'y', 20), 'brassS', [x, 0, 0]).add(box(2.6, 2.2, .7, .1), 'brassS', [x, 14.3, 0]); return q.done(M);
  },
  stator: M => {
    const q = B(), U = poly([[-18, 32.6], [18, 32.6], [18, 40.5], [16.2, 41], [16.2, 62], [6.8, 62], [6.8, 41.4], [-6.8, 41.4], [-6.8, 62], [-16.2, 62], [-16.2, 41], [-18, 40.5]]); stack(U, 9, 1.5, .26, 'ironS', q, -7.05 + .75);
    q.add(ext(holed(rounded(-26.6, 31.4, 26.6, 40.6, 1.6), hole(22, 35.5, .85), hole(-22, 35.5, .85)), 1.4, .2, 16), 'plateS', [0, 0, -8.3]);
    for (const x of [11.5, -11.5]) { q.add(coil(8.2, 11.4, 3.2, 44, 58.6, 12), 'copS', [x, 0, 0]); for (const y of [43.1, 59.5]) q.add(ext(holed(rounded(-9.2, -12.2, 9.2, 12.2, 3), rounded(-4.8, -7.3, 4.8, 7.3, .6, T.Path)), 1.2, .25, 6), 'fibS', [x, y, 0], XZ); }
    for (const x of [15, -15, 0]) q.add(cyl(1.5, 1.5, 16.6, 'z', 20), 'plateS', [x, 36.4, .1]); for (const x of [D_ARM, -D_ARM]) q.add(brick(4.6, 1.2, 13.4), 'plateS', [x, 40, -.9]).add(brick(.8, 5, 12), 'plateS', [x + 1.95, 42.6, -.9]).add(brick(.8, 5, 12), 'plateS', [x - 1.95, 42.6, -.9]); return q.done(M);
  },
  arm: M => {
    const sw = B(), A = poly([[-17.4, 63.4], [-6, 63.4], [-5.4, 64.6], [5.4, 64.6], [6, 63.4], [17.4, 63.4], [17.4, 69], [14.6, 71.2], [-14.6, 71.2], [-17.4, 69]]); stack(A, 8, 1.5, .24, 'ironS', sw, -6.1 + .7); for (const x of [11, -11]) sw.add(cyl(1.3, 1.3, 14.6, 'z', 20), 'plateS', [x, 67.4, 0]);
    sw.add(box(2 * D_ARM + 2.4, 1.6, 10, .3), 'plateS', [0, 72, 0]).add(lathe([[0, 72.4], [4, 72.4], [4, 74.4], [3.4, 75], [1.5, 75], [1.5, 84], [1, 84.6], [0, 84.6]], 'y', 32), 'knobS'); for (const s of [1, -1]) sw.add(brick(1, 6.4, 10), 'plateS', [s * (D_ARM + .7), 69.4, 0]).add(cyl(.9, .9, .7, 'x', 16), 'brassS', [s * (D_ARM + 1.4), 69.6, 2.6]).add(cyl(.9, .9, .7, 'x', 16), 'brassS', [s * (D_ARM + 1.4), 69.6, -2.6]);
    const body = sw.done(M), leaf = s => { const o = B().add(brick(.42, 30, 9.4), 'springS', [0, 15, 0]).done(M); o.position.set(s * D_ARM * K, 41.4 * K, 0); return o; }, foot = B(), L = [leaf(1), leaf(-1)]; for (const s of [1, -1]) foot.add(box(2.8, 4.8, 10.6, .3), 'fibS', [s * D_ARM, 43.2, 0]);
    const o = group(body, ...L, foot.done(M)); Object.assign(o.userData, { sw: body, L }); return o;
  },
  switch: M => {
    const q = B().add(ext(holed(rounded(-12, 22, 12, 40.5, 1.6), hole(-9.6, 38, .9), hole(9.6, 38, .9)), 1.2, .2, 14), 'fibS', [0, 0, 9.6]); for (const x of [-9.6, 9.6]) q.add(lathe([[0, 8.2], [.85, 8.2], [.85, 10.4], [1.7, 10.4], [1.7, 11], [1.2, 11.5], [0, 11.6]], 'z', 20), 'whiteS', [x, 38, 0]);
    for (const x of [-6.8, 6.8]) q.add(brick(2.4, 15, .4), 'brassS', [x, 31, 10.5]).add(brick(2.4, .4, 1.6), 'brassS', [x, 38.4, 11]).add(new T.SphereGeometry(.9, 12, 8), 'plateS', [x, 24.4, 10.8]); q.add(cyl(3.3, 3.3, 12, 'x', 28), 'capS', [0, 25.4, 5.6]).add(cyl(.4, .4, 17, 'x', 8), 'plateS', [0, 25.4, 5.6]);
    const slide = B().add(box(10.5, 7, 1.7, .4), 'bakeS', [0, 0, 11.6]).add(box(3.2, 4.4, 2.4, .3), 'bakeS', [0, 0, 13]).add(brick(16, 2.4, .5), 'brassS', [0, -2, 10.95]).done(M); slide.position.y = KNOB[0] * K;
    const W = (m, pts, r = .62) => wire(M, m, pts.map(p => p.map(c => c * K)), r * K), ws = [W('blueS', [[-4.6, 14.8, .4], [-5.6, 18, 3], [-9, 20.5, 8], [-9.4, 22.5, 11.6], [-6.8, 24.6, 11.6]]), W('whiteS', [[4.6, 14.8, .4], [5.6, 18, 3], [9, 20.5, 8], [9.4, 22.5, 11.6], [6.8, 24.6, 11.6]]), W('redS', [[6.8, 38.6, 11.6], [9.6, 41, 13.0], [13, 42.6, 12.9], [15, 44.6, 12.8]]), W('blueS', [[-6.8, 38.6, 11.6], [-9.6, 41, 13.0], [-13, 42.6, 12.9], [-15, 44.6, 12.8]])];
    const o = group(q.done(M), slide, ...ws); Object.assign(o.userData, { wires: ws, slide }); return o;
  },
  volt: M => {      // нуль поворота — стрелка на 220 (вправо, если смотреть сзади)
    const r = B().add(lathe([[0, 3.4], [3, 3.4], [3, 1.2], [8.2, 1.2], [8.2, .6], [7, .6], [7, -3.2], [6.7, -3.6], [0, -3.6]].map(([a, b]) => [a, b]), 'z', 56), 'selS').add(brick(8.2, 1.9, .5), 'dark', [0, 0, -3.42]).add(ext(poly([[-6.5, 0], [-4.6, 1.5], [-4.6, -1.5]]), .1, 0, 1), 'redS', [0, 0, -3.62]).done(M);
    const c = B().add(cyl(11.5, 11.5, 1.7, 'y', 72), 'coinS').add(tube(10.4, 11.6, -.98, .98, 'y', 72, .2), 'coinS').add(tube(8.9, 9.3, -.92, .92, 'y', 64, .02), 'coinS'); for (const s of [1, -1]) c.add(brick(1.7, .3, 9), 'coinS', [0, s * .9, 0]).add(brick(3.4, .3, 1.4), 'coinS', [.9 * 0, s * .9, 4]); for (let i = 0; i < 60; i++) c.add(brick(.36, 1.7, .5), 'coinS', [Math.cos(i / 60 * TAU) * 11.6, 0, Math.sin(i / 60 * TAU) * 11.6], [0, -i / 60 * TAU, 0]);
    const coin = c.done(M); coin.position.z = -14 * K; coin.visible = false; coin.userData.noBox = true; coin.traverse(o => { o.userData.noGhost = true; }); const cam = group(r, coin); cam.position.set(...at(...VOLT, -11.9)); const o = group(cam); Object.assign(o.userData, { cam, coin, mark: at(-5.6, VOLT[1], -15.6) }); return o;
  },
  front: M => {
    const q = half(M, 1, [() => rounded(-3.1, KNOB[0] - 6.5, 3.1, KNOB[1] + 6.5, 2.6, T.Path)]); for (const [x, y] of SCR) q.add(tube(.9, 2.9, .2, 13.6, 'z', 28, .2), 'innerS', [x, y, 0]); q.add(loft(pill(3.1, 11, 2.6), [[0, WALL], [0, 0]]), 'innerS', [0, (KNOB[0] + KNOB[1]) / 2, D0 - .02], [-PI / 2, 0, 0]);
    const g = q.done(M); g.add(decal(M, 25, 6.25, 'nameS', [0, 9.8, D0 + .04]), decal(M, 4.4, 4.4, 'zeroS', [0, 15.9, D0 + .04]), decal(M, 4.4, 4.4, 'oneS', [0, 46.4, D0 + .04])); return g;
  },
  slide: M => {
    const q = B().add(ext(rounded(-5.4, -7, 5.4, 7, 4.4), 2.6, .7, 20), 'knobS', [0, 0, 1.9]).add(box(4.6, 8, 3.6, .3), 'bakeS', [0, 0, -1.1]); for (let i = -2; i <= 2; i++) q.add(box(6.6, .62, .7, .25), 'knobS', [0, i * 1.7, 3.3]); const g = q.done(M), o = group(g); g.position.set(0, KNOB[0] * K, (D0 + .15) * K); o.userData.in = g; return o;
  },
  frame: M => {
    const w = wide(TOP), out = oval(w, D0, E0), q = B().add(loft(out, [[.1, 75], [.1, 72.4], [.4, 72.2], [.58, 72.5], [.62, 73.2], [.45, 78], [0, 84], [-.35, 85.3], [-1, 85.8], [-4.4, 85.8], [-4.7, 85.4], [-4.7, 76]], .42), 'steelS');
    const deck = new T.Shape(out.map(([x, z, a, b]) => new T.Vector2(x - a * .2, z - b * .2))); deck.holes.push(hole(0, 0, 5)); q.add(ext(deck, 1.4, .1, 24), 'bakeS', [0, 75.4, 0], XZ); for (const s of [1, -1]) q.add(ext(rounded(-5.7, -3.9, 5.7, 3.9, 3.8), .5, .1, 16), 'dark', [s * (w + .42), 79.2, 0], [0, PI / 2, 0]); return q.done(M);
  },
  buttons: M => { const w = wide(TOP), list = [1, -1].map(s => { const q = B().add(ext(rounded(-5.2, -3.4, 5.2, 3.4, 3.3), 3, .6, 18), 'releS', [0, 0, .6]); for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) q.add(box(.5, 4, .5, .2), 'releS', [x, 0, 2.1]); q.add(spring(1.5, 5, 5, .28), 'springS', [0, 0, -1], [0, PI / 2, 0]).add(cyl(.7, .7, 5, 'z', 12), 'plateS', [0, 0, -3]); const g = q.done(M); g.rotation.y = s * PI / 2; g.position.set(s * (w + .6) * K, 79.2 * K, 0); return g; }), o = group(...list); o.userData.list = list; return o; },
  boot: M => { const g = B().add(lathe([[1.6, 76.1], [7.2, 76.1], [7.5, 76.4], [7.4, 76.9], [4.6, 77], [3.9, 77.6], [4.1, 78.1], [3.4, 78.6], [3.5, 79.1], [2.7, 79.6], [2.6, 80.6], [2.2, 81.1], [1.55, 81.1], [1.55, 76.2]], 'y', 44), 'rubS').done(M), o = group(g); o.userData.in = g; return o; },
  spring: M => { const g = B().add(spring(5, 5.9, 5, .36), 'springS', [0, 0, 0], [0, 0, PI / 2]).done(M), o = group(g); g.position.y = 77 * K; o.userData.in = g; return o; },
  carrier: M => {
    const q = B().add(box(41, 2.6, 17, .7), 'carrS', [0, 85.2, 0]).add(tube(1.7, 3.6, 81.6, 85, 'y', 32, .2), 'carrS').add(box(41, 3, 5, .5), 'carrS', [0, 87.4, 0]); for (const s of [1, -1]) { q.add(brick(40.8, 2.2, 1), 'carrS', [0, 87.2, s * 7.6]); for (let i = 0; i <= 36; i++) q.add(brick(.62, 2.2, 1.6), 'carrS', [(i - 18) * PITCH, 88.6, s * 7.4]); } for (const s of [1, -1]) q.add(ext(poly([[-7.6, 86], [7.6, 86], [7.2, 89], [4, 92.4], [-4, 92.4], [-7.2, 89]]), .9, .15, 8), 'carrS', [s * 19.9, 0, 0], [0, PI / 2, 0]); const g = q.done(M), o = group(g); o.userData.in = g; return o;
  },
  blades: M => {
    const s = new T.Shape(), n = 22, r = ARCH[1] - .3, h = ARCH[2] - .16; s.moveTo(-r + 1.6, 87.6); for (let i = 0; i <= n; i++) { const a = -PI / 2 + PI * i / n; s.lineTo(r * Math.sin(a), ARCH[0] + h * Math.cos(a) ** .96); } s.lineTo(r - 1.6, 87.6); s.lineTo(4, 87.6); s.lineTo(4, 90.4); s.absarc(0, 90.4, 4, 0, PI, false); s.lineTo(-4, 87.6); s.closePath();
    const g0 = T.toCreasedNormals(new T.ExtrudeGeometry(s, { depth: .4, bevelEnabled: false, curveSegments: 8 }), .5).translate(0, 0, -.2).rotateY(PI / 2), one = B().add(g0, 'bladeS').done(M).children[0].geometry, all = B(), list = []; for (let i = 0; i < 36; i++) { const m = new T.Mesh(one, M.bladeS); m.castShadow = true; m.position.x = (i - 17.5) * PITCH * K; const w = group(m); w.position.x = m.position.x; m.position.x = 0; list.push(w); all.add(g0, 'bladeS', [(i - 17.5) * PITCH, 0, 0]); }
    const row = all.done(M); row.visible = false; row.traverse(o => { o.userData.noGhost = o.userData.noBox = true; }); row.userData.noBox = true; const o = group(...list, row); Object.assign(o.userData, { list, row }); return o;
  },
  foil: M => { const f = new T.Mesh(foilGeo(), M.foilS); f.castShadow = f.receiveShadow = true; const o = group(f); o.userData.foil = f; f.frustumCulled = false; return o; },
  head: M => {
    const out = oval(wide(TOP) - 1.3, D0 - .9, 6), q = B().add(loft(out, [[-4.2, 86.2], [-.5, 86.05], [0, 86.4], [-.25, 88.4], [-.9, 90.2], [-1.6, 91], [-2.5, 91.2], [-3.1, 90.6], [-3.4, 86.2]], .42), 'steelS'); for (const s of [1, -1]) { const c = new T.Shape(); c.moveTo(-10.6, 87.5); for (let i = 0; i <= 24; i++) { const a = -PI / 2 + PI * i / 24; c.lineTo(11.4 * Math.sin(a), ARCH[0] + .6 + 9 * Math.cos(a) ** .9); } c.lineTo(10.6, 87.5); c.closePath(); q.add(ext(c, 2.6, .5, 6), 'steelS', [s * 24, 0, 0], [0, PI / 2, 0]); }
    const g = q.done(M), o = group(g); o.userData.in = g; return o;
  },
  cord: M => {
    const p = B(), a = pill(8.8, 3.9, 2.8); p.add(loft(a, [[-.6, -15], [1.2, -13.4], [2, -11], [2, -1.2], [1.6, -.6], [.6, -.4], [0, 0], [0, 8], [-.4, 8.4], [-2, 8.4]], .5), 'bakeS').add(plug(a, -.5, 8.4, true), 'bakeS').add(plug(a, -.7, -15), 'bakeS').add(lathe([[0, -27], [2, -27], [2.2, -26.4], [2.4, -22], [3, -16], [3.4, -14.4], [0, -14.4]], 'y', 28), 'rubS'); for (const x of [-4.6, 4.6]) p.add(cyl(1.75, 1.75, .1, 'y', 20), 'dark', [x, 8.42, 0]); for (let i = 0; i < 4; i++) p.add(box(11, .8, .7, .3), 'bakeS', [0, -4 - i * 2, 5.9]).add(box(11, .8, .7, .3), 'bakeS', [0, -4 - i * 2, -5.9]);
    const pl = p.done(M), b = B().add(lathe([[0, 0], [21, 0], [22, .8], [22, 3], [20.6, 5], [0, 5.4]], 'y', 60), 'walnut').add(lathe([[17, 4], [17, 14], [15.6, 17.6], [12, 19], [0, 19]], 'y', 56), 'whiteS').add(tube(9.6, 10.6, 18.4, 20.4, 'y', 48, .3), 'whiteS').add(lathe([[0, 19.4], [8.4, 19.4], [8.8, 20.4], [8.6, 31], [6.4, 35], [3.2, 38], [2.6, 46], [0, 46]], 'y', 40), 'bakeS'), bl = b.done(M); bl.position.set(...at(...BLOCK)); const w = new T.Mesh(new T.BufferGeometry(), M.rubS); w.castShadow = true; w.frustumCulled = false; const o = group(pl, bl, w); Object.assign(o.userData, { pl, bl, w }); lead(o, V(0, -26, 0), V(0, -1, 0), V(BLOCK[0], BLOCK[1] + 45, BLOCK[2])); return o;
  },
  cactus: M => { const c = new Customer(M, K), f = face(M, K); c.up.add(...f.eyes, ...f.joys, f.mouth, f.flower); const o = group(pot(M, K), c.up); Object.assign(o.userData, { c, f }); c.style(-1); return o; },
};
// витой шнур: спираль вокруг плавной дуги от вилки в бритве до розетки на полу; чем дальше тянут, тем она тоньше
function lead(o, a, da, b, bu = UP, sag = 1) {
  const g = o.userData.w.geometry, n = 330, m = 6, len = a.distanceTo(b), pull = (46 + len * .22) * sag, A = a.clone().addScaledVector(da, pull), Z = b.clone().addScaledVector(bu, pull * .9), R = clamp(5.6 - Math.max(0, len - 90) * .014, 2.4, 5.4), turns = 25; let P = g.attributes.position, N = g.attributes.normal; if (!P) { const ix = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * m + j, r = i * m + (j + 1) % m; ix.push(q, r, q + m, r, r + m, q + m); } g.setIndex(ix); g.setAttribute('position', P = new T.BufferAttribute(new Float32Array((n + 1) * m * 3), 3)); g.setAttribute('normal', N = new T.BufferAttribute(new Float32Array((n + 1) * m * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array((n + 1) * m * 2), 2)); g.setAttribute('grain', new T.BufferAttribute(new Float32Array((n + 1) * m * 4), 4)); }
  const c = (t, q) => { const s = 1 - t; return q.set(0, 0, 0).addScaledVector(a, s * s * s).addScaledVector(A, 3 * s * s * t).addScaledVector(Z, 3 * s * t * t).addScaledVector(b, t * t * t); }, q = V(0, 0, 0), t1 = V(0, 0, 0), u = V(1, 0, .13).normalize(), w = V(0, 0, 0), prev = V(0, 0, 0), tan = V(0, 0, 0), n1 = V(0, 0, 0), n2 = V(0, 0, 0), pt = [];
  for (let i = 0; i <= n; i++) { const t = i / n; c(t, q); c(Math.min(1, t + .004), t1); if (t < .997) tan.copy(t1).sub(q).normalize(); u.addScaledVector(tan, -u.dot(tan)).normalize(); w.crossVectors(tan, u); const k = ease(t / .09) * ease((1 - t) / .09), an = clamp((t - .05) / .9, 0, 1) * turns * TAU; pt.push(q.clone().addScaledVector(u, Math.cos(an) * R * k).addScaledVector(w, Math.sin(an) * R * k)); }
  for (let i = 0; i <= n; i++) { prev.copy(pt[Math.min(n, i + 1)]).sub(pt[Math.max(0, i - 1)]).normalize(); n1.set(.31, .2, .93).addScaledVector(prev, -prev.dot(n1.set(.31, .2, .93))).normalize(); n2.crossVectors(prev, n1); for (let j = 0; j < m; j++) { const an = j / m * TAU, x = Math.cos(an), y = Math.sin(an), k = i * m + j; N.setXYZ(k, n1.x * x + n2.x * y, n1.y * x + n2.y * y, n1.z * x + n2.z * y); P.setXYZ(k, (pt[i].x + N.getX(k) * 1.45) * K, (pt[i].y + N.getY(k) * 1.45) * K, (pt[i].z + N.getZ(k) * 1.45) * K); } } P.needsUpdate = N.needsUpdate = true; if (!g.boundingBox) g.computeBoundingBox();
}

/* ---------- сборка ---------- */
const v = (az, el, r, x, y, z, h) => ({ az, el, r, t: at(x, y, z), ...(h && { h }) }), U = [0, 1, 0], DN = [0, -1, 0], ZP = [0, 0, 1], ZN = [0, 0, -1], XP = [1, 0, 0], XN = [-1, 0, 0], FRONT = v(-26, 16, 3, 0, 42, 0, 1), HEAD = v(-30, 24, 2.4, 0, 77, 0, 1), REAR = v(156, 12, 3, 0, 40, 0, 1);
const BOTH = { c: at(-40, 38, -14), w: 12, d: 6, low: 5.6 }, WIRED = { c: at(14, 4, -14), w: 5.4, d: 4, low: 3.56 };      // тень лежит на полу под кактусом и розеткой; у одной бритвы — сразу под ней
const inner = (o, x, y, z) => o.userData.in.position.set(x * K, y * K, z * K), both = k => k.reduce((a, b) => a + b, 0) / k.length;
const pushed = (o, k) => o.userData.list.forEach((b, i) => { const s = i ? -1 : 1; b.position.x = s * (wide(TOP) + .6 - 1.7 * Math.sin(Math.min(1, k[i]) * PI)) * K; });
const snapOn = (o, k) => { const [a, b] = k, g = o.userData.in, t = (b - a) * .055; g.rotation.z = t; g.position.set(Math.sin(t) * 88 * K, (2.6 * (1 - (a + b) / 2) + (1 - Math.cos(t)) * 88) * K, 0); };
const plugIn = (o, k) => { const y = -9.5 * (1 - k[0]); o.userData.pl.position.y = y * K; lead(o, V(0, -26 + y, 0), V(0, -1, 0), V(BLOCK[0], BLOCK[1] + 45, BLOCK[2])); };
const sleeve = (o, k) => { const q = o.userData.in, y = 5 * (1 - k), w = Math.sin(k * PI); q.scale.set(1 + .16 * w, 1 - .22 * w, 1 + .16 * w); q.position.y = (y + 76.1 * .22 * w) * K; };
const LEVEL = {
  overview: { ...v(-16, 9, 6.8, -41, 38, -14, 1), body: BOTH }, title: { ...v(-16, 9, 6.8, -41, 38, -14, 1), body: BOTH }, play: { ...v(-8, 9, 5.5, CAN[0] + 7, CAN[1] + 90, CAN[2], 1.17), body: BOTH }, idle: 'The first customer is waiting', wonTitle: 'It shaves!', wonWait: 5.2, won: ['It hums!', 'He hears it too'], service: [],
  trays: [['back', 'socket', 'stator'], ['arm', 'switch', 'volt'], ['front', 'slide', 'frame'], ['buttons', 'boot', 'spring'], ['carrier', 'blades'], ['foil', 'head'], ['cord', 'cactus']],
  start: { touch: true, task: 'Slide the switch up', tip: 'Push it from 0 to I', view: { ...v(-14, 9, 5.3, -33, 38, 0, 1), body: BOTH }, hub: at(0, KNOB[0], D0 + 3), axis: ZP, dial: at(0, KNOB[0], D0 + 3), r: 1.3 },
  parts: {
    back: { name: 'Back half', task: 'Start with the back half', tip: 'Black, when every shaver was white', first: 'back half', snd: 'cshell', take: 'wood', heavy: true, needs: [], ins: [0, .4, 1.7], show: [.1, .5, 0], view: FRONT },
    socket: { name: 'Two-pin socket', task: 'Slide in the two-pin socket', tip: 'The spiral cord will plug in here', first: 'socket', snd: 'rail', take: 'wood', needs: ['back'], ins: [0, 0, 1.7], show: [.5, .5, 0], view: v(-28, -4, 2.3, 0, 22, 0, 1) },
    stator: { name: 'Iron core and coils', task: 'Lay in the iron and copper', tip: 'Two coils, and nothing that turns', first: 'iron core', snd: 'xcoil', take: 'iron', heavy: true, needs: ['back'], ins: [0, 0, 1.9], show: [.2, .5, 0], view: v(-26, 18, 2.7, 0, 42, 0, 1), bolts: [22, -22].map(x => ({ p: at(x, 35.5, -7.6), d: ZP, s: .4, look: 'slot', len: .95, view: v(-14, 12, 2.1, 0, 38, 0, 1) })) },
    arm: { name: 'Swinging armature', task: 'Lower in the swinging armature', tip: 'It hangs on two leaf springs', first: 'armature', snd: 'zopen', take: 'steel', needs: ['stator'], ins: [0, 2.1, 0], rail: 2.1, show: [.2, .5, 0], view: v(-24, 18, 2.6, 0, 58, 0, 1.1), rock: { axis: ZP, d: U, a: .1, travel: .16, n: 5, tick: 'wtick', snd: 'xcoil', hub: at(0, 42, 0), task: 'Nudge it from side to side' }, then: s => { s.b.sound('zopen', .5, 1.3); s.twang = 1; } },
    switch: { name: 'Switch and wires', task: 'Fit the switch and its wires', tip: 'Four wires, none of them in the way', first: 'switch', snd: 'rail', take: 'wood', needs: ['stator', 'socket'], ins: [0, 0, 1.6], show: [.3, .6, 0], view: v(-22, 14, 2.1, 0, 30, 0, 1), fit: o => { o.children.forEach(c => { c.position.z = .16; }); }, fitted: o => { o.children.forEach(c => { c.position.z = 0; }); }, press: { points: [{ p: at(0, 32, 12), d: ZP }], task: 'Press it onto its pegs', time: .4, snd: 'sclick', move: (o, k) => o.children.forEach(c => { c.position.z = .16 * (1 - k[0]); }) } },
    volt: { name: 'Voltage selector', task: 'Turn it over for the selector', tip: 'It goes in from behind', first: 'voltage selector', snd: 'cdoor', take: 'wood', needs: ['back'], ins: [0, 0, -1.6], show: [.3, 2.5, 0], view: v(158, 10, 2, 0, 26, 0, 1), align: { axis: ZN, off: 2.75, key: 'volt', hub: at(0, VOLT[1], -16), reach: 1.4, guide: [0, 0, .74], teeth: 24, tick: 'wtick', snd: 'cdoor', task: 'Set it to 220 with a coin', view: v(164, 12, 1.6, 0, 22, -14, 1), marks: [['volt'], ['back', at(-8.1, VOLT[1], -15.4)]] } },
    front: { name: 'Front half', task: 'Close it with the front half', tip: 'Watch the wires', first: 'front half', snd: 'cshell', take: 'wood', heavy: true, needs: ['arm', 'switch', 'volt'], ins: [0, 0, 2.2], rail: 2.2, slow: 1, show: [.1, -.5, 0], view: v(-34, 14, 3.1, 0, 40, 0, 1), bolts: SCR.map(([x, y]) => ({ p: at(x, y, -D0 - .1), d: ZN, s: .5, look: 'slim', len: 2.4, view: v(158, 10, 2.5, 0, 30, 0, 1) })) },
    slide: { name: 'Steel switch', task: 'Offer up the steel switch', tip: 'The only control on the whole thing', first: 'steel switch', snd: 'wtick', take: 'steel', needs: ['front'], ins: [0, 0, 1.5], show: [.3, .5, 0], view: v(-24, 12, 1.9, 0, 34, 10, 1), fit: o => inner(o, 0, KNOB[0], D0 + 2.4), fitted: o => inner(o, 0, KNOB[0], D0 + .15), press: { points: [{ p: at(0, KNOB[0], D0 + 3), d: ZP }], task: 'Press until it snaps on', time: .35, snd: 'nswitch', move: (o, k) => inner(o, 0, KNOB[0], D0 + .15 + 2.25 * (1 - k[0])) } },
    frame: { name: 'Steel frame', task: 'Lower on the steel frame', tip: 'Brushed, so it keeps no fingerprints', first: 'steel frame', snd: 'thin', take: 'steel', needs: ['front'], ins: [0, 2, 0], rail: 2, show: [.3, .4, 0], view: v(-30, 22, 2.8, 0, 62, 0, 1.1), rock: { axis: ZP, d: U, a: .05, travel: .2, n: 5, tick: 'wtick', snd: 'cdoor', task: 'Wiggle it down onto the body' } },
    buttons: { name: 'Release buttons', task: 'Fit the two release buttons', tip: 'One on each side, springs first', first: 'release buttons', snd: 'zclose', take: 'wood', needs: ['frame'], ins: [0, 0, 1.6], show: [.3, .7, 0], view: v(-12, 18, 2.9, 0, 68, 0, 1), each: o => o.userData.list.map((b, i) => ({ o: b, d: i ? XN : XP, len: 1.3 })), fit: o => pushed(o, [0, 0]), fitted: o => pushed(o, [0, 0]), press: { points: [{ p: at(wide(TOP) + 3, 79.2, 0), d: XP, view: v(-54, 18, 2.1, 14, 70, 0, 1) }, { p: at(-wide(TOP) - 3, 79.2, 0), d: XN, view: v(54, 18, 2.1, -14, 70, 0, 1) }], task: 'Try both, they must spring back', time: .45, snd: 'zopen', move: pushed } },
    boot: { name: 'Rubber boot', task: 'Put the rubber boot on the pin', tip: 'It keeps whiskers out of the motor', first: 'rubber boot', snd: 'grub', take: 'pulley', needs: ['frame', 'arm'], ins: [0, 1.7, 0], show: [.4, .4, 0], view: v(-30, 34, 2.1, 0, 72, 0, 1), fit: o => sleeve(o, 0), fitted: o => sleeve(o, 1), press: { points: [{ p: at(0, 81, 0), d: U }], task: 'Stretch it down over the pin', tip: 'Press and hold', time: .8, snd: 'grub', move: (o, k) => sleeve(o, k[0]) } },
    spring: { name: 'Small spring', task: 'Drop the spring over the boot', tip: 'It will push the blades up', first: 'small spring', snd: 'zclose', take: 'ring', needs: ['boot'], ins: [0, 1.7, 0], show: [.4, .4, 0], view: v(-30, 34, 2, 0, 73, 0, 1) },
    carrier: { name: 'Blade holder', task: 'Set the blade holder on top', tip: 'The pin goes into its foot', first: 'blade holder', snd: 'rail', take: 'wood', needs: ['spring', 'buttons'], ins: [0, 1.7, 0], show: [.5, .4, 0], view: HEAD, fit: o => inner(o, 0, 3.4, 0), fitted: o => inner(o, 0, 0, 0), press: { points: [{ p: at(0, 90, 0), d: U }], task: 'Push it down until it clicks', tip: 'The spring pushes back', time: .7, snd: 'sclick', move: (o, k) => inner(o, 0, 3.4 * (1 - ease(k[0])), 0) } },
    blades: { name: '36 steel blades', task: 'Drop in all 36 blades', tip: 'Each one is a small steel arch', first: 'blades', snd: 'xblades', take: 'thin', needs: ['carrier'], ins: [0, 1.6, 0], rail: 1.6, slow: 1, show: [.3, .6, 0], view: HEAD, each: o => o.userData.list.map((b, i) => ({ o: b, d: U, len: 1 + i * .03 })), detents: { at: [.35, .55, .75], snd: 'wtick' } },
    foil: { name: 'Foil', task: 'Lay the foil over the blades', tip: 'Never touch the foil with a nail', first: 'foil', snd: 'xfoil', take: 'thin', needs: ['blades'], ins: [0, 1.6, 0], rail: 1.6, slow: 1, show: [.9, .3, 0], view: v(-30, 30, 2.4, 0, 79, 0, 1), fit: o => bend(o, [.12, .12]), fitted: o => bend(o, [1, 1]), press: { points: [{ p: at(0, 96, 9), d: ZP }, { p: at(0, 96, -9), d: ZN, view: v(150, 30, 2.4, 0, 79, 0, 1) }], task: 'Bend both edges down, gently', tip: 'It is thinner than a whisker', time: .9, snd: 'xfoil', move: (o, k) => bend(o, k.map(x => mix(.12, 1, ease(x)))) } },
    head: { name: 'Head frame', task: 'Lower on the head frame', tip: 'It holds the foil in a perfect arch', first: 'head frame', snd: 'thin', take: 'steel', needs: ['foil'], ins: [0, 1.7, 0], show: [.4, .4, 0], view: HEAD, fit: o => snapOn(o, [0, 0]), fitted: o => snapOn(o, [1, 1]), press: { points: [{ p: at(27, 97, 0), d: U }, { p: at(-27, 97, 0), d: U }], task: 'Snap it on, one side at a time', time: .3, snd: 'xsnap', move: snapOn } },
    cord: { name: 'Spiral cord', task: 'Bring in the spiral cord', tip: 'It stretches, it never tangles', first: 'spiral cord', snd: 'zcotton', take: 'grub', needs: ['front'], ins: [0, -1.5, 0], show: [.3, .4, 0], view: { ...v(-22, 0, 4.4, 14, 4, -14, 1), body: WIRED }, fit: o => plugIn(o, [0]), fitted: o => plugIn(o, [1]), press: { points: [{ p: at(0, -14, 5), d: DN }], task: 'Push the plug in', time: .7, snd: 'tcord', move: plugIn, view: { ...v(-24, -12, 2.6, 0, 6, 0, 1), body: WIRED } } },
    cactus: { name: 'Old man cactus', task: 'Bring in the first customer', tip: 'An old man cactus, that is its name', first: 'customer', snd: 'glasstick', take: 'glass', heavy: true, needs: ['head', 'cord', 'slide'], ins: [-1.4, 1.6, 1.4], show: [.12, .3, 0], view: { ...v(-16, 9, 6.6, -40, 38, -14, 1), body: BOTH } },
  },
};
LEVEL.order = LEVEL.trays.flat();
const HOME = Object.fromEntries(LEVEL.order.map(id => [id, id === 'cactus' ? at(...CAN) : [0, 0, 0]])), TOOL = LEVEL.order.filter(id => id !== 'cactus');

/* ---------- бритьё ---------- */
const LOOK = [[.04, 'Shaggy'], [.35, 'Patchy'], [.75, 'Half done'], [.93, 'Stubbly'], [2, 'Smooth']], coarse = matchMedia('(pointer:coarse)').matches, AMP = 1.25;
const PATH = [-27, -14, 0, 14, 27, 8];      // витрина: столбцы, по которым бритва ходит сама
class Sim {
  constructor(parts, bus) {
    this.p = parts; this.b = bus; const u = parts.cactus.obj.userData; this.c = u.c; this.f = u.f; this.pos = V(0, 0, 0); this.q = new T.Quaternion(); this.view = { Rh: V(1, 0, 0), Eh: V(0, 0, 1) }; this.can = V(...CAN); this.head = V(0, 999, 0); this.reset();
  }
  reset() {
    Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, demo: false, first: false, on: 0, auto: 0, swing: 0, volt: 0, phase: 0, clock: 0, hum: 0, busy: 0, lift: 0, held: 0, grab: null, tour: null, want: null, now: null, idle: 0, msg: null, done: false, joy: 0, bloom: 0, fear: 0, blink: 2, shut: 0, growing: null, style: -1, score: 0, best: {}, trims: 0, turned: false, seen: 0, side0: 1, used: false, ring: 0, twang: 0 });
    this.c.sweep(); this.c.fall = []; this.c.style(-1); this.c.fill(1); Object.assign(this.c.u.grow, { value: 0 }); this.c.u.dyeK.value = 0; this.b.loop('xhum', 0); this.b.loop('xcut', 0); this.land = false; if (this.moved) { this.rest(); this.moved = true; }
  }
  stop() { this.running = this.demo = false; this.tour = null; this.land = this.lift > 0; this.b.loop('xhum', 0); this.b.loop('xcut', 0); }
  run() { this.running = this.demo = true; this.on = this.lift = 1; this.wait = 1.7; }
  enter() { if (this.demo) { this.c.fill(1); this.c.style(-1); this.c.u.dyeK.value = 0; this.c.u.grow.value = 0; this.c.fall = []; this.growing = null; this.style = -1; this.done = false; this.joy = this.bloom = 0; } this.running = true; this.on = this.lift = 1; this.demo = this.first = false; this.tour = this.want = this.grab = null; this.msg = null; this.idle = 0; }
  say(t, left = 4) { this.msg = { t, left }; }
  progress() { return this.on; }
  aim() { return at(0, mix(KNOB[0], KNOB[1], this.on), D0 + 3); }
  kick() { if (!this.running) this.auto = 1; }
  get stat() { return this.c.stat; }
  get bare() { return this.c.stat.shaved; }
  ignite() { this.on = 1; this.auto = 0; this.slide = null; this.b.sound('xswitch', .9); this.b.buzz(30); this.b.shake(.4); if (this.ready && !this.running) { this.running = this.first = true; this.wait = 1.5; this.fear = 1; this.b.started(); } }

  /* кнопки */
  grow(i = this.style) {
    if (this.growing) return; if (i === this.style && this.bare < .02) return this.say('He has not lost a hair yet', 3); this.growing = { t: 0, i, set: false }; this.grab = null; this.used = false; if (i !== this.style) this.b.look?.(LEVEL.play); this.done = false; this.score = 0; this.c.sweep(); this.b.sound('xgrow', .8); this.b.sound('xgrow', .7, .92, 1.1); this.b.sound('xgrow', .5, 1.05, 2.1);
    this.say(i === this.style ? 'Forty years older in three seconds' : i < 0 ? 'Free shave. Take it all off' : `${STYLES[i].name}: shave off all the white`, 5);
  }
  restyle() { if (this.growing) return; this.seen++; this.grow(this.style + 1 >= STYLES.length ? -1 : this.style + 1); }
  finish() {
    const S = STYLES[this.style], b = this.b; this.done = true; this.trims++; this.mop = 1; this.grab = null; b.look?.(LEVEL.play); if (S) { this.score = Math.round(100 * clamp(this.stat.kept * 1.03, 0, 1)); this.best[S.name] = Math.max(this.best[S.name] || 0, this.score); this.say(`${this.score} of 100. ${this.score > 84 ? S.done : this.score > 55 ? 'He says it will grow' : 'He has asked for a hat'}`, 9); } else this.say('Smooth. He looks forty years younger', 9);
    if (!S || this.score > 84) { [1, 1.26, 1.5, 2].forEach((r, i) => b.sound('mtine', .5, r, .25 + i * .13)); } else b.sound('mtine', .5, .8, .2);
  }
  read() {
    const S = STYLES[this.style], p = Math.round((S ? this.stat.clean : this.bare) * 100); if (this.growing) return [['Shaved', 'Growing'], ['Style', this.growing.i < 0 ? 'Free' : STYLES[this.growing.i].name], ['Looks', '98 years']];
    return S ? [['Style', S.name], ['White hair', `${100 - (this.done ? 100 : Math.min(99, p))} %`], this.done ? ['Score', `${this.score} of 100`] : ['Kept', `${Math.round(clamp(this.stat.kept * 1.03, 0, 1) * 100)} %`]] : [['Shaved', `${this.done ? 100 : Math.min(99, p)} %`], ['Skin', LOOK.find(q => this.bare < q[0])[1]], ['Looks', `${Math.round(98 - 40 * (this.done ? 1 : this.bare))} years`]];
  }
  lesson() {
    if (this.msg) return this.msg.t; const S = STYLES[this.style]; if (this.growing) return 'Wait for it'; if (this.done) return S ? 'Press Style for the next haircut' : this.trims < 2 ? 'Now press Style and give him a mustache' : 'Press Grow back, he is used to it';
    if (!this.used || this.bare < .02 && !this.grab) return S ? `Leave only the ${S.name.toLowerCase()}` : 'Put a finger on him and shave'; if (this.bare > .22 && !this.turned) return 'Drag the pot to turn him around'; if (S) return this.stat.clean > .8 ? 'Look for white hair around the back' : 'Keep the colored hair, shave the rest'; return this.bare > .8 ? 'Almost. Check behind and on top' : 'White hair is his sunscreen';
  }
  key(k, down) { k = k.toLowerCase(); const d = { a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1] }[k]; if (k === 'g') { if (down) this.grow(); return true; } if (k === 'm') { if (down) this.restyle(); return true; } if (!d) return false; this.keys ||= {}; this.keys[k] = down ? d : null; return true; }

  /* палец держит бритву за корпус, сетка идёт выше него */
  touch(x, y, h) {
    const me = this; this.palm = h;
    if (!this.running) {
      const q = h.px(V(...this.aim())), a = h.px(V(...at(0, KNOB[0], D0 + 3))), b = h.px(V(...at(0, KNOB[1], D0 + 3))), len = Math.max(24, a.y - b.y); if (Math.hypot(q.x - x, q.y - y) > Math.max(60, 16 * K * h.ppu)) return null; h.buzz(8); const y0 = y, s0 = this.on; this.slide = { to: s0, hold: 0 };
      return { move(x, y, moved) { if (me.slide && moved) me.slide.to = clamp(s0 + (y0 - y) / len, 0, 1); }, up() { me.slide = null; if (me.on > .3) me.auto = 1; } };
    }
    const mm = K * h.ppu, r = this.ray(x, y), on = this.c.hit(r.o, r.d); let near = 1e9; for (let i = 0; i <= 6; i++) { const q = h.px(V(0, i * 16 * K, 0).applyQuaternion(this.q).add(this.pos)); near = Math.min(near, Math.hypot(q.x - x, q.y - y)); }
    if (near > Math.max(34, 30 * mm) && (on.gap > 9 || on.q[1] < -4)) { this.turned = this.turned || this.bare > .1; return null; }
    // за горшок и мимо — крутим; за шерсть или за бритву — бреем
    h.buzz(10); this.tour = null; const off = (coarse ? 36 : 17) * mm; this.used = true; this.grab = { x, y, off, from: near < 34 * mm ? this.faceY(h, x, y) : null, t: 0 }; this.idle = 0; return { move(x, y) { if (me.grab) { me.grab.x = x; me.grab.y = y; } }, up() { me.grab = null; } };
  }
  faceY(h, x, y) { const q = h.px(V(...at(0, ARCH[0] + 4)).applyQuaternion(this.q).add(this.pos)); return [q.x - x, q.y - y]; }
  ray(x, y) { const r = this.palm.ray(x, y); return { o: r.origin.clone().divideScalar(K).sub(this.can), d: r.direction.clone().normalize() }; }
  side(a, y) { const { Eh } = this.view, th = Math.atan2(Eh.x, Eh.z) + Math.asin(clamp(a / 40, -.96, .96)); return this.c.touch(Math.sin(th) * 40, y, Math.cos(th) * 40); }      // место на коже: a — вправо от середины, как видно зрителю
  step(dt) {
    const b = this.b, c = this.c; this.clock += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; c.u.time.value = this.clock % 600;
    if (this.twang > 0) { const k = 1 - (this.twang = Math.max(0, this.twang - dt / 1.3)); this.swing = Math.sin(k * 50) * 2.4 * (1 - k) ** 2; }      // якорь отпустили — качается сам
    if (!this.running) { if (this.auto) { this.on += dt * 2.6; } else if (this.slide) { this.slide.hold += dt; if (this.slide.hold > .14 && this.slide.to <= this.on + .01) this.on += dt * 1.9; else this.on += (this.slide.to - this.on) * (1 - Math.exp(-dt * 26)); } else if (this.on > 0 && this.on < 1) this.on = Math.max(0, this.on - dt * 5); if (this.on >= .97 && this.ready) this.ignite(); this.on = clamp(this.on, 0, 1); c.update(dt); return; }
    this.phase += dt * 60 * 2.52; this.wait -= dt;
    // сама: на витрине бреет столбец за столбцом, после пуска — одну полосу
    if ((this.demo || this.first) && !this.tour && this.wait < 0 && !this.growing && !this.done) this.tour = { i: 0, t: 0, n: this.first ? 1 : PATH.length };
    if (this.tour && !this.grab) {
      const q = this.tour, a = this.first ? 21 : PATH[q.i], T1 = this.first ? 1.9 : 1.25; q.t += dt / T1; const u = clamp(q.t, 0, 1), up = q.i % 2 === 0, y = mix(16, 121, up ? u : 1 - u); this.want = this.side(a, y); this.want.gap = q.t < .02 ? 6 : 0; if (q.t >= 1) { q.t = 0; if (++q.i >= q.n) { this.tour = null; this.want = null; if (this.first) this.wait = 99; else { this.done = true; this.wait = 3; this.joy = 0; } } }
    }
    if (this.demo && this.done && this.wait < 0) { this.done = false; this.wait = 4.6; this.growing = { t: 0, i: -1 }; c.sweep(); b.sound('xgrow', .6); }
    if (this.grab) { const g = this.grab, h = this.palm; g.t += dt; const k = g.from ? Math.exp(-g.t * 5) : 0, r = this.ray(g.x + (g.from ? g.from[0] * k : 0), g.y + (g.from ? mix(-g.off, g.from[1], k) : -g.off)), t = c.hit(r.o, r.d); this.want = t; this.idle = 0; if (h.calm) this.idle = 0; }
    else if (this.keys && Object.values(this.keys).some(Boolean)) { const s = this.stick ||= [0, 70]; for (const d of Object.values(this.keys)) if (d) { s[0] = clamp(s[0] + d[0] * dt * 90, -38, 38); s[1] = clamp(s[1] + d[1] * dt * 110, 4, 128); } this.want = this.side(...s); this.idle = 0; }
    else if (!this.tour) { this.idle += dt; this.want = null; }
    this.held += ((this.want ? 1 : 0) - this.held) * (1 - Math.exp(-dt * (this.want ? 9 : 5)));
    // сетка догоняет палец и бреет всё, что по дороге
    let n = 0; if (this.want) {
      const w = this.want, aim = w.gap > 24 ? w.q : w.p; if (!this.now) this.now = V(...(this.held > .5 || this.demo || this.first ? aim : aim)); const from = this.now.clone(), to = V(...aim), k = 1 - Math.exp(-dt * 15), go = from.clone().lerp(to, k), len = go.distanceTo(from), m = Math.max(1, Math.ceil(len / 3)); this.now.copy(go); const X = V(1, 0, 0).applyQuaternion(this.q).toArray(); let hit = false; this.at = w.gap > 24 ? { p: aim, n: [this.view.Eh.x, 0, this.view.Eh.z], th: 0, gap: w.gap } : c.touch(...go.toArray(), w.gap);
      if (w.gap < 15 && this.held > .55 && !this.growing && !(this.done && !this.demo)) for (let i = 1; i <= m; i++) { const q = from.clone().lerp(go, i / m), t = c.touch(...q.toArray()); hit = c.cut(t, X, Math.max(dt / m, dt * .34)) || hit; }
      const push = go.sub(from).divideScalar(Math.max(dt, .004)).clampLength(0, 260).toArray(); if (hit) n = c.shed(push);
    } else this.now = null;
    this.busy += (Math.min(1, n / Math.max(dt, .004) / 520) - this.busy) * (1 - Math.exp(-dt * (n ? 24 : 7))); if (n && this.palm && this.grab && (this.tickle = (this.tickle || 0) - dt) < 0) { this.tickle = .07; this.palm.buzz(5); }
    if ((this.stale = (this.stale || 0) + dt) > .1) { this.stale = 0; c.count(); if (!this.done && !this.growing && !this.demo && !this.first && (this.style < 0 ? this.bare > .945 : this.stat.clean > .92)) this.finish(); }
    if (this.mop > 0) { this.mop -= dt * 1.6; let any = false; const L = c.L; for (let i = 0; i < L.length; i++) if (L[i] > 0 && !c.dye[i]) { L[i] = Math.max(0, L[i] - dt * 3); any = true; } if (any) { c.dirty = true; c.shed([0, 0, 0], 3); } }
    // отрастает: сперва гаснет старая краска, потом три секунды тянутся волосы
    const G = this.growing; if (G) { G.t += dt; c.u.grow.value = clamp((G.t - .2) / 2.9, 0, 1); if (!G.set) { c.u.dyeK.value = Math.max(0, c.u.dyeK.value - dt * 7); if (G.t > .2) { G.set = true; this.style = G.i; c.style(G.i); } } else c.u.dyeK.value = Math.min(1, c.u.dyeK.value + dt * 1.2); if (G.t > 3.15) { this.growing = null; c.fill(1); c.u.grow.value = 0; c.u.dyeK.value = 1; } }
    c.update(dt); const soft = this.demo ? .6 : 1, rest = this.idle > 3 ? Math.max(0, 1 - (this.idle - 3) * .8) : 1; this.hum += ((this.want ? .62 : .26 * rest) - this.hum) * (1 - Math.exp(-dt * 8)); b.loop('xhum', this.hum * (1 - this.busy * .45) * soft, .97 + .03 * this.held - this.busy * .035); b.loop('xcut', this.busy > .02 ? Math.min(.85, this.busy * 1.1) * soft : 0, .97 + this.busy * .05);
    // лицо
    const ey = this.want ? V(...this.at.p).distanceTo(V(0, EYE[1], 40)) : 99; this.fear += ((this.running && (this.first || this.want && ey < 60 && this.bare < .9) ? 1 : 0) - this.fear) * (1 - Math.exp(-dt * 5)); this.blink -= dt; if (this.blink < -.13) this.blink = 1.6 + Math.random() * 3; this.shut += (((this.want && this.at.gap < 5 && ey < 26) || this.blink < 0 ? 1 : 0) - this.shut) * (1 - Math.exp(-dt * 26)); this.joy += ((this.done && !this.want ? 1 : 0) - this.joy) * (1 - Math.exp(-dt * 6)); this.bloom += ((this.done && !this.demo && (this.style < 0 || this.score > 84) ? 1 : 0) - this.bloom) * (1 - Math.exp(-dt * (this.done ? 2.2 : 6)));
  }
  pose(dt) {
    const o = this.p, live = id => o[id].placed && !o[id].loose, root = o.back.obj.parent || o.cactus.obj.parent, on = this.running && dt !== 0, buzz = on ? Math.sin(this.phase) : 0, sway = on ? AMP * buzz : this.swing;
    // внутри: якорь, лезвия, выключатель, селектор
    const A = o.arm.obj.userData; A.sw.position.x = sway * K; A.L.forEach(l => { l.rotation.z = -sway / 29; }); if (live('carrier')) o.carrier.obj.userData.in.position.x = sway * K; const bl = o.blades.obj.userData, set = live('blades'); bl.row.visible = set; bl.list.forEach(x => { x.visible = !set; }); if (set) bl.row.position.x = sway * K;
    const y = mix(KNOB[0], KNOB[1], this.on); o.switch.obj.userData.slide.position.y = y * K; if (live('slide')) o.slide.obj.userData.in.position.y = y * K;
    const C = o.volt.obj.userData, a = -this.volt; C.cam.rotation.z = a; C.mark = at(-Math.cos(a) * 5.7, VOLT[1] - Math.sin(a) * 5.7, -15.6); this.coin = clamp((this.coin || 0) + (Math.abs(this.volt) > .012 ? dt : -dt) * 5, 0, 1); C.coin.visible = this.coin > .02; C.coin.position.z = (-14.2 - 16 * (1 - ease(this.coin))) * K; C.coin.scale.setScalar(ease(this.coin) || .01);
    const sp = o.spring.obj.userData.in, up = o.carrier.obj.parent === root && live('carrier') ? 0 : o.carrier.placed ? clamp(o.carrier.obj.userData.in.position.y / K, 0, 3.4) : 3.4; sp.scale.y = 1 + (up / 3.4) * .5;
    // лицо
    const F = this.f, near = this.want && this.at ? this.at.p : null, gaze = near ? [Math.atan2(near[0], near[2]) * 40, near[1]] : null, joy = this.joy > .5; F.eyes.forEach((g, i) => { const e = i ? 1 : -1, x = g.children[0]; x.visible = !joy; const dx = gaze ? clamp((gaze[0] - e * EYE[0]) * .05, -1.5, 1.5) : 0, dy = gaze ? clamp((gaze[1] - EYE[1]) * .04, -1.3, 1.3) : 0, k = 1 - Math.exp(-(dt || 0) * 12); x.position.x += (dx * K - x.position.x) * k; x.position.y += (dy * K - x.position.y) * k; const s = 1 + this.fear * .14; x.scale.set(s, s * (1 - .88 * this.shut), s); F.joys[i].children[0].visible = joy; }); F.mouth.children[0].scale.set(1 + this.joy * .25, mix(.38, 1.35, this.joy) - this.fear * .3, 1);
    F.flower.visible = this.bloom > .02; F.flower.scale.setScalar(Math.max(.01, this.bloom * (1 + .25 * Math.sin(this.bloom * PI)))); const Q = this.c.u;
    if (this.running) this.land = false; if (this.land) { this.lift = Math.max(0, this.lift - (dt || 0) * 2.7); if (!this.lift) { this.land = false; this.ring = 0; } }      // остановили — летит на место, оттуда и разбирается
    if (!this.lift) { if (this.moved) this.rest(); Q.near.value = 0; if (this.first || this.running) this.lift = .001; return; }
    if (!this.land) this.lift = Math.min(1, this.lift + (dt || 0) * .8); this.hold(root, dt, buzz, live); this.moved = true;
  }
  rest() {
    const o = this.p, live = id => o[id].placed && !o[id].loose; this.moved = false; this.pos.set(0, 0, 0); this.q.identity(); for (const id of TOOL) if (live(id)) { o[id].obj.position.set(0, 0, 0); o[id].obj.quaternion.identity(); o[id].obj.scale.setScalar(1); } if (live('cactus')) o.cactus.obj.position.set(...HOME.cactus); o.cord.obj.userData.bl.scale.setScalar(1); o.cord.obj.userData.bl.quaternion.identity(); if (live('cord')) plugIn(o.cord.obj, [1]); o.cord.obj.userData.bl.position.set(...at(...BLOCK));
  }
  // бритва висит перед зрителем: свободная — справа от горшка, в работе — сеткой к коже. Крутится только кактус
  hold(root, dt, buzz, live) {
    const W = this.view, o = this.p, can = this.can.set(...CAN); this.ring = clamp(this.ring + (this.demo ? 2.4 : this.land ? -2.7 : -1.2) * (dt || 0), 0, 1); if (root) { const m = root.matrixWorld.elements, E = V(m[2], 0, m[10]), Uy = V(m[1], 0, m[9]); if (E.lengthSq() < .05) E.copy(Uy).multiplyScalar(-Math.sign(m[6])); if (E.lengthSq() > 1e-4) { W.Eh.copy(E).normalize(); W.Rh.crossVectors(UP, W.Eh); }
      // витрина крутится вокруг середины полки, а он должен вертеться на месте: держим горшок слева, бритву справа
      if (this.ring > 0) { const s = m[6], c = Math.hypot(m[2], m[10]); can.lerp(V(0, 0, 0).addScaledVector(W.Rh, -m[12] / K - 46.5).addScaledVector(W.Eh, (s * m[13] - c * m[14]) / K - 30).setY(CAN[1]), ease(this.ring)); } }
    if (live('cactus')) o.cactus.obj.position.copy(can).multiplyScalar(K); const { Eh, Rh } = W, basis = (x, y, z) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)), t = this.clock;
    const wide_ = this.demo || this.first, sc = mix(1, .84, ease(this.lift)), bob = Math.sin(t * 1.3) * 1.2, P = can.clone().addScaledVector(Rh, wide_ ? 90 : 56).addScaledVector(Eh, wide_ ? 34 : 66).add(V(0, (wide_ ? 46 : 14) + bob, 0)), yaw = -.34, R = basis(Rh, UP, Eh).multiply(new T.Quaternion().setFromEuler(new T.Euler(.07, yaw, -.05 + Math.sin(t * .9) * .012)));
    if (this.want && this.at) {
      const c = this.at, N = V(...c.n), top = clamp(N.y, 0, 1), Nh = V(N.x, 0, N.z).multiplyScalar(.6).addScaledVector(Eh, .62).normalize(), A = mix(.66, 1.30, top ** 1.5), Y = UP.clone().multiplyScalar(Math.cos(A)).addScaledVector(Nh, -Math.sin(A)), Z = Nh.clone().multiplyScalar(Math.cos(A)).addScaledVector(UP, Math.sin(A)), X = V(0, 0, 0).crossVectors(Y, Z), roll = this.side0 * .34 - Rh.dot(N) * .1, q = basis(X, Y, Z).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, roll))), I = N.clone().negate().applyQuaternion(q.clone().invert()), f = clamp(Math.atan2(I.z, I.y), -1.7, 1.7), S = V(clamp(I.x * 24, -20, 20), ARCH[0] + (ARCH[2] + .6) * Math.cos(f), (ARCH[1] + .6) * Math.sin(f)), out = 1.6 + clamp(c.gap, 0, 30) * .4, tip = V(...c.p).addScaledVector(N, out).add(V(0, SOIL, 0)).add(can); S.multiplyScalar(sc);
      const h = ease(this.held); P.lerp(tip.sub(S.applyQuaternion(q)), h); R.slerp(q, h);
    }
    if (this.lift < 1) { const l = ease(this.lift); P.multiplyScalar(l); P.y += Math.sin(l * PI) * 10; R.copy(new T.Quaternion().slerp(R.clone(), l)); }
    const k = this.fresh && dt ? 1 - Math.exp(-dt * 26) : 1; this.fresh = true; this.goal ||= V(0, 0, 0); this.goal.copy(P).multiplyScalar(K); this.pos.lerp(this.goal, this.lift < 1 ? 1 : k); this.q.slerp(R, this.lift < 1 ? 1 : k); const inv = this.q.clone().invert(), p = this.pos.clone().addScaledVector(V(1, 0, 0).applyQuaternion(this.q), buzz * .12 * K);
    for (const id of TOOL) if (o[id].placed && !o[id].loose) { o[id].obj.position.copy(p); o[id].obj.quaternion.copy(this.q); o[id].obj.scale.setScalar(sc); }
    // шнур уходит к розетке справа; розетка стоит на полу и с кактусом не крутится
    const cord = o.cord.obj; if (o.cord.placed && !o.cord.loose) { const u = cord.userData, l = ease(this.lift), e = V(...BLOCK).lerp(can.clone().addScaledVector(Rh, wide_ ? 128 : 150).addScaledVector(Eh, wide_ ? -34 : 10), l).multiplyScalar(K); u.bl.quaternion.copy(inv); u.bl.scale.setScalar(1 / sc); u.bl.position.copy(e.clone().sub(p).applyQuaternion(inv)).divideScalar(sc); const b = e.add(V(0, 45 * K, 0)).sub(p).applyQuaternion(inv).divideScalar(K * sc); u.pl.position.y = 0; lead(cord, V(0, -26, 0), V(0, -1, 0), b, UP.clone().applyQuaternion(inv), 1 - .5 * l); }
    const Q = this.c.u; this.head.copy(V(...at(0, ARCH[0] + 2)).multiplyScalar(sc).applyQuaternion(this.q).add(this.pos)).divideScalar(K).sub(can); Q.head.value.set(this.head.x, this.head.y - SOIL, this.head.z); Q.near.value = this.held;
  }
}

export const shaver = {
  id: 'shaver', short: 'Shaver', still: true, words: { apart: 'The shaver will come apart into pieces.', go: 'Start Shaving', take: 'wood', heavy: 'wood' }, name: plain ? 'Foil Shaver' : 'Braun Shaver', about: 'A foil thinner than a hair', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['bodyS', 'innerS', 'steelS'], body: { c: at(0, 45, 0), w: 3.8, d: 2.4, low: 3 },
  sounds: 'cshell wood rail xcoil iron tight screw creak zopen zclose steel wtick sclick cdoor coin thin nswitch grub pulley ring xblades xfoil xsnap zcotton tcord glasstick glass bell wrong mtine xhum xcut xswitch xgrow'.split(' '), note: plain ? 'The armature trembles a hundred times a second' : 'Museums in Paris and Munich keep one like this',
  controls: [{ label: 'Grow back', act: s => s.grow() }, { label: 'Style', act: s => s.restyle() }, { label: 'See inside' }],
};
