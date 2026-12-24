// Часы: Submariner Date 16610 с калибром 3135. Размеры в миллиметрах, места осей, мостов и винтов сняты с фотографий разборки калибра.
// Z — ось стрелок, циферблат смотрит в +Z, задняя крышка в −Z, двенадцать часов по +Y, заводная головка по +X.
import * as T from '../../vendor/three.js';
import { cyl, lathe, box, ext, poly, hole, turned, tubePath, gearShape, axisFix, inside, click, plain, Build, Coil } from '../kit.js';
import { loadCaps, matcap, plateMaterial, texture } from '../materials.js';

const BRAND = !plain;      // надписи и корона на циферблате; false — нейтральный циферблат без чужого знака
const PI = Math.PI, TAU = PI * 2, K = .3, B = () => new Build(K), at = (x, y, z = 0) => [x * K, y * K, z * K], V = (x, y, z) => new T.Vector3(x, y, z);
await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

/* ---------- отделка ---------- */
function looks(M) {
  const metal = (n, grain, o) => matcap(n, { grain, shade: [.56, .56, .58], ...o });
  Object.assign(M, {
    perl: metal('rhodium', [.32, .1, 46], { field: ['perl', 1.3 * K, .98 * K], tint: [1.28, 1.28, 1.3] }),            // перлаж
    sun: metal('rhodium', [.24, .07, 1], { field: ['ray', 60], tint: [1.28, 1.28, 1.3] }),                            // лучи от центра
    matte: metal('rhodium', null, { tint: [1.35, 1.34, 1.32] }), rhod: metal('rhodium', [.1, .04, 40], { tint: [1.3, 1.3, 1.3] }),
    gilt: metal('gilt', [.12, .05, 40], { tint: [1.3, 1.26, 1.18] }), giltSun: metal('gilt', [.3, .1, 1], { field: ['ray', 46], tint: [1.36, 1.3, 1.2] }),
    polish: matcap('polish', { tint: [1.12, 1.12, 1.14], shade: [.6, .6, .62] }), satinY: metal('satin', [.16, .1, 34], { tint: [1.24, 1.25, 1.27] }), ruby: matcap('ruby', { tint: [1.5, 1.2, 1.35], shade: [.7, .6, .65] }),
    blued: matcap('blueSteel', { tint: [1.25, 1.25, 1.2], shade: [.6, .6, .66] }), bright: matcap('polish', { tint: [1.75, 1.75, 1.78], shade: [.6, .6, .62] }), handM: matcap('polish', { tint: [1.12, 1.12, 1.15], shade: [.6, .6, .62] }), handE: matcap('steel', { tint: [.3, .3, .32], shade: [.6, .6, .6] }), hair: matcap('blueSteel', { tint: [1.5, 1.5, 1.3], side: T.DoubleSide }), main: matcap('satin', { tint: [1.25, 1.27, 1.32], side: T.DoubleSide }),
    redAlu: metal('redAlu', [.2, .07, 34], { tint: [1.5, 1.4, 1.4] }), lacquer: matcap('lacquer', { shade: [.7, .7, .7] }), blackAlu: metal('blackAlu', [.14, .05, 40], { tint: [.8, .8, .82] }),
    lume: matcap('porcelain', { tint: [1.12, 1.15, 1.05], shade: [.72, .72, .72] }), dateWhite: matcap('porcelain', { tint: [1.14, 1.13, 1.11], shade: [.74, .74, .76] }),
    sapphire: matcap('polish', { glass: true, color: 0xf4f8fb, transparent: true, opacity: .06, depthWrite: false }),
    caseP: matcap('polish', { tint: [1.12, 1.12, 1.14], shade: [.6, .6, .62] }), caseS: metal('satin', [.16, .1, 34], { tint: [1.24, 1.25, 1.27] }), dialL: matcap('lacquer', { shade: [.7, .7, .7] }), insertL: metal('blackAlu', [.14, .05, 40], { tint: [.8, .8, .82] }),
  });
}

/* ---------- кирпичики ---------- */
// контур по точкам со скруглёнными углами
function soft(pts, r = .5) {
  const s = new T.Shape(), n = pts.length, P = pts.map(p => new T.Vector2(p[0], p[1])), cut = (a, b, k) => a.clone().add(b.clone().sub(a).setLength(Math.min(k, a.distanceTo(b) * .48)));
  P.forEach((p, i) => { const k = pts[i][2] ?? r; if (k <= .1) { i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y); return; } const a = cut(p, P[(i + n - 1) % n], k), b = cut(p, P[(i + 1) % n], k); i ? s.lineTo(a.x, a.y) : s.moveTo(a.x, a.y); s.quadraticCurveTo(p.x, p.y, b.x, b.y); });
  s.closePath(); return s;
}
const round = (r, n = 120, C = T.Shape, d = 1) => new C(Array.from({ length: n }, (_, i) => new T.Vector2(Math.cos(d * i * TAU / n) * r, Math.sin(d * i * TAU / n) * r)));
const arcPts = (r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * PI / 180; return [Math.cos(a) * r, Math.sin(a) * r, .05]; });
const back = pts => pts.map(([u, v, r]) => [-u, v, r]);      // точки сняты со вида сзади: лево и право меняются
// Деталь из листа. У отделанных мостов плоскость с рисунком, а фаска и стенка полированные
const slab = (b, shape, z0, z1, mat, seg = 28, bev = .05) => { const g = ext(shape, Math.abs(z1 - z0), bev, seg), p = [0, 0, (z0 + z1) / 2]; if (mat !== 'perl' && mat !== 'sun') return b.add(g, mat, p); const [flat, edge] = twoTone(g, (n, i) => Math.abs(n.getZ(i)) + Math.abs(n.getZ(i + 1)) + Math.abs(n.getZ(i + 2)) > 2.999); return b.add(flat, mat, p).add(edge, 'polish', p); };
const pin = (b, x, y, z0, z1, r, mat = 'ground', n = 18) => b.add(cyl(r, r, Math.abs(z1 - z0), 'z', n), mat, [x, y, (z0 + z1) / 2]);
const tubeZ = (r0, r1, z0, z1) => lathe([[r0, z0], [r1, z0], [r1, z1], [r0, z1], [r0, z0]], 'z', 72);
const jewel = (b, x, y, z, s = 1, r = .62) => b.add(lathe([[.16, -.1], [r, -.1], [r, .06], [r - .1, .1], [r * .5, .04], [.16, 0], [.16, -.1]], 'z', 28), 'ruby', [x, y, z], s < 0 ? [PI, 0, 0] : [0, 0, 0]).add(cyl(.13, .13, .1, 'z', 12), 'ground', [x, y, z]);
// плоская картинка в плане: круг, кольцо или прямоугольник; uv идут по x и y
function face(r0, r1, z, uvR, map, opt = {}) {
  const g = r0 == null ? new T.CircleGeometry(r1, 96) : new T.RingGeometry(r0, r1, 120, 1), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y); uv.setXY(i, x / uvR / 2 + .5, y / uvR / 2 + .5); p.setXYZ(i, x * K, y * K, (typeof z === 'function' ? z(r) : z) * K); }
  g.computeVertexNormals(); const m = new T.Mesh(g, opt.mat || plateMaterial(map)); if (opt.back) m.rotation.y = PI; m.receiveShadow = true; m.userData.noGhost = true; return m;
}
function label(w, h, x, y, z, map, back = true, rot = 0) { const m = new T.Mesh(new T.PlaneGeometry(w * K, h * K), plateMaterial(map)); m.position.set(...at(x, y, z)); m.rotation.set(0, back ? PI : 0, rot); m.userData.noGhost = true; return m; }
const print = map => matcap('porcelain', { map, transparent: true, tint: [1.15, 1.15, 1.15], shade: [.7, .7, .7], polygonOffset: true, polygonOffsetFactor: -2 });
const inked = (w, h, draw) => texture(w, h, (g, W, H) => { g.translate(W / 2, H / 2); draw(g, W, H); }, { repeat: false });

// колесо: венец с зубьями, спицы, ось и триб
function wheel({ r, teeth, z, t = .2, spokes = 4, mat = 'gilt', hub = .55, pinion, axle, phase = 0, holes }) {
  const b = B(), m = 2 * r / (teeth + 1.9), s = gearShape(teeth, m, phase), ri = r - m * 2.4 - .16;
  if (spokes) for (let i = 0; i < spokes; i++) { const a0 = i * TAU / spokes, w = .17, p = new T.Path(), q = hub + .12; const a = Math.asin(w / ri), c = Math.asin(Math.min(.95, w / q)); p.absarc(0, 0, ri, a0 + a, a0 + TAU / spokes - a, false); p.absarc(0, 0, q, a0 + TAU / spokes - c, a0 + c, true); p.closePath(); s.holes.push(p); }
  for (const [x, y, q] of holes || []) s.holes.push(hole(x, y, q));
  b.add(turned(ext(s, t, .015, 10), 'z'), mat, [0, 0, z]); b.add(cyl(hub, hub, t * 1.6, 'z', 28), mat, [0, 0, z]);
  if (pinion) { const [n, pr, z0, z1] = pinion; b.add(turned(ext(gearShape(n, 2 * pr / (n + 1.9), phase), Math.abs(z1 - z0), .01, 4), 'z'), 'ground', [0, 0, (z0 + z1) / 2]); }
  if (axle) pin(b, 0, 0, axle[0], axle[1], axle[2] || .16);
  return b;
}
// Спиральная лента: заводная пружина и волосок. Форма пересчитывается на ходу
/* ---------- места осей (мм, вид спереди) ---------- */
const BAR = [3.2, 7.2], GREAT = [-4.1, 6.1], THIRD = [-3.2, 2.7], ESC = [-2.2, -2.6], BAL = [.6, -7.9], FORK = [-.94, -5.0], CROWNW = [9.2, 3.7], REVA = [1.6, 4.5], REVB = [5, -1.6], REDU = [4.8, 2.2], MINW = [3.3, 1.45], DATEW = [-5.6, 2.2], WIN = 9.75;
const TODAY = new Date().getDate(), FEET = [[6.7, 11.65], [-6.7, -11.65]], CLAMPS = [[7.6, 10.7], [-8.2, 10.2]], CALS = [[-10.4, 7.9], [11.3, 6.6], [1.8, -12.95], [-12.2, -4.6]];      // ножки циферблата, прижимы механизма в корпусе, стойки календаря

/* ---------- калибр ---------- */
function plate(M) {
  const s = round(14.2, 144); for (const [x, y, r] of [[0, 0, .5], [...ESC, .5], [...THIRD, .5], [...GREAT, .5], [...FORK, .4], [...BAL, .7], [9.4, -8.2, .5], [-10.9, 1.2, .45], [-7.6, -9.6, .6], [11.8, 5.4, .4], ...FEET.map(p => [...p, .36])]) s.holes.push(hole(x, y, r));
  const b = B(); slab(b, s, -1.35, 0, 'perl', 12, .08); b.add(tubeZ(13.5, 14.25, -2.0, -1.3), 'rhod');
  b.add(tubeZ(5.75, 6.15, -1.75, -1.3), 'rhod', [...BAR, 0]);                    // гнездо барабана
  for (const p of [ESC, THIRD, GREAT, [0, 0], FORK]) { jewel(b, ...p, 0, 1); jewel(b, ...p, -1.38, -1, .55); } jewel(b, ...BAL, -1.4, -1, .8); b.add(tubeZ(.75, 1.05, -1.5, -1.3), 'gilt', [...BAL, 0]);
  for (const [x, y] of [...POSTS]) pin(b, x, y, -4.0, -1.3, .75, 'rhod', 24); for (const [x, y] of [[-3.2, -5.6], [1.4, -4.6]]) pin(b, x, y, -2.45, -1.3, .5, 'rhod', 20);
  return b.done(M);
}
const TRAINS = back([[4.9, 12.0], [10.6, 7.2], [6.0, -3.4]]), BARS = back([[1.9, 12.5], [-12.0, 5.6], [-10.9, -4.4]]), BALS = back([[-10.6, -8.4], [8.4, -9.8]]), POSTS = [...TRAINS, ...BARS, ...BALS].map(p => [p[0], p[1]]);
const drum = M => B().add(lathe([[1.0, .02], [5.4, .02], [5.4, 1.3], [5.55, 1.36], [5.7, 1.3], [5.7, 0], [5.6, -.06], [1.0, -.06], [1.0, .02]].map(([r, z]) => [r, -z]), 'z', 72), 'gilt').add(turned(ext((() => { const s = gearShape(84, .143, 0); s.holes.push(hole(0, 0, 5.5)); return s; })(), .34, .015), 'z'), 'gilt', [0, 0, -.25]).add(cyl(.95, .95, 1.75, 'z', 32), 'ground', [0, 0, -.65]).add(box(.3, .2, .7, .05), 'ground', [0, .98, -.65]).done(M);
const mainspring = M => { const o = new T.Group(), c = new Coil(M.main, 420, 1.0, K); c.set(1, 5.3, 7, 0, 0); o.add(c.mesh); o.userData.coil = c; return o; };
const lid = M => inside(lidPlate(M)), lidPlate = M => { const s = new T.Shape(); s.absarc(0, 0, 5.42, 0, TAU); s.holes.push(hole(0, 0, 1.0)); return B().add(turned(ext(s, .16, .03, 48), 'z'), 'gilt').add(tubeZ(1.0, 1.7, -.12, .1), 'gilt').done(M); };
const great = M => wheel({ r: 2.95, teeth: 72, z: 0, spokes: 5, pinion: [12, 1.42, .35, 1.6], axle: [-.95, 1.9, .17] }).done(M);
const third = M => wheel({ r: 3.55, teeth: 80, z: 0, spokes: 5, pinion: [10, .62, .15, .75], axle: [-.7, 2.1, .16] }).done(M);
const seconds = M => wheel({ r: 2.85, teeth: 76, z: 0, spokes: 4, pinion: [10, .6, .12, .7], axle: [-.5, 6.25, .15] }).done(M);
function escape(M) {
  const s = new T.Shape(), n = 15; for (let i = 0; i < n; i++) { const a = i * TAU / n; [[0, 1.42], [.02, 1.66], [.075, 2.1], [.15, 2.16], [.12, 1.72], [.17, 1.45]].forEach(([k, r], j) => { const x = Math.cos(a + k) * r, y = Math.sin(a + k) * r; i + j ? s.lineTo(x, y) : s.moveTo(x, y); }); } s.closePath();
  for (let i = 0; i < 4; i++) { const a0 = i * PI / 2, p = new T.Path(); p.absarc(0, 0, 1.18, a0 + .15, a0 + PI / 2 - .15, false); p.absarc(0, 0, .5, a0 + PI / 2 - .32, a0 + .32, true); p.closePath(); s.holes.push(p); }
  const b = B().add(ext(s, .2, .02, 10), 'polish').add(turned(ext(gearShape(8, .1, 0), .9, .01, 4), 'z'), 'ground', [0, 0, -.75]); pin(b, 0, 0, -1.9, .95, .12); return b.done(M);
}
function fork(M) {      // начало на оси вилки, рычаг к балансу
  const o = new T.Group(), d = Math.atan2(BAL[1] - FORK[1], BAL[0] - FORK[0]), s = soft([[2.55, .36, .06], [2.2, .42, .1], [2.05, .12, .06], [.7, .16, .1], [.55, .5, .2], [-.3, 1.0, .2], [-.95, 2.05, .12], [-1.35, 1.95, .12], [-.95, .75, .3], [-.65, 0, .3], [-.95, -.75, .3], [-1.35, -1.95, .12], [-.95, -2.05, .12], [-.3, -1.0, .2], [.55, -.5, .2], [.7, -.16, .1], [2.05, -.12, .06], [2.2, -.42, .1], [2.55, -.36, .06], [2.35, 0, .05]]);
  const b = B().add(ext(s, .17, .025, 8), 'polish').add(cyl(.34, .34, .3, 'z', 24), 'polish'); pin(b, 0, 0, -.45, .8, .1);
  for (const q of [-1, 1]) b.add(box(.75, .24, .28, .03), 'ruby', [-1.42, q * 1.72, 0], [0, 0, q * .32]); o.add(b.done(M)); o.children[0].rotation.z = d; o.userData.lever = o.children[0]; o.userData.dir = d; return o;
}
const forkbr = M => { const [x, y] = FORK, b = B(); slab(b, soft([[-4.0, -6.0], [-3.6, -4.8], [x - .3, y + 1.0], [1.6, -3.7], [2.2, -4.7], [1.2, -5.5], [x + .2, y - .9], [-3.0, -6.6]], .5), -2.75, -2.48, 'rhod'); jewel(b, x, y, -2.78, -1, .48); return b.done(M); };
function trainbr(M) {
  const s = soft(back([[4.4, 13.2, .3], ...arcPts(13.95, 68, -40).slice(1, -1), [10.6, -8.9, .3], [8.2, -6.6, .8], [6.4, -4.9, .6], [3.6, -4.1, 1], [1.5, -3.5, .9], [.9, -1.7, .6], [-1.1, -1.2, 1], [-1.2, 1.0, 1], [.5, 1.5, .6], [1.6, 2.2, .7], [1.7, 3.7, .7], [2.9, 4.5, .6], [2.7, 6.7, 1], [3.7, 8.0, .6], [4.7, 9.6, .6]]), .5), b = B(); slab(b, s, -4.75, -4.0, 'perl', 28, .07);
  const rim = soft(back([...arcPts(13.9, 66, -38), ...arcPts(10.9, -36, 62)]), .1); slab(b, rim, -4.86, -4.6, 'sun', 20, .05);
  for (const p of [ESC, THIRD, GREAT, [0, 0]]) { jewel(b, ...p, -4.78, -1, .68); b.add(tubeZ(.68, .84, -4.84, -4.7), 'polish', [...p, 0]); } return b.done(M);
}
function barbr(M) {
  const o = new T.Group(), s = soft(back([[2.9, 13.4, .3], ...arcPts(13.95, 80, 209).slice(1, -1), [-11.9, -6.9, .3], [-10.4, -5.9, .6], [-7.4, -4.6, .6], [-4.9, -3.2, .6], [-4.3, -.8, .6], [-2.9, .5, .6], [-2.1, 2.5, .6], [-.5, 3.6, .7], [.4, 5.2, .7], [1.5, 7.2, .8], [2.5, 9.2, .8], [3.0, 11.2, .6]]), .5), b = B(); slab(b, s, -4.75, -4.0, 'sun', 28, .07);
  jewel(b, 4.7, 2.75, -4.78, -1, .6); b.add(tubeZ(.62, .78, -4.84, -4.7), 'polish', [4.7, 2.75, 0]); o.add(b.done(M));
  o.add(label(4.2, 1.9, 11.2, -1.2, -4.77, inked(256, 116, (g, w, h) => { g.fillStyle = g.strokeStyle = '#7a531c'; g.lineWidth = 7; g.strokeRect(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20); g.font = '700 74px Helvetica,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3135', 0, 5); }), true, 1.36)); return o;
}
const crownwh = M => { const b = B(), r = (x, y, R, n, mat) => { const s = gearShape(n, 2 * R / (n + 1.9), 0); s.holes.push(hole(0, 0, .3)); b.add(turned(ext(s, .36, .03, 12), 'z'), mat, [x, y, 0]).add(tubeZ(.3, R * .62, -.26, 0), 'polish', [x, y, 0]); }; r(0, 0, 1.95, 26, 'rhod'); r(-.8, 2.95, 1.2, 16, 'rhod'); return b.done(M); };
const ratchet = M => { const s = gearShape(64, .1155, 0); s.holes.push(hole(0, 0, .45)); return B().add(ext(s, .38, .04, 16), 'giltSun').add(tubeZ(.45, 1.15, -.24, 0), 'gilt').done(M); };
function balance(M) {     // баланс из глюсидюра с волоском; группа wheel качается, волосок дышит
  const o = new T.Group(), w = new T.Group(), b = B(); b.add(lathe([[4.45, -.26], [5.0, -.26], [5.06, -.2], [5.06, .2], [5.0, .26], [4.45, .26], [4.45, -.26]], 'z', 96), 'gilt');
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4; b.add(box(4.2, .42, .2, .05), 'gilt', [Math.cos(a) * 2.4, Math.sin(a) * 2.4, 0], [0, 0, a]).add(cyl(.2, .2, .5, 'x', 12), 'gilt', [Math.cos(a + .5) * 4.2, Math.sin(a + .5) * 4.2, 0], [0, 0, a + .5]); }
  b.add(cyl(.62, .62, .4, 'z', 28), 'gilt').add(cyl(.42, .42, .5, 'z', 24), 'polish', [0, 0, -.4]).add(cyl(.75, .75, .12, 'z', 28), 'polish', [0, 0, .62]).add(cyl(.12, .12, .4, 'z', 12), 'ruby', [Math.cos(1.98) * .55, Math.sin(1.98) * .55, .8]); pin(b, 0, 0, -1.0, 1.55, .13); w.add(b.done(M));
  const c = new Coil(M.hair, 620, .22, K); c.set(.55, 3.35, 12, 0, 0); c.mesh.position.z = -.52 * K; o.add(w, c.mesh); Object.assign(o.userData, { wheel: w, coil: c }); return o;
}
function balbr(M) {
  const b = B(); slab(b, soft(back([[-12.0, -6.9], [-9.2, -5.7], [-4.6, -6.2], [-.6, -6.4], [2.6, -6.3], [6.2, -6.7], [9.9, -8.3], [10.1, -10.7], [7.9, -11.4], [5.4, -9.5], [2.0, -9.2], [-.6, -9.7], [-3.4, -9.3], [-7.0, -9.1], [-9.8, -10.1], [-11.9, -9.2]]), 1.1), -4.8, -4.0, 'perl', 28, .1);
  const [x, y] = BAL; b.add(tubeZ(.8, 1.5, -5.0, -4.7), 'giltSun', [x, y, 0]).add(tubeZ(.7, .95, -5.1, -4.8), 'polish', [x, y, 0]); jewel(b, x, y, -5.02, -1, .7);
  for (const a of [.5, 2.6, 4.7]) b.add(box(.75, .12, .08, .02), 'gilt', [x + Math.cos(a) * .55, y + Math.sin(a) * .55, -5.12], [0, 0, a]); b.add(box(.7, 1.7, .5, .08), 'polish', [x, y - 2.0, -4.95]); return b.done(M);
}
const reverser = M => { const s = gearShape(70, .0905, 0); return B().add(turned(ext(s, .42, .03, 12), 'z'), 'redAlu').add(lathe([[1.3, -.24], [2.6, -.24], [2.7, -.2], [2.6, -.16], [1.3, -.16]], 'z', 60), 'redAlu').add(turned(ext(gearShape(14, .1, 0), .5, .02, 4), 'z'), 'ground', [0, 0, -.42]).add(cyl(.16, .16, 2.1, 'z', 14), 'ground', [0, 0, 0]).done(M); };
const redu = M => wheel({ r: 2.75, teeth: 66, z: 0, t: .22, spokes: 0, hub: .8, pinion: [10, .75, .1, .8], axle: [-.6, .95, .15], holes: [0, 1, 2, 3, 4].map(i => [Math.cos(i * TAU / 5) * 1.6, Math.sin(i * TAU / 5) * 1.6, .5]) }).done(M);
function autobr(M) {
  const o = new T.Group(), s = soft(back([...arcPts(7.1, 100, 66, 8), [3.4, 6.7, .5], [5.0, 6.7, .8], [7.4, 6.3, .8], [7.5, 4.2, .8], [6.4, 3.2, .5], ...arcPts(7.1, 24, -28, 12), [6.6, -4.6, .8], [3.4, -5.0, 1], [1.6, -4.4, 1], [-1.6, -4.4, 1], [-4.4, -5.0, 1], [-7.4, -4.6, .9], [-9.8, -3.5, 1], [-8.9, -1.9, .8], [-7.4, -.5, 1.2], [-7.0, 3.0, 1.5], [-5.2, 5.0, 1.2], [-3.2, 6.4, 1.2]]), .5), b = B(); s.holes.push(hole(-3.9, .1, .34), hole(-5.5, .8, .4), hole(1.6, -2.6, .34)); slab(b, s, -6.95, -6.3, 'sun', 28, .08); for (const [x, y] of AUTOS) pin(b, x, y, -6.35, -4.76, .62, 'rhod', 24);
  for (const p of [REVA, REVB, REDU]) { jewel(b, ...p, -6.98, -1, .72); b.add(tubeZ(.72, .88, -7.03, -6.9), 'polish', [...p, 0]); } jewel(b, 0, 0, -7.0, -1, 1.15); b.add(tubeZ(1.15, 1.4, -7.1, -6.85), 'polish'); o.add(b.done(M));
  o.add(face(null, 6.8, 6.97, 6.8, inked(768, 768, g => { g.fillStyle = '#7a531c'; g.textAlign = 'center'; g.textBaseline = 'middle'; const ring = (t, r, a0, st, px) => { g.font = `600 ${px}px Helvetica,Arial,sans-serif`; [...t].forEach((c, i) => { const a = a0 + i * st; g.save(); g.rotate(a); g.fillText(c, 0, -r); g.restore(); }); }; ring('THIRTY-ONE JEWELS', 322, .16, .094, 38); ring('ADJUSTED TO 5 POSITIONS', 268, .12, .088, 28); if (BRAND) ring('ROLEX', 204, .55, .16, 42); }), { back: true })); return o;
}
const AUTOS = back([[6.2, 5.0], [4.9, -2.6], [-8.6, -3.2]]);
function rotor(M) {
  const o = new T.Group(), b = B(), a0 = PI + .1, a1 = TAU - .1, ring = (r0, r1, d) => { const s = new T.Shape(); s.absarc(0, 0, r1, a0 + d, a1 - d, false); s.absarc(0, 0, r0, a1 - d, a0 + d, true); s.closePath(); return s; };
  const web = new T.Shape(); web.absarc(0, 0, 13.4, a0, a1, false); web.lineTo(2.2, .4); web.absarc(0, 0, 2.3, .2, PI - .2, false); web.closePath(); for (let i = 0; i < 3; i++) { const p = new T.Path(), s0 = PI + .36 + i * .89; p.absarc(0, 0, 9.5, s0, s0 + .64, false); p.absarc(0, 0, 5.4, s0 + .6, s0 + .04, true); p.closePath(); web.holes.push(p); }
  slab(b, web, -7.75, -7.45, 'sun', 60, .04); slab(b, ring(10.6, 13.5, 0), -7.98, -6.95, 'sun', 60, .08); b.add(tubeZ(.42, 2.0, -8.0, -7.11), 'polish'); o.add(b.done(M));
  if (BRAND) o.add(face(null, 13.4, 8.0, 13.4, inked(1024, 1024, g => { g.fillStyle = '#6d4a19'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 58px Georgia,"Times New Roman",serif'; [...'PERPETUAL'].forEach((c, i) => { g.save(); g.rotate(PI + .72 - i * .18); g.scale(-1, -1); g.fillText(c, 0, 460); g.restore(); }); }), { back: true })); return o;
}

/* ---------- сторона циферблата ---------- */
function setting(M) {
  const b = B(), s = soft([[11.7, -7.4], [9.6, -9.7], [4.6, -9.0], [3.0, -6.8], [4.4, -4.6], [7.0, -3.4], [6.9, -.8], [6.6, 3.4], [9.4, 4.4], [11.2, 2.6], [13.6, 1.6], [13.4, -3.6]], .9); s.holes.push(hole(10.6, .4, .7), hole(6.2, -6.4, .5), hole(9.8, -4.6, .8)); slab(b, s, 0, .42, 'rhod');
  b.add(ext(soft([[12.6, 3.6], [11.6, 5.2], [9.2, 5.0], [8.4, 2.6], [9.2, .4], [8.8, -1.8], [9.8, -2.2], [10.5, .2], [9.8, 2.6], [10.4, 3.8], [12.0, 3.0]], .4), .3, .04), 'satinY', [0, 0, .62]).add(tubePath([[10.4, -8.0, .62], [8.6, -8.3, .62], [6.4, -7.2, .62], [6.0, -5.4, .62], [8.4, -3.6, .62], [9.6, -2.4, .62]], .1, 40, 8), 'polish');
  b.add(turned(ext(gearShape(18, .1, 0), .3, .02), 'z'), 'gilt', [8.0, -6.2, .62]).add(cyl(.45, .45, .5, 'z', 20), 'polish', [11.0, 4.0, .62]); return b.done(M);
}
const cannon = M => inside(B().add(turned(ext(gearShape(14, 2.6 / 15.9, 0), .34, .02, 4), 'z'), 'ground', [0, 0, .32]).add(tubeZ(.2, .72, .05, 1.2), 'ground').add(tubeZ(.2, .5, 1.1, 2.92), 'ground').done(M));
const minwh = M => wheel({ r: 2.3, teeth: 48, z: 0, t: .22, spokes: 0, hub: .5, pinion: [12, .75, .12, .6], axle: [-.3, .7, .2], phase: .07 }).done(M);
const hourwh = M => { const s = gearShape(56, 5.7 / 57.9, 0); s.holes.push(hole(0, 0, .74)); return B().add(turned(ext(s, .24, .02, 12), 'z'), 'gilt', [0, 0, .74]).add(tubeZ(.74, 1.7, .62, .98), 'giltSun').add(tubeZ(.74, 1.02, .9, 2.55), 'gilt').done(M); };
const datewh = M => { const s = gearShape(62, 6.3 / 63.9, .05); return B().add(turned(ext(s, .24, .02, 12), 'z'), 'gilt').add(lathe([[0, .12], [2.35, .12], [2.45, .18], [2.45, .34], [2.35, .4], [0, .4]], 'z', 60), 'satinY').add(cyl(.62, .62, .16, 'z', 28), 'polish', [0, 0, .44]).add(box(1.1, .16, .03, .01), 'dark', [0, 0, .525], [0, 0, .5]).add(cyl(.16, .16, .1, 'z', 14), 'ruby', [1.4, .9, .42]).add(cyl(.16, .16, .1, 'z', 14), 'dark', [-1.5, -.6, .4]).add(cyl(.3, .3, .8, 'z', 16), 'ground', [0, 0, -.35]).done(M); };
function calpl(M) {
  const b = B(), s = new T.Shape(); s.absarc(0, 0, 14.1, 0, TAU); const cut = [hole(...DATEW, 3.35), hole(4.6, 3.5, 1.5)], open = soft([[8.2, -6.2], [12.6, -5.4], [13.2, 1.2], [9.4, 2.6], [8.6, -1]], .9); s.holes.push(hole(0, 0, 1.95), ...cut, new T.Path(open.getPoints().reverse()));
  for (const p of FEET) s.holes.push(hole(...p, .36)); slab(b, s, 1.0, 1.28, 'matte', 60, .04); for (const [x, y] of CALS) pin(b, x, y, 0, 1.02, .6, 'rhod', 24); const c = new T.Shape(); c.absarc(0, 0, 7.5, 0, TAU); c.holes.push(hole(0, 0, 1.95), hole(4.6, 3.5, 1.5)); const d = DATEW, R = 3.35; c.holes = c.holes.slice(0, 2);
  // середина с перлажем, срезанная под колесо календаря
  const e = soft([...arcPts(7.5, -150, 128, 50), [-4.2, 5.4, .1], ...Array.from({ length: 16 }, (_, i) => { const a = (62 - i * 9.2) * PI / 180; return [d[0] + Math.cos(a) * R, d[1] + Math.sin(a) * R, .05]; })], .05); e.holes.push(...c.holes); slab(b, e, 1.2, 1.5, 'perl', 40, .04);
  const ring = new T.Shape(); ring.absarc(0, 0, 14.1, 0, TAU); ring.holes.push(hole(0, 0, 11.85), ...FEET.map(p => hole(...p, .36))); slab(b, ring, 1.2, 1.62, 'perl', 80, .05); for (const [x, y] of [[4.0, 9.0], [1.0, 10.2], [-8.4, -4.4], [6.2, -9.2]]) b.add(cyl(.42, .42, .12, 'z', 20), 'ruby', [x, y, 1.3]);
  const o = b.done(M); o.userData.mark = at(WIN, 0, 1.9); return o;
}
const digits = (px, r, turn) => g => { g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${px}px "Helvetica Neue",Helvetica,Arial,sans-serif`; for (let n = 1; n <= 31; n++) { const a = (n - 1) * TAU / 31; g.save(); g.rotate(-a); g.translate(r, 0); if (turn) g.rotate(turn); g.scale(1.06, 1); g.fillText(n, 0, 3); g.restore(); } };
function datering(M) {
  const o = new T.Group(), s = new T.Shape(); s.absarc(0, 0, 11.6, 0, TAU); const t = new T.Path(), n = 31; for (let i = n * 4 - 1; i >= 0; i--) { const a = i / (n * 4) * TAU, r = i % 4 === 0 ? 7.95 : i % 4 === 2 ? 8.5 : 8.35; i === n * 4 - 1 ? t.moveTo(Math.cos(a) * r, Math.sin(a) * r) : t.lineTo(Math.cos(a) * r, Math.sin(a) * r); } t.closePath(); s.holes.push(t);
  const b = B(); slab(b, s, -.08, .08, 'dateWhite', 80, .03); o.add(b.done(M)); o.add(face(8.55, 11.5, .1, 11.6, null, { mat: matcap('porcelain', { map: inked(1280, 1280, digits(98, WIN / 11.6 * 640)), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }) }));
  const a = (TODAY - 1) * TAU / 31; o.userData.mark = [Math.cos(a) * WIN * K, Math.sin(a) * WIN * K, .1 * K]; return o;
}
// корона о пяти зубцах
function coronet(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-15, 13); const tips = [[-26, -10], [-14, -20], [0, -24], [14, -20], [26, -10]]; tips.forEach(([a, b], i) => { g.lineTo(a - 1.4, b); g.lineTo(a + 1.4, b); if (i < 4) g.lineTo((a + tips[i + 1][0]) * .36, 3); }); g.lineTo(15, 13); g.quadraticCurveTo(0, 8, -15, 13); g.fill(); for (const [a, b] of tips) { g.beginPath(); g.arc(a, b - 2.5, 3.1, 0, 7); g.fill(); } g.beginPath(); g.ellipse(0, 16, 14, 3.6, 0, 0, 7); g.fill(); g.restore(); }
const HOURS = [...Array(12).keys()].filter(i => i !== 3), SW = 3.0, SH = 1.86;
function dialM(M) {
  const o = new T.Group(), s = new T.Shape(); s.absarc(0, 0, 14.15, 0, TAU); s.holes.push(hole(0, 0, 1.15), new T.Path([[-SW / 2, -SH / 2], [-SW / 2, SH / 2], [SW / 2, SH / 2], [SW / 2, -SH / 2]].map(([x, y]) => new T.Vector2(x + WIN, y))));
  const b = B(); slab(b, s, -.2, .2, 'dialL', 96, .03); for (const [x, y] of FEET) pin(b, x, y, -2.7, -.15, .3, 'gilt');
  const fr = poly([[-SW / 2 - .22, -SH / 2 - .22], [SW / 2 + .22, -SH / 2 - .22], [SW / 2 + .22, SH / 2 + .22], [-SW / 2 - .22, SH / 2 + .22]]); fr.holes.push(poly([[-SW / 2, -SH / 2], [-SW / 2, SH / 2], [SW / 2, SH / 2], [SW / 2, -SH / 2]])); b.add(ext(fr, .1, .02), 'bright', [WIN, 0, .23]);
  const rim = (sh, inner, x, y, a) => { const q = sh.clone(); q.holes = [new T.Path(inner.getPoints(16).reverse())]; b.add(ext(q, .26, .04, 24), 'bright', [x, y, .32], [0, 0, a]).add(ext(inner, .22, .03, 24), 'lume', [x, y, .32], [0, 0, a]); };
  const disc = r => { const q = new T.Shape(); q.absarc(0, 0, r, 0, TAU); return q; }, bar = (w, h) => poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]), tri = k => poly([[-1.5 * k, 1.35 * k], [0, -1.55 * k], [1.5 * k, 1.35 * k]]);
  for (const i of HOURS) { const a = i * PI / 6, r = i === 0 ? 11.0 : i % 3 ? 11.2 : 10.7, x = Math.sin(a) * r, y = Math.cos(a) * r; i === 0 ? rim(tri(1.12), tri(.82), x, y, 0) : i % 3 === 0 ? rim(bar(1.25, 3.3), bar(.85, 2.9), x, y, -a) : rim(disc(1.05), disc(.82), x, y, 0); }
  o.add(b.done(M));
  const R = 14.15, k = 768 / R, map = inked(1536, 1536, g => {
    g.fillStyle = g.strokeStyle = '#f4f4f1'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * TAU / 60); g.lineWidth = i % 5 ? 4.5 : 9; g.beginPath(); g.moveTo(0, -13.75 * k); g.lineTo(0, -(i % 5 ? 12.85 : 12.6) * k); g.stroke(); g.restore(); }
    const line = (t, y, px, w = 600, f = '"Helvetica Neue",Helvetica,Arial,sans-serif', sp = 0) => { g.font = `${w} ${px}px ${f}`; if ('letterSpacing' in g) g.letterSpacing = `${sp}px`; g.fillText(t, sp / 2, -y * k); };
    if (BRAND) { coronet(g, 0, -7.55 * k, 1.75); line('ROLEX', 5.75, 74, 600, 'Georgia,"Times New Roman",serif', 5); line('OYSTER PERPETUAL DATE', 4.55, 32, 500, undefined, 1.5); }
    line(plain ? 'DIVER' : 'SUBMARINER', -3.9, 44, 600, undefined, 3); line('1000ft = 300m', -4.95, 34, 500, undefined, 1); if (plain) line('AUTOMATIC', -6.0, 28, 500, undefined, 1); else { line('SUPERLATIVE CHRONOMETER', -6.0, 28, 500, undefined, 1); line('OFFICIALLY CERTIFIED', -6.85, 28, 500, undefined, 1); }
    if (BRAND) { g.font = '500 21px Helvetica,Arial,sans-serif'; if ('letterSpacing' in g) g.letterSpacing = '0px'; for (const [t, s0] of [['SWISS', -1], ['MADE', 1]]) [...t].forEach((c, i) => { const a = s0 < 0 ? .125 - i * .022 : -.04 - i * .022; g.save(); g.rotate(a); g.fillText(c, 0, 13.35 * k); g.restore(); }); }
  }), f = face(1.2, 14.1, .215, 14.15, null, { mat: print(map) }); o.add(f); return inside(o);
}
// у стрелок тёмная кромка: иначе светлая стрелка теряется на белом
const rimmed = (b, g, z = 0, r) => { const [flat, edge] = twoTone(g, (n, i) => Math.abs(n.getZ(i)) + Math.abs(n.getZ(i + 1)) + Math.abs(n.getZ(i + 2)) > 2.999); return b.add(flat, 'handM', [0, 0, z], r).add(edge, 'handE', [0, 0, z], r); };
const framed = (b, outer, inner, z, t = .2) => { const q = outer.clone(); q.holes = [].concat(inner).map(i => new T.Path(i.getPoints(20).reverse())); rimmed(b, ext(q, t, .07, 24), z); for (const i of [].concat(inner)) b.add(ext(i, t * .8, .02, 24), 'lume', [0, 0, z]); };
function hhand(M) {
  const b = B(), Y = 5.35, R = 1.72, disc = new T.Shape(); disc.absarc(0, Y, R, 0, TAU); disc.holes.push(hole(0, Y, R - .27)); rimmed(b, ext(disc, .2, .06, 40)); const l = new T.Shape(); l.absarc(0, Y, R - .25, 0, TAU); b.add(ext(l, .15, .01, 40), 'lume');
  for (const a of [PI / 2, PI / 2 + TAU / 3, PI / 2 - TAU / 3]) b.add(box(R - .1, .2, .22, .03), 'handM', [Math.cos(a) * R / 2, Y + Math.sin(a) * R / 2, 0], [0, 0, a]);
  framed(b, poly([[-.52, 1.1], [.52, 1.1], [.52, Y - R + .1], [-.52, Y - R + .1]]), poly([[-.3, 1.5], [.3, 1.5], [.3, Y - R - .1], [-.3, Y - R - .1]]), 0); framed(b, poly([[-.62, Y + R - .08], [.62, Y + R - .08], [.5, Y + R + .55], [0, 8.75], [-.5, Y + R + .55]]), poly([[-.36, Y + R + .12], [.36, Y + R + .12], [.28, Y + R + .55], [0, 8.2], [-.28, Y + R + .55]]), 0);
  return b.add(tubeZ(.95, 1.5, -.12, .14), 'handM').done(M);
}
function mhand(M) { const b = B(); framed(b, poly([[-.42, 1.0], [.42, 1.0], [.66, 2.2], [.66, 11.6], [0, 13.0], [-.66, 11.6], [-.66, 2.2]]), poly([[-.4, 2.5], [.4, 2.5], [.4, 11.45], [0, 12.35], [-.4, 11.45]]), 0); return b.add(tubeZ(.48, 1.25, -.12, .14), 'handM').done(M); }
function shand(M) { const b = B(), Y = 9.0, d = new T.Shape(); d.absarc(0, Y, .72, 0, TAU); const l = new T.Shape(); l.absarc(0, Y, .52, 0, TAU); framed(b, d, l, 0, .16); return b.add(box(.22, Y - .7 + 4.2, .12, .03), 'handE', [0, (Y - .7 - 4.2) / 2, -.02]).add(box(.12, Y - .7 + 4.2, .12, .03), 'bright', [0, (Y - .7 - 4.2) / 2, .02]).add(box(.18, 13.4 - Y - .7, .12, .03), 'handE', [0, (13.4 + Y + .7) / 2, -.02]).add(box(.1, 13.4 - Y - .7, .12, .03), 'bright', [0, (13.4 + Y + .7) / 2, .02]).add(cyl(.62, .62, .16, 'z', 28), 'handM', [0, -4.3, 0]).add(lathe([[0, -.2], [.72, -.2], [.72, .06], [.6, .16], [0, .2]], 'z', 32), 'handM').done(M); }

/* ---------- корпус ---------- */
function twoTone(g, test) { const n = g.attributes.normal, keep = [[], []]; for (let i = 0; i < n.count; i += 3) keep[test(n, i) ? 0 : 1].push(i, i + 1, i + 2); return keep.map(l => { const q = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k], s = a.itemSize, d = new Float32Array(l.length * s); l.forEach((v, i) => { for (let c = 0; c < s; c++) d[i * s + c] = a.array[v * s + c]; }); q.setAttribute(k, new T.BufferAttribute(d, s)); } return q; }); }
function midcase(M) {
  const side = [[13.7, 23.7], [14.6, 21.8], [16.6, 17.6], [18.7, 12.4], [19.75, 7.6], [20.1, 5.6], [21.9, 5.0], [22.0, 3.7], [20.2, 3.1]], half = [...side, [20.05, 0]], R = half.concat(half.slice(0, -1).reverse().map(([x, y]) => [x, -y])), Lft = [[-13.7, -23.7], [-14.6, -21.8], [-16.6, -17.6], [-18.7, -12.4], [-19.75, -7.6], [-20.1, 0], [-19.75, 7.6], [-18.7, 12.4], [-16.6, 17.6], [-14.6, 21.8], [-13.7, 23.7]];
  const lug = (sx, sy) => { const l = [[10.15, 23.7], [10.15, 22], [10.15, 20.4], [10.15, 18.9], [10.15, 17.6]].map(([x, y]) => [x * sx, y * sy, .15]); return l; }, gap = s => { const a = Math.asin(10.15 / 20.3), out = []; for (let i = 1; i < 8; i++) { const q = a - 2 * a * i / 8; out.push([Math.sin(q) * 20.3, Math.cos(q) * 20.3 * s, .1]); } return out; };
  const pts = [...R.map(p => [...p, p[0] > 20.05 && Math.abs(p[1]) > 3.2 ? .5 : 5]), ...lug(1, -1), ...gap(-1), ...lug(-1, -1).reverse(), ...Lft.map(p => [...p, 5]), ...lug(-1, 1), ...gap(1).reverse(), ...lug(1, 1).reverse()]; for (const p of pts) if (Math.abs(Math.abs(p[1]) - 23.7) < .01) p[2] = .5;
  const s = soft(pts); s.holes.push(round(14.6, 96, T.Path, -1)); const Z0 = -6.2, Z1 = 2.7, g = ext(s, Z1 - Z0, .22, 10), [flat, wall] = twoTone(g, (n, i) => Math.abs(n.getZ(i)) + Math.abs(n.getZ(i + 1)) + Math.abs(n.getZ(i + 2)) > 2.999);
  for (const h of [flat, wall]) { const p = h.attributes.position, n = h.attributes.normal; h.translate(0, 0, (Z0 + Z1) / 2); for (let i = 0; i < p.count; i++) { const y = p.getY(i), d = Math.max(0, Math.abs(y) - 11.5), k = p.getZ(i) > (Z0 + Z1) / 2 ? .03 : .012, v = V(n.getX(i), n.getY(i) + n.getZ(i) * 2 * k * d * Math.sign(y), n.getZ(i)).normalize(); p.setZ(i, p.getZ(i) - k * d * d); n.setXYZ(i, v.x, v.y, v.z); } }      // ушки загибаются к запястью
  flat.userData.along = 'y';
  const b = B().add(flat, 'caseS').add(wall, 'caseP'); b.add(lathe([[14.45, 1.9], [15.1, 3.35], [15.6, 3.35], [15.6, 2.95], [18.8, 2.95], [18.8, 2.6], [14.6, 2.6], [14.45, 1.9]].reverse(), 'z', 96), 'caseP').add(lathe([[14.6, -6.1], [16.8, -6.1], [16.8, -6.75], [14.6, -6.75], [14.6, -6.1]].reverse(), 'z', 96), 'caseP').add(tubeZ(14.3, 14.8, -4.86, -3.7), 'caseP').add(cyl(1.7, 1.7, 1.2, 'x', 32), 'caseP', [20.4, 0, -1.9]).add(cyl(1.05, 1.05, .1, 'x', 24), 'dark', [21.02, 0, -1.9]);
  return b.done(M);
}
function crystal(M) {
  const b = B().add(lathe([[0, 1.9], [14.8, 1.9], [15.3, 1.75], [15.5, 1.4], [15.5, 0], [14.9, 0], [14.9, 1.0], [0, 1.0]].reverse(), 'z', 96), 'sapphire'), s = soft([[-3.4, -2.6], [3.4, -2.6], [3.4, 2.6], [-3.4, 2.6]], 1.9); b.add(ext(s, .5, .2, 16), 'sapphire', [WIN + .1, 0, 2.1]);
  // лупа увеличивает дату: в ней своя картинка, которая гаснет, если смотреть сбоку
  const o = new T.Group(), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 320; c.height = 240; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(6.4 * K, 4.8 * K), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })), n = V(), e = V(); m.position.set(...at(WIN + .1, 0, 2.4)); m.userData.noGhost = true; m.renderOrder = 2;
  m.onBeforeRender = (_, __, cam) => { n.set(0, 0, 1).transformDirection(m.matrixWorld); e.setFromMatrixPosition(cam.matrixWorld).sub(V().setFromMatrixPosition(m.matrixWorld)).normalize(); m.material.opacity = T.MathUtils.smoothstep(n.dot(e), .8, .9); };
  o.add(b.done(M), m); const out = inside(o); out.userData.loupe = { m, glass: M.sapphire, set(d) { if (d === this.d) return; this.d = d; g.clearRect(0, 0, 320, 240); g.fillStyle = '#060607'; g.beginPath(); g.roundRect(4, 4, 312, 232, 80); g.fill(); g.fillStyle = '#f3f3f1'; g.beginPath(); g.roundRect(42, 38, 236, 164, 10); g.fill(); g.fillStyle = '#111'; g.font = '600 144px "Helvetica Neue",Helvetica,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d, 160, 128); t.needsUpdate = true; } }; return out;
}
function bezel(M) {
  const o = new T.Group(), s = new T.Shape(), n = 60; for (let i = 0; i < n * 8; i++) { const a = i / (n * 8) * TAU, k = (i % 8) / 8, r = 20.35 - .42 * Math.max(0, Math.cos(k * TAU)) ** .7; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } s.closePath(); s.holes.push(hole(0, 0, 15.75));
  const b = B().add(turned(ext(s, 1.35, .12, 90), 'z'), 'caseP', [0, 0, .7]).add(lathe([[15.7, .1], [16.05, .1], [16.05, 2.2], [15.75, 2.25], [15.7, 2.1], [15.7, .1]], 'z', 96), 'caseP').add(lathe([[16.05, 2.12], [19.35, 1.62], [19.4, 1.5], [19.4, 1.2], [16.05, 1.2]].reverse(), 'z', 120), 'insertL').add(lathe([[19.4, 1.3], [19.75, 1.3], [19.7, 1.55], [19.45, 1.6], [19.4, 1.5]], 'z', 120), 'caseP').add(new T.SphereGeometry(.42, 20, 14), 'lume', [0, 18.2, 1.78]).add(cyl(.6, .6, .14, 'z', 24), 'caseP', [0, 18.2, 1.78]); o.add(b.done(M));
  const R = 19.4, k = 768 / R, map = inked(1536, 1536, g => { g.fillStyle = '#e8e9ea'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 60; i++) { if (i % 10 === 0) continue; if (i % 5 && i > 15) continue; g.save(); g.rotate(i * TAU / 60); const w = i % 5 ? 5 : 15, h = i % 5 ? 1.5 : 2.1; g.fillRect(-w / 2, -18.9 * k, w, h * k); g.restore(); } g.font = '600 92px "Helvetica Neue",Helvetica,Arial,sans-serif'; for (let i = 1; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.scale(1.12, 1); g.fillText(i * 10, 0, -17.65 * k); g.restore(); } g.beginPath(); g.moveTo(-1.75 * k, -19.0 * k); g.lineTo(1.75 * k, -19.0 * k); g.lineTo(0, -16.5 * k); g.fill(); });
  o.add(face(16.1, 19.3, r => 2.13 - (r - 16.05) * .1515 + .02, R, null, { mat: matcap('porcelain', { map, transparent: true, tint: [1.02, 1.03, 1.05], shade: [.7, .7, .7], polygonOffset: true, polygonOffsetFactor: -2 }) })); return inside(o);
}
const caseback = M => { const b = B(), s = new T.Shape(), n = 72; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * TAU, r = [17.0, 16.75, 16.55, 16.75][i % 4]; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } s.closePath(); s.holes.push(hole(0, 0, 14.2)); return b.add(turned(ext(s, 1.0, .1, 60), 'z'), 'caseP', [0, 0, -.45]).add(lathe([[0, -2.2], [13.6, -2.2], [14.6, -1.85], [15.6, -.95], [15.6, -.5], [14.4, -.5], [13.9, -1.5], [0, -1.5], [0, -2.2]], 'z', 96), 'caseS').add(lathe([[13.6, .9], [14.4, .9], [14.4, -.5], [13.6, -.5], [13.6, .9]].reverse(), 'z', 80), 'caseP').done(M); };
const clamps = M => { const o = new T.Group(); for (const [x, y] of CLAMPS) { const a = Math.atan2(y, x), s = new T.Shape(); s.absarc(0, 0, 14.56, a - .11, a + .11, false); s.absarc(0, 0, 12.1, a + .085, a - .085, true); s.closePath(); s.holes.push(hole(x, y, .3)); o.add(B().add(ext(s, .4, .05, 16), 'polish', [0, 0, -5.07]).done(M)); } return o; };
function crown(M) {      // ось X, начало у посадки в корпус
  const o = new T.Group(), s = new T.Shape(), n = 30; for (let i = 0; i < n * 6; i++) { const a = i / (n * 6) * TAU, r = 3.3 - .22 * (i % 6 < 3 ? 1 : 0); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } s.closePath(); const g = ext(s, 2.9, .22, 8); g.rotateY(PI / 2); g.userData.axis = 'x'; delete g.userData.along;
  const b = B().add(g, 'caseP', [2.1, 0, 0]).add(lathe([[0, 3.5], [2.6, 3.5], [2.9, 3.4], [2.9, 3.0], [0, 3.0]].reverse(), 'x', 48), 'caseP').add(cyl(1.0, 1.0, 1.6, 'x', 28), 'polish', [-.2, 0, 0]).add(cyl(.42, .42, 7.4, 'x', 20), 'ground', [-4.4, 0, 0]).add(cyl(.62, .62, .9, 'x', 4), 'ground', [-7.4, 0, 0]); o.add(b.done(M));
  if (BRAND) { const m = new T.Mesh(new T.PlaneGeometry(3.4 * K, 3.4 * K), matcap('satin', { map: inked(256, 256, g => { g.fillStyle = '#777'; coronet(g, 0, 4, 3.6); }), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.x = 3.52 * K; m.rotation.y = PI / 2; m.userData.noGhost = true; o.add(m); } return o;
}
// браслет Oyster: концевое звено повторяет корпус, дальше ряды по три звена уходят дугой к запястью
const swell = (g, w, l) => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) if (Math.abs(n.getZ(i)) > .7) { const v = V(n.getX(i) + p.getX(i) / w * .5, n.getY(i) + p.getY(i) / l * .3, n.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } g.userData.along = 'y'; delete g.userData.axis; return g; };      // звенья чуть выпуклые: блик по ним перетекает
const strap = dir => M => inside(links(dir, M)), links = (dir, M) => {
  const b = B(), W = 19.8, n = 6, L = 6.1, R = 20.5; let y = 20.4, z = -.95, a = -.4; const place = (g, x, cy, cz, tilt) => b.add(g, 'caseS', [x, dir * cy, cz], [dir * tilt, 0, 0]);
  const arc = (x0, x1, top) => soft([[x1, top, .3], [x0, top, .3], ...Array.from({ length: 13 }, (_, i) => { const x = x0 + (x1 - x0) * i / 12; return [x, Math.sqrt(R * R - x * x) - 20.4, .1]; })].map(([x, q, k]) => [x * dir, q * dir, k]), .3);
  for (const [x0, x1, top, th] of [[-W / 2, -4.05, 3.2, 2.7], [4.05, W / 2, 3.2, 2.7], [-3.95, 3.95, 5.6, 2.95]]) place(swell(ext(arc(x0, x1, top), th, .22, 8), (x1 - x0), 5), 0, y, z, a);
  y += Math.cos(a) * 3.35; z += Math.sin(a) * 3.35; a -= .12;
  for (let i = 0; i < n; i++) {
    const w = W - i * .26, c = w * .4, e = (w - c) / 2 - .1, put = (g, x, d) => place(g, x, y + Math.cos(a) * d, z + Math.sin(a) * d, a);
    for (const s of [-1, 1]) put(swell(box(e, L - .14, 2.7, .45), e, L), s * (c / 2 + .1 + e / 2), L / 2); if (i < n - 1) put(swell(box(c, L - .14, 2.95, .5), c, L), 0, L / 2 + 2.4);
    b.add(cyl(.62, .62, w - .5, 'x', 16), 'caseP', [0, dir * y, z]); y += Math.cos(a) * L; z += Math.sin(a) * L; a -= .235;
  }
  return b.done(M);
};

const MAKE = { plate, barrel: drum, spring: mainspring, lid, great, third, seconds, escape, trainbr, barbr, crownwh, ratchet, fork, forkbr, balance, balbr, revA: reverser, revB: reverser, redu, autobr, rotor, setting, cannon, minwh, hourwh, datewh, calpl, datering, dial: dialM, hhand, mhand, shand, case: midcase, crystal, bezel, back: caseback, clamps, crown, strapA: strap(1), strapB: strap(-1) };
const Z = z => at(0, 0, z), HOME = { plate: Z(0), barrel: at(...BAR, -1.5), spring: at(...BAR, -2.12), lid: at(...BAR, -2.92), great: at(...GREAT, -3.2), third: at(...THIRD, -3.48), seconds: at(0, 0, -3.72), escape: at(...ESC, -2.2), trainbr: Z(0), barbr: Z(0), crownwh: at(...CROWNW, -4.93), ratchet: at(...BAR, -4.94), fork: at(...FORK, -2.2), forkbr: Z(0), balance: at(...BAL, -3.0), balbr: Z(0), revA: at(...REVA, -5.62), revB: at(...REVB, -5.62), redu: at(...REDU, -6.06), autobr: Z(0), rotor: Z(0), setting: Z(0), cannon: Z(0), minwh: at(...MINW, .32), hourwh: Z(0), datewh: at(...DATEW, .74), calpl: Z(0), datering: Z(1.4), dial: Z(1.84), hhand: Z(2.42), mhand: Z(2.8), shand: Z(3.14), case: Z(0), crystal: Z(3.0), bezel: Z(2.94), back: Z(-6.75), clamps: Z(0), crown: at(21.1, 0, -1.9), strapA: Z(0), strapB: Z(0) };

/* ---------- уровень ---------- */
const bk = (o = {}) => ({ az: 164, el: 22, r: 5.1, t: [0, 0, -.9], ...o }), fr = (o = {}) => ({ az: -12, el: 20, r: 5.1, t: [0, 0, .4], ...o }), wide = { az: -20, el: 18, r: 7.6, t: [0, 0, 0] }, OUTB = z => [0, 0, -z], scr = (list, z, d, look = 'slim', s = 1) => list.map(([x, y]) => ({ p: at(x, y, z), d: [0, 0, d], s, look }));
const BK = [0, PI, 0], HAND = { hub: Z(2.6) };
const LEVEL = {
  overview: { az: -24, el: 17, r: 9.4, h: 1.2, t: [0, 0, -1] }, title: { az: -24, el: 17, r: 9.4, h: 1.44, t: [0, 0, -1] }, idle: 'Running on your local time', driver: 'driver', flips: [6, 9], wonTitle: 'It’s ticking!', wonWait: 3.4, won: ['It’s ticking!', 'The hands moved to your local time'],
  unpack: sim => { sim.still = false; },
  trays: [['barrel', 'plate', 'spring', 'lid'], ['third', 'great', 'escape', 'seconds'], ['barbr', 'trainbr', 'crownwh', 'ratchet'], ['fork', 'balance', 'forkbr', 'balbr'], ['redu', 'revA', 'revB', 'autobr'], ['rotor'], ['hourwh', 'cannon', 'setting', 'minwh'], ['calpl', 'datewh', 'datering', 'dial'], ['shand', 'hhand', 'mhand'], ['crystal', 'case', 'bezel'], ['crown', 'clamps', 'back'], ['strapA', 'strapB']],
  parts: {
    plate: { name: 'Main plate', task: 'Place the main plate', tip: 'Drag it onto the blue outline', first: 'main plate', snd: 'wbridge', needs: [], ins: OUTB(3), show: [0, PI - .2, 0], view: bk() },
    barrel: { name: 'Barrel', task: 'Fit the barrel', first: 'barrel', snd: 'wwheel', needs: ['plate'], ins: OUTB(2.4), show: BK, view: bk() },
    spring: { name: 'Mainspring', task: 'Lay in the mainspring', first: 'mainspring', snd: 'thin', needs: ['barrel'], ins: OUTB(2.4), show: BK, view: bk({ r: 3.6, t: at(3.2, 6, -2) }), turn: { key: 'coil', pitch: .36, win: [.96, 1.01], axis: [0, 0, -1], hub: at(...BAR, -2.6), reach: 4, hum: 'wwind', end: 'wbridge', task: 'Coil the mainspring', tip: 'Keep turning until it drops into the barrel', good: 'It’s in', view: bk({ r: 3.6, el: 30, t: at(3.2, 6, -2) }) } },
    lid: { name: 'Barrel cover', task: 'Close the barrel', first: 'barrel cover', snd: 'thin', needs: ['spring'], ins: OUTB(2), show: BK, view: bk({ r: 3.9, t: at(3, 5, -2) }), ...click([0, 0, -.1], { points: [90, 210, 330].map(a => ({ p: at(BAR[0] + Math.cos(a * PI / 180) * 4.6, BAR[1] + Math.sin(a * PI / 180) * 4.6, -3), d: OUTB(1) })), task: 'Press the cover in all around', time: .2, snd: 'wbezel' }) },
    great: { name: 'Great wheel', task: 'Fit the great wheel', first: 'great wheel', snd: 'wwheel', needs: ['lid'], ins: OUTB(2.2), show: BK, view: bk({ r: 4.2, t: at(-1, 3, -2) }) },
    third: { name: 'Third wheel', task: 'Fit the third wheel', first: 'third wheel', snd: 'wwheel', needs: ['great'], ins: OUTB(2.2), show: BK, view: bk({ r: 4.2, t: at(-1, 3, -2) }) },
    seconds: { name: 'Seconds wheel', task: 'Insert the seconds wheel', tip: 'The long pivot goes through to the hand', first: 'seconds wheel', snd: 'wwheel', needs: ['third'], ins: OUTB(2.6), show: [.25, PI - .5, 0], view: bk({ r: 4.2, t: at(-1, 2, -2) }) },
    escape: { name: 'Escape wheel', task: 'Fit the escape wheel', first: 'escape wheel', snd: 'wwheel', needs: ['plate'], ins: OUTB(2.2), show: BK, view: bk({ r: 4.2, t: at(-1, 0, -2) }) },
    trainbr: { name: 'Train bridge', task: 'Cover the wheels with the bridge', first: 'train bridge', snd: 'wbridge', needs: ['escape', 'seconds'], ins: OUTB(2.6), show: BK, view: bk(), rock: { axis: [0, 0, 1], d: OUTB(1), a: .035, travel: .12, n: 5, tick: 'wtick', snd: 'wbridge', task: 'Nudge it until the pivots drop in' }, bolts: scr(TRAINS, -4.78, -1) },
    barbr: { name: 'Barrel bridge', task: 'Cover the barrel with the bridge', first: 'barrel bridge', snd: 'wbridge', needs: ['trainbr'], ins: OUTB(2.6), show: BK, view: bk(), bolts: scr(BARS, -4.78, -1) },
    crownwh: { name: 'Crown wheels', task: 'Fit the crown wheels', first: 'crown wheels', snd: 'wwheel', needs: ['barbr'], ins: OUTB(2), show: BK, view: bk({ r: 4, t: at(5, 4, -4) }), bolts: [...scr([CROWNW], -5.2, -1, 'slim', .9), ...scr([[CROWNW[0] - .8, CROWNW[1] + 2.95]], -5.2, -1, 'slim', .75)] },
    ratchet: { name: 'Ratchet wheel', task: 'Fit the ratchet wheel', first: 'ratchet wheel', snd: 'wwheel', needs: ['crownwh'], ins: OUTB(2), show: BK, view: bk({ r: 4, t: at(5, 5, -4) }), bolts: scr([BAR], -5.2, -1, 'slim', 1.35).map(b => ({ ...b, len: .62 })) },
    fork: { name: 'Pallet fork', task: 'Fit the pallet fork', first: 'pallet fork', snd: 'wwheel', needs: ['trainbr'], ins: OUTB(2), show: BK, view: bk({ r: 3.2, t: at(-.8, -4.6, -2) }) },
    forkbr: { name: 'Pallet bridge', task: 'Cover the pallet fork', first: 'pallet bridge', snd: 'wbridge', needs: ['fork'], ins: OUTB(2), show: BK, view: bk({ r: 3.2, t: at(-.8, -4.6, -2) }), bolts: scr([[-3.2, -5.6], [1.4, -4.6]], -2.77, -1, 'slim', .7) },
    balance: { name: 'Balance and hairspring', task: 'Lower the balance in', tip: 'The heart of the watch. Gently', first: 'balance', snd: 'thin', needs: ['forkbr'], slow: 1, ins: OUTB(2.2), show: BK, view: bk({ r: 3.8, t: at(.4, -6, -2.6) }) },
    balbr: { name: 'Balance bridge', task: 'Cover the balance with the bridge', first: 'balance bridge', snd: 'wbridge', needs: ['balance', 'ratchet'], ins: OUTB(2.4), show: BK, view: bk({ r: 4.2, t: at(.4, -5, -3) }), bolts: scr(BALS, -4.83, -1),
      turn: { var: 'ratch', free: true, axis: [0, 0, -1], hub: at(...BAR, -5.1), dial: at(...BAR, -5.6), r: 1.75, reach: 3.4, turns: 1.5, hum: 'wwind', clicks: 18, end: 'wtick', task: 'Wind the mainspring a little', tip: 'Turn it, the balance comes alive', view: bk({ el: 26 }) }, },
    redu: { name: 'Winding wheel', task: 'Fit the winding wheel', first: 'winding wheel', snd: 'wwheel', needs: ['revA', 'revB'], ins: OUTB(2), show: BK, view: bk({ t: at(2, 2, -5) }) },
    ...Object.fromEntries(['revA', 'revB'].map((id, i) => [id, { name: 'Reversing wheel', task: i ? 'Fit the second red wheel' : 'Fit the red wheel', tip: i ? undefined : 'It lets the rotor wind both ways', first: 'red wheels', snd: 'wwheel', needs: ['balbr'], twin: 'rev', ins: OUTB(2), show: BK, view: bk({ t: at(2, 2, -5) }) }])),
    autobr: { name: 'Automatic bridge', task: 'Cover it with the bridge', first: 'automatic bridge', snd: 'wbridge', needs: ['redu'], ins: OUTB(2.4), show: BK, view: bk({ t: at(1, 1, -5) }), bolts: scr(AUTOS, -6.98, -1).map(b => ({ ...b, len: .84 })) },
    rotor: { name: 'Rotor', task: 'Put on the rotor', tip: 'Its swing winds the watch', first: 'rotor', snd: 'wbridge', needs: ['autobr'], ins: OUTB(2.8), show: [.1, PI, .4], view: bk({ el: 26 }), after: bk({ el: 26 }), bolts: [{ ...scr([[0, 0]], -8.02, -1, 'blue', 1.3)[0], host: P => P.rotor.obj }], turn: { var: 'rot', free: true, axis: [0, 0, -1], hub: Z(-7.6), dial: Z(-8.4), r: 2.4, reach: 5, turns: 1, clicks: 16, tick: 'wtick', end: 'wrotor', task: 'Swing the rotor', tip: 'Any wrist movement winds the watch', view: bk({ el: 26 }) } },
    setting: { name: 'Setting mechanism', task: 'Fit the setting mechanism', first: 'setting mechanism', snd: 'wbridge', needs: ['rotor'], ins: [0, 0, 2.4], show: [0, 0, 0], view: fr(), bolts: scr([[10.4, -8.0], [7.6, 3.2]], .4, 1, 'slim', .9) },
    cannon: { name: 'Cannon pinion', task: 'Fit the cannon pinion', tip: 'It will carry the minute hand', first: 'cannon pinion', snd: 'wtight', needs: ['setting'], ins: [0, 0, 2.4], show: [.4, .5, 0], view: fr({ r: 4.4 }), ...click([0, 0, .16], { points: [{ p: Z(3), d: [0, 0, 1] }], task: 'Press it down onto the shaft', time: .5, snd: 'wtight' }) },
    minwh: { name: 'Minute wheel', task: 'Fit the minute wheel', first: 'minute wheel', snd: 'wwheel', needs: ['cannon'], ins: [0, 0, 2.2], show: [0, 0, 0], view: fr({ r: 4.4 }) },
    hourwh: { name: 'Hour wheel', task: 'Put on the hour wheel', first: 'hour wheel', snd: 'wwheel', needs: ['minwh'], ins: [0, 0, 2.4], show: [.1, .3, 0], view: fr({ r: 4.4 }) },
    datewh: { name: 'Date wheel', task: 'Fit the date wheel', first: 'date wheel', snd: 'wwheel', needs: ['hourwh'], ins: [0, 0, 2.2], show: [0, 0, 0], view: fr() },
    calpl: { name: 'Calendar plate', task: 'Cover it with the calendar plate', first: 'calendar plate', snd: 'wbridge', needs: ['datewh'], ins: [0, 0, 2.6], show: [0, .2, 0], view: fr(), bolts: scr(CALS, 1.64, 1, 'blue', .85).map(b => ({ ...b, len: .85 })) },
    datering: { name: 'Date disc', task: 'Lay in the date disc', first: 'date disc', snd: 'thin', needs: ['calpl'], ins: [0, 0, 2.2], show: [0, 0, 0], view: fr(), align: { key: 'dateOff', off: 1.35, lift: .25, dir: [0, 0, 1], teeth: 31, win: .06, reach: 5, marks: [['calpl'], ['datering']], guide: [1.35, .02, 2.95], task: `Set the date: ${TODAY}`, tip: 'Today’s date goes to the window', tick: 'tooth', snd: 'wtight', view: fr({ az: -6, el: 10, r: 4.9 }) } },
    dial: { name: 'Dial', task: 'Fit the dial', first: 'dial', snd: 'whand', needs: ['datering'], ins: [0, 0, 2.6], show: [0, 0, 0], view: fr(), ...click([0, 0, .13], { points: FEET.map(p => ({ p: at(...p, 2.1), d: [0, 0, 1] })), task: 'Press its two feet into the plate', time: .3, snd: 'wcrystal' }) },
    hhand: { name: 'Hour hand', task: 'Fit the hour hand', first: 'hour hand', snd: 'whand', needs: ['dial'], ins: [0, 0, 2.2], show: [0, 0, -.4], view: fr(), align: { key: 'hOff', off: -.95, teeth: 60, win: .035, reach: 5, marks: [['dial', at(0, 11.0, .4)], ['hhand', at(0, 8.7, .1)]], guide: [PI / 2 - .95, PI / 2, 2.6], task: 'Set it to twelve', tip: 'Stop it at the triangle', tick: 'wtick', snd: 'wtight', view: fr({ az: -5, el: 8, r: 4.9 }) } },
    mhand: { name: 'Minute hand', task: 'Fit the minute hand', first: 'minute hand', snd: 'whand', needs: ['hhand'], ins: [0, 0, 2.2], show: [0, 0, -.4], view: fr(), align: { key: 'mOff', off: 1.1, teeth: 60, win: .03, reach: 5, marks: [['dial', at(0, 11.0, .4)], ['mhand', at(0, 12.4, .1)]], guide: [PI / 2 + 1.1, PI / 2, 3.2], task: 'Set it to twelve too', tip: 'Both hands should line up', tick: 'wtick', snd: 'wtight', view: fr({ az: -5, el: 8, r: 4.9 }) } },
    shand: { name: 'Seconds hand', task: 'Fit the seconds hand', tip: 'It starts right away', first: 'seconds hand', snd: 'whand', needs: ['mhand'], ins: [0, 0, 2.2], show: [0, 0, -.4], view: fr(), after: fr({ az: -5, el: 8 }) },
    case: { name: 'Case', task: 'Put on the case', first: 'case', snd: 'case', take: 'steel', heavy: 1, needs: ['shand'], ins: [0, 0, 3.6], rail: 3, show: [0, .25, 0], view: wide },
    crystal: { name: 'Sapphire crystal', task: 'Fit the crystal', tip: 'The lens sits over the date', first: 'crystal', snd: 'wcrystal', take: 'glass', needs: ['case'], ins: [0, 0, 2.6], show: [0, .4, 0], view: { ...wide, r: 6.6 }, ...click([0, 0, .16], { points: [-1, 1].map(s => ({ p: at(0, s * 11, 4.8), d: [0, 0, 1] })), task: 'Press it into the gasket', time: .45, snd: 'wcrystal' }) },
    bezel: { name: 'Bezel', task: 'Fit the bezel', first: 'bezel', snd: 'wbezel', take: 'steel', needs: ['crystal'], ins: [0, 0, 2.6], show: [0, .3, 0], view: { ...wide, r: 6.6 }, ...click([0, 0, .2], { points: [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, y]) => ({ p: at(x * 17.6, y * 17.6, 4.8), d: [0, 0, 1] })), task: 'Press all around until it snaps', time: .22, snd: 'wbezel' }), turn: { var: 'bez', hub: Z(4.6), dial: Z(5.4), r: 6.5, reach: 7, turns: 1, clicks: 60, tick: 'wbezel', end: 'wbezel', task: 'Try the bezel', tip: 'One full turn counterclockwise', view: { az: -8, el: 12, r: 7.4, t: [0, 0, 1] } } },
    back: { name: 'Case back', task: 'Fit the case back', first: 'case back', snd: 'case', take: 'steel', heavy: 1, needs: ['clamps'], ins: OUTB(3), show: [0, PI - .3, 0], view: { az: 162, el: 18, r: 7, t: [0, 0, -1] }, twist: { d: [0, 0, -1], travel: .32, turns: 4, time: 2.6, task: 'Screw down the case back' } },
    clamps: { name: 'Casing clamps', task: 'Turn it over. Fit the two clamps', tip: 'They lock the movement in the case', first: 'casing clamps', snd: 'thin', needs: ['crown'], ins: OUTB(2), each: o => o.children.map(g => ({ o: g, d: OUTB(1), len: 2 })), show: [.2, PI - .3, 0], view: { az: 164, el: 20, r: 6, t: at(0, 3, -3) }, bolts: scr(CLAMPS, -5.28, -1, 'slim', .95) },
    crown: { name: 'Crown', task: 'Insert the crown', first: 'crown', snd: 'wtight', take: 'steel', needs: ['bezel'], ins: [3.4, 0, 0], rail: 2.6, show: [0, -.5, 0], view: { az: -46, el: 16, r: 5.6, t: at(17, 0, -1) }, twist: { d: [1, 0, 0], travel: .5, turns: 4, time: 2.2, task: 'Screw down the crown' } },
    ...Object.fromEntries([['strapA', 1], ['strapB', -1]].map(([id, s]) => [id, { name: 'Bracelet', task: s > 0 ? 'Attach the upper bracelet' : 'Now the lower one', first: 'bracelet', snd: 'wbracelet', take: 'steel', heavy: 1, needs: s > 0 ? ['back'] : ['strapA'], ins: [0, s * 3, 0], show: [0, .3, 0], view: { az: -20, el: s > 0 ? 24 : 6, r: 9.6, t: at(0, s * 10, -3) }, ...click([0, s * .22, 0], { points: [-1, 1].map(q => ({ p: at(q * 9.2, s * 21.4, .2), d: [0, 0, 1] })), task: 'Click both ends of the spring bar in', time: .25, snd: 'wbracelet' }) }])),
  },
  service: [],
  start: { task: 'Wind the watch', tip: 'Three turns of the crown', view: { az: -66, el: 12, r: 5, t: at(17, 0, -1.9) }, hub: at(24, 0, -1.9), dial: at(25, 0, -1.9), r: 2.6, axis: [1, 0, 0], dir: 1 },
};
LEVEL.order = ['plate', 'barrel', 'spring', 'lid', 'great', 'third', 'seconds', 'escape', 'trainbr', 'barbr', 'crownwh', 'ratchet', 'fork', 'forkbr', 'balance', 'balbr', 'revA', 'revB', 'redu', 'autobr', 'rotor', 'setting', 'cannon', 'minwh', 'hourwh', 'datewh', 'calpl', 'datering', 'dial', 'hhand', 'mhand', 'shand', 'case', 'crystal', 'bezel', 'crown', 'clamps', 'back', 'strapA', 'strapB'];

/* ---------- ход: 28 800 полуколебаний в час, восемь ударов в секунду ---------- */
const DAY = 86400, near = (a, m) => ((a % m) + m) % m;
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.fast = 0; this.reset(); }
  reset() { Object.assign(this, { fast: 0, th: 0, w: 0, still: true, ready: false, running: false, coil: 0, ratch: 0, wind: 0, bez: 0, dateOff: 0, hOff: 0, mOff: 0, rot: 0, rotW: 0, beat: 0, run0: 0, sec0: null, t: 10 * 3600 + 540, sec: 31, extra: 0, link: 0, fires: 0, flash: 0, alive: false, amp: 0 }); }
  stop() { this.running = false; }
  run() { Object.assign(this, { still: false, running: true, alive: true, amp: 1, link: 1, extra: 0 }); this.clock(1); }
  hand(d, t) { this[t.var || 'th'] += d; if (t.var === 'rot') this.rotW = 0; if (t.var === 'ratch') this.amp = Math.min(1, Math.max(this.amp, (this.ratch - 5) / 4)); return d; }
  kick(d) { if (!this.ready || this.running) return; this.wind += d; if (Math.floor(this.wind / .42) !== Math.floor((this.wind - d) / .42)) { this.b.sound('wtick', .9, .8); this.b.buzz(6); } if (this.wind > TAU * 3) { this.running = true; this.b.started(); } }
  progress() { return this.wind / TAU / 3; }
  // показания: плавно догоняют настоящее время, секундная — с шагом в восьмую долю секунды
  clock(k) {
    const d = new Date(), real = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000 + this.extra, half = DAY / 2; let e = near(real - this.t, half); if (e > half - 60) e -= half; this.t += e * k; let s = near(real - this.sec, 60); if (s > 58) s -= 60; this.sec += s * Math.min(1, k * 1.6); this.day = near(d.getDate() - 1 + Math.floor(real / DAY), 31) + 1;
  }
  step(dt) {
    const p = this.p; if (this.still) return; if (!this.alive && (this.running || p.revA.placed || p.setting.placed || (this.ratch > TAU * 1.4))) this.alive = true; if (this.alive) this.amp = Math.min(1, this.amp + dt * .8);
    if (this.running) { this.extra += dt * this.speed(); this.link = Math.min(1, this.link + dt * .45); this.clock(this.fast > .01 || this.link >= 1 ? 1 : 1 - Math.exp(-dt * (1 + this.link * 7))); }
    if (this.alive) { const n = Math.floor(this.beat * 8); this.beat += dt; if (Math.floor(this.beat * 8) !== n && this.speed() < 3) this.b.sound('wtick', (this.running ? .3 : .42) * this.amp, n % 2 ? 1 : 1.09); }
    if (this.rotW || p.rotor.placed) { this.rotW += (-Math.sin(this.rot) * 9 - this.rotW * .55) * dt; this.rot += this.rotW * dt; }
  }
  speed() { return this.fast < .02 ? 0 : 40 * 200 ** this.fast; }
  pose() {
    const o = this.p, live = this.alive && !this.still, b8 = Math.floor(this.beat * 8) / 8, fine = this.beat, s = this.running ? this.t : b8, go = this.running && this.speed() ? this.t : b8;       // колёса идут толчками вместе со спуском
    const spin = (id, a) => { if (o[id].placed) o[id].obj.rotation.z = a; };
    spin('seconds', -go * TAU / 60); spin('escape', go * TAU / 60 * 16); spin('third', go * TAU / 60 / 8); spin('great', -go * TAU / 3600); if (o.barrel.placed) for (const k of ['barrel', 'lid']) spin(k, go * TAU / 21600); spin('ratchet', -this.ratch - this.wind * .5); spin('crownwh', 0);
    const th = live ? Math.sin(fine * TAU * 4) * 2.35 * this.amp : 0; if (o.balance.obj.userData.wheel) { o.balance.obj.userData.wheel.rotation.z = th; if (live || !this.hair) { this.hair = 1; o.balance.obj.userData.coil.set(.55, 3.35, 12, 0, th, 1); } }
    if (o.fork.placed) o.fork.obj.userData.lever.rotation.z = o.fork.obj.userData.dir + (live ? (Math.sin(fine * TAU * 4) > 0 ? 1 : -1) * .09 : .09);
    const c = o.lid.placed || this.still ? 1 : this.coil; if (c !== this.c0) { this.c0 = c; const k = o.spring.obj.userData.coil; k.set(1.05 + (1 - c) * .5, 5.25 + (1 - c) * 1.35, 5.5 + c * 3, 0, 0); } if (o.spring.placed && !(this.still || o.lid.placed)) o.spring.obj.position.z = HOME.spring[2] - (1 - Math.min(1, Math.max(0, (c - .82) / .14))) * 1.0 * K; else if (o.spring.placed) o.spring.obj.position.z = HOME.spring[2];
    spin('revA', this.rot * 2.1); spin('revB', -this.rot * 2.1); spin('redu', this.rot * .5); if (o.rotor.placed) o.rotor.obj.rotation.z = this.rot;
    if (o.datering.placed) o.datering.obj.rotation.z = -((this.day || TODAY) - 1) * TAU / 31 + this.dateOff; spin('bezel', this.bez);
    const t = this.running || this.still ? this.t : b8, hr = t / 43200 * TAU, mn = t / 3600 * TAU; spin('hhand', -hr + this.hOff); spin('mhand', -mn + this.mOff); spin('hourwh', -hr); spin('cannon', -mn); spin('minwh', mn * .57); spin('datewh', hr / 2);
    if (o.shand.placed) { if (this.running && this.link > .02) o.shand.obj.rotation.z = -(this.speed() ? this.t : Math.floor(this.sec * 8) / 8) / 60 * TAU; else if (this.still) o.shand.obj.rotation.z = -31 / 60 * TAU; else { this.sec0 ??= b8; this.sec = b8 - this.sec0; o.shand.obj.rotation.z = -this.sec / 60 * TAU; } } else this.sec0 = null;
    if (o.crown.placed) o.crown.obj.rotation.x = this.wind;
    const u = o.crystal.obj.userData.loupe; if (u) { const c = o.crystal.placed ? .06 : .5; if (u.glass.opacity !== c) { u.glass.opacity = c; u.glass.color.set(o.crystal.placed ? 0xf4f8fb : 0xa9bccb); } u.m.visible = o.crystal.placed && o.datering.placed; u.set(this.day || TODAY); }
  }
}

export const watch = {
  id: 'watch', short: 'Watch', words: { apart: 'The watch will come apart into pieces.', go: 'View', take: 'wpick', heavy: 'steel' }, name: plain ? 'Diver’s Watch' : 'Submariner', about: plain ? 'Automatic, wound by your wrist' : 'Caliber 3135, automatic', price: 0, rate: 0, looks,
  level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['caseP', 'caseS', 'dialL', 'insertL'], body: { c: [0, 0, -1], w: 7, d: 4, low: 11 },
  sounds: 'case flip thin glass wtick wpick wscrew wtight wwheel wbridge whand wcrystal wbezel wbracelet wrotor wwind'.split(' '), note: plain ? '' : 'Unofficial model, not affiliated with Rolex',
  controls: [{ label: 'Speed up time', min: 0, max: 1, step: .01, value: 0, set: (s, v) => { s.fast = v; if (!v) { s.extra = 0; s.link = .3; } } }, { label: 'See-through case' }],
};
