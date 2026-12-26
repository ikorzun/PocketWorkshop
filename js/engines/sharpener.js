// Точилка с ручкой: два фрезерованных резца обкатываются вокруг карандаша, шестерёнки на них бегут по неподвижному венцу.
// Миллиметры: X — ось вращения (карандаш входит из −X, ручка на +X), Y вверх от столешницы, Z к зрителю. В чертежах деталей ноль — вершина конуса заточки.
import * as T from '../../vendor/three.js';
import { cyl, lathe, brick, box, ext, tube, hole, poly, rounded, spring, knurl, gearShape, Build } from '../kit.js';
import { caps, loadCaps, matcap, paint, inked, texture } from '../materials.js';
import { TILT, TAN, KINDS, ITEMS, CURLS, DUST, CARD, Stick, stuffLooks, makeCurls, makeCard } from './sharpener-stuff.js';

const PI = Math.PI, TAU = PI * 2, K = .052, V = (x, y, z) => new T.Vector3(x, y, z), XX = V(1, 0, 0), YY = V(0, 1, 0), ZZ = V(0, 0, 1);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, at = (x, y, z = 0) => [x * K, y * K, z * K], wrap = a => a - TAU * Math.round(a / TAU);
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- размеры ----------
   Ось резца наклонена на TILT и проходит в RC от стенки конуса; t — место на ней, ноль напротив вершины, плюс — к ручке.
   Шестерни конические: оси резца и ручки сходятся в точке OX, поэтому 12 зубьев резца чисто катятся по 26 зубьям венца */
const SIN = Math.sin(TILT), COS = Math.cos(TILT), SLAB = 18, AY = SLAB + 62, RC = 10, xOf = t => RC * SIN + t * COS, yOf = t => RC * COS - t * SIN, tOf = x => (x - RC * SIN) / COS;
const Z1 = 12, Z2 = 26, OX = RC * SIN + RC * COS / SIN * COS, TM = 6, L1 = RC * COS / SIN - TM, D1 = Math.atan(SIN / (Z2 / Z1 - COS)), RP1 = L1 * Math.tan(D1), MOD = 2 * RP1 / Z1, RP2 = MOD * Z2 / 2, XM = OX - L1 / Math.cos(D1) * Math.cos(D1 + TILT);
const ARM = 44, HUB = 13, DY = -16, HR = 16, HOLES = [6.3, 3.3, 5.7, 3, 4.5, 3.8, 5.1, 2.6], HA = i => i / 8 * TAU, OFF = -.76, EARS = [PI / 2 + PI / 3, PI / 2 + PI, PI / 2 - PI / 3], FEET = [[-20, 0], [36, 25], [36, -25]];
const ZY = [0, -PI / 2, 0], XZ = [PI / 2, 0, 0], FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif';

/* ---------- краски ---------- */
function looks(M) {
  if (M.redEna) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .57, .6], ...o }), ena = () => paint(0x1b6884, { bumpMap: M.red.bumpMap, bumpScale: .1, side: T.DoubleSide });
  stuffLooks(M);
  Object.assign(M, {
    redEna: ena(), redCap: ena(), chrS: met('polish', [.05, .02, 34], { tint: [1.04, 1.05, 1.08] }), satS: met('satin', [.14, .06, 32], { tint: [1.02, 1.02, 1.04] }), polish: matcap('polish', { shade: [.56, .57, .6] }),
    ringS: met('gilt', [.1, .04, 34], { tint: [1.16, 1.02, .78] }), bushS: met('brassSatin', [.16, .07, 30], { tint: [1.04, .96, .84] }), zinS: met('zinc', 0, { tint: [1.24, 1.16, 1.1] }), guiS: met('zinc', [.1, .04, 30], { tint: [1.34, 1.25, 1.18] }), shaS: met('ground', [.05, .02, 40]),
    cutS: met('steel', 0, { tint: [.86, .88, .96] }), edgS: matcap('polish', { tint: [1.16, 1.17, 1.2], shade: [.7, .7, .74] }), pinS: met('ground', [.05, .02, 40], { tint: [1.02, .98, .92] }), knoS: matcap('porcelain', { tint: [1.03, .97, .84], shade: [.62, .6, .58] }), rubS: matcap('rubber', { shade: [.6, .6, .6] }), sprS: matcap('polish', { shade: [.56, .57, .6] }),
    clrS: matcap('ground', { glass: true, color: 0xc4d6da, transparent: true, opacity: .34, depthWrite: false, side: T.DoubleSide }), woodSla: matcap('wood', { map: M.maple.map, color: 0xe6dccb, lacquer: true, shade: [.56, .5, .46] }),
    diaS: matcap('porcelain', { map: dialFace(), tint: [1.05, 1.03, .97], shade: [.68, .68, .72] }), inkS: inked(1024, 142, (g, w, h) => { g.font = `800 120px ${FACE}`; g.fillText('PENCILS ONLY', w / 2, h / 2 + 8, w - 40); }, [.2, .13, .07]),
  });
}
// лицо диска: номера у отверстий; у самого большого нацарапана морковка
const dialFace = () => texture(512, 512, (g, w) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); const s = w / 54; g.fillStyle = '#1c2b33'; g.strokeStyle = '#1c2b33'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 34px ${FACE}`;
  HOLES.forEach((r, i) => { const a = HA(i) + PI / 8, x = -Math.sin(a) * 21.6 * s, y = -Math.cos(a) * 21.6 * s; g.save(); g.translate(x, y); g.rotate(-a); if (i) g.fillText(String(9 - i), 0, 0); else { g.rotate(.7); g.fillStyle = '#c4590c'; g.beginPath(); g.moveTo(-8, -9); g.quadraticCurveTo(0, -14, 8, -9); g.quadraticCurveTo(6, 6, 0, 21); g.quadraticCurveTo(-6, 6, -8, -9); g.fill(); g.strokeStyle = '#2f6a2a'; g.lineWidth = 3.4; g.lineCap = 'round'; for (const d of [-6, 0, 6]) { g.beginPath(); g.moveTo(0, -11); g.lineTo(d, -23); g.stroke(); } } g.restore(); });
  g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 9 * s, 0, TAU); g.stroke();
}, { repeat: false });

/* ---------- кирпичики ---------- */
const group = (...a) => { const g = new T.Group(); g.add(...a); return g; }, holed = (s, ...h) => { s.holes.push(...h); return s; }, dHole = r => { const p = new T.Path(), a = .72; p.absarc(0, 0, r, PI / 2 + a, PI / 2 - a + TAU, false); p.closePath(); return p; };
// сдвинуть отверстия под наклонные оси резцов: пластина прямая, а ось идёт под углом
const slant = (g, y0, r) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const s = Math.sign(P.getY(i)); if (Math.hypot(P.getY(i) - s * y0, P.getX(i)) < r) P.setY(i, P.getY(i) + s * P.getZ(i) * TAN); } return g; };
// сечения по высоте → литая стойка: каждый слой — скруглённый прямоугольник { y, x, hx, hz, r }
function loft(S, n = 9) {
  const ring = s => { const o = []; for (const [sx, sz, k] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const a = (k + i / n) * PI / 2; o.push([s.x + sx * (s.hx - s.r) + Math.cos(a) * s.r, s.y, sz * (s.hz - s.r) + Math.sin(a) * s.r]); } return o; };
  const P = [], ix = [], m = (n + 1) * 4; for (const s of S) for (const p of ring(s)) P.push(...p); for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m; ix.push(a, a + m, b, b, a + m, b + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// контур приёмника: дуга вокруг оси, стенки вниз, дно со скруглениями; o — отступ внутрь
const TOP = 34, LOW = 50, CR = 15, outline = (o, C = T.Shape) => { const s = new C(), r = CR - o; s.absarc(0, 0, TOP - o, 0, PI, false); s.lineTo(-TOP + o, -LOW + CR); s.absarc(-TOP + CR, -LOW + CR, r, PI, PI * 1.5, false); s.lineTo(TOP - CR, -LOW + o); s.absarc(TOP - CR, -LOW + CR, r, -PI / 2, 0, false); s.closePath(); return s; };
function shellOf(prof) {      // оболочка по контуру: профиль [отступ, x]
  const P = [], ix = []; let m = 0; for (const [o, x] of prof) { const pts = outline(o).getSpacedPoints ? ringOf(o) : 0; m = pts.length; for (const [y, z] of pts) P.push(x, y, z); }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m; ix.push(a, b, a + m, b, b + m, a + m); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); return T.toCreasedNormals(g, .6);
}
const ringOf = o => { const p = [], arc = (cz, cy, r, a, b, n) => { for (let i = 0; i <= n; i++) { const q = mix(a, b, i / n); p.push([cy + Math.sin(q) * r, cz + Math.cos(q) * r]); } }; arc(0, 0, TOP - o, 0, PI, 40); arc(-TOP + CR, -LOW + CR, CR - o, PI, PI * 1.5, 10); arc(TOP - CR, -LOW + CR, CR - o, PI * 1.5, TAU, 10); return p; };      // [y, z]
// обвести несколько кругов [x, y, r] верёвкой
function hull(list) { const p = list.flatMap(([x, y, r]) => Array.from({ length: 48 }, (_, i) => [x + Math.cos(i / 48 * TAU) * r, y + Math.sin(i / 48 * TAU) * r])).sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = l => { const h = []; for (const q of l) { while (h.length > 1) { const [a, b] = h.slice(-2); if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) <= 0) h.pop(); else break; } h.push(q); } h.pop(); return h; }; return poly([...half(p), ...half(p.reverse())]); }
const flat = (M, w, h, mat, p, r = [0, 0, 0]) => { const o = new T.Mesh(new T.PlaneGeometry(w * K, h * K), M[mat]); o.position.set(...p.map(q => q * K)); o.rotation.set(...r); o.userData.noGhost = o.userData.ink = true; o.receiveShadow = true; return o; };

/* ---------- резец ----------
   18 косых кромок по цилиндру: узкая светлая ленточка, за ней впадина. На тонком конце шестерня */
const EDGES = 18, TWIST = 1.25;
function milled() {
  const [x0, x1] = [-28.2, -.25], n = 18, prof = [[0, RC], [.13, RC], [.2, RC - 1.7], [.46, RC - 1.5], [.78, RC - .55]], land = [], body = [], q = (j, i, k) => { const [f, r] = prof[k % 5], a = (i + f + (k === 5 ? 1 : 0)) / EDGES * TAU + TWIST * j / n; return [mix(x0, x1, j / n), Math.cos(a) * r, Math.sin(a) * r]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < EDGES; i++) for (let k = 0; k < 5; k++) { const a = q(j, i, k), b = q(j, i, k + 1), c = q(j + 1, i, k), d = q(j + 1, i, k + 1), nx = k === 4 ? [q(j, i, 5), q(j + 1, i, 5)] : [b, d]; (k ? body : land).push(...a, ...nx[0], ...c, ...nx[0], ...nx[1], ...c); }
  for (const j of [0, n]) for (let i = 0; i < EDGES; i++) for (let k = 0; k < 5; k++) { const a = q(j, i, k), b = q(j, i, k + 1), o = [a[0], 0, 0]; body.push(...(j ? [...o, ...a, ...b] : [...o, ...b, ...a])); }
  const g = p => { const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); o.computeVertexNormals(); return T.toCreasedNormals(o, .5); }; return [g(body), g(land)];
}
// шестерня резца: зубья сходятся к точке OX, то есть чуть уже к ручке
const pinion = () => { const g = ext(gearShape(Z1, MOD, PI / 2), 6, .15, 4); g.applyMatrix4(new T.Matrix4().makeRotationY(-PI / 2)); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const s = (L1 - P.getX(i)) / L1; P.setY(i, P.getY(i) * s); P.setZ(i, P.getZ(i) * s); } g.computeVertexNormals(); g.userData = {}; return T.toCreasedNormals(g, .5); };
function internal() {      // венец: зубья внутрь, три уха, выемка сверху
  const s = new T.Shape(), out = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU; let r = 21; if (Math.abs(wrap(a - PI / 2)) < .1) r = 19.2; for (const e of EARS) { const d = wrap(a - e), c = 25 * Math.cos(d), q = 16 - (25 * Math.sin(d)) ** 2; if (Math.abs(d) < .3 && q > 0) r = Math.max(r, c + Math.sqrt(q)); else if (Math.abs(d) < .34) r = Math.max(r, 21 + 1.4 * (.34 - Math.abs(d)) / .08); } out.push(new T.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
  s.setFromPoints(out); const p = [], st = TAU / Z2, ro = RP2 + MOD * 1.15, ri = RP2 - MOD * .95; for (let i = 0; i < Z2; i++) { const c = PI / 2 + (i + .5) * st; for (const [k, r] of [[-.36, ro], [-.17, ri], [.17, ri], [.36, ro]]) p.push(new T.Vector2(Math.cos(c + k * st) * r, Math.sin(c + k * st) * r)); }
  s.holes.push(new T.Path(p.reverse())); for (const a of EARS) s.holes.push(hole(Math.cos(a) * 25, Math.sin(a) * 25, 1.7)); const X0 = 5.5, X1 = HUB, g = ext(s, X1 - X0, .25, 3); g.applyMatrix4(new T.Matrix4().makeRotationY(-PI / 2)); g.translate((X0 + X1) / 2, 0, 0);
  const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), z = P.getZ(i), r = Math.hypot(y, z); if (r < 18) { const k = (OX - P.getX(i)) / (OX - XM); P.setY(i, y * k); P.setZ(i, z * k); } } g.computeVertexNormals(); return T.toCreasedNormals(g, .5);
}
const cutter = flip => M => {      // оболочка: наклон → вращение; обмотка вращения нужна работе
  const spin = B(), [body, land] = milled(); spin.add(body, 'cutS').add(land, 'edgS').add(tube(1.7, 5.4, -29, -27.6, 'x', 32, .3), 'satS').add(tube(1.7, 5.9, -.4, 3.2, 'x', 36, .2), 'satS').add(pinion(), 'satS', [TM, 0, 0]).add(tube(1.7, 4.4, 8.6, 10, 'x', 32, .3), 'satS').add(cyl(1.68, 1.68, 38, 'x', 20), 'dark', [-9.5, 0, 0]);
  const s = spin.done(M), t = new T.Group(); t.add(s); t.position.set(...at(xOf(0), yOf(0))); t.rotation.z = -TILT; const o = new T.Group(), h = new T.Group(); h.add(t); h.rotation.x = flip ? PI : 0; o.add(h); o.userData.spin = s; return o;
};

/* ---------- детали ---------- */
// половина клетки: клин между резцами, вогнутый под их цилиндры
const rail = s => { const p = [], up = z => 9.9 - Math.sqrt(Math.max(0, 10.6 ** 2 - z * z)); for (let i = 0; i <= 12; i++) { const z = mix(6.7, 10.12, i / 12); p.push([z, up(z)]); } const a0 = Math.atan2(up(10.12), 10.12); for (let i = 1; i <= 10; i++) { const a = a0 * (1 - i / 10); p.push([Math.cos(a) * 12.4, Math.sin(a) * 12.4]); } const all = [...p, ...p.slice(0, -1).reverse().map(([z, y]) => [z, -y])]; return holed(poly(all.map(([z, y]) => [z * s, y])), hole(10.2 * s, 0, 1.15)); };
const DOME = [[16, 36.6], [20, 35.4], [24, 32.6], [28, 28.4], [32, 22.6], [35, 16.6], [36.6, 12.6]];
const MAKE = {
  slab: M => { const q = B().add(ext(rounded(-46, -46, 66, 60, 9), 14, 2.6, 14), 'woodSla', [0, 11, 0], XZ); for (const [x, z] of [[-34, -34], [54, -34], [-34, 48], [54, 48]]) q.add(lathe([[0, 0], [5.4, 0], [6.2, .6], [6.2, 4.1], [0, 4.1]], 'y', 32), 'rubS', [x, 0, z]); for (const [x, z] of FEET) q.add(cyl(1.6, 1.6, .2, 'y', 20), 'dark', [x, SLAB + .02, z]);
    q.add(box(58, 8, .9, .4), 'ringS', [10, 11, 60.1]); for (const x of [-16, 36]) q.add(lathe([[1.3, 0], [1.2, .3], [.8, .5], [0, .55]], 'z', 20), 'satS', [x, 11, 60.5]).add(brick(2, .3, .1), 'dark', [x, 11, 61.02]); const o = q.done(M); o.add(flat(M, 46, 6.4, 'inkS', [10, 11, 60.58])); return o; },
  stand: M => {
    const q = B(), y0 = SLAB - AY, foot = () => holed(hull([[-20, 0, 15], [36, -25, 13], [36, 25, 13]]), ...FEET.map(([x, z]) => hole(x, z, 1.9)));
    q.add(ext(foot(), 5, 1.4, 20), 'redEna', [0, y0 + 2.5, 0], XZ); for (const [x, z] of FEET) q.add(tube(1.9, 5.6, y0 + 4.4, y0 + 5.7, 'y', 36, .4), 'redEna', [x, 0, z]);
    const S = []; for (let i = 0; i <= 26; i++) { const k = i / 26, y = mix(y0 + 4.6, -20, k), f = (1 - k) ** 3.2; S.push({ y, x: 23 - 11 * f, hx: 8.5 + 16 * f, hz: 15 + 9 * f + 3 * k, r: 6.5 + 5 * f }); } q.add(loft(S), 'redEna');
    q.add(lathe([[7.5, 41.4], [7.5, 19.2], [14.4, 19.2], [14.6, 19], [14.6, 13.3], [14.9, HUB], [31.4, HUB], [34, HUB - .1], [34.2, 12.8], [34.2, 9.4], [34.6, 9], [36.6, 9], [37, 9.4], [37, 14.6], ...DOME.map(([x, r]) => [r, x]), [12.2, 37.4], [12, 38], [12, 41], [11.4, 41.8], [7.9, 41.8], [7.5, 41.4]], 'x', 96), 'redEna');
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + PI / 2, s = new T.Shape(), w = .72; s.absarc(0, 0, 34.4, a - w, a + w, false); s.absarc(0, 0, 32.3, a + w, a - w, true); s.closePath(); q.add(ext(s, 1.4, .2, 24), 'redEna', [9.8, 0, 0], ZY); }
    q.add(box(1.6, 2.6, 3.2, .3), 'redEna', [HUB - .3, 21.4, 0]).add(cyl(1, 1, .3, 'x', 20), 'mark', [8.98, 35.6, 0]); for (const a of EARS) q.add(cyl(1.5, 1.5, .2, 'x', 20), 'dark', [HUB - .02, Math.sin(a) * 25, Math.cos(a) * 25]);
    return q.done(M);
  },
  bush: M => B().add(lathe([[5.1, 43], [5.1, 17.95], [5.4, 17.8], [10.2, 17.8], [10.5, 18.1], [10.5, 19.1], [7.46, 19.2], [7.44, 42.6], [7, 43.2], [5.3, 43.2], [5.1, 43]], 'x', 56), 'bushS').done(M),
  ring: M => { const o = group(B().add(internal(), 'ringS').done(M)); o.userData.in = o.children[0]; return o; },
  carrier: M => {
    const q = B(), xm = 15.75, yh = yOf(tOf(xm)); q.add(slant(ext(holed(new T.Shape().absarc(0, 0, 12.4, 0, TAU, false), hole(0, yh, 1.66), hole(0, -yh, 1.66)), 3.5, .5, 40), yh, 2.6), 'zinS', [xm, 0, 0], ZY); for (const s of [1, -1]) q.add(ext(rail(s), 42.4, .4, 6), 'zinS', [-6.8, 0, 0], ZY).add(cyl(1.1, 1.1, .2, 'x', 18), 'dark', [-27, 0, s * 10.2]);
    q.add(lathe([[0, 17.3], [6.6, 17.3], [6.6, 17.6], [5.04, 17.9], [5.04, 44.2], [4.7, 44.6], [0, 44.6]], 'x', 48), 'shaS'); { const s = new T.Shape(), a = .72; s.absarc(0, 0, 4.24, PI / 2 + a, PI / 2 - a + TAU, false); s.closePath(); q.add(ext(s, 7.4, .3, 28), 'shaS', [48.1, 0, 0], ZY); }
    { const p = [[0, 51.6]]; for (let i = 0; i < 9; i++) p.push([3.3, 51.7 + i * .8], [2.8, 52.1 + i * .8]); p.push([2.6, 58.6], [0, 58.6]); q.add(lathe(p, 'x', 28), 'shaS'); } return q.done(M);
  },
  cutA: cutter(false), cutB: cutter(true),
  guide: M => {
    const xm = -30, yh = yOf(tOf(xm)), s = new T.Shape(), c = [[0, 0, 13.8], [0, 16.6, 5.2]], a = Math.acos((c[0][2] - c[1][2]) / 16.6); s.absarc(0, 16.6, 5.2, PI / 2 - a, PI / 2 + a, false); s.absarc(0, 0, 13.8, PI / 2 + a, PI * 1.5 - a, false); s.absarc(0, -16.6, 5.2, PI * 1.5 - a, PI * 1.5 + a, false); s.absarc(0, 0, 13.8, -PI / 2 + a, PI / 2 - a, false); s.closePath();
    const q = B().add(slant(ext(holed(s, hole(0, 0, 8.3), hole(0, yh, 1.7), hole(0, -yh, 1.7), hole(10.2, 0, 1.3), hole(-10.2, 0, 1.3)), 4, .5, 40), yh, 2.7), 'guiS', [xm, 0, 0], ZY).add(lathe([[6.5, -30.2], [8.4, -30.2], [8.4, -28.1], [6.7, -28.1], [6.5, -28.4], [6.5, -30.2]], 'x', 48), 'guiS'); return q.done(M);
  },
  pins: M => { const o = new T.Group(); o.userData.list = [0, 1].map(i => { const g = B().add(lathe([[0, -35.3], [1.6, -35.3], [2.5, -34.7], [2.5, -33.5], [1.6, -33.4], [1.6, 14.7], [1.1, 15.3], [0, 15.3]], 'x', 28), 'pinS', at(0, 0)).done(M), t = new T.Group(), h = new T.Group(); t.add(g); t.position.set(...at(xOf(0), yOf(0))); t.rotation.z = -TILT; h.add(t); h.rotation.x = i * PI; o.add(h); return h; }); return o; },
  crank: M => {
    const q = B(), P = [], ix = [], n = 30, m = 16, yy = u => mix(6, ARM, u), xx = u => 48.4 + 11.4 * ease((u - .12) / .6); for (let i = 0; i <= n; i++) { const u = i / n, d = .01, tx = xx(u + d) - xx(u - d), ty = yy(u + d) - yy(u - d), l = Math.hypot(tx, ty), w = mix(6, 4.6, u); for (let j = 0; j < m; j++) { const a = j / m * TAU, c = Math.cos(a), s = Math.sin(a), e = .5, z = Math.sign(c) * Math.abs(c) ** e * w, h = Math.sign(s) * Math.abs(s) ** e * 1.9; P.push(xx(u) + ty / l * h, yy(u) - tx / l * h, z); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; ix.push(a, a + m, b, b, a + m, b + m); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix.reverse()); g.computeVertexNormals(); const e = new T.Shape().absarc(0, 0, 9.4, 0, TAU, false); q.add(g, 'chrS').add(ext(holed(e, dHole(4.34)), 6.6, .8, 40), 'chrS', [48, 0, 0], ZY).add(tube(1.7, 6.6, 57.6, 62, 'x', 44, .7), 'chrS', [0, ARM, 0]); return q.done(M);
  },
  nut: M => { const hx = new T.Shape(); for (let i = 0; i < 6; i++) hx[i ? 'lineTo' : 'moveTo'](Math.cos(i * PI / 3) * 7.2, Math.sin(i * PI / 3) * 7.2); hx.closePath(); return B().add(ext(holed(hx, hole(0, 0, 3.3)), 4.4, .5, 4), 'chrS', [53.7, 0, 0], ZY).add(lathe([[3.2, 55.6], [6, 55.7], [5.7, 57.6], [4.4, 59.6], [2.4, 60.8], [0, 61.2], [0, 60], [2, 59.6], [3.3, 58.4], [3.3, 55.6]], 'x', 40), 'chrS').add(tube(3.4, 6.9, 51.35, 51.6, 'x', 36, .1), 'chrS').done(M); },
  knob: M => B().add(lathe([[1.5, 0], [4.6, 0], [5, .5], [4.6, 3], [5.4, 7], [8, 13], [9.3, 18.4], [9, 23], [7, 26.4], [4.6, 27.6], [4.4, 27], [1.5, 27], [1.5, 0]], 'x', 56), 'knoS').done(M),
  drum: M => {
    const o = new T.Group(), g = new T.Group(), q = B(); q.add(shellOf([[2, 8.4], [.4, 8.4], [0, 8], [0, -37.6]]), 'clrS').add(ext(holed(outline(1), hole(0, 0, 31)), 1.6, .2, 40), 'clrS', [7.7, 0, 0], [0, PI / 2, 0]);
    q.add(shellOf([[2.4, -34.6], [-.6, -34.6], [-.9, -35], [-.9, -38.6], [0, -40.9], [1.6, -42.4], [3.6, -43], [5, -43]]), 'redCap').add(ext(holed(outline(4.4), hole(0, 0, 6.4)), 3, .1, 40), 'redCap', [-41.45, 0, 0], [0, PI / 2, 0]).add(tube(6.4, 7.8, -42.8, -30.7, 'x', 48, .3), 'redCap').add(tube(2.2, 5.6, -44.5, -42.9, 'x', 32, .3), 'chrS', [0, DY, 0]).add(cyl(2.3, 2.3, .3, 'x', 20), 'dark', [-43.9, DY, 0]);
    q.add(tube(30.8, 32, 7, 12.6, 'x', 96, .3), 'chrS'); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + PI / 2, s = new T.Shape(), w = .24; s.absarc(0, 0, 33.7, a - w, a + w, false); s.absarc(0, 0, 31.6, a + w, a - w, true); s.closePath(); q.add(ext(s, 1.5, .2, 12), 'chrS', [11.6, 0, 0], ZY); } q.add(cyl(1, 1, .3, 'x', 20), 'mark', [6.4, 32.6, 0], [0, 0, 0]); g.add(q.done(M)); o.add(g); o.userData.in = g; o.userData.mark = at(6.2, 32.6); return o;
  },
  dial: M => {
    const o = new T.Group(), g = new T.Group(), s = holed(new T.Shape().absarc(0, 0, 26.4, 0, TAU, false), hole(0, 0, 2.6), ...HOLES.map((r, i) => hole(-Math.sin(HA(i)) * HR, Math.cos(HA(i)) * HR, r))), e = ext(s, 2, .4, 48), uv = e.attributes.uv; { const P = e.attributes.position; for (let i = 0; i < P.count; i++) uv.setXY(i, .5 + P.getX(i) / 54, .5 + P.getY(i) / 54); }
    const q = B().add(e, 'diaS', [-45.6, 0, 0], ZY).add(knurl(26.7, -46.3, -44.9, 90, 1, .5, 'x'), 'satS'); g.add(q.done(M)); g.position.y = DY * K; o.add(g); o.userData.in = g; o.userData.mark = [-46.7 * K, (DY + HR) * K, 0]; return o;
  },
  coil: M => { const o = new T.Group(), c = B().add(spring(3.6, 5, 4.5, .5), 'sprS', [0, 0, 0]).done(M); c.position.set(...at(-51.8, 0)); o.add(c); o.userData.in = c; return o; },
  screw: M => { const p = [[0, -43.4], [1.8, -43.4]]; for (let i = 0; i < 4; i++) p.push([2.1, -43.8 - i * .8], [1.8, -44.2 - i * .8]); p.push([2, -47], [2, -51.6], [4.6, -51.6], [4.8, -51.8], [4.8, -52.4]); return B().add(lathe([...p, [0, -52.4]], 'x', 32), 'chrS').add(lathe([[6.6, -52.4], [6.9, -52.7], [6.9, -53.2]], 'x', 40), 'chrS').add(knurl(7.1, -57, -53, 34, 3, .6, 'x'), 'chrS').add(lathe([[0, -52.4], [6.6, -52.4], [6.6, -57.4], [5.8, -58.2], [0, -58.2]], 'x', 40), 'chrS').add(brick(.3, 9.6, 1.3), 'dark', [-58.16, 0, 0]).done(M); },
  pencil: M => { const o = new T.Group(), sticks = o.userData.sticks = KINDS.map((k, i) => { const s = new Stick(i, M, K), h = group(s.g); if (i === 2) s.g.rotation.y = PI; h.visible = !i; if (i) h.traverse(m => { m.userData.noBox = m.userData.noGhost = true; }); o.add(h); s.h = h; return s; }), fx = o.userData.fx = makeCurls(M, K), card = o.userData.card = makeCard(K); sticks[0].h.position.x = -(KINDS[0].L + KINDS[0].big / TAN) * K; o.add(fx.g, card.mesh); return o; },
};
const HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, at(0, AY)])); HOME.slab = [0, 0, 0]; HOME.knob = at(62.1, AY + ARM); HOME.coil = HOME.screw = at(0, AY + DY);

/* ---------- порядок сборки ---------- */
const v = (az, el, w, x = 0, y = 0, z = 0, h = 1) => ({ az, el, r: w * K, h, t: at(x, y, z) }), U = [0, 1, 0], XN = [-1, 0, 0], XP = [1, 0, 0];
const FRONT = v(38, 14, 62, -6, AY, 0, 1), REAR = v(-46, 16, 66, 50, AY + 8, 0, 1.1), AXA = [-COS, SIN, 0], AXB = [-COS, -SIN, 0];
const cut = (id, need, name, task, tip, d) => ({ name, task, tip, first: 'cutter', snd: 'shcutter', take: 'steel', needs: [need], ins: d.map(q => q * 2.7), rail: 2.7, slow: 1, show: [.3, .7, .2], view: v(d[1] > 0 ? 34 : 34, d[1] > 0 ? 24 : 2, 62, -10, AY, 0, 1), rock: { axis: d.map(q => -q), d, a: .16, travel: .26, n: 3, tick: 'tooth', snd: 'mesh', hub: at(-14, AY + Math.sign(d[1]) * yOf(-16)), task: 'Turn it until the teeth meet' } });
const LEVEL = {
  overview: v(34, 14, 104, -12, 66, 0, 1.08), title: v(34, 14, 104, -12, 66, 0, 1.08), play: v(30, 13, 104, -8, 72, 0, 1), idle: 'Two cutters circle the pencil', wonTitle: 'It sharpens!', wonWait: 3.6, won: ['What a point!', 'Now sharpen something odd'], service: [],
  trays: [['slab', 'stand', 'bush'], ['ring', 'carrier', 'cutA', 'cutB'], ['guide', 'pins', 'crank'], ['nut', 'knob', 'drum'], ['dial', 'coil', 'screw', 'pencil']],
  start: { touch: true, task: 'Turn the crank', tip: 'Circle your finger until it is sharp', view: v(28, 13, 112, -10, 74, 0, .9), hub: at(76, AY), axis: XP, dial: at(76, AY), r: ARM * K },
  parts: {
    slab: { name: 'Table top', task: 'Lay down a piece of table', tip: 'Every classroom had one by the door', first: 'table top', snd: 'woodbase', take: 'wood', heavy: true, needs: [], ins: [0, 1.6, 0], show: [.5, .5, 0], view: v(34, 28, 88, 8, 12, 4, .9) },
    stand: { name: 'Cast stand', task: 'Stand the casting on the table', tip: 'The round cup will hold the gears', first: 'stand', snd: 'iron', take: 'iron', heavy: true, needs: ['slab'], ins: [0, 2.2, 0], show: [.2, .7, 0], view: v(34, 26, 82, 8, 50, 0, 1), bolts: FEET.map(([x, z], i) => ({ p: at(x, SLAB + 5.7, z), d: U, look: 'slim', s: .74, len: 12 * K / .74, view: i ? v(-52, 40, 56, 30, 24, 0, .9) : v(40, 36, 56, -10, 24, 0, .9) })) },
    bush: { name: 'Bearing sleeve', task: 'Slide in the bearing sleeve', tip: 'The crank shaft will turn inside it', first: 'bearing sleeve', snd: 'tube', take: 'brass', needs: ['stand'], ins: [-2.2, 0, 0], show: [.2, .9, 0], view: FRONT, tap: { d: XN, travel: .5, points: [at(17.8, AY)], size: .44, task: 'Tap the sleeve into the stand', snd: 'tap', end: 'wtight', view: v(44, 16, 52, 4, AY, 0, 1) } },
    ring: { name: 'Ring gear', task: 'Set the ring gear into the cup', tip: 'Its teeth point inward and never move', first: 'ring gear', snd: 'brass', take: 'brass', needs: ['bush'], ins: [-1.8, 0, 0], show: [.1, 1.1, 0], view: FRONT, align: { axis: XN, off: -.62, key: 'camOff', hub: at(6, AY), reach: 2, guide: [0, 0, 1.15], teeth: 26, tick: 'tooth', snd: 'cap', task: 'Turn the notch up to the key', view: v(52, 12, 48, 6, AY, 0, 1), marks: [['ring', at(5.4, 19.6)], ['stand', at(11.7, 23.4)]] }, bolts: EARS.map(a => ({ p: at(5.5, AY + Math.sin(a) * 25, Math.cos(a) * 25), d: XN, look: 'slot', s: .66, len: .9, view: v(52, 12, 52, 4, AY, 0, 1) })) },
    carrier: { name: 'Cutter cage', task: 'Slide the cage through the sleeve', tip: 'The crank turns this whole cage', first: 'cutter cage', snd: 'shaft', take: 'steel', needs: ['ring'], ins: [-3.4, 0, 0], rail: 3.4, slow: 1, show: [.2, .8, 0], view: v(36, 14, 76, -14, AY, 0, .95) },
    cutA: cut('cutA', 'carrier', 'First cutter', 'Lay in the first cutter', 'Eighteen slanted blades on one roller', AXA),
    cutB: cut('cutB', 'cutA', 'Second cutter', 'Slide in the second cutter', 'It leans the other way, a cone between', AXB),
    guide: { name: 'Front plate', task: 'Close the cage with the plate', tip: 'The pencil goes in through the middle', first: 'front plate', snd: 'thin', take: 'steel', needs: ['cutB'], ins: [-1.7, 0, 0], show: [.1, 1, 0], view: FRONT, bolts: [1, -1].map(s => ({ p: at(-32, AY, s * 10.2), d: XN, look: 'slot', s: .5, len: 1, view: v(46, 12, 46, -20, AY, 0, 1) })) },
    pins: { name: 'Two steel pins', task: 'Slide a pin through each cutter', tip: 'The cutters spin on these', first: 'pins', snd: 'rail', take: 'thin', needs: ['guide'], ins: [-3, 0, 0], show: [.2, .8, 0], view: v(40, 12, 76, -28, AY, 0, .95), each: o => o.userData.list.map((h, i) => ({ o: h, d: i ? AXB : AXA, len: 2.9 })), fit: o => push(o, [0, 0]), fitted: o => push(o, [1, 1]), press: { points: [1, -1].map(s => ({ p: at(xOf(-35.3), AY + s * yOf(-35.3)), d: s > 0 ? AXA : AXB })), task: 'Press both pins home', time: .5, snd: 'shcutter', view: v(42, 12, 54, -20, AY, 0, 1), move: (o, k) => push(o, k) } },
    crank: { name: 'Crank arm', task: 'Fit the crank on the shaft', tip: 'Flat side to flat side, it cannot slip', first: 'crank', snd: 'steel', take: 'steel', needs: ['carrier'], ins: [1.9, 0, 0], show: [.2, -.8, 0], view: REAR },
    nut: { name: 'Cap nut', task: 'Put the nut on the thread', first: 'cap nut', snd: 'ring', take: 'thin', needs: ['crank'], ins: [1.5, 0, 0], show: [.3, -.8, 0], view: v(-46, 14, 50, 52, AY + 6, 0, 1), twist: { d: XP, travel: .36, turns: 4, task: 'Screw the cap nut on' } },
    knob: { name: 'Handle', task: 'Set the handle on the crank', tip: 'It turns in your hand, so no blisters', first: 'handle', snd: 'ckey', take: 'wood', needs: ['nut'], ins: [1.6, 0, 0], show: [.2, -.8, 0], view: v(-46, 12, 62, 62, AY + 22, 0, 1.1), bolts: [{ p: at(89.2, AY + ARM, 0), d: XP, look: 'slim', s: .62, len: 31.6 * K / .62, host: P => P.crank.obj }], turn: { task: 'Turn the crank twice', tip: 'The cutters roll round like planets', hub: at(62, AY), dial: at(64, AY), axis: XP, dir: 1, r: ARM * K, reach: 3.4, turns: 2, clicks: 26, tick: 'tooth', end: 'mesh', view: v(38, 14, 100, 14, AY - 4, 0, .95) } },
    drum: { name: 'Shavings drum', task: 'Slide the clear drum over', tip: 'Clear, so you see when it is full', first: 'drum', snd: 'cshell', take: 'zclose', heavy: true, needs: ['pins', 'knob'], ins: [-3.2, 0, 0], rail: 3.2, slow: 1, show: [.2, .7, 0], view: v(38, 14, 84, -22, AY - 6, 0, 1), fit: o => { o.userData.in.rotation.x = OFF; }, fitted: o => { o.userData.in.rotation.x = OFF; }, align: { axis: XP, off: OFF, key: 'drumOff', hub: at(-18, AY), reach: 3, guide: [0, 0, 1.5], teeth: 26, tick: 'wtick', snd: 'shdrum', win: .06, task: 'Turn the drum until it locks', tip: 'Until the two dots meet', view: v(30, 20, 78, -14, AY - 6, 0, 1), marks: [['drum'], ['stand', at(8.7, 35.6)]] } },
    dial: { name: 'Size disk', task: 'Hang the disk on the drum', tip: 'Eight holes, from thin to carrot', first: 'size disk', snd: 'thin', take: 'thin', needs: ['drum'], ins: [-1.6, 0, 0], show: [.1, 1, 0], view: v(46, 12, 66, -40, AY - 10, 0, 1) },
    coil: { name: 'Small spring', task: 'Slip on the small spring', first: 'spring', snd: 'ring', take: 'ring', needs: ['dial'], ins: [-1.2, 0, 0], show: [.3, .7, 0], view: v(48, 12, 44, -46, AY - 14, 0, 1) },
    screw: { name: 'Thumb screw', task: 'Put the thumb screw in', tip: 'It holds the disk, but not too tight', first: 'thumb screw', snd: 'ring', take: 'thin', needs: ['coil'], ins: [-1.4, 0, 0], show: [.2, .7, 0], view: v(48, 12, 44, -48, AY - 14, 0, 1), twist: { d: XN, travel: .34, turns: 4, task: 'Tighten the thumb screw' }, align: { axis: XN, off: 1.4, key: 'dialOff', hub: at(-47, AY + DY), reach: 2, guide: [0, 0, 1.55], teeth: 24, tick: 'wtick', snd: 'cap', task: 'Turn the disk to hole 5', tip: 'It fits a common pencil', view: v(58, 10, 56, -46, AY - 10, 0, 1), marks: [['dial'], ['drum', at(-43.2, 0)]] } },
    pencil: { name: 'Blunt pencil', task: 'Push in a new pencil', tip: 'Six sides, so the paint edge comes out wavy', first: 'pencil', snd: 'shin', take: 'wood', needs: ['screw'], ins: [-1.9, 0, 0], rail: 1.9, slow: 1, show: [.2, .5, 0], view: v(34, 13, 110, -46, AY - 6, 0, .9) },
  },
};
LEVEL.order = LEVEL.trays.flat();
const push = (o, k) => o.userData.list.forEach((h, i) => { h.children[0].children[0].position.x = -(1 - k[i]) * 6 * K; });

/* ---------- работа ----------
   Где заготовка: 'hole' — в точилке, 'rest' — лежит на столе перед ней, 'card' — висит над карточкой, пишет. Между ними она летит */
const VIEWS = { hole: { ...LEVEL.play }, card: v(7, 52, 88, 10, 14, 93, 1.08), dump: v(26, 22, 126, 0, 44, 44, 1) };
const RATE = 3.6, FULL = 90, TIP = { sharp: .35, blunt: .92 };      // миллиметров за оборот; сколько завитков влезает
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.st = KINDS.map(() => ({})); this.bits = []; this.dust = []; this.reset(); }
  reset() {
    this.ring();
    this.view('hole', true);
    Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, demo: false, first: false, camOff: 0, dialOff: 0, dl: 0, armed: true, item: 0, end: 0, goal: 1, u: 1, penK: 0, cardOn: false, swap: null, flip: null, pen: null, drag: null, held: false, bend: 0, dialGoal: HA(4), dialA: HA(4), dialN: null, uWas: 1, grip: null, held2: false, clock: 0, msg: null, drum: null, out: 0, cardK: 0, spinV: 0, load: 0, drew: 0, drew0: 0, cuts: 0, nexted: 0, dumped: 0, carrots: 0, snaps: 0, ink: 0, wait: 0, auto: 0, chips: 0, lastTh: 0 });
    KINDS.forEach((k, i) => this.fresh(i)); this.bits.length = this.dust.length = 0; this.heap = new Float32Array(72); for (const n of ['shcrank', 'shempty', 'shcarrot', 'shdraw']) this.b.loop(n, 0);
  }
  fresh(i) { const k = KINDS[i], p = i === 3 ? 9 : i === 4 ? 10 : k.big / TAN; Object.assign(this.st[i], { F: k.L, A: k.L + p, goal: k.L, dome: i === 3 || i === 5 ? 1 : 0, wear: 0, bitten: false }); if (i === 5) this.st[i].goal = k.L - 4; }
  // ракурс работы меняем на месте: в большом окне игра сама ставит по центру только то, что собрано, а карточка — не деталь
  view(n, quiet) { Object.assign(LEVEL.play, VIEWS[n]); if (!quiet) this.b.look(true); }
  get kind() { const l = ITEMS[this.item].kinds; return l[this.end % l.length]; }
  get s() { return this.st[this.kind]; }
  get blunt() { return clamp((this.s.A - this.s.F) * TAN / Math.max(1.1, KINDS[this.kind].rl), 0, 9); }      // радиус площадки на конце в долях грифеля
  get sharp() { return this.s.A - this.s.F < .05; }
  get stub() { return this.s.F < KINDS[this.kind].stub; }
  set drumOff(x) { if (!this.armed) { if (Math.abs(x - OFF) < 1e-3) this.armed = true; return; } this.dl = x; }
  get drumOff() { return this.dl; }
  unlock() { this.armed = false; this.dl = OFF; }
  stop() { this.ring(); this.running = this.demo = false; this.hush(); }
  hush() { for (const n of ['shcrank', 'shempty', 'shcarrot', 'shdraw']) this.b.loop(n, 0); }
  run() { this.ring(true); this.running = this.demo = true; this.goal = this.u = 1; const s = this.st[0]; s.F = 96; s.A = s.F + .02; s.goal = s.F - 5; this.wait = 2.6; this.th = .35; for (let i = 0; i < 30; i++) this.curl(true); }
  enter() { this.ring(); this.view('hole', true); if (this.demo) { this.goal = this.u = 1; this.fresh(0); const s = this.s; s.A = s.F + 7; s.goal = s.F - 2.4; } this.running = true; this.demo = this.first = false; this.w = 0; this.auto = 0; }
  say(t, left = 3.6) { this.msg = { t, left }; }
  hand(d) { this.turnBy(d); return d; }
  progress() { const s = this.s, k = KINDS[this.kind]; return clamp(1 - (s.A - s.F) * TAN / k.big, 0, 1); }
  aim() { return at(76, AY + Math.cos(this.th) * ARM, Math.sin(this.th) * ARM); }
  kick() { this.auto = .75; }

  /* ----- резание ----- */
  turnBy(d) {
    this.th += d; const s = this.s, live = this.p.pencil.placed && !this.p.pencil.loose; if (!live || !this.goal || this.u < 1) return;
    const step = Math.min(Math.max(0, s.A - s.goal - .02), Math.abs(d) / TAU * (s.A - s.F > 5 ? RATE * 1.7 : RATE)); if (step > 1e-4) { s.A -= step; s.F = Math.min(s.F, s.A - .02); s.wear = 0; s.dome *= .9; if (s.A - s.goal < .03) { s.dome = 0; this.done(); } }
    if (step > 1e-4) { this.cut = true; this.chips += step * 1.5; while (this.chips > 1) { this.chips--; this.curl(); } if (KINDS[this.kind].rl && this.kind !== 5 && (s.A - s.F) * TAN < 2 && Math.random() < .7) this.speck(); }
  }
  done() {
    this.cuts++; this.b.sound('cap', .35, 1.5); this.b.buzz(20); if (this.kind === 5) this.carrots++; if (this.ready && !this.running) { this.running = this.first = true; this.b.started(); }
    if (!this.demo) this.say(['Sharp. Pull the pencil out', 'Red end sharp. Pull it out', 'Blue end sharp. Pull it out', 'Sharp crayon. A rare sight', 'Sharp chopstick. Careful now', 'A very sharp carrot'][this.kind], 6);
  }
  get load01() { let n = 0; for (const b of this.bits) if (b.mode === 'rest' || b.mode === 'fall') n++; return n / FULL; }
  get full() { return this.load01 >= 1; }
  curl(now) {
    if (this.bits.length >= CURLS) return; const r = Math.random, a = r() * TAU, b = { kind: this.kind, x: -4 - r() * 18, y: Math.cos(a) * 12, z: Math.sin(a) * 12, vx: (r() - .7) * 40, vy: 20 + r() * 50, vz: (r() - .5) * 90, q: new T.Quaternion().setFromEuler(new T.Euler(r() * 6, r() * 6, r() * 6)), ax: V(r() - .5, r() - .5, r() - .5).normalize(), sp: 4 + r() * 8, s: (.62 + r() * .55) * (this.kind === 5 ? 1.25 : 1), mode: 'fall', t: 0 };
    if (now) { b.x = -33 + r() * 38; b.z = (r() - .5) * 54; this.land(b); } this.bits.push(b);
  }
  speck() { if (this.dust.length >= DUST) this.dust.shift(); const r = Math.random; this.dust.push({ x: -3 - r() * 8, y: -6, z: (r() - .5) * 12, vy: 0, fy: -LOW + 3 + r() * 1.5, s: .5 + r() * .8, a: r() * 6 }); }
  floor(z) { const e = Math.abs(z) - (TOP - CR); return -LOW + 2.4 + (e > 0 ? CR - Math.sqrt(Math.max(0, CR * CR - e * e)) : 0); }
  // куча растёт по клеткам: завиток скатывается в самую низкую соседнюю
  land(b) {
    const cx = x => clamp(Math.floor((x + 36) / 7.2), 0, 5), cz = z => clamp(Math.floor((z + 30) / 5), 0, 11), h = this.heap; let i = cx(b.x), j = cz(b.z); for (let n = 0; n < 4; n++) { let best = this.floor((j + .5) * 5 - 30) + h[i * 12 + j], bi = i, bj = j; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + di, J = j + dj; if (I < 0 || I > 5 || J < 0 || J > 11) continue; const y = this.floor((J + .5) * 5 - 30) + h[I * 12 + J]; if (y < best - .5) { best = y; bi = I; bj = J; } } if (bi === i && bj === j) break; i = bi; j = bj; }
    b.x = clamp((i + .5) * 7.2 - 36 + (Math.random() - .5) * 5, -33, 4); b.z = clamp((j + .5) * 5 - 30 + (Math.random() - .5) * 4, -29, 29); b.y = this.floor(b.z) + h[i * 12 + j] + 2.2 * b.s; h[i * 12 + j] += 2.6 * b.s * b.s; b.mode = 'rest';
  }

  /* ----- что куда ----- */
  toggle() { if (this.drum || this.swap) return; this.goal = this.goal ? 0 : 1; this.move(); }
  move() { this.msg = null; if (this.goal) { if (this.stub) { this.goal = 0; return this.say('Too short to hold. Press Next', 4); } if (this.twin && this.u < .2) this.end = this.st[1].A - this.st[1].F >= this.st[2].A - this.st[2].F ? 0 : 1; { const s = this.s, b = s.A - s.F; if (b > .05) s.goal = Math.min(s.goal, b > 14 ? s.F : s.F - 2.4); } this.cardOn = false; this.view('hole'); } else if (this.u > .9) { this.out++; this.b.sound('shin', .5, 1.25); } }
  get twin() { return ITEMS[this.item].kinds.length > 1; }
  next() { if (this.drum || this.swap) return; this.nexted++; this.swap = { t: 0, x0: this.u }; this.goal = 0; this.pen = null; this.b.sound('spaper', .35, 1.3); }
  arrive() { this.item = (this.item + 1) % ITEMS.length; this.end = 0; for (const i of ITEMS[this.item].kinds) if (this.st[i].F < KINDS[i].L - 1) this.fresh(i); this.u = this.penK = 0; this.cardOn = false; this.dialGoal = HA(KINDS[this.kind].hole); this.view('hole'); this.say(['A new yellow pencil', 'Red on one end, blue on the other', 'A crayon. Wax, and it smells right', 'A chopstick. It had soy sauce on it', 'A carrot. The sign says pencils only'][this.item], 4); }
  dump() { if (this.drum || this.swap) return; if (this.bits.filter(b => b.mode === 'rest').length < 4) return this.say('Almost empty. Sharpen something', 3); this.goal = 0; this.cardOn = false; this.drum = { t: this.u > .5 ? -.7 : 0 }; this.pen = null; this.view('dump'); this.dumped++; }

  /* ----- рисование ----- */
  tipR() { const k = KINDS[this.kind]; return k.rl || (this.kind === 3 ? 2 : this.kind === 5 ? 2.6 : 1.3); }
  wearBy(l) { const s = this.s, k = KINDS[this.kind], r = this.tipR(); s.wear = Math.max(s.wear, k.wear * clamp((s.A - s.F) * TAN / r, 0, 1) ** 1.7) + l; s.F = Math.max(k.stub - 6, Math.min(s.F, s.A - r * Math.min(1.25, (s.wear / k.wear) ** (1 / 1.7)) / TAN)); s.dome = Math.min(1, s.dome + l / 40); }
  draw(x, z) {
    const p = this.pen, k = KINDS[this.kind], card = this.p.pencil.obj.userData.card, d = Math.hypot(x - p.x, z - p.z); if (d < .25) return; const bl = clamp(this.blunt / 1.05, 0, 1.15), soy = this.kind === 4 ? clamp(1 - this.ink / 420, .05, 1) : 1, w = mix(k.w[0], k.w[1], bl) * (.92 + Math.random() * .16);
    if (this.s.A - this.s.F > 12) { if (p.told !== 1) { p.told = 1; this.say(this.kind === 0 ? 'No lead showing yet. Sharpen it' : 'Sharpen it first', 3); } p.x = x; p.z = z; return; }
    card.line(p.x, p.z, x, z, w, this.kind === 4 ? soy > .55 ? k.line : soy > .2 ? '#a88560' : '#d8c8ac' : k.line, this.kind === 0 ? .62 + bl * .3 : .5 + bl * .2); if (this.kind === 4) this.ink += d; p.x = x; p.z = z; p.still = 0; this.drew += d; this.wearBy(d); p.v = (p.v || 0) + d;
  }
  snap() { const s = this.s, k = KINDS[this.kind], card = this.p.pencil.obj.userData.card, p = this.pen; s.F = Math.min(s.F, s.A - this.tipR() * 1.02 / TAN); s.dome = 0; this.snaps++; this.b.sound('shsnap', .8); this.b.shake(.25); for (let i = 0; i < 7; i++) card.dot(p.x + (Math.random() - .5) * 5, p.z + (Math.random() - .5) * 5, .2 + Math.random() * .5, k.line, .7); this.pen = null; this.kickT = .3; this.say('The lead snapped. Sharpen it again', 5); }

  touch(x, y, h) {
    const d = p => { const q = h.px(V(...p)); return Math.hypot(q.x - x, q.y - y); }, me = this, mm = h.ppu * K, none = { move() {}, up() {} }, r = h.ray(x, y), o = r.origin, n = r.direction; if (this.drum || this.swap) return none;
    const spot = () => { const t = (.9 * K - o.y) / n.y, P = o.clone().addScaledVector(n, t).divideScalar(K); return [P.x - CX + CARD.w / 2, P.z - CZ + CARD.d / 2]; }, on = q => q[0] > 1 && q[1] > 1 && q[0] < CARD.w - 1 && q[1] < CARD.d - 1;
    if (this.running && this.cardK > .9 && this.u < .05) {      // карточка: ведём линию
      const q = spot(); if (on(q)) { if (q[0] + q[1] > CARD.w + CARD.d - 13) return { tap: true, move() {}, up(m) { if (!m) me.flip = { t: 0 }; } }; const A = h.px(this.tipAt), B = h.px(this.tailAt), l2 = (B.x - A.x) ** 2 + (B.y - A.y) ** 2, tt = clamp(((x - A.x) * (B.x - A.x) + (y - A.y) * (B.y - A.y)) / l2, 0, 1), onPen = Math.hypot(x - mix(A.x, B.x, tt), y - mix(A.y, B.y, tt)) < 24, t0 = this.clock; h.buzz(6); this.pen = { x: q[0], z: q[1], still: 0, down: 0 }; return { move(x, y) { if (!me.pen) return; const r2 = h.ray(x, y), t = (.9 * K - r2.origin.y) / r2.direction.y, P = r2.origin.clone().addScaledVector(r2.direction, t).divideScalar(K), a = clamp(P.x - CX + CARD.w / 2, 1, CARD.w - 1), b = clamp(P.z - CZ + CARD.d / 2, 1, CARD.d - 1); me.draw(a, b); }, up(m) { me.pen = null; if (!m && onPen && me.clock - t0 < .35) me.toggle(); } }; }
    }
    if (this.running && this.tipAt) {      // карандаш: тянем вдоль его пути или просто касаемся
      const a = h.px(this.tipAt), b = h.px(this.tailAt), L2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2, inn = this.u > .5, t = clamp(((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / L2, inn ? .42 : 0, 1), D = Math.hypot(x - mix(a.x, b.x, t), y - mix(a.y, b.y, t));
      if (D < Math.max(27, 8 * mm)) {
        h.buzz(8); const u0 = this.u, A = h.px(V(...at(-60, AY))), I = h.px(V(...at(0, AY))), base = h.px(this.baseTip), far = inn ? [A.x - I.x, A.y - I.y] : [A.x - base.x, A.y - base.y], l = Math.max(60, Math.hypot(...far)); this.held = true; const x0 = x, y0 = y;
        return { move(x, y, moved) { if (!moved) return; const s = ((x - x0) * far[0] + (y - y0) * far[1]) / l / l; me.drag = clamp(inn ? u0 - s * (1 - PART) : u0 + s * PART * 1.02 + Math.max(0, s - 1) * .5, 0, 1); }, up(moved) { me.held = false; const u = me.drag; me.drag = null; if (!moved) return me.toggle(); if (u == null) return; const was = me.goal; me.goal = inn ? (u < .86 ? 0 : 1) : (u > PART * .55 ? 1 : 0); if (me.goal !== was) me.move(); } };
      }
    }
    const hub = at(66, AY), hx = h.px(V(...hub)), R = ARM * mm, near = Math.hypot(x - hx.x, y - hx.y), start = !this.running;
    if (start || near < R * 1.45 && (d(this.aim()) < Math.max(40, 16 * mm) || near < R * 1.3)) {      // ручка: угол берём в плоскости её вращения
      const ang = (x, y) => { const q = h.ray(x, y); if (Math.abs(q.direction.x) > .24) { const t = (66 * K - q.origin.x) / q.direction.x, P = q.origin.clone().addScaledVector(q.direction, t); return Math.atan2(P.z, P.y - AY * K); } return Math.atan2(x - hx.x, hx.y - y) * (q.direction.x < 0 ? -1 : 1); }; let a = ang(x, y); h.buzz(6); const g = this.grip = { still: 0 };
      return { move(x, y) { const b = ang(x, y), da = wrap(b - a); a = b; if (Math.abs(da) > .004) { g.still = 0; g.moved = true; } me.turnBy(clamp(da, -.7, .7)); }, up() { me.grip = null; } };
    }
    if (this.running && d(at(-18, AY - 6)) < 40 * mm) return { move() {}, up(m) { if (!m) me.bits.filter(b => b.mode === 'rest').length < 4 ? me.say('Shavings land in here', 3) : me.dump(); }, orbit: false };
    return null;
  }
  key(k, down) { if (k === ' ' || k === 'ArrowRight' || k === 'ArrowUp') { this.held2 = down; return true; } if (down && (k === 'ArrowLeft' || k === 'ArrowDown')) { this.toggle(); return true; } if (down && k === 'n') { this.next(); return true; } return false; }

  read() { const s = this.s, b = this.blunt, raw = s.A - s.F > 12; return [['Point', raw ? 'None yet' : b < .12 && !(this.goal && s.A - s.goal > .05) ? 'Sharp' : b < .5 ? 'Fine' : b < .85 ? 'Soft' : 'Blunt'], ['Left', `${Math.round(this.twin ? this.st[1].F + this.st[2].F : s.F)} mm`], ['Drum', this.full ? 'Full' : `${Math.round(this.load01 * 100)}%`]]; }
  lesson() {
    if (this.drum) return this.item === 4 || this.carrots ? 'Somewhere a rabbit looks up' : 'Tip it out, then lock it again'; if (this.msg) return this.msg.t; if (this.full && (!this.cardOn || this.drew - this.drew0 > 150)) return 'The drum is full. Tap it to empty'; const need = this.s.A - this.s.F > .05;
    if (this.goal) return this.u < .98 ? 'In it goes' : need || this.s.F - this.s.goal > .05 ? 'Circle your finger to turn the crank' : 'Drag the pencil out, or tap it';
    if (this.stub) return 'A good life. Press Next'; if (!this.cardOn) return this.item === 4 ? 'Drag the carrot in, or tap it' : 'Drag it into the hole, or tap it'; if (this.blunt > .85) return this.item === 4 && this.snaps < 1 ? 'Blunt carrot. Tap it to go back' : 'Blunt. Tap it to sharpen again';
    return this.drew < 60 ? 'Draw something on the card' : !this.snaps && this.kind < 3 && this.blunt < .5 ? 'Hold still and press hard, if you dare' : this.nexted < 1 ? 'Draw on, or press Next' : !this.carrots ? 'Press Next until the carrot comes' : 'Tap the card corner for a clean one';
  }

  /* ----- время ----- */
  step(dt) {
    const b = this.b, p = this.p.pencil, live = p.placed && !p.loose, th0 = this.lastTh ?? this.th; this.clock += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; if (!live) { this.lastTh = this.th; this.hum(dt, th0); return; }
    if (this.grip && (this.grip.still += dt) > .32) this.turnBy(dt * TAU * 1.35 * Math.min(1, (this.grip.still - .32) * 4)); if (this.held2) this.turnBy(dt * TAU * 1.5); if (this.auto > 0) { this.auto -= dt; this.turnBy(dt * TAU * 1.5); }
    if (this.demo) this.show(dt);
    // карандаш идёт к цели сам, если его не держат
    if (this.drag != null) this.u += (this.drag - this.u) * (1 - Math.exp(-dt * 22)); else if (!this.held && this.u !== this.goal) { const was = this.u; this.u = clamp(this.u + Math.sign(this.goal - this.u) * dt * 1.25, 0, 1); if (this.goal && this.u === 1 && was < 1) b.buzz(14); if (!this.goal && this.u === 0) this.landed(); }
    if (this.goal && this.uWas <= PART && this.u > PART) b.sound('shin', .6, this.kind === 5 ? .8 : 1.05); this.uWas = this.u;
    const want = this.cardOn && this.u < .3 ? 1 : 0; this.penK += clamp(want - this.penK, -dt * 1.7, dt * 1.7); const c0 = this.cardK; this.cardK += clamp((this.cardOn ? 1 : 0) - this.cardK, -dt * 1.9, dt * 1.9); if (c0 === 0 && this.cardK > 0) b.sound('spaper', .5);
    if (this.flip) { this.flip.t += dt * 1.6; if (this.flip.t > .5 && !this.flip.done) { this.flip.done = true; p.obj.userData.card.blank(); this.ink = 0; b.sound('spaper', .55, 1.1); } if (this.flip.t >= 1) this.flip = null; }
    if (this.swap) { const s = this.swap, t0 = s.t; s.t += dt * 1.35; if (t0 < .5 && s.t >= .5) this.arrive(); if (s.t >= 1) { this.swap = null; b.sound('cpencil', .6); } }
    this.dialA += clamp(wrap(this.dialGoal - this.dialA), -dt * 4, dt * 4); const nt = Math.round(this.dialA / (TAU / 8)); if (nt !== this.dialN) { if (this.dialN != null && this.running) b.sound('wtick', .4); this.dialN = nt; }
    // стоим и давим: грифель гнётся и ломается
    const q = this.pen; let vd = 0; if (q) { q.down += dt; q.still += dt; vd = (q.v || 0) / Math.max(dt, .001); q.v = 0; if (this.kind < 3 && q.still > .45 && this.blunt < .62 && this.s.A - this.s.F < 12) { this.bend = clamp((q.still - .45) / .9, 0, 1); if (this.bend >= 1) this.snap(); } else this.bend = 0; } else this.bend = 0; this.drawV = (this.drawV || 0) + (vd - (this.drawV || 0)) * (1 - Math.exp(-dt * 14)); b.loop('shdraw', this.running && !this.demo && this.drawV > 4 ? clamp(this.drawV / 160, .12, .6) : 0, clamp(.85 + this.drawV / 500, .85, 1.25)); this.kickT = Math.max(0, (this.kickT || 0) - dt);
    if (this.item === 4 && this.carrots && !this.st[5].bitten && this.cardOn && this.u === 0 && !q && this.drew > 30 && (this.nibble = (this.nibble || 0) + dt) > 5) { this.st[5].bitten = true; this.nibble = 0; b.sound('shsnap', .7, .7); this.say('Hey. Who took a bite?', 5); }
    if (this.drum) this.dumping(dt); this.fall(dt); this.hum(dt, th0); this.lastTh = this.th;
  }
  landed() { if (this.swap || this.drum || !this.running || this.demo) return; const raw = this.s.A - this.s.F > 12; if (!raw && !this.stub) { this.cardOn = true; this.drew0 = this.drew; this.view('card'); } else if (raw) this.say('Not sharp yet. Turn the crank', 3); }
  hum(dt, th0) { const b = this.b, w = Math.abs(this.th - th0) / Math.max(dt, .001); this.spinV += (w - this.spinV) * (1 - Math.exp(-dt * 10)); this.load += ((this.cut && w > .2 ? 1 : 0) - this.load) * (1 - Math.exp(-dt * 9)); this.cut = false; const v = this.spinV > .25 && this.p.crank.placed && !this.demo ? clamp(.18 + this.spinV * .06, 0, .7) : 0, r = clamp(.72 + this.spinV * .035, .72, 1.25), hot = this.kind === 5 ? 'shcarrot' : 'shcrank'; for (const n of ['shcrank', 'shcarrot']) b.loop(n, n === hot ? v * this.load : 0, r); b.loop('shempty', v * (1 - this.load) * .7, r); }
  // витрина: точит, показывает остриё, снова точит
  show(dt) { const s = this.s; this.wait -= dt; if (this.wait > 0) return; if (this.goal === 1 && this.u === 1) { if (s.A - s.goal > .05) return this.turnBy(dt * TAU * .55); if (this.bits.length > 48) this.bits.splice(0, this.bits.length - 40); if (s.F < 62) this.goal = .44; else { s.goal = s.F - 5; this.wait = .9; } } else if (this.u === this.goal) { s.F = 96; s.A = s.F + .02; s.goal = s.F - 5; this.goal = 1; this.wait = .5; } }
  // на полке ручка ходит по кругу: невидимые точки этого круга держат её в кадре целиком
  ring(on) { const o = this.p.stand.obj; if (!on) { this.hoop?.removeFromParent(); return; } if (!this.hoop) { const p = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; for (let k = 0; k < 3; k++) p.push(84 * K, Math.cos(a) * 53 * K, Math.sin(a) * 53 * K); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); this.hoop = new T.Mesh(g, this.p.stand.obj.getObjectByProperty('isMesh', true).material); this.hoop.userData.noGhost = true; } o.add(this.hoop); }
  dumping(dt) {
    const D = this.drum, t0 = D.t; D.t += dt; const t = D.t, hit = x => t0 < x && t >= x, b = this.b; if (hit(.01)) b.sound('shdrum', .6, 1.12); if (hit(.4)) b.sound('zclose', .5); if (hit(1.42)) { b.sound('shdump', .8); this.heap.fill(0); let i = 0; for (const c of this.bits) if (c.mode === 'rest' || c.mode === 'fall') { c.mode = 'wait'; c.t = -Math.random() * .75; i++; } this.heapN = i; }
    if (hit(3.5)) { b.sound('shdrum', .8); b.buzz(20); } if (t > 3.8) { this.drum = null; this.view('hole'); if (this.s.A - this.s.F <= 12 && this.out && !this.stub) this.landed(); this.say(this.carrots ? 'Empty. The rabbit is happy' : 'Empty. Plenty of room again', 3.4); }
  }
  // где приёмник, пока его вытряхивают: сдвиг и поворот вокруг его середины
  drumPose() { const D = this.drum, t = D ? Math.max(0, D.t) : 0, back = t > 2.3, k = back ? 3.5 - t : t, tw = ease(k / .36), out = ease((k - .3) / .5), over = ease((k - .7) / .62), sh = t > 1.35 && t < 2.2 ? Math.sin(t * 42) * 2.2 : 0, P = this.dp ||= { p: V(0, 0, 0), q: new T.Quaternion(), c: V(-18, 0, 0) }; P.p.set(-66 * out + 66 * over - 4 * over, 26 * Math.sin(over * PI / 2) - 6 * over + sh, 92 * over); P.q.setFromAxisAngle(ZZ, -1.75 * over).multiply(tmpQ.setFromAxisAngle(XX, OFF * tw)); return P; }
  // точка приёмника → на сцене
  drumAt(v3) { const P = this.dp; return v3.sub(P.c).applyQuaternion(P.q).add(P.c).add(P.p); }
  fall(dt) {
    const r = Math.random; for (const b of this.bits) {
      if (b.mode === 'fall') { b.t += dt; b.vy -= 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z = clamp(b.z + b.vz * dt, -30, 30); b.x = clamp(b.x, -33, 4); b.q.premultiply(tmpQ.setFromAxisAngle(b.ax, b.sp * dt)); const g = this.floor(b.z) + this.heap[clamp(Math.floor((b.x + 36) / 7.2), 0, 5) * 12 + clamp(Math.floor((b.z + 30) / 5), 0, 11)] + 2; if (b.y < g) this.land(b); }
      else if (b.mode === 'wait') { b.t += dt; if (b.t > 0) { const w = this.drumAt(V(b.x, b.y, b.z)); Object.assign(b, { x: w.x, y: w.y, z: w.z, mode: 'pour', vx: (r() - .5) * 30, vy: -30, vz: (r() - .5) * 30 }); const a = r() * TAU, R = Math.sqrt(r()) * 25; b.gx = -20 + Math.cos(a) * R * 1.2; b.gz = 92 + Math.sin(a) * R; b.gy = -AY + 2 + (1 - R / 26) * 9 * r(); } }
      else if (b.mode === 'pour') { b.vy -= 900 * dt; b.y += b.vy * dt; const k = 1 - Math.exp(-dt * 5); b.x += (b.gx - b.x) * k; b.z += (b.gz - b.z) * k; b.q.premultiply(tmpQ.setFromAxisAngle(b.ax, b.sp * dt)); if (b.y < b.gy) { b.y = b.gy; b.mode = 'pile'; b.t = 0; } }
      else if (b.mode === 'pile') { b.t += dt; if (b.t > 2.4 + (b.x + 50) * .008) { b.mode = 'blow'; b.vx = 40; b.vy = 40 + r() * 60; b.t = 0; } }      // сквозняк уносит кучу
      else if (b.mode === 'blow') { b.t += dt; b.vx += 420 * dt; b.vy += (r() - .45) * 260 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.q.premultiply(tmpQ.setFromAxisAngle(b.ax, b.sp * 1.6 * dt)); if (b.t > 1.1) b.mode = 'gone'; }
    }
    if (this.bits.some(b => b.mode === 'gone')) this.bits = this.bits.filter(b => b.mode !== 'gone'); for (const c of this.dust) if (c.y > c.fy) { c.vy -= 900 * dt; c.y = Math.max(c.fy, c.y + c.vy * dt); } if (this.drum && this.drum.t > 1.5) this.dust.length = 0;
  }

  /* ----- вид ----- */
  // конец в точке T, хвост смотрит вдоль u
  hold(T_, u, F, out) { const x = V(-u.x, -u.y, -u.z), y = V(0, .72, .69); y.addScaledVector(x, -y.dot(x)).normalize(); if (this.kind === 5) y.applyAxisAngle(x, 1.25); const z = x.clone().cross(y); out.q.setFromRotationMatrix(M4.makeBasis(x, y, z)); out.p.copy(T_).addScaledVector(u, F); return out; }
  where3(k, F) {      // лежит на столе / висит над карточкой / пишет
    const s = this.s, r = this.kind === 5 ? 9.6 : KINDS[this.kind].big, a = { p: V(-F / 2 + 10, SLAB - AY + r, 49), q: new T.Quaternion().setFromEuler(new T.Euler(0, .06, this.kind === 5 ? -.07 : 0)) }; if (this.twin) a.p.x = 10; if (k <= 0) return a; const c = { p: V(0, 0, 0), q: new T.Quaternion() }, pen = this.pen, w = this.wr ||= { x: 0, z: 0, h: 14 }, live = !!pen, tx = pen ? pen.x - CARD.w / 2 + CX : CX + 16, tz = pen ? pen.z - CARD.d / 2 + CZ : CZ - 4, e = live ? .55 : .12; w.x += (tx - w.x) * e; w.z += (tz - w.z) * e; w.h += ((live ? 0 : 15 + (calm ? 0 : Math.sin(this.clock * 2) * 1.4)) - w.h) * (live ? .5 : .12); if (live) { w.x = tx; w.z = tz; }
    const bend = this.bend || 0, u = V(.42 - bend * .16, .74, -.5 + bend * .1).normalize(), tr = bend * .5 * Math.sin(this.clock * 60), T_ = V(w.x + tr * .3, -AY + .9 + w.h + (this.kickT > 0 ? Math.sin(this.kickT / .3 * PI) * 16 : 0), w.z); this.hold(T_, u, F, c); const t = ease(k); a.p.lerp(c.p, t); a.p.y += Math.sin(t * PI) * 26; a.q.slerp(c.q, t); return a;
  }
  pose(dt) {
    const o = this.p, live = id => o[id].placed && !o[id].loose, still = dt === 0, th = still ? 0 : this.th; for (const id of ['carrier', 'cutA', 'cutB', 'guide', 'pins', 'crank', 'nut']) if (live(id)) o[id].obj.rotation.x = th;
    for (const id of ['cutA', 'cutB']) o[id].obj.userData.spin.rotation.x = live(id) ? -th * Z2 / Z1 : 0; if (live('knob')) o.knob.obj.position.set(HOME.knob[0], AY * K + Math.cos(th) * ARM * K, Math.sin(th) * ARM * K);
    if (live('ring')) o.ring.obj.rotation.x = still ? 0 : -this.camOff; const dr = live('drum') ? still ? 0 : this.dl : OFF, din = o.drum.obj.userData.in; din.rotation.x = dr; o.drum.obj.userData.mark = [6.2 * K, Math.cos(dr) * 32.6 * K, Math.sin(dr) * 32.6 * K];
    const da = still ? HA(4) : this.dialA - this.dialOff, f = da - HA(4); o.dial.obj.userData.in.rotation.x = live('dial') ? da : HA(4); o.dial.obj.userData.mark = [-46.7 * K, (DY + Math.cos(f) * HR) * K, Math.sin(f) * HR * K];
    const P = this.drumPose(), D = this.drum && !still; for (const id of ['drum', 'dial', 'coil', 'screw']) if (live(id)) { const h = HOME[id], q = o[id].obj; if (D) { q.position.copy(this.drumAt(V(h[0] / K, h[1] / K - AY, 0))).multiplyScalar(K); q.position.y += AY * K; q.quaternion.copy(P.q); } else { q.position.set(...h); q.quaternion.identity(); } }
    this.place(live('pencil'), still);
  }
  place(on, still) {
    const u = this.p.pencil.obj.userData, { sticks, fx, card } = u, list = on && !still ? ITEMS[this.item].kinds : [0]; sticks.forEach((s, i) => { s.h.visible = list.includes(i); if (s.h.visible) { const t = this.st[i]; s.bitten = t.bitten; s.set(t.A, t.F, t.dome); } }); fx.g.visible = card.mesh.visible = false;
    if (!on || still) { sticks[0].h.position.set(-this.st[0].A * K, 0, 0); sticks[0].h.quaternion.identity(); return; }
    const s = this.s, F = s.F, k = clamp((this.u - PART) / (1 - PART), 0, 1), base = this.where3(this.penK, F), near = { p: V(-62 - F, 0, 0), q: new T.Quaternion() }, e = ease(this.u / PART), a = base; this.baseTip = V(F, 0, 0).applyQuaternion(base.q).add(base.p).multiplyScalar(K); this.baseTip.y += AY * K;
    if (this.u >= PART) { a.p.copy(near.p); a.q.identity(); a.p.x = mix(-62 - F, -s.A, k); } else if (e > 0) { a.p.lerp(near.p, e); a.p.y += Math.sin(e * PI) * 14; a.p.x -= Math.sin(e * PI) * 26; a.q.slerp(near.q, e); }
    if (this.swap) { const t = this.swap.t; if (t < .5) { const q = (t * 2) ** 2; a.p.x -= 190 * q; a.p.y += 70 * q * q; } else { const q = 1 - ease((t - .5) * 2); a.p.x += 40 * q; a.p.y += 80 * q; a.p.z += 90 * q; } }
    if (this.cut || this.load > .3) { a.p.y += Math.sin(this.th * 6) * .12; }
    this.tipAt = V(F, 0, 0).applyQuaternion(a.q).add(a.p).multiplyScalar(K); this.tailAt = V(this.twin ? -this.st[this.end ? 1 : 2].F : 0, 0, 0).applyQuaternion(a.q).add(a.p).multiplyScalar(K); this.tipAt.y += AY * K; this.tailAt.y += AY * K;
    for (const i of list) { const h = sticks[i].h; h.position.copy(a.p).multiplyScalar(K); h.quaternion.copy(a.q); if (this.twin && this.end) h.quaternion.multiply(tmpQ.setFromAxisAngle(YY, PI)); }
    if (this.cardK > .001) { const m = card.mesh, q = ease(this.cardK), f = this.flip ? this.flip.t < .5 ? ease(this.flip.t * 2) : 1 - ease(this.flip.t * 2 - 1) : 0; m.visible = true; m.position.set((CX + 190 * (1 - q) + 190 * f) * K, (-AY + .5) * K, CZ * K); m.rotation.y = -.35 * (1 - q) - .3 * f; }
    this.crumbs(fx);
  }
  crumbs(fx) {
    fx.g.visible = this.bits.length + this.dust.length > 0; const n = KINDS.map(() => 0), D = this.drum; for (const b of this.bits) { const m = fx.list[b.kind]; if (n[b.kind] >= CURLS) continue; tmpV.set(b.x, b.y, b.z); tmpQ.copy(b.q); if (D && (b.mode === 'rest' || b.mode === 'wait')) { this.drumAt(tmpV); tmpQ.premultiply(this.dp.q); } tmpS.setScalar(b.s * (b.mode === 'blow' ? Math.max(.01, 1 - b.t / 1.1) : Math.min(1, .35 + b.t * 5 + (b.mode === 'fall' ? 0 : 1)))); m.setMatrixAt(n[b.kind]++, M4.compose(tmpV.multiplyScalar(K), tmpQ, tmpS)); }
    fx.list.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; }); const d = fx.dust; d.count = this.dust.length; d.visible = d.count > 0 && !(D && D.t > .4); this.dust.forEach((c, i) => d.setMatrixAt(i, M4.compose(tmpV.set(c.x * K, c.y * K, c.z * K), tmpQ.setFromAxisAngle(YY, c.a), tmpS.setScalar(c.s)))); d.instanceMatrix.needsUpdate = true;
  }
}
const PART = .58, CX = 8, CZ = 116, M4 = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpV = V(0, 0, 0), tmpS = V(1, 1, 1);

LEVEL.parts.drum.pre = s => s.unlock();
export const sharpener = {
  id: 'sharpener', short: 'Sharpener', still: true, words: { apart: 'The sharpener will come apart into pieces.', go: 'Sharpen', take: 'thin', heavy: 'iron' }, name: 'Crank Sharpener', about: 'Two cutters circle the pencil', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['redEna', 'redCap', 'guiS'], body: { c: at(6, 60, 4), w: 7.2, d: 5.4, low: 3.1 },
  sounds: 'woodbase wood iron tube brass tap wtight cap tooth shaft steel mesh thin rail ring ckey cshell zclose twist tight screw wtick wrong bell spaper cpencil shcrank shempty shin shdrum shcutter shdraw shsnap shcarrot shdump shclamp'.split(' '), note: 'The sign says pencils only. The disk has a hole for carrots',
  controls: [{ label: 'Pull out', act: s => s.toggle(), get: s => s.goal ? 'Pull out' : 'Put in' }, { label: 'Next', act: s => s.next() }, { label: 'See inside' }],
};
