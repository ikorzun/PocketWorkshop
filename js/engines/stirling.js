// Мотор 2: двигатель Стирлинга на свечке. Размеры с чертежей Stirling '60' (Jeroen Jonkman, 1:1, мм).
// X — от вала к свече, Y — вверх, Z — вал. Геометрия в миллиметрах, K переводит их в единицы сцены.
import * as T from '../../vendor/three.js';
import { cyl, lathe, box, ext, poly, hole, turned, Build, flame } from '../kit.js';

const PI = Math.PI, K = .09, at = (x, y, z) => [(x - 51) * K, (y + 10) * K, (z - 11) * K];     // начало: пол верхней стороны нижней платформы, ось вала x = 0, ось цилиндра z = 0
const R = 9, LINK = 37.5, BEAM = 32, UP = 53.5, DROP = 27, SHAFT = 81, PIVOT = SHAFT + 53.5, LOW = .15, RISE = 14;
const B = () => new Build(K), up = [-PI / 2, 0, 0];
const ring = (r, a, h) => { const s = new T.Shape(); s.absarc(0, 0, r, a, PI - a, false); s.closePath(); return ext(s, h, .15); };      // сегмент круга: стенка сквозного паза

// один палец кривошипа ведёт оба шатуна: горизонтальный к вытеснителю и вертикальный к коромыслу — отсюда сдвиг в четверть оборота
function solve(th) {
  const px = R * Math.cos(th), py = R * Math.sin(th), dx = px + Math.sqrt(LINK ** 2 - py ** 2); let f = 0;
  for (let i = 0; i < 6; i++) { const ex = BEAM - BEAM * Math.cos(f); f = Math.asin((py + Math.sqrt(UP ** 2 - (ex - px) ** 2) - 53.5) / BEAM); }
  const ex = BEAM - BEAM * Math.cos(f), ey = 53.5 + BEAM * Math.sin(f), fx = BEAM + BEAM * Math.cos(f), fy = 53.5 - BEAM * Math.sin(f), py2 = fy - Math.sqrt(DROP ** 2 - (fx - 64) ** 2);
  return { px, py, dx, f, link: Math.asin(py / LINK), rod: Math.atan2(px - ex, ey - py), y: py2, tilt: -Math.asin((fx - 64) / DROP) };
}
const S0 = solve(0);

/* ---------- детали ---------- */
const plate = (a, b, h, cove) => M => {
  const e = (x, y) => new T.Shape().absellipse(0, 0, x, y, 0, PI * 2);
  return B().add(ext(e(a, b), h - cove, .8, 64), 'walnut', [0, (h - cove) / 2, 0], up).add(ext(e(a - cove, b - cove), cove + .6, .3, 64), 'walnut', [0, h - cove / 2 - .3, 0], up).done(M);
};
function central(M) {
  const b = B().add(lathe([[0, 0], [10.2, 0], [10.75, .6], [10.75, 12.4], [9.6, 14], [8.75, 14.4], [8.75, 22.6], [7.4, 24], [7, 24.6], [7, 34.8], [0, 34.8]]), 'brass').add(lathe([[0, 45.2], [7, 45.2], [7, 60.4], [5.4, 62], [3.5, 62.4], [3.5, 88.2], [4.4, 89], [0, 89]]), 'brass');
  for (const s of [1, -1]) b.add(ring(7, .483, 10.6), 'brass', [0, 40, 0], [-PI / 2, 0, s > 0 ? 0 : PI]).add(ring(5, .19, 9), 'brass', [0, 93.5, 0], [-PI / 2, 0, s > 0 ? 0 : PI]);
  return b.done(M);
}
const post = M => B().add(lathe([[0, 0], [9.4, 0], [10, .6], [10, 8], [9, 9], [7.85, 9.4], [7.85, 17], [6.9, 18], [5.7, 18.4], [5.7, 26], [4.8, 27], [3.4, 27.4], [3.4, 35.5], [0, 35.5]]), 'brass').add(cyl(1.5, 1.5, 2, 'y', 16), 'ground', [0, 36, 0]).done(M);
function housing(M) {
  const b = B().add(lathe([[5.1, -11.5], [5.6, -11.5], [6, -11.1], [6, 11.1], [5.6, 11.5], [5.1, 11.5], [5.1, -11.5]], 'z'), 'brass').add(cyl(4, 4, 3, 'y', 24), 'brass', [0, -5.4, 0]);
  for (const s of [1, -1]) b.add(lathe([[2.6, -.2], [4.4, -.2], [4.4, .2], [2.6, .2], [2.6, -.2]], 'z', 40), 'dark', [0, 0, s * 11]).add(lathe([[4.1, -.3], [5.05, -.3], [5.05, .3], [4.1, .3], [4.1, -.3]], 'z', 40), 'steel', [0, 0, s * 11.1]).add(lathe([[2.05, -.3], [2.9, -.3], [2.9, .3], [2.05, .3], [2.05, -.3]], 'z', 40), 'steel', [0, 0, s * 11.1]);
  return b.done(M);
}
function crank(M) {
  const a = Math.asin(9.25 / 12.5), s = new T.Shape(); s.absarc(R, 0, 2.9, -PI / 2, PI / 2, false); s.lineTo(-Math.cos(a) * 12.5, 9.25); s.absarc(0, 0, 12.5, PI - a, PI + a, false); s.closePath();
  return B().add(ext(s, 4.3, .3, 32), 'brassSatin', [0, 0, 5.2]).add(lathe([[0, 3], [5.6, 3], [6, 3.4], [6, 9.8], [5.6, 10.2], [0, 10.2]], 'z'), 'brass').add(cyl(2, 2, 34, 'z', 32), 'ground', [0, 0, 26])
    .add(cyl(1, 1, 8.2, 'z', 20), 'ground', [R, 0, -.1]).add(cyl(3, 3, .9, 'z', 28), 'brass', [R, 0, 2.6]).add(cyl(1.5, 1.5, .5, 'z', 16), 'dark', [0, 0, 2.9]).done(M);
}
function flywheel(M) {
  const b = B().add(lathe([[19.5, -5], [24.2, -5], [24.6, -4.6], [24.6, 4.6], [24.2, 5], [19.5, 5], [19.1, 4.4], [19.1, -4.4], [19.5, -5]], 'z', 96), 'brass').add(lathe([[2.03, -5], [5.6, -5], [6, -4.6], [6, 4.6], [5.6, 5], [2.03, 5], [2.03, -5]], 'z', 48), 'brass');
  b.add(lathe([[5.9, -1.8], [8.4, -1.8], [8.8, -1.4], [8.8, 1.4], [8.4, 1.8], [5.9, 1.8]], 'z', 48), 'brassSatin').add(lathe([[19.3, 1.8], [17, 1.8], [16.6, 1.4], [16.6, -1.4], [17, -1.8], [19.3, -1.8]], 'z', 80), 'brassSatin');
  for (let i = 0; i < 3; i++) { const a = PI / 2 + i * PI * 2 / 3; b.add(box(9.6, 3, 3.5, .4), 'brassSatin', [Math.cos(a) * 12.7, Math.sin(a) * 12.7, 0], [0, 0, a]); }
  return b.done(M);
}
// рёбра: 1 мм через 2 мм
const fins = (r, root, from, n, axis, tail) => { const p = []; for (let i = 0; i < n; i++) { const y = from + i * 2; p.push([r - .15, y], [r, y + .15], [r, y + .85], [r - .15, y + 1], [root, y + 1.05], [root, y + 1.95]); } p.push(...tail); return lathe(p, axis, 56); };
function maincyl(M) {
  const b = B().add(fins(12.5, 11.4, 0, 16, 'x', [[12.35, 32], [12.5, 32.2], [12.5, 32.8], [12.2, 33], [8.3, 33], [8.3, 12], [1.1, 12], [1.1, -1], [3, -1], [3, 0], [12.35, 0]]), 'brassCase');
  for (const y of [8, -8]) b.add(cyl(2, 2, 14, 'x', 24), 'ground', [-6.8, y, 0]);
  for (const x of [19, 32.4]) b.add(new T.TorusGeometry(8.1, .9, 12, 48).rotateY(PI / 2), 'rubber', [x, 0, 0]);
  return b.add(cyl(5.2, 5.2, 2.4, 'y', 32), 'brassCase', [11.6, 11.2, 0]).done(M);
}
const powercyl = M => B().add(lathe([[0, 0], [2.4, 0], [2.4, 3], [5.75, 3]], 'y', 40), 'brassCase').add(fins(5.75, 4.7, 3, 12, 'y', [[4.7, 27.4], [5.6, 27.5], [5.75, 27.8], [5.75, 30.2], [5.5, 30.5], [2.55, 30.5], [2.55, 4]]), 'brassCase').done(M);
const displacer = M => B().add(cyl(1, 1, 37, 'x', 20), 'ground', [19.5, 0, 0]).add(lathe([[0, 35.6], [6, 35.6], [6.4, 36], [6.4, 39.4], [6.5, 39.6], [6.5, 64.8], [6.2, 67], [5.3, 69], [3.9, 70.4], [2, 71.1], [0, 71.3]], 'x', 48), 'alu').done(M);
const tube = M => B().add(lathe([[7.4, 0], [7.8, 0], [7.8, 46.6], [7.4, 49.4], [6.3, 51.8], [4.6, 53.5], [2.4, 54.3], [0, 54.5]], 'x', 48), 'glass').add(lathe([[7.8, 0], [7.4, 0], [7.4, 1]], 'x', 48), 'porcelain').done(M);
function link(M) {      // шатун вытеснителя: проушина на пальце кривошипа, вилка на конце штока
  const s = new T.Shape(); s.absarc(-LINK, 0, 2.4, PI * .28, PI * 1.72, false); s.lineTo(-3, -1.15); s.lineTo(-3, 1.15); s.closePath(); s.holes.push(hole(-LINK, 0, 1.05));
  return B().add(ext(s, 1.8, .15), 'brassSatin').add(cyl(2.4, 2.4, 1.8, 'z', 24), 'brassSatin', [0, 0, 0]).add(box(3.6, 2.3, 1.8, .2), 'brassSatin', [-1.8, 0, 0]).add(box(5, 4, 1.2, .5), 'brass', [.6, 0, 1.7]).add(box(5, 4, 1.2, .5), 'brass', [.6, 0, -1.7]).add(cyl(2.3, 2.3, 2.4, 'x', 28), 'brass', [3.6, 0, 0]).add(cyl(.7, .7, 5.4, 'z', 16), 'ground').done(M);
}
function piston(M) {
  const o = B().add(lathe([[0, -12], [2.35, -12], [2.5, -11.8], [2.5, -4], [2.3, -3.8], [0, -3.8]], 'y', 36), 'ground').add(box(1, 5.4, 3.4, .3), 'brass', [1.5, -1.6, 0]).add(box(1, 5.4, 3.4, .3), 'brass', [-1.5, -1.6, 0]).add(cyl(.6, .6, 4.4, 'x', 14), 'ground').done(M);
  const rod = B().add(cyl(1.7, 1.7, 1.7, 'x', 20), 'brassSatin').add(cyl(1.3, 1.3, DROP - 5, 'y', 20), 'brassSatin', [0, (DROP - 4) / 2, 0]).add(cyl(2.4, 2.4, 3, 'y', 24), 'brass', [0, DROP - 4.4, 0]).add(box(3.8, 5.6, 1.3, .5), 'brass', [0, DROP - .6, 1.6]).add(box(3.8, 5.6, 1.3, .5), 'brass', [0, DROP - .6, -1.6]).done(M);
  o.add(rod); o.userData.rod = rod; return o;
}
function beam(M) {
  const s = new T.Shape(), a = .085; s.absarc(BEAM, 0, 2.5, -PI / 2 + a, PI / 2 - a, false); s.lineTo(3, 4.65); s.quadraticCurveTo(0, 4.95, -3, 4.65); s.absarc(-BEAM, 0, 2.5, PI / 2 + a, PI * 1.5 - a, false); s.lineTo(-3, -4.65); s.quadraticCurveTo(0, -4.95, 3, -4.65); s.closePath();
  s.holes.push(hole(0, 0, 1)); for (const k of [1, -1]) { s.holes.push(hole(k * BEAM, 0, .65)); [[8.4, 3], [15.8, 2.4], [22, 1.9], [27, 1.5]].forEach(([x, r]) => s.holes.push(hole(k * x, 0, r))); }
  const o = B().add(ext(s, 1.5, .15, 28), 'brass').done(M), pin = B().add(cyl(.62, .62, 5, 'z', 14), 'ground').done(M); pin.position.x = BEAM * K; o.add(pin); o.userData.pin = pin; return o;
}
const beamrod = M => { const o = B().add(cyl(2.4, 2.4, 1.8, 'z', 24), 'brassSatin', [0, 0, -3]).add(cyl(1.3, 1.3, UP - 8, 'y', 20), 'brassSatin', [0, (UP - 5) / 2, -3]).add(box(3.6, 3.4, 4.6, .6), 'brass', [0, UP - 5.6, -1.2]).add(box(3.8, 6.6, 1.2, .5), 'brass', [0, UP - 1.2, 1.6]).add(box(3.8, 6.6, 1.2, .5), 'brass', [0, UP - 1.2, -1.6]).done(M), pin = B().add(cyl(.62, .62, 5, 'z', 14), 'ground').done(M); pin.position.y = UP * K; o.add(pin); o.userData.pin = pin; return o; };
const slip = (o, k, s) => { o.userData.pin.position.z = s * 8 * K * (1 - k); };      // шплинт вилки: снаружи или на месте
const pillar = M => B().add(lathe([[0, 0], [5.6, 0], [6, .4], [6, 9.4], [5.4, 10], [5, 10.4], [5, 20.4], [4.4, 21], [4, 21.4], [4, 31.7], [3.7, 32], [0, 32]], 'y', 44), 'brass').add(cyl(2, 2, 5, 'y', 20), 'ground', [0, 34.4, 0]).add(cyl(1.6, 1.6, .2, 'y', 20), 'dark', [0, -.05, 0]).done(M);
const cpost = M => B().add(lathe([[0, 0], [9.4, 0], [10, .6], [10, 9], [9, 10], [8.5, 10.4], [8.5, 19.2], [7.6, 20], [7, 20.4], [7, 29.4], [6.4, 30], [0, 30]], 'y', 48), 'brass').add(cyl(3, 3, 14, 'y', 24), 'ground', [0, 36, 0]).done(M);
function holder(M) {
  const n = 24, s = new T.Shape(); for (let i = 0; i <= n * 6; i++) { const a = i / (n * 6) * PI * 2, r = 23.5 - .95 * Math.sin(a * n / 2) ** 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); }
  const h = s.clone(); h.holes = [hole(0, 0, 20.5)];
  return B().add(turned(ext(s, 5, .4), 'z'), 'brass', [0, 2.5, 0], up).add(turned(ext(h, 9, .4, 48), 'z'), 'brass', [0, 9.2, 0], up).add(cyl(20.4, 20.4, .3), 'brassSatin', [0, 5.1, 0]).add(lathe([[3, -3], [5.3, -3], [5.75, -2.6], [5.75, 0]], 'y', 32), 'brass').done(M);
}
function candle(M) {
  const o = B().add(lathe([[0, 0], [18.6, 0], [19, .4], [19.2, 15.4], [19.5, 15.7], [19.2, 16], [18.8, 15.6], [18.6, 13]], 'y', 56), 'zinc').add(lathe([[18.6, 14], [17.4, 14.4], [7, 13.8], [3.4, 13.2], [0, 13.1]], 'y', 48), 'wax').add(cyl(.55, .45, 4.6, 'y', 10), 'dark', [0, 15.2, 0]).done(M);
  const f = flame(M, 12.5 * K); f.position.y = 15.6 * K; f.visible = false; o.add(f); o.userData.flame = f; return o;
}
const PIL = { pilA: [-10.6, -15.4], pilB: [43, -15.4], pilC: [43, 15.4], pilD: [-10.6, 15.4] };
const MAKE = { upper: plate(45, 30.5, 9, 3), central, post, housing, crank, flywheel, link, maincyl, powercyl, displacer, tube, piston, beam, beamrod, pilA: pillar, pilB: pillar, pilC: pillar, pilD: pillar, lower: plate(92.1, 45.7, 10, 3.5), cpost, holder, candle };
const HOME = {
  upper: at(16.25, 32, 11), central: at(32, 41, 0), post: at(0, 41, 22), housing: at(0, SHAFT, 22), crank: at(0, SHAFT, 0), flywheel: at(0, SHAFT, 39.4), link: at(S0.dx, SHAFT, 0), maincyl: at(52.4, SHAFT, 0), powercyl: at(64, 91, 0),
  displacer: at(S0.dx, SHAFT, 0), tube: at(64.5, SHAFT, 0), piston: at(64, SHAFT + S0.y, 0), beam: at(32, PIVOT, 0), beamrod: at(S0.px, SHAFT + S0.py, 0), lower: at(51.3, -10, 11), cpost: at(106, 0, 0), holder: at(106, 30.2, 0), candle: at(106, 35.5, 0),
  ...Object.fromEntries(Object.entries(PIL).map(([k, [x, z]]) => [k, at(x, 0, 11 + z)])),
};

/* ---------- уровень ---------- */
const mid = at(32, 84, 8), under = { az: -28, el: -34, r: 5.4, t: at(16, 44, 11) }, cold = { az: -24, el: 18, r: 5.2, t: at(50, 86, 4) }, wheel = at(0, SHAFT, 39.4), hot = { az: 8, el: 9, r: 3.4, t: at(104, 62, 0) };
const from = (x, z, y = 32) => ({ p: at(x, y, z), d: [0, -1, 0], look: 'slot', len: y < 0 ? 1.25 : .52 });
const pil = view => ({ name: 'Leg', task: 'Fit the leg', first: 'legs', snd: 'pillar', take: 'brass', needs: ['central', 'post'], twin: 'pil', ins: [0, -2.4, 0], show: [.25, 0, .1], view, twist: { d: [0, -1, 0], travel: .42, turns: 3, time: 1.25, task: 'Screw in the leg' } });
const LEVEL = {
  overview: { az: -26, el: 15, r: 9.2, h: 1, t: at(51, 62, 11) },
  trays: [['central', 'upper', 'post'], ['crank', 'housing', 'flywheel'], ['displacer', 'maincyl', 'link', 'tube'], ['beam', 'powercyl', 'piston', 'beamrod'], ['pilA', 'pilB', 'pilC', 'pilD'], ['candle', 'lower', 'holder', 'cpost']],
  order: ['upper', 'central', 'post', 'housing', 'crank', 'flywheel', 'link', 'maincyl', 'displacer', 'tube', 'powercyl', 'piston', 'beam', 'beamrod', 'pilA', 'pilB', 'pilC', 'pilD', 'lower', 'cpost', 'holder', 'candle'],
  parts: {
    upper: { name: 'Upper deck', task: 'Place the deck', tip: 'Drag it onto the blue outline', first: 'deck', snd: 'woodbase', take: 'wood', needs: [], ins: [0, 2.6, 0], show: [.2, .5, 0], view: { az: -28, el: 28, r: 5.6, t: at(16, 60, 11) } },
    central: { name: 'Center post', task: 'Fit the post', first: 'center post', snd: 'pillar', take: 'brass', heavy: 1, needs: ['upper'], ins: [0, 2.8, 0], show: [.2, 0, .3], view: { az: -28, el: 22, r: 5.6, t: at(20, 82, 8) }, bolts: [{ ...from(32, 0), view: under }] },
    post: { name: 'Shaft post', task: 'Fit the shaft post', first: 'shaft post', snd: 'pillar', take: 'brass', needs: ['upper'], ins: [0, 2.6, 0], show: [.25, 0, .2], view: { az: -28, el: 24, r: 4.6, t: at(12, 62, 12) }, bolts: [{ ...from(0, 22), view: under }] },
    housing: { name: 'Bearing housing', task: 'Fit the bearing housing', first: 'bearing housing', snd: 'cap', take: 'brass', needs: ['post'], ins: [0, 2.2, 0], show: [.3, .7, 0], view: { az: -30, el: 26, r: 3.4, t: at(6, 76, 16) }, twist: { d: [0, 1, 0], travel: .22, turns: 2, time: 1.6, task: 'Screw it onto the post' } },
    crank: { name: 'Crankshaft', task: 'Insert the shaft', first: 'shaft', snd: 'rodcap', needs: ['housing'], ins: [0, 0, -3.4], rail: 3, slow: 1, show: [.35, .6, 0], view: { az: -128, el: 22, r: 4.2, t: at(6, 78, 8) } },
    flywheel: { name: 'Flywheel', task: 'Put on the flywheel', first: 'flywheel', snd: 'fly', heavy: 1, needs: ['crank'], ins: [0, 0, 2.8], show: [.1, .5, 0], view: { az: -30, el: 14, r: 4.2, t: at(6, 80, 30) }, bolts: [{ p: at(0, SHAFT, 43.05), d: [0, 0, 1], look: 'wide', s: .8 }] },
    link: { name: 'Displacer rod', task: 'Thread the rod through', tip: 'Through the slot in the post, onto the crankpin', first: 'displacer rod', snd: 'pushrod', needs: ['crank', 'central'], ins: [3.2, 0, 0], via: [[3.1, 0, .72, 0, -.23, 0], [0, 0, 0, 0, -.23, 0]], pivot: at(32, SHAFT, 0), slow: 1, show: [.3, .4, .1], view: { az: 34, el: 20, r: 4.2, t: at(34, 80, 0) } },
    maincyl: { name: 'Cooling cylinder', task: 'Fit the cylinder', first: 'cooling cylinder', snd: 'head', heavy: 1, needs: ['link'], ins: [2.6, 0, 0], show: [.25, -.5, 0], view: { az: -34, el: 20, r: 4.4, t: at(56, 82, 0) }, bolts: [8, -8].map(y => ({ p: at(25, SHAFT + y, 0), d: [-1, 0, 0], look: 'slot', s: .6, len: 2.35, view: { az: -128, el: 16, r: 4.2, t: at(26, 82, 0) } })) },
    displacer: { name: 'Displacer', task: 'Insert the displacer', first: 'displacer', snd: 'piston', needs: ['maincyl'], ins: [3.6, 0, 0], rail: 3.6, slow: 1, show: [.2, .4, .1], view: { az: -30, el: 18, r: 4.8, t: at(76, 82, 0) }, twist: { d: [1, 0, 0], travel: .28, turns: 3, time: 1.6, task: 'Screw it onto the rod' } },
    tube: { name: 'Glass tube', task: 'Put on the glass tube', tip: 'Push it through the two rings', first: 'glass tube', snd: 'glass', take: 'glass', needs: ['displacer'], ins: [3.2, 0, 0], rail: 3.2, slow: 1, detents: { at: [.42, .68], snd: 'glasstick' }, show: [.2, .4, .1], view: { az: -30, el: 18, r: 4.8, t: at(80, 82, 0) } },
    powercyl: { name: 'Power cylinder', task: 'Fit the small cylinder', first: 'small cylinder', snd: 'barrel', take: 'brass', needs: ['maincyl'], ins: [0, 2.4, 0], show: [.35, 0, .2], view: { az: -30, el: 24, r: 3.8, t: at(60, 98, 0) }, twist: { d: [0, 1, 0], travel: .3, turns: 4, time: 1.8, task: 'Screw in the cylinder' } },
    piston: { name: 'Power piston', task: 'Lower the piston in', tip: 'A close fit, it hisses going in', first: 'piston', snd: 'compress', needs: ['powercyl'], ins: [0, 2.8, 0], rail: 2.8, slow: 1, show: [.25, .4, .15], view: { az: -30, el: 20, r: 4.2, t: at(58, 116, 0) } },
    beam: { name: 'Rocker beam', task: 'Fit the rocker beam', first: 'rocker beam', snd: 'thin', needs: ['central', 'piston'], rot: [0, 0, -S0.f], ins: [0, 2.2, 0], fit: o => slip(o, 0, 1), fitted: o => slip(o, 1, 1), press: { points: [{ p: at(64, PIVOT - 32 * Math.sin(S0.f), 2.5), d: [0, 0, 1] }], task: 'Push the pin into the fork', time: .3, move: (o, k) => slip(o, k[0], 1), view: { az: -20, el: 14, r: 3.2, t: at(58, 124, 0) } }, show: [.2, .3, .15], view: { az: -22, el: 14, r: 4.8, t: at(34, 122, 0) }, bolts: [{ p: at(32, PIVOT, 4.9), d: [0, 0, 1], look: 'slot', s: .6, len: 1.2 }] },
    beamrod: { name: 'Beam link', task: 'Connect it to the shaft', first: 'link', snd: 'pushrod', needs: ['beam', 'crank'], rot: [0, 0, S0.rod], ins: [0, 0, -2.6], via: [[-1.7, 0, 0, .05], [0, 0, 0, .05]], pivot: at(0, PIVOT, 0), fit: o => slip(o, 0, -1), fitted: o => slip(o, 1, -1), press: { points: [{ p: at(S0.px - UP * Math.sin(S0.rod), SHAFT + S0.py + UP * Math.cos(S0.rod), -2.5), d: [0, 0, -1] }], task: 'Push the pin into the fork', time: .3, move: (o, k) => slip(o, k[0], -1), view: { az: -156, el: 12, r: 3.4, t: at(8, 122, 0) } }, bolts: [{ p: at(R, SHAFT, -4.2), d: [0, 0, -1], look: 'slot', s: .5, host: P => P.crank.obj, view: { az: -156, el: 12, r: 3.4, t: at(8, 86, 0) } }], show: [.2, .5, .2], view: { az: -146, el: 14, r: 4.8, t: at(16, 104, 0) },
      turn: { task: 'Turn the flywheel over', tip: 'One turn, the beam should nod', hub: wheel, dial: at(0, SHAFT, 46), r: 2.62, turns: 1, hum: 'shaft', clicks: 12, view: { az: -16, el: 12, r: 5.6, t: at(30, 92, 20) } } },
    pilA: pil(under), pilB: pil(under), pilC: pil(under), pilD: pil(under),
    lower: { name: 'Lower deck', task: 'Slide the base under', first: 'base', snd: 'woodbase', take: 'wood', heavy: 1, needs: ['pilA', 'pilB', 'pilC', 'pilD'], ins: [0, -2.8, 0], show: [.2, .5, 0], view: { az: -26, el: 10, r: 8.7, t: at(51, 50, 11) }, bolts: Object.values(PIL).map(([x, z]) => ({ ...from(x, 11 + z, -10), view: { az: -20, el: -40, r: 7.6, t: at(30, 4, 11) } })) },
    cpost: { name: 'Candle post', task: 'Fit the candle post', first: 'candle post', snd: 'pillar', take: 'brass', needs: ['lower'], ins: [0, 2.2, 0], show: [.25, 0, .15], view: { az: -30, el: 20, r: 4.4, t: at(100, 34, 0) }, bolts: [{ ...from(106, 0, -10), view: { az: -30, el: -42, r: 5.6, t: at(94, 10, 0) } }] },
    holder: { name: 'Candle cup', task: 'Put on the cup', first: 'candle cup', snd: 'lid', take: 'brass', needs: ['cpost'], ins: [0, 2.1, 0], via: [[0, 1.35, 2.6], [0, 1.35, 0]], show: [.6, .3, 0], view: { az: -24, el: 24, r: 4.2, t: at(102, 40, 0) }, twist: { d: [0, 1, 0], travel: .34, turns: 3, time: 1.6, task: 'Screw on the cup' } },
    candle: { name: 'Candle', task: 'Set the candle in', first: 'candle', snd: 'candle', take: 'thin', needs: ['holder'], ins: [0, 1, 2.6], via: [[0, 1.45, 2.6], [0, 1.45, 0]], show: [.6, .3, 0], view: { az: -24, el: 24, r: 4.2, t: at(102, 44, 0) } },
  },
  service: [
    { tool: 'oil', time: .75, task: 'Add a drop of oil', tip: 'Leave the piston alone, it runs dry', view: { az: -26, el: 26, r: 5, t: at(20, 108, 8) }, points: [{ p: at(0, 87, 17), d: [0, 1, 0] }, { p: at(32, 139.5, 0), d: [0, 1, 0] }] },
    { tool: 'match', time: 1.5, task: 'Light the candle', tip: 'Press on the wick', view: hot, points: [{ p: at(106, 53.2, 0), d: [0, 1, 0] }], on: (s, P, k) => { if (k > .7) s.lit = true; } },
    { turn: { key: 'flame', pitch: .24, win: [.53, .69], hub: at(106, 43, 0), axis: [0, 1, 0], r: 2.1, reach: 2.9, tick: 'tooth', end: 'mesh', task: 'Raise the flame', tip: 'Turn the cup, leave 3 mm to the glass', good: 'That’s it, 3 mm from the glass', view: hot },
      then: (s, tween, say) => { say('Heating up', 'The glass is getting hot'); return tween(2.6, k => { s.heat = k; }); } },
  ],
  won: ['It’s alive!', 'No fuel, just heat'], wonTitle: 'It’s alive!',
  start: { task: 'Push the flywheel', tip: 'Move your finger in a circle', hub: wheel, dial: at(0, SHAFT, 46), r: 2.62, dir: 1, view: { az: -14, el: 10, r: 4.6, t: at(12, 84, 30) } },
};

/* ---------- кинематика и работа ---------- */
class Sim {
  constructor(parts, bus) { this.p = parts; this.bus = bus; this.fire = 1; this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, ready: false, running: false, fires: 0, flash: 0, heat: 0, flame: LOW, lit: false, clock: 0 }); }
  stop() { this.running = false; this.fires = 0; }
  run() { Object.assign(this, { ready: true, running: true, lit: true, heat: 1, flame: .6, w: 9 }); }
  kick(d) { if (this.w < 6) this.w = Math.min(6, this.w + d * .75); }
  hand(d) { this.th += d; return d; }
  progress() { return this.w / 5.5; }
  step(dt) {
    this.clock += dt; const t0 = Math.floor(this.th / PI);
    if (this.running) this.w += (3 + 9 * this.fire * this.heat - this.w) * Math.min(1, dt * .8); else this.w -= Math.sign(this.w) * Math.min(Math.abs(this.w), (.7 + Math.abs(this.w) * .12) * dt);
    this.th += this.w * dt; const t1 = Math.floor(this.th / PI); if (this.w > 1 && t1 !== t0) this.bus.sound('tooth', t1 % 2 ? .1 : .06, t1 % 2 ? .62 : .8);      // стирлинг почти молчит: слышно только шарниры
    if (this.ready && !this.running && this.w > 5) { this.running = true; this.bus.started(); }
    this.flash = this.heat * (.5 + .05 * Math.sin(this.clock * 13) + .04 * Math.sin(this.clock * 31));
  }
  pose() {
    const o = this.p, s = solve(this.th), Y = v => at(0, v, 0)[1], X = v => at(v, 0, 0)[0], put = (id, x, y, a) => { const p = o[id]; if (!p.placed) return; if (x != null) p.obj.position.x = X(x); if (y != null) p.obj.position.y = Y(y); if (a != null) p.obj.rotation.z = a; };
    put('crank', null, null, this.th); put('flywheel', null, null, this.th); put('link', s.dx, null, -s.link); put('displacer', s.dx); put('beam', null, null, -s.f); put('beamrod', s.px, SHAFT + s.py, s.rod); put('piston', null, SHAFT + s.y);
    if (o.piston.placed) o.piston.obj.userData.rod.rotation.z = s.tilt;
    const rise = (this.flame - LOW) * RISE, turn = (this.flame - LOW) / .24 * PI * 2; for (const id of ['holder', 'candle']) if (o[id].placed) { o[id].obj.position.y = HOME[id][1] + rise * K; o[id].obj.rotation.y = turn; }
    const f = o.candle.obj.userData.flame, t = this.clock; f.visible = this.lit; f.userData.sprite.scale.set(12.5 * K * .52 * (1 + .05 * Math.sin(t * 17)), 12.5 * K * (.9 + .1 * this.fire) * (1 + .035 * Math.sin(t * 11) + .025 * Math.sin(t * 23)), 1);
  }
}

export const stirling = {
  id: 'stirling', short: 'Candle', name: 'Candle Engine', about: 'Runs on the heat of a candle', price: 60, rate: 2,
  level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, glow: at(113, 77, 0), glowAlways: true, xray: 'brassCase', body: { c: at(51, 55, 11), w: 8.4, d: 4.4, low: 6.6 },
  sounds: 'woodbase pillar cap rodcap fly pushrod head piston glass glasstick barrel compress thin candle lid mesh screw twist shaft match drop'.split(' '),
  controls: [{ label: 'Flame', min: .2, max: 1, step: .02, value: .7, set: (s, v) => { s.fire = v; } }, { label: 'See-through body' }],
};
