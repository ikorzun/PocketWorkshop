// Мотор 3: пятицилиндровая «звезда» с винтом. Размеры с чертежей Edwards Radial 5 (Forest Edwards, чертил Robert Sigler, дюймы).
// Z — вал, винт спереди; цилиндр 1 смотрит вверх, остальные через 72° против часовой. Винт укорочен, чтобы поместиться на телефоне.
import * as T from '../../vendor/three.js';
import { cyl, lathe, box, ext, poly, hole, turned, tubePath, spring, gearShape, Build } from '../kit.js';

const PI = Math.PI, TAU = PI * 2, K = 1.5, V72 = TAU / 5, N = [0, 1, 2, 3, 4], B = () => new Build(K), at = (x, y, z) => [x * K, y * K, z * K];
const PITCH = 2.5, THROW = .483, MASTER = 2.45, LINK = 1.85, PINR = .6, FACE = 1.925, REAR = -.85, FRONT = .95, GEAR = .9375, MOD = .05208, BORE = .531;
const axis = i => [-Math.sin(i * V72), Math.cos(i * V72)];
const cache = {}, same = (k, f) => M => (cache[k] ||= f(M)).clone();       // одинаковые детали делят одну геометрию

// Главный шатун ведёт поршень 1, на его головке сидят ещё четыре шатуна
function solve(th) {
  const px = -THROW * Math.sin(th), py = THROW * Math.cos(th), psi = Math.asin(px / MASTER), out = [{ s: py + Math.sqrt(MASTER ** 2 - px ** 2), a: psi }];
  for (let i = 1; i < 5; i++) { const a = i * V72 + psi, x = px - Math.sin(a) * PINR, y = py + Math.cos(a) * PINR, [ex, ey] = axis(i), along = x * ex + y * ey, off = x * ey - y * ex; out.push({ s: along + Math.sqrt(LINK ** 2 - off ** 2), a: Math.asin(off / LINK) }); }
  return { px, py, psi, rods: out };
}
const S0 = solve(0);

/* ---------- детали ---------- */
const deca = (r, ...holes) => { const s = poly(Array.from({ length: 10 }, (_, i) => { const a = (i + .5) * PI / 5 + PI / 2, q = r / Math.cos(PI / 10); return [Math.cos(a) * q, Math.sin(a) * q]; })); s.holes.push(...holes); return s; };
function crankcase(M) {
  const b = B(), w = FACE * Math.tan(PI / 10), z0 = (REAR + FRONT) / 2, d = (FRONT - REAR) / 2;
  for (let i = 0; i < 10; i++) {
    const a = i * PI / 5, s = poly([[-w, -d], [w, -d], [w, d], [-w, d]]); if (i % 2 === 0) s.holes.push(hole(0, z0, BORE + .01));
    b.add(ext(s, .3, .006, 40), 'aluCase', [-Math.sin(a) * (FACE - .15), Math.cos(a) * (FACE - .15), z0], new T.Euler().setFromQuaternion(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), a).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -PI / 2))).toArray().slice(0, 3));
    if (i % 2) b.add(cyl(.13, .13, 1.78, 'z', 20), 'aluCase', [-Math.sin(a) * 1.6, Math.cos(a) * 1.6, z0 - .01]);
  }
  b.add(ext(deca(1.7, hole(0, 0, .56), ...[1, 2, 3].map(i => hole(Math.sin(i * PI / 2) * 1.1, Math.cos(i * PI / 2) * 1.1, .24))), .2, .01, 32), 'aluCase', [0, 0, .85]).add(lathe([[.24, -.12], [.56, -.12], [.56, .12], [.24, .12], [.24, -.12]], 'z', 40), 'steel', [0, 0, .85]);
  return b.add(cyl(.16, .16, .12, 'z', 24), 'aluCase', [0, GEAR, 1]).add(cyl(.09, .09, .9, 'z', 20), 'ground', [0, GEAR, 1.35]).done(M);
}
function crank(M) {
  const s = new T.Shape(), a = 1.02; s.absarc(0, THROW, .3, 0, PI, false); s.lineTo(-.875 * Math.sin(a), -.875 * Math.cos(a)); s.absarc(0, 0, .875, -PI / 2 - a, -PI / 2 + a, false); s.closePath(); s.holes.push(hole(0, THROW, .157));
  return B().add(ext(s, .3, .02, 28), 'milled', [0, 0, .55]).add(lathe([[0, .7], [.36, .7], [.36, .74], [.236, .75], [.236, 1.9], [.199, 1.95], [.199, 3.86], [.176, 3.9], [.176, 4.32], [.15, 4.36], [0, 4.36]], 'z', 40), 'ground').done(M);
}
// палец кривошипа запрессован в щёку уже сквозь главный шатун; шестерню вала надевают спереди
const dowel = M => B().add(lathe([[0, -.49], [.13, -.49], [.156, -.465], [.156, .675], [.13, .7], [0, .7]], 'z', 32), 'ground', [0, THROW, 0]).done(M);
const pinion = M => { const g = gearShape(18, MOD, PI / 2); g.holes.push(hole(0, 0, .238)); return B().add(turned(ext(g, .24, .012, 24), 'z'), 'brassSatin').add(lathe([[.238, -.21], [.3, -.21], [.3, -.11], [.238, -.11], [.238, -.21]], 'z', 32), 'brassSatin').done(M); };
const pins = M => { const o = new T.Group(), one = B().add(cyl(.098, .098, .48, 'z', 24), 'ground').done(M); o.userData.pins = [1, 2, 3, 4].map(i => { const g = one.clone(); g.position.set(-Math.sin(i * V72) * PINR * K, Math.cos(i * V72) * PINR * K, 0); o.add(g); return g; }); return o; };
const push = (o, ks, d) => o.userData.pins.forEach((p, i) => { p.position.z = d * K * (1 - (ks ? ks[i] : 1)); });
// шатун: начало в верхней головке, стержень вниз; big — головка главного шатуна
function rod(len, big) {
  return M => {
    const b = B(), o = new T.Group(), y1 = big ? -len + .72 : -len + .16;
    b.add(lathe([[.125, -.2], [.19, -.2], [.19, .2], [.125, .2], [.125, -.2]], 'z', 32), 'bronze').add(lathe([[.185, -.17], [.25, -.17], [.25, .17], [.185, .17]], 'z', 36), 'milled');
    b.add(ext(poly([[-.1, -.2], [.1, -.2], [big ? .16 : .11, y1], [big ? -.16 : -.11, y1]]), .12, .012), 'milled'); for (const s of [-1, 1]) b.add(ext(poly([[s * .13, -.2], [s * .07, -.2], [s * (big ? .13 : .08), y1], [s * (big ? .21 : .14), y1]]), .24, .012), 'milled');
    if (big) {
      const d = new T.Shape(); d.absarc(0, 0, .82, 0, TAU); d.holes.push(hole(0, 0, .19)); for (const i of [1, 2, 3, 4]) d.holes.push(hole(-Math.sin(i * V72) * PINR, Math.cos(i * V72) * PINR, .1));
      for (const z of [-.19, .19]) b.add(turned(ext(d, .1, .015, 36), 'z'), 'milled', [0, -len, z]); b.add(lathe([[.158, -.25], [.21, -.25], [.21, .25], [.158, .25], [.158, -.25]], 'z', 32), 'bronze', [0, -len, 0]).add(lathe([[.2, -.15], [.3, -.15], [.3, .15], [.2, .15], [.2, -.15]], 'z', 32), 'milled', [0, -len, 0]);
    } else b.add(lathe([[.1, -.138], [.19, -.138], [.19, .138], [.1, .138], [.1, -.138]], 'z', 32), 'milled', [0, -len, 0]);
    const r = b.done(M); o.add(r); o.userData.rod = r; return o;
  };
}
const retainer = M => { const s = new T.Shape(); s.absarc(0, 0, .84, 0, TAU); s.holes.push(hole(0, 0, .2)); for (let i = 0; i < 5; i++) s.holes.push(hole(-Math.sin((i + .5) * V72) * .52, Math.cos((i + .5) * V72) * .52, .13)); return B().add(turned(ext(s, .07, .012, 36), 'z'), 'steel').done(M); };
const cover = M => { const b = B().add(ext(deca(1.862), .188, .02), 'aluCase').add(lathe([[0, -.16], [1.21, -.16], [1.27, -.1], [1.27, 0], [0, 0]], 'z', 56), 'aluCase'); for (let i = 0; i < 5; i++) { const a = (i + .5) * V72; b.add(cyl(.17, .17, .03, 'z', 24), 'milled', [-Math.sin(a) * 1.58, Math.cos(a) * 1.58, -.1]); } return b.done(M); };
function idler(M) {
  const g = gearShape(18, MOD, -PI / 2 + PI / 18), h = gearShape(12, MOD, PI / 2); for (const s of [g, h]) s.holes.push(hole(0, 0, .095)); for (let i = 0; i < 3; i++) g.holes.push(hole(Math.cos(i * TAU / 3 + .5) * .29, Math.sin(i * TAU / 3 + .5) * .29, .07));
  const m = [0, .2, .44], o = B().add(turned(ext(g, .24, .012), 'z'), 'steel').add(turned(ext(h, .24, .012), 'z'), 'steel', [0, 0, .3]).add(cyl(.028, .028, .012, 'z', 16), 'mark', m).done(M); o.userData.mark = at(...m); return o;
}
function cam(M) {
  const teeth = new T.Path(gearShape(48, MOD * 1.004, PI / 2).getPoints().reverse()), ring = new T.Shape(); ring.absarc(0, 0, 1.345, 0, TAU); ring.holes.push(teeth);
  const lobe = (ph, r0) => { const s = new T.Shape(); for (let i = 0; i <= 120; i++) { const t = i / 120 * TAU, d = Math.abs(Math.atan2(Math.sin(2 * (t - ph)), Math.cos(2 * (t - ph)))) / 2, r = 1.335 + .07 * (d < .3 ? Math.cos(d / .3 * PI / 2) ** 2 : 0); i ? s.lineTo(Math.cos(t) * r, Math.sin(t) * r) : s.moveTo(r, 0); } s.holes.push(hole(0, 0, r0)); return s; };
  const m = [0, 1.29, .275], b = B().add(turned(ext(ring, .24, .01, 72), 'z'), 'brassSatin').add(turned(ext(lobe(.3, 1.31), .14, .01), 'z'), 'steel', [0, 0, -.05]).add(turned(ext(lobe(1.2, 1.2), .15, .01), 'z'), 'steel', [0, 0, .195]);
  const o = b.add(cyl(.028, .028, .02, 'z', 16), 'mark', m).done(M); o.userData.mark = at(...m); return o;
}
function nose(M) {
  const b = B().add(lathe([[1.44, 0], [1.84, 0], [1.86, .02], [1.86, .94], [1.83, .98], [.86, 1.86], [.82, 1.875], [.3, 1.875], [.3, 1.6], [.6, 1.6], [1.44, .92], [1.44, 0]], 'z', 72), 'aluCase').add(lathe([[.2, 1.66], [.52, 1.66], [.52, 1.89], [.2, 1.89], [.2, 1.66]], 'z', 40), 'steel');
  for (const i of N) for (const s of [-1, 1]) { const a = i * V72 - s * .17, z = s > 0 ? .58 : .825; b.add(cyl(.085, .1, .16, 'y', 20), 'brass', [-Math.sin(a) * 1.9, Math.cos(a) * 1.9, z], [0, 0, a]); }
  for (let i = 0; i < 5; i++) { const a = (i + .5) * V72; b.add(cyl(.17, .17, .64, 'z', 24), 'aluCase', [-Math.sin(a) * 1.52, Math.cos(a) * 1.52, 1.04]); }
  return b.done(M);
}
// цилиндр с поршнем внутри; начало на оси вала, верх по Y
function barrel(M) {
  const p = [[.6, FACE], [.9, FACE], [.93, FACE + .03], [.93, FACE + .1], [.9, FACE + .13], [.68, FACE + .14]], b = B(), o = new T.Group();
  for (let i = 0; i < 13; i++) { const y = FACE + .2 + i * .08; p.push([.68, y], [.87, y + .003], [.875, y + .012], [.875, y + .03], [.87, y + .038], [.68, y + .042]); } p.push([.68, 3.33], [BORE, 3.33]); const top = rr(.9, .84, .5); top.holes.push(hole(0, 0, .62));
  b.add(lathe(p, 'y', 44), 'black').add(ext(top, .14, .015, 12), 'black', [0, 3.26, 0], [-PI / 2, 0, 0]).add(lathe([[.473, 1.52], [BORE, 1.52], [BORE, FACE + .02], [.6, FACE + .02], [.6, FACE]], 'y', 44), 'ground').add(lathe([[BORE + .05, 3.32], [BORE + .05, 3.37], [.473, 3.37], [.473, 1.52]], 'y', 44), 'ground');
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.add(cyl(.06, .06, .09, 'y', 6), 'zinc', [Math.cos(a) * .79, FACE + .17, Math.sin(a) * .79]); } o.add(b.done(M)); return o;
}
// поршни надевают на шатуны снаружи, палец поршня входит спереди, и только потом сверху садится цилиндр
function pistons(M) {
  const o = new T.Group(), one = B().add(lathe([[.4, -.47], [.47, -.47], [.47, .2], [.445, .2], [.445, .235], [.47, .235], [.47, .3], [.445, .3], [.445, .335], [.47, .335], [.47, .385], [.44, .4], [0, .4], [0, .3], [.38, .3], [.4, -.47]], 'y', 40), 'alu').add(lathe([[.44, .205], [.472, .205], [.472, .23], [.44, .23]], 'y', 40), 'spring').add(lathe([[.44, .305], [.472, .305], [.472, .33], [.44, .33]], 'y', 40), 'spring');
  for (const z of [-.462, .462]) one.add(cyl(.135, .135, .02, 'z', 24), 'dark', [0, 0, z]); const body = one.done(M), pin = B().add(cyl(.12, .12, .9, 'z', 24), 'ground').done(M); o.userData.pins = []; o.userData.list = [];
  for (const i of N) { const g = new T.Group(), [x, y] = axis(i), q = pin.clone(); g.add(body.clone(), q); g.position.set(x * S0.rods[i].s * K, y * S0.rods[i].s * K, 0); g.rotation.z = i * V72; o.add(g); o.userData.pins.push(q); o.userData.list.push(g); }
  return o;
}
const rr = (x, z, r) => { const s = new T.Shape(); s.absarc(x - r, z - r, r, 0, PI / 2); s.absarc(-x + r, z - r, r, PI / 2, PI); s.absarc(-x + r, -z + r, r, PI, PI * 1.5); s.absarc(x - r, -z + r, r, PI * 1.5, TAU); s.closePath(); return s; };
function head(M) {
  const b = B(), flat = [-PI / 2, 0, 0]; b.add(ext(rr(.78, .74, .5), .72, .01, 8), 'aluCase', [0, 3.7, 0], flat);
  for (let i = 0; i < 7; i++) b.add(ext(rr(.92, .86, .52), .05, .008, 8), 'aluCase', [0, 3.38 + i * .1, 0], flat);
  for (let i = -5; i <= 5; i++) b.add(box(.045, .26, Math.abs(i) > 3 ? .9 : 1.62, .01), 'aluCase', [i * .145, 4.13, 0]);
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.add(cyl(.13, .13, .14, 'y', 20), 'aluCase', [s * .7, 4.03, t * .66]);
  b.add(cyl(.19, .19, .3, 'x', 28), 'aluCase', [-.9, 3.7, -.3]).add(cyl(.2, .2, .3, 'x', 28), 'aluCase', [.9, 3.7, 0]);
  b.add(cyl(.27, .27, .06, 'x', 6), 'zinc', [1.06, 3.7, 0]).add(tubePath([[1.05, 3.7, 0], [1.3, 3.71, 0], [1.5, 3.7, -.12], [1.58, 3.66, -.45], [1.6, 3.6, -1.15]], .13, 36, 18), 'steel').add(cyl(.105, .105, .02, 'z', 20), 'dark', [1.6, 3.6, -1.15]);
  b.add(cyl(.13, .13, .16, 'y', 6), 'brass', [0, 4.33, -.2]).add(cyl(.07, .07, .2, 'y', 18), 'porcelain', [0, 4.48, -.2]).add(cyl(.05, .05, .12, 'y', 14), 'brass', [0, 4.6, -.2]);      // свеча накаливания
  for (const s of [-1, 1]) b.add(cyl(.17, .19, .2, 'y', 24), 'aluCase', [s * .43, 4.3, -.02]);
  return b.done(M);
}
function rocker(M) {
  const o = new T.Group(), b = B(), u = { arms: [], rods: [], springs: [] };
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.add(box(.07, .52, .3, .02), 'milled', [s * .43 + t * .13, 4.5, .5]); for (const x of [-.12, .12]) b.add(cyl(.055, .055, .05, 'y', 6), 'zinc', [x, 4.32, .5]);
  b.add(cyl(.05, .05, 1.24, 'x', 16), 'ground', [0, 4.66, .5]).add(box(1.24, .07, .34, .02), 'milled', [0, 4.27, .5]); o.add(b.done(M));
  for (const s of [-1, 1]) {
    const a = B().add(box(.13, .15, .5, .05), 'steel', [0, .01, .26]).add(box(.13, .15, .5, .05), 'steel', [0, .01, -.26]).add(cyl(.1, .1, .15, 'x', 20), 'steel').add(cyl(.055, .055, .2, 'y', 14), 'oxide', [0, 0, .6]).add(cyl(.08, .08, .06, 'y', 6), 'brass', [0, .1, .6]).add(cyl(.075, .06, .1, 'y', 16), 'ground', [0, -.06, -.52]).done(M);
    a.position.set(s * .43 * K, 4.66 * K, .5 * K); o.add(a); u.arms.push(a);
    const z0 = s > 0 ? 1.53 : 1.775, p0 = new T.Vector3(s * .33, 1.93, z0), p1 = new T.Vector3(s * .43, 4.6, 1.1), d = p1.clone().sub(p0), g = B().add(cyl(.047, .047, d.length(), 'y', 12), 'ground', [0, d.length() / 2, 0]).add(new T.SphereGeometry(.07, 14, 10), 'steel', [0, d.length(), 0]).add(cyl(.075, .075, .2, 'y', 16), 'ground', [0, .04, 0]).done(M), r = new T.Group();
    r.add(g); r.position.copy(p0).multiplyScalar(K); r.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); o.add(r); u.rods.push(g);
    const v = B().add(spring(.12, .24, 4, .02).rotateZ(PI / 2), 'spring', [0, -.24, 0]).add(cyl(.14, .1, .06, 'y', 20), 'steel').done(M); v.position.set(s * .43 * K, 4.6 * K, -.02 * K); o.add(v); u.springs.push(v);
  }
  Object.assign(o.userData, u); return o;
}
const FLOW = Math.atan2(.41, .79);      // грани коллектора повёрнуты навстречу трубам
function manifold(M) {
  const s = poly(N.map(i => { const a = PI / 2 + FLOW + (i + .5) * V72, q = .8 / Math.cos(PI / 5); return [Math.cos(a) * q, Math.sin(a) * q]; })), b = B().add(ext(s, 1.0, .03), 'aluCase', [0, 0, -.5]).add(lathe([[0, -1.06], [.6, -1.06], [.64, -1.02], [.64, -.99], [0, -.98]], 'z', 48), 'milled').add(lathe([[0, -.06], [1.21, -.06], [1.25, -.02], [1.25, .084], [0, .084]], 'z', 56), 'aluCase');
  for (const i of N) { const a = FLOW + i * V72; b.add(cyl(.22, .22, .05, 'y', 28), 'milled', [-Math.sin(a) * .81, Math.cos(a) * .81, -.68], [0, 0, a]); }
  b.add(cyl(.3, .34, .3, 'z', 32), 'black', [0, 0, -1.2]).add(cyl(.27, .27, .8, 'y', 32), 'black', [0, 0, -1.5]).add(lathe([[.2, -1.7], [.24, -1.7], [.36, -2.05], [.38, -2.07], [.35, -2.09], [.2, -1.85]], 'z', 40), 'alu').add(cyl(.2, .2, .02, 'z', 28), 'dark', [0, 0, -1.8]);
  return b.add(cyl(.13, .13, .2, 'y', 16), 'brass', [0, .48, -1.5]).add(cyl(.17, .17, .1, 'y', 14), 'brass', [0, .6, -1.5]).add(box(.5, .08, .1, .03), 'spring', [.36, -.46, -1.5]).add(new T.SphereGeometry(.07, 14, 10), 'brass', [.62, -.46, -1.5]).add(cyl(.05, .05, .34, 'x', 14), 'brass', [-.4, .05, -1.5]).done(M);
}
const intake = M => {
  const pts = [[-1.06, 3.7, -.3], [-1.28, 3.7, -.3], [-1.47, 3.6, -.36], [-1.53, 3.3, -.55], [-1.4, 2.7, -1.0], [-1.12, 2.05, -1.5], [-.84, 1.55, -1.7], [-.6, 1.156, -1.72], [-.43, .829, -1.72]];
  return B().add(tubePath(pts, .135, 60, 18), 'brass').add(cyl(.24, .24, .06, 'x', 28), 'brassSatin', [-1.07, 3.7, -.3]).add(cyl(.2, .2, .06, 'y', 28), 'brassSatin', [-.45, .867, -1.72], [0, 0, FLOW]).add(cyl(.035, .035, .06, 'x', 6), 'zinc', [-1.11, 3.885, -.3]).add(cyl(.035, .035, .06, 'x', 6), 'zinc', [-1.11, 3.515, -.3]).add(cyl(.032, .032, .06, 'y', 6), 'zinc', [-.468, .907, -1.56], [0, 0, FLOW]).add(cyl(.032, .032, .06, 'y', 6), 'zinc', [-.468, .907, -1.88], [0, 0, FLOW]).done(M);
};
const hub = M => { const b = B().add(lathe([[.2, 0], [.4, 0], [.44, .04], [.5, .16], [.84, .2], [.875, .235], [.875, .44], [.84, .475], [.2, .475], [.2, 0]], 'z', 64), 'alu'); for (let i = 0; i < 6; i++) b.add(cyl(.05, .05, .1, 'z', 14), 'ground', [Math.cos(i * PI / 3) * .56, Math.sin(i * PI / 3) * .56, .5]); return b.done(M); };
function blade() {      // лопасть: сечения по размаху, шаг винтовой линии
  const n = 40, m = 26, R = 5.1, pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, r = .3 + (R - .3) * s, tip = Math.sqrt(Math.max(0, 1 - Math.max(0, (s - .9) / .1) ** 2)), c = (.62 + .52 * Math.sin(Math.min(1, s * 1.55) * PI / 2) - .5 * Math.max(0, s - .5) ** 1.2 * 1.7) * tip + .002, h = (.44 * (1 - s) ** 1.7 + .075) * (.35 + .65 * tip), a = Math.min(.72, Math.atan2(5.4, TAU * r));
    for (let j = 0; j < m; j++) { const u = j / m * TAU, x = Math.cos(u) * c / 2, y = Math.sin(u) * h / 2 * (Math.sin(u) > 0 ? 1.25 : .6); pos.push(r, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const prop = M => { const g = blade(); return B().add(g, 'maple').add(g, 'maple', [0, 0, 0], [0, 0, PI]).add(lathe([[.2, -.24], [.6, -.24], [.66, -.18], [.66, .18], [.6, .24], [.2, .24], [.2, -.24]], 'z', 48), 'maple').add(lathe([[.2, .24], [.5, .24], [.5, .28], [.2, .28], [.2, .24]], 'z', 40), 'alu').done(M); };
const nut = M => B().add(lathe([[.18, 0], [.56, 0], [.6, .04], [.6, .14], [.55, .36], [.42, .6], [.22, .78], [0, .84], [0, .48], [.18, .48], [.18, 0]], 'z', 56), 'steel').add(cyl(.06, .06, .5, 'x', 14), 'dark', [0, 0, .56]).done(M);

const each = (k, f) => Object.fromEntries(N.map(i => [k + (i + 1), f(i)]));
const barrelM = same('barrel', barrel), headM = same('head', head), intakeM = same('intake', intake);
const MAKE = { case: crankcase, crank, rod1: rod(MASTER, true), rod2: rod(LINK), rod3: rod(LINK), rod4: rod(LINK), rod5: rod(LINK), dowel, pinion, pins, pistons, retainer, cover, idler, cam, nose, manifold, hub, prop, nut, ...each('barrel', () => barrelM), ...each('head', () => headM), ...each('rocker', () => rocker), ...each('intake', () => intakeM) };
const ZERO = () => [0, 0, 0], HOME = { case: ZERO(), crank: ZERO(), ...each('rod', i => { const [x, y] = axis(i), s = S0.rods[i].s; return at(x * s, y * s, 0); }), dowel: ZERO(), pistons: ZERO(), pinion: at(0, 0, 1.28), pins: at(0, THROW, 0), retainer: at(0, THROW, -.278), cover: at(0, 0, REAR - .094), idler: at(0, GEAR, 1.28), cam: at(0, 0, 1.58), nose: at(0, 0, FRONT), manifold: at(0, 0, REAR - .188 - .15), hub: at(0, 0, 2.9), prop: at(0, 0, 3.62), nut: at(0, 0, 3.9), ...each('barrel', ZERO), ...each('head', ZERO), ...each('rocker', ZERO), ...each('intake', ZERO) };

/* ---------- уровень ---------- */
const rot = i => [0, 0, i * V72], out = (i, k) => [axis(i)[0] * k, axis(i)[1] * k, 0], ringAt = (r, z, d, s, look = 'zinc') => N.map(i => ({ p: at(-Math.sin((i + .5) * V72) * r, Math.cos((i + .5) * V72) * r, z), d: [0, 0, d], s, look }));
const back = { az: 156, el: 14, r: 4.6, t: [0, .3, 0] }, front = { az: -24, el: 14, r: 4.2, t: [0, 0, 1.6] }, star = { az: -20, el: 12, r: 7.6, t: [0, 0, 0] }, rear = { az: 158, el: 12, r: 7.6, t: [0, 0, 0] }, face = { az: -14, el: 8, r: 8.5, t: [0, 0, 2] };
const LEVEL = {
  overview: { az: -26, el: 14, r: 9.2, h: 1, t: [0, 0, 1] }, star: [1, 3, 5, 2, 4].map(i => 'head' + i), starView: star,
  trays: [['crank', 'case', 'rod1', 'dowel'], ['rod2', 'rod3', 'rod4', 'rod5'], ['pins', 'retainer', 'cover', 'manifold'], ['pinion', 'idler', 'cam', 'nose'], ['pistons'], N.map(i => 'barrel' + (i + 1)), N.map(i => 'head' + (i + 1)), N.map(i => 'rocker' + (i + 1)), N.map(i => 'intake' + (i + 1)), ['prop', 'hub', 'nut']],
  parts: {
    case: { name: 'Crankcase', task: 'Place the crankcase', tip: 'Drag it onto the blue outline', first: 'crankcase', snd: 'case', take: 'iron', heavy: 1, needs: [], ins: [0, 3, 0], show: [.2, .5, 0], view: { az: -24, el: 16, r: 5.2, t: [0, 0, 0] } },
    crank: { name: 'Crankshaft', task: 'Insert the crankshaft', first: 'crankshaft', snd: 'crank', take: 'iron', heavy: 1, needs: ['case'], ins: [0, 0, -4.6], rail: 4.4, slow: 1, show: [.3, .7, 0], view: { ...back, r: 5.2, t: [0, 0, -1] } },
    rod1: { name: 'Master rod', task: 'Thread the master rod in', tip: 'Tilt it out through the cylinder window', first: 'master rod', snd: 'rodcap', needs: ['crank'], ins: [0, -.9, -2.6], via: [[0, -2.7, -3.25, .87], [0, 0, 0, .87]], pivot: at(0, FACE - .15, .05), show: [.1, .5, .3], view: back },
    dowel: { name: 'Crankpin', task: 'Push in the crankpin', tip: 'Through the rod, into the crank arm', first: 'crankpin', snd: 'rail', needs: ['rod1'], ins: [0, 0, -2.6], show: [.3, .5, 0], view: { az: 156, el: 14, r: 3.4, t: at(0, .4, -.4) }, tap: { points: [at(0, THROW, -.49)], d: [0, 0, -1], travel: .55, hits: 3, end: 'rodcap', task: 'Drive the crankpin home' } },
    ...Object.fromEntries([1, 2, 3, 4].map(i => ['rod' + (i + 1), { name: 'Link rod', task: 'Attach the rod', first: 'rods', snd: 'pushrod', needs: ['dowel'], tip: 'In through the cylinder window', twin: 'link', rot: rot(i), fit: o => { o.userData.rod.rotation.z = S0.rods[i].a; }, ins: [-Math.sin(i * V72 + S0.rods[i].a) * 2.9, Math.cos(i * V72 + S0.rods[i].a) * 2.9, 0], rail: 2.9, show: [.1, .5, .3], view: back }])),
    pins: { name: 'Link pins', task: 'Bring in the link pins', first: 'link pins', snd: 'rail', needs: ['rod2', 'rod3', 'rod4', 'rod5'], ins: [0, 0, -2], show: [.5, .7, 0], view: { az: 158, el: 14, r: 3, t: [0, .5, -.4] }, fit: o => push(o, [0, 0, 0, 0], -.5), fitted: o => push(o, null, -.5), press: { points: [1, 2, 3, 4].map(i => ({ p: at(-Math.sin(i * V72) * PINR, THROW + Math.cos(i * V72) * PINR, -.35), d: [0, 0, -1] })), task: 'Press in each pin', tip: 'One for every rod', time: .32, snd: 'pushrod', move: (o, k) => push(o, k, -.5) } },
    retainer: { name: 'Link pin plate', task: 'Cover the link pins', first: 'link pin plate', snd: 'thin', needs: ['pins'], ins: [0, 0, -2.2], show: [.3, .5, 0], view: { az: 158, el: 14, r: 3, t: [0, .5, -.4] }, bolts: [0, 1, 2].map(i => i * TAU / 3).map(a => ({ p: at(Math.sin(a) * .7, THROW + Math.cos(a) * .7, -.34), d: [0, 0, -1], s: .5, look: 'zinc' })) },
    cover: { name: 'Rear cover', task: 'Close the crankcase', first: 'rear cover', snd: 'cap', take: 'iron', needs: ['retainer'], ins: [0, 0, -3], show: [.2, 2.6, 0], view: { az: 156, el: 14, r: 4.4, t: [0, 0, -1] }, bolts: ringAt(1.58, REAR - .19, -1, .7) },
    manifold: { name: 'Manifold and carburetor', task: 'Fit the manifold', first: 'manifold', snd: 'carb', take: 'iron', needs: ['cover'], ins: [0, 0, -3], show: [.3, 2.4, 0], view: { az: 150, el: 16, r: 4.4, t: [0, 0, -2] }, bolts: [0, 1, 2].map(i => ({ p: at(Math.sin(i * TAU / 3) * 1.13, Math.cos(i * TAU / 3) * 1.13, REAR - .398), d: [0, 0, -1], s: .55, look: 'zinc' })) },
    pinion: { name: 'Crank gear', task: 'Slide on the crank gear', first: 'crank gear', snd: 'wheel', take: 'brass', needs: ['crank'], ins: [0, 0, 2.6], show: [.3, .5, 0], view: front, rock: { axis: [0, 0, 1], d: [0, 0, 1], a: .35, travel: .5, n: 4, tick: 'rail', snd: 'camgear', task: 'Work it down the shaft', tip: 'Twist it left and right' } },
    idler: { name: 'Idler gear', task: 'Put on the gear', first: 'small gear', snd: 'wheel', take: 'steel', needs: ['pinion'], ins: [0, 0, 2.6], show: [.3, .5, 0], view: front },
    cam: { name: 'Cam ring', task: 'Fit the cam ring', first: 'cam ring', snd: 'camgear', needs: ['idler'], ins: [0, 0, 2.8], show: [.3, .5, 0], view: front, align: { off: 1.05, lift: .5, dir: [0, 0, 1], teeth: 48, win: .07, reach: 2.5, marks: [['idler'], ['cam']], guide: [2.5, 1.45, 1.9], tip: 'Turn the ring, bring the white dots together', view: { az: -9, el: 7, r: 2.9, t: [0, .45, 2] } } },
    nose: { name: 'Front case', task: 'Cover the gears', first: 'front case', snd: 'case', take: 'iron', heavy: 1, needs: ['cam'], ins: [0, 0, 3.4], show: [.25, .6, 0], view: { ...front, r: 4.8 }, bolts: ringAt(1.52, FRONT + 1.36, 1, .7).map(b => ({ ...b, len: 3.15 })) },
    pistons: { name: 'Five pistons', task: 'Slip the pistons on the rods', first: 'pistons', snd: 'piston', needs: ['nose', 'manifold'], ins: [0, 0, 2.2], each: o => o.userData.list.map((g, i) => ({ o: g, d: [...axis(i), 0], len: 2.1 })), show: [.2, .3, 0], view: star, fit: o => push(o, N.map(() => 0), .95), fitted: o => push(o, null, .95), press: { points: N.map(i => ({ p: at(axis(i)[0] * S0.rods[i].s, axis(i)[1] * S0.rods[i].s, .55), d: [0, 0, 1] })), task: 'Push in the wrist pins', tip: 'Each one holds a piston to its rod', time: .32, snd: 'pushrod', move: (o, k) => push(o, k, .95) } },
    ...each('barrel', i => ({ name: 'Cylinder', task: i ? 'Another cylinder' : 'Put on the cylinder', first: 'cylinders', snd: 'barrel', take: 'iron', needs: ['pistons'], twin: 'barrel', rot: rot(i), ins: out(i, 2.6), slow: 1, detents: { at: [.45], snd: 'ring' }, tip: 'Over the piston, down to the case', ...(i ? {} : { rock: { axis: [0, 1, 0], d: [0, 1, 0], a: .22, travel: .5, n: 4, tick: 'ring', snd: 'barrel', task: 'Ease the rings into the bore', tip: 'Turn it left and right', view: { az: -20, el: 14, r: 4.4, t: [0, 3.4, 0] } } }), show: [.3, .4, 0], view: star })),
    ...each('head', i => ({ name: 'Cylinder head', task: i ? 'Another head' : 'Fit the head', first: 'heads', snd: 'head', take: 'iron', needs: N.map(k => 'barrel' + (k + 1)), twin: 'head', rot: rot(i), ins: out(i, 2.2), show: [.35, .5, 0], view: star, late: 1, bolts: [1, -1].map(s => { const [x, y] = axis(i), h = 4.1; return { p: at(x * h + y * s * .7, y * h - x * s * .7, s * .66), d: [x, y, 0], s: .62, look: 'hex', len: 2.15 }; }) })),
    ...each('rocker', i => ({ name: 'Rockers and pushrods', task: i ? 'More rockers' : 'Fit the rockers', first: 'rockers', snd: 'pushrod', needs: N.map(k => 'head' + (k + 1)), twin: 'rocker', rot: rot(i), ins: out(i, 2.2), show: [.25, .5, .1], view: star })),
    ...each('intake', i => ({ name: 'Intake pipe', task: i ? 'Another pipe' : 'Fit the pipe', first: 'intake pipes', snd: 'tube', take: 'brass', needs: N.map(k => 'rocker' + (k + 1)), twin: 'intake', rot: rot(i), ins: [0, 0, -2.4], show: [.1, 2.7, .2], view: rear })),
    hub: { name: 'Propeller hub', task: 'Fit the hub', first: 'hub', snd: 'pulley', take: 'iron', needs: ['nose', ...N.map(k => 'intake' + (k + 1))], ins: [0, 0, 2.6], show: [.3, .6, 0], view: { az: -28, el: 12, r: 5, t: [0, 0, 3.6] }, rock: { axis: [0, 0, 1], d: [0, 0, 1], a: .3, travel: .6, n: 4, tick: 'rail', snd: 'pulley', task: 'Work the hub onto the shaft', tip: 'Twist it left and right' } },
    prop: { name: 'Propeller', task: 'Fit the propeller', first: 'propeller', snd: 'prop', take: 'wood', heavy: 1, needs: ['hub'], ins: [0, 0, 2.6], rot: [0, 0, PITCH], show: [.2, .3, 1.2], view: { az: -24, el: 12, r: 8.4, t: [0, 0, 3] } },
    nut: { name: 'Spinner nut', task: 'Fit the nut', first: 'nut', snd: 'lid', needs: ['prop'], ins: [0, 0, 2], show: [.3, .7, 0], view: { az: -30, el: 14, r: 4.2, t: [0, 0, 5] }, twist: { d: [0, 0, 1], travel: .42, turns: 5, time: 2.4, task: 'Tighten the nut' } },
  },
  service: [
    { turn: { task: 'Turn the propeller over', tip: 'Two turns to clear oil from the lower cylinders', hub: at(0, 0, 3.62), dial: at(0, 0, 4.0), r: 3.6, reach: 7.6, turns: 2, hum: 'shaft', clicks: 10, view: face } },
    { tool: 'oil', time: .75, task: 'Oil the valves', tip: 'Press on the spring', view: { az: -26, el: 24, r: 4, t: [0, 6, 0] }, points: [-1, 1].map(s => ({ p: at(s * .43, 4.72, -.02), d: [0, 1, 0] })) },
  ],
  won: ['It fired up!', 'Firing order: 1, 3, 5, 2, 4'], wonTitle: 'It fired up!',
  start: { task: 'Flick the propeller', tip: 'Swipe the blade down fast', more: 'It’s catching, once more', flick: true, hub: at(0, 0, 3.62), dial: at(0, 0, 4.0), r: 7.7, dialR: 1.5, dir: 1, view: face },
};
LEVEL.order = LEVEL.trays.flat(); for (const [a, b] of [['case', 'crank'], ['idler', 'cam'], ['hub', 'prop']]) { const o = LEVEL.order; o.splice(o.indexOf(a), 1); o.splice(o.indexOf(b), 0, a); }

/* ---------- кинематика и работа ---------- */
class Sim {
  constructor(parts, bus) { this.p = parts; this.bus = bus; this.gas = .4; this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, ready: false, running: false, camOff: 0, fires: 0, kicks: 0, pops: 0, bar: 0, flash: 0 }); }
  stop() { this.running = false; this.fires = this.kicks = this.pops = 0; }
  run() { Object.assign(this, { ready: true, running: true, w: 13 }); }
  kick(d) { if (this.running || !this.ready) return; this.kicks += d >= 1 ? 1 : 0; this.w = Math.max(this.w, 9.5); this.pops = this.kicks > 2 ? 99 : this.kicks; }
  hand(d) { const c = this.th / (V72 * 2), k = c - Math.floor(c), near = k > .72 && k < .98; if (near) d *= .55; this.th += d; if (near && !this.tight) this.bus.sound('compress', .7, 1.25); this.tight = near; return d; }
  progress() { return this.bar; }
  // вспышки каждые 144°: 1-3-5-2-4
  spark(i) {
    if (this.running) { this.bang(i, .5); return; } if (!this.ready || this.w < 3 || this.pops <= 0) return;
    this.pops--; this.fires++; this.bang(i, .75); if (this.kicks > 2 && this.fires > 5) { this.running = true; this.bus.started(); } else this.w += this.kicks > 2 ? 3 : .8;
  }
  bang(i, v) { const [x, y] = axis(i), b = this.bus; b.sound('hit', v, 1.32 + i * .035); b.buzz(12); b.shake(this.running ? .28 : .6); b.smoke(this.running ? 1 : 2, at(x * 3.6 + y * 1.6, y * 3.6 - x * 1.6, -1.25), .5, .7); }
  step(dt) {
    this.bar += ((this.running ? 1 : this.kicks / 3) - this.bar) * Math.min(1, dt * 8); const n0 = Math.floor(this.th / V72);
    if (this.running) this.w += (7 + 15 * this.gas - this.w) * Math.min(1, dt * 1.6); else this.w -= Math.sign(this.w) * Math.min(Math.abs(this.w), (3.4 + Math.abs(this.w) * .3) * dt);
    this.th += this.w * dt; const n1 = Math.floor(this.th / V72); if (this.w > .5) for (let n = n0 + 1; n <= n1; n++) if (n % 2 === 0) this.spark(n % 5);
  }
  pose() {
    const o = this.p, th = this.th, s = solve(th), C4 = PI * 4;
    for (const k of ['crank', 'dowel', 'pinion', 'hub', 'nut']) if (o[k].placed) o[k].obj.rotation.z = th; if (o.prop.placed) o.prop.obj.rotation.z = PITCH + th;
    if (o.idler.placed) o.idler.obj.rotation.z = -th; if (o.cam.placed) o.cam.obj.rotation.z = -th / 4 + this.camOff;
    for (const k of ['retainer', 'pins']) if (o[k].placed) { o[k].obj.position.set(s.px * K, s.py * K, HOME[k][2]); o[k].obj.rotation.z = s.psi; }
    for (const i of N) {
      const r = o['rod' + (i + 1)], g = o.pistons.obj.userData.list[i], q = s.rods[i], [x, y] = axis(i), v = o['rocker' + (i + 1)];
      if (r.placed) { r.obj.position.set(x * q.s * K, y * q.s * K, 0); r.obj.userData.rod.rotation.z = q.a; }
      if (o.pistons.placed) g.position.set(x * q.s * K, y * q.s * K, 0);
      if (v.placed) { const c = (((th - [0, 6, 2, 8, 4][i] * V72) % C4) + C4) % C4, u = v.obj.userData; [c > PI * 1.95 && c < PI * 3.1 ? Math.sin((c / PI - 1.95) / 1.15 * PI) ** 2 : 0, c > PI * .85 && c < PI * 2.05 ? Math.sin((c / PI - .85) / 1.2 * PI) ** 2 : 0].forEach((l, k) => { const L = l * .1; u.arms[k].rotation.x = -L / .55; u.rods[k].position.y = L * K; u.springs[k].position.y = (4.6 - L * .9) * K; }); }
    }
  }
}

export const radial = {
  id: 'radial', short: 'Radial', name: 'Radial Engine', about: 'Five cylinders', price: 270, rate: 0,
  level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, glow: [0, 0, 0], xray: 'aluCase', body: { c: [0, 0, 0], w: 7.4, d: 5, low: 8.4 },
  sounds: 'rail case crank rodcap pushrod thin cap carb wheel camgear barrel ring head tube pulley prop lid screw twist shaft compress drop hit flip'.split(' '),
  controls: [{ label: 'Throttle', min: 0, max: 1, step: .02, value: .4, set: (s, v) => { s.gas = v; } }, { label: 'See-through body' }],
};
