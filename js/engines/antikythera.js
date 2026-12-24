// Антикитерский механизм. Числа зубьев и порядок колёс по рентгеновским снимкам фрагментов (Freeth и др., 2006, 2008, 2021), сверено с открытой моделью github.com/ylfeid/antikythera (MIT).
// Миллиметры. Z — ось всех колёс, лицевая сторона +Z, задняя −Z. Начало координат на оси Солнца.
import * as T from '../../vendor/three.js';
import { cyl, lathe, ext, tube, brick, rounded, hole, tubePath, gearShape, turned, inside, click, Build } from '../kit.js';
import { caps, loadCaps, matcap, inked } from '../materials.js';
import { SYN, YEAR, toJD, fromJD, sky, syzygy, lunation, eclipse } from './eclipse.js';

const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, K = .025, V = (x, y, z) => new T.Vector3(x, y, z), ZZ = V(0, 0, 1);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mod = (a, n) => ((a % n) + n) % n, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, at = (x, y, z) => [x * K, y * K, z * K];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

/* ---------- где стоят оси ---------- */
const polar = ([x, y], r, a) => [x + r * Math.cos(a * RAD), y + r * Math.sin(a * RAD)], dir = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
const meet = (p, r, q, s, side) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), a = (r * r - s * s + d * d) / 2 / d, h = Math.sqrt(r * r - a * a) * side, x = (q[0] - p[0]) / d, y = (q[1] - p[1]) / d; return [p[0] + x * a - y * h, p[1] + y * a + x * h]; };
const b = [0, 0], e = [0, -16], d = polar(e, 39.75, 170), m = polar(e, 62.5, 76), c = meet(b, 25.5, d, 18, -1), l = meet(b, 25.5, m, 37.25, -1), n = [0, m[1] + Math.sqrt(21.08 ** 2 - m[0] ** 2)], f = polar(e, 60.25, -70), g = [0, f[1] - Math.sqrt(23.1 ** 2 - f[0] ** 2)];
const KR = 20, ECC = .82, PINR = 7.4, BACK = -21, FRONT = 14, W = 80, Y0 = -156, Y1 = 134;      // k стоят на колесе e3 в 20 мм от его оси; палец на 7,4 мм, эксцентриситет 0,82 — отсюда неровный ход Луны
const SP = { met: { c: n, turns: 5, months: 235, r: 30, p: 6 }, sar: { c: g, turns: 4, months: 223, r: 30, p: 7.5 } }, reach = (s, a) => s.r + s.p * a / TAU;

/* ---------- углы: всё считается от одного числа — лет с сегодняшнего дня ---------- */
const JD0 = toJD(Date.now()), NOW = sky(JD0), Q = 64 / 38, pair = (oa, za, zb, fi) => { const ta = TAU / za, tb = TAU / zb, o = fi + PI - tb * (.5 - mod((fi - oa) / ta, 1)); return mod(o + tb / 2, tb) - tb / 2; };      // зуб одного колеса попадает во впадину другого
const O = { b: 0 }; O.c = pair(0, 64, 38, dir(b, c)); O.d = pair(O.c, 48, 24, dir(c, d)); O.e2 = pair(O.d, 127, 32, dir(d, e)); O.l = pair(0, 64, 38, dir(b, l)); O.m = pair(O.l, 53, 96, dir(l, m)); O.e3 = pair(O.m, 27, 223, dir(m, e)); O.n = pair(O.m, 15, 53, dir(m, n)); O.f = pair(O.e3, 188, 53, dir(e, f)); O.g = pair(O.f, 30, 54, dir(f, g));
O.k1 = pair(O.e2 - O.e3, 50, 50, PI / 2); const PIN = PI - NOW.M * RAD - O.k1;
function angles(yr) {
  const u = -TAU * yr, A = { b: u, c: O.c - u * Q, l: O.l - u * Q }; A.d = O.d + u * Q * 2; A.e2 = O.e2 - u * Q * 2 * 127 / 32; const mm = u * Q * 53 / 96; A.m = O.m + mm; const e3 = -mm * 27 / 223; A.e3 = O.e3 + e3; A.n = O.n - mm * 15 / 53; A.f = O.f - e3 * 188 / 53; A.g = O.g + e3 * 188 / 53 * 30 / 54;
  A.k1 = O.k1 - (A.e2 - O.e2 - e3); const k = A.k1 + PIN; A.k2 = Math.atan2(PINR * Math.sin(k), PINR * Math.cos(k) + ECC); A.k2 += TAU * Math.round((k - A.k2) / TAU);      // палец k1 ведёт паз k2, оси чуть разнесены
  A.e6 = A.e3 + (O.e6 ||= pair(A.k2, 50, 50, -PI / 2) + A.k2) - A.k2; A.moon = (O.b3 ||= pair(A.e6, 32, 32, PI / 2) + A.e6) - A.e6; A.a = -u * 223 / 48; return A;
}
const A0 = angles(0), SUN = PI / 2 - NOW.sun * RAD, MOON = PI / 2 - NOW.moon * RAD - A0.moon;
const spiral = (s, k0, shift) => mod(lunation(JD0) - k0 + shift, s.months) / s.months * s.turns * TAU, KM = Math.round(lunation(toJD(Date.UTC(2014, 0, 1)))), KS = Math.round(lunation(toJD(Date.UTC(2024, 3, 8)))), MET = spiral(SP.met, KM, 0), SAR = spiral(SP.sar, KS, .1);

/* ---------- надписи ---------- */
const ZODIAC = 'ΚΡΙΟΣ ΤΑΥΡΟΣ ΔΙΔΥΜΟΙ ΚΑΡΚΙΝΟΣ ΛΕΩΝ ΠΑΡΘΕΝΟΣ ΧΗΛΑΙ ΣΚΟΡΠΙΟΣ ΤΟΞΟΤΗΣ ΑΙΓΟΚΕΡΩΣ ΥΔΡΟΧΟΟΣ ΙΧΘΥΕΣ'.split(' '), EGYPT = 'ΘΩΘ ΦΑΩΦΙ ΑΘΥΡ ΧΟΙΑΚ ΤΥΒΙ ΜΕΧΕΙΡ ΦΑΜΕΝΩΘ ΦΑΡΜΟΥΘΙ ΠΑΧΩΝ ΠΑΥΝΙ ΕΠΕΙΦ ΜΕΣΟΡΗ'.split(' ');
const CORINTH = 'ΦΟΙ ΚΡΑ ΛΑΝ ΜΑΧ ΔΩΔ ΕΥΚ ΑΡΤ ΨΥΔ ΓΑΜ ΑΓΡ ΠΑΝ ΑΠΕ'.split(' '), STARS = ['ΚΡΙΟΣ ΑΡΧΕΤΑΙ ΕΠΙΤΕΛΛΕΙΝ', 'ΥΑΔΕΣ ΔΥΝΟΥΣΙΝ ΕΣΠΕΡΙΑΙ', 'ΛΥΡΑ ΕΠΙΤΕΛΛΕΙ ΕΣΠΕΡΙΑ', 'ΠΛΕΙΑΣ ΕΠΙΤΕΛΛΕΙ ΕΩΙΑ'], STARS2 = ['ΤΑΥΡΟΣ ΑΡΧΕΤΑΙ ΕΠΙΤΕΛΛΕΙΝ', 'ΑΕΤΟΣ ΕΠΙΤΕΛΛΕΙ ΕΣΠΕΡΙΟΣ', 'ΔΙΔΥΜΟΙ ΑΡΧΟΝΤΑΙ ΕΠΙΤΕΛΛΕΙΝ', 'ΑΡΚΤΟΥΡΟΣ ΔΥΝΕΙ ΕΩΙΟΣ'];
const FACE = 'Georgia,"Times New Roman","DejaVu Serif",serif', INK = [.17, .11, .07];
const arcText = (q, s, r, a, size, gap = 1.1) => { q.font = `600 ${size}px ${FACE}`; const w = [...s].map(x => q.measureText(x).width * gap), all = w.reduce((x, y) => x + y, 0); let t = a - all / 2 / r; [...s].forEach((x, i) => { t += w[i] / 2 / r; q.save(); q.rotate(t + PI / 2); q.fillText(x, 0, -r); q.restore(); t += w[i] / 2 / r; }); };
const ticks = (q, k, r0, r1, R1, big) => { for (let i = 0; i < k; i++) { const a = i / k * TAU - PI / 2, x = Math.cos(a), y = Math.sin(a), r = big(i) ? R1 : r1; q.beginPath(); q.moveTo(x * r0, y * r0); q.lineTo(x * r, y * r); q.stroke(); } };
const circle = (q, r) => { q.beginPath(); q.arc(0, 0, r, 0, TAU); q.stroke(); };
const frontInk = () => inked(1120, 2030, (q, w, h) => {
  const S = w / (W * 2); q.lineWidth = 1.6; q.save(); q.translate(w / 2, Y1 * S); circle(q, 53.2 * S); circle(q, 62.6 * S); ticks(q, 360, 62.6 * S, 60.8 * S, 59.6 * S, i => i % 5 === 0); q.lineWidth = 3; ticks(q, 12, 53.2 * S, 62.6 * S, 62.6 * S, () => true); ZODIAC.forEach((s, i) => arcText(q, s, 56.5 * S, (i + .5) * 30 * RAD - PI / 2, 27, 1.12)); q.restore();
  q.font = `600 34px ${FACE}`; const lines = (list, y) => list.forEach((s, i) => { q.fillText(s, w / 2, y + i * 62); q.globalAlpha = .5; q.fillRect(w * .1, y + i * 62 + 30, w * .8, 1.5); q.globalAlpha = 1; }); lines(STARS, 90); lines([...STARS2, 'ΤΡΟΠΑΙ ΘΕΡΙΝΑΙ', 'ΙΣΗΜΕΡΙΑ ΦΘΙΝΟΠΩΡΙΝΗ'], (Y1 + 90) * S); q.lineWidth = 3; q.strokeRect(22, 22, w - 44, h - 44);
}, INK);
const ringInk = () => inked(1060, 1060, (q, w) => { q.translate(w / 2, w / 2); const S = w / 151; q.lineWidth = 1.6; circle(q, 64.2 * S); circle(q, 74.6 * S); ticks(q, 365, 64.2 * S, 66 * S, 67.2 * S, i => i % 30 % 5 === 0); q.lineWidth = 3; for (let i = 0; i <= 12; i++) { const a = i * 30 / 365 * TAU - PI / 2; q.beginPath(); q.moveTo(Math.cos(a) * 64.2 * S, Math.sin(a) * 64.2 * S); q.lineTo(Math.cos(a) * 74.6 * S, Math.sin(a) * 74.6 * S); q.stroke(); } EGYPT.forEach((s, i) => arcText(q, s, 70.4 * S, (i * 30 + 15) / 365 * TAU - PI / 2, 29, 1.16)); }, INK);
// две спирали: сверху 235 месяцев за 5 оборотов, снизу 223 месяца за 4; значки Σ и Η — настоящие затмения Луны и Солнца
const backInk = () => inked(1280, 2320, (q, w, h) => {
  const S = w / (W * 2), path = (s, a0, a1, o) => { q.beginPath(); for (let a = a0; a <= a1 + .001; a += .03) { const r = (reach(s, a) + o) * S; q.lineTo(Math.cos(a - PI / 2) * r, Math.sin(a - PI / 2) * r); } q.stroke(); };
  for (const [s, cells] of [[SP.met, i => { const y = Math.floor((i + .5) * 19 / 235), first = Math.ceil(y * 235 / 19 - .5); return [CORINTH[Math.min(11, i - first)] || 'ΑΠΕ']; }], [SP.sar, i => { const o = []; if (syzygy(KS + i + .5).kind) o.push('Σ'); if (syzygy(KS + i).kind) o.push('Η'); return [o.join(' ')]; }]]) {
    q.save(); q.translate(w / 2 , (Y1 - s.c[1]) * S); const end = s.turns * TAU; q.lineWidth = 6; path(s, 0, end, 0); path(s, end, end + TAU, 0); q.lineWidth = 1.7;
    for (let i = 0; i <= s.months; i++) { const a = i / s.months * end, r = reach(s, a), x = Math.cos(a - PI / 2) * S, y = Math.sin(a - PI / 2) * S; q.beginPath(); q.moveTo(x * r, y * r); q.lineTo(x * (r + s.p), y * (r + s.p)); q.stroke(); if (i < s.months) { const t = cells(i)[0], mid = (i + .5) / s.months * end; if (t) arcText(q, t, (reach(s, mid) + s.p / 2) * S, mid - PI / 2, s === SP.met ? 13 + 5 * mid / end : 27, 1); } }
    q.font = `600 46px ${FACE}`; q.fillText(s === SP.met ? 'ΣΛΕ' : 'ΣΚΓ', 0, -112); q.font = `600 24px ${FACE}`; q.fillText(s === SP.met ? 'ΕΤΗ ΙΘ' : 'ΕΚΛΕΙΨΕΙΣ', 0, 122); q.lineWidth = 2; circle(q, 24 * S); q.restore();
  }
  q.lineWidth = 3; q.strokeRect(24, 24, w - 48, h - 48);
}, INK);

function looks(M) {
  if (M.antB) return; const metal = (nm, grain, o) => matcap(nm, { grain, shade: [.56, .5, .44], ...o });
  Object.assign(M, {
    antB: metal('brass', [.1, .05, 36], { tint: [1.12, .98, .78] }), antD: metal('brassSatin', [.12, .06, 34], { tint: [1.02, .66, .46] }), antG: metal('gilt', [.1, .05, 34], { tint: [1.12, .98, .78] }), antS: metal('ground', [.05, .025, 40], { tint: [.98, .82, .6] }), pegB: metal('gilt', [.05, .03, 30], { tint: [1.3, 1.12, .86] }),
    plateA: metal('brassSatin', [.16, .1, 22], { tint: [.52, .47, .42] }), antF: metal('brassSatin', [.12, .06, 26], { tint: [1.12, .99, .82] }), antR: metal('brassSatin', [.12, .06, 26], { tint: [1.12, .99, .82] }), antC: metal('brassSatin', [.1, .05, 34], { tint: [1.12, .74, .54] }), handA: metal('blueSteel', [.05, .03, 30], { tint: [.9, .95, 1.15], shade: [.5, .5, .56] }), goldA: metal('gilt', [.05, .03, 30], { tint: [1.45, 1.2, .8] }),
    walnutA: matcap('wood', { lacquer: true, map: M.walnut.map, shade: [.5, .46, .44] }), silverA: matcap('rhodium', { tint: [1.3, 1.3, 1.32], shade: [.7, .7, .74] }), nightA: matcap('blackAlu', { tint: [.7, .7, .8], shade: [.7, .7, .74] }), inkF: frontInk(), inkC: ringInk(), inkR: backInk(),
  });
}

/* ---------- детали; каждое колесо строится вокруг своей оси, Z настоящий ---------- */
const petals = (r0, r1, k, w, a0 = 0) => [...Array(k)].map((_, i) => { const a = a0 + i / k * TAU, z = a0 + (i + 1) / k * TAU, p = new T.Path(), q = r => Math.asin(w / 2 / r); p.moveTo(Math.cos(a + q(r1)) * r1, Math.sin(a + q(r1)) * r1); p.absarc(0, 0, r1, a + q(r1), z - q(r1), false); p.absarc(0, 0, r0, z - q(r0), a + q(r0), true); return p; });
const gear = (k, mo, th, holes = [], bevel = .1) => { const s = gearShape(k, mo, 0); s.holes.push(...holes); return turned(ext(s, th, bevel, 24), 'z'); };
const square = r => { const p = new T.Path(); p.moveTo(-r, -r); p.lineTo(-r, r); p.lineTo(r, r); p.lineTo(r, -r); p.closePath(); return p; };
const decal = (M, geo, mat, x, y, z, back) => { const o = new T.Mesh(geo, M[mat]); o.position.set(x * K, y * K, z * K); if (back) o.rotation.y = PI; o.userData.noGhost = o.userData.ink = true; o.receiveShadow = true; return o; };
const stud = (q, [x, y], a, z, r = 1.5) => q.add(tube(0, r, Math.min(a, z), Math.max(a, z), 'z', 24), 'antS', [x, y, 0]);
const sheet = holes => { const s = rounded(-W, Y0, W, Y1, 2); s.holes.push(...holes); return s; }, POSTS = [[-73, 78], [73, 78], [73, -98], [-73, -98]], BLOCKS = [[-76.4, 130.4], [76.4, 130.4], [76.4, -152.4], [-76.4, -152.4]];      // стойки держат оба циферблата, бруски в углах — ящик
const hand = (q, r0, r1, z, mat) => { const s = new T.Shape(); s.moveTo(-r0, -1.5); s.lineTo(r1 - 12, -.9); s.lineTo(r1 - 9, -2.2); s.lineTo(r1, 0); s.lineTo(r1 - 9, 2.2); s.lineTo(r1 - 12, .9); s.lineTo(-r0, 1.5); return q.add(ext(s, 1.1, .2, 6), mat, [0, 0, z]); };
const arm = s => M => {      // стрелка спирали: ползунок с иглой ходит по канавке
  const o = new T.Group(), sh = rounded(3.6, -2.6, 67, 2.6, 1), q = B(); sh.holes.push(rounded(9, -.9, 64, .9, .85, T.Path)); q.add(ext(sh, 1.2, .2, 10), 'handA', [0, 0, -24.4]).add(tube(2.85, 4.8, -26, -22.8, 'z', 32), 'antG').add(ext(rounded(-12, -2, -3.8, 2, .9), 1.2, .2, 6), 'handA', [0, 0, -24.4]); o.add(q.done(M));
  const t = o.userData.slide = B().add(ext(rounded(-2.6, -3.6, 2.6, 3.6, .8), 1.8, .2, 6), 'goldA', [0, 0, -25.4]).add(cyl(.7, .25, 3.2, 'z', 14), 'goldA', [0, 0, -23]).done(M); t.position.x = 45 * K; o.add(t); return o;
};
const saddle = (h, at, s) => { const p = new T.Shape(); if (s < 0) { p.moveTo(0, -8.6); p.lineTo(h, -8.6); p.lineTo(h, -2.2); p.absarc(h, 0, 2.2, -PI / 2, PI / 2, true); p.lineTo(h, 8.6); p.lineTo(0, 8.6); } else { p.moveTo(0, -8.6); p.lineTo(h, -8.6); p.lineTo(h, 8.6); p.lineTo(0, 8.6); p.lineTo(0, 2.2); p.absarc(0, 0, 2.2, PI / 2, -PI / 2, true); } p.closePath(); return p; };
const MAKE = {
  plate: M => {
    const s = rounded(-W, -104, W, 84, 3), q = B(), notch = new T.Path(); s.holes.push(hole(...b, 3.4), hole(...d, 7.3), hole(...m, 7.9), hole(...e, 1.6), rounded(60.5, -17, 72.5, 17, 1.5, T.Path)); void notch;
    q.add(ext(s, 2, .25, 24), 'plateA'); for (const p of [c, l]) stud(q.add(tube(0, 3.4, 1, 1.7, 'z', 28), 'antB', [...p, 0]), p, 1, 5.7); for (const [p, z] of [[n, -13.4], [f, -13.2], [g, -13.4]]) stud(q, p, -1, z, 1.6);
    for (const [x, y] of POSTS) q.add(tube(0, 3, 1, FRONT - .9, 'z', 28), 'antD', [x, y, 0]).add(tube(0, 3, BACK + .9, -1, 'z', 28), 'antD', [x, y, 0]); q.add(ext(saddle(4.5, 4.5, -1), 7, .2), 'antD', [76.4, 0, -1], [0, PI / 2, 0]).add(tube(3.4, 6, 1, 1.6, 'z', 32), 'antB'); return q.done(M);
  },
  b2: M => B().add(gear(64, .5, 1.7, [hole(0, 0, 2.6)]), 'antB', [0, 0, 2.6]).add(tube(2.5, 3.3, -1, 10, 'z', 32), 'antS').add(ext(Object.assign(rounded(-4.2, -4.2, 4.2, 4.2, .5), { holes: [hole(0, 0, 2.5)] }), 7, .15), 'antS', [0, 0, 7]).done(M),
  c: M => B().add(gear(38, .5, 1.7, [hole(0, 0, 1.6)]), 'antB', [0, 0, 2.6]).add(gear(48, .5, 1.6, [hole(0, 0, 1.6), ...petals(4.6, 9.2, 4, 2.2)]), 'antD', [0, 0, 4.8]).add(tube(1.5, 3.2, 1.8, 5.7, 'z', 24), 'antG').done(M),
  l: M => B().add(gear(38, .5, 1.7, [hole(0, 0, 1.6)]), 'antB', [0, 0, 2.6]).add(gear(53, .5, 1.6, [hole(0, 0, 1.6), ...petals(4.8, 10.4, 4, 2.4)]), 'antD', [0, 0, 4.8]).add(tube(1.5, 3.2, 1.8, 5.7, 'z', 24), 'antG').done(M),
  m: M => B().add(gear(96, .5, 1.6, [hole(0, 0, 1.6), ...petals(8.6, 20.6, 4, 3.4)]), 'antB', [0, 0, 4.8]).add(cyl(1.7, 1.7, 20.4, 'z', 24), 'antS', [0, 0, -3.8]).add(tube(1.6, 7.6, -.9, .9, 'z', 40), 'antG').add(tube(1.6, 4, 1, 6.3, 'z', 28), 'antG').add(gear(27, .5, 1.9, [hole(0, 0, 1.6)]), 'antB', [0, 0, -7.6]).add(gear(15, .62, 1.7, [hole(0, 0, 1.6)]), 'antD', [0, 0, -12]).done(M),
  moon: M => B().add(gear(32, .5, 1.7, [hole(0, 0, 2.1)]), 'antB', [0, 0, -2.6]).add(tube(0, 2.2, -3.8, 26.6, 'z', 28), 'antS').done(M),
  d: M => B().add(gear(127, .5, 1.6, [hole(0, 0, 1.6), ...petals(8.4, 27.4, 4, 4)]), 'antB', [0, 0, -4.9]).add(cyl(1.7, 1.7, 12.4, 'z', 24), 'antS').add(tube(1.6, 7, -.9, .9, 'z', 40), 'antG').add(tube(1.6, 4, -5.9, -1, 'z', 28), 'antG').add(gear(24, .5, 1.7, [hole(0, 0, 1.6)]), 'antD', [0, 0, 4.8]).done(M),
  e12: M => {      // два вала один в другом: сквозной e1 и труба e2
    const o = new T.Group(), a = o.userData.in = B().add(gear(32, .5, 1.7, [hole(0, 0, 1.4)]), 'antB', [0, 0, -2.6]).add(cyl(1.5, 1.5, 20.6, 'z', 24), 'antS', [0, 0, -9.1]).done(M), t = o.userData.out = B().add(gear(32, .5, 1.6, [hole(0, 0, 1.6)]), 'antD', [0, 0, -4.9]).add(tube(1.6, 2.6, -13, -4, 'z', 28), 'antS').done(M); o.add(a, t); return o;
  },
  e3: M => {
    const q = B(), r = new T.Shape(); r.absarc(0, 0, 38, 0, TAU, false); const t = gearShape(188, .5, 0); t.holes.push(hole(0, 0, 40)); q.add(gear(223, .5, 1.9, [hole(0, 0, 2.7), ...petals(30, 38.6, 6, 6, PI / 6)]), 'antB', [0, 0, -7.6]).add(turned(ext(t, 1.6, .1, 40), 'z'), 'antD', [0, 0, -9.5]).add(tube(2.7, 5.4, -10.6, -8.4, 'z', 32), 'antG');
    for (let i = 0; i < 8; i++) { const a = (i + .5) * PI / 4; q.add(cyl(1, 1, .7, 'z', 16), 'pegB', [Math.cos(a) * 43.2, Math.sin(a) * 43.2, -10.5]); } return q.add(tube(0, 2.2, -10.9, -8.5, 'z', 24), 'antG', [0, KR, 0]).add(cyl(1.5, 1.5, 3, 'z', 24), 'antS', [0, KR, -11.6]).add(cyl(.85, .85, 3.4, 'z', 20), 'antS', [-ECC, KR, -14.2]).done(M);
  },
  e5: M => B().add(gear(50, .4, 1.7, [hole(0, 0, 2.5)]), 'antB', [0, 0, -12]).add(tube(2.5, 4.4, -12.9, -10.9, 'z', 28), 'antG').done(M),
  k1: M => inside(B().add(gear(50, .4, 1.7, [hole(0, 0, 1.6)]), 'antB', [0, 0, -12]).add(cyl(.8, .8, 3.8, 'z', 18), 'pegB', [Math.cos(PIN) * PINR, Math.sin(PIN) * PINR, -14]).done(M)),
  k2: M => { const p = rounded(5.6, -.95, 9.1, .95, .9, T.Path); return B().add(gear(50, .4, 1.6, [hole(0, 0, .95), p]), 'antD', [0, 0, -14.2]).add(tube(.9, 2.4, -15.4, -14.9, 'z', 24), 'antG').done(M); },
  e6: M => B().add(gear(50, .4, 1.6, [hole(0, 0, 1.5)]), 'antB', [0, 0, -14.2]).add(tube(1.5, 3.4, -19.3, -14.9, 'z', 28), 'antG').done(M),
  n: M => B().add(gear(53, .62, 1.7, [hole(0, 0, 1.7), ...petals(5.4, 13.2, 4, 3)]), 'antB', [0, 0, -12]).add(tube(1.7, 2.8, -14, -10.6, 'z', 28), 'antS').add(tube(0, 2.8, -25.8, -14, 'z', 28), 'antS').done(M),
  f: M => B().add(gear(53, .5, 1.6, [hole(0, 0, 1.7), ...petals(4.6, 10.6, 4, 2.4)]), 'antB', [0, 0, -9.5]).add(gear(30, .55, 1.7, [hole(0, 0, 1.7)]), 'antD', [0, 0, -12]).add(tube(1.7, 3, -13.2, -8.4, 'z', 28), 'antG').done(M),
  g: M => B().add(gear(54, .55, 1.7, [hole(0, 0, 1.7), ...petals(5, 11.8, 4, 2.8)]), 'antB', [0, 0, -12]).add(tube(1.7, 2.8, -14, -10.6, 'z', 28), 'antS').add(tube(0, 2.8, -25.8, -14, 'z', 28), 'antS').done(M),
  back: M => { const q = B().add(ext(sheet([hole(...n, 3.2), hole(...g, 3.2)]), 1.6, .25, 24), 'antR', [0, 0, BACK]); for (const s of [n, g]) q.add(tube(3.2, 6, BACK - 1.3, BACK - .8, 'z', 32), 'antG', [...s, 0]); const o = q.done(M); o.add(decal(M, new T.PlaneGeometry(W * 2 * K, (Y1 - Y0) * K), 'inkR', 0, (Y0 + Y1) / 2, BACK - .84, true)); return o; },
  pm: arm(SP.met), ps: arm(SP.sar),
  b1: M => B().add(gear(223, .583, 2.4, [square(4.25), ...petals(12, 56, 4, 8)], .15), 'antB', [0, 0, 9.6]).add(tube(6, 10.5, 10.7, 11.5, 'z', 40), 'antD').add(tube(3, 4.2, 10.6, 19, 'z', 32), 'antG').add(tube(4, 10.4, 10.7, 11.2, 'z', 40), 'antD').done(M),
  a1: M => { const o = new T.Group(), s = gearShape(48, .606, PI / 48); s.holes.push(hole(0, 0, 2)); o.add(o.userData.spin = B().add(turned(ext(s, 2.6, .12, 20), 'z'), 'antB', [66.4, 0, 0], [0, PI / 2, 0]).add(tube(1.3, 2.1, 64, 80.4, 'x', 28), 'antS').add(tube(2, 4.6, 67.6, 72.6, 'x', 32), 'antG').done(M), B().add(ext(saddle(4, 0, 1), 7, .2), 'antG', [76.4, 0, 0], [0, PI / 2, 0]).done(M)); return o; },
  front: M => { const o = B().add(ext(sheet([hole(0, 0, 52)]), 1.6, .25, 96), 'antF', [0, 0, FRONT]).done(M); o.add(decal(M, new T.PlaneGeometry(W * 2 * K, (Y1 - Y0) * K), 'inkF', 0, (Y0 + Y1) / 2, FRONT + .84)); const r = o.userData.ring = new T.Group(), s = new T.Shape(); s.absarc(0, 0, 75.4, 0, TAU, false); s.holes.push(hole(0, 0, 63.4)); r.add(B().add(turned(ext(s, 1, .15, 128), 'z'), 'antC', [0, 0, FRONT + 1.2]).done(M), decal(M, new T.RingGeometry(63.4 * K, 75.5 * K, 160), 'inkC', 0, 0, FRONT + 1.76)); o.add(r); return o; },
  sunp: M => { const o = new T.Group(), q = hand(B(), 12, 76, 18.2, 'goldA').add(tube(4.2, 7, 16.8, 19.4, 'z', 40), 'antG').add(tube(0, 5, 18.6, 20, 'z', 40), 'goldA', [44, 0, 0]); const s = new T.Shape(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? 5.4 : 9; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } o.add(q.add(ext(s, .9, .15, 6), 'goldA', [44, 0, 18.9]).done(M)); return inside(o); },
  moonp: M => { const o = new T.Group(), q = hand(B(), 10, 62, 25, 'handA').add(tube(2.2, 5.6, 23.4, 26.4, 'z', 40), 'antG').add(turned(new T.TorusGeometry(6.6, .7, 12, 48), 'z'), 'silverA', [31, 0, 25]); o.add(q.done(M)); const h = (mat, a) => { const s = new T.SphereGeometry(5.4 * K, 40, 20, 0, TAU, 0, PI / 2), t = new T.Mesh(s.rotateX(a), M[mat]); t.castShadow = true; return t; }, u = o.userData.ball = new T.Group(); u.add(h('silverA', PI / 2), h('nightA', -PI / 2)); u.position.set(31 * K, 0, 25 * K); o.add(u); return o; },
  case: M => {
    const s = rounded(-90, -166, 90, 144, 3), z0 = -31, z1 = 30, q = B(); s.holes.push(rounded(-81, -157, 81, 135, 1.5, T.Path)); q.add(ext(s, z1 - z0, 1, 10), 'walnutA', [0, 0, (z0 + z1) / 2]); const t = rounded(-96, -36, 96, 34, 4); for (const y of [-169, 147]) q.add(ext(t, 7, 1.4, 10), 'walnutA', [0, y, 0], [PI / 2, 0, 0]);
    for (const [x, y] of BLOCKS) q.add(brick(9, 9, 9.1), 'walnutA', [x, y, -26.4]); return q.add(tube(3.2, 7.4, 89.6, 91, 'x', 40), 'antG', [0, 0, -5.5]).add(cyl(3.3, 3.3, .3, 'x', 28), 'nightA', [90.1, 0, -5.5]).done(M);
  },
  crank: M => inside(B().add(tube(0, 3, 81, 98, 'x', 32), 'antS').add(tube(0, 1.25, 70, 82, 'x', 20), 'antS').add(ext(rounded(-4, -4, 4, 27, 3.6), 2.6, .5, 12), 'antB', [96.6, 0, 0], [0, PI / 2, 0]).add(tube(0, 4.4, 97.8, 99, 'x', 32), 'antG').add(lathe([[0, 98], [2.6, 98], [3.4, 100], [4.4, 106], [4, 112], [2.4, 114], [0, 114.4]], 'x', 32), 'walnutA', [0, 22.6, 0]).add(tube(0, 3, 97.6, 98.6, 'x', 24), 'antG', [0, 22.6, 0]).done(M)),
};
const HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, [0, 0, 0]])), onE3 = (x, y, a) => { const q = a, u = Math.cos(q), w = Math.sin(q); return [e[0] + x * u - y * w, e[1] + x * w + y * u]; };
for (const [k, p] of Object.entries({ c, l, m, d, e12: e, e3: e, e5: e, e6: e, n, f, g, pm: n, ps: g })) HOME[k] = at(p[0], p[1], 0); HOME.k1 = at(...onE3(0, KR, O.e3), 0); HOME.k2 = at(...onE3(-ECC, KR, O.e3), 0); HOME.a1 = HOME.crank = at(0, 0, -5.5);

/* ---------- порядок сборки ---------- */
const v = (az, el, r, x = 0, y = 0, z = 0, h = 1.1) => ({ az, el, r, h, t: at(x, y, z) }), F = [0, 0, 1], R = [0, 0, -1], peg = (list, z, dir, s = .5, view) => list.map(([x, y]) => ({ p: at(x, y, z), d: dir, s, look: 'peg', view })), mid = (Y0 + Y1) / 2;
const MESH = (axis, d, view, o) => ({ axis, d, a: .13, travel: .1, n: 4, tick: 'tooth', snd: 'camgear', task: 'Turn it until the teeth meet', tip: 'Slide your finger left and right', view, ...o });
const home0 = (s, tween) => { const a = s.yr; if (a) tween(.7, k => { s.yr = a * (1 - k); }); };
const FACEV = v(-20, 16, 2.7, 0, -8, 0, 1.2), REAR = v(160, 14, 2.7, 0, -8, 0, 1.2), WHOLE = v(-24, 14, 2.95, 4, mid - 1, 0, 1.4), WHOLER = v(156, 12, 2.95, 4, mid - 1, 0, 1.4);
const LEVEL = {
  overview: v(-26, 14, 2.9, 5, mid, 0, 1.42), title: v(-26, 14, 2.9, 5, mid, 0, 1.6), play: v(-13, 9, 2.6, 3, mid + 3, 0, 1.42), idle: 'Crank time forward and back', driver: 'mallet', flips: [2, 7], wonTitle: 'It tells the sky', wonWait: 3, won: ['The sky is moving', 'One turn of the big wheel is one year'],
  trays: [['plate', 'b2', 'c'], ['l', 'm'], ['moon', 'd', 'e12'], ['e3', 'e5', 'k1'], ['k2', 'e6', 'a1'], ['n', 'f', 'g'], ['back', 'pm', 'ps'], ['b1', 'front'], ['sunp', 'moonp'], ['case', 'crank']], service: [],
  start: { task: 'Turn the crank', tip: 'You are winding time itself', view: v(-60, 10, 2.5, 60, 0, 0, 1), hub: at(100, 0, -5.5), axis: [1, 0, 0], dial: at(116, 0, -5.5), dialR: .95, r: 1.2, dir: 1, oneway: true },
  parts: {
    plate: { name: 'Main plate', task: 'Start with the main plate', tip: 'Drag the part up to its outline', first: 'main plate', snd: 'brass', take: 'brass', heavy: true, needs: [], ins: [0, 0, 1.6], show: [-.3, .5, 0], view: FACEV },
    b2: { name: 'Sun wheel', task: 'Drop in the Sun wheel', tip: '64 teeth, one turn a year', first: 'Sun wheel', snd: 'camgear', take: 'brass', needs: ['plate'], ins: [0, 0, 1.6], show: [-.6, .5, 0], view: v(-22, 22, 1.8, 0, 0, 4) },
    c: { name: 'Moon train, first pair', task: 'Set the first Moon pair', tip: '38 and 48 teeth', first: 'first Moon pair', snd: 'camgear', take: 'brass', needs: ['b2'], ins: [0, 0, 1.4], show: [-.6, .5, 0], view: v(-10, 24, 1.8, -14, 0, 4), rock: MESH(F, F), bolts: peg([c], 5.72, F, .38) },
    l: { name: 'Calendar train, first pair', task: 'Set the first calendar pair', tip: '38 and 53 teeth', first: 'first calendar pair', snd: 'camgear', take: 'brass', needs: ['c'], ins: [0, 0, 1.4], show: [-.6, .5, 0], view: v(-26, 24, 1.9, 12, 6, 4), rock: MESH(F, F), bolts: peg([l], 5.72, F, .38) },
    m: { name: 'Calendar arbor', task: 'Push the calendar arbor through', tip: 'Three wheels on one shaft', first: 'calendar arbor', snd: 'mesh', take: 'brass', slow: true, needs: ['l'], ins: [0, 0, 1.8], show: [-.5, .7, 0], view: v(-26, 22, 2.1, 10, 22, 2),
      turn: { var: 'yr', free: true, axis: F, dir: -1, hub: at(0, 0, 4), dial: at(0, 0, 7.5), r: .62, reach: 2.4, turns: .75, clicks: 48, tick: 'tooth', end: 'mesh', task: 'Turn the Sun wheel', tip: 'Clockwise. One turn is one year', view: v(-14, 24, 2, 2, 10, 4) } },
    moon: { name: 'Moon shaft', task: 'Now from behind: the Moon shaft', tip: 'It runs through the Sun wheel', first: 'Moon shaft', snd: 'rail', needs: ['m'], ins: [0, 0, -1.8], show: [-.4, 2.5, 0], view: v(158, 18, 2, 0, -6, -2), detents: { at: [.75], snd: 'wbezel' }, pre: home0 },
    d: { name: 'Moon wheel, 127 teeth', task: 'Fit the 127-tooth wheel', tip: '254 sidereal months in 19 years, halved', first: '127-tooth wheel', snd: 'camgear', take: 'brass', slow: true, needs: ['m'], ins: [0, 0, -1.7], show: [-.4, 2.6, 0], view: v(168, 20, 2, -26, -8, -4), pre: home0, rock: MESH(R, R) },
    e12: { name: 'Shaft inside a shaft', task: 'Add the nested shafts', tip: 'One turns inside the other', first: 'nested shafts', snd: 'rail', needs: ['moon', 'd'], ins: [0, 0, -1.6], show: [-.4, 2.6, 0], view: v(158, 18, 1.6, 0, -14, -6), pre: home0 },
    e3: { name: 'Turntable, 223 teeth', task: 'Lay on the turntable', tip: '223 months: the eclipse cycle', first: 'turntable', snd: 'base', take: 'brass', heavy: true, needs: ['e12'], ins: [0, 0, -1.7], show: [-.3, 2.7, 0], view: v(158, 18, 2.4, 0, -14, -8), pre: home0, rock: MESH(R, R, undefined, { a: .07, n: 5, snd: 'base' }) },
    e5: { name: 'Centre wheel', task: 'Set the centre wheel on its tube', first: 'centre wheel', snd: 'camgear', take: 'brass', needs: ['e3'], ins: [0, 0, -1.4], show: [-.5, 2.7, 0], view: v(160, 20, 1.3, 0, -8, -12), pre: home0, tap: { points: [at(e[0], e[1] + 3.6, -13), at(e[0], e[1] - 3.6, -13)], d: R, travel: .1, hits: 2, size: .6, task: 'Tap it down onto the tube' } },
    k1: { name: 'Wheel with a pin', task: 'Fit the wheel with a pin', tip: 'The pin will drive the next wheel', first: 'wheel with a pin', snd: 'camgear', take: 'brass', needs: ['e3'], ins: [0, 0, -1.4], show: [-.5, 2.7, 0], view: v(160, 20, 1.3, 0, -4, -12), pre: home0, ...click([0, 0, -.09], { points: [{ p: [HOME.k1[0], HOME.k1[1], -13 * K], d: R }], task: 'Press it onto its post', time: .4, snd: 'camgear' }) },
    k2: { name: 'Wheel with a slot', task: 'Set the wheel with a slot', tip: 'Its axis is off by a hair', first: 'wheel with a slot', snd: 'mesh', take: 'brass', needs: ['e5', 'k1'], ins: [0, 0, -1.3], show: [-.5, 2.7, 0], view: v(162, 22, 1.2, 0, 0, -14), pre: home0,
      align: { key: 'slot', axis: R, hub: HOME.k2, off: 1.3, lift: .16, dir: R, teeth: 50, win: .09, reach: 1.1, guide: [2.4, 1.1, .42], marks: [['k1', at(Math.cos(PIN) * PINR, Math.sin(PIN) * PINR, -16)], ['k2', at(PINR, 0, -15)]], tick: 'tooth', snd: 'mesh', task: 'Catch the pin with the slot', tip: 'Turn the wheel with your finger', view: v(170, 14, .95, 0, 2, -14) } },
    e6: { name: 'Uneven Moon wheel', task: 'Close the train and pin it', tip: 'It speeds up and slows down like the Moon', first: 'uneven Moon wheel', snd: 'camgear', take: 'brass', needs: ['k2'], ins: [0, 0, -1.3], show: [-.5, 2.7, 0], view: v(160, 20, 1.3, 0, -8, -14), bolts: [{ p: at(e[0] - .8 * 3.35, e[1] - .6 * 3.35, -17.2), d: [-.8, -.6, 0], s: .3, look: 'peg', view: v(150, 22, 1.1, 0, -16, -16) }],
      turn: { var: 'yr', free: true, gain: .22, axis: R, dir: -1, hub: at(...e, -14), dial: at(...e, -19), r: .8, reach: 2.6, turns: 1.2, clicks: 50, tick: 'tooth', end: 'mesh', task: 'Run the Moon train', tip: 'Turn it and watch the pin slide in the slot', view: v(166, 16, 1.7, 0, -12, -10) } },
    n: { name: 'Month wheel', task: 'Set the month wheel on top', tip: '235 months in 19 years', first: 'month wheel', snd: 'camgear', take: 'brass', needs: ['e6'], ins: [0, 0, -1.5], show: [-.4, 2.6, 0], view: v(160, 16, 1.9, 2, 40, -12), pre: home0, rock: MESH(R, R) },
    f: { name: 'Eclipse pair', task: 'Add the eclipse pair', first: 'eclipse pair', snd: 'camgear', take: 'brass', needs: ['e6'], ins: [0, 0, -1.4], show: [-.5, 2.7, 0], view: v(164, 14, 1.8, 8, -64, -10), pre: home0, bolts: peg([f], -13.25, R, .4) },
    g: { name: 'Eclipse wheel', task: 'Finish with the eclipse wheel', tip: 'Four turns for 223 months', first: 'eclipse wheel', snd: 'camgear', take: 'brass', needs: ['f'], ins: [0, 0, -1.5], show: [-.4, 2.6, 0], view: v(162, 14, 1.8, 4, -72, -12), pre: home0, rock: MESH(R, R) },
    back: { name: 'Back dial', task: 'Cover it with the back dial', tip: 'Two spirals: months above, eclipses below', first: 'back dial', snd: 'base', take: 'brass', heavy: true, needs: ['n', 'f', 'g'], ins: [0, 0, -1.7], show: [-.2, 2.75, 0], view: WHOLER, bolts: peg(POSTS, BACK - .8, R, .62), pre: home0 },
    pm: { name: 'Month pointer', task: 'Fit the month pointer', tip: 'Its needle rides in the groove', first: 'month pointer', snd: 'thin', needs: ['back'], ins: [0, 0, -1.4], show: [-.3, 2.7, .5], rot: [0, 0, MET + PI / 2], view: v(162, 14, 2.1, 0, 52, -22), bolts: peg([n], -26, R, .6), pre: home0 },
    ps: { name: 'Eclipse pointer', task: 'Fit the eclipse pointer', tip: 'Σ is the Moon, Η is the Sun', first: 'eclipse pointer', snd: 'thin', needs: ['back'], ins: [0, 0, -1.4], show: [-.3, 2.7, -.5], rot: [0, 0, SAR + PI / 2], view: v(162, 10, 2.1, 0, -80, -22), bolts: peg([g], -26, R, .6), pre: home0 },
    b1: { name: 'Main drive wheel', task: 'Turn it over: the main wheel', tip: '223 teeth, cut by hand', first: 'main wheel', snd: 'base', take: 'brass', heavy: true, needs: ['pm', 'ps', 'a1'], ins: [0, 0, 1.7], show: [-.3, .5, 0], view: v(-22, 18, 2.4, 0, -2, 4), rock: MESH(F, F, undefined, { a: .16, travel: .16, n: 5, snd: 'base', task: 'Turn it until the square drops in', tip: 'It sits on the square of the Sun wheel' }), bolts: peg([[8, 0], [-8, 0]], 11.5, F, .46), pre: home0 },
    a1: { name: 'Crown wheel', task: 'Lay the crown wheel in its bearing', tip: 'It turns the drive through a corner', first: 'crown wheel', snd: 'camgear', take: 'brass', needs: ['e6'], ins: [0, 0, -1.5], show: [.2, 2.4, 0], view: v(142, 20, 1.8, 52, 0, -6), bolts: peg([[76.4, 5.2], [76.4, -5.2]], -9.55, R, .42), pre: home0 },
    front: { name: 'Front dial', task: 'Lay on the front dial', tip: 'The zodiac and 365 Egyptian days', first: 'front dial', snd: 'base', take: 'brass', heavy: true, needs: ['b1'], ins: [0, 0, 1.7], show: [-.2, .35, 0], view: WHOLE, bolts: peg(POSTS, FRONT + .8, F, .62) },
    sunp: { name: 'Sun pointer', task: 'Put on the Sun', tip: 'It shows today', first: 'Sun pointer', snd: 'thin', needs: ['front'], ins: [0, 0, 1.3], show: [-.3, .4, .4], rot: [0, 0, SUN], view: v(-18, 14, 2.3, 0, 0, 14), ...click([0, 0, .12], { points: [{ p: at(0, 0, 20), d: F }], task: 'Press it onto the tube', time: .4, snd: 'wbezel' }) },
    moonp: { name: 'Moon pointer', task: 'Put on the Moon and pin it', tip: 'The ball turns black and silver', first: 'Moon pointer', snd: 'thin', needs: ['sunp'], ins: [0, 0, 1.3], show: [-.3, .4, -.4], rot: [0, 0, MOON + A0.moon], view: v(-18, 14, 2.3, 0, 0, 14), bolts: peg([b], 26.6, F, .42) },
    case: { name: 'Wooden case', task: 'Slide on the wooden case', first: 'wooden case', snd: 'pillar', take: 'wood', heavy: true, slow: true, needs: ['moonp'], ins: [0, 0, -2.4], show: [-.2, .6, 0], view: v(-40, 16, 3.2, 0, mid, 0, 1.4), bolts: peg(BLOCKS, -31, R, .62, WHOLER) },
    crank: { name: 'Crank', task: 'Push the crank into its socket', first: 'crank', snd: 'mesh', take: 'brass', needs: ['case'], ins: [1.5, 0, 0], show: [.3, -.7, 0], view: v(-52, 12, 2.6, 60, 0, 0, 1.05), rock: { axis: [1, 0, 0], d: [1, 0, 0], a: .3, travel: .22, n: 5, hub: at(96, 0, -5.5), tick: 'wbezel', snd: 'mesh', task: 'Wiggle it until it catches', tip: 'Its tongue goes into the crown wheel' } },
  },
};
LEVEL.order = LEVEL.trays.flat();

/* ---------- ход времени ---------- */
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), date = jd => { const t = fromJD(jd); return `${t.getUTCDate()} ${MON[t.getUTCMonth()]} ${t.getUTCFullYear()}`; }, titled = s => `${s.kind} ${s.full ? 'lunar' : 'solar'} eclipse`;
const PHASE = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'], phase = D => { const q = mod(D, 360) / 90, r = Math.round(q); return PHASE[(Math.abs(q - r) < .09 ? r * 2 : Math.floor(q) * 2 + 1) % 8]; };
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.speed = 8; this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, flash: 0, yr: 0, was: 0, slot: 0, ready: false, running: false, wind: 0, held: false, hold: 0, goal: null, back: 0, msg: null, clock: 0, rung: -9, clk: 0, v: 0 }); this.next = eclipse(JD0); this.prev = eclipse(JD0, -1); }
  get jd() { return JD0 + this.yr * YEAR; }
  stop() { this.running = false; this.goal = null; }
  run() { this.running = true; }
  enter() { this.running = true; this.back = 0; this.msg = null; }
  hand(d, t) { this.yr += d * (t.dir || 1) / TAU * (t.gain || 1); return d; }
  kick(d) { if (!this.ready || this.running) return; this.crank(d); this.wind += d; if (this.wind > TAU * 1.1) { this.running = true; this.b.started(); } }
  crank(d) { this.yr += d / TAU * 48 / 223; const c = Math.floor(this.yr * 223); if (c !== this.clk) { this.clk = c; this.b.buzz(3); } }
  progress() { return clamp(this.wind / TAU / 1.1, 0, 1); }

  // затмения: гонг в тот самый день, вперёд и назад
  pass() {
    const jd = this.jd; let hit = null; for (let i = 0; i < 60 && this.next && jd >= this.next.jd; i++) { hit = this.prev = this.next; this.next = eclipse(hit.jd + 1); } for (let i = 0; i < 60 && this.prev && jd < this.prev.jd; i++) { hit = this.next = this.prev; this.prev = eclipse(hit.jd - 1, -1); }
    if (hit && this.running && this.clock - this.rung > .7) { this.rung = this.clock; this.msg = { t: `${titled(hit)}, ${date(hit.jd)}`, left: 4 }; this.b.sound('gong', hit.kind === 'Total' ? .8 : hit.kind === 'Penumbral' ? .3 : .5, hit.full ? .84 : 1); this.b.buzz(30); }
  }
  go(jd) { this.from = this.yr; this.goal = (jd - JD0) / YEAR; this.t = 0; this.long = clamp(1.2 + Math.abs(this.goal - this.yr) * 1.6, 1.4, 4.5); this.hold = 0; }
  skip() { this.go((this.goal != null ? eclipse(JD0 + this.goal * YEAR + 1) : this.next).jd + .02); }
  turn() { this.back ^= 1; this.b.look(this.back ? { ...LEVEL.play, az: 167, t: at(3, mid + 3, 0) } : true); this.b.sound('flip', .35); }
  teach() { this.msg = { t: this.back ? 'Σ marks a lunar eclipse, Η a solar one. The pattern repeats every 223 months' : 'Drag the outer ring to turn the year. The Moon runs 13 times faster', left: 7 }; }
  read() { return [['Date', date(this.jd)], ['Moon', phase(sky(this.jd).moon - sky(this.jd).sun)]]; }
  lesson() { return this.msg ? this.msg.t : `Next: ${titled(this.next).toLowerCase()} on ${date(this.next.jd)}`; }

  touch(x, y, h) {
    const me = this, grab = f => { me.held = true; me.goal = null; me.hold = 0; h.buzz(5); return { move: f, up() { me.held = false; } }; }, q = h.px(V(106 * K, 0, -5.5 * K)); let py = y;
    if (Math.hypot(q.x - x, q.y - y) < 46) return grab((x, y) => { me.crank((y - py) / (h.ppu * .55)); py = y; });      // ручка: вниз — вперёд
    const r = h.ray(x, y), s = (FRONT * K - r.origin.z) / r.direction.z, X = (r.origin.x + r.direction.x * s) / K, Y = (r.origin.y + r.direction.y * s) / K, rad = Math.hypot(X, Y); if (r.direction.z > 0 || rad < 50 || rad > 80) return null;
    const c = V(0, 0, FRONT * K), a = (x, y) => h.angle(x, y, c, ZZ); let last = a(x, y); return grab((x, y) => { const n = a(x, y), d = Math.atan2(Math.sin(n - last), Math.cos(n - last)); last = n; me.yr -= d / TAU; });
  }

  step(dt) {
    this.clock += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null;
    if (this.goal != null) { this.t += dt / this.long; this.yr = this.from + (this.goal - this.from) * ease(this.t); if (this.t >= 1) { this.goal = null; this.hold = 6; } }
    else if ((this.hold -= dt) < 0 && this.running && !this.held) this.yr += this.speed * dt / YEAR;
    if (this.yr !== this.was) { const v = Math.abs(this.yr - this.was) * YEAR / Math.max(dt, .004); this.v += (v - this.v) * (1 - Math.exp(-dt * 10)); this.was = this.yr; if (this.running) this.pass(); } else this.v *= Math.exp(-dt * 10);
    this.b.loop('agear', this.v < .5 ? 0 : clamp(.1 + this.v * .006, 0, .5), clamp(.7 + this.v * .008, .7, 1.7));
  }
  pose() {
    const o = this.p, A = angles(this.yr), live = id => o[id].placed && !o[id].loose, spin = (id, a) => { if (live(id)) o[id].obj.quaternion.setFromAxisAngle(ZZ, a); };
    spin('b2', A.b); spin('b1', A.b); spin('c', A.c); spin('l', A.l); spin('m', A.m); spin('d', A.d); spin('moon', A.moon); spin('e3', A.e3); spin('e5', A.e2); spin('e6', A.e6); spin('n', A.n); spin('f', A.f); spin('g', A.g); if (live('e12')) { o.e12.obj.userData.in.rotation.z = A.e6; o.e12.obj.userData.out.rotation.z = A.e2; }
    for (const [id, x, a] of [['k1', 0, A.e3 + A.k1], ['k2', -ECC, A.e3 + A.k2 + this.slot]]) if (live(id)) { const [X, Y] = onE3(x, KR, A.e3); o[id].obj.position.set(X * K, Y * K, 0); spin(id, a); }
    for (const [id, m] of [['a1', o.a1.obj.userData.spin], ['crank', o.crank.obj]]) if (live(id)) m.quaternion.setFromAxisAngle(V(1, 0, 0), A.a);
    for (const [id, s, a] of [['pm', SP.met, MET + A.n - A0.n], ['ps', SP.sar, SAR + A.g - A0.g]]) { const q = mod(a, s.turns * TAU); spin(id, q + PI / 2); o[id].obj.userData.slide.position.x = reach(s, q) * K; }
    const sun = SUN + A.b, moon = MOON + A.moon; spin('sunp', sun); spin('moonp', moon); o.moonp.obj.userData.ball.rotation.x = sun - moon + PI; o.front.obj.userData.ring.rotation.z = sun + mod(this.jd - 1448638, 365) / 365 * TAU - PI / 2;
  }
}

export const antikythera = {
  id: 'antikythera', short: 'Antikythera', words: { apart: 'The mechanism will come apart into pieces.', go: 'Turn the sky', take: 'brass', heavy: 'brass' }, name: 'Antikythera', about: 'A 2,000-year-old computer', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['walnutA', 'antF', 'antR'], body: { c: at(0, mid, 0), w: 4.8, d: 1.8, low: 4.3 },
  sounds: 'brass camgear mesh rail base thin wbezel tooth pillar wood flip tap gong agear wrong tight'.split(' '), note: 'Gear teeth after CT scans of the original. Eclipses computed with Meeus’s formulas',
  controls: [{ label: 'Speed', min: 0, max: 40, step: .5, value: 8, set: (s, x) => { s.speed = x; s.hold = 0; } }, { label: 'X-ray' }, { label: 'Next eclipse', act: s => s.skip() }, { label: 'Side', act: s => s.turn(), get: s => s.back ? 'See the front' : 'See the back' }, { label: 'Back to today', act: s => s.go(toJD(Date.now())) }],
};
