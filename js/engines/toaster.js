// Хромированный тостер пятидесятых: бакелитовое дно, слюда с нихромовой лентой, каретка на стойке, электромагнит и пружина.
// Миллиметры: X вдоль прорезей (рычаг справа), Y вверх от стола, Z к зрителю. Прорези на z = ±21.
import * as T from '../../vendor/three.js';
import { cyl, lathe, brick, box, ext, tube, hole, rounded, spring, tubePath, poly, wire, inside, Build } from '../kit.js';
import { caps, loadCaps, matcap, paint, inked, texture } from '../materials.js';
import { hot, chrome, toastMat, sheet, breadShape, PRINTS, CRUMBS, heat } from './toaster-looks.js';

const PI = Math.PI, TAU = PI * 2, K = .026, V = (x, y, z) => new T.Vector3(x, y, z), XX = V(1, 0, 0), YY = V(0, 1, 0);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, at = (x, y, z = 0) => [x * K, y * K, z * K];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);
let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

/* ---------- размеры ---------- */
const W = 256, D = 160, R = 34, LOW = 32, TOP = 188, EX = 84, SLOT = 21, UP = 112, GO = 48, DOWN = UP - GO, TONG = 38, ROD = [98, 0], SPR = [98, -18], MAG = [96, 19], DIAL = [74, 0], CARD = 42;      // каретка ходит от UP до DOWN, язычок рычага выше неё на TONG
const FEET = [[-102, 50], [102, 50], [102, -50], [-102, -50]], UNDER = [[-66, 66], [66, 66], [66, -66], [-66, -66]], ZY = [0, -PI / 2, 0], XZ = [PI / 2, 0, 0];
const FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif', turnOf = l => (-135 + (l - 1) * 45) * PI / 180;

/* ---------- краски ---------- */
function looks(M) {
  if (M.chromeT) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .57, .6], ...o });
  Object.assign(M, {
    chromeT: chrome({ slots: true, wob: .012 }), trimT: chrome(), rimT: chrome({ slots: true }), innerT: hot(met('satin', [.16, .08, 30], { tint: [.62, .62, .66] }), 1.2),
    bakeT: paint(0x1a1413), plateT: hot(met('zinc', 0, { tint: [1.34, 1.22, 1.12] }), .55), deckT: met('zinc', 0, { tint: [1.3, 1.2, 1.1] }), rackT: hot(met('satin', [.12, .06, 30], { tint: [1.05, 1.05, 1.08] }), .9), wireT: hot(met('ground', 0), .9), micaT: hot(matcap('porcelain', { map: flakes(), shade: [.66, .64, .62] }), 1), ribT: hot(met('steel', 0, { tint: [1.05, 1, .95] }), 0, true),
    brassT: met('gilt', [.05, .03, 30], { tint: [1.25, 1.08, .8] }), copT: met('bronze', [.1, .3, 60], { tint: [1.12, .92, .8] }), coreT: met('oxide', [.1, .3, 70], { tint: [1.6, 1.5, 1.45] }), porT: matcap('porcelain', { tint: [1.02, 1.01, .98], shade: [.68, .69, .74] }), rodT: met('ground', [.05, .02, 40]), sprT: met('polish', 0), rubT: matcap('rubber', { shade: [.6, .6, .6] }), fibT: paint(0x7a2f1c, { lacquer: true }),
    clothT: matcap('porcelain', { map: cloth(), shade: [.62, .6, .6] }), sleeveT: matcap('porcelain', { tint: [1, .97, .88], shade: [.66, .65, .64] }), oakT: matcap('wood', { map: M.maple.map, lacquer: true, shade: [.56, .5, .46] }), badgeT: matcap('porcelain', { map: badge(), shade: [.66, .64, .66] }), scaleT: matcap('porcelain', { map: scale(), shade: [.7, .7, .74] }),
    toast0: toastMat(0), toast1: toastMat(1), seedT: matcap('porcelain', { tint: [1, .93, .74], shade: [.6, .56, .5] }),
    inkT: inked(1100, 700, (g, w, h) => { g.lineWidth = 6; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 30); g.stroke(); g.font = `800 92px ${FACE}`; g.fillText('CRUMB TRAY', w / 2, 130, w - 160); g.fillRect(90, 204, w - 180, 5); g.font = `600 60px ${FACE}`; g.fillText('220 V  ·  1100 W  ·  2 slices', w / 2, 290, w - 160); g.fillText('Unplug before opening.', w / 2, 400, w - 160); g.fillText('Yes, it needs emptying again.', w / 2, 500, w - 160); g.font = `700 50px ${FACE}`; g.fillText('OPEN HERE', w / 2, 628); }, [.16, .17, .2]),
  });
}
const flakes = () => { const t = mica(); t.repeat.set(1 / 104, 1 / 78); return t; };
const mica = () => texture(512, 384, (g, w, h) => { g.fillStyle = '#b8a88c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const x = rnd() * w, y = rnd() * h, r = 8 + rnd() ** 2 * 60, n = 5 + rnd() * 3 | 0, a = rnd() * 6; g.fillStyle = [`rgba(240,228,200,${.05 + rnd() * .12})`, `rgba(84,66,46,${.05 + rnd() * .1})`, `rgba(196,176,140,${.1 + rnd() * .16})`][i % 3]; g.beginPath(); for (let k = 0; k < n; k++) g.lineTo(x + Math.cos(a + k / n * TAU) * r * (.6 + rnd() * .5), y + Math.sin(a + k / n * TAU) * r * (.5 + rnd() * .4)); g.fill(); } });
// тканевая оплётка: чёрная с золотой и белой ниткой
const cloth = () => texture(256, 256, (g, w, h) => { g.fillStyle = '#1b1a1c'; g.fillRect(0, 0, w, h); for (let j = -1; j < 17; j++) for (let i = -1; i < 17; i++) { const up = (i + j) % 2, k = (i * 3 + j * 5 + 40) % 16; g.save(); g.translate(i * 16 + 8, j * 16 + 8); g.rotate(up ? .78 : -.78); g.fillStyle = k === 3 || k === 11 ? '#e3d2a4' : k === 7 ? '#b98a3c' : up ? '#2c2a2d' : '#222124'; g.beginPath(); g.ellipse(0, 0, 11, 5.6, 0, 0, TAU); g.fill(); g.restore(); } });
const badge = () => texture(384, 384, (g, w) => { const c = w / 2; g.fillStyle = '#8d1210'; g.fillRect(0, 0, w, w); const q = g.createRadialGradient(c - 50, c - 60, 10, c, c, c); q.addColorStop(0, 'rgba(255,120,90,.35)'); q.addColorStop(1, 'rgba(60,0,0,.35)'); g.fillStyle = q; g.fillRect(0, 0, w, w); g.strokeStyle = '#efe7d6'; g.lineWidth = 7; g.beginPath(); g.arc(c, c, 168, 0, TAU); g.stroke();
  g.fillStyle = '#f1ead9'; g.beginPath(); const n = 12; for (let i = 0; i < n; i++) { const a = i / n * TAU, s = TAU / n; [[-.32, 96], [-.2, 128], [.2, 128], [.32, 96]].forEach(([k, r], j) => g[i + j ? 'lineTo' : 'moveTo'](c + Math.cos(a + k * s) * r, c + Math.sin(a + k * s) * r)); } g.closePath(); g.arc(c, c, 62, 0, TAU, true); g.fill('evenodd'); g.fillStyle = '#f1ead9'; for (const x of [-24, 0, 24]) { g.beginPath(); g.moveTo(c + x - 5, c + 38); g.bezierCurveTo(c + x - 24, c + 8, c + x + 16, c - 4, c + x - 2, c - 38); g.bezierCurveTo(c + x + 26, c - 6, c + x - 10, c + 6, c + x + 7, c + 38); g.fill(); } }, { repeat: false });
const scale = () => texture(512, 512, (g, w) => { const c = w / 2; g.fillStyle = '#efe9da'; g.fillRect(0, 0, w, w); g.fillStyle = '#1a1614'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 62px ${FACE}`; for (let i = 1; i <= 7; i++) { const a = turnOf(i); g.fillText(String(i), c + Math.sin(a) * 200, c - Math.cos(a) * 200 + 4); } g.font = `700 32px ${FACE}`; g.fillText('DARK', c + 62, c + 226); g.fillText('LIGHT', c - 62, c + 226); }, { repeat: false });
const flat = (M, w, h, mat, p, r = [0, 0, 0], round) => { const o = new T.Mesh(round ? new T.CircleGeometry(w * K / 2, 56) : new T.PlaneGeometry(w * K, h * K), M[mat]); o.position.set(...p.map(q => q * K)); o.rotation.set(...r); o.userData.noGhost = o.userData.ink = true; o.receiveShadow = true; return o; };

/* ---------- кирпичики ---------- */
const arc = (cx, cy, r, a, b, n = 8) => [...Array(n + 1)].map((_, i) => { const t = (a + (b - a) * i / n) * PI / 180; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });
// Обечайка w × d со скруглёнными углами r по профилю [отступ внутрь, высота]; cut — окна в торцах { s: ±1, a, b, y0, y1 }: полоса z от a до b
function skin(w, d, r, prof, cut = []) {
  const fx = w / 2 - r, fz = d / 2 - r, zs = [...new Set([-fz, fz, ...cut.flatMap(c => [c.a, c.b])])].sort((a, b) => a - b), xs = [-1, -.5, 0, .5, 1].map(k => k * fx), n = 10, ring = [];
  const side = (list, f) => list.forEach(q => ring.push(f(q))), bend = (sx, sz, k) => { for (let i = 1; i < n; i++) { const t = (k + i / n) * PI / 2, c = Math.cos(t), s = Math.sin(t); ring.push(o => [sx * fx + c * Math.max(0, r - o), sz * fz + s * Math.max(0, r - o)]); } };
  side(zs, z => o => [w / 2 - o, z]); bend(1, 1, 0); side([...xs].reverse(), x => o => [x, d / 2 - o]); bend(-1, 1, 1); side([...zs].reverse(), z => o => [o - w / 2, z]); bend(-1, -1, 2); side(xs, x => o => [x, o - d / 2]); bend(1, -1, 3);
  const P = [], ix = [], m = ring.length; for (const [o, y] of prof) for (const f of ring) { const [x, z] = f(o); P.push(x, y, z); }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m, x = P[a * 3], z = (P[a * 3 + 2] + P[b * 3 + 2]) / 2, y = (prof[j][1] + prof[j + 1][1]) / 2; if (Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) > .01 && cut.some(c => c.s * x > fx + r - 4 && z > c.a && z < c.b && y > c.y0 && y < c.y1)) continue; ix.push(a, a + m, b, b, a + m, b + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); return T.toCreasedNormals(g, .55);
}
// Верх корпуса: чуть выпуклый лист с двумя прорезями; dir −1 — изнанка
function roof(x1, z1, y, dir) {
  const X = [-x1, -84, -64.2, -40, -14, 14, 40, 64.2, 84, x1], Z = [-z1, -40, -32.2, -21, -9.8, 0, 9.8, 21, 32.2, 40, z1], P = [], ix = [], n = X.length; for (const z of Z) for (const x of X) P.push(x, y + 2.4 * (1 - (x / x1) ** 2) ** 2 * (1 - (z / z1) ** 2) ** 2, z);
  for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < n - 1; i++) { const zc = Math.abs((Z[j] + Z[j + 1]) / 2), xc = Math.abs((X[i] + X[i + 1]) / 2); if (zc > 9.8 && zc < 32.2 && xc < 64.2) continue; const a = j * n + i, b = a + 1, c = a + n, d = c + 1; dir > 0 ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// выдавленная «линия скорости»: валик, сходящий на нет к концам; лежит на стенке z = 0, смотрит в +z
function streak(x0, x1, w, h) { const n = 40, m = 10, P = [], ix = []; for (let i = 0; i <= n; i++) { const u = i / n, k = Math.min(1, (u * (1 - u) * 4) ** .35 * 1.02), x = mix(x0, x1, u); for (let j = 0; j <= m; j++) { const a = j / m * PI; P.push(x, -Math.cos(a) * w * k, Math.sin(a) ** .9 * h * k); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
const holed = (s, ...h) => { s.holes.push(...h); return s; }, slotHole = (x, y0, y1, w) => rounded(x - w / 2, y0, x + w / 2, y1, Math.min(w / 2 - .01, 3), T.Path);
const frameOf = (w, h, r, t) => holed(rounded(-w / 2 - t, -h / 2 - t, w / 2 + t, h / 2 + t, r + t), rounded(-w / 2, -h / 2, w / 2, h / 2, r, T.Path));
const group = (...a) => { const g = new T.Group(); g.add(...a); return g; };

/* ---------- детали ---------- */
// торцевая стенка: s = 1 — со стороны рычага. Лапы наружу, внутри желобки под слюду
const endWall = s => M => {
  const q = B(), p = holed(rounded(-62, 26, 62, 172, 12), slotHole(SLOT, 56, 124, 16), slotHole(-SLOT, 56, 124, 16), ...[-52, 52].map(z => hole(z, 140, 5)), ...(s > 0 ? [hole(0, 74, 8)] : [hole(34, 74, 1.3), hole(-34, 74, 1.3)])); q.add(ext(p, 1.6, .3, 12), 'plateT', [s * (EX + .8), 0, 0], ZY);
  for (const z of [48, -48]) q.add(ext(holed(rounded(-12, -9, 12, 9, 3), hole(4, 0, 1.9)), 1.6, .3, 12), 'plateT', [s * (EX + 8), 26.8, z], [PI / 2, 0, s > 0 ? 0 : PI]);
  for (const z of [CARD, 0, -CARD]) { for (const d of [1.35, -1.35]) q.add(brick(6, 116, .9), 'plateT', [s * (EX - 3), 112, z + d]); q.add(brick(6, 1.4, 4), 'plateT', [s * (EX - 3), 49.3, z]); }
  if (s > 0) { q.add(ext(holed(rounded(EX, -26, 108, 9, 4), hole(...ROD, 2.7), hole(...SPR, 1.6)), 2, .3, 14), 'plateT', [0, 163, 0], XZ).add(brick(12, 9, 1.6), 'plateT', [EX + 6.4, 157.8, 8.2]); }
  return q.done(M);
};
// слюда с лентой: змейка от нижнего угла к верхнему; sides — с каких сторон намотана
const card = (sides, dir = 1) => {
  const q = B().add(ext(rounded(-79.6, 50, 79.6, 170, 2), 1, .1, 4), 'micaT'), n = 13, y = i => 60 + i * 8.4;
  for (const s of sides) { for (let i = 0; i < n; i++) { q.add(brick(146, 1.9, .34), 'ribT', [0, y(i), s * .72]); if (i < n - 1) q.add(brick(1.9, 8.4 + 1.9, .34), 'ribT', [(i % 2 ? -1 : 1) * 73, y(i) + 4.2, s * .72]); } q.add(box(9, 9, .8, .3), 'brassT', [-72, 165, s * .8]).add(cyl(2, 2, 1, 'z', 16), 'brassT', [-72, 165, s * 1.4]).add(box(8, 6, .8, .3), 'brassT', [70, 55, s * .8]).add(cyl(1.6, 1.6, 1, 'z', 14), 'brassT', [70, 55, s * 1.4]); }
  for (let i = 0; i < n; i++) for (const x of [-77.6, 77.6]) q.add(brick(2.6, 1.6, 1.1), 'dark', [x, y(i) + (x > 0 ? 0 : 4), 0]); return q;
};
// решётка, которая держит хлеб подальше от ленты: две стенки из проволоки вокруг прорези
const guard = M => {
  const q = B(), r = .85; for (const s of [1, -1]) { for (let i = 0; i < 9; i++) q.add(cyl(r, r, 118, 'y', 7), 'wireT', [-60 + i * 15, 113, s * 10]).add(cyl(r, r, 6, 'y', 7), 'wireT', [-60 + i * 15, 174.4, s * 10.9], [s * .32, 0, 0]); for (const y of [54.4, 172.9]) q.add(cyl(1, 1, y > 90 ? 172 : 160, 'x', 8), 'wireT', [0, y, s * 11]); }
  for (const x of [-86, 86]) q.add(cyl(1, 1, 22, 'z', 8), 'wireT', [x, 172.9, 0]).add(box(2.6, 6, 9, .5), 'plateT', [x * 1.004, 170.6, 0]); for (const x of [-80, 80]) q.add(cyl(1, 1, 22, 'z', 8), 'wireT', [x, 54.4, 0]); return q.done(M);
};
const shell = M => {
  const cut = [{ s: 1, a: -4.6, b: 4.6, y0: 97, y1: 154 }, { s: 1, a: -4.6, b: 4.6, y0: 69.4, y1: 78.6 }, { s: -1, a: -18, b: 18, y0: 65, y1: 83 }], ys = [40, 52, 65, 69.4, 78.6, 83, 97, 126], wall = i => [[i, LOW + 1.2], ...ys.map(y => [i, y]), ...arc(R, 154, R - i, 180, 90, 12)], q = B(), o = new T.Group();
  q.add(skin(W, D, R, [[1, LOW], [.3, LOW], [0, LOW + .4], ...wall(0).slice(1)], cut), 'chromeT').add(roof(W / 2 - R, D / 2 - R, TOP, 1), 'chromeT').add(skin(W, D, R, [...wall(1.2).reverse(), [1, LOW]], cut), 'innerT').add(roof(W / 2 - R, D / 2 - R, TOP - 1.2, -1), 'innerT');
  for (const z of [SLOT, -SLOT]) q.add(ext(frameOf(128, 22, 10, 5), 2.6, 1.1, 14), 'rimT', [0, TOP + 1.7, z], XZ).add(ext(frameOf(128, 22, 10, .8), 10, .1, 14), 'innerT', [0, TOP - 4, z], XZ);
  for (const s of [1, -1]) for (const [i, y] of [94, 104, 114].entries()) for (const e of [1, -1]) if (s > 0) q.add(streak(e * 24, e * (92 - i * 12), 2.1, 1.7), 'chromeT', [0, y, D / 2 - .05], [0, 0, 0], [1, 1, 1]); else if (e > 0) q.add(streak(-(92 - i * 12), 92 - i * 12, 2.1, 1.7), 'chromeT', [0, y, -D / 2 + .05], [0, PI, 0]);
  q.add(ext(frameOf(9.2, 57, 4.5, 2.6), 1.8, .7, 12), 'rimT', [W / 2 + .3, 125.5, 0], ZY).add(tube(4.4, 21, W / 2 - .2, W / 2 + 1, 'x', 64, .4), 'rimT', [0, DIAL[0], 0]).add(ext(frameOf(35, 17, 5, 2.6), 1.8, .7, 12), 'rimT', [-W / 2 - .3, 74, 0], ZY);
  q.add(lathe([[0, 80], [18.4, 80], [18.6, 80.6], [18.2, 82], [17, 82.4], [16, 82], [15.6, 81.4], [0, 81.4]], 'z', 64), 'rimT', [0, 104, 0]); for (const [x, z] of UNDER) q.add(ext(holed(rounded(-9, -10, 9, 13, 3), hole(0, 0, 2)), 1.8, .2, 12), 'innerT', [x, 37, z], [PI / 2, 0, z > 0 ? 0 : PI]);
  o.add(q.done(M), flat(M, 31.4, 0, 'badgeT', [0, 104, 81.75], [0, 0, 0], true), flat(M, 40.4, 0, 'scaleT', [W / 2 + 1.06, DIAL[0], 0], [0, PI / 2, 0], true)); return o;
};
const grip = (M, s) => {      // ручка: дуга с окном под пальцы и хромированными полосками
  const p = new T.Shape(); p.moveTo(-43, 0); p.lineTo(43, 0); p.lineTo(43, 11); p.bezierCurveTo(43, 20, 34, 24, 0, 25); p.bezierCurveTo(-34, 24, -43, 20, -43, 11); p.closePath(); const h = new T.Path(); h.moveTo(-28, 1.5); h.lineTo(-28, 10); h.quadraticCurveTo(-28, 15, 0, 15.6); h.quadraticCurveTo(28, 15, 28, 10); h.lineTo(28, 1.5); h.closePath(); p.holes.push(h);
  const q = B().add(ext(p, 15, 3, 24), 'bakeT', [0, 0, 0], XZ); for (const y of [-2.6, 0, 2.6]) q.add(tubePath([-32, -20, 0, 20, 32].map(x => [x, y, 24.65 - (x / 34) ** 4 * 2.3 - (x / 40) ** 2 * .9]), .62, 30, 6), 'trimT'); for (const x of [-36, 36]) q.add(tube(1.3, 3.5, 17, 21.2, 'z', 28, .4), 'trimT', [x, 0, 0]).add(cyl(1.4, 1.4, .3, 'z', 16), 'dark', [x, 0, 20]); const g = q.done(M); g.rotation.y = s * PI / 2; g.position.set(s * W / 2 * K, 44 * K, 0); return g;
};
const HAND = s => [1, -1].map(z => ({ p: at(s * (W / 2 + 21.2), 44, z * 36), d: [s, 0, 0], look: 'slim', s: .34, len: 2.4, view: s > 0 ? ENDV : ENDL }));
const MAKE = {
  base: M => {
    const q = B(), i = W / 2 + 3, o = D / 2 + 3; q.add(skin(i * 2, o * 2, R + 3, [[4, 9], [1.4, 9], [.4, 9.6], [0, 11], [0, 27], [.5, 29.6], [1.8, 31.4], [3, LOW], [4.4, LOW], [4.6, LOW + 2.6], [5, LOW + 3], [6.6, LOW + 3], [7, LOW + 2.6], [7, 22], [7, 12], [4, 9]]), 'bakeT');
    q.add(ext(holed(rounded(-i + 6, -o + 6, i - 6, o - 6, R - 3), rounded(-77, -53, 77, 53, 5, T.Path), ...FEET.map(([x, z]) => hole(x, z, 2.4)), ...UNDER.map(([x, z]) => hole(x, z, 2.2)), hole(...ROD, 2.5)), 4, .3, 12), 'bakeT', [0, 24, 0], XZ);
    for (const [x, z] of FEET) q.add(tube(2.4, 11, 9, 22.4, 'y', 32, .8), 'bakeT', [x, 0, z]); for (const [x, z] of UNDER) q.add(tube(2.2, 7, 14, 22.4, 'y', 28, .6), 'bakeT', [x, 0, z]).add(tube(2.2, 6, 25.6, 36, 'y', 28, .5), 'bakeT', [x, 0, z]); q.add(tube(2.5, 6, 18, 22.4, 'y', 28, .5), 'bakeT', [ROD[0], 0, ROD[1]]);
    for (const [x, z] of [[MAG[0], MAG[1] - 12.6], [MAG[0], MAG[1] + 12.6], [116, 16.5], [116, -16.5]]) q.add(cyl(4, 4.4, 8, 'y', 24), 'bakeT', [x, 18.6, z]); for (const x of [-60, 60]) q.add(box(8, 5, 5, 1), 'bakeT', [x, 19.6, -58]); return q.done(M);
  },
  feet: M => { const o = new T.Group(), list = o.userData.list = FEET.map(([x, z]) => { const f = B().add(lathe([[0, 0], [8, 0], [9.4, .8], [10, 3], [9, 9], [0, 9]], 'y', 40), 'rubT').add(cyl(2.2, 2.2, 13, 'y', 16), 'rodT', [0, 15, 0]).add(tube(2.4, 5, -.1, .4, 'y', 24, .1), 'dark').done(M); f.position.set(...at(x, 0, z)); return f; }); o.add(...list); return o; },
  tray: M => { const q = B(), z0 = 54; q.add(ext(rounded(-75.4, 3, 75.4, 105.6, 4), 1, .2, 8), 'deckT', [0, -.4, 0], XZ); for (const x of [-75, 75]) q.add(brick(.8, 4, 98), 'deckT', [x, 1.8, 54]); q.add(brick(150, 4, .8), 'deckT', [0, 1.8, 104.8]).add(ext(poly([[-14, 104], [14, 104], [11, 111], [-11, 111]]), 1, .2), 'deckT', [0, -.4, 0], XZ).add(cyl(1.6, 1.6, 108, 'x', 14), 'deckT', [0, 0, 0]).add(brick(108, .8, 5), 'deckT', [0, -.6, 2.6]); for (let i = 0; i < 5; i++) q.add(streak(-60 + i, 60 - i, 1.2, .7), 'deckT', [0, -.9, 14 + i * 3.4], [PI / 2, 0, 0]); const o = q.done(M); o.add(flat(M, 92, 58, 'inkT', [0, -1.02, 66], [PI / 2, 0, 0])); o.position.set(0, 20.4 * K, -z0 * K); return group(o); },
  endL: endWall(-1), endR: endWall(1),
  magnet: M => { const [x, z] = MAG, q = B().add(ext(holed(rounded(-7, -17, 7, 17, 2.5), hole(0, -12.6, 1.4), hole(0, 12.6, 1.4)), 1.8, .3, 12), 'plateT', [x, 26.9, z], XZ).add(box(12, 2.6, 13, .5), 'coreT', [x, 29, z]).add(box(2.6, 22.6, 13, .5), 'coreT', [x - 5.4, 39.4, z]).add(cyl(3.4, 3.4, 23, 'y', 28), 'coreT', [x + 2, 39.4, z]).add(tube(3.5, 8, 31, 32.6, 'y', 32, .3), 'fibT', [x + 2, 0, z]).add(tube(3.5, 8, 45.4, 47, 'y', 32, .3), 'fibT', [x + 2, 0, z]); for (let i = 0; i < 11; i++) q.add(new T.TorusGeometry(6.7, .62, 8, 40).rotateX(PI / 2), 'copT', [x + 2, 33.2 + i * 1.17, z]); return q.done(M); },
  outer: M => { const o = new T.Group(), list = o.userData.list = [1, -1].map(s => { const c = card([-s]).done(M); c.position.z = s * CARD * K; return c; }); o.add(...list); return o; },
  mid: M => card([1, -1]).done(M),
  guards: M => { const o = new T.Group(), list = o.userData.list = [1, -1].map(s => { const c = guard(M); c.position.z = s * SLOT * K; return c; }); o.add(...list); return o; },
  carriage: M => {
    const q = B(); for (const s of [1, -1]) { const p = rounded(-88, -6, 91, 6, 2); for (let i = 0; i < 9; i++) p.holes.push(rounded(-79 + i * 18, -3, -67 + i * 18, 3, 2.9, T.Path)); q.add(ext(p, 1.6, .3, 10), 'rackT', [0, -.8, s * SLOT], XZ); for (let i = 0; i < 10; i++) for (const d of [1, -1]) q.add(ext(poly([[-2.6, 0], [2.6, 0], [0, 6.4]]), .8, .1), 'rackT', [-82 + i * 18, -.6, s * SLOT + d * 5.2], [d * -.12, 0, 0]); }
    q.add(ext(holed(rounded(-29, -9, 29, 7, 4), hole(-24, -4, 1.6), hole(24, -4, 1.6)), 2, .3, 12), 'plateT', [90.4, 0, 0], ZY).add(tube(2.65, 5.6, -8, 44, 'y', 36, .4), 'brassT', [ROD[0], 0, 0]).add(box(9, 10, 9, 1), 'plateT', [94.6, -1.6, 0]).add(box(6, 9, 9, 1), 'plateT', [94, 30, 0]).add(brick(2, 24, 8), 'plateT', [91.4, 18, 0]);
    q.add(box(24, 6, 7, 1), 'plateT', [111, TONG, 0]).add(cyl(1.3, 1.3, 7.4, 'z', 14), 'dark', [117, TONG, 0]).add(box(12, 3.6, 13, .6), 'coreT', [MAG[0] + 1, -10.6, MAG[1]]).add(box(4, 5, 9, .5), 'plateT', [91.6, -7, MAG[1]]).add(ext(holed(rounded(-5, -4, 8, 4, 2), hole(4, 0, 1.6)), 1.6, .3, 12), 'plateT', [SPR[0] - 4, -2, SPR[1]], XZ); return q.done(M);
  },
  rod: M => B().add(cyl(2.35, 2.35, 144, 'y', 28), 'rodT', [ROD[0], 92, 0]).add(lathe([[0, 163.9], [4.6, 163.9], [5, 164.4], [4.8, 167], [3.4, 168.6], [0, 169]], 'y', 32), 'rodT', [ROD[0], 0, 0]).done(M),
  coil: M => { const [x, z] = SPR, o = new T.Group(), h = (y, k) => tubePath([[0, y, 0], [2.4, y + k * 1.4, 0], [2.6, y + k * 4, 0], [0, y + k * 6.2, 0], [-2.2, y + k * 4.4, 0]], .62, 20, 6); o.add(B().add(h(155.6, 1.35), 'sprT', [x, 0, z]).done(M)); const c = o.userData.coil = B().add(spring(4, 1, 17, .62), 'sprT', [0, 0, 0], [0, 0, -PI / 2]).done(M), e = o.userData.end = B().add(h(0, -1.2), 'sprT').done(M); for (const q of [c, e]) { q.position.set(x * K, 156 * K, z * K); o.add(q); } pull(o, 0); return o; },
  dial: M => {
    const x = 108, o = new T.Group(), s = new T.Shape(); s.moveTo(-19, 0); s.lineTo(19, 0); s.lineTo(19, 48); s.absarc(0, 48, 19, 0, PI, false); s.closePath(); const q = B().add(ext(s, 1.6, .3, 24), 'plateT', [x, 26, 0], ZY).add(ext(holed(rounded(x, -22, 120, 22, 3), hole(116, -16.5, 1.4), hole(116, 16.5, 1.4)), 1.6, .3, 12), 'plateT', [0, 26.8, 0], XZ).add(tube(2.4, 5, x - 3.6, x + 2.4, 'x', 28, .3), 'brassT', [0, DIAL[0], 0]);
    q.add(brick(1, 32, 9), 'brassT', [114.4, 43, 0]).add(brick(1, 32, 9), 'copT', [115.4, 43, 0]).add(cyl(2.2, 2.2, 8, 'z', 20), 'porT', [114.4, 59.8, 0]).add(box(8, 5, 12, 1), 'fibT', [116, 30, 0]).add(box(5, 9, 9, .8), 'fibT', [119.6, 40, 0]).add(cyl(1.5, 1.5, 2, 'x', 14), 'brassT', [116.6, 41, 0]); o.add(q.done(M), flat(M, 37.4, 0, 'scaleT', [x + .95, DIAL[0], 0], [0, PI / 2, 0], true));
    const c = new T.Shape(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = 8.4 + 3.6 * i / 60; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(r, 0); } c.closePath(); const cam = o.userData.cam = B().add(ext(c, 2.6, .3, 12), 'brassT', [4.6, 0, 0], [0, PI / 2, .6]).add(cyl(2.3, 2.3, 19, 'x', 24), 'rodT', [4.6, 0, 0]).add(cyl(3.8, 3.8, 3, 'x', 6), 'brassT', [7, 0, 0]).add(cyl(1, 1, .5, 'x', 16), 'mark', [6, 6.4, 0]).done(M); cam.position.set(x * K, DIAL[0] * K, 0); o.add(cam); return o;
  },
  inlet: M => {
    const q = B().add(ext(rounded(-23, 63, 23, 85, 3), 17, .8, 14), 'porT', [-EX - 10.2, 0, 0], ZY).add(ext(holed(rounded(-41, 66.5, 41, 81.5, 7), hole(-34, 74, 1.5), hole(34, 74, 1.5)), 5.6, .8, 14), 'porT', [-EX - 4.5, 0, 0], ZY).add(ext(frameOf(24, 12, 5, 2.4), 3.6, .8, 14), 'porT', [-EX - 20, 74, 0], ZY); for (const z of [7, -7]) q.add(lathe([[0, 122], [1.8, 122], [2.5, 121], [2.5, 100], [0, 100]], 'x', 24), 'trimT', [0, 74, z], [0, PI, 0]); for (const z of [-12, 0, 12]) q.add(box(7, 2, 7, .4), 'brassT', [-EX - 10, 85.4, z]).add(cyl(2, 2, 1.4, 'y', 16), 'brassT', [-EX - 10, 87, z]);
    const o = q.done(M), W1 = (m, r, ...p) => { const w = wire(M, m, p.map(a => at(...a)), r * K); o.add(w); return w; }; o.userData.wires = [...[[12, CARD - 1.4], [0, 1.4], [-12, -CARD + 1.4]].map(([a, b], i) => W1('sleeveT', 1.7, [-94, 87.6, a], [-97, 104, a * 1.1], [-99, 140, b * .8], [-96, 170, b * .96], [-86, 179.4, b], [-76, 176, b], [-72, 167, b])), W1('sleeveT', 1.5, [-94, 87.6, -13], [-104, 80, -26], [-106, 50, -40], [-98, 31, -64], [-60, 29.4, -64], [0, 29.4, -63.4], [70, 29.4, -63.6], [106, 30, -44], [113, 32, -24], [116, 34, -7])]; return o;
  },
  shell,
  grips: M => { const o = new T.Group(), l = o.userData.list = [grip(M, 1), grip(M, -1)]; o.add(...l); return o; },
  knobs: M => {
    const o = new T.Group(), a = B().add(box(17, 13, 34, 4.4), 'bakeT', [142, 0, 0]).add(box(14, 4.4, 7.4, .8), 'bakeT', [128.6, 0, 0]).add(box(6, 9, 11, 2), 'bakeT', [133.6, 0, 0]); for (const z of [-9, -4.5, 0, 4.5, 9]) a.add(box(17.5, 13.5, .9, .4), 'trimT', [142, 0, z]); const lev = a.done(M);
    const s = new T.Shape(); for (let i = 0; i <= 96; i++) { const t = i / 96 * TAU, r = 11.4 - .8 * Math.abs(Math.sin(t * 8)); i ? s.lineTo(Math.cos(t) * r, Math.sin(t) * r) : s.moveTo(r, 0); } const b = B().add(ext(s, 12, 1.4, 8), 'bakeT', [136.6, 0, 0], ZY).add(cyl(3.3, 3.3, 13, 'x', 24), 'bakeT', [126.6, 0, 0]).add(tube(0, 7, 142.4, 143, 'x', 40, .3), 'trimT').add(box(.8, 5, 1.8, .3), 'porT', [142.5, 8.6, 0]).add(box(9, 1.2, 1.8, .3), 'porT', [138, 11, 0]).done(M); lev.position.y = (UP + TONG) * K; b.position.y = DIAL[0] * K; o.userData.list = [lev, b]; o.add(lev, b); return o;
  },
  cord: M => {      // колодка надевается на штыри тостера, вилка — в розетку на деревянной подставке позади
    const o = new T.Group(), a = B().add(ext(rounded(-15.4, -6.8, 15.4, 6.8, 4), 11, .6, 12), 'bakeT', [-W / 2 + 5, 0, 0], ZY).add(ext(rounded(-20, -12, 20, 12, 7), 9, 2, 16), 'bakeT', [-W / 2 - 5.6, 0, 0], ZY).add(ext(rounded(-17, -10, 17, 10, 7), 19, 3, 16), 'bakeT', [-W / 2 - 18, 0, 0], ZY).add(lathe([[0, 26], [8.6, 26], [8, 30], [5.6, 34], [5, 40], [4.6, 41], [0, 41]], 'x', 32), 'bakeT', [-W / 2, 0, 0], [0, PI, 0]); for (let i = 0; i < 4; i++) a.add(tube(4, 5.6, 34 + i * 1.8, 35 + i * 1.8, 'x', 28, .3), 'bakeT', [-W / 2, 0, 0], [0, PI, 0]); for (const z of [12.4, -12.4]) a.add(cyl(2.4, 2.4, .6, 'y', 18), 'trimT', [-W / 2 - 18, 10, z]).add(brick(3.8, .3, .7), 'dark', [-W / 2 - 18, 10.25, z]);
    const p = B().add(lathe([[0, 40], [15, 40], [16, 41], [16.4, 52], [14, 58], [8, 62], [6, 68], [5.2, 74], [0, 74]], 'y', 44), 'bakeT'); for (const s of [1, -1]) p.add(cyl(2.3, 2.3, 16, 'y', 18), 'brassT', [s * 9.5, 33, 0]); for (let i = 0; i < 12; i++) p.add(box(1.6, 9, 3, .6), 'bakeT', [Math.cos(i * PI / 6) * 16, 46.6, Math.sin(i * PI / 6) * 16], [0, -i * PI / 6, 0]);
    const plugA = a.done(M), plugB = p.done(M); plugA.position.y = 74 * K; plugB.position.set(SOCK[0] * K, 0, SOCK[1] * K); const q = B().add(lathe([[0, 0], [41, 0], [43, 1.6], [43, 8], [41, 11], [38, 12.4], [0, 12.4]], 'y', 64), 'maple', [SOCK[0], 0, SOCK[1]]).add(lathe([[0, 12.4], [31, 12.4], [31.6, 13.4], [30, 22], [26, 28], [20, 30.4], [19, 30.4], [18.6, 29.6], [18.4, 26], [0, 26]], 'y', 56), 'porT', [SOCK[0], 0, SOCK[1]]); for (const s of [1, -1]) q.add(cyl(2.7, 2.7, .3, 'y', 18), 'dark', [SOCK[0] + s * 9.5, 26.1, SOCK[1]]).add(cyl(2.6, 2.6, 1, 'y', 18), 'brassT', [SOCK[0], 12.8, SOCK[1] + s * 36]);
    const c = tubePath([[SOCK[0], 64, SOCK[1]], [SOCK[0], 82, SOCK[1]], [SOCK[0] - 12, 98, SOCK[1] + 2], [SOCK[0] - 38, 88, SOCK[1] + 8], [SOCK[0] - 52, 44, SOCK[1] + 10], [SOCK[0] - 66, 10, SOCK[1] + 8], [SOCK[0] - 100, 3.6, SOCK[1] - 2], [-130, 3.6, -118], [-176, 3.6, -84], [-206, 5, -40], [-208, 26, -10], [-192, 62, 0], [-174, 74, 0], [-160, 74, 0]], 3.4, 220, 12), uv = c.attributes.uv.array; for (let i = 0; i < uv.length; i += 2) { uv[i] *= 26; uv[i + 1] *= 1; } q.add(c, 'clothT'); o.add(q.done(M), plugA, plugB); o.userData.plugs = [plugA, plugB]; return o;
  },
  bread: M => { const o = new T.Group(), list = o.userData.list = [0, 1].map(i => { const g = new T.Group(); g.position.set(0, (UP + .2) * K, (i ? -1 : 1) * SLOT * K); const kinds = g.userData.kinds = breadShape(i, M, K); g.add(...kinds); kinds.forEach((k, j) => { k.visible = !j; if (j) k.traverse(m => { m.userData.noBox = m.userData.noGhost = true; }); }); return g; }); o.add(...list); const x = o.userData.fx = sheet(K); o.add(...Object.values(x)); return o; },
};
const SOCK = [36, -136];
// пружина каретки: растянута на s мм ниже крючка
function pull(o, s) {
  const { coil, end } = o.userData, l = 36 + s, g = coil.children[0].geometry, y = g.attributes.position, n = y.count; if (coil.userData.l === l) return; coil.userData.l = l; end.position.y = (156 - l) * K;
  const f = coil.userData.off ||= Float32Array.from({ length: n }, (_, i) => y.getY(i) + Math.floor(i / 7) / (n / 7 - 1) * K); for (let i = 0; i < n; i++) y.setY(i, f[i] - Math.floor(i / 7) / (n / 7 - 1) * l * K); y.needsUpdate = true; g.boundingSphere = null; g.boundingBox = null;      // толщина проволоки при растяжении не меняется
}
const HOOKED = 156 - (UP - 2) - 7 - 36, swing = (o, k) => { o.children[0].rotation.x = 1.25 * (1 - k); }, plugs = (o, k) => { const [a, b] = o.userData.plugs; a.position.x = -(1 - k[0]) * 14 * K; b.position.y = (1 - k[1]) * 13 * K; }, push = (o, k) => o.userData.list.forEach((g, i) => { g.position.x = (1 - k[i]) * 7 * K; }), hang = (o, k) => o.userData.list.forEach((g, i) => { g.position.y = (1 - (k[i] ?? 1)) * 4 * K; });

const HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, [0, 0, 0]])); HOME.carriage = at(0, UP, 0);

/* ---------- порядок сборки ---------- */
const v = (az, el, r, x = 0, y = 0, z = 0, h = 1) => ({ az, el, r, h, t: at(x, y, z) }), U = [0, 1, 0], DN = [0, -1, 0], XP = [1, 0, 0], XN = [-1, 0, 0];
const BELOW = v(-24, -48, 4.6, 0, 16, 0, .9), INTO = v(-34, 34, 4.6, 0, 110, 0, 1), RIGHT = v(-62, 30, 2.6, 96, 70, 0, 1.1), ENDV = v(-70, 14, 3, 128, 80, 0, 1.1), ENDL = v(70, 14, 3, -128, 80, 0, 1.1), PLAY = v(-36, 20, 5.5, 4, 168, 0, 1.28);
const LEVEL = {
  overview: v(-36, 20, 5, -6, 112, -10, .95), title: v(-36, 20, 5, -6, 112, -10, .95), play: PLAY, idle: 'Two slices and a loud pop', wonTitle: 'It toasts!', wonWait: 4.2, won: ['It glows!', 'Toast in a few seconds'], service: [],
  trays: [['base', 'feet', 'tray'], ['endL', 'endR', 'magnet'], ['outer', 'mid', 'guards'], ['carriage', 'rod', 'coil'], ['dial', 'inlet', 'shell'], ['grips', 'knobs'], ['cord', 'bread']],
  start: { touch: true, task: 'Press the lever down', tip: 'All the way, until it clicks', view: v(-44, 18, 5.2, 10, 118, 0, 1), hub: at(144, UP + TONG, 0), axis: XP, dial: at(144, UP + TONG, 0), r: 1.6 },
  parts: {
    base: { name: 'Bakelite base', task: 'Start with the black base', tip: 'Bakelite, the first synthetic plastic', first: 'base', snd: 'cshell', take: 'wood', heavy: true, needs: [], ins: [0, 1.8, 0], show: [.2, .5, 0], view: v(-32, 32, 4.7, 0, 22, 0, .9) },
    feet: { name: 'Rubber feet', task: 'Turn it over for the feet', tip: 'Four of them, all screwed by hand', first: 'feet', snd: 'rail', take: 'pulley', needs: ['base'], ins: [0, -1.4, 0], show: [2.4, .4, 0], view: BELOW, each: o => o.userData.list.map((f, i) => ({ o: f, d: DN, len: 1.1, p: at(FEET[i][0], 3, FEET[i][1]) })), twist: { each: true, d: DN, travel: .3, turns: 3, time: 1.15, task: 'Screw in the rubber feet' } },
    tray: { name: 'Crumb tray', task: 'Hang the crumb tray', tip: 'Half the toast ends up here', first: 'crumb tray', snd: 'thin', take: 'thin', needs: ['base'], ins: [0, -1.7, 0], show: [2.2, .4, 0], view: v(-24, -44, 4.6, 0, 6, 0, .95), fit: o => swing(o, 0), fitted: o => swing(o, 1), press: { points: [{ p: at(0, 19, 52), d: DN }], task: 'Swing it shut', tip: 'Press and hold until it snaps', time: .9, snd: 'cdoor', move: (o, k) => swing(o, k[0]) } },
    endL: { name: 'End plate', task: 'Stand up the first end plate', first: 'left end plate', snd: 'thin', take: 'thin', needs: ['base', 'feet'], ins: [0, 1.9, 0], show: [.2, .9, 0], view: v(38, 28, 4.2, -50, 80, 0, 1), bolts: [48, -48].map(z => ({ p: at(-EX - 12, 27.6, z), d: U, s: .42, look: 'slim', len: .6, view: v(52, 34, 3, -88, 50, 0, 1) })) },
    endR: { name: 'End plate', task: 'Now the one with the slits', tip: 'The bread racks will slide through', first: 'right end plate', snd: 'thin', take: 'thin', needs: ['base', 'feet'], ins: [0, 1.9, 0], show: [.2, -.9, 0], view: v(-38, 28, 4.2, 50, 80, 0, 1), bolts: [48, -48].map(z => ({ p: at(EX + 12, 27.6, z), d: U, s: .42, look: 'slim', len: .6, view: v(-52, 34, 3, 88, 50, 0, 1) })) },
    magnet: { name: 'Electromagnet', task: 'Fit the little magnet', tip: 'It will hold the bread down', first: 'magnet', snd: 'steel', take: 'steel', needs: ['endR'], ins: [0, 1.6, 0], show: [.4, -.9, 0], view: v(-64, 36, 2.5, 98, 56, 10, .9), bolts: [-12.6, 12.6].map(z => ({ p: at(MAG[0], 27.8, MAG[1] + z), d: U, s: .3, look: 'slot', len: .7 })) },
    outer: { name: 'Two outer heaters', task: 'Slide in the outer heaters', tip: 'Mica breaks like a biscuit, go slow', first: 'outer heaters', snd: 'rail', take: 'glass', needs: ['endL', 'endR'], ins: [0, 3.4, 0], rail: 3.4, slow: 1, detents: { at: [.5, .8], snd: 'rail' }, show: [.15, .4, 0], view: INTO, each: o => o.userData.list.map(c => ({ o: c, d: U, len: 3.4 })) },
    mid: { name: 'Middle heater', task: 'Now the middle one', tip: 'Early toasters did one side at a time', first: 'middle heater', snd: 'rail', take: 'glass', needs: ['outer'], ins: [0, 3.2, 0], rail: 3.2, slow: 1, show: [.15, .4, 0], view: INTO, rock: { axis: [0, 0, 1], d: U, a: .035, travel: .5, n: 5, tick: 'rail', snd: 'glasstick', task: 'Wiggle it down the grooves' } },
    guards: { name: 'Wire guards', task: 'Lower in the wire guards', tip: 'They keep the bread off the hot wire', first: 'wire guards', snd: 'wtick', take: 'ring', needs: ['mid'], ins: [0, 3.4, 0], rail: 3.4, show: [.2, .5, 0], view: INTO, each: o => o.userData.list.map((c, i) => ({ o: c, d: U, len: 3.4 })), fit: o => hang(o, [0, 0]), fitted: o => hang(o, [1, 1]), press: { points: [SLOT, -SLOT].map(z => ({ p: at(0, 176, z), d: U })), task: 'Press both down onto the plates', time: .3, snd: 'zopen', move: hang } },
    carriage: { name: 'Bread carriage', task: 'Slide the racks through the slits', tip: 'Two racks, one for each slice', first: 'carriage', snd: 'zclose', take: 'thin', needs: ['guards', 'magnet'], ins: [4.9, 0, 0], rail: 4.9, slow: 1, show: [.3, .5, 0], view: v(-40, 26, 5.6, 40, 100, 0, .9) },
    rod: { name: 'Guide rod', task: 'Drop the rod through the sleeve', tip: 'The carriage rides up and down on it', first: 'guide rod', snd: 'rail', take: 'steel', needs: ['carriage'], ins: [0, 3.9, 0], rail: 3.9, slow: 1, show: [.2, 0, .4], view: v(-58, 22, 3.6, 92, 130, 0, 1.2), tap: { d: U, travel: .3, points: [at(ROD[0], 169, 0)], size: .36, task: 'Tap the rod home', snd: 'tap', end: 'wtight', view: v(-58, 26, 2.8, 92, 130, 0, 1.1) } },
    coil: { name: 'Lift spring', task: 'Hang the spring on its hook', tip: 'This one does the popping', first: 'spring', snd: 'zclose', take: 'ring', needs: ['rod'], ins: [1.5, 0, 0], show: [.2, .4, .3], view: v(-100, 14, 2.4, 98, 128, -8, 1.15), fit: o => pull(o, -10), fitted: o => pull(o, HOOKED), press: { points: [{ p: at(SPR[0] + 4, UP - 2, SPR[1]), d: XP }], task: 'Stretch it down to the carriage', tip: 'Press and hold', time: 1.3, snd: 'tspring', move: (o, k) => pull(o, mix(-10, HOOKED + 3 * Math.sin(k[0] * PI), k[0])) }, then: (s, tween) => { s.b.sound('tlever', .5, 1.2); return tween(1.1, k => { s.lev = Math.sin(k * PI) ** 2 * .5 * (1 - k * .4); }); } },
    dial: { name: 'Browning control', task: 'Fit the browning control', tip: 'A cam pushes on a strip that bends', first: 'browning control', snd: 'steel', take: 'steel', needs: ['coil'], ins: [.7, 1.7, 0], show: [.2, -.9, 0], view: v(-70, 26, 3, 104, 84, 0, 1.05), bolts: [16.5, -16.5].map(z => ({ p: at(116, 27.6, z), d: U, s: .3, look: 'slot', len: .7 })), align: { axis: XP, off: -2.6, key: 'camOff', hub: at(114, DIAL[0], 0), reach: 1.6, guide: [0, 0, .62], teeth: 36, tick: 'wtick', snd: 'cdoor', task: 'Turn the cam to number 3', view: v(-84, 12, 1.5, 112, 78, 0, 1.05), marks: [['dial'], ['dial', at(109.4, DIAL[0] + Math.cos(turnOf(3)) * 14.4, -Math.sin(turnOf(3)) * 14.4)]] } },
    inlet: { name: 'Terminal block', task: 'Fit the terminal block', tip: 'Porcelain, it does not mind the heat', first: 'terminal block', snd: 'glasstick', take: 'glass', needs: ['mid', 'endL'], ins: [-1.7, 0, 0], show: [.2, .9, 0], view: v(64, 22, 3.3, -86, 100, 0, 1.1), after: v(58, 34, 4.2, -60, 110, 0, 1), bolts: [34, -34].map(z => ({ p: at(-EX - 7.3, 74, z), d: XN, s: .32, look: 'slot', len: 1, view: v(70, 14, 2.2, -92, 74, 0, 1) })) },
    shell: { name: 'Chrome shell', task: 'Lower the chrome shell over it', tip: 'Slowly, and no fingerprints', first: 'chrome shell', snd: 'tshell', take: 'thin', heavy: true, needs: ['dial', 'inlet', 'tray'], ins: [0, 4.9, 0], rail: 4.9, slow: 1, show: [.2, -.6, 0], view: v(-36, 20, 5, 0, 142, 0, 1.05), bolts: UNDER.map(([x, z]) => ({ p: at(x, 14, z), d: DN, s: .42, look: 'slim', len: 1.6, view: v(-24, -46, 4.7, 0, 20, 0, .9) })) },
    grips: { name: 'Two handles', task: 'Put a handle on each end', tip: 'The only parts that stay cool', first: 'handles', snd: 'cshell', take: 'wood', needs: ['shell'], ins: [0, 1.6, 0], show: [.3, .5, 0], view: v(-32, 18, 5.4, 0, 90, 0, .9), each: o => o.userData.list.map((g, i) => ({ o: g, d: i ? XN : XP, len: 1.4 })), bolts: [] },
    knobs: { name: 'Lever and dial knobs', task: 'Offer up the two black knobs', tip: 'One for up and down, one for dark', first: 'knobs', snd: 'rail', take: 'wood', needs: ['shell'], ins: [1.7, 0, 0], show: [.2, -.7, 0], view: v(-58, 16, 2.8, 118, 108, 0, 1.15), fit: o => push(o, [0, 0]), fitted: o => push(o, [1, 1]), press: { points: [{ p: at(151, UP + TONG, 0), d: XP }, { p: at(143, DIAL[0], 0), d: XP }], task: 'Push both knobs on', time: .35, snd: 'ckey', move: push } },
    cord: { name: 'Power cord', task: 'Bring in the cloth cord', tip: 'Cotton braid, like grandma had', first: 'power cord', snd: 'zcotton', take: 'zcotton', needs: ['shell'], ins: [-1.4, .5, -2.2], show: [.6, 2.5, 0], view: v(142, 26, 5.6, -40, 70, -50, .95), fit: o => plugs(o, [0, 0]), fitted: o => plugs(o, [1, 1]), press: { points: [{ p: at(-W / 2 - 30, 74, 0), d: XN, view: v(112, 22, 3.4, -140, 60, -20, 1) }, { p: at(SOCK[0], 70, SOCK[1]), d: U, view: v(150, 30, 3.4, 10, 50, -110, 1) }], task: 'Push both plugs home', tip: 'First the toaster, then the wall', time: .7, snd: 'tcord', move: plugs } },
    bread: { name: 'Two slices of bread', task: 'Drop in two slices', tip: 'Something is pressed into the crumb', first: 'bread', snd: 'tbread', take: 'zcotton', needs: ['cord', 'knobs', 'grips'], ins: [0, 2.6, 0], rail: 2.6, show: [.2, .5, 0], view: v(-34, 24, 5.4, 0, 150, 0, 1.12), each: o => o.userData.list.map((g, i) => ({ o: g, d: U, len: 2.4 + i * .5 })) },
  },
};
LEVEL.parts.grips.bolts = [...HAND(1), ...HAND(-1)];
LEVEL.order = LEVEL.trays.flat();

/* ---------- работа ---------- */
const MENU = [{ kind: 0, print: [0, 1], name: 'Bread' }, { kind: 1, name: 'Waffles' }, { kind: 2, name: 'Bagel' }, { kind: 0, print: [2, 3], name: 'Bread' }, { kind: 0, print: [4, 5], name: 'Bread' }];
const DONE = [0, .16, .28, .43, .57, .74, .97, 1.32], TONE = [[.05, 'Fresh'], [.2, 'Barely warm'], [.35, 'Pale'], [.5, 'Golden'], [.65, 'Brown'], [.85, 'Dark'], [1.12, 'Very dark'], [9, 'Burnt']], tone = b => TONE.find(q => b < q[0])[1];
const FALL = 860, CLEAR = 82, EAT = [[40, 86, 25], [-6, 100, 27], [-44, 72, 27]];      // FALL — тяжесть нарочно слабая: ломтик надо успеть поймать
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.dial = 3; this.s = [0, 1].map(i => ({ i, bites: 0 })); this.reset(); }
  reset() {
    Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, idle: 0, demo: false, first: false, camOff: 0, lev: 0, lv: 0, grab: null, auto: 0, latched: false, t: 0, T: 8, heat: 0, menu: 0, turn: this.dial, streak: 0, best: 0, made: 0, ate: 0, caught: 0, hot7: false, nexted: 0, told: 0, beeps: 0, puff: 0, msg: null, clock: 0, bits: [], wait: 0 });
    for (const s of this.s) this.fresh(s, true); this.b.loop('theat', 0);
  }
  stop() { this.running = this.demo = false; this.b.loop('theat', 0); }
  run() { this.running = this.demo = true; for (const s of this.s) s.brown = DONE[3]; this.wait = 1.9; }      // витрина: румяные ломтики торчат, потом тостер работает сам
  enter() { if (this.demo) for (const s of this.s) this.fresh(s, true); this.latched = this.demo ? false : this.latched; this.running = true; this.demo = this.first = false; this.auto = 0; this.dial = Math.round(this.dial); }
  say(t, left = 4) { this.msg = { t, left }; }
  fresh(s, now) { Object.assign(s, { mode: now ? 'slot' : 'drop', brown: 0, bites: 0, t: 0, y: now ? 0 : 250, v: 0, kind: MENU[this.menu].kind, print: MENU[this.menu].print?.[s.i] ?? -1, chew: 0, land: false }); }
  get flying() { return this.s.some(s => s.mode === 'fly'); }
  progress() { return this.latched ? .6 + .4 * this.t / this.T : clamp(this.lev, 0, 1) * .5; }
  aim() { return at(151, UP + TONG - this.lev * GO, 0); }
  kick() { if (this.latched || this.flying) return; this.auto = 1; }
  latch() {
    this.latched = true; this.grab = null; this.auto = 0; this.lev = 1; this.lv = 0; this.t = 0; this.beeps = 0; this.b.sound('tlatch', .95); this.b.buzz(24); this.b.shake(.25); this.T = this.demo ? 5 : 5 + this.dial; this.told = 0; this.msg = null; for (const s of this.s) s.from = s.brown; if (!this.demo && this.s.some(s => s.brown > .3)) this.say('Toasting it twice? Brave', 4);
    if (this.ready && !this.running) { this.running = this.first = true; this.T = 3.5; this.b.started(); }
  }
  pop(hand) {
    if (!this.latched) { if (this.flying) return; this.say(this.s.every(s => s.mode === 'slot') ? 'Pull the lever down first' : 'Load two fresh slices first', 3); return; }
    this.latched = false; this.lv = -15; this.made++; this.b.sound('tpop', 1); this.b.buzz(40); this.b.shake(.8); this.kicked = true; this.miss = 0; if (this.dial === 7 && !hand) this.hot7 = true; if (hand && this.t < 1.5) this.say('That was quick. Barely warm', 4); this.crumbs(16, 0, 200, 0, 1);
  }
  next() { if (this.latched) return this.say('Wait for the pop, or press Pop', 3); if (this.flying) return; this.nexted++; this.menu = (this.menu + 1) % MENU.length; for (const s of this.s) { if (s.mode !== 'gone') this.toss(s); } this.reload = .3; this.say(`${MENU[this.menu].name}. ${['What is pressed into it?', 'Crisp ridges, soft pockets', 'Cut side gets the heat', 'What is pressed into it?', 'What is pressed into it?'][this.menu]}`, 4); }
  toss(s) { if (s.mode === 'toss') return; s.at = s.pos ? s.pos.clone() : null; s.q0 = s.quat ? s.quat.clone() : null; s.mode = 'toss'; s.t = 0; }
  grabbed(s, air) { s.at = s.pos.clone(); s.q0 = s.quat.clone(); s.mode = 'show'; s.t = 0; this.b.buzz(14); if (air) { this.streak++; this.caught++; this.best = Math.max(this.best, this.streak); this.b.sound('zcotton', .9, 1.1); this.say(this.streak > 1 ? `Caught ${this.streak} in a row` : 'Caught one', 3.4); } else this.b.sound('tbread', .5, 1.2); }
  bite(s) {
    if (s.t < .25) return; s.bites++; s.chew = 1; this.ate++; this.b.sound('tcrunch', .95, .92 + Math.random() * .16); this.b.buzz(18); const e = EAT[Math.min(2, s.bites - 1)], p = V(e[0] * .8, e[1] - 10, 0).multiplyScalar(K).applyQuaternion(s.quat).add(s.pos).divideScalar(K); this.crumbs(9, p.x, p.y, p.z, .35);
    if (s.bites > 3) { s.mode = 'gone'; s.t = 0; this.say(s.brown > 1.1 ? 'You ate it burnt. Respect' : s.brown > .8 ? 'Dark, with character' : s.brown > .36 ? 'Just right' : 'Warm bread, more or less', 3.4); }
  }
  crumbs(n, x, y, z, k) { for (let i = 0; i < n; i++) this.bits.push({ x: x + (Math.random() - .5) * 60 * k * 1.6, y, z: z + (Math.random() - .5) * 60 * k, vx: (Math.random() - .5) * 260 * (k + .3), vy: (60 + Math.random() * 380) * k, vz: (Math.random() - .4) * 220 * (k + .3), a: Math.random() * 6, s: .7 + Math.random() * 1.3, l: 1.5 }); if (this.bits.length > CRUMBS) this.bits.splice(0, this.bits.length - CRUMBS); }
  read() { const live = this.s.filter(s => s.mode !== 'gone' && s.mode !== 'toss'), b = live.length ? Math.max(...live.map(s => s.brown)) : 0; return [['Browning', `${Math.round(this.dial)} of 7`], ['Toast', live.length ? tone(b) : 'Eaten'], this.latched ? ['Pops in', `${Math.ceil(this.T - this.t)} s`] : ['Caught', this.streak > 1 ? `${this.streak} in a row` : String(this.caught)]]; }
  lesson() {
    if (this.msg) return this.msg.t; if (this.latched) return this.t > this.T * .6 ? 'Get ready to catch' : 'Nickel and chrome wire: it glows, but lasts'; if (this.flying) return 'Tap a slice to catch it';
    const show = this.s.filter(s => s.mode === 'show'), slot = this.s.filter(s => s.mode === 'slot' && s.brown > .1); if (show.length) return this.ate < 1 ? 'Tap the toast to take a bite' : 'Eat up, or pull the lever for more'; if (slot.length) return 'Tap the toast to take it out';
    return this.made < 2 ? 'Pull the lever down until it clicks' : !this.caught ? 'Pull the lever, then catch them in the air' : !this.nexted ? 'Press Next for something else to toast' : !this.hot7 ? 'Set Browning to 7, if you dare' : 'Pull the lever and catch both';
  }
  key(k, down) { if (k !== ' ' && k !== 'ArrowDown') return false; if (down && this.latched) { if (k === ' ' && this.t > .5) this.pop(true); } else if (down) this.press(); return true; }
  press() { if (this.latched || this.flying) return; this.auto = 1; }

  touch(x, y, h) {
    const d = p => { const q = h.px(V(...p)); return Math.hypot(q.x - x, q.y - y); }, me = this, mm = h.ppu * K, mid = s => s.pos ? d(V(0, 52 * K, 0).applyQuaternion(s.quat).add(s.pos).toArray()) : 1e4;
    const air = this.s.filter(s => s.mode === 'fly' && s.y > 20).map(s => [mid(s), s]).sort((a, b) => a[0] - b[0])[0]; if (air && air[0] < Math.max(76, 62 * mm)) { this.grabbed(air[1], true); return { tap: true, move() {}, up() {} }; }
    const show = this.s.filter(s => s.mode === 'show').map(s => [mid(s), s]).sort((a, b) => a[0] - b[0])[0]; if (show && show[0] < Math.max(40, 56 * mm)) { this.bite(show[1]); return { tap: true, move() {}, up() {} }; }
    if (d(this.aim()) < Math.max(56, 30 * mm)) {      // рычаг: тянут вниз или просто держат на нём палец
      if (this.flying) return { move() {}, up() {} }; h.buzz(8); const y0 = y, l0 = this.lev, a = h.px(V(...at(151, UP + TONG))), b = h.px(V(...at(151, UP + TONG - GO))), len = Math.max(30, b.y - a.y); let snd = false;
      if (this.latched) return { move(x, y) { if (me.latched && y - y0 < -26) me.pop(true); }, up(moved) { if (!moved && me.latched) me.say('The magnet holds it. Press Pop to let go', 3.4); } };
      this.reloadAll(); this.grab = { hold: true, want: l0 }; return { move(x, y, moved) { if (!me.grab || !moved) return; me.grab.hold = false; me.grab.want = clamp(l0 + (y - y0) / len, 0, 1.05); if (!snd && me.lev > .12) { snd = true; me.b.sound('tlever', .8); } }, up() { if (me.grab) { me.grab = null; if (me.lev > .25 && !me.latched) me.say('All the way down, until it clicks', 3); } } };
    }
    if (d(at(143, DIAL[0], 0)) < Math.max(26, 13 * mm) && this.running) return { move() {}, up(moved) { if (!moved) me.say('Turn it with the Browning slider', 3); } };
    const slot = this.s.filter(s => s.mode === 'slot' && !this.latched && this.lev < .2).map(s => [d(at(0, UP + 88, (s.i ? -1 : 1) * SLOT)), s]).sort((a, b) => a[0] - b[0])[0];
    if (slot && slot[0] < Math.max(44, 46 * mm) && this.running) return { move() {}, up(moved) { if (moved) return; if (slot[1].brown > .1) me.grabbed(slot[1], false); else me.say('Still white. Pull the lever down', 3); } };
    return null;
  }
  reloadAll() { for (const s of this.s) if (s.mode === 'show' || s.mode === 'gone') { if (s.mode === 'show') this.crumbs(3, 0, 230, 0, .3); this.fresh(s); s.y = 190; } }
  step(dt) {
    const b = this.b; this.clock += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; heat.t.value = this.clock % 1000; this.turn += (this.dial - this.turn) * (1 - Math.exp(-dt * 12));
    if (this.demo && (this.wait -= dt) < 0 && !this.latched && !this.auto && !this.flying) { if (this.s.some(s => s.mode === 'show' || s.brown > .1)) { this.menu = 0; for (const s of this.s) this.toss(s); this.reload = .35; this.wait = 1.2; } else { this.auto = 1; this.wait = 9; } }
    if (this.reload > 0 && (this.reload -= dt) <= 0) for (const s of this.s) this.fresh(s);
    // рычаг: пружина тянет вверх, палец или помощь давят вниз
    if (!this.latched) {
      if (this.auto) { if (this.auto === 1) { this.auto = 2; this.reloadAll(); b.sound('tlever', .8); } this.lev += dt * 2.3; this.lv = 0; }
      else if (this.grab) { if (this.grab.hold) { if (this.lev < .02) b.sound('tlever', .8); this.lev += dt * 2.6; } else this.lev += (this.grab.want - this.lev) * (1 - Math.exp(-dt * 30)); this.lv = 0; }
      else { for (let i = 0; i < 3; i++) { this.lv += (-this.lev * 620 - this.lv * 9) * dt / 3; this.lev += this.lv * dt / 3; if (this.lev < -.05) { this.lev = -.05; this.lv *= -.45; } } if (Math.abs(this.lev) < .002 && Math.abs(this.lv) < .05) this.lev = this.lv = 0; }
      if (this.lev >= .985 && (this.running || this.ready)) this.latch(); this.lev = Math.min(1, this.lev);
    }
    if (this.kicked && this.lev < .3) { this.kicked = false; for (const s of this.s) if (s.mode === 'slot' || s.mode === 'drop') { s.mode = 'fly'; s.t = 0; s.y = 0; const H = (this.demo ? 118 : 172) + s.i * (this.demo ? 16 : 30); s.v = Math.sqrt(2 * FALL * H); s.T = 2 * s.v / FALL; s.clear = .5 * (1 - Math.sqrt(1 - CLEAR / H)); s.spin = s.i ? -1 : 1; } }
    // накал и хлеб
    this.heat += ((this.latched ? 1 : 0) - this.heat) * (1 - Math.exp(-dt * (this.latched ? 1.5 : 1.1))); if (this.heat < .004) this.heat = 0; b.loop('theat', this.heat > .05 ? .75 * this.heat : 0, .94 + .06 * this.heat);
    if (this.latched) {
      this.t += dt; const k = clamp(this.t / this.T, 0, 1) ** 1.5; let top = 0; for (const s of this.s) if (s.mode === 'slot') { s.brown = Math.min(1.45, s.from + DONE[Math.round(this.first || this.demo ? 3 : this.dial)] * k); top = Math.max(top, s.brown); }
      if (top > .84 && (this.puff -= dt) < 0) { this.puff = top > 1.1 ? .22 : .5; b.smoke(1, at((Math.random() - .5) * 90, 190, Math.random() < .5 ? SLOT : -SLOT), .5 + top * .3, 1.1); } if (top > 1.12 && this.beeps < 3 && this.t > this.T * .93 - .9 + this.beeps * .34) { this.beeps++; b.sound('cbeep', .16, 1.5); if (this.beeps === 1) this.say('That was the smoke alarm next door', 4); }
      if (this.t >= this.T) this.pop();
    }
    for (const s of this.s) {
      s.t += dt; s.chew = Math.max(0, s.chew - dt * 5);
      if (s.mode === 'drop') { s.v -= 2400 * dt; s.y += s.v * dt; if (s.y <= 0) { s.y = 0; s.mode = 'slot'; b.sound('tbread', .7, .95 + s.i * .1, s.i * .09); if (!this.latched && !this.auto && !this.grab) this.lv += .5; if (this.latched) s.from = 0; } }
      if (s.mode === 'fly') { s.v -= FALL * dt; s.y += s.v * dt; if ((this.first || this.demo) && s.t > s.T * .44) { const st = this.streak, c = this.caught, m = this.msg; this.grabbed(s, false); Object.assign(this, { streak: st, caught: c, msg: m }); if (this.demo) this.wait = 3.4; } else if (s.y <= 0 && s.v < 0) { s.y = 0; s.mode = 'slot'; this.lv += 3; b.sound('tbread', .8, .95 + s.i * .1); this.crumbs(3, 0, 200, 0, .4); this.streak = 0; if (!this.miss++) this.say('Missed, but it landed back in', 3.4); } }
      if (s.mode === 'gone' && s.t > .8 && !this.latched && !this.flying && this.running && !this.demo) this.fresh(s);
      if ((s.mode === 'show' || s.mode === 'slot' && !this.latched) && s.brown > .9 && s.pos && Math.random() < dt * (s.brown > 1.1 ? 3 : 1.4)) b.smoke(1, [s.pos.x, s.pos.y + 100 * K, s.pos.z], .4, .7);
    }
    for (const c of this.bits) { c.l -= dt; c.vy -= 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += dt * 9; if (c.y < 1) { c.y = 1; c.vy *= -.25; c.vx *= .5; c.vz *= .5; } } this.bits = this.bits.filter(c => c.l > 0);
  }
  pose(dt) {
    const o = this.p, live = id => o[id].placed && !o[id].loose, L = dt === 0 ? 0 : this.lev, down = L * GO, root = o.base.obj.parent, still = dt === 0;
    if (root) heat.m.value.copy(root.matrixWorld).invert(); heat.lid.value = live('shell') ? this.lidA() : 0; heat.k.value = this.heat * (1 + .02 * Math.sin(this.clock * 9));
    if (live('carriage')) o.carriage.obj.position.y = (UP - down) * K; if (live('coil')) pull(o.coil.obj, HOOKED + down);
    const cam = o.dial.obj.userData.cam, a = -turnOf(this.turn) + this.camOff; cam.rotation.x = a; o.dial.obj.userData.mark = [114.3 * K, (DIAL[0] + Math.cos(a) * 6.4) * K, Math.sin(a) * 6.4 * K];
    const [lev, knob] = o.knobs.obj.userData.list; knob.rotation.x = -turnOf(this.turn); if (live('knobs')) lev.position.y = (UP + TONG - down) * K;
    const u = o.bread.obj.userData, on = live('bread'), { fog, haze, crumbs } = u.fx, m = root ? root.matrixWorld.elements : null; fog.visible = on && this.heat > .02; haze.visible = on && this.heat > .05; crumbs.visible = on && this.bits.length > 0;
    for (const s of this.s) { const w = o.bread.obj.parent && u.list[s.i], q = o.bread.mats?.[s.i]; if (!w) continue; this.dress(w, s); if (on) this.place(w, s, down, m, still); }
    if (crumbs.visible) { const P = crumbs.geometry.attributes.position, T4 = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]]; for (let i = 0; i < CRUMBS; i++) { const c = this.bits[i], r = c ? c.s * Math.min(1, c.l * 3) : 0, co = c ? Math.cos(c.a) : 1, si = c ? Math.sin(c.a) : 0; T4.forEach(([x, y, z], j) => P.setXYZ(i * 4 + j, ((c?.x || 0) + (x * co - y * si) * r) * K, ((c?.y || 0) + (x * si + y * co) * r * .7) * K, ((c?.z || 0) + z * r) * K)); } P.needsUpdate = true; }
  }
  lidA() { const c = this.p.shell.obj.children[0].children[0].material; return c.transparent ? clamp((c.opacity - .2) / .8, 0, 1) : 1; }      // «See inside» впускает свет
  // что за ломтик и насколько он прожарен
  dress(w, s) { const kinds = w.userData.kinds; kinds.forEach((k, j) => { k.visible = j === s.kind; }); const f = kinds[0].material.userData.u; f.brown.value = s.brown; f.kindK.value = s.kind; f.inK.value = this.p.bread.placed && !this.p.bread.loose && s.mode !== 'show' && s.mode !== 'toss' ? 1 : 0; f.printK.value = s.print >= 0 && !s.kind ? 1 : 0; if (s.print >= 0) f.print.value = PRINTS[s.print].map; f.bites.value.forEach((v, i) => { const e = EAT[i]; if (e && i < s.bites) v.set(e[0] * (s.i ? -1 : 1), e[1], e[2]); else v.set(0, 0, 0); }); }
  place(w, s, down, m, still) {
    const z = (s.i ? -1 : 1) * SLOT * K, home = V(0, (UP + .2 - down) * K, z), g = w.position, q = w.quaternion; w.visible = s.mode !== 'gone'; w.scale.setScalar(1); if (still || !m) { g.copy(home); q.identity(); return; }
    if (s.mode === 'slot') { g.copy(home); q.identity(); } else if (s.mode === 'drop') { g.copy(home); g.y += s.y * K; q.identity(); }
    else if (s.mode === 'fly') { const u = clamp((s.t / s.T - s.clear) / (1 - 2 * s.clear), 0, 1), turn = ease(u) * TAU, c = V(0, 52 * K, 0); q.setFromAxisAngle(YY, turn * s.spin).multiply(new T.Quaternion().setFromAxisAngle(XX, Math.sin(u * PI) * .35)); g.set(Math.sin(u * PI) * s.spin * 16 * K, (UP + s.y) * K, z).add(c).sub(c.applyQuaternion(q)); }
    else {      // держим перед зрителем, лицом к нему: камера стоит на месте, вращается вещь
      const k = Math.hypot(m[0], m[4], m[8]), R = V(m[0], m[4], m[8]).divideScalar(k), U = V(m[1], m[5], m[9]).divideScalar(k), E = V(m[2], m[6], m[10]).divideScalar(k), sw = Math.sin(this.clock * 1.7 + s.i * 2), Q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(R, U, E)).multiply(new T.Quaternion().setFromEuler(new T.Euler(sw * .05, Math.sin(this.clock * 1.1 + s.i) * .16, (s.i ? -1 : 1) * -.07 + sw * .02 - s.chew * .12)));
      const c = V(0, (SHOW - (this.demo ? 58 : 0)) * K, 0).addScaledVector(R, (s.i ? 1 : -1) * 61 * K).addScaledVector(E, 70 * K).addScaledVector(U, sw * 2.5 * K), P = c.sub(V(0, 52 * K, 0).applyQuaternion(Q)); if (s.mode === 'toss') { const t = s.t / .42; g.copy(s.at || home).addScaledVector(R, t * t * (s.i ? 1 : -1) * 300 * K); g.y += (t * 120 - t * t * 60) * K; q.copy(s.q0 || q); q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), t * (s.i ? -2 : 2))); w.scale.setScalar(Math.max(.01, 1 - t * t)); if (t >= 1) { s.mode = 'gone'; s.t = 0; w.visible = false; } return; }
      const t = s.at ? ease(s.t / .34) : 1; g.copy(P); q.copy(Q); if (t < 1) { g.lerpVectors(s.at, P, t); q.copy(s.q0).slerp(Q, t); } w.scale.setScalar(1 - s.chew * .06);
    }
    (s.pos ||= V(0, 0, 0)).copy(g); (s.quat ||= new T.Quaternion()).copy(q);
  }
}
const SHOW = 274;

export const toaster = {
  id: 'toaster', short: 'Toaster', still: true, words: { apart: 'The toaster will come apart into pieces.', go: 'Make Toast', take: 'thin', heavy: 'thin' }, name: 'Chrome Toaster', about: 'Two slices and a loud pop', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['chromeT', 'innerT'], body: { c: at(0, 96, -10), w: 8.4, d: 5, low: 3.5 },
  sounds: 'cshell rail thin steel cdoor glasstick glass wtick ring zopen zclose tap wtight wscrew tight twist ckey wood pulley zcotton wrong bell cbeep tlever tlatch tpop theat tbread tcrunch tshell tspring tcord'.split(' '), note: 'Pop-up was invented because the cafeteria kept burning the toast',
  controls: [{ label: 'Browning', min: 1, max: 7, step: 1, value: 3, set: (s, x) => { s.dial = x; } }, { label: 'Pop', act: s => s.latched ? s.pop(true) : s.press(), get: s => s.latched ? 'Pop' : 'Toast' }, { label: 'Next', act: s => s.next() }, { label: 'See inside' }],
};
