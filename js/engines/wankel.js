// Роторный мотор, одна секция, настольный. Единица — 10 мм: X вправо, Y вверх, Z к зрителю, начало на оси вала. Вал и ротор крутятся по часовой.
// Геометрия точная: стенка — эпитрохоида, бока ротора — её внутренняя огибающая, зубья 24 : 36. Впереди вместо чугунной крышки толстое окно.
import * as T from '../../vendor/three.js';
import { cyl, lathe, box, brick, ext, tube, poly, hole, rounded, tubePath, knurl, turned, inside, click, Build } from '../kit.js';
import { caps, loadCaps, matcap, paint, inked, texture } from '../materials.js';
import { E, R, SEAL, curve, wall, ring, center, flank, turn, fixed, inner, phase } from './wankelgeo.js';

const PI = Math.PI, TAU = PI * 2, K = .25, V = (x, y, z) => new T.Vector3(x, y, z), D2R = PI / 180, X = [0, PI / 2, 0], FLAT = [-PI / 2, 0, 0];
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, at = (x, y, z = 0) => [x * K, y * K, z * K], pol = (a, r) => [-Math.sin(a) * r, Math.cos(a) * r];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

/* ---------- размеры ---------- */
const LINER = .24, OUT = 3.2, BOLTR = 1.95, ZR = -2.5, ZF = 2.5, ZW = 4, PORT = 4.4, PLUGS = [1.9, -1.3], PADL = -12.9, PADR = 12.7, BASEY = -16.6;
const BOLTS = [22, 90, 158, 202, 270, 338].map(d => d * D2R), DOWEL = [52, 232].map(d => d * D2R), APEX = [0, 1, 2].map(i => i * TAU / 3), S3 = [90, 210, 330].map(d => d * D2R), GS = [30, 150, 270].map(d => d * D2R);
const CARB = [-15.6, 9], GUIDE = V(14.9, -8.2, -6.4), PULL = V(.4, -.36, .84).normalize(), REACH = 15, TANK = [1.2, 20, -6.4], COIL = [14.2, 9.6, -4.8];
const TINT = { intake: [.16, .52, 1], squeeze: [.5, .3, .95], fire: [1, .46, .08], waste: [.34, .36, .41] };

/* ---------- краски ---------- */
let mats; const FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif', rgb = c => `rgb(${c.map(v => Math.round(v * 255)).join()})`;
function legend(g, w, h) {      // табличка на подставке: цвета те же, что у камер
  g.fillStyle = '#17191c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28); g.textBaseline = 'middle'; g.font = `600 58px ${FACE}`;
  const L = [['Intake', TINT.intake], ['Compression', TINT.squeeze], ['Combustion', TINT.fire], ['Exhaust', TINT.waste]], ws = L.map(q => g.measureText(q[0]).width + 62), gap = (w - 120 - ws.reduce((a, b) => a + b)) / 3; let x = 60;
  L.forEach(([s, c], i) => { g.fillStyle = rgb(c); g.beginPath(); g.arc(x + 20, h / 2, 20, 0, 7); g.fill(); g.fillStyle = '#f1f2f3'; g.textAlign = 'left'; g.fillText(s, x + 54, h / 2 + 3); x += ws[i] + gap; });
}
function looks(M) {
  mats = M; if (M.blueW) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .56, .58], ...o }), bump = M.redCast.bumpMap;
  M.polish ||= matcap('polish', { tint: [1.36, 1.37, 1.4], shade: [.6, .6, .62] });      // барашки из kit.js
  Object.assign(M, {
    blueW: paint(0x0d3fae), aluW: met('alu', [.09, .05, 30], { tint: [1.16, 1.16, 1.17] }), castW: met('satin', [.03, .02, 20], { tint: [1.12, 1.12, 1.13], bumpMap: bump, bumpScale: .05 }), chromeW: matcap('polish', { tint: [1.44, 1.45, 1.48], shade: [.6, .6, .62] }),
    ironW: matcap('steel', { tint: [.9, .88, .88], shade: [.56, .56, .58], bumpMap: bump, bumpScale: .1 }), faceW: met('ground', [.16, .09, 34], { tint: [.86, .86, .88] }), sideW: met('ground', [.12, .07, 34], { tint: [1.02, 1.02, 1.04] }), gearW: met('ground', [.05, .03, 40], { tint: [1.16, 1.15, 1.14] }), steelW: met('steel', [.12, .07, 30], { tint: [1.05, 1.05, 1.08] }), journalW: met('ground', [.04, .02, 40], { tint: [1.2, 1.2, 1.22] }),
    sealW: matcap('polish', { tint: [1.3, 1.31, 1.34], shade: [.6, .6, .62] }), goldW: matcap('brassSatin', { tint: [1.18, 1.08, .86], shade: [.56, .5, .4] }), pipeW: met('satin', [.08, .05, 26], { tint: [1.24, 1.08, .9] }), hotW: met('satin', [.08, .05, 26], { tint: [.86, .8, 1.02] }), baseW: matcap('blackAlu', { tint: [1.7, 1.74, 1.85], shade: [.6, .6, .62] }), blackW: matcap('blackAlu', { tint: [1.05, 1.05, 1.1], shade: [.7, .7, .7] }),
    windowW: matcap('ground', { glass: true, color: 0xc4dde2, transparent: true, opacity: .34, depthWrite: false }), rimW: matcap('ground', { glass: true, color: 0xa9d3d6, transparent: true, opacity: .95, depthWrite: false, side: T.DoubleSide }), edgeW: matcap('ground', { glass: true, color: 0x7fc4c8, transparent: true, opacity: .96, depthWrite: false, side: T.DoubleSide }), legendW: matcap('satin', { map: texture(1536, 160, legend, { repeat: false }), own: 1.02, shade: [.7, .7, .7] }), ropeW: matcap('porcelain', { map: rope(), tint: [1.05, 1.03, 1], shade: [.66, .66, .68] }), hoseW: matcap('rubber', { tint: [.9, .9, .92], shade: [.62, .62, .62] }), leadW: matcap('rubber', { tint: [.8, .8, .84], shade: [.62, .62, .62] }),
    gasW: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }), markW: inked(320, 160, (g, w, h) => { g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(80, 22); g.lineTo(146, 134); g.lineTo(14, 134); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(88, 48); g.lineTo(62, 94); g.lineTo(80, 94); g.lineTo(72, 122); g.lineTo(98, 80); g.lineTo(80, 80); g.closePath(); g.fill(); g.font = `800 54px ${FACE}`; g.textAlign = 'left'; g.fillText('30', 172, 54); g.font = `700 42px ${FACE}`; g.fillText('kV', 172, 108); }),
  });
}
const rope = () => { const t = texture(64, 64, (g, w, h) => { g.fillStyle = '#f2efe8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f4fb8'; g.lineWidth = 13; for (let i = -1; i < 3; i++) { g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 32, 0); g.stroke(); } }); return t; };

/* ---------- общие формы ---------- */
const bean = (t0, t1, o0, o1, n = 22) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, p = q => Math.sign(q) * Math.abs(q) ** .42; return wall((t0 + t1) / 2 * D2R + p(Math.cos(a)) * (t1 - t0) / 2 * D2R, (o0 + o1) / 2 + p(Math.sin(a)) * (o1 - o0) / 2); });      // канал рубашки: изогнутый овал вдоль стенки
const BEANS = [[-13, -1.5], [1.5, 13], [29, 37], [39.5, 47], [-37, -29], [-47, -39.5]].flatMap(([a, b]) => [[a, b], [180 + a, 180 + b]]).map(([a, b]) => bean(a, b, 1, 2.45));
const path = pts => { const p = new T.Path(); p.setFromPoints(pts.map(q => new T.Vector2(...q))); return p; }, cut = (s, ...h) => { s.holes.push(...h); return s; }, bolted = (r = .33) => BOLTS.map(t => hole(...wall(t, BOLTR), r)), full = () => poly(ring(OUT, 128)), flat = (s, seg = 24) => { const g = new T.ShapeGeometry(s, seg); g.userData.along = 'x'; return g; };
const stripe = (a, b) => cut(poly(ring(b)), path(ring(a).reverse()));
const cable = (m, pts, r, n = 44) => { m.geometry.dispose(); m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p).multiplyScalar(K)), false, 'centripetal'), n, r * K, 10); };
const soft = (M, mat) => { const m = new T.Mesh(new T.BufferGeometry(), M[mat]); m.castShadow = true; m.frustumCulled = false; return m; };

/* ---------- корпус ---------- */
function base(M) {
  const b = B().add(ext(rounded(-14.5, -7.4, 14.5, 13.4, 2.2), 1.5, .16, 14), 'baseW', [0, BASEY - .75, 0], FLAT); for (const x of [-12, 12]) for (const z of [5, -11]) b.add(lathe([[0, 0], [1.15, 0], [1.35, -.9], [1.25, -1.1], [0, -1.1]].reverse(), 'y', 32), 'rubber', [x, BASEY - 1.5, z]);
  for (const x of [-9, 9]) b.add(ext(poly([[5.5, 0], [10.6, 0], [10.6, .9], [7.4, 1.6], [7, 4.4], [5.5, 4.4]]), 3.4, .1), 'aluW', [x, BASEY, 0], X).add(cyl(.42, .42, .02, 'z', 24), 'dark', [x, -13.8, -5.49]).add(cyl(.62, .62, .3, 'y', 6), 'zinc', [x, BASEY + 1.05, -9.6]);
  b.add(box(23, 2.5, .3, .1), 'baseW', [0, BASEY + .6, 5.5], [-.78, 0, 0]).add(new T.PlaneGeometry(22.6, 2.3), 'legendW', [0, BASEY + .6 + .16 * Math.sin(.78), 5.5 + .16 * Math.cos(.78)], [-.78, 0, 0]);
  return b.done(M);
}
function rear(M) {
  const b = B().add(ext(cut(full(), hole(0, 0, 1.9)), 2.9, .14, 10), 'blueW', [0, 0, -4]);
  b.add(flat(cut(poly(ring(.9)), hole(0, 0, 1.9))), 'sideW', [0, 0, ZR + .012]).add(flat(cut(stripeOut(.9), ...BEANS.map(path), ...bolted(.4))), 'aluW', [0, 0, ZR + .01]); for (const p of BEANS) b.add(flat(poly(p)), 'dark', [0, 0, ZR + .006]); for (const t of BOLTS) b.add(flat(poly(circle(...wall(t, BOLTR), .42))), 'dark', [0, 0, ZR + .006]);
  b.add(tube(1.53, 1.95, -6.9, ZR + .02, 'z', 48, .06), 'bronze').add(lathe([[1.95, -5.4], [4.6, -5.4], [4.2, -5.9], [3.2, -6.3], [2.9, -6.9], [2.75, -7], [1.95, -7], [1.95, -5.4]].reverse(), 'z', 64), 'blueW'); for (let i = 0; i < 8; i++) { const a = (i + .5) * TAU / 8, [x, y] = pol(a, 6.6); b.add(ext(rounded(-.36, -3, .36, 3, .3), .8, .14, 3), 'blueW', [x, y, -5.7], [0, 0, a]); }
  for (const x of [-9, 9]) b.add(ext(poly([[x - 1.9, -15.4], [x + 1.9, -15.4], [x + 1.9, -13.2], [x + (x > 0 ? 1.2 : 2.6), -8.4], [x - (x > 0 ? 2.6 : 1.2), -8.4], [x - 1.9, -13.2]]), 2.8, .16), 'blueW', [0, 0, -4.05]).add(cyl(.62, .62, .06, 'z', 28), 'zinc', [x, -13.8, -2.64]);
  for (const a of S3) { const [x, y] = pol(a - PI / 2, 9.4); b.add(cyl(.62, .62, 5.3, 'z', 28), 'aluW', [x, y, -8.05]).add(cyl(.95, .95, .5, 'z', 28), 'blueW', [x, y, -5.6]).add(cyl(.3, .3, .02, 'z', 20), 'dark', [x, y, -10.71]); }
  for (const t of DOWEL) { const [x, y] = wall(t, BOLTR); b.add(lathe([[0, -3], [.34, -3], [.34, -1.7], [.24, -1.5], [0, -1.5]], 'z', 24), 'journalW', [x, y, 0]); }
  for (const x of [-4.4, 4.4]) b.add(ext(poly([[-1.1, 13.4], [1.1, 13.4], [1.1, 16.4], [-1.1, 16.4]]), 1.1, .12), 'blueW', [x, 0, -4.4]).add(ext(rounded(-1.1, -1.75, 1.1, 1.75, .3), .8, .1, 4), 'blueW', [x, 15.98, -3.1], [PI / 2, 0, 0]);      // стойки бака с полкой под винт
  b.add(ext(rounded(8, 6.3, 13.8, 12.9, .7), .7, .12, 6), 'blueW', [0, 0, -4.8]);
  return b.done(M);
}
const circle = (x, y, r, n = 28) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r]), stripeOut = a => cut(poly(ring(OUT - .16)), path(ring(a).reverse()));
// хром стенки: сетка по дуге и глубине, вокруг отверстий сетка расходится лучами
function liner() {
  const p = [], N = 240, arc = [0]; for (let i = 1; i <= N * 4; i++) { const a = wall((i - 1) / N / 4 * TAU), b = wall(i / N / 4 * TAU); arc.push(arc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const L = arc[N * 4];
  const tOf = s => { s = (s % L + L) % L; let a = 0, b = N * 4; while (b - a > 1) { const m = a + b >> 1; if (arc[m] > s) b = m; else a = m; } return (a + (s - arc[a]) / (arc[b] - arc[a])) / N / 4 * TAU; }, sOf = t => arc[Math.round(((t / TAU % 1) + 1) % 1 * N * 4)], put = (s, z) => { const [x, y] = wall(tOf(s)); return [x, y, z]; };
  const quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d), find = (side, y) => { let best = 0, m = 9; for (let i = 0; i < 2000; i++) { const t = side > 0 ? -PI * i / 2000 : PI * i / 2000, d = Math.abs(wall(t)[1] - y); if (d < m) { m = d; best = t; } } return sOf(best); };
  const H = [[find(-1, PORT), 1.3, 2.1], [find(-1, -PORT), 1.3, 2.1], [find(1, PLUGS[1]), .42, 1.5], [find(1, PLUGS[0]), .42, 1.5]].sort((a, b) => a[0] - b[0]);
  for (const [s0, r, w] of H) for (let i = 0, n = 36; i < n; i++) for (let k = 0; k < 6; k++) { const q = (i, k) => { const a = i / n * TAU + PI / n, c = Math.cos(a), s = Math.sin(a), e = Math.min(w / Math.max(1e-6, Math.abs(c)), 2.5 / Math.max(1e-6, Math.abs(s))), u = (k / 6) ** 1.25, m = r + (e - r) * u; return put(s0 + c * m, s * m); }; quad(q(i, k), q(i, k + 1), q(i + 1, k + 1), q(i + 1, k)); }
  H.forEach(([s0, , w], i) => { const n = H[(i + 1) % H.length], a = s0 + w, b = n[0] - n[2] + (i === H.length - 1 ? L : 0), m = Math.max(2, Math.ceil((b - a) / .32)); for (let j = 0; j < m; j++) { const s = a + (b - a) * j / m, e = a + (b - a) * (j + 1) / m; quad(put(s, -2.5), put(e, -2.5), put(e, 2.5), put(s, 2.5)); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const nn = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1]; let t = Math.atan2(-x, y); for (let k = 0; k < 6; k++) { const q = wall(t), h = wall(t + .001); t += ((x - q[0]) * (h[0] - q[0]) + (y - q[1]) * (h[1] - q[1])) / ((h[0] - q[0]) ** 2 + (h[1] - q[1]) ** 2) * .001; } const a = wall(t, 0), b = wall(t, 1); nn[i] = a[0] - b[0]; nn[i + 1] = a[1] - b[1]; }
  g.setAttribute('normal', new T.BufferAttribute(nn, 3)); for (let i = 0; i < p.length; i += 9) { const a = V(p[i], p[i + 1], p[i + 2]), u = V(p[i + 3], p[i + 4], p[i + 5]).sub(a), w = V(p[i + 6], p[i + 7], p[i + 8]).sub(a); if (u.cross(w).dot(V(nn[i], nn[i + 1], 0)) < 0) for (let k = 0; k < 3; k++) { const P = g.attributes.position.array, t = P[i + 3 + k]; P[i + 3 + k] = P[i + 6 + k]; P[i + 6 + k] = t; const q = nn[i + 3 + k]; nn[i + 3 + k] = nn[i + 6 + k]; nn[i + 6 + k] = q; } }
  g.userData.along = 'z'; return g;
}
function rhouse(M) {
  const b = B(), Y = 5.9, plateS = () => cut(full(), path(ring(SEAL + LINER, 128).reverse()), ...bolted(), ...BEANS.map(path)); for (const s of [-1, 1]) b.add(ext(plateS(), .82, s > 0 ? .07 : 0, 7), 'aluW', [0, 0, s * 2.09]);
  for (const s of [-1, 1]) { const o = ring(OUT - .1, 90, -49 * D2R, 49 * D2R), i = ring(SEAL + LINER, 90, -49 * D2R, 49 * D2R).reverse(), m = p => s > 0 ? p : p.map(([x, y]) => [-x, -y]); b.add(ext(cut(poly(m([...o, ...i])), ...BEANS.filter(q => q[0][1] * s > 0).map(path)), 3.4, 0), 'castW'); }
  const side = (x0, x1, h, z, holes) => ext(cut(rounded(-z, -h, z, h, .3), ...holes), x1 - x0, .06, 12);
  b.add(side(-12.2, -9.62, Y, 1.68, [PORT, -PORT].map(y => hole(0, y, 1.3))), 'castW', [-10.9, 0, 0], X).add(side(PADL, -12, 6.9, 2.45, [PORT, -PORT].map(y => hole(0, y, 1.3))), 'aluW', [-12.45, 0, 0], X);
  b.add(side(9.62, 12.2, Y, 1.68, PLUGS.map(y => hole(0, y, .56))), 'castW', [10.9, 0, 0], X).add(side(12, PADR, 4.2, 2.1, PLUGS.map(y => hole(0, y, .56))), 'aluW', [12.35, 0, 0], X);
  for (const [y, z] of [[PORT, 1.95], [PORT, -1.95], [-PORT + 2.1, 0], [-PORT - 2.1, 0]]) b.add(cyl(.2, .2, .02, 'x', 20), 'dark', [PADL - .005, y, z]);
  b.add(liner(), 'chromeW'); for (const s of [-1, 1]) b.add(flat(stripe(SEAL, SEAL + LINER)), 'chromeW', [0, 0, s * 2.5], s > 0 ? [0, 0, 0] : [0, PI, 0]);
  for (const t of DOWEL) b.add(flat(cut(poly(circle(...wall(t, BOLTR), .52)), hole(...wall(t, BOLTR), .34))), 'journalW', [0, 0, 2.505]).add(flat(poly(circle(...wall(t, BOLTR), .34))), 'dark', [0, 0, 2.504]);
  return b.done(M);
}

/* ---------- вал, ротор, уплотнения ---------- */
function shaft(M) {
  const b = B().add(lathe([[0, -11.4], [.7, -11.4], [.8, -11.3], [.8, -10.1], [1.2, -10.1], [1.48, -7.4], [1.5, -7.3], [1.5, 5.6], [1.42, 5.7], [1.2, 5.7], [1.2, 7.75], [1.12, 7.83], [0, 7.83]], 'z', 56), 'journalW');
  b.add(lathe([[0, -2.32], [3.2, -2.32], [3.34, -2.18], [3.34, .68], [3.2, .82], [0, .82]], 'z', 72), 'journalW', [0, E, 0]).add(lathe([[1.4, -2.46], [2, -2.46], [2.1, -2.36], [2.1, -2.2], [1.4, -2.2]], 'z', 48), 'steelW').add(lathe([[1.4, .7], [1.95, .7], [1.95, .92], [1.88, .98], [1.4, .98]], 'z', 48), 'steelW');
  for (const [x, y] of [[0, 4], [-2.3, 2.6], [2.3, 2.6]]) b.add(cyl(.34, .34, .02, 'z', 24), 'dark', [x, y, .822]); for (const a of [.7, -.9]) { const [x, y] = pol(a, 3.34); b.add(cyl(.17, .17, .03, 'y', 18), 'dark', [x, y + E, -.8], [0, 0, a]); }
  b.add(box(.36, .3, 1.5, .05), 'steelW', [0, 1.22, 6.8]).add(box(.4, .34, 1.8, .05), 'steelW', [0, 1.38, -8.7], [.1, 0, 0]); for (let i = 0; i < 9; i++) b.add(new T.TorusGeometry(.8, .04, 4, 24), 'steelW', [0, 0, -11.2 + i * .13]);
  return b.done(M);
}
const NF = 56, SLOT = .27, PTS = (() => { const L = []; for (let i = 0; i <= NF; i++) L.push(flank(i / NF)); return L; })();
const edge = (() => { const lim = L => L.filter(([x, y]) => { const a = turn([x, y], -TAU / 3); return !(y > 9 && Math.abs(x) < SLOT) && !(a[1] > 9 && Math.abs(a[0]) < SLOT); }), L = lim(PTS), y0 = Math.sqrt(R * R - SLOT * SLOT) - .32; return [[-SLOT, y0], ...L, turn([SLOT, y0], TAU / 3)]; })();      // бок от паза до паза
const triangle = (g = 0) => { const o = []; for (const a of APEX) { o.push(...(g ? PTS.map((_, i) => flank(i / NF, g)).slice(3, -3) : edge).map(p => turn(p, a))); if (!g) o.push(turn([SLOT, 9.55], a + TAU / 3), turn([-SLOT, 9.55], a + TAU / 3)); } return o; };
function sides3() {      // три бока с камерами сгорания
  const p = [], rows = [-2.4, -2.32, -1.95, -1.6, -1.35, -1.1, -.8, -.4, 0, .4, .8, 1.1, 1.35, 1.6, 1.95, 2.32, 2.4], n = edge.length, len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(edge[i][0] - edge[i - 1][0], edge[i][1] - edge[i - 1][1]));
  const nor = i => { const a = edge[Math.max(0, i - 1)], b = edge[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };      // внутрь
  const q = (i, j) => { const s = Math.abs(len[i] / len[n - 1] * 2 - 1), z = Math.abs(rows[j]), d = .8 * ease((.52 - s) / .1) * ease((1.62 - z) / .5) + (z > 2.35 ? .08 : 0), m = nor(i); return [edge[i][0] + m[0] * d, edge[i][1] + m[1] * d, rows[j]]; };
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = q(i, j), b = q(i + 1, j), c = q(i + 1, j + 1), d = q(i, j + 1); p.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const c = T.toCreasedNormals(g, .7); c.userData.along = 'z'; return c;
}
const strip = (g0, g1, a) => { const cutA = L => L.filter(p => { const q = turn(p, -TAU / 3); return Math.hypot(p[0], p[1] - 9.1) > .72 && Math.hypot(q[0], q[1] - 9.1) > .72; }), P = g => cutA(PTS.map((_, i) => flank(i / NF, g))); return [...P(g0), ...P(g1).reverse()].map(p => turn(p, a)); };      // боковое уплотнение: дуга вдоль бока, концы у угловых
const button = (a, r) => { const L = [], h = Math.asin(.27 / r); for (let i = 0; i <= 32; i++) { const q = PI / 2 + h + (TAU - 2 * h) * i / 32; L.push([Math.cos(q) * r, 9.1 + Math.sin(q) * r]); } L.push([.27, 9.2], [-.27, 9.2]); return poly(L.map(p => turn(p, a))); };      // угловое уплотнение с прорезью
function rotor(M) {
  const b = B(), g = sides3(); for (const a of APEX) b.add(g, 'ironW', [0, 0, 0], [0, 0, a]);
  b.add(flat(cut(poly(triangle()), hole(0, 0, 5.75))), 'faceW', [0, 0, 2.4]);
  const back = flat(cut(poly(triangle().map(([x, y]) => [-x, y])), hole(0, 0, 3.6))); b.add(back, 'faceW', [0, 0, -2.4], [0, PI, 0]);
  b.add(lathe([[5.75, 2.4], [5.75, 1.9], [5, 1.9], [5, .9], [3.5, .9], [3.5, 1]], 'z', 80), 'ironW').add(tube(3.37, 3.72, -2.38, .92, 'z', 72, .05), 'bronze');
  b.add(turned(ext(cut(poly(circle(0, 0, 5.3, 96)), path(inner().reverse())), 1.3, .04), 'z'), 'gearW', [0, 0, 1.62]); for (let i = 0; i < 9; i++) { const [x, y] = pol(i * TAU / 9, 5.05); b.add(cyl(.13, .13, .06, 'z', 18), 'dark', [x, y, 2.25]); }
  b.add(cyl(.2, .2, .03, 'z', 24), 'mark', [0, -5.02, 2.28]);
  for (const a of APEX) { b.add(flat(poly(strip(.52, .78, a))), 'dark', [0, 0, 2.404]); b.add(flat(button(a, .62)), 'dark', [0, 0, 2.404]).add(ext(poly([[SLOT, 9.56], [-SLOT, 9.56], [-SLOT, 9.4], [SLOT, 9.4]].map(p => turn(p, a))), 4.78, 0), 'dark'); for (const s of [-1, 1]) b.add(brick(.02, .92, 4.78), 'ironW', turn([s * (SLOT + .01), 9.94], a).concat(0), [0, 0, a]); const [x, y] = pol(a, 7.25); b.add(cyl(.62, .62, .02, 'z', 32), 'dark', [x, y, 2.4]).add(tube(.62, .78, 2.36, 2.44, 'z', 32, .03), 'faceW', [x, y, 0]); }
  return b.done(M);
}
const seal = i => M => {
  const s = new T.Shape(); s.moveTo(-.25, 9.72); s.lineTo(.25, 9.72); s.lineTo(.25, R); s.absarc(0, R, .25, 0, PI, false); s.closePath(); const wave = []; for (let k = 0; k <= 24; k++) wave.push([0, 9.62 + Math.sin(k / 24 * TAU * 3) * .07, -2.3 + k / 24 * 4.6]);
  const o = B().add(ext(s, 4.86, .025, 16), 'sealW').add(brick(.02, .5, .03), 'dark', [-.252, 10.3, 1.7]).add(tubePath(wave, .055, 60, 6), 'goldW').done(M), g = new T.Group(); o.rotation.z = APEX[i]; g.add(o); return inside(g);
};
function sides(M) {
  const b = B().add(tube(5.4, 5.68, 1.95, 2.46, 'z', 96, .06), 'sealW').add(tube(5.33, 5.41, 1.95, 2.4, 'z', 96, .02), 'goldW');
  for (const a of APEX) { b.add(ext(poly(strip(.55, .75, a)), .5, .03), 'sealW', [0, 0, 2.21]); b.add(ext(button(a, .59), .5, .05, 6), 'goldW', [0, 0, 2.21]); }
  return inside(b.done(M));
}
function sgear(M) {
  const s = cut(poly(fixed()), hole(0, 0, 1.58), ...GS.map(a => hole(...pol(a, 2.2), .16))), b = B().add(turned(ext(s, 1.3, .05), 'z'), 'gearW', [0, 0, 1.68]).add(tube(1.53, 1.6, 1.05, 2.3, 'z', 48, .02), 'bronze').add(cyl(.17, .17, .03, 'z', 24), 'mark', [0, -2.52, 2.335]); return b.done(M);
}
function window_(M) {
  const s = cut(full(), hole(0, 0, 1.62), ...bolted(.3), ...GS.map(a => hole(...pol(a, 2.2), .17))), strip = (A, B, zs) => { const L = [...ring(OUT, 128), wall(0, OUT)], g = new T.BufferGeometry(), p = [], n = [], ix = []; L.forEach(([x, y], i) => { const [ax, ay] = wall(i / 128 * TAU, 0), l = Math.hypot(x - ax, y - ay); zs.forEach((z, j) => { const k = j ? B : A; p.push(x - (x - ax) / l * k, y - (y - ay) / l * k, z); n.push((x - ax) / l * (A === B ? 1 : .7), (y - ay) / l * (A === B ? 1 : .7), A === B ? 0 : .7); }); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; }, b = B().add(ext(s, 1.48, .12, 8), 'windowW', [0, 0, 3.26]).add(strip(0, 0, [2.64, 3.88]), 'rimW').add(strip(-.01, .13, [3.88, 4.004]), 'edgeW');
  for (const t of BOLTS) { const [x, y] = wall(t, BOLTR); b.add(lathe([[.3, 4], [.64, 4], [.66, 4.02], [.66, 4.07], [.64, 4.09], [.3, 4.09], [.3, 4]], 'z', 32), 'journalW', [x, y, 0]); }   // шайбы: по ним видно, где лицо стекла
  const o = b.done(M); o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = false; m.renderOrder = 3; } }); return o;
}
const fbear = M => { const b = B().add(lathe([[1.53, 4.02], [2.76, 4.02], [2.84, 4.1], [2.84, 4.4], [2.76, 4.48], [1.92, 4.48], [1.86, 4.54], [1.86, 5.2], [1.78, 5.28], [1.53, 5.28], [1.53, 4.02]], 'z', 64), 'aluW').add(tube(1.51, 1.6, 4, 5.31, 'z', 48, .02), 'bronze').add(lathe([[0, 1.7], [.24, 1.7], [.24, 2.1], [.42, 2.2], [.42, 2.75], [.36, 2.82], [0, 2.82]], 'y', 28), 'brass', [0, 0, 4.86]).add(cyl(.26, .26, .02, 'y', 20), 'dark', [0, 2.825, 4.86]); return b.done(M); };
const pulley = M => { const b = B().add(lathe([[1.22, 5.75], [1.9, 5.75], [2.3, 5.95], [2.6, 5.95], [2.66, 6.02], [2.66, 6.2], [2.2, 6.6], [2.2, 6.8], [2.66, 7.2], [2.66, 7.38], [2.6, 7.45], [2.2, 7.45], [2.05, 7.2], [1.5, 7.2], [1.4, 7.7], [1.22, 7.7], [1.22, 5.75]], 'z', 72), 'chromeW').add(brick(.09, .34, .02), 'mark', [0, 2.42, 7.455]); for (let i = 0; i < 5; i++) b.add(cyl(.2, .2, .02, 'z', 20), 'dark', [...pol(i * TAU / 5 + .3, 1.78), 7.205]); return b.done(M); };

/* ---------- сзади: маховик, пусковой шнур ---------- */
function flywheel(M) {
  const s = new T.Shape(); s.absarc(0, 0, 6.8, 0, TAU); s.holes.push(hole(0, 0, 1.6), ...[0, 1, 2, 3, 4, 5].map(i => hole(...pol((i + .5) * TAU / 6, 4.6), 1.1)));
  const b = B().add(turned(ext(s, .7, .05, 40), 'z'), 'steelW', [0, 0, -8.6]).add(lathe([[6.6, -9.7], [7.9, -9.7], [8, -9.6], [8, -8.6], [7.8, -8.5], [7.8, -7.8], [7.7, -7.6], [6.8, -7.6], [6.6, -7.8], [6.6, -9.7]], 'z', 96), 'gearW').add(tube(1.5, 2.5, -10.05, -7.4, 'z', 48, .12), 'steelW');
  for (let i = 0; i < 72; i++) { const a = i * TAU / 72; b.add(brick(.2, .3, 1.02), 'steelW', [...pol(a, 8.08), -9.1], [0, 0, a]); }
  const w = []; for (let i = 0; i <= 24; i++) w.push(pol(PI - .9 + 1.8 * i / 24, 6.5)); for (let i = 24; i >= 0; i--) w.push(pol(PI - .9 + 1.8 * i / 24, 2.9)); b.add(ext(poly(w), .5, .07), 'gearW', [0, 0, -9.15]); for (const a of [-.55, 0, .55]) b.add(cyl(.34, .34, .22, 'z', 6), 'zinc', [...pol(PI + a, 5.7), -9.5]);
  return b.done(M);
}
function starter(M) {
  const b = B().add(lathe([[0, -13.5], [1.1, -13.5], [1.25, -13.35], [4.7, -13.1], [5.2, -12.8], [5.3, -12.3], [5.3, -11.1], [5.1, -11.1], [5.1, -12.3], [4.6, -12.8], [0, -13]], 'z', 80), 'aluW').add(cyl(1, 1, .1, 'z', 36), 'blueW', [0, 0, -13.52]);
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; b.add(ext(rounded(-.2, -1.1, .2, 1.1, .19), .03, 0, 4), 'dark', [...pol(a, 3.1), -13.235], [.072 * Math.cos(a), .072 * Math.sin(a), a]); }
  for (const a of S3) { const q = a - PI / 2, [x, y] = pol(q, 7.2); b.add(ext(rounded(-.8, -2.6, .8, 2.9, .75), .5, .08, 6), 'aluW', [x, y, -10.98], [0, 0, q]); }
  const G = GUIDE, P = PULL; b.add(tubePath([[4.6, -2.8, -11.9], [7.4, -4.6, -11.9], [11, -6.6, -11.6], [G.x - .7, G.y + .3, -10], [G.x - P.x * .6, G.y - P.y * .6, G.z - P.z * .6]], .42, 60, 14), 'aluW');
  const o = b.done(M), aim = new T.Group(), grip = new T.Group(), line = soft(M, 'ropeW'); aim.position.copy(G).multiplyScalar(K); aim.quaternion.setFromUnitVectors(V(0, 0, 1), P);
  aim.add(B().add(lathe([[.3, -.8], [.62, -.8], [.66, -.7], [.66, .1], [.95, .5], [.95, .62], [.85, .68], [.3, .3], [.3, -.8]], 'z', 36), 'chromeW').done(M)); line.geometry = new T.CylinderGeometry(.17 * K, .17 * K, K, 12, 1, true).rotateX(PI / 2).translate(0, 0, K / 2); aim.add(line);
  grip.add(B().add(lathe([[0, -2.5], [.6, -2.5], [.78, -2.3], [.72, -1.2], [.86, 0], [.72, 1.2], [.78, 2.3], [.6, 2.5], [0, 2.5]], 'x', 40), 'blueW').add(tube(.5, .8, -2.62, -2.42, 'x', 36, .05), 'chromeW').add(tube(.5, .8, 2.42, 2.62, 'x', 36, .05), 'chromeW').add(lathe([[0, -.95], [.3, -.95], [.42, -.6], [.5, -.3], [0, -.3]], 'z', 28), 'chromeW').done(M)); grip.position.z = 1.7 * K; aim.add(grip); o.add(aim); o.userData = { grip, line, aim }; grip.userData.free = true; return o;
}

/* ---------- слева: впуск, карбюратор, выпуск ---------- */
function intake(M) {
  const [cx, cy] = CARB, b = B().add(ext(cut(rounded(-2.45, -1.55, 2.45, 1.55, 1.5), hole(0, 0, 1.25), hole(-1.95, 0, .2), hole(1.95, 0, .2)), .6, .08), 'aluW', [PADL - .32, PORT, 0], X).add(tubePath([[PADL - .4, PORT, 0], [PADL - 1.3, PORT + .1, 0], [cx + .3, PORT + 1.1, 0], [cx, PORT + 2.6, 0], [cx, cy - .9, 0]], 1.28, 28, 24), 'castW');
  b.add(cyl(1.2, 1.2, .02, 'x', 32), 'dark', [PADL - .06, PORT, 0]).add(tube(1.1, 1.62, cy - 1.7, cy + .7, 'y', 40, .12), 'rubber', [cx, 0, 0]).add(tube(1.6, 1.72, cy - .1, cy + .5, 'y', 48, .03), 'zinc', [cx, 0, 0]).add(box(.7, .62, 1, .1), 'zinc', [cx - 1.95, cy + .2, 0]).add(cyl(.2, .2, .02, 'z', 18), 'dark', [cx - 2, cy + .2, .505]); return b.done(M);
}
function carb(M) {
  const [cx, cy] = CARB, b = B().add(lathe([[1, -1], [1.12, -1], [1.12, .7], [1.5, .8], [1.55, .9], [1.55, 1.3], [1.35, 1.5], [1.35, 3.6], [1.55, 3.9], [1.6, 4], [1.6, 4.35], [1.5, 4.45], [1.12, 4.45], [.95, 3], [.8, 2.2], [1, .8], [1, -1]], 'y', 56), 'castW', [cx, cy, 0]);
  b.add(cyl(1.15, 1.15, 1.9, 'y', 40), 'castW', [cx, cy + 1.95, 2.3]).add(lathe([[0, 0], [1.25, 0], [1.3, .06], [1.3, .3], [1.25, .36], [0, .36]], 'y', 40), 'aluW', [cx, cy + 2.8, 2.3]).add(lathe([[0, -.45], [.32, -.45], [.42, -.35], [.42, 0], [1, .12], [1.15, .3], [0, .3]], 'y', 32), 'brass', [cx, cy + .75, 2.3]).add(box(1.5, 1.7, 1.2, .3), 'castW', [cx, cy + 2.2, 1.4]); for (const s of [-1, 1]) b.add(cyl(.14, .14, .16, 'y', 18), 'brass', [cx + s * .85, cy + 3.2, 2.75]);
  b.add(cyl(.2, .2, 4.2, 'x', 20), 'steelW', [cx - .2, cy + 1.9, 0]).add(ext(poly([[-.4, -.4], [.4, -.4], [.42, .3], [.2, 1.5], [-.2, 1.5], [-.42, .3]]), .16, .03), 'brass', [cx - 2.1, cy + 1.9, 0], X).add(cyl(.16, .16, .4, 'x', 16), 'brass', [cx - 2.25, cy + 3.2, 0]).add(cyl(.3, .3, .18, 'x', 6), 'brass', [cx - 2.26, cy + 1.9, 0]);
  b.add(cyl(.28, .28, .9, 'z', 20), 'brass', [cx + .1, cy + 2.9, -1.7]).add(lathe([[0, -3], [.2, -3], [.29, -2.8], [.2, -2.6], [.29, -2.4], [.2, -2.2], [.2, -1.6], [0, -1.6]], 'z', 20), 'brass', [cx + .1, cy + 2.9, 0]).add(cyl(.22, .22, .5, 'x', 6), 'brass', [cx + 1.5, cy + 1.7, .5]).add(cyl(.93, .93, .04, 'y', 36), 'brass', [cx, cy + 2.45, 0], [.5, 0, 0]);
  return b.done(M);
}
const horn = M => { const [cx, cy] = CARB, y = cy + 4.5, b = B().add(lathe([[1.05, y - .7], [1.1, y - .7], [1.12, y], [1.72, y + .02], [1.78, y + .1], [1.78, y + .62], [1.7, y + .7], [1.34, y + .74], [1.32, y + 1.5], [1.5, y + 2.5], [1.95, y + 3.2], [2.6, y + 3.55], [2.72, y + 3.5], [2.74, y + 3.62], [2.6, y + 3.72], [1.85, y + 3.35], [1.36, y + 2.6], [1.15, y + 1.6], [1.05, y - .7]], 'y', 72), 'chromeW', [cx, 0, 0]).add(knurl(1.83, y + .14, y + .58, 48, 2, .05, 'y'), 'chromeW', [cx, 0, 0]); return b.done(M); };
function exhaust(M) {
  const b = B().add(ext(cut(rounded(-1.6, -2.75, 1.6, 2.75, 1.5), hole(0, 0, 1.2), hole(0, 2.1, .2), hole(0, -2.1, .2)), .6, .08), 'steelW', [PADL - .32, -PORT, 0], X).add(tubePath([[PADL - .3, -PORT, 0], [PADL - 1.5, -PORT, -.1], [PADL - 3, -PORT - .15, -1.2], [PADL - 3.6, -PORT - .5, -3.2], [PADL - 3.6, -PORT - .9, -5.4]], 1.2, 36, 24), 'pipeW');
  b.add(cyl(1.16, 1.16, .02, 'x', 32), 'dark', [PADL - .06, -PORT, 0]).add(tubePath([[PADL - .55, -PORT, 0], [PADL - 1.5, -PORT, -.1], [PADL - 1.9, -PORT - .02, -.3]], 1.215, 14, 28), 'hotW').add(tube(1.1, 1.36, -.12, .12, 'x', 40, .05), 'pipeW', [PADL - .72, -PORT, 0]);
  const c = new T.Group(); c.add(B().add(lathe([[1.1, -.3], [1.34, -.3], [1.38, 0], [1.3, .2], [2, 5.4], [2.1, 5.5], [2.12, 5.75], [1.9, 5.75], [1.8, 5.4], [1.1, .2], [1.1, -.3]], 'z', 56), 'pipeW').add(cyl(1.78, 1.78, .02, 'z', 40), 'dark', [0, 0, 4.9]).done(M)); c.position.set(...at(PADL - 3.6, -PORT - .9, -5.2)); c.quaternion.setFromUnitVectors(V(0, 0, 1), V(0, -.13, -1).normalize()); const o = b.done(M); o.add(c); return o;
}

/* ---------- справа и сверху: свечи, катушка, бак ---------- */
const plug = i => M => {
  const y = PLUGS[i], b = B().add(cyl(.5, .5, 2.7, 'x', 28), 'zinc', [11.4, y, 0]).add(tube(.5, .9, 12.72, 12.86, 'x', 36, .04), 'goldW', [0, y, 0]).add(cyl(.82, .82, .32, 'x', 36), 'zinc', [13, y, 0]).add(cyl(.95, .95, .85, 'x', 6), 'zinc', [13.55, y, 0]).add(lathe([[0, 13.9], [.74, 13.9], [.74, 14.1], [.6, 14.25], [.56, 14.3], [.56, 16.3], [.4, 16.5], [0, 16.5]], 'x', 36), 'porcelain', [0, y, 0]);
  for (let k = 0; k < 4; k++) b.add(new T.TorusGeometry(.56, .05, 6, 24), 'porcelain', [14.7 + k * .36, y, 0], X); for (let k = 0; k < 11; k++) b.add(new T.TorusGeometry(.5, .045, 4, 20), 'zinc', [10.2 + k * .21, y, 0], X); b.add(lathe([[0, 16.4], [.22, 16.4], [.3, 16.6], [.3, 17], [.22, 17.15], [0, 17.15]], 'x', 24), 'zinc', [0, y, 0]).add(cyl(.12, .12, .5, 'x', 16), 'steelW', [9.95, y, 0]).add(tubePath([[10.1, y + .42, 0], [9.75, y + .42, 0], [9.68, y + .3, 0], [9.68, y - .1, 0]], .075, 16, 8), 'steelW');
  const o = b.done(M), w = B().add(tube(.98, 1.32, 13.15, 18.2, 'x', 6, .06), 'chromeW').add(lathe([[0, 18], [1.25, 18], [1.25, 18.3], [.62, 18.9], [.62, 20.8], [0, 20.8]], 'x', 36), 'chromeW').add(cyl(.42, .42, 9, 'z', 24), 'chromeW', [20.2, 0, 0]).add(new T.SphereGeometry(.56, 20, 14), 'chromeW', [20.2, 0, 4.5]).add(new T.SphereGeometry(.56, 20, 14), 'chromeW', [20.2, 0, -4.5]).done(M); w.position.y = y * K; w.visible = false; w.traverse(m => { m.userData.noBox = m.userData.noGhost = true; }); w.userData.free = true; o.add(w); o.userData.wrench = w; return o;
};
function coil(M) {
  const [x, y, z] = COIL, b = B().add(box(3.6, 3.5, 2.6, .35), 'blackW', [x, y, z + 1.9]); for (let i = 0; i < 9; i++) b.add(brick(4.5, .13, 1.5), 'steelW', [x, y - .72 + i * .18, z + 1.9]);
  b.add(ext(cut(rounded(-1.1, -3.1, 1.1, 3.1, .8), hole(0, 2.5, .2), hole(0, -2.5, .2)), .3, .05), 'zinc', [x - 1.6, y, z + .5]);
  for (const s of [0, 1]) b.add(lathe([[0, 0], [.72, 0], [.66, .9], [.5, 1.1], [0, 1.1]], 'x', 32), 'blackW', [x + 1.75, y + (s ? -.95 : .95), z + 1.9]); return b.add(new T.PlaneGeometry(2.4, 1.2), 'markW', [x + .1, y + .1, z + 3.21]).done(M);
}
const LEAD = i => k => { const y = PLUGS[i], [cx, cy, cz] = COIL, a = [cx + 2.6, cy + (i ? -.95 : .95), cz + 1.9], e = [17.9 + 3.2 * (1 - k), y + 1.6 * (1 - k), 1 * (1 - k)]; return { a, e, pts: [a, [a[0] + 1.6, a[1] - .15, a[2] + .2], [cx + 5.6 + i * -.5, mix(a[1], y, .42), -1.4], [e[0] + 1.6, y + (e[1] - y) + .7, e[2] - .35], e] }; };
function leads(M) {
  const o = new T.Group(), L = [0, 1].map(i => { const m = soft(M, 'leadW'), boot = B().add(lathe([[0, -2.9], [.86, -2.9], [.9, -2.7], [.84, -1.2], [.72, -.9], [.6, .2], [.42, .5], [0, .5]], 'x', 32), 'rubber').done(M), cap = B().add(lathe([[0, -.2], [.62, -.2], [.62, .5], [.44, .9], [0, .9]], 'x', 28), 'rubber').done(M); o.add(m, boot, cap); return { m, boot, cap }; }); o.userData.leads = L; lead(o, [1, 1]); return o;
}
function lead(o, ks) { o.userData.leads.forEach((l, i) => { const q = LEAD(i)(ks[i]); cable(l.m, q.pts, .3); l.boot.position.set(...q.e.map(v => v * K)); l.cap.position.set(...q.a.map(v => v * K)); }); }
function tank(M) {
  const [x, y, z] = TANK, b = B().add(lathe([[0, -7.4], [1.2, -7.35], [2.2, -7.1], [2.62, -6.7], [2.72, -6.2], [2.72, 6.2], [2.62, 6.7], [2.2, 7.1], [1.2, 7.35], [0, 7.4]], 'x', 72), 'blueW', [x, y, z]);
  for (const s of [-1, 1]) { const px = s * 4.4; b.add(tube(2.74, 2.86, px - .55, px + .55, 'x', 72, .04), 'aluW', [0, y, z]).add(ext(rounded(-1, -4.6, 1, 3.4, .5), .4, .06, 5), 'aluW', [px, 16.6, -5.1], [PI / 2, 0, 0]).add(ext(poly([[-2, 0], [2, 0], [1.2, 1.1], [-1.2, 1.1]]), 1, .08), 'aluW', [px, 16.7, z], [0, PI / 2, 0]); }
  b.add(lathe([[0, 0], [1.05, 0], [1.05, .5], [0, .5]], 'y', 40), 'aluW', [x + 2.6, y + 2.55, z]).add(cyl(.85, .85, .02, 'y', 32), 'dark', [x + 2.6, y + 3.06, z]);
  b.add(lathe([[0, 0], [.42, 0], [.42, -.5], [.3, -.6], [.3, -1.3], [0, -1.3]].reverse(), 'y', 24), 'brass', [x - 6.2, y - 1.95, z]).add(cyl(.34, .34, 1, 'z', 6), 'brass', [x - 6.2, y - 3, z]).add(ext(link2(), .18, .04), 'brass', [x - 6.2, y - 3, z + .75], [0, 0, .5]).add(lathe([[0, 0], [.2, 0], [.28, -.2], [.2, -.4], [.28, -.6], [.2, -.8], [0, -.9]].reverse(), 'y', 20), 'brass', [x - 6.2, y - 3.2, z]);
  const o = b.done(M), h = soft(M, 'hoseW'), cap = new T.Group(); cap.add(B().add(lathe([[0, 0], [1.2, 0], [1.28, .1], [1.28, .65], [1.18, .75], [.4, .8], [0, .8]], 'y', 44), 'brass').add(knurl(1.33, .12, .62, 36, 2, .05, 'y'), 'brass').done(M)); cap.position.set(...at(x + 2.6, y + 3.05, z)); cap.userData.free = true; o.add(cap); o.userData.cap = cap; const clip = [0, 1].map(() => B().add(tube(.44, .54, -.2, .2, 'y', 28, .03), 'zinc').done(M)); o.add(h, ...clip); o.userData.hose = h; o.userData.clip = clip; hose(o, 1); return o;
}
const link2 = () => { const s = rounded(-.3, -.3, 1.5, .3, .29); return s; };
function hose(o, k) {
  const [x, y, z] = TANK, [cx, cy] = CARB, a = [x - 6.2, y - 3.7, z], e = [cx + .1 + 1.2 * (1 - k), cy + 2.9 + .9 * (1 - k), -2.5 - 2 * (1 - k)]; cable(o.userData.hose, [a, [a[0], a[1] - 1.4, a[2]], [mix(a[0], cx, .45), cy + 3.2, z - .5], [e[0] + .6, e[1] - .1, e[2] - 2.4], [e[0], e[1], e[2] - .9], [e[0], e[1], e[2]]], .4);
  const [p, q] = o.userData.clip; p.position.set(...a.map(v => v * K)); q.position.set(e[0] * K, e[1] * K, (e[2] - .45) * K); q.rotation.x = PI / 2;
}

const MAKE = { base, rear, rhouse, shaft, rotor, seal1: seal(0), seal2: seal(1), seal3: seal(2), sides, sgear, window: window_, fbear, pulley, flywheel, starter, intake, carb, horn, exhaust, plug1: plug(0), plug2: plug(1), coil, tank, leads };
const O = at(0, 0, 0), HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, O])); for (const k of ['rotor', 'seal1', 'seal2', 'seal3', 'sides']) HOME[k] = at(0, E, 0);

/* ---------- порядок сборки ---------- */
const v = (az, el, r, x = 0, y = 0, z = 0, h = 1.05) => ({ az, el, r, h, t: at(x, y, z) }), UP = [0, 1, 0], FW = [0, 0, 1], BACK = [0, 0, -1], LEFT = [-1, 0, 0], RIGHT = [1, 0, 0];
const FRONT = v(-22, 12, 4, 0, 0, 0), rs = a => { const [x, y] = pol(a - PI / 2, 9.4); return [x, y]; }, tip = (a, r, z) => { const [x, y] = pol(a, r); return at(x, y + E, z); };
const apex = (i, task, tip_) => { const [x, y] = pol(APEX[i], 9.6), c = click([0, 0, .32], { points: [{ p: tip(APEX[i], 10.3, 2.5), d: FW }], task: 'Push it in until it clicks', time: .55, snd: 'rseal' }); return { name: 'Apex seal', task, tip: tip_, first: 'apex seal', snd: 'thin', twin: 'apex', needs: ['rotor'], ins: [0, 0, 2.2], show: [.5, -.9, .4], view: i ? v(i === 1 ? 14 : -14, 12, 2.3, x * .7, 3.6, 1) : v(-14, 12, 2, x, 7.4, 1), ...c }; };
const sparkplug = (i, name, task, tip_) => ({ name, task, tip: tip_, first: name.toLowerCase(), snd: 'plug', needs: ['exhaust'], ins: [2.4, 0, 0], show: [.2, -.6, 0], view: v(-48, 14, 2.7, 13, 2.4, 0), twist: { d: RIGHT, travel: .72, turns: 4, time: 1.5, task: 'Start it by hand' }, then: s => { s.wr = i + 1; s.wa = 0; },
  turn: { var: 'wa', free: true, axis: RIGHT, dir: -1, hub: at(20.2, PLUGS[i], 0), dial: at(20.4, PLUGS[i], 0), r: 1.15, reach: 2.6, turns: 1, clicks: 8, tick: 'cratch', end: 'tight', task: 'Tighten it with the wrench', tip: i ? '' : 'One turn squeezes the copper washer', view: v(-44, 14, 2.9, 14.5, .6, 0) } });
const LEVEL = {
  overview: v(-27, 12, 5.35, .6, 2, 0, 1.12), title: v(-27, 11, 5.5, .6, 2.4, 0, 1.2), play: v(-24, 10, 5.3, .4, 1.4, 0, 1.05), idle: 'Pull the cord', wonTitle: 'It runs!', wonWait: 3.4, won: ['It runs!', 'Three sparks per turn of the triangle'],
  trays: [['base', 'rear', 'rhouse'], ['shaft', 'rotor'], ['seal1', 'seal2', 'seal3'], ['sides', 'sgear', 'window'], ['fbear', 'pulley'], ['flywheel', 'starter'], ['intake', 'carb', 'horn'], ['exhaust', 'plug1', 'plug2'], ['coil', 'tank', 'leads']],
  service: [
    { id: 'oil', tool: 'oil', time: 1, task: 'Oil the front bearing', tip: 'Press on the little brass cup', view: v(-24, 22, 3.1, 0, 4.4, 4), points: [{ p: at(0, 2.85, 4.86), d: UP }] },
    { id: 'fuel', tool: 'fuel', time: 2.4, task: 'Fill the tank', tip: 'Press on the filler', on: (s, P, k) => { s.cap = k; }, view: v(-20, 20, 3.4, 3, 21, -4), points: [{ p: at(TANK[0] + 2.6, TANK[1] + 3.1, TANK[2]), d: UP }] },
  ],
  start: { touch: true, task: 'Pull the starter cord', tip: 'Drag the handle down, or press and hold', hub: at(GUIDE.x, GUIDE.y, GUIDE.z + 2), r: .7, view: v(-24, 12, 5.2, 2.4, 0, 0, 1.05) },
  parts: {
    base: { name: 'Stand', task: 'Start with the stand', tip: 'The colored dots name the four strokes', first: 'stand', snd: 'base', take: 'steel', heavy: true, needs: [], ins: [0, 1.8, 0], show: [.5, -.4, 0], view: v(-26, 24, 4.9, 0, -12, 0) },
    rear: { name: 'Rear housing', task: 'Stand the rear housing on it', first: 'rear housing', snd: 'iron', take: 'steel', heavy: true, needs: ['base'], ins: [0, 0, 2.6], via: [[0, .5, 2.4], [0, 0, 1.6]], show: [.15, -.5, 0], view: v(-26, 14, 5, 0, -1, 0), bolts: [-9, 9].map(x => ({ p: at(x, -13.8, -2.6), d: FW, s: .85, len: 1.3, view: v(x < 0 ? 20 : -20, 14, 3.2, x * .62, -7, 0) })) },
    rhouse: { name: 'Rotor housing', task: 'Set the rotor housing', tip: 'The chrome curve is called a trochoid', first: 'rotor housing', snd: 'iron', take: 'steel', heavy: true, needs: ['rear'], ins: [0, 0, 2.6], show: [.15, -.5, 0], view: v(-26, 12, 4.4, 0, 0, 0), tap: { points: DOWEL.map(t => at(...wall(t, BOLTR), 2.5)), d: FW, travel: .3, end: 'iron', task: 'Tap it onto the two pins' } },
    shaft: { name: 'Eccentric shaft', task: 'Slide the shaft into the back', tip: 'The big round lobe sits off center', first: 'shaft', snd: 'shaft', take: 'steel', heavy: true, slow: true, needs: ['rhouse'], ins: [0, 0, 4.4], rail: 3.2, show: [.3, -.9, 0], view: v(-38, 16, 4.6, 0, 0, 3), detents: { at: [.35, .6, .82], snd: 'rail' } },
    rotor: { name: 'Rotor', task: 'Slide the rotor onto the lobe', tip: 'One triangle instead of three pistons', first: 'rotor', snd: 'mesh', take: 'steel', heavy: true, needs: ['shaft'], ins: [0, 0, 3], show: [.2, -.6, 0], view: v(-24, 14, 4, 0, .4, 1), rock: { axis: FW, d: FW, a: .05, travel: .6, hub: at(0, E, 3), n: 5, tick: 'rail', snd: 'shaft', task: 'Rock it home onto the bearing' } },
    seal1: apex(0, 'Slide a seal into the top corner', 'A wavy spring presses it to the wall'), seal2: apex(1, 'The second seal, lower left', 'Each one scrapes along the chrome'), seal3: apex(2, 'And the last corner', 'Three seals, three separate chambers'),
    sides: { name: 'Side seals', task: 'Lay in the side seals', tip: 'They keep gas off the flat faces', first: 'side seals', snd: 'thin', take: 'thin', needs: ['seal1', 'seal2', 'seal3'], ins: [0, 0, 2.2], show: [.2, -.6, 0], view: v(-18, 14, 3.2, 0, 1, 1), ...click([0, 0, .1], { points: APEX.map(a => ({ p: tip(a + PI / 3, 6.8, 2.5), d: FW })), task: 'Press each side home', time: .45, snd: 'rseal' }) },
    sgear: { name: 'Fixed gear', task: 'Fit the gear that never turns', first: 'fixed gear', snd: 'camgear', needs: ['sides'], ins: [0, 0, 2.4], show: [.3, -.7, 0], view: v(-14, 10, 2.8, 0, .6, 2), align: { key: 'camOff', axis: FW, hub: at(0, 0, 2.4), off: 1, lift: .42, dir: FW, teeth: 24, win: .07, reach: 1.9, marks: [['rotor', at(0, -5.02, 2.3)], ['sgear', at(0, -2.52, 2.35)]], tick: 'tooth', snd: 'mesh', task: 'Bring the white dots together', tip: 'The rotor rolls around these 24 teeth', view: v(-8, 6, 2.25, 0, 2, 2) } },
    window: { name: 'Window', task: 'Close it with the clear window', tip: 'A real engine has cast iron here', first: 'window', snd: 'wcrystal', take: 'thin', heavy: true, needs: ['sgear'], ins: [0, 0, 2.6], show: [.15, -.5, 0], view: v(-24, 12, 4.2, 0, 0, 1), bolts: BOLTS.map(t => ({ p: at(...wall(t, BOLTR), ZW + .09), d: FW, s: .75, len: 2.9, look: 'zinc' })), star: true },
    fbear: { name: 'Front bearing', task: 'Slip the front bearing on', tip: 'Its screws also hold the fixed gear', first: 'front bearing', snd: 'rodcap', take: 'brass', needs: ['window'], ins: [0, 0, 2], show: [.3, -.7, 0], view: v(-20, 12, 2.4, 0, 2.6, 4), bolts: GS.map(a => ({ p: at(...pol(a, 2.2), 4.48), d: FW, s: .42, len: 1.5, look: 'zinc' })),
      turn: { axis: FW, dir: -1, hub: at(0, 0, 5), dial: at(0, 0, 8), r: 1.35, reach: 3.6, turns: 1, clicks: 12, tick: 'cratch', end: 'tight', task: 'Turn the shaft and watch', tip: 'One chamber opens, another squeezes', view: v(-16, 9, 3.9, 0, -.6, 2) } },
    pulley: { name: 'Front pulley', task: 'Push on the front pulley', first: 'front pulley', snd: 'pulley', take: 'steel', needs: ['fbear'], ins: [0, 0, 1.8], show: [.3, -.7, 0], view: v(-26, 12, 2.7, 0, 1.6, 5), tap: { points: [at(0, 1.9, 7.3)], d: FW, travel: .35, end: 'pulley', task: 'Tap it over the key' }, bolts: [{ p: at(0, 0, 7.84), d: FW, s: .6, look: 'wide' }] },
    flywheel: { name: 'Flywheel', task: 'Mount the flywheel at the back', tip: 'The heavy side balances the rotor', first: 'flywheel', snd: 'wheel', take: 'steel', heavy: true, needs: ['pulley'], ins: [0, 0, -2.6], show: [.2, 2.6, 0], view: v(152, 14, 4.2, 0, 0, -8), rock: { axis: FW, d: BACK, a: .22, travel: .55, hub: at(0, 0, -10), n: 4, tick: 'rail', snd: 'wheel', task: 'Wiggle it onto the key' }, bolts: [{ p: at(0, 0, -10.05), d: BACK, s: 1, look: 'wide', view: v(152, 14, 3, 0, 0, -9) }] },
    starter: { name: 'Pull starter', task: 'Cover it with the pull starter', first: 'pull starter', snd: 'case', take: 'steel', needs: ['flywheel'], ins: [0, 0, -2.2], show: [.2, 2.6, 0], view: v(152, 14, 4.8, 1.6, -.5, -9), bolts: S3.map(a => ({ p: at(...rs(a), -11.23), d: BACK, s: .6 })) },
    intake: { name: 'Intake pipe', task: 'Bolt the intake to the upper port', tip: 'No valves, the rotor opens the port', first: 'intake pipe', snd: 'carb', take: 'steel', needs: ['starter'], ins: [-2.2, 0, 0], show: [.2, .5, 0], view: v(62, 14, 3, -12, 4.4, 0), bolts: [1.95, -1.95].map(z => ({ p: at(PADL - .62, PORT, z), d: LEFT, s: .5, view: v(z > 0 ? 56 : 112, 16, 2.6, -13.4, 5, 0) })) },
    carb: { name: 'Carburetor', task: 'Set the carburetor on top', first: 'carburetor', snd: 'carb', take: 'brass', needs: ['intake'], ins: [0, 2.2, 0], show: [.3, .5, 0], view: v(34, 14, 2.8, -13, 9, 0), rock: { axis: FW, d: UP, a: .09, travel: .36, hub: at(CARB[0], CARB[1] + .6, 0), n: 4, tick: 'twist', snd: 'piston', task: 'Work it into the rubber sleeve' }, bolts: [{ p: at(CARB[0] - 2, CARB[1] + .2, .5), d: FW, s: .4, view: v(24, 12, 2, -14.6, 9, 1) }] },
    horn: { name: 'Air horn', task: 'Top it with the air horn', first: 'air horn', snd: 'wbezel', needs: ['carb'], ins: [0, 1.7, 0], show: [.5, .3, 0], view: v(34, 18, 2.6, -13.6, 11.6, 0), twist: { d: UP, travel: .17, turns: 3, time: 1.5, task: 'Screw the horn down' } },
    exhaust: { name: 'Exhaust pipe', task: 'Hang the exhaust below it', tip: 'Burnt gas leaves through the lower port', first: 'exhaust pipe', snd: 'muffler', take: 'steel', heavy: true, needs: ['horn'], ins: [-2.2, 0, 0], show: [.2, .6, 0], view: v(58, 10, 3.4, -12.4, -3.4, -2), bolts: [2.1, -2.1].map(y => ({ p: at(PADL - .62, -PORT + y, 0), d: LEFT, s: .5, view: v(50, y > 0 ? 16 : 2, 2.9, -15.4, -3.2, 0) })) },
    plug1: sparkplug(0, 'Spark plug', 'Offer up the upper spark plug', 'A long chamber needs two plugs'), plug2: sparkplug(1, 'Spark plug', 'And the lower one', 'This one fires a moment earlier'),
    coil: { name: 'Ignition coil', task: 'Bolt on the ignition coil', first: 'ignition coil', snd: 'case', needs: ['plug1', 'plug2'], ins: [0, 0, 2], show: [.2, -.5, 0], view: v(-20, 14, 2.8, 11.6, 7.6, 0), bolts: [2.5, -2.5].map(y => ({ p: at(COIL[0] - 1.6, COIL[1] + y, COIL[2] + .65), d: FW, s: .45 })) },
    tank: { name: 'Fuel tank', task: 'Sit the tank on its brackets', first: 'fuel tank', snd: 'tank', take: 'thin', heavy: true, needs: ['coil'], ins: [0, 2, 0], show: [.3, -.4, 0], view: v(-24, 20, 4, -2, 16.6, -2), fit: o => hose(o, 0), fitted: o => hose(o, 1), press: { points: [{ p: at(CARB[0] + .1, CARB[1] + 2.9, -2.6), d: BACK, view: v(128, 26, 2.8, -13, 11.6, -3) }], task: 'Push the fuel hose on', time: .8, snd: 'cap', move: (o, k) => hose(o, k[0]) }, bolts: [-4.4, 4.4].map(x => ({ p: at(x, 16.8, -2.5), d: UP, s: .55, look: 'wing', view: v(-14, 28, 2.8, x * .6, 17.4, -3) })) },
    leads: { name: 'Plug leads', task: 'Clip the leads to the coil', first: 'plug leads', snd: 'cap', needs: ['tank'], ins: [1.8, .6, 0], show: [.2, -.5, 0], view: v(-34, 14, 3.1, 13, 4, 0), fit: o => lead(o, [0, 0]), fitted: o => lead(o, [1, 1]), press: { points: [0, 1].map(i => ({ p: at(17.9, PLUGS[i], 0), d: RIGHT })), task: 'Push the caps onto the plugs', time: .55, snd: 'cap', move: (o, k) => lead(o, k) } },
  },
};
LEVEL.order = LEVEL.trays.flat();

/* ---------- газ в камерах, кинематика, запуск ---------- */
const NG = 44, IDLE = 6, TOP = 25, SPOOL = 9.5, rpmOf = w => 900 + (w - IDLE) / (TOP - IDLE) * 8100, SEQ = [TINT.fire, TINT.waste, TINT.intake, TINT.squeeze], THICK = [[.95, .6], [.62, .5], [.34, .6], [.6, .95]], GF = Array.from({ length: NG + 1 }, (_, i) => flank(i / NG, 0));
class Gas {      // три камеры одной сеткой: внутри бок ротора, снаружи стенка, цвет по такту
  constructor(M) {
    const g = this.g = new T.BufferGeometry(), n = 3 * (NG + 1) * 2, idx = []; this.P = new Float32Array(n * 3); this.C = new Float32Array(n * 4); g.setAttribute('position', new T.BufferAttribute(this.P, 3)); g.setAttribute('color', new T.BufferAttribute(this.C, 4));
    for (let c = 0; c < 3; c++) for (let i = 0; i < NG; i++) { const a = (c * (NG + 1) + i) * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setIndex(idx); const m = this.m = new T.Mesh(g, M.gasW); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; m.userData.noBox = true;
  }
  set(th, tint, live, z = 2.05) {
    this.m.visible = tint > .01 || live > .01; if (!this.m.visible) return; const { P, C } = this, r = -th / 3, c = Math.cos(r), s = Math.sin(r), [ox, oy] = center(-th); let j = 0, q = 0;
    for (let i = 0; i < 3; i++) {
      const ph = phase(th, i), k = Math.floor(ph / 270) % 4, u = ph / 270 - k, f = ease(u * 270 / 45), a = SEQ[k], b = SEQ[(k + 3) % 4], th0 = mix(...THICK[k], u), th1 = THICK[(k + 3) % 4][1], al = mix(th1, th0, f), hot = k ? 0 : (1 - ease(ph / 150)) * ease(ph / 14), ca = Math.cos(i * TAU / 3), sa = Math.sin(i * TAU / 3);
      for (let n = 0; n <= NG; n++) {
        const [fx, fy] = GF[n], lx = fx * ca - fy * sa, ly = fx * sa + fy * ca, x = lx * c - ly * s + ox, y = lx * s + ly * c + oy, w = wall(r + i * TAU / 3 + n / NG * TAU / 3, SEAL - .01), end = Math.min(1, Math.min(n, NG - n) / 2);
        for (const [px, py] of [[x, y], w]) { P[j++] = px * K; P[j++] = py * K; P[j++] = z * K; const near = hot * Math.exp(-((py - .3) ** 2) / 14), A = tint * al + (k ? 0 : live * (1 - ease(ph / 170)) * .85); C[q++] = mix(mix(b[0], a[0], f), 1, near); C[q++] = mix(mix(b[1], a[1], f), .9, near); C[q++] = mix(mix(b[2], a[2], f), .55, near); C[q++] = clamp(A + near * .4, 0, .96) * (.55 + .45 * end); }
      }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true;
  }
}
// когда мотор собран, неподвижные детали и болты рисуются одной сеткой на материал: втрое меньше вызовов
function weld(into, list) {
  const by = new Map(), inv = into.matrixWorld.clone().invert(), hid = []; for (const o of list) o.traverse(m => { if (!m.isMesh || !m.visible || m.material.transparent || !m.geometry.attributes.grain) return; for (let q = m; q !== o.parent; q = q.parent) if (q.userData.free) return; const k = m.material.uuid + m.castShadow; if (!by.has(k)) by.set(k, []); by.get(k).push(m); });
  const g = new T.Group(); g.userData.weld = true; for (const L of by.values()) {
    const geo = L.map(m => { const c = m.geometry.clone(), q = c.attributes.grain, M = inv.clone().multiply(m.matrixWorld), t = V(); c.applyMatrix4(M); for (let i = 0; i < q.count; i++) { t.set(q.getX(i), q.getY(i), q.getZ(i)); if (t.lengthSq() > .5) { t.transformDirection(M); q.setXYZ(i, t.x, t.y, t.z); } } if (!c.index) c.setIndex(Array.from({ length: c.attributes.position.count }, (_, i) => i)); return c; });
    const m = new T.Mesh(T.mergeGeometries(geo), L[0].material); geo.forEach(c => c.dispose()); m.castShadow = L[0].castShadow; m.receiveShadow = true; g.add(m); for (const q of L) { q.visible = false; hid.push(q); }
  }
  into.add(g); return () => { g.removeFromParent(); g.children.forEach(m => m.geometry.dispose()); for (const q of hid) q.visible = true; };
}
const STILL = ['base', 'rear', 'rhouse', 'sgear', 'window', 'fbear', 'starter', 'intake', 'carb', 'horn', 'exhaust', 'plug1', 'plug2', 'coil', 'tank', 'leads'], TURNS = ['rotor', 'seal1', 'seal2', 'seal3', 'sides'], SPINS = ['shaft', 'pulley', 'flywheel'];
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.gas = new Gas(mats); parts.rhouse.obj.add(this.gas.m); this.reset(); }
  neat(on) { if (on === !!this.join) return; if (!on) { this.join.forEach(f => f()); this.join = null; return; } const o = this.p, at0 = l => l.map(id => o[id].obj); o.base.obj.parent.updateWorldMatrix(true, true); this.join = [weld(o.rear.obj, at0(STILL)), weld(o.rotor.obj, at0(TURNS)), weld(o.shaft.obj, at0(SPINS))]; }
  reset() { this.neat(false); Object.assign(this, { th: 0, w: 0, ready: false, running: false, camOff: 0, wa: 0, wr: 0, cap: 0, trim: .06, foot: 0, held: 0, strokes: false, slow: false, tint: 0, peek: 0, live: 0, cord: 0, was: 0, auto: 0, down: null, pulls: 0, rich: 0, fires: 0, puff: 0, tried: 0, top: 0, shown: 0 }); }
  stop() { this.neat(false); this.running = false; this.pulls = this.fires = this.rich = this.auto = 0; this.down = null; }
  run() { Object.assign(this, { running: true, ready: true, w: IDLE + 2 }); }
  hand(d, t) { if (t.var === 'wa') this.wa -= d; else { this.th -= d; this.peek = 1.1; } return d; }
  kick() { if (!this.running && this.ready && !this.auto && !this.down) this.auto = .001; }
  progress() { return this.running ? 1 : clamp((this.pulls + this.cord) / 3, 0, .98); }
  spark() {      // вспышка раз в оборот вала
    this.live = 1; if (this.slow) { this.b.sound('hit', .5, .62); this.b.buzz(8); this.smoke(1); return; }
    if (this.running || !this.rich) return; this.rich--; this.fires++; this.b.sound('hit', .85, .78 + this.fires * .05); this.b.buzz(18); this.b.shake(.45); this.smoke(3); this.w = Math.max(this.w, 10) + 1.6; if (this.fires >= 4) { this.running = true; this.foot = .55; this.b.started(); }
  }
  smoke(n) { this.b.smoke(n, at(PADL - 3.6, -PORT - 1.8, -11.4), .6, .3); }
  rope(dt) {      // шнур: палец тянет сам, а короткое нажатие делает рывок целиком
    const d = this.down; if (d && !d.moved && (d.t += dt) > .16 && !this.auto) this.auto = .001;
    if (this.auto) { this.auto += dt; const t = this.auto; this.cord = t < .42 ? ease(t / .42) : Math.max(0, 1 - ease((t - .42) / .34)); if (t > .76) this.auto = 0; } else if (d?.moved) this.cord += (d.goal - this.cord) * (1 - Math.exp(-dt * 26)); else this.cord = Math.max(0, this.cord - dt * 3.4);
    const g = (this.cord - this.was) / Math.max(dt, 1e-3); if (g > .05) { const w = Math.min(15, g * SPOOL * .55); if (w > this.w) this.w = w; this.top = Math.max(this.top, this.cord); } if (g < -.2 && this.top > .55) { this.pulls++; this.top = 0; if (this.pulls >= 3) this.rich = 9; else { this.b.sound('hit', .4, .55); this.smoke(2); } } else if (g < -.2) this.top = 0;
    if (Math.floor(this.cord * 9) !== Math.floor(this.was * 9) && !this.running) this.b.sound('cratch', g > 0 ? .5 : .3, g > 0 ? 1 : 1.25); this.was = this.cord; this.pulling = g > .3 ? .16 : Math.max(0, (this.pulling || 0) - dt);
  }
  step(dt) {
    const n0 = Math.floor((this.th - PI / 2) / TAU); if (!this.p.pulley.placed && this.th > TAU - 1e-4 && this.p.rotor.placed && this.peek <= 0) this.th -= TAU; if (this.ready) this.rope(dt);
    if (this.running) { this.foot = Math.max(this.held, this.foot - dt * (this.held ? 0 : 1.6)); const g = Math.max(this.trim, this.foot), goal = this.slow ? 1.5 : IDLE + (TOP - IDLE) * g; this.w += (goal - this.w) * (1 - Math.exp(-dt * (this.slow ? 5 : goal > this.w ? 3.6 : 1.9))); }
    else { this.w *= Math.exp(-dt * (this.rich ? .5 : 2.2)); if (this.w < .05) this.w = 0; if (this.rich && this.w < 10) this.w = 10; }
    this.th += this.w * dt; if (this.th > TAU * 300 && this.running) this.th -= TAU * 300; const n1 = Math.floor((this.th - PI / 2) / TAU); if (this.w > .05 && this.ready && n1 > n0) this.spark();
    const on = this.running && !this.slow, k = clamp((this.w - IDLE) / (TOP - IDLE), 0, 1), f = ease((k - .12) / .3); this.b.loop('ridle', on ? .85 * (1 - f) : 0, .92 + k * 1.3); this.b.loop('rrev', on ? .4 * f + .5 * f * k : 0, .8 + k * .7); this.b.loop('rstart', !this.running && this.ready && this.pulling ? .8 : 0, .8 + this.w * .03);
    if (on && (this.puff -= dt) < 0) { this.puff = .42 - k * .3; this.smoke(1); } if (on && k > .45) this.b.shake(.05 + k * .1);
    this.live = Math.max(0, this.live - dt * (this.slow ? .7 : 3.2)); this.peek = Math.max(0, this.peek - dt); const goal = this.strokes || this.peek > 0 ? 1 : 0; this.tint += (goal - this.tint) * (1 - Math.exp(-dt * 6)); if (this.strokes) this.shown += dt; if (this.wr) { const t = this.p['plug' + this.wr]; this.wt = this.wa >= TAU - .01 ? (this.wt || 0) + dt : 0; if (this.wt > .5 || !t.placed) this.wr = 0; }
  }
  read() { return this.slow ? [['Shaft', '3 turns'], ['Rotor', '1 turn'], ['Sparks', '3']] : (r => [['Shaft', `${r} rpm`], ['Rotor', `${Math.round(r / 3 / 10) * 10} rpm`], ['Sparks', `${Math.round(r / 60)}/s`]])(Math.round(rpmOf(this.w) / 50) * 50); }
  lesson() {
    if (this.slow) return this.strokes ? 'Follow one color around the triangle' : 'Turn on Show strokes to color the gas';
    if (this.strokes) return this.shown < 6 ? 'Blue breathes in, orange fires' : 'Now try Slow motion'; if (this.tried < 1) return 'Slide Throttle right and listen';
    return this.held ? 'Let go and it settles back to idle' : 'Turn on Show strokes to see inside';
  }
  aim() { return this.gripAt(0).toArray(); }
  gripAt(k) { return GUIDE.clone().addScaledVector(PULL, 1.7 + k * REACH).multiplyScalar(K); }
  touch(x, y, hand) {
    const me = this; if (this.running) { const q = hand.px(V(...at(CARB[0], 12.5))); if (this.slow || Math.hypot(q.x - x, (q.y - y) * .8) > Math.max(34, 4.6 * K * hand.ppu)) return null; let y0 = y; this.held = .7; this.tried = 2; hand.buzz(12); return { move(x, y) { me.held = clamp(.7 + (y0 - y) / 160, .3, 1); }, up() { me.held = 0; } }; }
    if (!this.ready) return null; const a = hand.px(this.gripAt(this.cord)), b = hand.px(this.gripAt(1)), r = hand.px(this.gripAt(0)); if (Math.hypot(a.x - x, a.y - y) > Math.max(56, 4.2 * K * hand.ppu)) return null;
    const dx = b.x - r.x, dy = b.y - r.y, L = dx * dx + dy * dy, d = this.down = { t: 0, moved: false, goal: 0 }, c0 = this.cord; hand.buzz(10); return { move(X, Y) { if (Math.hypot(X - x, Y - y) > 8) { d.moved = true; me.auto = 0; d.goal = clamp(c0 + ((X - x) * dx + (Y - y) * dy) / L, 0, 1); } }, up() { if (!d.moved && !me.auto) me.auto = .001; me.down = null; } };
  }
  pose() {
    const o = this.p, th = this.th, live = id => o[id].placed && !o[id].loose, f = -th, [x, y] = center(f); for (const id of ['shaft', 'pulley', 'flywheel']) if (live(id)) o[id].obj.rotation.z = -th;
    for (const id of ['rotor', 'seal1', 'seal2', 'seal3', 'sides']) if (live(id)) { o[id].obj.position.set(x * K, y * K, 0); o[id].obj.rotation.z = f / 3; }
    if (o.sgear.placed) o.sgear.obj.rotation.z = this.camOff; this.gas.set(th, live('sides') ? this.tint : 0, live('sides') ? this.live * (this.running || this.fires ? 1 : 0) : 0);
    const u = o.starter.obj.userData, d = this.cord * REACH; u.grip.position.z = (1.7 + d) * K; u.line.scale.z = d + 1; for (const i of [1, 2]) { const w = o['plug' + i].obj.userData.wrench; w.visible = this.wr === i; w.rotation.x = -this.wa; w.position.x = (this.wt > .2 ? (this.wt - .2) * 14 : 0) * K; }
    this.neat(this.running && LEVEL.order.every(id => o[id].placed)); const c = o.tank.obj.userData.cap, k = this.cap > 0 && this.cap < 1 ? ease(Math.min(this.cap, 1 - this.cap) * 6) : 0; c.position.set((TANK[0] + 2.6 + k * 3.2) * K, (TANK[1] + 3.05 + Math.sin(k * PI) * 1.6 + (k > .5 ? (k - .5) * -.8 : 0)) * K, TANK[2] * K); c.rotation.z = -k * .35;
  }
}

const DULL = 'gearW steelW hotW dark mark faceW sideW goldW bronze journalW legendW sealW porcelain brass zinc markW rubber'.split(' '), make = (id, M) => { const o = MAKE[id](M), no = DULL.map(k => M[k]); o.traverse(m => { if (m.isMesh && (no.includes(m.material) || id === 'rhouse' && m.material === M.chromeW)) m.castShadow = false; }); return o; };      // мелочь тени не бросает
export const wankel = {
  id: 'wankel', short: 'Rotary', words: { apart: 'The engine will come apart into pieces.', go: 'Start', take: 'rail', heavy: 'steel' }, name: 'Rotary Engine', about: 'No pistons, one spinning triangle', price: 0, rate: 0, looks,
  level: LEVEL, make, home: HOME, Sim, body: { c: [0, -2, 0], w: 8, d: 6, low: 2.9 },
  sounds: 'base iron shaft rail mesh thin rseal camgear tooth wcrystal rodcap cratch pulley wheel case carb twist piston wbezel muffler plug cap tank screw tight tap hit rstart ridle rrev'.split(' '),
  controls: [{ label: 'Throttle', min: 0, max: 1, step: .02, value: .06, set: (s, v) => { s.trim = v; if (v > .4) s.tried = 2; } }, { label: 'Show strokes', flip: s => { s.strokes = !s.strokes; }, get: s => s.strokes }, { label: 'Slow motion', flip: s => { s.slow = !s.slow; }, get: s => s.slow }],
};
