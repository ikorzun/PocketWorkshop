// Номеронабиратель по US 4,144,413 (лист 2, фиг. 1–2). Местные миллиметры: z — к пальцу, 0 — верх задней пластины; круг поделён на 14 шагов.
// Стопка сзади вперёд: чашка регулятора, задняя пластина с осями, шестерни, кулачок, передняя пластина, номера, пружина, диск, карточка, упор.
import * as T from '../../vendor/three.js';
import { cyl, lathe, box, ext, tube, poly, link, brick, turned, gearShape, Coil, Build } from '../kit.js';

export const K = .03, PI = Math.PI, TAU = PI * 2, RAD = PI / 180, P = TAU / 14, STOP = -35 * RAD, RH = 31.5, HR = 6.3;
export const holeAt = n => STOP + (n + 2) * P, full = n => (n + 2) * P;      // отверстие цифры n (ноль — десятая) и ход до упора: два шага паузы и n импульсов
export const hole = (x, y, r, n = r > 4 ? 40 : 18) => new T.Path(Array.from({ length: n + 1 }, (_, i) => new T.Vector2(x + Math.cos(i / n * TAU) * r, y - Math.sin(i / n * TAU) * r)));      // дырка с небольшим числом граней: их тут много
const polar = (r, a) => [Math.cos(a) * r, Math.sin(a) * r], B = () => new Build(K);
// зубья: главная 50 ↔ трибка 12, промежуточная 40 ↔ трибка регулятора 10: один оборот диска — 16,7 оборота грузиков
export const N1 = 50, N2 = 12, N3 = 40, N4 = 10, M1 = .8, M2 = .7, AI = 150 * RAD, I = polar((N1 + N2) * M1 / 2, AI), GA = 115 * RAD, LEVER = -90 * RAD;
export const G = (() => { const d = (N3 + N4) * M2 / 2, R = Math.hypot(...I); return polar(Math.sqrt(R * R + d * d - 2 * R * d * Math.cos(Math.acos((R * R + d * d - 30.5 ** 2) / (2 * R * d)))), AI - Math.acos((R * R + 30.5 ** 2 - d * d) / (2 * R * 30.5))); })();
const aIG = Math.atan2(G[1] - I[1], G[0] - I[0]), PIL = [20, 195, 305].map(a => polar(39, a * RAD)), ZF = 17;      // столбики под переднюю пластину
export const PILLARS = PIL, STOPAT = polar(45.4, STOP), EARS = [[-52, -4], [52, -4]], CONTACT = [[-33.4, -26.6], [-10, -38]], Z = { front: ZF + 1.4, num: 23.9, wheel: 27.6, card: 29.4, stop: 31.2 };
export const DOT = 62 * RAD, dotCam = [...polar(14.6, DOT), 15.3], dotPlate = [...polar(25.5, DOT), 0];

/* ---------- детали ---------- */
const sector = (r0, r1, a0, a1, r = 1.4) => { const p = new T.Path(), d0 = r / r0, d1 = r / r1; p.moveTo(...polar(r0, a0 + d0)); p.absarc(0, 0, r0, a0 + d0, a1 - d0, false); p.quadraticCurveTo(...polar(r0, a1), ...polar(r0 + r, a1)); p.lineTo(...polar(r1 - r, a1)); p.quadraticCurveTo(...polar(r1, a1), ...polar(r1, a1 - d1)); p.absarc(0, 0, r1, a1 - d1, a0 + d1, true); p.quadraticCurveTo(...polar(r1, a0), ...polar(r1 - r, a0)); p.lineTo(...polar(r0 + r, a0)); p.quadraticCurveTo(...polar(r0, a0), ...polar(r0, a0 + d0)); return p; };
const gear = (n, m, off, h, holes = [], b = .12) => { const s = gearShape(n, m, off); s.holes.push(...holes); return turned(ext(s, h, b, 24), 'z'); };
const plateOf = (c, r, h) => { const s = link(...c[0], r, ...c[1], r); s.holes.push(...c.map(q => hole(...q, h))); return s; };
const round = (r, n = 108) => new T.Shape(Array.from({ length: n }, (_, i) => new T.Vector2(...polar(r, i / n * TAU))));
const dot = (b, [x, y, z], r = 1.15) => b.add(cyl(r, r, .24, 'z', 20), 'mark', [x, y, z + .06]);

export function plate(M) {
  const s = new T.Shape(), q = Math.asin(9 / 44); s.absarc(0, 0, 44, q, PI - q, false); s.lineTo(-52, 5.4); s.absarc(-52, -4, 5, PI / 2, PI * 1.5, false); s.absarc(0, 0, 44, PI + q, TAU - q, false); s.lineTo(52, -9); s.absarc(52, -4, 5, -PI / 2, PI / 2, false); s.closePath();
  s.holes.push(hole(...G, 10.9), ...EARS.map(e => hole(...e, 1.7)), ...CONTACT.map(e => hole(...e, 1.1)), sector(24, 35, -58 * RAD, 8 * RAD), sector(9, 20, 200 * RAD, 262 * RAD));
  const b = B().add(ext(s, 1.6, .25, 26), 'steelF', [0, 0, -.8]);
  b.add(lathe([[0, -13], [10.4, -13], [11.6, -11.8], [11.6, -1.62], [13, -1.62], [13, -2.4], [11.7, -2.4]], 'z', 48), 'brassF', [...G, 0]).add(lathe([[11.6, 0], [10.7, -.5], [10.7, -11.6], [9.8, -12.3], [2, -12.3], [2, -10.6], [.9, -10.6], [.9, -12.6], [0, -12.6]].reverse(), 'z', 48), 'brassF', [...G, 0]);
  b.add(cyl(2.5, 2.5, 22, 'z', 32), 'pinF', [0, 0, 9.4]).add(tube(2.4, 5, -.1, 3.4, 'z', 32, .4), 'brassF').add(cyl(1.2, 1.2, 18.4, 'z', 20), 'pinF', [...I, 7.6]).add(tube(1.1, 3.2, -.1, 4.6, 'z', 28, .3), 'brassF', [...I, 0]);
  for (const p of PIL) b.add(lathe([[1.1, 14], [1.1, ZF], [2.3, ZF], [2.7, ZF - .4], [2.7, .4], [3.1, 0], [3.1, -.1]].reverse(), 'z', 28), 'brassF', [...p, 0]).add(cyl(1.1, 1.1, .1, 'z', 16), 'dark', [...p, 14]);
  return dot(b, dotPlate).done(M);
}
// регулятор: планка на оси, два грузика на шарнирах, пружинка между ними; грузики разлетаются и трут о чашку
export function governor(M) {
  const o = B().add(cyl(.85, .85, 29.4, 'z', 16), 'pinF', [0, 0, 2.7]).add(gear(N4, M2, aIG + PI + PI / N4, 5), 'gearF', [0, 0, 6.5]).add(cyl(2.4, 2.4, 1, 'z', 24), 'brassF', [0, 0, 3.4]).add(tube(.8, 2.6, -6.6, -2.2, 'z', 24, .3), 'brassF').add(ext(link(-8, 0, 1.5, 8, 0, 1.5), .9, .12), 'steelF', [0, 0, -3]).add(ext(link(-8, 0, 1.5, 8, 0, 1.5), .9, .12), 'steelF', [0, 0, -8.6]).done(M);
  o.userData.w = [0, 1].map(k => {      // грузик — дуга свинца с фрикционной накладкой, ось на конце планки
    const s = new T.Shape(), r0 = 4.4, r1 = 9, c = [-8, 0]; s.absarc(-c[0], 0, r1, 188 * RAD, 262 * RAD, false); s.absarc(-c[0], 0, r0, 262 * RAD, 200 * RAD, true); s.closePath();
    const g = new T.Group(), w = B().add(ext(s, 4.2, .3, 20), 'leadF', [0, 0, -5.8]).add(cyl(.7, .7, 7, 'z', 14), 'pinF', [0, 0, -5.8]).add(cyl(1.5, 1.5, 4.6, 'z', 20), 'brassF', [0, 0, -5.8]).add(box(1.1, 2.6, 3.4, .3), 'fibF', [8 + Math.cos(248 * RAD) * 9.1, Math.sin(248 * RAD) * 9.1, -5.8], [0, 0, 248 * RAD]).done(M);
    g.add(w); g.position.set((k ? 8 : -8) * K, 0, 0); g.userData.z0 = k ? PI : 0; g.rotation.z = g.userData.z0; o.add(g); return g;
  });
  return o;
}
// промежуточная: колесо и трибка, между ними муфта: на заводе трибка проскальзывает, на возврате ведёт
export function middle(M) {
  const win = [0, 1, 2, 3].map(i => sector(5.4, 10.6, i * PI / 2 + .22, (i + 1) * PI / 2 - .22, .9)), o = new T.Group(), a = B().add(gear(N3, M2, aIG, 2, [hole(0, 0, 1.3), ...win]), 'gearF', [0, 0, 6.5]).add(tube(1.25, 3.8, 5.2, 8.4, 'z', 28, .25), 'brassF').done(M);
  const p = B().add(gear(N2, M1, AI + PI + PI / N2, 4.6, [hole(0, 0, 1.3)]), 'pinF', [0, 0, 11]).add(tube(1.25, 3.2, 13.2, 14.4, 'z', 24, .2), 'pinF').add(new T.TorusGeometry(4.1, .32, 8, 40), 'steelF', [0, 0, 8.7]).done(M);
  o.add(a, p); o.userData.a = a; o.userData.p = p; return o;
}
// главная шестерня с втулкой до диска и импульсный кулачок: десять бугорков, четыре шага пусто
const camR = 17, LOBE = 2.4;
export const lobe = a => { const x = a / P, k = x - .5; if (k < 1.5 || k > 11.5) return 0; const d = Math.abs(k - Math.round(k)); return d > .3 ? 0 : .5 + .5 * Math.cos(d / .3 * PI); };      // a — сколько осталось до покоя
export function maingear(M) {
  const s = new T.Shape(), n = 14 * 24; for (let i = 0; i < n; i++) { const f = i / n * TAU, r = camR + LOBE * lobe(f), q = polar(r, LEVER + f); i ? s.lineTo(...q) : s.moveTo(...q); } s.closePath(); s.holes.push(hole(0, 0, 5));
  const win = Array.from({ length: 5 }, (_, i) => sector(7.6, 16.4, i * TAU / 5 + .16, (i + 1) * TAU / 5 - .16));
  const b = B().add(gear(N1, M1, AI, 2, [hole(0, 0, 2.6), ...win]), 'gearF', [0, 0, 11]).add(turned(ext(s, 1.8, .2, 8), 'z'), 'fibF', [0, 0, 14.4]).add(tube(2.6, 6.4, 8.4, 13.4, 'z', 32, .3), 'brassF').add(tube(2.55, 4.6, 13, 24.8, 'z', 32, .3), 'brassF').add(cyl(4.4, 4.4, 1, 'z', 32), 'brassF', [0, 0, 24]);
  const sq = new T.Shape(); sq.moveTo(-2.6, -2.6); sq.lineTo(2.6, -2.6); sq.lineTo(2.6, 2.6); sq.lineTo(-2.6, 2.6); sq.closePath(); sq.holes.push(hole(0, 0, 1.2)); b.add(ext(sq, 1.6, .2), 'brassF', [0, 0, 25.2]).add(cyl(1.2, 1.2, .1, 'z', 16), 'dark', [0, 0, 25]);
  for (let i = 0; i < 3; i++) b.add(cyl(1, 1, 3.6, 'z', 14), 'pinF', [...polar(11, DOT + PI / 3 + i * TAU / 3), 13.8]);
  return dot(b, dotCam).done(M);
}
// импульсная пара: нижняя пружина несёт капроновый носик, бугорок отжимает её от верхней
export function contacts(M) {
  const b = B().add(ext(plateOf(CONTACT, 4.4, 1.5), 1.4, .2), 'steelF', [0, 0, .7]).add(box(12, 9, 1.4, .3), 'steelF', [-21, -27.4, .7]).add(box(9.4, 1.4, 15, .3), 'steelF', [-21, -31, 7.5]);
  [[-20.5, 'fibF'], [-23.9, 'fibF'], [-28.2, 'fibF']].forEach(([y, m]) => b.add(box(11, 2.2, 8.4, .25), m, [-21, y, 12.4])); b.add(box(11, 1.2, 8.4, .2), 'bakF', [-21, -25.8, 12.4]).add(box(9, 1.2, 7.4, .2), 'steelF', [-21, -29.8, 12.4]);
  for (const x of [-24, -18]) b.add(cyl(1.05, 1.05, 11.6, 'y', 16), 'pinF', [x, -24.8, 12.4]).add(cyl(1.7, 1.7, 1, 'y', 6), 'pinF', [x, -30.6, 12.4]).add(cyl(1.7, 1.7, .8, 'y', 20), 'pinF', [x, -19.1, 12.4]);
  b.add(brick(22, .42, 4), 'leafF', [-15.5, -22.6, 14.2]).add(cyl(1, 1, .7, 'y', 18), 'goldF', [-6, -23.1, 14.2]).add(brick(3, .42, 2.4), 'leafF', [-27.8, -22.6, 14.2]).add(brick(3, .42, 2.4), 'leafF', [-27.8, -25, 14.2]).add(cyl(1.2, 1.2, 3, 'x', 14), 'wireA', [-29.2, -25.1, 14.2]).add(cyl(1.2, 1.2, 3, 'x', 14), 'wireB', [-29.2, -22.4, 14.2]);
  const o = b.done(M), g = new T.Group(), l = B().add(brick(18, .36, 4), 'leafF', [7, 0, 0]).add(cyl(1, 1, .8, 'y', 18), 'goldF', [11, .75, 0]).add(brick(.36, 5, 3), 'leafF', [16, 2.3, 0]).add(lathe([[0, -1.6], [1.5, -1.6], [1.7, -1.4], [1.7, 1.4], [1.5, 1.6], [0, 1.6]], 'z', 24), 'nylF', [17.1, 5.5, 0]).done(M);
  g.add(l); g.position.set(-17 * K, -24.65 * K, 14.2 * K); o.add(g); o.userData.leaf = g; return o;      // носик лежит на кулачке: r = 17 + 1.7
}
export function front(M) {
  const s = round(45); s.holes.push(hole(0, 0, 5.2), hole(...G, 1.1), hole(...I, 1.4), ...PIL.map(p => hole(...p, 1.3)), sector(22, 36, 228 * RAD, 292 * RAD), sector(22, 36, -40 * RAD, 6 * RAD), sector(24, 36, 34 * RAD, 92 * RAD));
  const b = B().add(turned(ext(s, 1.4, .25, 20), 'z'), 'frontF', [0, 0, ZF + .7]); for (const p of [G, I]) b.add(tube(p === G ? .9 : 1.25, 2.6, ZF - .5, ZF + 1.9, 'z', 24, .2), 'brassF', [...p, 0]);
  return b.done(M);
}
export function number(M) {
  const o = B().add(lathe([[17, 18.6], [19.4, 18.6], [20.6, 19.4], [21.6, 23.2], [22.8, 23.9], [44.6, 23.9], [46.6, 23.2], [47.4, 21.6], [47.4, 18.6], [46.6, 18.6], [46.6, 21.4], [45.6, 22.7], [23.2, 22.9], [22.4, 22.4], [21.4, 18.8], [19.8, 17.8], [17, 17.8], [17, 18.6]], 'z', 96), 'enamF').add(tube(1.75, 2.7, 22, 24.05, 'z', 28, .25), 'enamF', [...STOPAT, 0]).add(cyl(1.8, 1.8, .08, 'z', 20), 'dark', [...STOPAT, 23.62]).done(M);
  const m = new T.Mesh(new T.RingGeometry(23 * K, 44.8 * K, 96), M.digF); m.position.z = 23.93 * K; m.receiveShadow = true; m.userData.noGhost = true; o.add(m); return o;
}
export function spring(M) {      // пружина в своей чашке: внутренний конец держит втулку, внешний — стенку
  const o = B().add(lathe([[5.4, 18.7], [15.6, 18.7], [16.2, 19.3], [16.2, 24.4], [15.7, 24.6], [15.5, 24.2], [15.5, 19.5], [5.4, 19.5], [5.4, 18.7]], 'z', 64), 'caseF').add(box(2, 3.2, 4.4, .3), 'caseF', [14.8, 0, 22]).done(M), c = new Coil(M.ribF, 420, 4.2, K); c.mesh.position.z = 22 * K; o.add(c.mesh); o.userData.coil = c; c.set(5, 15, 5.5, 0, 0, 1); return o;
}
export function wheel(M) {
  const s = round(43.4); for (let n = 1; n <= 10; n++) s.holes.push(hole(...polar(RH, holeAt(n)), HR)); s.holes.push(hole(0, 0, 7)); const q = new T.Shape().absarc(0, 0, 7.4, 0, TAU), sq = new T.Path(); sq.moveTo(-2.7, -2.7); sq.lineTo(-2.7, 2.7); sq.lineTo(2.7, 2.7); sq.lineTo(2.7, -2.7); sq.closePath(); q.holes.push(sq);
  const b = B().add(turned(ext(s, 2.4, .55, 20), 'z'), 'wheelF', [0, 0, 26.4]).add(turned(ext(q, .8, .12, 32), 'z'), 'wheelF', [0, 0, 25.65]).add(new T.TorusGeometry(43.1, .7, 10, 120), 'rimF', [0, 0, 26.6]).add(lathe([[16.6, 27.5], [17.2, 28.3], [18.2, 28.3], [18.8, 27.5]], 'z', 72), 'rimF');
  for (let n = 1; n <= 10; n++) b.add(new T.TorusGeometry(HR + .1, .42, 6, 36), 'rimF', [...polar(RH, holeAt(n)), 27.35]);
  return b.done(M);
}
export function card(M) {      // карточка с номером хозяина под выпуклым стеклом в кольце
  const o = B().add(lathe([[14.6, 27.7], [16.4, 27.7], [16.5, 28.6], [15.9, 29.6], [15, 29.9], [14.4, 29.5], [14.6, 28.6], [14.6, 27.7]], 'z', 72), 'rimF').add(cyl(14.7, 14.7, .5, 'z', 64), 'cardBackF', [0, 0, 28]).done(M);
  const c = new T.Mesh(new T.CircleGeometry(14.6 * K, 64), M.cardF); c.position.z = 28.42 * K; c.userData.noGhost = true; const g = new T.Mesh(lathe([[14.8, 0], [12, .7], [8, 1.2], [4, 1.45], [0, 1.5]], 'z', 48).scale(K, K, K), M.lensF); g.position.z = 28.8 * K; g.userData.noGhost = true; g.renderOrder = 2; o.add(c, g); return o;
}
export function stop(M) {      // упор: крючок через край диска
  const [x, y] = STOPAT, s = poly([[3.4, -3], [3.4, 3], [0, 3.6], [-10, 3], [-19, 2], [-21.4, 0], [-19, -2], [-10, -3], [0, -3.6]]); 
  return B().add(ext(s, 1.7, .5, 20), 'rimF', [x, y, 30.3], [0, 0, STOP]).add(lathe([[0, 22.7], [1.2, 22.7], [1.55, 23.2], [1.55, 29.6], [0, 29.6]], 'z', 24), 'rimF', [x, y, 0]).add(lathe([[2.2, 31], [2.1, 31.6], [1.3, 32.1], [0, 32.2]], 'z', 24), 'pinF', [x, y, 0]).done(M);
}
