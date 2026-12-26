// Ручной счётчик: четыре колеса с храповиками, гребёнка с зубьями разной длины и глубокая выемка у девятки — весь перенос десятков.
// Миллиметры: X — ось колёс (единицы справа), Y вверх, Z к зрителю. В чертежах деталей ноль — ось колёс. Устройство по патенту US 2,572,784.
import * as T from '../../vendor/three.js';
import { Build, cyl, lathe, box, brick, ext, tube, poly, hole, rounded, knurl, spring, tubePath } from '../kit.js';
import { matcap, paint, inked, texture, caps, loadCaps } from '../materials.js';
import { host } from '../host.js';
import { Meadow, meadowLooks, FLOCK } from './tally-meadow.js';

if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);
const PI = Math.PI, TAU = PI * 2, DEG = PI / 180, K = .125, V = (x, y, z) => new T.Vector3(x, y, z), B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mod = (a, n) => ((a % n) + n) % n;
const AY = 24.2, at = (x, y, z = 0) => [x * K, y * K, z * K], FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif';

/* ---------- механизм в числах ----------
   Углы в плоскости Z–Y: 0 — к зрителю, 90 — вверх, 180 — назад. Вперёд колесо идёт в плюс: спереди цифра едет вверх, сзади зуб гребёнки толкает его вниз */
const R = 12, FLOOR = .85, STEP = .8, DEEP = FLOOR + STEP * 3 + .1, XS = [10.5, 3.5, -3.5, -10.5], RX = 2.25;      // радиус, мелкая выемка, разница длины зубьев, глубокая выемка; RX — где храповик на колесе
const A = [6.5, 15.5], B0 = [-11.5, 17.6], TW = .65, ROOT = 15.9, NOTCH = deep => deep ? [DEEP, 24, 34, 5.5] : [FLOOR, 9.5, 18, .6];      // ось рычага и ось гребёнки на рычаге (z, y)
const bAt = q => { const z = B0[0] - A[0], y = B0[1] - A[1], c = Math.cos(q), s = Math.sin(q); return [A[0] + z * c - y * s, A[1] + y * c + z * s]; };
const meet = (L, r, P) => { const d = Math.hypot(...P); return Math.atan2(P[1], P[0]) / DEG + Math.acos(clamp((d * d + r * r - L * L) / (2 * d * r), -1, 1)) / DEG; };      // где дуга радиуса L вокруг P пересекает круг r
const pt = (r, a) => [Math.cos(a * DEG) * r, Math.sin(a * DEG) * r], L0 = (p => Math.hypot(p[0] - B0[0], p[1] - B0[1]))(pt(R, 160.5));
const FULL = (() => { let a = .2, b = .6; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (meet(L0, R, bAt(m)) < 198) a = m; else b = m; } return a; })();      // ход рычага: ровно до 198 градусов, ровно шаг колеса
// край храповика под углом b в осях колеса: у каждой выемки отвесная сторона и пологий выход; глубокая одна
const edge = b => { let a = mod(18 - b + 6.5, 36) - 6.5; const f = b + a, [h, w, e] = NOTCH(Math.abs(mod(f - 198 + 180, 360) - 180) < 1); if (a < -2 && h === FLOOR) return R; return a <= w ? R - h : a < e ? R - h + h * (a - w) / (e - w) : R; };
const tipAt = (i, s) => R - s + i * STEP;      // радиус кончика i-го зуба, когда гребёнка утоплена на s
const LA = (p => Math.hypot(p[0] - A[0], p[1] - A[1]))(pt(R - FLOOR + .32, 88.2));      // длина усика щелчка

/* ---------- краски ---------- */
function looks(M) {
  if (M.caseT) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .57, .6], ...o }); meadowLooks(M);
  Object.assign(M, {
    caseT: met('polish', 0, { tint: [1.04, 1.05, 1.08] }), backT: met('satin', [.12, .05, 32], { tint: [1.04, 1.04, 1.06] }), facT: met('satin', [.1, .04, 36], { tint: [1.22, 1.22, 1.25], shade: [.72, .72, .75] }), polish: M.polish || matcap('polish', { shade: [.56, .57, .6] }), chrT: met('polish', 0, { tint: [1.12, 1.13, 1.16] }),
    fraT: met('zinc', [.12, .05, 30], { tint: [1.3, 1.22, 1.12] }), steT: met('ground', [.05, .02, 40]), ratT: met('gilt', [.1, .04, 34], { tint: [1.14, 1.0, .78] }), comT: met('steel', [.08, .03, 34], { tint: [1, 1.02, 1.08] }), levT: met('satin', [.1, .04, 34], { tint: [1.06, 1.06, 1.08] }),
    sprT: matcap('spring', { tint: [1.12, 1.12, 1.18], shade: [.6, .6, .64] }), hokT: matcap('polish', { shade: [.6, .6, .64] }), wheT: matcap('rubber', { tint: [.8, .8, .84], shade: [.6, .6, .6] }), dimT: matcap('rubber', { tint: [.35, .35, .38] }), redT: paint(0xc8281e),
    digT: matcap('porcelain', { map: digits(), tint: [1.1, 1.1, 1.1], shade: [.95, .95, .98] }), lenT: matcap('ground', { glass: true, color: 0xd8e6ea, transparent: true, opacity: .13, depthWrite: false }),
    inkT: inked(512, 128, (g, w, h) => { g.font = `700 92px ${FACE}`; g.letterSpacing = '26px'; g.fillText('TALLY', w / 2 + 13, h / 2 + 6, w - 20); }, [.2, .2, .23]), bakT: inked(1024, 96, (g, w, h) => { g.font = `700 66px ${FACE}`; g.letterSpacing = '6px'; g.fillText('ONE CLICK, ONE SHEEP', w / 2 + 3, h / 2 + 4, w - 20); }, [.2, .2, .23]),
    gloT: new T.MeshBasicMaterial({ map: texture(128, 64, (g, w, h) => { const q = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); q.addColorStop(0, 'rgba(255,214,130,1)'); q.addColorStop(.5, 'rgba(255,190,90,.4)'); q.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = q; g.save(); g.translate(0, h / 4); g.scale(1, .5); g.fillRect(0, -h, w, h * 4); g.restore(); }, { repeat: false }), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }),
  });
}
// лента с цифрами: вдоль ленты — вверх по колесу; ноль посередине первой клетки
const digits = () => texture(2560, 156, (g, w, h) => { g.fillStyle = '#15161a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fbfaf4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 226px ${FACE}`; for (let i = 0; i < 10; i++) { g.save(); g.translate((i + .5) * w / 10, h / 2); g.rotate(-PI / 2); g.scale(.98, 1); g.fillText(String(i), 0, 12); g.restore(); } });

/* ---------- кирпичики ---------- */
const holed = (s, ...h) => { s.holes.push(...h); return s; }, xExt = (s, d, b = .12, n = 16) => ext(s, d, b, n).applyMatrix4(new T.Matrix4().makeRotationY(-PI / 2));      // контур (z, y), толщина вдоль X
const flat = (M, w, h, mat, p, r = [0, 0, 0]) => { const o = new T.Mesh(new T.PlaneGeometry(w * K, h * K), M[mat]); o.position.set(...p.map(q => q * K)); o.rotation.set(...r); o.userData.noGhost = o.userData.ink = true; return o; };
function hullOf(list) { const p = list.flatMap(([x, y, r]) => Array.from({ length: 40 }, (_, i) => [x + Math.cos(i / 40 * TAU) * r, y + Math.sin(i / 40 * TAU) * r])).sort((a, b) => a[0] - b[0] || a[1] - b[1]), o = []; for (const q of [p, [...p].reverse()]) { const s = o.length; for (const c of q) { while (o.length >= s + 2) { const [a, b] = o.slice(-2); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 1e-9) break; o.pop(); } o.push(c); } o.pop(); } return o; }

/* ---------- корпус ----------
   Круг с плоским низом. Стенка — сетка по контуру и глубине: прорезь рычага и отверстие головки просто не закрыты клетками, края прячут валик и втулка */
const CR = 26, CC = 4, LOW = -AY, CX = Math.sqrt((CR - CC) ** 2 - (LOW + CC) ** 2), CA = Math.atan2(LOW + CC, CX) / DEG, ZF = 15.5, ZB = -18.2, SLOT = 5.4, SLZ = 1, KN = 5.4;
const rimAt = a => { const n = [Math.cos(a * DEG), Math.sin(a * DEG)], c = a >= CA && a <= 180 - CA ? [0, 0, CR] : a < CA ? [CX, LOW + CC, CC] : [-CX, LOW + CC, CC]; return [c[0] + n[0] * c[2], c[1] + n[1] * c[2], n]; };
const ANG = (() => { const a = []; for (let i = 0; i <= 8; i++) a.push(-90 + (CA + 90) * i / 8); for (let q = CA; q < 180 - CA;) { q += Math.abs(q) < 15 || Math.abs(q - 90) < 14 ? .75 : 2.5; if (q < 180 - CA) a.push(q); } for (let i = 0; i <= 8; i++) a.push(180 - CA + (CA + 90) * i / 8); a.push(270 + 1e-6); return a; })();
function shell(prof, flip, open) {      // prof: [отступ внутрь, z, наклон нормали к зрителю]
  const p = [], q = [], ix = [], n = ANG.length, m = prof.length; for (const a of ANG) { const [x, y, N] = rimAt(Math.min(a, 270)); for (const [o, z, t] of prof) { p.push(x - N[0] * o, y - N[1] * o, z); const s = flip ? -1 : 1; q.push(N[0] * Math.cos(t) * s, N[1] * Math.cos(t) * s, Math.sin(t) * s); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const i2 = (i + 1) % n; if (open?.((ANG[i] + ANG[i2 || 0]) / 2, (prof[j][1] + prof[j + 1][1]) / 2, i2)) continue; const a = i * m + j, b = i2 * m + j; flip ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setIndex(ix); return g;
}
const inHole = (a, z, i2) => i2 && (Math.abs(a - 90) < Math.asin(SLOT / CR) / DEG && z < SLZ || Math.abs(a) < 30 && Math.hypot(Math.sin(a * DEG) * CR, z) < KN);
const outlineOf = o => poly(ANG.slice(0, -1).map(a => { const [x, y, n] = rimAt(a); return [x - n[0] * o, y - n[1] * o]; }));

/* ---------- колесо ---------- */
function ratchet() { const s = new T.Shape(); let first = true; const go = (r, b) => { const [z, y] = pt(r, b); first ? s.moveTo(z, y) : s.lineTo(z, y); first = false; };
  for (let k = 0; k < 10; k++) { const f = 18 + k * 36, [h, w, e, u] = NOTCH(Math.abs(f - 198) < 1), n = e > 30 ? 1 : 6; for (let i = 0; i <= n; i++) go(R, f - 36 + (36 - e) * i / n); for (let i = 0; i <= 4; i++) go(R - h, f - w + (w + u) * i / 4); }
  s.closePath(); return holed(s, hole(0, 0, 3.6)); }
const PIN = pt(8.3, 138), END = pt(3.75, 92), hookPts = [PIN, pt(7.1, 128), pt(5.4, 110), END].map(([z, y]) => [-2.2, y - PIN[1], z - PIN[0]]);
function wheel(M) {      // тело — чёрное, лента цифр, латунный храповик; в кармане слева усик, которым головка подхватывает колесо
  const o = B().add(band(), 'digT', [-1.05, 0, 0]).add(lathe([[11.98, 1.2], [3.6, 1.2], [3.6, -3.2], [5.1, -3.2], [5.2, -3.1], [5.2, -1], [10.6, -1], [10.6, -3.1], [10.7, -3.25], [11.9, -3.25], [11.98, -3.17]], 'x', 72), 'wheT').add(xExt(ratchet(), 2, .08, 40), 'ratT', [RX, 0, 0]).add(cyl(1, 1, 2.2, 'x', 20), 'ratT', [-2, PIN[1], PIN[0]])
    .add(tubePath(Array.from({ length: 22 }, (_, i) => { const [z, y] = pt(9.9, 150 + i * 13); return [-2.2, y, z]; }), .3, 70, 6), 'hokT').done(M);
  const h = B().add(tubePath(hookPts, .3, 20, 6), 'hokT').add(tube(1, 1.6, -.7, .7, 'x', 20, .1), 'hokT', [-2.2, 0, 0]).done(M); h.position.set(0, PIN[1] * K, PIN[0] * K); o.add(h); o.userData.hook = h; o.userData.mark = V(...[-1 * K, 0, R * K]); return o;
}
// лента цифр со своей развёрткой: ноль спереди, один шаг вниз — единица
function band() { const n = 90, p = [], q = [], u = [], ix = []; for (let i = 0; i <= n; i++) { const a = -18 + 360 * i / n, [z, y] = pt(R, -a); for (const s of [-1, 1]) { p.push(s * 2.2, y, z); q.push(0, y / R, z / R); u.push(i / n, s < 0 ? 0 : 1); } if (i < n) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; }

/* ---------- гребёнка ----------
   Нижняя грань каждого зуба — дуга вокруг оси гребёнки: как глубоко ни утопи, край колеса она толкает в одной и той же точке */
const TOOTH = i => { const r0 = R - FLOOR + i * STEP, rr = [r0, r0 + .8, (r0 + ROOT) / 2, ROOT + .3], q = L => rr.map(r => { const [z, y] = pt(r, meet(L, r, B0)); return [z - B0[0], y - B0[1]]; }); const lo = q(L0), hi = q(L0 - TW), mid = q(L0 - 1.15); hi[2] = mid[2]; hi[3] = mid[3]; return poly([...lo, ...hi.reverse()]); };
const BEND = [-4.4, -2.6], RT = (([z, y]) => [z - B0[0], y - B0[1]])(pt(ROOT + .2, meet(L0 - TW / 2, ROOT + .2, B0))), PV = [RT[0] - BEND[0], RT[1] - BEND[1]], PL = Math.hypot(...PV), PA = Math.atan2(PV[1], PV[0]);      // пластина гребёнки: длина и наклон
const ear = () => { const [z, y] = [B0[0] - A[0], B0[1] - A[1]], s = new T.Shape(); s.moveTo(z - 2.1, 4.2); s.lineTo(z - 2.1, y + 1.06); s.lineTo(z, y + 1.06); s.absarc(z, y, 1.06, PI / 2, -PI / 2, true); s.lineTo(z - 2.1, y - 1.06); s.lineTo(z - 1.8, y - 2); s.lineTo(z + 1, y - 2.3); s.lineTo(-1.2, -2.3); s.absarc(0, 0, 2.6, -PI / 2 - .45, PI / 2 - .5); s.lineTo(1.1, 4.2); s.closePath(); return holed(s, hole(0, 0, 1.08)); };
const side = extra => holed(poly(hullOf([[-8.6, -15.2, 2.4], [8.6, -15.2, 2.4], [7, 15.2, 3], [-7.5, 5, 3.4]])), hole(0, 0, 3.62), hole(...A, 1.08), ...extra);
const MAKE = {
  frame(M) {
    const foot = holed(poly([[-10, -17.4], [10, -17.4], [10, -12.9], [-10, -12.9]]), hole(-7, -14.8, .95), hole(7, -14.8, .95)), o = B().add(xExt(side([]), 1.2), 'fraT', [15.4, 0, 0]).add(box(30.7, 1.2, 20, .3), 'fraT', [.6, -16.9, 0]).add(xExt(foot, 1.2), 'fraT', [-14.15, 0, 0]).add(box(14, 5.8, 13, .5), 'fraT', [0, -20.2, 0]).add(xExt(poly([[10.4, 1.7], [13.7, 0], [10.4, -1.7]]), 1.3, .1), 'redT', [15.4, 0, 0]);
    for (const x of [-10, 10]) o.add(tube(.85, 2.2, -16.6, -9.6, 'z', 32, .15), 'fraT', [x, -15.4, 0]).add(cyl(.86, .86, .1, 'z', 20), 'dark', [x, -15.4, -13]);
    const g = o.done(M); g.userData.mark = V(15.4 * K, 0, 13.4 * K); g.add(new Meadow(M, AY, K).g); return g;
  },
  shaft(M) { const w = .23, s = new T.Shape(); s.absarc(0, 0, 3.5, PI / 2 + w, PI / 2 - w + TAU, false); s.absarc(0, 0, 2.5, PI / 2 - w * 1.35 + TAU, PI / 2 + w * 1.35, true); s.closePath(); const o = B().add(xExt(s, 36.6, .12, 60), 'steT', [1.7, 0, 0]).add(tube(.75, 2.52, 3, 9, 'x', 32, .1), 'ratT').done(M); o.userData.mark = V(-16.4 * K, 3.1 * K, 0); return o; },
  units: wheel, tens: wheel, hundreds: wheel, thousands: wheel,
  cheek: M => B().add(xExt(side([hole(-7, -14.8, .95), hole(7, -14.8, .95)]), 1.2), 'fraT', [-15.4, 0, 0]).done(M),
  lever(M) {      // ноль — ось рычага
    const top = [18.5, -10], o = B(); for (const s of [-1, 1]) o.add(xExt(ear(), .8, .1, 10), 'levT', [s * 14.32, 0, 0]);
    o.add(box(28.9, 1, 16, .25), 'levT', [0, 3.75, -7.1]).add(xExt(poly([[-13.2, 3.9], [-8.4, 3.9], [-8.8, 7], [-9.1, 17.7], [-11.4, 17.7], [-12.4, 7]]), 9, .3), 'levT');
    const pad = new T.Shape(); pad.moveTo(-6.4, .5); pad.quadraticCurveTo(-5, -.7, 0, -.9); pad.quadraticCurveTo(4.4, -.7, 5.8, 1); pad.lineTo(5.3, 2); pad.quadraticCurveTo(3.8, .9, 0, .8); pad.quadraticCurveTo(-4, .9, -5.9, 1.9); pad.closePath();
    const q = new T.Matrix4().makeRotationX(.17), P = (g, y, z) => g.applyMatrix4(new T.Matrix4().makeTranslation(0, y, z)).applyMatrix4(q).applyMatrix4(new T.Matrix4().makeTranslation(0, ...top)); o.add(P(xExt(pad, 17, .35), 0, 0), 'chrT'); for (let i = -2; i <= 2; i++) o.add(P(cyl(.36, .36, 13, 'x', 12), .86 + i * i * .06, i * 1.7), 'chrT'); return o.done(M);
  },
  springs(M) {      // четыре пружины на трубке: одним усиком держат колесо, другим поднимают рычаг
    const o = B().add(tube(1.08, 1.5, -13.5, 13.5, 'x', 32, .1), 'ratT'), tip = pt(R - FLOOR + .32, 88.2), e = [tip[0] - A[0], tip[1] - A[1]]; for (const x of XS) o.add(spring(1.95, 3.4, 5.5, .3), 'sprT', [x - 1.4, 0, 0]);
    const g = o.done(M), up = B(); for (const x of XS) up.add(tubePath([[x - 1.4, 1.95, 0], [x - 1.4, 2.4, -2.5], [x - 1.4, 2.88, -6], [x - 1.4, 2.88, -8.5]], .3, 14, 6), 'sprT'); const lift = up.done(M); g.add(lift); g.userData.lift = lift;
    g.userData.arms = XS.map(x => { const a = B().add(tubePath([[x + RX - .3, -1.8, .75], [x + RX, -2.4, -.8], [x + RX, (e[1] - 2.4) / 2 - .1, (e[0] - .8) / 2], [x + RX, e[1], e[0]]], .3, 16, 6), 'sprT').done(M); g.add(a); return a; }); return g;
  },
  pin: M => B().add(cyl(.98, .98, 32.6, 'x', 28), 'steT').add(lathe([[0, -17.6], [1.2, -17.5], [1.75, -17], [1.75, -16.1], [0, -16.1]], 'x', 32), 'steT').done(M),
  comb(M) {      // ноль — ось гребёнки
    const o = B().add(cyl(1, 1, 29.3, 'x', 28), 'steT'), n = [-Math.sin(PA), Math.cos(PA)]; for (const s of [-1, 1]) o.add(tube(1, 1.9, s > 0 ? 5.4 : -13.6, s > 0 ? 13.6 : -5.4, 'x', 32, .12), 'comT');
    const at2 = (l, d) => [BEND[0] + Math.cos(PA) * l - n[0] * d, BEND[1] + Math.sin(PA) * l - n[1] * d], web = (d => { const q = (l, e) => at2(l, e), a = q(0, d), b = q(0, -d); return poly([[-.4, .5], [a[0] - .1, a[1] + .5], q(PL + 1.1, d), q(PL + 1.1, -d), [b[0] + .35, b[1] - .15], [.4, -.6]]); })(.45);
    for (const s of [-1, 1]) o.add(xExt(web, 8.1, .1), 'comT', [s * 9.55, 0, 0]); o.add(ext(rounded(-6, -PL + 2.6, 6, -3.2, .3), .9, .1), 'comT', [0, BEND[1], BEND[0]], [-(PA + PI / 2), 0, 0]); o.add(ext(rounded(-6, -PL - 1.1, 6, -PL + 3, .3), .9, .1), 'comT', [0, BEND[1], BEND[0]], [-(PA + PI / 2), 0, 0]);
    XS.forEach((x, i) => o.add(xExt(TOOTH(i), i ? 1.5 : 1.8, .06, 4), 'comT', [x + RX, 0, 0])); o.add(spring(1.95, 9.4, 11, .32), 'sprT', [-4.7, 0, 0]).add(tubePath([[4.6, -1.9, .4], [4.6, -.6, 2.6], [4.6, .5, 5], [4.6, .72, 7.4]], .32, 14, 6), 'sprT');
    // крючок на спине пластины держит второй усик
    const h = at2(6.4, 1); o.add(brick(.7, .8, 2.2), 'comT', [-5.9, h[1], h[0] - .3]).add(brick(1.9, .8, .6), 'comT', [-5.2, h[1], h[0] - 1.3]); const g = o.done(M), a1 = at2(2.4, .95), a2 = at2(7.2, .85);
    const arm = B().add(tubePath([[-4.7, 1.2, -1.6], [-4.7, .4, -3.6], [-4.8, a1[1] + 1.2, a1[0] - .5], [-4.8, a1[1], a1[0] - .1], [-4.9, a2[1], a2[0]]], .32, 20, 6), 'sprT').done(M); g.add(arm); g.userData.arm = arm; return g;
  },
  case(M) {
    const zs = [ZB, -16, -14, -12, -10, -8, -6.6, ...Array.from({ length: 22 }, (_, i) => -6 + i * .55), 7, 9, 11, 12.5], out = zs.map(z => [0, z, 0]), arc = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI / 2; return [3 - 3 * Math.cos(a), ZF - 3 + 3 * Math.sin(a), a]; });
    const o = B().add(shell([...out, ...arc.slice(1)], false, inHole), 'caseT').add(shell([...zs.map(z => [1, z, 0]), [1.4, 13.6, .8], [3.2, ZF - 1, 1.2]], true, inHole), 'fraT').add(shell([[0, ZB, -PI / 2], [1, ZB, -PI / 2]], false, inHole), 'caseT').add(ext(holed(outlineOf(2.95), rounded(-14.7, -4.8, 14.7, 4.8, 1, T.Path)), 1, 0), 'facT', [0, 0, ZF - .5]);
    o.add(lathe([[19.2, 0], [19.6, .45], [20.2, .62], [20.8, .45], [21.2, 0]].reverse(), 'z', 96), 'caseT', [0, 0, ZF - .02]); const y = x => Math.sqrt(CR * CR - x * x) - .25, e = SLOT - .1;
    o.add(tubePath([[-e, y(e), ZB + .1], [-e, y(e), -8], [-e, y(e), SLZ - 1.2], [-e + .9, y(e - .9), SLZ], [0, y(0), SLZ], [e - .9, y(e - .9), SLZ], [e, y(e), SLZ - 1.2], [e, y(e), -8], [e, y(e), ZB + .1]], .62, 90, 10), 'caseT').add(lathe([[5.05, 24.4], [5.05, 26.7], [5.3, 26.95], [6.5, 26.95], [7.3, 26.3], [7.4, 24.4]].reverse(), 'x', 56), 'caseT');
    const g = o.done(M); g.add(flat(M, 15, 3.75, 'inkT', [0, 11.6, ZF + .04])); return g;
  },
  lens(M) {
    const s = holed(rounded(-16.8, -6.7, 16.8, 6.7, 2.4), rounded(-14.1, -4.3, 14.1, 4.3, 1, T.Path)), sp = holed(rounded(-14.6, -4.7, 14.6, 4.7, 1), rounded(-14.1, -4.3, 14.1, 4.3, 1, T.Path)), g = new T.Shape(); g.moveTo(15.2, -4.4); g.quadraticCurveTo(18.6, 0, 15.2, 4.4); g.closePath();
    const o = B().add(ext(s, 1.9, .35), 'chrT', [0, 0, ZF + .97]).add(ext(sp, 1.3, .05), 'chrT', [0, 0, ZF - .5]).add(xExt(g, 28.3, 0, 24), 'lenT').done(M), w = new T.Group(); w.add(o); w.userData.in = o; const gl = flat(M, 34, 17, 'gloT', [0, 0, ZF + 2.2]); gl.userData.noBox = true; gl.visible = false; o.add(gl); w.userData.glow = gl; return w;
  },
  back(M) {
    const o = B().add(ext(holed(outlineOf(.02), hole(-10, -15.4, .95), hole(10, -15.4, .95)), 1.2, .25), 'backT', [0, 0, ZB - .6]).add(shell([[1.15, ZB, 0], [1.3, ZB + 1.1, .4]], false, (a, z, i) => i && Math.abs(a - 90) < 14), 'backT').add(shell([[2, ZB, 0], [1.9, ZB + 1.1, 0]], true, (a, z, i) => i && Math.abs(a - 90) < 14), 'backT').add(shell([[1.3, ZB + 1.1, PI / 2], [1.9, ZB + 1.1, PI / 2]], false, (a, z, i) => i && Math.abs(a - 90) < 14), 'backT');
    const lug = holed(poly(hullOf([[-19.6, 3.4, .3], [-19.6, .6, .3], [-21.3, 2, 1.9]])), hole(-21.3, 2, 1.07)); for (const s of [-1, 1]) o.add(xExt(lug, .9, .1), 'backT', [s * 5.5, 0, 0]); const g = o.done(M); g.add(flat(M, 26, 2.44, 'bakT', [0, 11.5, ZB - 1.24], [0, PI, 0])); return g;
  },
  ring(M) {      // ноль — ось, на которой кольцо качается
    const r = 11.8, x = 6.7, c = -Math.sqrt(r * r - x * x), a0 = Math.atan2(-c, x), p = [[4.8, 0, 0], [5.9, 0, 0]]; for (let i = 0; i <= 26; i++) { const a = a0 - i / 26 * (PI + 2 * a0); p.push([Math.cos(a) * r, c + Math.sin(a) * r, 0]); } p.push([-5.9, 0, 0], [-4.8, 0, 0]); const g = new T.Group(), o = B().add(tubePath(p, .98, 120, 14), 'chrT').done(M); for (const s of [-1, 1]) { const m = B().add(new T.SphereGeometry(.98, 14, 10), 'chrT', [s * 4.8, 0, 0]).done(M); o.add(m); } g.add(o); g.userData.in = o; return g;
  },
  knob(M) {
    const o = B().add(lathe([[1, 11], [2.3, 11], [2.42, 11.3], [2.42, 24.6], [4.8, 24.6], [4.9, 24.8], [4.9, 27.4], [6.6, 27.4], [7, 27.8], [7, 34.3], [6.4, 35], [3, 35], [2.6, 34.6], [1, 34.6], [1, 11]], 'x', 64), 'chrT').add(knurl(7.35, 28.2, 33.9, 44, 5, .5, 'x'), 'chrT').add(brick(9, 1.1, 1.3), 'chrT', [18, 2.7, 0]).add(cyl(.55, .55, .25, 'x', 20), 'redT', [35, 4.8, 0]);
    return o.done(M);
  },
};
const HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, at(0, AY)])); ['units', 'tens', 'hundreds', 'thousands'].forEach((k, i) => { HOME[k] = at(XS[i], AY); }); HOME.lever = HOME.springs = HOME.pin = at(0, AY + A[1], A[0]); HOME.comb = at(0, AY + B0[1], B0[0]); HOME.ring = at(0, AY + 2, -21.3);

/* ---------- порядок сборки ---------- */
const v = (az, el, w, x = 0, y = 0, z = 0, h = 1) => ({ az, el, r: w * K, h, t: at(x, y, z) }), XN = [-1, 0, 0], XP = [1, 0, 0], ZP = [0, 0, 1], ZN = [0, 0, -1];
const SIDE = (w, x = 0, el = 22) => v(44, el, w, x, AY, 0, 1), line = { axis: XN, hub: 0, reach: 2.6, guide: [0, 0, 2.1], teeth: 10, tick: 'wtick', snd: 'cap' };
const LEVEL = {
  overview: v(24, 16, 40, 3, 28, 0, 1.02), title: v(24, 16, 40, 3, 28, 0, 1.02), play: v(9, 21, 57, 0, 29, 2, 1), idle: 'Click once for every sheep', wonTitle: 'It counts!', wonWait: 2.6, won: ['One. Only one so far', 'Here come the sheep'], service: [],
  trays: [['frame', 'shaft', 'units'], ['tens', 'hundreds', 'thousands'], ['cheek', 'lever', 'springs', 'pin'], ['comb', 'case', 'lens'], ['back', 'ring', 'knob']],
  start: { touch: true, task: 'Press the thumb lever', tip: 'One press, one count', view: v(18, 20, 40, 2, 32, 0, 1), hub: at(0, AY + 31, -4), r: 9 * K },
  parts: {
    frame: { name: 'Steel frame', task: 'Set the frame on the table', tip: 'The red pointer marks the reading line', first: 'frame', snd: 'steel', take: 'steel', needs: [], ins: [0, 1.7, 0], show: [.35, .7, 0], view: v(40, 22, 30, 0, AY - 2, 0, 1) },
    shaft: { name: 'Hollow shaft', task: 'Slide the shaft into the frame', tip: 'It has a groove along its whole length', first: 'shaft', snd: 'shaft', take: 'steel', needs: ['frame'], ins: [-4.9, 0, 0], rail: 1.4, show: [.3, .7, 0], view: v(42, 26, 40, -12, AY, 0, 1), align: { ...line, off: 1.9, key: 'slotOff', hub: at(-14, AY), task: 'Turn the groove to the top', tip: 'Zero is where the groove is', win: .09, view: v(48, 34, 34, -6, AY, 0, 1), marks: [['shaft'], ['frame', at(14.8, 7.4)]] } },
    units: { name: 'Units wheel', task: 'Slide on the units wheel', tip: 'Ten digits, ten notches', first: 'units wheel', snd: 'ywheel', take: 'wwheel', needs: ['shaft'], ins: [-4.7, 0, 0], rail: 4.1, slow: 1, show: [.25, .7, 0], view: SIDE(35, -8), align: { ...line, off: 2.2, key: 'uOff', hub: at(7, AY), task: 'Turn the 0 to the red pointer', tip: 'All wheels start at zero', win: .08, view: v(22, 14, 26, 4, AY, 0, 1), marks: [['units'], ['frame']] } },
    tens: { name: 'Tens wheel', task: 'Slide on the tens wheel', tip: 'It moves once for every ten clicks', first: 'tens wheel', snd: 'ywheel', take: 'wwheel', needs: ['units'], ins: [-3.8, 0, 0], rail: 3.2, slow: 1, show: [.25, .7, 0], view: SIDE(33, -8), rock: { axis: XN, d: XN, a: .3, travel: .2, n: 3, tick: 'wtick', snd: 'cap', hub: at(-2, AY), task: 'Rock it until it finds the groove', view: SIDE(30, -2) } },
    hundreds: { name: 'Hundreds wheel', task: 'Slide on the hundreds wheel', tip: 'All four wheels are the same part', first: 'hundreds wheel', snd: 'ywheel', take: 'wwheel', needs: ['tens'], ins: [-2.9, 0, 0], rail: 2.3, slow: 1, show: [.25, .7, 0], view: SIDE(32, -8), fit: o => { o.userData.hook.rotation.x = 1.05; }, fitted: o => { o.userData.hook.rotation.x = 0; }, press: { points: [{ p: at(-6, AY + 7.2, -2.2), d: [-.75, .66, 0] }], task: 'Push its spring into the groove', tip: 'Each wheel has one of these', time: .6, snd: 'sclick', view: v(58, 30, 20, -5, AY + 3, 0, 1), move: (o, k) => { o.userData.hook.rotation.x = 1.05 * (1 - k[0]); } } },
    thousands: { name: 'Thousands wheel', task: 'Slide on the last wheel', tip: 'It takes a thousand clicks to move it', first: 'thousands wheel', snd: 'ywheel', take: 'wwheel', needs: ['hundreds'], ins: [-2, 0, 0], rail: 1.4, slow: 1, show: [.25, .7, 0], view: SIDE(31, -8), align: { ...line, off: -1.7, key: 'mOff', hub: at(-14, AY), task: 'Line the last 0 up with the rest', tip: 'Turn it until the zeros make a row', win: .08, view: v(28, 14, 28, -2, AY, 0, 1), marks: [['thousands'], ['hundreds']] } },
    cheek: { name: 'Side plate', task: 'Close the frame', tip: 'Now the wheels cannot slide off', first: 'side plate', snd: 'wbridge', take: 'steel', needs: ['thousands'], ins: [-1.6, 0, 0], show: [.2, .9, 0], view: SIDE(32, -6), bolts: [7, -7].map(z => ({ p: at(-16, AY - 14.8, z), d: XN, look: 'slot', s: .98, len: 3 * K / .98, view: v(56, 8, 26, -12, AY - 8, 0, 1) })) },
    lever: { name: 'Thumb lever', task: 'Lower the lever into the frame', tip: 'Your thumb goes on the ribbed pad', first: 'lever', snd: 'wbezel', take: 'steel', needs: ['cheek'], ins: [0, 2.6, 0], show: [.3, .7, 0], view: v(36, 24, 40, 0, AY + 10, 0, 1) },
    springs: { name: 'Four springs', task: 'Push the springs in from the front', tip: 'One stops each wheel from turning back', first: 'springs', snd: 'ring', take: 'ring', needs: ['lever'], ins: [0, 0, 2.2], show: [.4, .5, 0], view: v(24, 30, 32, 0, AY + 8, 4, 1) },
    pin: { name: 'Hinge pin', task: 'Slide the pin through everything', tip: 'Frame, lever, springs, lever, frame', first: 'pin', snd: 'rail', take: 'thin', needs: ['springs'], ins: [-4.9, 0, 0], rail: 4.2, slow: 1, show: [.2, .8, 0], view: v(42, 20, 40, -14, AY + 7, 0, 1), tap: { d: XN, travel: .4, points: [at(-17.6, AY + A[1], A[0])], size: .3, task: 'Tap the pin home', snd: 'tap', end: 'wtight', view: v(50, 16, 28, -10, AY + 10, 4, 1) } },
    comb: { name: 'Comb', task: 'Hang the comb behind the wheels', tip: 'Four teeth, each a little shorter', first: 'comb', snd: 'steel', take: 'steel', needs: ['pin'], ins: [0, .2, -1.9], show: [.3, 2.4, 0], view: v(150, 22, 34, 0, AY + 4, -6, 1), fit: o => { o.userData.arm.rotation.x = .85; }, fitted: o => { o.userData.arm.rotation.x = 0; }, press: { points: [{ p: at(-4.8, AY + 8.2, -17.2), d: ZN }], task: 'Hook the spring behind its catch', tip: 'It pulls the teeth into the notches', time: .7, snd: 'sclick', view: v(152, 14, 24, -3, AY + 7, -10, 1), move: (o, k) => { o.userData.arm.rotation.x = .85 * (1 - k[0]); } }, then: (s, tween) => s.tryOut(tween), after: v(30, 24, 38, 0, AY + 6, 0, 1) },
    case: { name: 'Chrome case', task: 'Slide the case over the works', tip: 'Watch the digits find the window', first: 'case', snd: 'ycase', take: 'cshell', heavy: true, needs: ['comb'], ins: [0, 0, 5.6], rail: 5, slow: 1, show: [.25, .5, 0], view: v(38, 20, 48, 0, AY + 2, 12, .95) },
    lens: { name: 'Lens', task: 'Set the lens on the window', tip: 'For counting in bad light', first: 'lens', snd: 'glass', take: 'glasstick', needs: ['case'], ins: [0, 0, 1.6], show: [.3, .5, 0], view: v(20, 16, 35, 0, AY + 2, 10, 1), fit: o => { o.userData.in.position.z = 1.4 * K; }, fitted: o => { o.userData.in.position.z = 0; }, press: { points: [-1, 1].map(q => ({ p: at(q * 14.5, AY, ZF + 2), d: ZP })), task: 'Press both ends in', time: .45, snd: 'sclick', move: (o, k) => { const a = 1 - k[0], b = 1 - k[1]; o.userData.in.position.z = (a + b) * .7 * K; o.userData.in.rotation.y = (a - b) * .045; } } },
    back: { name: 'Back plate', task: 'Close the back', tip: 'It holds the frame and the case together', first: 'back plate', snd: 'cshell', take: 'steel', needs: ['case'], ins: [0, 0, -1.8], show: [.2, 2.6, 0], view: v(152, 16, 38, 0, AY + 2, -14, 1), bolts: [10, -10].map(x => ({ p: at(x, AY - 15.4, ZB - 1.2), d: ZN, look: 'slim', s: .98, len: 5 * K / .98, view: v(x > 0 ? 160 : 200, 10, 26, x * .4, AY - 8, -18, 1), host: P => P.frame.obj })) },
    ring: { name: 'Finger ring', task: 'Bring the ring to its two lugs', tip: 'It keeps the counter in your hand', first: 'finger ring', snd: 'ring', take: 'ring', needs: ['back'], ins: [0, 0, -1.7], show: [.3, 2.6, 0], view: v(156, 18, 38, 0, AY - 2, -20, 1), fit: o => spread(o, 1), fitted: o => spread(o, 0), press: { points: [-1, 1].map(q => ({ p: at(q * 7.6, AY + 1, -21.3), d: [q, 0, 0] })), task: 'Squeeze both ends into the holes', time: .5, snd: 'clift', view: v(162, 14, 26, 0, AY - 3, -20, 1), move: (o, k) => spread(o, 1 - (k[0] + k[1]) / 2) }, then: s => { s.ringV = 4; s.ringA = 0; } },
    knob: { name: 'Reset knob', task: 'Push the knob into the shaft', tip: 'Its key runs in the groove', first: 'reset knob', snd: 'ckey', take: 'brass', needs: ['case', 'back'], ins: [2.4, 0, 0], rail: 1.7, show: [.2, -.8, 0], view: v(-44, 18, 42, 14, AY + 2, 0, 1), bolts: [{ p: at(34.6, AY, 0), d: XP, look: 'slim', s: .98, len: 27 * K / .98, view: v(-56, 14, 30, 22, AY, 0, 1), host: P => P.shaft.obj }], turn: { task: 'Turn the knob to zero', tip: 'The groove picks up all four wheels', hub: at(31, AY), dial: at(35.6, AY), axis: XN, dir: 1, r: 9 * K, reach: 3, turns: 1, clicks: 10, tick: 'wtick', end: 'wtight', view: v(-36, 16, 40, 19, AY + 3, 0, 1) } },
  },
};
LEVEL.order = LEVEL.trays.flat();
const spread = (o, k) => { o.userData.in.scale.x = 1 + k * .3; };

/* ---------- работа ----------
   Рычаг ведёт гребёнку, гребёнка утопает, пока какой-нибудь зуб не упрётся; двигаются те колёса, чьи зубья вошли в выемки */
const VIEWS = { play: { ...LEVEL.play }, near: v(12, 14, 27, 1, AY + 5, 6, 1.26), solo: v(18, 17, 41, 3, AY + 5, 0, 1) }, NAMES = ['units', 'tens', 'hundreds', 'thousands'], TAKE = .055, GIVE = .11, BEST = 'tally-best';
const dirOf = (p, o) => Math.atan2(p[1] - o[1], p[0] - o[0]), C0 = dirOf(pt(R - FLOOR, meet(L0, R - FLOOR, B0)), B0), T0 = dirOf(pt(R - FLOOR + .32, meet(LA, R - FLOOR + .32, A)), A);
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.med = parts.frame.obj.children.find(o => o.userData.med).userData.med; this.rot = [0, 0, 0, 0]; this.reset(); }
  reset() { this.view('play', true); Object.assign(this, { th: 0, lap: 0, q: 0, sink: FLOOR, seen: FLOOR, down: false, held: false, queue: 0, auto: false, slotOff: 0, uOff: 0, mOff: 0, running: false, demo: false, ready: false, near: false, grip: null, spin: null, roll: null, msg: null, clicks: 0, ringA: 0, ringV: 0, wait: 0, tickT: 0, last: 0, clock: 0, over: false, fold: false, solo: false, hundred: 0, resets: 0, glow: 0 }); this.rot.fill(0); this.med.reset(); this.b.loop('ynight', 0); }
  view(n, quiet) { Object.assign(LEVEL.play, VIEWS[n]); if (!quiet) this.b.look(true); }
  stop() { this.running = this.demo = false; this.med.reset(); this.b.loop('ynight', 0); this.view('play', true); }
  run() { this.running = this.demo = true; this.set(96); this.wait = 1.2; this.ringA = 0; }
  enter() { this.view('play', true); this.running = true; this.demo = false; this.med.open = true; this.fold = this.near = this.solo = false; this.say('Some grass for the sheep', 2.4); this.pending = true; if (this.value) this.zero(); }
  say(t, left = 3.4) { this.msg = { t, left }; }
  set(n) { for (let i = 0; i < 4; i++) this.rot[i] = Math.floor(n / 10 ** i) % 10 * 36; this.solve(); this.seen = this.sink; }
  digit(i) { return mod(Math.round(this.rot[i] / 36), 10); }
  get value() { return [0, 1, 2, 3].reduce((n, i) => n + this.digit(i) * 10 ** i, 0); }
  hand(d) { if (this.q > .01) return 0; if (d < 0 && this.psi + d < -.5) return 0; this.th += d; this.pull(); return d; }
  get psi() { return this.th - this.lap * TAU; }
  progress() { return clamp(this.q / FULL, 0, 1); }
  aim() { const [z, y] = this.pad; return at(0, AY + y, z); }
  get pad() { const z = -10, y = 19.3, c = Math.cos(this.q), s = Math.sin(this.q); return [A[0] + z * c - y * s, A[1] + y * c + z * s]; }
  kick() { this.press(); }

  /* ----- рычаг и гребёнка ----- */
  hits(P, s) { for (let i = 0; i < 4; i++) { const r = tipAt(i, s); if (r > R + .02) continue; for (const L of [L0, L0 - TW]) if (r < edge(meet(L, r, P) - this.rot[i]) - .015) return true; } return false; }
  solve() { const P = bAt(this.q); let a = -.4, b = -.4; while (b < DEEP && !this.hits(P, b)) { a = b; b += .09; } if (b < DEEP) for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (this.hits(P, m)) b = m; else a = m; } this.sink = Math.min(a, DEEP - .06); }
  lever(q1) {
    const n = Math.max(1, Math.ceil(Math.abs(q1 - this.q) / FULL * 18)), q0 = this.q, on = this.p.comb.placed; if (!on) { this.q = q1; return; }
    for (let k = 1; k <= n; k++) { const b0 = meet(L0, R, bAt(this.q)); this.q = q0 + (q1 - q0) * k / n; const d = meet(L0, R, bAt(this.q)) - b0; if (d > 0) for (let i = 0; i < 4; i++) if (tipAt(i, this.sink) < R - .3) { const gap = mod(18 - (b0 - this.rot[i]) + 1.6, 36) - 1.6; this.rot[i] += Math.max(0, d - gap); } this.solve(); }
    if (q1 >= FULL) for (let i = 0; i < 4; i++) { const t = Math.round(this.rot[i] / 36) * 36; if (Math.abs(t - this.rot[i]) < 3) this.rot[i] = t % 360; }
  }
  press() { if (this.auto || this.spin || this.roll) return; if (this.q > 0 || this.down) { this.queue = Math.min(4, this.queue + 1); return; } this.down = true; this.was = [0, 1, 2, 3].map(i => this.digit(i)); this.b.sound('ytick', this.demo ? .25 : .6, .98 + Math.random() * .04); }
  counted() {
    const n = [0, 1, 2, 3].filter(i => this.digit(i) !== this.was[i]).length; this.clicks++; this.b.buzz(n > 1 ? 26 : 12); if (this.demo) return; if (this.ready && !this.running) { this.running = true; this.b.started(); return; }
    if (n > 2) { this.hundred++; this.b.shake(.2); this.say('Three wheels moved at one press', 6); } else if (this.near) this.msg = null; else if (n > 1 && !this.carried) { this.carried = true; this.say('The 9 went round and carried a one', 4.5); }
  }
  // головка: паз вала встречает усик каждого колеса и дальше ведёт его с собой
  pull() { const lap = Math.floor(this.th / TAU + 1e-5); if (lap > this.lap) { this.lap = lap; this.rot.fill(0); this.done(); } const a = this.psi / DEG; if (a > 0) for (let i = 0; i < 4; i++) this.rot[i] = Math.max(this.rot[i], a); this.solve(); }
  zero() { if (this.spin || this.q > .01) return; this.queue = 0; const a = Math.max(0, this.psi); this.spin = { t: 0, a, d: .673 * Math.max(.3, 1 - a / TAU) }; if (a < 2.2) this.b.sound('yreset', this.demo ? .3 : .6); }
  done() { if (!this.running || this.demo) return; this.resets++; this.b.buzz(24); if (this.near) return; if (this.med.asleep) { this.med.wake(); this.over = false; this.pending = true; this.say('Good morning. Again from zero', 4); } else if (this.med.on && this.med.passed > 0 && !this.pending) { this.med.halt(); this.med.dusk = 0; this.pending = true; this.say('Back to zero. They start over too', 3.4); } }
  flock(v) { if (v) { if (this.near || this.solo) this.view('play'); this.near = this.solo = false; this.msg = null; this.fold = false; this.med.open = true; this.pending = true; this.zero(); } else { this.pending = false; this.over = false; this.med.halt(); this.fold = true; this.say('No sheep. Count anything you like', 4); } }
  hundredth() { this.pending = false; this.over = false; this.med.halt(); this.fold = this.near = true; this.solo = false; this.view('near'); this.queue = 0; this.spin = null; this.th = this.lap = 0; const to = [6, 9, 0, 0].map(d => d * 36); this.roll = { t: 0, from: [...this.rot], to: to.map((x, i) => x + (x < this.rot[i] ? 360 : 0)) }; this.b.sound('yreset', .5, 1.1); this.say('Four presses to a hundred', 5); }

  touch(x, y, h) {
    const d = p => { const q = h.px(V(...p)); return Math.hypot(q.x - x, q.y - y); }, mm = h.ppu * K, me = this, tap = () => { h.buzz(6); me.held = true; me.press(); return { tap: true, move() {}, up() { me.held = false; } }; }; if (!this.running) return tap();
    if (d(at(31, AY)) < Math.max(30, 10.5 * mm)) { let y0 = y, sum = 0; this.grip = true; h.buzz(6); return { move(x, y) { const k = (y0 - y) / (7.4 * mm); y0 = y; sum += k; if (me.spin || me.roll) return; if (me.psi + k < 0 && k < 0) { if (sum < -.8) me.say('The other way: push it up', 2.6); me.th = me.lap * TAU + Math.max(-.4, me.psi + k * .3); return; } me.hand(clamp(k, 0, .7)); }, up(m) { me.grip = null; if (!m || me.psi > .12) me.zero(); } }; }
    const pad = d(this.aim()), body = d(at(0, AY, 10)); if (pad < Math.max(34, 12 * mm)) return tap(); const a = this.med.pick(x, y, h); if (a) return { move() {}, up(m) { if (!m) me.med.poke(a); } }; return body < 27 * mm ? tap() : null;
  }
  key(k, down, rep) { if ([' ', 'Enter', 'ArrowDown'].includes(k)) { if (!rep) { this.held = down; if (down) this.press(); } return true; } if (down && (k === '0' || k === 'r' || k === 'Backspace')) { this.zero(); return true; } }
  read() { const n = String(this.value).padStart(4, '0'); return this.over ? [['Count', n], ['Sheep', String(FLOCK)], ['Best', this.best ? this.best + ' off' : 'exact']] : [['Count', n], ['Sheep', this.med.asleep ? 'asleep' : this.med.on || this.pending ? 'coming' : 'none']]; }
  lesson() {
    if (this.msg) return this.msg.t; const m = this.med, u = this.digit(0); if (this.near) return this.hundred ? 'See inside, then look from behind' : this.value === 99 ? 'Now press once and watch' : 'Press the lever, watch the window'; if (m.open && m.grow < 1) return 'Some grass for the sheep';
    if (this.over) return 'Turn the knob for a new morning'; if (!m.on) return 'Press Count sheep, or just count'; if (m.asleep) return 'They are all here now'; if (m.passed < 2 && this.value < 2) return 'Press the lever when one jumps'; if (u === 9) return 'Next press moves two wheels'; if (m.night > .6) return 'They are slower now. So are you'; return this.resets < 2 && m.passed > 5 && m.passed < 8 ? 'Lost count? The knob makes it zero' : 'One press for every jump';
  }

  /* ----- время ----- */
  async tryOut(tween) { this.auto = true; for (let i = 0; i < 3; i++) { this.b.sound('ytick', .6); await tween(.42, k => { this.lever(FULL * (k < .22 ? k / .22 : k < .4 ? 1 : 1 - (k - .4) / .6)); }, x => x); } this.lever(0); this.auto = false; }
  step(dt) {
    this.clock += dt; const b = this.b, m = this.med; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null;
    if (!this.auto) { if (this.down) { this.lever(Math.min(FULL, this.q + FULL * dt / TAKE)); if (this.q >= FULL && !this.full) { this.full = true; this.counted(); } if (this.full && !this.held) { this.down = this.full = false; b.sound('yback', this.demo ? .15 : .35); } } else if (this.q > 0) { this.lever(Math.max(0, this.q - FULL * dt / (this.queue ? GIVE * .5 : GIVE))); } if (this.queue && !this.down && this.q === 0) { this.queue--; this.press(); } }
    if (this.spin) { const s = this.spin; s.t += dt; const k = clamp(s.t / s.d, 0, 1); this.th = this.lap * TAU + s.a + (TAU - s.a) * (1 - (1 - k) ** 1.35); if (k >= 1) { this.th = (this.lap + 1) * TAU; this.spin = null; } this.pull(); }
    if (this.roll) { const r = this.roll; r.t += dt / .7; const k = 1 - (1 - clamp(r.t, 0, 1)) ** 2; for (let i = 0; i < 4; i++) this.rot[i] = r.from[i] + (r.to[i] - r.from[i]) * k; if (r.t >= 1) { this.rot = r.to.map(x => x % 360); this.roll = null; } this.solve(); }
    if (!this.grip && !this.spin && this.q === 0 && !this.roll) { const p = this.psi; if (p < 0) this.th = Math.min(this.lap * TAU, this.th + dt * 3); if (Math.abs(p) < .05) for (let i = 0; i < 4; i++) { const t = Math.round(this.rot[i] / 36) * 36; if (this.rot[i] !== t) { this.rot[i] += (t - this.rot[i]) * (1 - Math.exp(-dt * 20)); if (Math.abs(this.rot[i] - t) < .05) this.rot[i] = t % 360; } } }
    if (this.grip && this.running) { const n = Math.floor(this.th / DEG / 36); if (n !== this.last && this.clock - this.tickT > .08) { this.tickT = this.clock; b.sound('wtick', .45, 1.1); } this.last = n; }
    this.seen = this.sink < this.seen ? this.sink : Math.min(this.sink, this.seen + dt * 90);
    if (this.ringV !== 0 || this.ringA > 0) { this.ringV -= dt * 26 * Math.cos(this.ringA) + this.ringV * dt * .8; this.ringA += this.ringV * dt; if (this.ringA < 0) { this.ringA = 0; if (this.ringV < -.8) b.sound('ring', clamp(-this.ringV * .08, .05, .4), 1.1); this.ringV = this.ringV < -.8 ? -this.ringV * .36 : 0; } }
    if (this.demo) { if ((this.wait -= dt) < 0) { if (this.value > 112) this.zero(); else this.press(); this.wait = this.value > 98 && this.value < 101 ? 1.5 : 1.05; } return; }
    if (!this.running) return; if (this.pending && m.grow === 1 && m.idle && !this.spin && !this.grip && m.night < .1) { if (this.value) this.zero(); else { this.pending = false; m.start(); } } if (this.fold && m.idle) { m.open = false; if (!this.near && !this.solo && m.grow < .3) { this.solo = true; this.view('solo'); } } m.step(dt, b); if (m.asleep && !this.over && m.list.every(a => a.lie > .95)) this.finish();
    this.glow += ((m.night > .5 ? m.night : 0) - this.glow) * (1 - Math.exp(-dt * 1.5)); b.loop('ynight', m.night > .3 ? (m.night - .3) * .3 : 0);
  }
  finish() { this.over = true; const n = this.value, off = Math.abs(n - FLOCK), old = host.get(BEST); this.best = Math.min(off, old ?? 1e9); if (this.best !== old) host.set(BEST, this.best); this.say(off ? `You counted ${n}. There were ${FLOCK}.` : `You counted ${n}. All of them.`, 9); }
  pose(dt) {
    const o = this.p, live = i => o[i].placed && !o[i].loose, off = [this.uOff, 0, 0, this.mOff], P = bAt(this.q);
    if (live('shaft')) o.shaft.obj.rotation.x = -(this.th + this.slotOff); if (live('knob')) o.knob.obj.rotation.x = -this.th;
    NAMES.forEach((n, i) => { if (!live(n)) return; const w = o[n].obj, a = this.rot[i] * DEG + off[i]; w.rotation.x = -a; if (i !== 2 || o.thousands.placed) { const e = Math.abs(mod((a - this.th) / DEG + 180, 360) - 180); w.userData.hook.rotation.x = .16 * clamp((e - 3) / 8, 0, 1); } });
    if (live('lever')) o.lever.obj.rotation.x = -this.q; if (live('springs')) { const u = o.springs.obj.userData; u.lift.rotation.x = -this.q; const on = o.pin.placed; u.arms.forEach((a, i) => { let r = 12.8; if (on && live(NAMES[i])) { while (r > 9.4 && r - .32 > edge(meet(LA, r, A) - this.rot[i] - off[i] / DEG)) r -= .07; } else r = 12.6; const to = -(dirOf(pt(r, meet(LA, r, A)), A) - T0); a.rotation.x = dt ? a.rotation.x + (to - a.rotation.x) * (1 - Math.exp(-dt * 60)) : to; }); }
    if (live('comb')) { const r = tipAt(0, this.seen), c = o.comb.obj; c.position.set(0, (AY + P[1]) * K, P[0] * K); c.rotation.x = -(dirOf(pt(r, meet(L0, r, P)), P) - C0); }
    if (live('ring')) o.ring.obj.userData.in.rotation.x = this.ringA; if (o.lens.placed) { const g = o.lens.obj.userData.glow; g.visible = this.glow > .02; g.material.opacity = this.glow * (.42 + Math.sin(this.clock * 1.2) * .05); } this.med.pose();
  }
}

export const tally = {
  id: 'tally', short: 'Counter', still: true, words: { apart: 'The counter will come apart into pieces.', go: 'Count', take: 'thin', heavy: 'steel' }, name: 'Tally Counter', about: 'Click once for every sheep', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['caseT', 'facT', 'backT', 'fraT'], body: { c: at(2, 26, 0), w: 7.6, d: 5, low: 3.25 },
  sounds: 'steel shaft ywheel wwheel wtick cap sclick wbridge wbezel ring rail tap wtight ycase cshell glass glasstick clift ckey brass thin screw tight wrong bell spaper wood hit ytick yback yreset ysheep ysheep2 ylamb yhop yyawn ynight'.split(' '), note: 'Some of them were not sheep',
  controls: [{ label: 'Count sheep', flip: (s, v) => s.flock(v), get: s => s.med.on || s.pending }, { label: 'Near 100', act: s => s.hundredth() }, { label: 'See inside' }],
};
