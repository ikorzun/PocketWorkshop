// Шагающая птица: рычажная нога с рисунка партнёра, две штуки в противофазе, и заводная пружина. Миллиметры.
// X — вперёд (клюв), Y — вверх, Z — к зрителю (правая нога). Начало — ось бедра. Слои по Z от середины: щёки рамы 11–14, кривошип и бедро 15.5–19.5, тяга, дуга и жёлтая пластина 20.5–24.5, светлая тяга и голень 25.5–29.5.
import * as T from '../../vendor/three.js';
import { cyl, lathe, box, ext, tube, brick, poly, hole, tubePath, gearShape, Coil, Build, inside, click } from '../kit.js';
import { caps, loadCaps, matcap, texture, rim } from '../materials.js';
import { LEG, F0, CYCLE, GROUND, STOP, SHAPE, solve, place, lowest, walked, standing, tilt, belt, band } from './bird-legs.js';

const PI = Math.PI, TAU = PI * 2, K = .028, V = (x, y, z) => new T.Vector3(x, y, z), at = (x, y, z) => [(x + 6) * K, (y + 26) * K, z * K], B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

const O = LEG.O, GM = 1.25, G1 = 40, G2 = 20, G3 = 40, PA = 160 * PI / 180, BA = 57 * PI / 180, polar = (a, r) => [O[0] + Math.cos(a) * r, O[1] + Math.sin(a) * r], P = polar(PA, (G1 + G2) * GM / 2), W = polar(BA, (G1 + G3) * GM / 2);      // вал ручки и барабан пружины сцеплены с колесом на валу
const PIL = [[-49, 29], [15, 37], [-14, -33]], S0 = solve(F0), S1 = solve(F0 + PI), SIDE = 17.5, MID = 22.5, OUT = 27.5, ARM = 30, ARM0 = -2.3, FLIP = [PI, 0, 0];
const teeth = (a, n) => a + PI + PI / n;      // у соседа напротив зуба — впадина
const BODY = { x: -14, y: 45, a: 60, b: 31, c: 26, cut: 22 }, NECK = { x: 25, y: 68, a: 22 * PI / 180, l: 33 }, TAIL = [-64, 57], girth = t => Math.sqrt(Math.max(0, 1 - t * t)) * (1 + .1 * t), TOE = [44, -5.6];
const NV = [Math.sin(NECK.a), Math.cos(NECK.a), 0];

/* ---------- материалы: эмаль цветов рисунка, жесть с литографией ---------- */
const CREAM = '#f6ecd2', GOLD = '#f2c14e', SKY = '#aebcf4';
function coat(g, W, H) {      // туловище: u вдоль птицы, v вокруг; правая и левая стороны рисуются зеркально
  g.fillStyle = '#2b43dc'; g.fillRect(0, 0, W, H); const mx = W / 120, my = H / (TAU * 28.5);
  for (const s of [1, -1]) {
    g.save(); g.translate(W * .5, s > 0 ? H * .75 : H * .25); g.scale(mx, s * -my);      // центр бока, миллиметры, y вверх
    g.fillStyle = CREAM; g.beginPath(); g.moveTo(-70, -60); g.lineTo(-70, -8); const edge = x => -13 - 6 * Math.cos(x / 66 * PI / 2); g.lineTo(-67.2, edge(-67.2)); for (let i = 0; i < 14; i++) { const x = -67.2 + i * 9.6; g.bezierCurveTo(x + .6, edge(x) + 6.6, x + 9, edge(x + 9.6) + 6.6, x + 9.6, edge(x + 9.6)); } g.lineTo(70, -60); g.fill();
    g.fillStyle = 'rgba(214,150,70,.55)'; for (let r = 0; r < 3; r++) for (let i = 0; i < 18; i++) { g.beginPath(); g.ellipse(-60 + i * 7.2 + (r % 2) * 3.6, -23.5 - r * 5, .9, .7, 0, 0, TAU); g.fill(); }
    // крыло: плечо спереди, длинные перья назад
    const wing = () => { g.beginPath(); g.moveTo(17, 5); g.bezierCurveTo(17, 16, 4, 19, -8, 15); g.bezierCurveTo(-22, 11, -34, 8, -47, 9); g.bezierCurveTo(-40, 2, -36, 0, -39, -3); g.bezierCurveTo(-30, -5, -28, -6, -29, -9); g.bezierCurveTo(-18, -8, -14, -9, -13, -12); g.bezierCurveTo(4, -10, 17, -6, 17, 5); g.closePath(); };
    wing(); g.fillStyle = SKY; g.fill(); g.save(); wing(); g.clip(); g.lineWidth = .8; g.strokeStyle = '#2b43dc';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-14, 11 - i * 3.6); g.quadraticCurveTo(-28, 9.5 - i * 3.6, -50, 9 - i * 3.6); g.stroke(); }
    for (let c = 0; c < 3; c++) for (let r = 0; r < 7; r++) { g.beginPath(); g.fillStyle = ['#8f9ff0', '#a5b3f5', '#c3cdfb'][c]; g.ellipse(-9 + c * 7.5, 16 - r * 4.4 - (c % 2) * 2.2, 5.4, 2.6, 0, 0, TAU); g.fill(); g.stroke(); } g.restore();
    wing(); g.lineWidth = 1.5; g.strokeStyle = GOLD; g.stroke();
    g.fillStyle = GOLD; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(23 + (i % 3) * 7.5, 13 - Math.floor(i / 3) * 8 + (i % 3) * 1.5, 1.15, .95, 0, 0, TAU); g.fill(); } g.restore();
  }
}
function face(g, W, H) {
  g.fillStyle = '#2b43dc'; g.fillRect(0, 0, W, H);
  for (const u of [.335, .665]) { g.fillStyle = CREAM; g.beginPath(); g.ellipse(W * u, H * .5, W * .115, H * .25, 0, 0, TAU); g.fill(); g.strokeStyle = GOLD; g.lineWidth = W * .009; g.stroke(); }
  g.fillStyle = GOLD; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(W * (.38 + i * .04), H * (.2 - .035 * Math.cos((i - 3) * .7)), W * .009, 0, TAU); g.fill(); }
  for (const u of [.4, .6]) { g.fillStyle = 'rgba(240,96,60,.8)'; g.beginPath(); g.ellipse(W * u, H * .63, W * .03, H * .05, 0, 0, TAU); g.fill(); }
}
const LANE = { len: 330, w: 92, x: -168 };      // дорожка: рисунок длиной ровно в один шаг двух ног, поэтому птица всегда попадает в следы
function lane(g, W, H) {
  const X = W / CYCLE, Y = H / LANE.w, side = [0, 1].map(k => { let th = 0; while (standing(th) !== k || standing(th + .8) !== k) th += .02; th += .8; return ((k ? solve(F0 - th + PI) : solve(F0 - th)).Q[0] + walked(th) - LANE.x) % CYCLE; });
  g.fillStyle = '#e9ebf4'; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#e4e7f1' : '#edeff7'; g.fillRect(i * W / 6, 0, W / 6, H); }
  g.fillStyle = '#c2c8dc'; for (let i = 0; i < 6; i++) g.fillRect(i * W / 6 - 1, 0, 2.5, H); g.fillStyle = '#a9b0c8'; for (let i = 0; i < 30; i++) for (const s of [0, 1]) { const h = (i % 5 ? 3 : 6) * Y; g.fillRect(i * W / 30, s ? H - h : 0, 3, h); }
  side.forEach((x, k) => { for (const d of [-CYCLE, 0, CYCLE]) { g.save(); g.translate((x + d) * X, H / 2 + (k ? -OUT : OUT) * Y); g.scale(X, Y); g.fillStyle = '#f0b9a8'; const s = k ? -1 : 1; for (const a of TOES) { g.save(); g.rotate(a * s); g.beginPath(); g.ellipse(24, 0, 20, 3.4, 0, 0, TAU); g.fill(); g.restore(); } g.beginPath(); g.ellipse(-11, 0, 11, 3.6, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill(); g.restore(); } });
}
const TOES = [0, .4, -.4], CAST = new Set();      // CAST — что отбрасывает тень: крупное; винты, шайбы и пальцы нет, так вдвое меньше отрисовок
function looks(M) {
  if (M.greyB) return; const enamel = (color, o) => matcap('red', { lacquer: true, color, shade: [.62, .62, .66], ...o });      // глянцевая эмаль: чёткий блик софтбокса, цвет любой
  Object.assign(M, {
    greyB: enamel(0xb4bbe2), blueB: enamel(0x2338e6), slateB: enamel(0x53575c), blackB: enamel(0x34363a), yellowB: enamel(0xf7d800, { shade: [.7, .64, .55] }), orangeB: enamel(0xee4a22, { shade: [.66, .56, .56] }), mouthB: enamel(0x8c1c16),
    bodyB: enamel(0xffffff, { map: texture(1024, 1024, coat, { repeat: false }), side: T.DoubleSide }), headB: enamel(0xffffff, { map: texture(512, 512, face, { repeat: false }) }), eyeB: enamel(0x07070a, { shade: [.8, .8, .8] }), whiteB: matcap('porcelain', { shade: [.72, .72, .76] }),
    frameB: matcap('brassSatin', { grain: [.09, .04, 30], field: ['perl', 7 * K, 5 * K], tint: [1.2, 1.16, 1.06], shade: [.56, .5, .42] }), pinB: matcap('gilt', { tint: [1.22, 1.17, 1.06], shade: [.6, .54, .46] }), gearB: matcap('brass', { grain: [.05, .02, 30], shade: [.55, .5, .42] }), steelB: matcap('satin', { grain: [.13, .07, 34], tint: [1.36, 1.37, 1.42], shade: [.56, .56, .6] }), tailB: matcap('brass', { grain: [.08, .03, 40], tint: [1.08, 1.05, .98], shade: [.6, .54, .46], side: T.DoubleSide }),
    ribbonB: matcap('blueSteel', { grain: [.06, .03, 30], tint: [1.25, 1.25, 1.3], shade: [.55, .55, .6], side: T.DoubleSide }),
    pathB: new T.MeshBasicMaterial({ color: 0xff5a2a, toneMapped: false, transparent: true, opacity: 0 }), haloB: new T.MeshBasicMaterial({ color: 0xffa15c, toneMapped: false, transparent: true, opacity: 0, depthWrite: false }),
  });
  for (const k of 'greyB blueB slateB blackB yellowB orangeB bodyB headB frameB gearB tailB ribbonB maple'.split(' ')) CAST.add(M[k]);
  const road = texture(1024, 640, lane), fade = texture(256, 64, (g, w, h) => { const d = g.createImageData(w, h), S = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = S(0, .24, x / w) * S(0, .24, 1 - x / w) * S(0, .04, y / h) * S(0, .04, 1 - y / h) * 255, i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = k; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }, { srgb: false, repeat: false });
  road.repeat.x = LANE.len / CYCLE; M.laneB = matcap('porcelain', { map: road, alphaMap: fade, transparent: true, opacity: 0, depthWrite: false, tint: [1.08, 1.08, 1.06], shade: [.74, .75, .8] });
}

/* ---------- детали ---------- */
const plate = (id, holes = []) => Object.assign(poly(SHAPE[id]), { holes: holes.map(h => hole(...h)) });
const slab = (b, shape, mat, z, h = 4) => b.add(ext(shape, h, .55, 12), mat, [0, 0, z]);
// латунный палец с видимой головкой и стальной торец оси в ней; s — с какой стороны смотрим
const head = (b, [x, y], z, s, r = 4.6, h = 2.3, dot = s > 0) => { b.add(lathe([[0, h * .8], [r * .42, h * .8], [r * .46, h], [r * .74, h], [r * .97, h * .55], [r, 0], [0, 0]].reverse(), 'z', 32), 'pinB', [x, y, z * s], s < 0 ? FLIP : [0, 0, 0]); return dot ? b.add(cyl(r * .4, r * .4, .3, 'z', 20), 'steelB', [x, y, (z + h * .82) * s]) : b; };
const rod = (b, [x, y], z0, z1, s, r = 2.5, mat = 'pinB') => b.add(cyl(r, r, z1 - z0, 'z', 24), mat, [x, y, s * (z0 + z1) / 2]);
const washer = (b, [x, y], z, s, r = 5.6) => b.add(tube(2.4, r, -.5, .5, 'z', 32, .15), 'pinB', [x, y, z * s]);
const sector = (c, r0, r1, a, b, n = 14) => { const p = []; for (let i = 0; i <= n; i++) { const q = a + (b - a) * i / n; p.push([c[0] + Math.cos(q) * r1, c[1] + Math.sin(q) * r1]); } for (let i = n; i >= 0; i--) { const q = a + (b - a) * i / n; p.push([c[0] + Math.cos(q) * r0, c[1] + Math.sin(q) * r0]); } return new T.Path(p.map(q => new T.Vector2(...q))); };
function cheek(M, s) {      // щека рамы: латунная пластина с окнами на шестерни
  const f = poly(belt([[...P, 9.5], [...PIL[2], 8], [0, 0, 13.5], [...PIL[1], 8], [...PIL[0], 8]])); f.holes = [hole(...O, 6.05), hole(0, 0, 6.55), hole(...P, 3.05), hole(...W, 2.65), ...PIL.map(q => hole(...q, 2.3)), sector(O, 14.5, 23.5, .42, 1.12), sector(O, 14.5, 23.5, 1.4, 2.25), sector(W, 8, 17.5, 3.65, 4.55), sector(W, 8, 17.5, 4.95, 5.75)];
  const b = B().add(ext(f, 3, .4, 28), 'frameB', [0, 0, s * 12.5]); for (const [c, r0, r1] of [[O, 6.05, 9.6], [[0, 0], 6.55, 10], [P, 3.05, 6], [W, 2.65, 5]]) b.add(tube(r0, r1, -.6, .6, 'z', 40, .25), 'gearB', [...c, s * 14.4]);
  return b.done(M);
}
const wheelIn = (b, s) => { slab(b, Object.assign(poly(SHAPE.wheel), { holes: [hole(0, 0, 6.05)] }), 'blueB', s * SIDE); rod(b, [LEG.r, 0], 19, 24.5, s); washer(b, [LEG.r, 0], 20, s); return b; };
const thighIn = (b, s) => { slab(b, plate('thigh', [[0, 0, 6.55], [...LEG.F, 2.4], [...LEG.E, 2.4]]), 'greyB', s * SIDE); rod(b, [LEG.HC, 0], 19, 24.5, s); washer(b, [LEG.HC, 0], 20, s); washer(b, LEG.F, 20, s); washer(b, LEG.E, 20, s); return b; };
const linkIn = (b, s) => { slab(b, plate('link', [[0, 0, 2.5], [LEG.AC, 0, 2.5]]), 'slateB', s * MID); head(b, [0, 0], 24.5, s); head(b, [LEG.AC, 0], 24.5, s); rod(b, LEG.B, 24, 29.5, s); washer(b, LEG.B, 25, s); return b; };
const rockerIn = (b, s) => { slab(b, plate('rocker', [[0, 0, 2.4], [LEG.FG, 0, 2.4]]), 'blackB', s * MID); washer(b, [LEG.FG, 0], 25, s); return b; };
const fanIn = (b, s) => { slab(b, plate('fan', [[0, 0, 2.5], [...LEG.K, 2.4]]), 'yellowB', s * MID); rod(b, [LEG.ED, 0], 24, 29.5, s); washer(b, [LEG.ED, 0], 25, s); washer(b, LEG.K, 25, s); return head(b, STOP, 24.5, s, 4.2, 1.8, false); };
const rodIn = (b, s) => { slab(b, plate('rod', [[0, 0, 2.5], [LEG.L, 0, 2.5]]), 'greyB', s * OUT); return head(head(b, [0, 0], 29.5, s), [LEG.L, 0], 29.5, s); };
const shankIn = (b, s) => slab(b, plate('shank', [[0, 0, 2.4], [LEG.KG, 0, 2.4], [...LEG.Q, 2.5]]), 'orangeB', s * OUT);
// ступня: три пальца вперёд, один назад, носки подняты; вилка держит голень с двух сторон
function footIn(b, s) {
  const y = -LEG.SOLE, toe = (a, l, w) => { const f = new T.Shape(); f.moveTo(-4, y); f.lineTo(l - 13, y); f.quadraticCurveTo(l - 4, y, l, y + 5.4); f.lineTo(l - 1.6, y + 7); f.quadraticCurveTo(l - 5, y + 3, l - 13, y + 2.8); f.lineTo(-4, y + 2.8); f.closePath(); b.add(ext(f, w, .5, 14), 'orangeB', [0, 0, s * OUT], [0, a * s, 0]); };
  toe(0, 45, 8.6); toe(TOES[1], 39, 7.6); toe(TOES[2], 39, 7.6); toe(PI, 24, 8);
  b.add(lathe([[0, 0], [9.6, 0], [10, .4], [10, 2.9], [9.4, 3.5], [0, 3.5]], 'y', 40), 'orangeB', [0, y, s * OUT]);
  for (const z of [23.4, 31.6]) b.add(ext(Object.assign(poly(band([[0, 0, 5.6], [-.2, -2.4, 6], [-.4, -4.4, 6.4]], 16)), { holes: [hole(0, 0, 2.4)] }), 2.6, .4, 12), 'orangeB', [0, 0, s * z]);
  return b;
}
const ankle = (M, s) => { const b = B(); rod(b, [0, 0], 21.4, 33, s, 2.4, s > 0 ? 'steelB' : 'pinB'); return head(b, [0, 0], 32.9, s, 4.4, 2).done(M); };
const SET = { wheel: wheelIn, thigh: thighIn, link: linkIn, rocker: rockerIn, fan: fanIn, rod: rodIn, shank: shankIn, foot: footIn };
// часть левой ноги, собранная заранее: каждое звено — отдельная группа, позу даёт решатель
function half(M, ids) { const o = new T.Group(), u = o.userData.leg = {}; for (const id of ids) { const g = new T.Group(), b = B(); SET[id](b, -1); if (id === 'rod' || id === 'fan' || id === 'shank') for (const q of { rod: [], fan: [[0, 0]], shank: [[0, 0], [LEG.KG, 0]] }[id]) { if (id === 'shank') head(b, q, 29.5, -1); } g.add(b.done(M)); if (id === 'foot') g.add(ankle(M, -1)); if (id === 'wheel') g.add(dotOn(M, 11.4, -19.6)); u[id] = g; o.add(g); } limb(o, S1, F0 + PI, 0); return o; }
const dotOn = (M, x, z) => B().add(cyl(1.35, 1.35, .3, 'z', 20), 'mark', [x, 0, z]).done(M);
function limb(o, s, f, lift) { for (const [id, g] of Object.entries(o.userData.leg)) { if (id === 'wheel') { g.position.set(O[0] * K, O[1] * K, 0); g.rotation.z = f; continue; } const [q, a] = place(id, s); g.position.set(q[0] * K, q[1] * K, 0); g.rotation.z = id === 'foot' ? tilt(lift) : a; } }

function egg() {      // туловище: тонкая скорлупа, снизу открыта
  const n = 64, m = 44, p = [], q = [], uv = [], idx = [], { a, b, c } = BODY;
  for (let i = 0; i <= n; i++) {
    const t = -Math.cos(PI * i / n), r = girth(t), dr = -t / Math.max(.03, Math.sqrt(1 - t * t)) * (1 + .1 * t) + .1 * Math.sqrt(1 - t * t), h = BODY.y - BODY.cut, a0 = b * r > h ? -Math.asin(h / (b * r)) : -PI / 2;
    for (let j = 0; j <= m; j++) { const f = a0 + (PI - 2 * a0) * j / m, C = Math.cos(f), S = Math.sin(f); p.push(BODY.x + a * t, BODY.y + b * r * S, c * r * C); const N = V(-dr * r * b * c, r * a * c * S, r * a * b * C); if (r < .02) N.set(t, 0, 0); N.normalize(); q.push(N.x, N.y, N.z); uv.push((t + 1) / 2, (f + PI / 2) / TAU); if (i && j) { const k = i * (m + 1) + j; idx.push(k - m - 2, k - 1, k, k - m - 2, k, k - m - 1); } }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const wide = (x, y) => { const r = girth((x - BODY.x) / BODY.a), k = (y - BODY.y) / (BODY.b * r); return BODY.c * r * Math.sqrt(Math.max(0, 1 - k * k)); };
function bodyIn(M) {
  const h = BODY.y - BODY.cut, rim = [], b = B().add(egg(), 'bodyB'); let e = 1; while (BODY.b * girth(e) < h) e -= .004; let f = -1; while (BODY.b * girth(f) < h) f += .004;
  for (let i = 0; i <= 30; i++) { const x = BODY.x + BODY.a * (f + (e - f) * (.5 - .5 * Math.cos(PI * i / 30))); rim.push([x, BODY.cut, wide(x, BODY.cut)]); } const loop = [...rim, ...rim.slice(1, -1).reverse().map(([x, y, z]) => [x, y, -z]), rim[0]];
  b.add(tubePath(loop, 1.15, 160, 8), 'pinB'); for (const x of [-40, 9]) for (const s of [1, -1]) { const z = wide(x, 33); const e = Math.min(wide(x - 4.5, 29.5), wide(x + 4.5, 29.5)) - .5; b.add(box(9, 7, e - 14.2, .8), 'steelB', [x, 33, s * (14.2 + e) / 2]).add(lathe([[0, 1.7], [1.6, 1.5], [2.8, .7], [3, 0], [0, 0]].reverse(), 'z', 24), 'pinB', [x, 33, s * (z - .1)], s < 0 ? FLIP : [0, 0, 0]); }
  b.add(tube(5.2, 8.6, -3.5, 2.2, 'y', 40, .6), 'pinB', [NECK.x, NECK.y, 0], [0, 0, -NECK.a]).add(cyl(5.4, 5.4, 4, 'y', 28), 'steelB', [NECK.x - NV[0] * .7, NECK.y - NV[1] * .7, 0], [0, 0, -NECK.a]);
  b.add(lathe([[0, -5], [6.6, -5], [7, -4.6], [7, 2.6], [6.2, 3.4], [0, 3.4]], 'y', 36), 'pinB', [...TAIL, 0], [0, 0, 1.0]); return inside(b.done(M));
}
function headIn(M) {      // шея — настоящая пружина: гнётся целиком, голова едет на её конце
  const o = new T.Group(), neck = new T.Group(), n = 9.5, L = NECK.l, pts = Array.from({ length: 121 }, (_, i) => { const t = i / 120, a = t * n * TAU; return new T.Vector3(Math.cos(a) * (6.6 - t * 1.4) * K, t * L * K, Math.sin(a) * (6.6 - t * 1.4) * K); });
  const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 260, .95 * K, 7); g.setAttribute('grain', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); const m = new T.Mesh(g, M.pinB); m.castShadow = m.receiveShadow = true; m.userData.raw = g.attributes.position.array.slice(); neck.rotation.z = -NECK.a; neck.add(m);
  const top = new T.Group(), skull = B().add(new T.SphereGeometry(1, 48, 32), 'headB', [0, 11.5, 0], [0, 0, 0], [16.5, 15, 14]).add(tube(3, 7, -3.4, 1.4, 'y', 32, .5), 'pinB', [0, .6, 0]); const jaw = new T.Group();
  for (const s of [1, -1]) { const d = V(.52, .26, s * .81).normalize(), n = V(d.x / 16.5, d.y / 15, d.z / 14).normalize(), r = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(1, 0, 0), n)).toArray().slice(0, 3), e = k => [d.x * 16.5 + n.x * k, 11.5 + d.y * 15 + n.y * k, d.z * 14 + n.z * k]; skull.add(tube(3.8, 5.2, -1.6, .7, 'x', 40, .4), 'pinB', e(0), r).add(new T.SphereGeometry(4, 28, 18), 'whiteB', e(0), r, [.34, 1, 1]).add(new T.SphereGeometry(2.7, 28, 18), 'eyeB', e(.75), r, [.42, 1, 1]); }
  const cone = (a, l, r) => { const c = new T.LatheGeometry([[r, 0], [r * .96, l * .18], [r * .8, l * .45], [r * .5, l * .75], [r * .2, l * .95], [0, l]].map(q => new T.Vector2(...q)), 24, a, PI).rotateZ(-PI / 2); return c; }, lip = (l, r) => ext(poly([[0, -r], [l * .18, -r * .96], [l * .45, -r * .8], [l * .75, -r * .5], [l * .95, -r * .2], [l, 0], [l * .95, r * .2], [l * .75, r * .5], [l * .45, r * .8], [l * .18, r * .96], [0, r]]), .5, 0, 4);
  skull.add(cone(PI, 23, 7.6), 'orangeB', [12.6, 10, 0], [0, 0, 0], [1, .95, .92]).add(lip(22.4, 6.7), 'mouthB', [12.6, 9.9, 0], [PI / 2, 0, 0]); for (let i = 0; i < 3; i++) skull.add(ext(poly(band([[0, 0, 1.3], [7, .8, 2.3], [15 - i * 2, 2.6, 2.4], [19 - i * 2, 4.4, 1]], 18)), .7, .15, 6), 'tailB', [-2 - i * 3, 25.3 - i * 1.4, (i - 1) * 1.2], [0, 0, 1.75 + i * .36]);
  jaw.add(B().add(cone(0, 18.5, 6.8), 'orangeB', [0, 0, 0], [0, 0, 0], [1, .55, .9]).add(lip(18, 6), 'mouthB', [0, .1, 0], [PI / 2, 0, 0]).done(M)); jaw.position.set(12.6 * K, 9.5 * K, 0);
  const face = new T.Group(); face.add(skull.done(M), jaw); top.add(face); top.position.y = L * K; face.rotation.z = NECK.a; neck.add(top); o.add(neck); Object.assign(o.userData, { spring: m, top, face, jaw }); return o;
}
const QUILL = [0, 1, 2, 3, 4].map(i => ({ a: 1.92 + i * .3, l: [46, 52, 55, 51, 44][i], z: (i - 2) * 1.9 }));
const MAKE = {
  cheekL: M => cheek(M, -1), cheekR: M => cheek(M, 1),
  hip: M => B().add(tube(6.4, 10.5, -10.9, 10.9, 'z', 56, .8), 'greyB').add(lathe([[0, -19.6], [6, -19.6], [6.5, -19.1], [6.5, 19.1], [6, 19.6], [0, 19.6]], 'z', 40), 'steelB').add(cyl(3.2, 3.2, .3, 'z', 24), 'dark', [0, 0, 19.55]).add(cyl(3.2, 3.2, .3, 'z', 24), 'dark', [0, 0, -19.55]).done(M),
  posts: M => { const o = new T.Group(); for (const [x, y] of PIL) { const g = B().add(lathe([[0, -10.9], [4, -10.9], [4.4, -10.5], [4.4, -7], [3.6, -6], [3.2, -5.4], [3.2, 5.4], [3.6, 6], [4.4, 7], [4.4, 10.5], [4, 10.9], [1.7, 10.9], [1.6, 3], [0, 1]], 'z', 32), 'gearB').done(M); g.position.set(x * K, y * K, 0); o.add(g); } return o; },
  shaft: M => { const s = gearShape(G1, GM, 0); s.holes = [hole(0, 0, 5.9), ...[0, 1, 2, 3, 4].map(i => sector([0, 0], 11.5, 19.5, i * TAU / 5 + .16, (i + 1) * TAU / 5 - .16))]; return B().add(ext(s, 6, .25, 10), 'gearB').add(tube(5.9, 10, -5.2, 5.2, 'z', 40, .4), 'gearB').add(lathe([[0, -19.4], [5.6, -19.4], [6, -19], [6, 19], [5.6, 19.4], [0, 19.4]], 'z', 40), 'steelB').add(cyl(1.35, 1.35, .3, 'z', 20), 'mark', [Math.cos(F0 + PI) * 3.4, Math.sin(F0 + PI) * 3.4, -19.45]).done(M); },
  pinion: M => { const s = gearShape(G2, GM, 0); return B().add(ext(s, 8, .25, 8), 'steelB').add(tube(2.9, 7.4, -6.6, 6.6, 'z', 36, .4), 'steelB').add(cyl(3, 3, 48, 'z', 28), 'steelB', [0, 0, 10]).add(cyl(2.5, 2.5, 8, 'z', 24), 'steelB', [0, 0, 38]).done(M); },
  barrel: M => { const s = gearShape(G3, GM, 0); s.holes = [hole(0, 0, 2.6)]; return B().add(ext(s, 3, .25, 10), 'gearB', [0, 0, -1.4]).add(lathe([[2.6, -1], [20.6, -1], [21, -.6], [21, 9.4], [20.7, 9.7], [20, 9.7], [20, .4], [2.6, .4]], 'z', 72), 'frameB').add(cyl(2.6, 2.6, 27.6, 'z', 24), 'steelB').add(tube(2.6, 4.4, .4, 8.8, 'z', 28, .3), 'steelB').add(brick(1.2, 1.4, 5), 'steelB', [4.6, 0, 5]).done(M); },
  spring: M => { const o = new T.Group(), c = new Coil(M.ribbonB, 420, 7, K); c.set(4.6, 19.5, 8, 0, 0); c.mesh.position.z = 5.2 * K; o.add(c.mesh); o.userData.coil = c; return o; },
  wheelR: M => wheelIn(B(), 1).done(M), thighR: M => thighIn(B(), 1).done(M), linkR: M => linkIn(B(), 1).done(M), rockerR: M => rockerIn(B(), 1).done(M), rodR: M => rodIn(B(), 1).done(M), shankR: M => shankIn(B(), 1).done(M),
  fanR: M => { const o = fanIn(B(), 1).done(M), b = B(); rod(b, [0, 0], 15.6, 24.6, 1, 2.4, 'steelB'); const pin = head(b, [0, 0], 24.5, 1).done(M); o.add(pin); o.userData.pin = pin; return o; },
  footR: M => { const o = new T.Group(); o.add(footIn(B(), 1).done(M)); const p = ankle(M, 1); o.add(p); o.userData.pin = p; return o; },
  upperL: M => half(M, ['thigh', 'wheel', 'link']), lowerL: M => half(M, ['rocker', 'fan', 'rod', 'shank', 'foot']),
  crank: M => { const c = [Math.cos(ARM0) * ARM, Math.sin(ARM0) * ARM], arm = Object.assign(poly(band([[0, 0, 6.6], [c[0] * .5, c[1] * .5, 4.4], [...c, 5.6]])), { holes: [hole(0, 0, 2.6), hole(...c, 1.8)] }); return B().add(ext(arm, 3.4, .5, 14), 'blueB', [0, 0, 37.5]).add(tube(2.5, 5.6, 33.6, 36, 'z', 32, .4), 'pinB').add(lathe([[0, 44.4], [2, 44.2], [4.4, 42.6], [5, 41.6], [5, 39.2], [0, 39.2]].reverse(), 'z', 32), 'pinB').add(cyl(1.8, 1.8, 29, 'z', 20), 'pinB', [...c, 50]).add(lathe([[1.9, 40.4], [4.4, 40.6], [5, 42], [4.3, 46], [5.8, 54], [6.4, 58], [5.4, 62.4], [2.8, 64.2], [1.9, 64.4]], 'z', 40), 'maple', [...c, 0]).add(lathe([[0, 65.6], [1.8, 65.4], [2.8, 64.6], [2.8, 64.1], [0, 64.1]].reverse(), 'z', 24), 'pinB', [...c, 0]).done(M); },
  body: bodyIn,
  tail: M => { const o = new T.Group(); for (const f of QUILL) { const l = f.l, g = B().add(ext(poly(band([[0, 0, 1.6], [l * .3, .6, 3.6], [l * .72, 3, 5.6], [l, 6.4, 2.4]], 34)), .7, .15, 8), 'tailB').add(tubePath([[-4, 0, .3], [l * .3, .6, .5], [l * .72, 3, .5], [l * .95, 5.8, .4]], .55, 20, 6), 'tailB').done(M), q = new T.Group(); g.rotation.x = -f.z * .11; q.add(g); q.rotation.z = f.a; q.position.set(0, 0, f.z * K); o.add(q); } return o; },
  head: headIn,
};
const p2 = q => at(q[0], q[1], 0), HOME = { cheekL: p2([0, 0]), cheekR: p2([0, 0]), hip: p2([0, 0]), posts: p2([0, 0]), shaft: p2(O), pinion: p2(P), barrel: p2(W), spring: p2(W), wheelR: p2(O), thighR: p2([0, 0]), linkR: p2(S0.A), rockerR: p2(S0.F), fanR: p2(S0.E), rodR: p2(S0.B), shankR: p2(S0.K), footR: p2(S0.Q), upperL: p2([0, 0]), lowerL: p2([0, 0]), crank: p2(P), body: p2([0, 0]), tail: p2([...TAIL]), head: at(NECK.x + NV[0] * 1.4, NECK.y + NV[1] * 1.4, 0) };
let ROAD, PATHS;      // пол и след носка живут в неподвижной группе: деталями они не считаются
function frame(M) {
  const o = new T.Group(), g = new T.PlaneGeometry(LANE.len * K, LANE.w * K).rotateX(-PI / 2); g.setAttribute('grain', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); ROAD = new T.Mesh(g, M.laneB); ROAD.position.set(...at(LANE.x + LANE.len / 2, GROUND, 0)); ROAD.receiveShadow = true; ROAD.userData.noBox = true; ROAD.visible = false; ROAD.onBeforeRender = (r, sc, c, g, m) => m.color.setScalar(rim.value ? .2 : 1);      // на тёмном фоне бумажная дорожка притушена
  o.add(ROAD);
  PATHS = new T.Group(); const pts = Array.from({ length: 144 }, (_, i) => { const th = i / 144 * TAU, q = solve(F0 - th).Q, a = tilt(q[1] - lowest(th)); return V((q[0] + TOE[0] * Math.cos(a) - TOE[1] * Math.sin(a)) * K, (q[1] + TOE[0] * Math.sin(a) + TOE[1] * Math.cos(a)) * K, 0); }), line = new T.CatmullRomCurve3(pts, true);
  for (const s of [1, -1]) { for (const [r, m] of [[.75, M.pathB], [2.1, M.haloB]]) { const c = new T.Mesh(new T.TubeGeometry(line, 220, r * K, 8, true), m); c.position.z = s * OUT * K; c.renderOrder = m === M.haloB ? 3 : 2; PATHS.add(c); } const d = new T.Mesh(new T.SphereGeometry(2.4 * K, 20, 14), M.pathB); PATHS.add(d); } PATHS.visible = false; o.add(PATHS); return o;
}

/* ---------- уровень ---------- */
const v = (az, el, r, x, y, z = 0, h) => ({ az, el, r, ...(h && { h }), t: at(x, y, z) }), pin = (q, z, s = 1, o = {}) => ({ p: at(...q, z * s), d: [0, 0, s], look: 'slot', s: .62, ...o }), slip = (o, k, s = 1, d = 15) => { o.userData.pin.position.z = s * d * K * (1 - k); };
const frameV = v(-34, 24, 2.3, -24, 2), legV = v(-24, 12, 2.5, -22, -24, 20), back = v(-152, 14, 2.5, -20, -20, -16), CRANK = at(...P, 40), OILD = [0, .5, .866];
const LEVEL = {
  overview: v(-26, 9, 3.6, -9, -22, 0, 1.3), title: v(-26, 9, 3.65, -9, -20, 0, 1.3), play: v(-20, 8, 3.8, -8, -22, 0, 1.3), idle: 'Clockwork on two legs', driver: 'driver',
  trays: [['hip', 'cheekL', 'posts'], ['barrel', 'shaft', 'spring', 'pinion'], ['thighR', 'cheekR', 'wheelR'], ['fanR', 'linkR', 'rockerR'], ['shankR', 'rodR', 'footR'], ['crank', 'lowerL', 'upperL'], ['head', 'body', 'tail']],
  order: ['cheekL', 'hip', 'posts', 'shaft', 'pinion', 'barrel', 'spring', 'cheekR', 'wheelR', 'thighR', 'linkR', 'rockerR', 'fanR', 'rodR', 'shankR', 'footR', 'upperL', 'lowerL', 'crank', 'body', 'tail', 'head'],
  parts: {
    cheekL: { name: 'Frame plate', task: 'Place the frame plate', tip: 'Drag it onto the blue outline', first: 'frame plate', snd: 'steel', take: 'brass', needs: [], ins: [0, 0, 2.4], show: [.2, .5, 0], view: frameV },
    hip: { name: 'Hip tube', task: 'Fit the hip tube', tip: 'Both legs will swing on this axle', first: 'hip tube', snd: 'pillar', needs: ['cheekL'], ins: [0, 0, 2.2], show: [.3, .6, 0], view: v(-36, 22, 1.9, -12, 2), tap: { points: [at(0, 0, 19.7)], d: [0, 0, 1], travel: .26, hits: 3, s: .7, snd: 'hit', end: 'pillar', task: 'Tap the axle in' } },
    posts: { name: 'Pillars', task: 'Set the three pillars', first: 'pillars', snd: 'pillar', take: 'brass', needs: ['cheekL'], ins: [0, 0, 2], show: [.3, .5, 0], view: frameV, each: o => o.children.map(g => ({ o: g, d: [0, 0, 1], len: 1.7 })), bolts: PIL.map(q => pin(q, 14.1, -1, { s: .6, view: v(-146, 16, 2.3, -24, 2) })) },
    shaft: { name: 'Main shaft', task: 'Drop in the main shaft', tip: 'It will drive both legs', first: 'main shaft', snd: 'camgear', take: 'brass', needs: ['hip'], ins: [0, 0, 2.2], rail: 1.4, slow: 1, show: [.35, .6, 0], view: v(-36, 24, 2.2, -28, 0) },
    pinion: { name: 'Crank gear', task: 'Fit the crank gear', first: 'crank gear', snd: 'mesh', needs: ['shaft'], ins: [0, 0, 2.4], show: [.35, .6, 0], view: v(-30, 22, 2, -52, 0), rock: { axis: [0, 0, 1], d: [0, 0, 1], a: .34, travel: .26, n: 5, tick: 'tooth', snd: 'mesh', task: 'Wiggle it until the teeth meet' } },
    barrel: { name: 'Spring barrel', task: 'Lower the spring barrel in', tip: 'Its teeth slip between the others', first: 'spring barrel', snd: 'camgear', take: 'brass', heavy: 1, needs: ['shaft'], ins: [0, .5, 2.2], rail: 1.2, slow: 1, show: [.35, .6, 0], view: v(-32, 24, 2.2, -28, 14), detents: { at: [.7], snd: 'tooth' } },
    spring: { name: 'Mainspring', task: 'Put the mainspring in', tip: 'A long steel ribbon, it wants to jump out', first: 'mainspring', snd: 'twist', take: 'wwind', needs: ['barrel'], ins: [0, 0, 2], show: [.3, .5, 0], view: v(-26, 22, 1.9, -24, 20), fit: o => coil(o, 0), fitted: o => coil(o, 1), press: { points: [-2.2, -.1, 2].map(a => ({ p: at(W[0] + Math.cos(a) * 14, W[1] + Math.sin(a) * 14, 14), d: [0, 0, 1] })), task: 'Tuck the coils into the drum', tip: 'Press all around, it shrinks as it goes in', time: .5, snd: 'twist', move: (o, k) => coil(o, k.reduce((a, b) => a + b, 0) / k.length) } },
    cheekR: { name: 'Second plate', task: 'Close the frame', tip: 'Every axle finds its own hole', first: 'second plate', snd: 'steel', take: 'brass', needs: ['spring', 'pinion', 'posts'], ins: [0, 0, 2.4], rail: 1, slow: 1, show: [.2, .5, 0], view: frameV, bolts: PIL.map(q => pin(q, 14.1, 1, { s: .6 })) },
    wheelR: { name: 'Crank wheel', task: 'Put on the blue wheel', first: 'blue wheel', snd: 'wheel', needs: ['cheekR'], rot: [0, 0, F0], ins: [0, 0, 2], show: [.3, .5, 0], view: v(-30, 16, 1.9, -36, -4, 14), tap: { points: [at(...O, 19.6)], d: [0, 0, 1], travel: .2, hits: 3, s: .6, snd: 'hit', end: 'wheel', task: 'Tap it onto the shaft' } },
    thighR: { name: 'Thigh plate', task: 'Hang the thigh plate', tip: 'It swings from the big axle', first: 'thigh plate', snd: 'steel', needs: ['cheekR'], rot: [0, 0, S0.thigh], ins: [0, 0, 2.4], show: [.25, .5, .3], view: legV, bolts: [pin([0, 0], 19.7, 1, { s: 1.15, view: v(-30, 14, 2, -10, -14, 18) })] },
    linkR: { name: 'Short link', task: 'Join wheel and thigh', tip: 'The wheel pushes, the thigh swings', first: 'short link', snd: 'rodcap', needs: ['wheelR', 'thighR'], rot: [0, 0, S0.link], ins: [0, 0, 1.8], show: [.3, .5, 0], view: v(-26, 14, 1.9, -14, -16, 22), tap: { points: [S0.A, S0.C].map(q => at(...q, 26.9)), d: [0, 0, 1], travel: .16, hits: 2, s: .55, snd: 'tap', end: 'rodcap', task: 'Tap it onto both pins' } },
    rockerR: { name: 'Curved arm', task: 'Hang the curved arm', first: 'curved arm', snd: 'steel', needs: ['thighR'], rot: [0, 0, S0.rocker], ins: [0, 0, 1.9], show: [.25, .5, 0], view: v(-26, 14, 2, -20, -50, 22), bolts: [pin(S0.F, 24.5)] },
    fanR: { name: 'Yellow plate', task: 'Fit the yellow plate', tip: 'It works as the knee', first: 'yellow plate', snd: 'thin', needs: ['thighR', 'rockerR'], rot: [0, 0, S0.fan], ins: [0, 0, 1.9], show: [.25, .5, 0], view: v(-26, 14, 2.3, -16, -52, 22), fit: o => slip(o, 0), fitted: o => slip(o, 1), press: { points: [{ p: at(...S0.E, 26.8), d: [0, 0, 1] }], task: 'Push the brass pin in', time: .5, snd: 'pushrod', move: (o, k) => slip(o, k[0]) } },
    rodR: { name: 'Long link', task: 'Join link and knee', tip: 'Dark link above, yellow plate below', first: 'long link', snd: 'rodcap', needs: ['linkR', 'fanR'], rot: [0, 0, S0.rod], ins: [0, 0, 1.8], show: [.25, .5, 0], view: v(-26, 14, 2.1, -14, -38, 26), rock: { axis: [Math.cos(S0.rod + PI / 2), Math.sin(S0.rod + PI / 2), 0], d: [0, 0, 1], a: .1, travel: .17, n: 4, tick: 'rail', snd: 'rodcap', task: 'Rock it onto both pins' } },
    shankR: { name: 'Lower leg', task: 'Hang the lower leg', first: 'lower leg', snd: 'steel', needs: ['rockerR', 'fanR'], rot: [0, 0, S0.shank], ins: [0, 0, 2], show: [.25, .5, 0], view: v(-24, 12, 2.6, -24, -78, 26), bolts: [pin(S0.G, 29.5), pin(S0.K, 29.5)] },
    footR: { name: 'Foot', task: 'Slide the foot on', tip: 'Three toes forward, one back', first: 'foot', snd: 'ring', needs: ['shankR'], ins: [0, -1.6, 0], show: [.3, .6, 0], view: v(-24, 12, 2.8, -20, -86, 26), fit: o => slip(o, 0, 1, 17), fitted: o => slip(o, 1, 1, 17), press: { points: [{ p: at(...S0.Q, 35), d: [0, 0, 1] }], task: 'Push the ankle pin through', time: .55, snd: 'pushrod', move: (o, k) => slip(o, k[0], 1, 17) } },
    upperL: { name: 'Left thigh', task: 'Fit the left thigh', tip: 'Wheel, plate and link, already joined', first: 'left thigh', snd: 'wheel', needs: ['cheekR'], ins: [0, 0, -2.4], show: [.25, PI - .5, 0], view: back, align: { key: 'off', axis: [0, 0, -1], hub: at(...O, -20), off: 2.2, win: .09, teeth: 40, reach: 1.7, guide: [0, .8, .72], marks: [['upperL'], ['shaft', [Math.cos(F0 + PI) * 3.4 * K, Math.sin(F0 + PI) * 3.4 * K, -19.6 * K]]], tick: 'tooth', snd: 'mesh', task: 'Set it half a turn apart', tip: 'One foot up while the other is down', view: v(-158, 12, 2.2, -22, -14, -18) }, bolts: [pin([0, 0], 19.7, -1, { s: 1.15, view: v(-154, 14, 2, -12, -14, -18) })] },
    lowerL: { name: 'Left leg', task: 'Hang the left leg', tip: 'Five pieces, but you know them now', first: 'left leg', snd: 'steel', heavy: 1, needs: ['upperL'], ins: [0, 0, -2.6], show: [.2, PI - .5, 0], view: v(-154, 10, 2.9, -10, -84, -20), bolts: [pin(S1.F, 24.5, -1, { view: v(-154, 10, 2, -10, -62, -24) }), pin(S1.E, 24.5, -1, { view: v(-154, 10, 2, -10, -62, -24) })], press: { points: [{ p: at(...S1.B, -31.8), d: [0, 0, -1] }], task: 'Snap the long link on', time: .4, snd: 'rodcap', view: v(-154, 12, 2.1, -22, -36, -26) } },
    crank: { name: 'Hand crank', task: 'Fit the hand crank', first: 'hand crank', snd: 'crank', needs: ['cheekR'], ins: [0, 0, 1.6], show: [.3, .5, 0], view: v(-30, 13, 3, -34, -66, 24), twist: { d: [0, 0, 1], travel: .24, turns: 3, time: 1.7, task: 'Screw the crank on' } },
    body: { name: 'Tin body', task: 'Put on the body', first: 'body', snd: 'tank', take: 'tank', heavy: 1, needs: ['cheekR'], ins: [0, 2.2, 0], show: [.2, .4, 0], view: v(-28, 13, 3.3, -14, -34), ...click([0, .26, 0], { points: [[-44, 72], [18, 73]].map(q => ({ p: at(...q, 0), d: [0, 1, 0] })), task: 'Press the body down', tip: 'It grips the frame at four corners', time: .32, snd: 'lclose' }) },
    tail: { name: 'Tail feathers', task: 'Fan out the tail feathers', tip: 'Thin brass, and a little proud', first: 'tail feathers', snd: 'thin', take: 'thin', needs: ['body'], ins: [-1.2, 1, 0], show: [.2, .3, 0], view: v(-22, 11, 3.4, -26, -26), each: o => o.children.map((g, i) => ({ o: g, d: [Math.cos(QUILL[i].a), Math.sin(QUILL[i].a), 0], len: 1.5 })), detents: { at: [.55, .75], snd: 'thin' } },
    head: { name: 'Head', task: 'Put the head on', tip: 'The neck is a spring', first: 'head', snd: 'pillar', take: 'tank', needs: ['body'], ins: [NV[0] * 1.8, NV[1] * 1.8, 0], show: [.15, .5, 0], view: v(-24, 10, 3.5, -8, -22), twist: { d: NV, travel: .22, turns: 3, time: 1.8, task: 'Screw the neck in' }, then: (s, tween) => { s.chirp(1); return tween(1.1, () => {}); } },
  },
  service: [{ tool: 'oil', time: .8, task: 'Oil the hip and the knee', tip: 'One drop each, so they do not squeak', view: v(-26, 14, 2.7, -20, -40, 20), points: [{ p: at(...S0.C, 27.2), d: OILD }, { p: at(...S0.K, 32), d: OILD }] }],
  won: ['Off it goes!', 'Left, right, left, right'], wonTitle: 'It walks!', wonWait: 4,
  start: { task: 'Wind it with the crank', tip: 'The legs already step with your hand', hub: CRANK, dial: at(...P, 44), r: 1.05, dir: 1, view: v(-18, 8, 3.3, -20, -24, 0, 1.34) },
};
function coil(o, k) { const c = o.userData.coil; if (!c) return; c.set(4.6, 27 - 7.4 * k, 8, 0, (1 - k) * -4); c.mesh.position.z = (5.2 + (1 - k) * 12) * K; }

/* ---------- работа ---------- */
const PACE = 5.4, RUN = 42;      // рад/с вала на полном заводе; секунд хода от завода до остановки
class Sim {
  constructor(parts, bus) { this.p = parts; this.bus = bus; this.speed = 1; this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, ready: false, running: false, flash: 0, off: 0, wind: 0, up: false, show: 0, path: false, glow: 0, steps: 0, side: 0, still: 0, grab: null, demo: false, clock: 0, nod: 0, nv: 0, sway: 0, sv: 0, ask: 0, beak: 0, sing: 0, next: 9, coil: -1, turned: 0, tapped: 0, seen: 0, rate: 0, msg: null }); }
  stop() { this.running = false; this.up = false; }
  run() { Object.assign(this, { ready: true, running: true, wind: 1, w: PACE, show: 1, demo: true }); }
  enter() { this.demo = false; this.wind = Math.max(this.wind, .95); this.running = true; }
  kick(d) { this.th += d / 2; this.wind = Math.min(1, this.wind + d / (TAU * 3)); this.rate = Math.min(1, this.rate + d * .5); if (this.ready && !this.running && this.wind >= 1) { this.running = true; this.w = 1.5; this.bus.started(); } }
  hand(d) { this.th += d; return d; }
  progress() { return this.wind; }
  rewind() { if (!this.up) this.up = this.wind < .97; }
  chirp(k = 1) { this.sing = .5; this.ask = 1; this.nv += 1.6 * k; this.bus.sound('bchirp', .75, .96 + Math.random() * .1); }
  turnBy(d) { this.th += d / 2; this.turned += Math.abs(d); if (d > 0) this.wind = Math.min(1, this.wind + d / (TAU * 6)); this.rate = Math.min(1, this.rate + Math.abs(d) * .5); this.bus.buzz?.(2); }
  touch(x, y, palm) {
    const c = palm.px(V(...CRANK).setY(CRANK[1] + this.lift)), me = this, ax = V(0, 0, 1), hub = V(...CRANK), r = Math.hypot(c.x - x, c.y - y), face = Math.abs(Math.cos(palm.view.az)) > .3;
    if (face && r < Math.max(56, ARM * K * palm.ppu * 1.45)) { let a = palm.angle(x, y, hub, ax); this.grab = true; palm.buzz(6); return { move(x, y) { const b = palm.angle(x, y, hub, ax), d = wrap(b - a); a = b; me.turnBy(clamp(d, -.6, .6)); }, up() { me.grab = null; me.still = .5; } }; }
    const h = palm.px(this.crown()); if (Math.hypot(h.x - x, h.y - y) < Math.max(40, 20 * K * palm.ppu)) return { orbit: true, move() {}, up(m) { if (!m) { me.tapped++; palm.buzz(8); me.chirp(1.4); } } };
    return null;
  }
  crown() { const l = NECK.l + 13; return V(...at(NECK.x + NV[0] * l + 3, NECK.y + NV[1] * l, 0)).add(V(this.nod * K * 12, this.lift, 0)); }
  key(k, down, again) { if (!down || again) return false; if (k === 'c' || k === 'C') { this.tapped++; this.chirp(1.4); return true; } if (k === 'w' || k === 'W') { this.rewind(); return true; } return false; }
  read() { const v = Math.abs(this.w) / TAU * CYCLE / 10; return [['Steps', String(this.steps)], ['Speed', `${v < .05 ? 0 : v.toFixed(1)} cm/s`], ['Spring', `${Math.round(this.wind * 100)} %`]]; }
  teach() { this.msg = { t: 'One turn of the crank is one step', left: 6 }; }
  lesson() {
    if (this.msg) return this.msg.t; if (this.up) return 'Listen to the ratchet'; if (this.wind < .03 && !this.grab) return 'It ran down. Wind it up again'; if (!this.turned) return 'Turn the crank, slowly, both ways'; if (!this.tapped) return 'Tap the bird on the head';
    if (!this.seen) return 'Switch on the path and watch the toe'; return this.path ? 'Flat below, so the body stays level' : 'One foot is always on the ground';
  }
  step(dt) {
    this.clock += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; const b = this.bus, s0 = this.side;
    if (this.up) { this.wind = Math.min(1, this.wind + dt / 1.7); if (this.wind >= 1) { this.up = false; b.sound('tight', .5, 1.2); } }
    this.still = Math.max(0, this.still - dt); const go = this.running && !this.grab && !this.up && !this.still && this.wind > 0, goal = go ? PACE * this.speed * Math.min(1, Math.sqrt(this.wind / .22)) : 0;
    this.w += (goal - this.w) * (1 - Math.exp(-dt * (go ? 4 : 11))); if (!go && Math.abs(this.w) < .02) this.w = 0;
    this.th += this.w * dt; if (this.running && !this.demo) { this.wind = Math.max(0, this.wind - this.w * dt / (PACE * RUN)); if (this.wind < .004 && !this.up && !this.grab) this.wind = 0; }
    this.rate *= Math.exp(-dt * 7); b.loop('bwind', this.up ? .55 : clamp(this.rate * .8, 0, .6), this.up ? 1.5 : .8 + this.rate * .6); b.loop('bwalk', !this.demo && this.w > .3 ? clamp(this.w / PACE, 0, 1.4) * .3 : 0, .75 + this.w / PACE * .28);
    this.side = standing(this.th); if (this.side !== s0 && (this.ready || this.running)) { const k = clamp(Math.abs(this.w) / PACE + this.rate * .5, .25, 1.3); this.steps++; this.nv += .85 * k; this.sv += (this.side ? 1 : -1) * .5 * k; if (!this.demo) b.sound('bstep', .22 + .2 * k, this.side ? .95 : 1.05); }
    if (this.running && !this.demo && this.w > 1 && (this.next -= dt) < 0) { this.next = 8 + Math.random() * 9; this.chirp(.7); }
    // голова на пружине: толчок на каждом шаге, дальше она качается сама
    const wn = 13, n = Math.max(1, Math.ceil(dt / .012)); for (let i = 0; i < n; i++) { const h = dt / n; this.nv += (-wn * wn * this.nod - 5.5 * this.nv * 1) * h; this.nod += this.nv * h; this.sv += (-wn * wn * 1.3 * this.sway - 5 * this.sv) * h; this.sway += this.sv * h; }
    this.sing = Math.max(0, this.sing - dt); this.ask = Math.max(0, this.ask - dt / 1.1); const open = this.sing > 0 ? Math.abs(Math.sin(this.sing * 4 * PI)) : 0; this.beak += (open - this.beak) * (1 - Math.exp(-dt * 30));
    this.show += ((this.p.lowerL.placed && this.p.footR.placed && (this.ready || this.demo) ? 1 : 0) - this.show) * (1 - Math.exp(-dt * 4)); this.glow += ((this.path ? 1 : 0) - this.glow) * (1 - Math.exp(-dt * 7));
  }
  get lift() { return (lowest(0) - lowest(this.th)) * K; }
  pose() {
    if (!this.lit) { this.lit = 1; for (const p of Object.values(this.p)) p.obj.traverse(o => { if (o.isMesh && !CAST.has(o.material)) o.castShadow = false; }); }
    const o = this.p, th = this.th, f = F0 - th, R = solve(f), L = solve(f + PI - this.off), low = lowest(th), dy = this.lift, on = p => p.placed && !p.loose;
    const put = (id, q, a) => { const p = o[id]; if (!on(p)) return; p.obj.position.x = at(q[0], 0, 0)[0]; p.obj.position.y = at(0, q[1], 0)[1] + dy; p.obj.rotation.z = a; }, up = id => { if (on(o[id])) o[id].obj.position.y = HOME[id][1] + dy; };
    for (const id of ['cheekL', 'cheekR', 'hip', 'posts', 'body', 'tail', 'head']) up(id); put('shaft', O, -th); put('pinion', P, 2 * th); put('crank', P, 2 * th); put('barrel', W, th); put('spring', W, th); put('wheelR', O, f);
    for (const id of ['thigh', 'link', 'rocker', 'fan', 'rod', 'shank']) { const [q, a] = place(id, R); put(id + 'R', q, a); } put('footR', R.Q, tilt(R.Q[1] - low));
    for (const id of ['upperL', 'lowerL']) if (on(o[id])) { o[id].obj.position.y = HOME[id][1] + dy; limb(o[id].obj, L, f + PI - this.off, L.Q[1] - low); }
    const m = f + PI - this.off; o.upperL.obj.userData.mark = [(O[0] + Math.cos(m) * 11.4) * K, (O[1] + Math.sin(m) * 11.4) * K, -19.7 * K];
    if (on(o.spring) && Math.abs(this.coil - this.wind) > .004) { this.coil = this.wind; const c = o.spring.obj.userData.coil; c.set(4.6, 19.6, 6 + this.wind * 4.5, 0, 0, 1 + this.wind * .9); }
    const u = o.head.obj.userData; if (on(o.head)) { const x = clamp(this.nod, -.3, .3) * 13 * K, z = clamp(this.sway, -.3, .3) * 9 * K, l = NECK.l * K, a = u.spring.geometry.attributes.position, r = u.spring.userData.raw; if (Math.abs(x) + Math.abs(z) > 1e-4 || u.bent) { u.bent = Math.abs(x) + Math.abs(z) > 1e-4; for (let i = 0; i < a.count; i++) { const k = (r[i * 3 + 1] / l) ** 2; a.setXYZ(i, r[i * 3] + x * k, r[i * 3 + 1], r[i * 3 + 2] + z * k); } a.needsUpdate = true; } const e = Math.sin(clamp(this.ask, 0, 1) * PI); u.top.position.set(x, l, z); u.top.rotation.set(z / l * 1.4 + e * .34, e * .3, -x / l * 1.6 - e * .06); u.jaw.rotation.z = -.42 * this.beak; }
    const k = this.show; ROAD.visible = k > .01; ROAD.material.opacity = k; ROAD.material.map.offset.x = (walked(th) / CYCLE) % 1;
    PATHS.visible = this.glow > .01; if (PATHS.visible) { PATHS.position.set(at(0, 0, 0)[0], at(0, 0, 0)[1] + dy, 0); PATHS.children[0].material.opacity = this.glow; PATHS.children[1].material.opacity = this.glow * .32; [[R, 1, 2], [L, -1, 5]].forEach(([s, z, i]) => { const a = tilt(s.Q[1] - low); PATHS.children[i].position.set((s.Q[0] + TOE[0] * Math.cos(a) - TOE[1] * Math.sin(a)) * K, (s.Q[1] + TOE[0] * Math.sin(a) + TOE[1] * Math.cos(a)) * K, z * OUT * K); }); }
  }
}

export const bird = {
  id: 'bird', short: 'Walking Bird', still: true, words: { apart: 'The bird will come apart into pieces.', go: 'Take a walk', take: 'steel', heavy: 'tank' }, name: 'Walking Bird', about: 'One crank, two legs, it walks', price: 0, rate: 0, looks, frame, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['bodyB'], body: { c: at(-6, -60, 0), w: 4.2, d: 2.6, low: 3.3 },
  sounds: 'steel brass tank thin wwind pillar hit camgear tooth mesh twist wheel tap rodcap pushrod ring rail crank lclose wscrew wtight tight creak drop wrong bstep bwind bwalk bchirp'.split(' '), note: 'A planar leg linkage: eight links, one degree of freedom',
  controls: [{ label: 'Speed', min: .25, max: 1.6, step: .01, value: 1, set: (s, x) => { s.speed = x; } }, { label: 'Wind it', act: s => s.rewind() }, { label: 'Show path', flip: (s, on) => { s.path = on; s.seen += on; }, get: s => s.path }, { label: 'See inside' }],
};
