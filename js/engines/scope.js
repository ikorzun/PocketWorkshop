// Оптический прицел 3–9×40. Миллиметры: ось Z вдоль трубы, глаз со стороны +Z, верхний барабан по Y, боковой по X.
// Внутреннюю трубку с двумя линзами собирают отдельно, под прицелом, потом она въезжает в корпус сзади.
import * as T from '../../vendor/three.js';
import { buzz } from '../audio.js';
import { cyl, lathe, ext, tube, box, brick, knurl, hole, poly, tubePath, turned, inside, click, Build } from '../kit.js';
import { caps, loadCaps, matcap, inked, texture } from '../materials.js';
import { RING, PLATE, makeView, drawLeaf, drawHole, drawPlate, drawSplash, coat, Rays } from './scope-view.js';

const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, PI = Math.PI, TAU = PI * 2, K = .028, V = (x, y, z) => new T.Vector3(x, y, z), XX = V(1, 0, 0), YY = V(0, 1, 0), ZZ = V(0, 0, 1);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, at = (x, y, z) => [x * K, y * K, z * K], ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, S = (a, b, x) => ease((x - a) / (b - a));
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

/* ---------- размеры ---------- */
const BENCH = V(0, -330, 0), PHI = 2.1, TURN = 60, CLICK = .007, SCREWA = 1.0, LEV = -.5, ELEV = 14, FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif';      // PHI — ход кольца кратности; 60 щелчков в обороте, щелчок — 7 мм на ста метрах
const zA = m => 22 + 12 * m, zB = m => 62 - 12 * m, rho = m => (.5 - m) * PHI, DROP = .15, FULL = TAU;      // места линз в трубке, поворот кольца, сколько пуля падает к тремстам, сколько крутить окуляр

/* ---------- краски ---------- */
let LOOK = null;
const ATLAS = [2048, 640], uvOf = (x, y, w, h) => [x / ATLAS[0], 1 - (y + h) / ATLAS[1], (x + w) / ATLAS[0], 1 - y / ATLAS[1]];
const marks = () => inked(...ATLAS, (g, W) => {
  // шкала барабана: 60 щелчков, каждые четыре — цифра; растёт влево
  for (let i = 0; i < TURN; i++) { const x = (1.5 - (i + .5) / TURN) % 1 * W, big = i % 4 === 0; g.fillRect(x - (big ? 3 : 2), 150 - (big ? 62 : 36), big ? 6 : 4, big ? 62 : 36); if (big) { g.font = `600 66px ${FACE}`; g.fillText(i / 4, x, 46); } }
  g.fillRect(0, 150, W, 5);
  // кольцо кратности: от −75° до +75°
  const X = m => (rho(m) / (150 / 180 * PI) + .5) * 1500; for (let n = 3; n <= 9; n++) { const x = X((n - 3) / 6); g.font = `700 96px ${FACE}`; g.fillText(n, x, 236); g.fillRect(x - 4, 296, 8, 40); if (n < 9) g.fillRect(X((n - 2.5) / 6) - 2.5, 312, 5, 24); }
  g.font = `600 84px ${FACE}`; g.textAlign = 'left'; g.fillText('3–9 × 40', 8, 430); g.font = `500 50px ${FACE}`; g.fillText('FIVE LENSES  ·  DRY NITROGEN', 420, 434); g.textAlign = 'center';
  g.font = `600 72px ${FACE}`; g.fillText('+   0   −', 1500, 430); g.lineWidth = 9; g.lineCap = 'round';
  ['UP', 'R'].forEach((t, i) => { const x = 128 + i * 256, y = 576; g.font = `700 50px ${FACE}`; g.fillText(t, x - 34, y); g.beginPath(); g.moveTo(x + 84, y); g.lineTo(x + 20, y); g.moveTo(x + 40, y - 18); g.lineTo(x + 20, y); g.lineTo(x + 40, y + 18); g.stroke(); });
});
const dialFace = () => texture(256, 256, g => { g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.lineCap = 'butt'; g.strokeStyle = '#3fa45b'; g.lineWidth = 17; g.beginPath(); g.arc(0, 0, 92, -.75, .55); g.stroke(); g.strokeStyle = '#26303a'; for (let i = 0; i <= 20; i++) { const a = 2.36 + i / 20 * 4.71; g.lineWidth = i % 5 ? 3 : 6; g.beginPath(); g.moveTo(Math.cos(a) * 104, Math.sin(a) * 104); g.lineTo(Math.cos(a) * (i % 5 ? 92 : 84), Math.sin(a) * (i % 5 ? 92 : 84)); g.stroke(); } g.fillStyle = '#26303a'; g.textAlign = 'center'; g.font = `700 40px ${FACE}`; g.fillText('N₂', 0, 74); }, { repeat: false });
function looks(M) {
  LOOK = M; if (M.bodyS) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .56, .58], ...o }), black = () => met('blackAlu', [.13, .035, 24], { tint: [1.75, 1.77, 1.86], shade: [.6, .6, .62] });
  Object.assign(M, { bodyS: black(), mountS: matcap('blackAlu', { tint: [2.05, 2.05, 2.12], shade: [.6, .6, .62] }), edgeS: met('polish', [.04, .02, 30], { tint: [1.02, 1.02, 1.05] }), flatS: matcap('rubber', { tint: [.55, .55, .58], shade: [.6, .6, .6] }), gumS: matcap('rubber', { tint: [1.0, 1.0, 1.03], shade: [.6, .6, .62] }), innS: met('satin', [.10, .05, 26], { tint: [.98, .99, 1.03] }), camS: met('brassSatin', [.15, .07, 28]), cellS: met('gilt', [.06, .03, 30], { tint: [1.1, .97, .74] }), springS: matcap('blueSteel', { tint: [1.7, 1.75, 1.5], shade: [.6, .6, .66] }), goldS: matcap('gilt', { tint: [1.35, 1.12, .7] }), frostS: matcap('porcelain', { color: 0xcfe0dc, transparent: true, opacity: .62, shade: [.75, .75, .75] }), pencilS: new T.MeshBasicMaterial({ color: 0x23262b }), chalkS: new T.MeshBasicMaterial({ color: 0xe2502a, toneMapped: false }), whiteS: matcap('porcelain', { color: 0xf4f4f0, shade: [.75, .75, .75] }), inkS: marks(), glassS: coat(), eyeS: coat([.50, .20, .86], [.10, .62, .44], .0, .22, .3), innerS: coat([.62, .36, .10], [.10, .45, .62], .03, .5), dialS: new T.MeshBasicMaterial({ map: dialFace(), toneMapped: false }), hoseS: matcap('porcelain', { color: 0xc4432c, shade: [.66, .66, .66] }), bottleS: matcap('wood', { lacquer: true, color: 0x2f3a44, shade: [.6, .6, .62] }) });
}

// картинка одна на всю вещь; глаз сдвинулся с оси — по краю набегает тень
const VIEW = makeView(), eye = new T.Vector3(), TANEL = Math.tan(ELEV / 180 * PI);
const eq = new T.Quaternion();
function eyeBox(r, sc, cam) { eye.set(0, 0, 1).transformDirection(cam.matrixWorld).applyQuaternion(this.getWorldQuaternion(eq).invert()); if (eye.z > .1) VIEW.u.box.value.set(eye.x / eye.z * 4, (eye.y / eye.z - TANEL) * 4); else VIEW.u.box.value.set(9, 9); VIEW.m.uniformsNeedUpdate = true; }

/* ---------- кирпичики ---------- */
// труба с прорезью: для каждого z — где середина прорези и её половина в радианах. Угол от +Y к +X
function slit(r0, r1, z0, z1, fn, ends = [], n = 56) {
  const zs = new Set(); for (let z = z0; z < z1; z += 2.5) zs.add(+z.toFixed(3)); zs.add(z1); for (const e of ends) for (let d = -2.6; d <= 2.6; d += .325) { const z = e + d; if (z > z0 && z < z1) zs.add(+z.toFixed(3)); } const Z = [...zs].sort((a, b) => a - b), rows = Z.map(z => fn(z)), p = [], q = [], ix = [], put = (r, a, z, nx, ny, nz) => { p.push(Math.sin(a) * r, Math.cos(a) * r, z); q.push(nx, ny, nz); return p.length / 3 - 1; };
  const A = (j, i) => rows[j][0] + rows[j][1] + (TAU - 2 * rows[j][1]) * i / n;
  for (const s of [1, -1]) { const o = p.length / 3, r = s > 0 ? r1 : r0; for (let j = 0; j < Z.length; j++) for (let i = 0; i <= n; i++) { const a = A(j, i); put(r, a, Z[j], Math.sin(a) * s, Math.cos(a) * s, 0); } for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; s > 0 ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); } }
  for (const e of [0, 1]) for (let j = 0; j < Z.length - 1; j++) { if (rows[j][1] < 1e-4 && rows[j + 1][1] < 1e-4) continue; const a = A(j, e ? n : 0), b = A(j + 1, e ? n : 0), s = e ? 1 : -1, N = V(-s * -Math.cos(a), s * -Math.sin(a), 0), dz = Z[j + 1] - Z[j], sl = (b - a) * r1 / dz; N.z = e ? -sl : sl; N.normalize(); const k = [put(r0, a, Z[j], N.x, N.y, N.z), put(r1, a, Z[j], N.x, N.y, N.z), put(r0, b, Z[j + 1], N.x, N.y, N.z), put(r1, b, Z[j + 1], N.x, N.y, N.z)]; e ? ix.push(k[0], k[2], k[1], k[1], k[2], k[3]) : ix.push(k[0], k[1], k[2], k[1], k[3], k[2]); }
  for (const e of [0, 1]) { const j = e ? Z.length - 1 : 0, s = e ? 1 : -1, o = p.length / 3; for (let i = 0; i <= n; i++) { const a = A(j, i); put(r0, a, Z[j], 0, 0, s); put(r1, a, Z[j], 0, 0, s); } for (let i = 0; i < n; i++) { const a = o + i * 2; e ? ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setIndex(ix); return turned(g, 'z');
}
const slot = (z, a, b, hw, r) => z <= a - hw || z >= b + hw ? 0 : z < a ? Math.sqrt(hw * hw - (z - a) ** 2) / r : z > b ? Math.sqrt(hw * hw - (z - b) ** 2) / r : hw / r;
// косая прорезь шириной 2w: на каждом z — откуда и докуда её видно, если провести кружок радиуса w по развёртке
const skew = (z, z0, z1, a0, a1, w, r) => { let lo = 1e9, hi = -1e9; for (let i = 0; i <= 80; i++) { const k = i / 80, d = w * w - (z - lerp(z0, z1, k)) ** 2; if (d <= 0) continue; const x = lerp(a0, a1, k) * r, h = Math.sqrt(d); lo = Math.min(lo, x - h); hi = Math.max(hi, x + h); } return hi < lo ? [rho(clamp((z - z0) / (z1 - z0), 0, 1)), 0] : [(lo + hi) / 2 / r, (hi - lo) / 2 / r]; };
// гравировка: лоскут на точёной поверхности, верх надписи к −Z (axis z) или к +Y (axis y)
function wrap(axis, r0, h0, r1, h1, a0, a1, [u0, v0, u1, v1], n = 48) {
  const p = [], uv = [], ix = [], q = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), s = Math.sin(a), c = Math.cos(a); for (const [r, h, v] of [[r0, h0, v0], [r1, h1, v1]]) { axis === 'z' ? p.push(s * r, c * r, h) : p.push(s * r, h, c * r); axis === 'z' ? q.push(s, c, 0) : q.push(s, 0, c); uv.push(lerp(u0, u1, i / n), v); } if (i < n) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
const patch = (w, h, [u0, v0, u1, v1]) => { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, lerp(u0, u1, u.getX(i)), lerp(v0, v1, u.getY(i))); return g; };
const decal = (g, m) => { const o = new T.Mesh(g.scale(K, K, K), m); o.userData.noGhost = true; o.receiveShadow = true; return o; };
// нитки резьбы на точёном профиле: от a до b
const thread = (r, a, b, d = .4, step = 1) => { const o = [], s = Math.sign(b - a), n = Math.round(Math.abs(b - a) / step); for (let i = 0; i < n; i++) { const z = a + s * i * step; o.push([r, z], [r + d, z + s * step * .5]); } o.push([r, b]); return o; };
const oring = (R, w, n = 14) => lathe(Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 + i / n * TAU; return [R + Math.cos(a) * w, Math.sin(a) * w]; }), 'y', 48);
// линза: шлифованный бок и два блестящих лица. zf, zb — край спереди и сзади, sf, sb — насколько выпуклы
function lens(M, r, zf, sf, zb, sb, m = 'glassS') {
  const n = 9, F = [], R = []; for (let i = 0; i <= n; i++) { const q = r * i / n; F.push([q, zf - sf * (1 - (i / n) ** 2)]); R.push([r - q, zb + sb * (1 - (1 - i / n) ** 2)]); }
  const o = B().add(lathe(F, 'z', 56), m).add(lathe(R, 'z', 56), m).done(M), e = B().add(lathe([[r - .5, zf - .02], [r, zf + .35], [r, zb - .35], [r - .5, zb + .02]], 'z', 56), 'frostS').done(M); o.children.forEach(c => { c.castShadow = false; c.renderOrder = 2; }); e.children.forEach(c => { c.castShadow = false; }); o.add(...e.children); return o;
}
const pencil = (M, r, z, l) => B().add(brick(1.1, 3.6, .12), 'chalkS', [0, r - 2, z]).add(brick(1.1, .12, l), 'chalkS', [0, r + .04, z + l / 2]).done(M).children[0];

/* ---------- корпус ---------- */
const spanner = (q, r, z, n, m) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + PI / n; q.add(brick(2.2, 1.2, .3), m, [Math.sin(a) * r, Math.cos(a) * r, z], [0, 0, -a]); } };
const tubeOf = M => {
  const q = B(), bell = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [lerp(24.2, 12.7, ease(t)), lerp(-122, -88, t)]; });
  q.add(lathe([[20.9, -157], [23.4, -157], [24.7, -156], [24.7, -150.6], [24.2, -150], [23.6, -149.2], [24.2, -148.4], ...bell, [12.7, -5.5], [11.2, -5.5], [11.2, -90], [12.4, -90.2], [12.4, -97], [14, -97.2], [14, -105], [15.8, -105.2], [15.8, -114], [17.3, -114.2], [17.3, -138.2], [20.35, -138.2], ...thread(20.35, -147.4, -156.4, .4, 1), [20.9, -157]], 'z', 80), 'bodyS');
  q.add(lathe([[22.6, -157.05], [23.45, -157.05], [24.75, -156], [24.4, -155.9], [22.6, -156.9], [22.6, -157.05]], 'z', 80), 'edgeS').add(lathe([[23.5, -149.5], [23.95, -149.2], [23.5, -148.9], [23.5, -149.5]], 'z', 80), 'edgeS');
  // коробка под барабаны: сверху и справа сквозные отверстия
  const a = 14.6, c = 6.4, g = 5.3, h = Math.sqrt(11.2 ** 2 - g * g), t = Math.atan2(h, g), s0 = new T.Shape(), corner = (s, x, y, b) => s.absarc(x, y, c, b, b - PI / 2, true);
  const full = new T.Shape(); full.moveTo(-a + c, a); corner(full, a - c, a - c, PI / 2); corner(full, a - c, -a + c, 0); corner(full, -a + c, -a + c, -PI / 2); corner(full, -a + c, a - c, PI); full.holes.push(hole(0, 0, 12.6)); for (const k of [-1, 1]) q.add(ext(full, 12.3, .8, 16), 'bodyS', [0, 0, k * 10.85]);
  s0.moveTo(g, a); corner(s0, a - c, a - c, PI / 2); s0.lineTo(a, g); s0.lineTo(h, g); s0.absarc(0, 0, 11.2, PI / 2 - t, t, false); const s1 = new T.Shape(); s1.moveTo(a, -g); corner(s1, a - c, -a + c, 0); corner(s1, -a + c, -a + c, -PI / 2); corner(s1, -a + c, a - c, PI); s1.lineTo(-g, a); s1.lineTo(-g, h); s1.absarc(0, 0, 11.2, Math.atan2(h, -g), Math.atan2(-g, h), false); q.add(ext(s0, 11.2, 0, 16), 'bodyS').add(ext(s1, 11.2, 0, 24), 'bodyS');
  const boss = lathe([[5.3, 14.3], [11.7, 14.3], [11.7, 16.5], [11.2, 17], [9.7, 17], [9.7, 16.1], [7.3, 16.1], [7.3, 17], [5.3, 17], [5.3, 14.3]], 'y', 56), lip = lathe([[10.9, 17.03], [11.25, 17.03], [11.75, 16.5], [11.5, 16.4], [10.9, 17.03]].reverse(), 'y', 56); for (const r of [0, -PI / 2]) q.add(boss, 'bodyS', [0, 0, 0], [0, 0, r]).add(lip, 'edgeS', [0, 0, 0], [0, 0, r]);
  q.add(brick(.7, 2.4, .2), 'whiteS', [0, 15.2, 11.75]).add(brick(2.4, .7, .2), 'whiteS', [15.2, 0, 11.75]);
  q.add(cyl(3.1, 3.1, .8, 'x', 28), 'edgeS', [-14.7, 0, 0]).add(brick(.1, 4.2, .8), 'flatS', [-15.12, 0, 0]);      // пробка для азота
  // хвост: буртик, шейка с прорезью под винт кольца, резьба окуляра
  q.add(lathe([[11.2, 5.5], [12.7, 5.5], [12.7, 55], [13.1, 57], [14.4, 59], [16.6, 60.6], [17.6, 61.4], [18, 62], [18, 65.4], [17.5, 66], [11.2, 66], [11.2, 5.5]], 'z', 72), 'bodyS').add(slit(11.2, 14.6, 66, 84, z => { const d = Math.abs(z - 71); return [SCREWA, d < 1.7 ? PHI / 2 + .06 + Math.sqrt(1.7 ** 2 - d * d) / 13 : 0]; }, [70.2, 71.8]), 'bodyS').add(lathe([[11.2, 84], [14, 84], ...thread(13.5, 84.4, 93.4, .45, 1), [13, 94], [11.2, 94], [11.2, 84]], 'z', 64), 'bodyS');
  q.add(box(3.6, 4.6, 3.6, .7), 'bodyS', [0, 19.4, 63.8]).add(brick(.8, .1, 3), 'whiteS', [0, 21.74, 63.8]).add(brick(.8, 3, .1), 'whiteS', [0, 20.1, 65.64]);
  const o = q.done(M); o.add(decal(wrap('z', 24.72 - .5, -131, 24.72 - .5, -138, PI * 1.5 - .62, PI * 1.5 + .62, uvOf(0, 370, 1240, 120)), M.inkS)); return o;
};
const flint = M => { const o = lens(M, 20.1, -142.4, -2.5, -138.3, .5); o.add(pencil(M, 20.1, -142.5, 4)); return o; };
const crown = M => { const o = lens(M, 20.1, -144.9, 2.7, -142.6, 2.3); o.add(pencil(M, 20.1, -145, 2.2)); return o; };
const spacer = M => B().add(tube(17.7, 20.2, -147, -145, 'z', 72, .3), 'innS').done(M);
const lockF = M => { const q = B().add(lathe([[17.3, -150.6], [17.9, -151.2], [19.8, -151.2], ...thread(20, -150.8, -147.8, .3, 1), [20, -147.1], [17.3, -147.1], [17.3, -150.6]], 'z', 72), 'bodyS').add(lathe([[17.28, -150.5], [17.9, -151.24], [18.2, -151.24], [17.4, -150.2], [17.28, -150.5]], 'z', 72), 'edgeS'); spanner(q, 18.8, -151.2, 4, 'flatS'); return q.done(M); };

/* ---------- внутренняя трубка ---------- */
const inner = M => {
  const q = B().add(slit(7, 8, -18.5, 86, z => [0, slot(z, 21, 63, 1.3, 7.5)], [21, 63]), 'innS').add(lathe([[7, -20], [8.5, -20], [8.7, -19.7], [8.7, -17.6], [8.5, -17.4], [7, -17.4], [7, -20]], 'z', 56), 'innS');
  q.add(box(5.4, .7, 6, .2), 'edgeS', [0, 8, 0]).add(box(.7, 5.4, 6, .2), 'edgeS', [8, 0, 0]).add(box(6.6, 1.5, 6, .3), 'innS', [-5.75, -5.75, -14.5], [0, 0, -PI / 4]); return q.done(M);
};
const cell = (M, k) => { const g = B().add(lathe((k > 0 ? a => a : a => a.map(([r, z]) => [r, -z]).reverse())([[4.3, -4], [6.6, -4], [6.92, -3.7], [6.92, 7], [6.2, 7], [6.2, 3], [4.3, 3], [4.3, -4]]), 'z', 48), 'cellS').add(cyl(1.5, 1.5, .3, 'y', 20), 'flatS', [0, 6.8, 0]).done(M), l = k > 0 ? lens(M, 6.1, 3.4, .1, 5.2, 1.1, 'innerS') : lens(M, 6.1, -5.2, 1.1, -3.4, .1, 'innerS'); g.add(l); return g; };
const cells = M => { const o = new T.Group(), l = o.userData.list = [1, -1].map((k, i) => { const g = cell(M, k), h = inside(g); h.position.z = (i ? zB(0) : zA(0)) * K; return h; }); o.add(...l); return o; };
const cam = M => B().add(slit(8.15, 9.4, 11, 70, z => z < 42 ? skew(z, 22, 34, rho(0), rho(1), 1.6, 9) : skew(z, 62, 50, rho(0), rho(1), 1.6, 9), [22, 34, 50, 62], 72), 'camS').add(lathe([[8.15, 69], [9.4, 69], [10.5, 69.6], [10.7, 70], [10.7, 79], [10.4, 79.4], [8.15, 79.4], [8.15, 69]], 'z', 64), 'camS').add(cyl(1.3, 1.3, .3, 'y', 20), 'flatS', [Math.sin(SCREWA) * 10.65, Math.cos(SCREWA) * 10.65, 71], [0, 0, -SCREWA]).done(M);
const reticle = M => {
  const q = B().add(lathe([[5.7, 80.6], [6.9, 80.6], [6.95, 81], [6.95, 85.4], [7.9, 86.1], [7.9, 87.6], [7.5, 88], [6.3, 88], [5.7, 87.2], [5.7, 80.6]], 'z', 56), 'cellS'), z = 82; q.add(brick(11.4, .2, .16), 'pencilS', [0, 0, z]).add(brick(.2, 11.4, .16), 'pencilS', [0, 0, z]); for (const k of [-1, 1]) q.add(brick(2.6, .62, .2), 'pencilS', [k * 4.5, 0, z]).add(brick(.62, 2.6, .2), 'pencilS', [0, k * 4.5, z]);
  for (const k of [-1, 1]) for (let i = 1; i < 4; i++) q.add(cyl(.27, .27, .18, 'z', 10), 'pencilS', [k * i * .85, 0, z]).add(cyl(.27, .27, .18, 'z', 10), 'pencilS', [0, k * i * .85, z]); q.add(brick(.9, 1.5, .15), 'chalkS', [0, 7.1, 88.02]); const o = q.done(M); o.add(lens(M, 5.8, 82.2, 0, 83.4, 0, 'innerS')); return o;
};
const leaf = M => { const p = [[-18, -9.05], [-11.4, -9.05], [-9.6, -9.4], [-6, -10.4], [-2, -10.95], [1.4, -10.7], [5, -9.9], [7.4, -9.1]], w = .42, s = new T.Shape(p.map(q => new T.Vector2(...q)).concat([...p].reverse().map(([z, y]) => new T.Vector2(z, y + w)))); return B().add(ext(s, 5.6, .06, 6), 'springS', [0, 0, 0], [0, -PI / 2, 0]).done(M); };
const spring = M => { const g = leaf(M); g.rotation.z = -PI / 4; const o = new T.Group(); o.add(g); return o; };
const gimbal = M => { const q = B().add(lathe([[8.05, 80.2], [9.4, 80.2], [10.5, 81.2], [11.05, 83], [10.5, 84.8], [9.4, 85.8], [8.05, 85.8], [8.05, 80.2]], 'z', 64), 'edgeS'); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; q.add(brick(1.4, 2, .2), 'pencilS', [Math.sin(a) * 9.4, Math.cos(a) * 9.4, 85.5], [0, 0, -a]); } return q.done(M); };

/* ---------- барабаны, кольцо, окуляр ---------- */
const orings = M => { const o = new T.Group(), l = o.userData.list = [0, -PI / 2].map(r => { const g = B().add(oring(8.5, 1), 'gumS', [0, 16.95, 0]).done(M), h = inside(g), q = new T.Group(); q.rotation.z = r; q.add(h); q.userData.in = g; return q; }); o.add(...l); return o; };
const flutes = (r, n, d, bore) => { const s = new T.Shape(); if (bore) s.holes.push(hole(0, 0, bore)); for (let i = 0; i <= n * 6; i++) { const a = i / (n * 6) * TAU, q = r - d * Math.max(0, Math.cos(a * n)) ** 1.5; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } return s; };
const turret = (M, i) => {
  const g = B().add(lathe([[0, 8.35], [1.6, 8.4], [2.6, 9.2], [2.9, 9.6], ...thread(2.9, 10, 16, .35, 1), [4.8, 16], [4.8, 18], [0, 18]], 'y', 36), 'cellS').add(lathe([[4.7, 13], [5.1, 13.2], [5.1, 17.15], [7, 17.15], [7, 18.1], [10, 18.1], [10, 17.15], [11.3, 17.15], [11.6, 17.5], [11.6, 20], [0, 20]], 'y', 56), 'bodyS').done(M);
  const d = B().add(lathe([[0, 20.35], [11.9, 20.35], [12.4, 20.9], [12.4, 29.6], [11.9, 30.2], [11, 30.6], [0, 30.6]], 'y', 64), 'bodyS').add(ext(flutes(11.9, 28, 1), 6, .7, 4), 'bodyS', [0, 33.4, 0], [PI / 2, 0, 0]).add(lathe([[0, 36.9], [9.6, 36.9], [10, 36.5], [10, 35.8], [0, 35.8]].reverse(), 'y', 56), 'bodyS').add(lathe([[9.5, 36.95], [9.9, 36.95], [10.3, 36.5], [10, 36.3], [9.5, 36.95]].reverse(), 'y', 56), 'edgeS').add(lathe([[12, 20.3], [12.45, 20.9], [12.3, 21.1], [11.9, 20.5], [12, 20.3]], 'y', 64), 'edgeS').done(M);
  d.add(decal(wrap('y', 12.46, 21.3, 12.46, 29.2, -PI, PI, uvOf(0, 0, 2048, 156), 96), M.inkS)); const f = decal(patch(13.5, 6.75, uvOf(i * 256, 512, 256, 128)), M.inkS); f.rotation.x = -PI / 2; f.position.y = 37.02 * K; d.add(f); g.add(d); g.userData.drum = d; return g;
};
const turrets = M => { const o = new T.Group(), l = o.userData.list = [0, 1].map(i => { const g = turret(M, i), q = new T.Group(); q.rotation.z = -i * PI / 2; q.add(g); q.userData.t = g; return q; }); o.add(...l); return o; };
const zoom = M => {
  const q = B().add(lathe([[14.8, 66.5], [18.6, 66.5], [19.2, 67], [19.2, 75.4], [18.9, 75.8], [16.4, 82.7], [16, 83.3], [14.8, 83.3], [14.8, 66.5]], 'z', 80), 'bodyS').add(knurl(20, 67.4, 74.8, 72, 5, .85, 'z'), 'bodyS').add(lathe([[18.7, 75.6], [19.3, 75.5], [19.1, 76.1], [18.6, 76.2], [18.7, 75.6]], 'z', 80), 'edgeS');
  q.add(ext(poly([[-3, 17.6], [3, 17.6], [2.5, 25], [1.9, 26.4], [-1.9, 26.4], [-2.5, 25]]), 6.4, .6, 6), 'bodyS', [0, 0, 71.1], [0, 0, -LEV]).add(brick(.9, .1, 4.6), 'whiteS', [Math.sin(LEV) * 26.42, Math.cos(LEV) * 26.42, 71.1], [0, 0, -LEV]).add(lathe([[0, 0], [2.6, 0], [2.9, .3], [2.9, 1.1], [0, 1.1]], 'y', 32), 'bodyS', [Math.sin(SCREWA) * 19.2, Math.cos(SCREWA) * 19.2, 71], [0, 0, -SCREWA]);
  const o = q.done(M); o.add(decal(wrap('z', 16.72, 82.2, 18.86, 76.3, -75 / 180 * PI, 75 / 180 * PI, uvOf(0, 176, 1500, 164), 64), M.inkS)); return o;
};
const ebody = M => {
  const q = B().add(lathe([[14.1, 84.6], [17, 84.6], [17.4, 85], [17.4, 91], [16.9, 91.4], [16.9, 92.2], [17.4, 92.6], [18.4, 98], [20.4, 105], [21.2, 108], [21.4, 110], [21.4, 142.4], [20.6, 143], [20.6, 150], [18.9, 150], ...thread(18.5, 149.4, 144.4, .35, 1), [18.5, 139.2], [17.6, 139.2], [17.6, 109], [15.2, 109], [15.2, 94.5], [14.1, 94.5], [14.1, 84.6]], 'z', 80), 'bodyS').add(ext(flutes(22, 48, .7, 19.5), 12, .5, 3), 'bodyS', [0, 0, 118]).add(lathe([[21.2, 128.7], [21.65, 129], [21.2, 129.3], [21.2, 128.7]], 'z', 80), 'edgeS');
  const o = q.done(M); o.add(decal(wrap('z', 21.46, 139.6, 21.46, 132.4, -.5, .5, uvOf(1320, 370, 360, 120)), M.inkS)); return o;
};
const lenses = M => { const o = new T.Group(), l = o.userData.list = [lens(M, 17.3, 109.2, .3, 112.2, 3, 'glassS'), lens(M, 18.2, 139.4, 2.2, 143.2, 2.3, 'eyeS')].map(g => inside(g)), d = new T.Mesh(new T.CircleGeometry(16.7 * K, 72), VIEW.m); d.position.z = 143.05 * K; Object.assign(d.userData, { noGhost: true, noBox: true }); d.visible = false; d.renderOrder = 1; d.onBeforeRender = eyeBox; l[1].userData.in.add(d); o.userData.disc = d; o.add(...l); return o; };
const lockE = M => { const q = B().add(lathe([[16.7, 143.4], [18.1, 143.4], ...thread(18.1, 143.6, 147.6, .3, 1), [18.1, 148], [17.4, 148.2], [16.7, 147.3], [16.7, 143.4]], 'z', 72), 'bodyS').add(lathe([[16.66, 147.2], [17.3, 148.25], [17.6, 148.2], [16.9, 147.1], [16.66, 147.2]], 'z', 72), 'edgeS'); spanner(q, 17.6, 148.1, 4, 'flatS'); return q.done(M); };
const gum = M => { const q = B().add(lathe([[20.7, 143.2], [22.2, 143.2], [22.7, 143.7], [22.9, 146], [22.9, 151], [22.4, 154.6], [21.2, 157], [20, 157.6], [18.9, 157], [18, 154], [17.8, 151.6], [18.4, 150.3], [20.7, 150.3], [20.7, 143.2]], 'z', 80), 'gumS'); for (const z of [146, 148.4, 150.8]) q.add(lathe([[22.6, z - .5], [23.3, z], [22.6, z + .5]], 'z', 80), 'gumS'); return q.done(M); };

/* ---------- планка и кольца ---------- */
const RZ = [-50, 42], half = (up) => { const s = new T.Shape(), R = 12.78, y = .18; if (up) { s.moveTo(R, y); s.lineTo(21.4, y); s.lineTo(21.4, 4.2); s.lineTo(20.9, 5); s.lineTo(16.1, 5); s.absarc(0, 0, 16.9, Math.asin(5 / 16.9), PI - Math.asin(5 / 16.9), false); s.lineTo(-20.9, 5); s.lineTo(-21.4, 4.2); s.lineTo(-21.4, y); s.lineTo(-R, y); s.absarc(0, 0, R, PI, 0, true); } else { s.moveTo(-R, -y); s.lineTo(-21.4, -y); s.lineTo(-21.4, -6.6); s.lineTo(-20.6, -7.6); s.lineTo(-16.2, -9.4); s.lineTo(-13.4, -14); s.lineTo(-13.4, -31.6); s.lineTo(-10.8, -31.6); s.lineTo(-10.8, -23.6); s.lineTo(10.8, -23.6); s.lineTo(10.8, -31.6); s.lineTo(13.4, -31.6); s.lineTo(13.4, -14); s.lineTo(16.2, -9.4); s.lineTo(20.6, -7.6); s.lineTo(21.4, -6.6); s.lineTo(21.4, -y); s.lineTo(R, -y); s.absarc(0, 0, R, 0, -PI, true); } return s; };
const rail = M => {
  const q = B(), base = poly([[-7.6, -29], [7.6, -29], [7.6, -32], [9.4, -33.4], [9.4, -36], [-9.4, -36], [-9.4, -33.4], [-7.6, -32]]), top = poly([[-8.4, -24], [8.4, -24], [10.6, -26.2], [10.6, -27], [7.6, -29.8], [-7.6, -29.8], [-10.6, -27], [-10.6, -26.2]]); q.add(ext(base, 150, .5), 'mountS', [0, 0, -4]); for (let i = 0; i < 15; i++) q.add(ext(top, 5, .35), 'mountS', [0, 0, -76.5 + i * 10.36]);
  for (const z of RZ) { q.add(ext(half(false), 13, .6, 24), 'mountS', [0, 0, z]).add(cyl(2.2, 2.2, 27.4, 'x', 20), 'edgeS', [0, -27.4, z]); for (const k of [-1, 1]) q.add(lathe([[0, 0], [4.6, 0], [4.9, .4], [4.9, 2.6], [4.4, 3.1], [0, 3.1]], 'x', 32), 'edgeS', [k * 13.4 + (k < 0 ? -3.1 : 0), -27.4, z]).add(brick(.2, 7.4, 1.3), 'pencilS', [k * 16.5, -27.4, z], [.6, 0, 0]); } return q.done(M);
};
const tops = M => { const o = new T.Group(), l = o.userData.list = RZ.map(z => B().add(ext(half(true), 13, .6, 28), 'mountS', [0, 0, z]).done(M)); o.add(...l); return o; };
const MAKE = { tube: tubeOf, flint, crown, spacer, lockF, inner, cells, cam, reticle, spring, gimbal, orings, turrets, zoom, ebody, lenses, lockE, gum, rail, tops };

/* ---------- места и порядок ---------- */
const DECK = ['inner', 'cells', 'cam', 'reticle', 'spring', 'gimbal'], HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, DECK.includes(k) ? at(BENCH.x, BENCH.y, BENCH.z) : [0, 0, 0]]));
const v = (az, el, w, x = 0, y = 0, z = 0, h = 1.1) => ({ az, el, r: w * K * .48, h, t: at(x, y, z) }), desk = (az, el, w, z, x = 0, y = 0, h) => ({ ...v(az, el, w, x + BENCH.x, y + BENCH.y, z + BENCH.z, h), body: { c: at(0, BENCH.y, 34), w: 2, d: 3.4, low: 1 } }), bench = (x, y, z) => at(x + BENCH.x, y + BENCH.y, z + BENCH.z);
const U = [0, 1, 0], F_ = [0, 0, 1], R_ = [0, 0, -1], X_ = [1, 0, 0], D7 = [-Math.SQRT1_2, -Math.SQRT1_2, 0];
// список деталек, каждую дожимают отдельно: сдвиг d[i], пока k < 1
const nest = (d, press) => { const put = (o, k) => o.userData.list.forEach((g, i) => { const e = d[i]; g.userData.in.position.set(e[0] * (1 - k[i]), e[1] * (1 - k[i]), e[2] * (1 - k[i])); }), n = press.points.length; return { fit: o => put(o, Array(n).fill(0)), fitted: o => put(o, Array(n).fill(1)), press: { ...press, move: put } }; };
const MOUTH = v(203, 15, 84, 0, 0, -146), PEEP = v(-24, 24, 96, 0, 3, 118), HEX = RZ.flatMap(z => [[1, -1], [-1, 1], [1, 1], [-1, -1]].map(([x, k]) => ({ p: at(x * 18.5, 5, z + k * 3.6), d: U, s: .36, look: 'hex', view: v(z < 0 ? -62 : -56, 60, 80, 0, 0, z) })));
// готовый прицел висит в воздухе наискосок: так длинная труба помещается в узкий экран
const HANG = .6, AIR = { c: at(0, -4, 0), w: 2.6, d: 7.6, low: 3.1 };
const LEVEL = {
  overview: { ...v(214, 14, 255, 0, 0, 0, 1.1), body: AIR }, title: { ...v(212, 16, 290, 0, 0, 0, 1.1), body: AIR }, play: { ...v(0, ELEV, 57, 0, 12.6, 142, 1), h: 1.12 }, idle: 'Zeroed and ready to look through', wonTitle: 'A sharp morning', wonWait: 3.4, won: ['In focus', 'Two flips and the world is upright'],
  trays: [['tube', 'flint', 'crown'], ['spacer', 'lockF'], ['inner', 'cells', 'cam'], ['reticle', 'spring', 'gimbal', 'orings'], ['turrets', 'zoom', 'ebody', 'lenses'], ['lockE', 'gum'], ['rail', 'tops']],
  start: { task: 'Turn the eyepiece until sharp', tip: 'A little more, the blur is going', hub: at(0, 0, 152), dial: at(0, 0, 152), dialR: .8, r: .72, dir: 1, axis: F_, view: v(0, ELEV, 62, 0, 6, 142, 1.2) },
  service: [{ tool: 'press', time: 2.4, task: 'Fill it with dry nitrogen', tip: 'No water inside, so no fog', points: [{ p: at(-19, 0, 0), d: [-1, 0, 0], view: v(50, 16, 150, -30, -8, -6) }], on: (s, P, k) => s.fillUp(k), then: (s, tw) => tw(.9, k => { s.off = k; }) }],
  parts: {
    tube: { name: 'Main tube', task: 'Start with the main tube', tip: 'One piece of aluminium, bored through', first: 'main tube', snd: 'tube', take: 'thin', heavy: true, needs: [], ins: [0, 0, 2], show: [.3, 2.4, 0], view: v(214, 17, 200, 0, 0, -30, 1.1) },
    flint: { name: 'Flint lens', task: 'Lower in the flint lens', tip: 'Heavy glass, hollow on one side', first: 'flint lens', snd: 'slens', take: 'glass', needs: ['tube'], ins: [0, 0, -1.7], show: [.35, 2.6, 0], view: MOUTH, rock: { axis: [0, 1, 0], d: R_, a: .16, travel: .2, n: 5, tick: 'glasstick', snd: 'slens', task: 'Wiggle it until it sits flat' } },
    crown: { name: 'Crown lens', task: 'Now the crown lens on top', tip: 'Two glasses cancel the colour fringes', first: 'crown lens', snd: 'slens', take: 'glass', needs: ['flint'], ins: [0, 0, -1.7], show: [.35, 2.6, 0], view: MOUTH, align: { axis: R_, hub: at(0, 0, -148), off: -1.15, key: 'crownOff', win: .06, teeth: 60, lift: .22, dir: R_, reach: 2, tick: 'glasstick', snd: 'slens', guide: [0, 0, .72], marks: [['crown', at(0, 18.4, -145.1)], ['flint', at(0, 18.4, -142.6)]], task: 'Line up the two pencil marks', tip: 'They were ground as a pair', view: v(196, 13, 66, 0, 0, -146) } },
    spacer: { name: 'Spacer ring', task: 'Drop in the spacer ring', tip: 'It presses only on the rim', first: 'spacer ring', snd: 'ring', needs: ['crown'], ins: [0, 0, -1.6], show: [.4, 2.5, 0], view: MOUTH },
    lockF: { name: 'Retaining ring', task: 'Start the retaining ring', tip: 'A fine thread, forty to the inch', first: 'retaining ring', snd: 'ring', needs: ['spacer'], ins: [0, 0, -1.6], show: [.4, 2.5, 0], view: MOUTH, twist: { d: R_, travel: .26, turns: 6, time: 2.3, task: 'Screw the ring in' } },
    inner: { name: 'Inner tube', task: 'Now the inside: a thin tube first', tip: 'The slot keeps the lenses straight', first: 'inner tube', snd: 'tube', take: 'thin', needs: ['lockF'], ins: [0, 0, 2], show: [.5, 1.2, 0], view: desk(-48, 30, 104, 34) },
    cells: { name: 'Two small lenses', task: 'Slide a lens in from each end', tip: 'Without them the world is upside down', first: 'two small lenses', snd: 'brass', take: 'brass', needs: ['inner'], ins: [0, 1, 0], show: [.5, 1, 0], view: desk(-52, 30, 118, 34), each: o => [{ o: o.userData.list[0], d: R_, len: 2.3 }, { o: o.userData.list[1], d: F_, len: 2.3 }], ...nest([[0, 0, -.9], [0, 0, .9]], { points: [{ p: bench(0, 0, -19), d: R_, view: desk(-128, 24, 70, 0) }, { p: bench(0, 0, 87), d: F_, view: desk(-38, 24, 70, 66) }], task: 'Push both lenses to their places', time: .7, snd: 'slens' }) },
    cam: { name: 'Cam tube', task: 'Slip the cam tube over it', tip: 'Two spiral slots, one for each lens', first: 'cam tube', snd: 'brass', take: 'brass', needs: ['cells'], ins: [0, 0, 1.9], show: [.5, 1, 0], view: desk(-46, 34, 100, 42),
      bolts: [zA, zB].map((f, i) => ({ p: bench(0, 8.15, f(0)), d: U, s: .2, look: 'slot', host: P => P.cells.obj.userData.list[i], view: desk(-40, 46, 46, 42) })), turn: { key: 'm', pitch: TAU / PHI, win: [.97, 1], axis: F_, hub: bench(0, 0, 42), dial: bench(0, 0, 80), r: .62, reach: 2.4, tick: 'wtick', end: 'brass', good: 'Both pins ride together', task: 'Turn the cam to the other end', tip: 'One lens goes back, the other comes forward', view: desk(-34, 32, 88, 44) } },
    reticle: { name: 'Crosshair', task: 'Fit the crosshair in the back', tip: 'Wires thinner than a hair', first: 'crosshair', snd: 'slens', take: 'glass', needs: ['cam'], ins: [0, 0, 1.5], show: [.4, .5, 0], view: desk(-16, 16, 56, 80), post: (s, tw) => tw(.45, k => { s.level = .5 - .12 * ease(k); }), turn: { key: 'level', pitch: 1, win: [.482, .518], axis: F_, hub: bench(0, 0, 88), r: .3, reach: 1.4, task: 'Level the crosshair', tip: 'The notch goes to the top', good: 'Level', tick: 'wtick', end: 'slens', view: desk(0, 8, 32, 84) } },
    spring: { name: 'Leaf spring', task: 'Lay the leaf spring underneath', tip: 'This one spring holds the whole tube', first: 'leaf spring', snd: 'estep', take: 'thin', needs: ['cam'], ins: [-1, -1, 0], show: [.4, .8, 0], view: desk(62, -38, 78, 4), bolts: [{ p: bench(-6.42, -6.42, -14.6), d: D7, s: .2, look: 'slot', host: P => P.spring.obj, view: desk(62, -38, 40, -10) }] },
    gimbal: { name: 'Pivot ring', task: 'Put the pivot ring on the end', tip: 'The tube will tilt on this ring', first: 'pivot ring', snd: 'ring', needs: ['reticle', 'spring'], ins: [0, 0, 1.5], show: [.4, .5, 0], view: desk(-34, 24, 92, 66), carry: DECK, post: (s, tw) => { s.slide = 0; s.load = 0; tw(1.9, k => { s.load = k; }); return tw(.35, () => {}); }, press: { points: [{ p: at(0, 0, 236), d: F_, view: v(-38, 20, 196, 0, 0, 160) }], task: 'Slide it into the main tube', tip: 'Press, it goes in on its spring', time: 1.6, snd: 'barrel', move: (o, k, s) => { s.slide = k[0]; } } },
    orings: { name: 'Two O-rings', task: 'Lay an O-ring in each groove', tip: 'They keep the rain out', first: 'O-rings', snd: 'grub', take: 'twist', needs: ['gimbal'], ins: [.8, .8, 0], show: [.6, .5, 0], view: v(-32, 34, 86, 4, 6, 0), each: o => o.userData.list.map((g, i) => ({ o: g, d: i ? X_ : U, len: 1.2 })), ...nest([[0, .07, 0], [0, .07, 0]], { points: [{ p: at(0, 17, 0), d: U }, { p: at(17, 0, 0), d: X_ }], task: 'Press both rings into place', time: .35, snd: 'grub' }) },
    turrets: { name: 'Two turrets', task: 'Start a turret in each hole', tip: 'They push the tube, not the cross', first: 'turrets', snd: 'scap', take: 'brass', needs: ['orings'], ins: [.9, .9, 0], show: [.5, .5, 0], view: v(-30, 28, 136, 14, 10, 0), each: o => o.userData.list.map((g, i) => ({ o: g, d: i ? X_ : U, len: 1.2, p: i ? at(30, 0, 0) : at(0, 30, 0), view: i ? v(-46, 22, 92, 18, 0, 0) : v(-30, 30, 92, 0, 18, 0) })), twist: { each: true, d: U, travel: .33, turns: 4, time: 1.7, task: 'Screw both turrets down', view: v(-32, 30, 100, 8, 8, 0) } },
    zoom: { name: 'Power ring', task: 'Slide on the power ring', tip: 'Three times to nine times closer', first: 'power ring', snd: 'szoom', take: 'steel', needs: ['turrets'], ins: [0, 0, 1.8], show: [.4, .5, 0], view: v(-30, 28, 96, 0, 0, 78), bolts: [{ p: [Math.sin(SCREWA) * 20.3 * K, Math.cos(SCREWA) * 20.3 * K, 71 * K], d: [Math.sin(SCREWA), Math.cos(SCREWA), 0], s: .3, look: 'slot', len: 1.15, host: P => P.zoom.obj, view: v(-34, 30, 62, 6, 4, 72) }] },
    ebody: { name: 'Eyepiece', task: 'Start the eyepiece on its thread', tip: 'Turning it later will focus the cross', first: 'eyepiece', snd: 'barrel', take: 'thin', heavy: true, needs: ['zoom'], ins: [0, 0, 2.2], show: [.4, .6, 0], view: v(-30, 24, 110, 0, 0, 104), twist: { d: F_, travel: .3, turns: 4, time: 2, task: 'Screw the eyepiece on' } },
    lenses: { name: 'Field lens and eye lens', task: 'Two lenses, the small one first', tip: 'The last glass before your eye', first: 'eyepiece lenses', snd: 'slens', take: 'glass', needs: ['ebody'], ins: [0, 0, 1.6], show: [.4, .7, 0], view: v(-26, 22, 98, 0, 0, 142), each: o => o.userData.list.map((g, i) => ({ o: g, d: F_, len: 1.6 + i * .5 })), press: { points: [{ p: at(0, 0, 146), d: F_ }], task: 'Press the lens onto its seat', time: .6, snd: 'slens', tip: 'Push it with a clean thumb', move: (o, k) => { o.userData.list[1].userData.in.position.z = .1 * (1 - k[0]); } }, fit: o => { o.userData.list[1].userData.in.position.z = .1; }, fitted: o => { o.userData.list[1].userData.in.position.z = 0; } },
    lockE: { name: 'Lock ring', task: 'Start the lock ring', tip: 'It holds both lenses at once', first: 'lock ring', snd: 'ring', needs: ['lenses'], ins: [0, 0, 1.6], show: [.4, .5, 0], view: v(-22, 20, 74, 0, 0, 144), twist: { d: F_, travel: .26, turns: 5, time: 1.9, task: 'Screw the lock ring in' } },
    gum: { name: 'Rubber eye ring', task: 'Pull on the rubber eye ring', tip: 'Soft, because eyebrows are too', first: 'rubber eye ring', snd: 'grub', take: 'twist', needs: ['lockE'], ins: [0, 0, 1.6], show: [.4, .5, 0], view: v(-26, 22, 80, 0, 0, 146), rock: { axis: [0, 1, 0], d: F_, a: .2, travel: .26, n: 5, tick: 'twist', snd: 'grub', task: 'Work it over the rim' } },
    rail: { name: 'Rail with two saddles', task: 'Bring the rail up from below', tip: 'Two half rings wait for the tube', first: 'rail', snd: 'iron', take: 'iron', heavy: true, needs: ['gum'], ins: [0, -1.7, 0], show: [.5, .9, 0], view: v(-52, 16, 190, 0, -10, 0) },
    tops: { name: 'Ring tops', task: 'Close both rings from above', tip: 'Eight screws, crosswise', first: 'ring tops', snd: 'steel', take: 'steel', needs: ['rail'], ins: [0, 1.6, 0], show: [.5, .7, 0], view: v(-54, 34, 178, 0, 0, -4), bolts: HEX },
  },
};
LEVEL.order = LEVEL.trays.flat();

/* ---------- баллон с азотом: приходит на одну заправку ---------- */
function bottle(M) {
  const q = B().add(lathe([[0, -36], [9.2, -36], [10.4, -34.8], [10.4, -2], [9.6, 2.4], [7, 5.8], [4, 7], [4, 9], [0, 9]], 'y', 48), 'bottleS', [-64, 0, -24]).add(cyl(10.5, 10.5, 9, 'y', 48), 'whiteS', [-64, -17, -24]).add(cyl(3.6, 3.6, 8, 'y', 6), 'cellS', [-64, 12, -24]).add(cyl(1.6, 1.6, 8, 'x', 20), 'cellS', [-58.5, 13, -24]).add(cyl(2.6, 2.6, 2.4, 'x', 6), 'cellS', [-56, 13, -24]);
  q.add(tubePath([[-55, 13, -24], [-46, 13.5, -24], [-38, 12, -18], [-33, 5, -6], [-29, .6, -1], [-22, 0, 0]], 1.5, 60, 12), 'hoseS').add(lathe([[0, -24], [2.2, -24], [2.6, -23.4], [2.6, -19.5], [3.4, -19.2], [3.4, -17.2], [2, -16.6], [1.4, -15.2], [0, -15.2]], 'x', 32), 'cellS');
  const o = q.done(M), g = B().add(lathe([[0, -3], [8.4, -3], [9.4, -2.2], [9.4, 2.4], [8.8, 2.8], [8.3, 2.4], [8.3, 1.4], [0, 1.4]], 'z', 56), 'edgeS').done(M), f = new T.Mesh(new T.CircleGeometry(8.3 * K, 48), M.dialS), n = B().add(brick(.9, 8.4, .5), 'pencilS', [0, 2.6, 0]).add(cyl(1.2, 1.2, 1, 'z', 20), 'pencilS').done(M); f.position.z = 1.45 * K; n.position.z = 2 * K; g.add(f, n); g.position.set(-64 * K, 25 * K, -24 * K); g.rotation.y = -52 / 180 * PI; o.add(g); o.userData.needle = n; o.traverse(c => { c.userData.noGhost = c.userData.noBox = true; }); o.visible = false; return o;
}

/* ---------- жизнь ---------- */
const SIDE = v(52, 10, 262, 0, 0, 0, 1), WORD = [['low', 'high'], ['left', 'right']], turnTo = (axis, k) => axis ? `side drum ${k > 0 ? 'right' : 'left'}` : `top drum ${k > 0 ? 'up' : 'down'}`, many = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.reset(); }
  reset() { Object.assign(this, { w: 0, th: 0, load: 1, slide: 1, level: .5, crownOff: 0, m: .5, goal: .5, home: true, rest: 0, fill: 0, off: 0, armed: false, fresh: false, propK: 0, hiss: false, foc: 0, ready: false, running: false, play: false, clock: 0, e: 0, s: 0, eA: 0, sA: 0, sol: [28, -14], hit: null, stage: 'paper', glide: 0, fly: null, jump: 0, nx: 0, ny: 0, wait: 0, swing: 0, vs: 0, puff: 9, mark: 9, side: false, seen: 0, zoomed: false, spin: 0, wind: 0 }); this.wipe(); }
  stop() { Object.assign(this, { running: false, play: false, foc: 0, fly: null, side: false, seen: 0 }); this.b.loop('swind', 0); this.b.loop('szoom', 0); }
  run() { Object.assign(this, { running: true, foc: FULL, fill: 1, play: false }); this.first(); }
  enter() { this.play = true; this.first(); }
  first() { this.wipe(); Object.assign(this, { e: 0, s: 0, sol: [28, -14], hit: null, stage: 'paper', goal: .34, fly: null, wait: 0, zoomed: false }); }
  hand(d, t) { this[t.var || 'th'] += d; return d; }
  wipe() { const l = VIEW.leaf, p = VIEW.plate; if (this.dirty === false) return; this.dirty = false; for (const [t, f] of [[l, drawLeaf], [p, drawPlate]]) { const c = t.image, g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); f(g, c.width, c.height); t.needsUpdate = true; } }

  /* пуск: окуляр крутят, пока картинка не станет резкой */
  progress() { return clamp(this.foc / FULL, 0, 1); }
  kick(d) { if (this.running || !this.ready) return; this.foc += Math.min(d, .25); this.spin = Math.min(1, this.spin + d * 2); if (this.foc >= FULL) { this.foc = FULL; this.running = true; this.first(); this.goal = .5; this.b.sound('slens', .7); this.b.started(); } }

  /* стрельба */
  get blind() { return this.play && VIEW.u.box.value.length() > .8; }      // отвернулись от окуляра
  get aim() { return [lerp(0, PLATE.x, ease(this.glide)) + this.sx + this.nx, lerp(0, PLATE.y, ease(this.glide)) + this.sy + this.ny]; }
  shoot() {
    if (!this.running || this.fly || this.glide > 0 && this.glide < 1 || this.wait > 0) return; if (this.side || this.blind) { this.side = false; this.seen = 9; this.b.look(true); }
    const far = this.glide === 1, x = this.sx + (this.s - this.sol[1]) * CLICK, y = this.sy + (this.e - this.sol[0]) * CLICK - (far ? DROP : 0); this.fly = { t: 0, x, y, far, e: this.e, s: this.s }; this.jump = 1; this.b.sound('sshot', .9); this.b.shake(.5); buzz(45);
  }
  land() {
    const f = this.fly; this.fly = null; this.hit = f; const r = Math.hypot(f.x, f.y); this.dirty = true;
    if (!f.far) {
      if (Math.abs(f.x) < .43 && Math.abs(f.y) < .43) { drawHole(VIEW.leaf.image.getContext('2d'), f.x, f.y); VIEW.leaf.needsUpdate = true; this.mark = 0; VIEW.u.mark.value.set(f.x, f.y, 0); this.b.sound('spaper', .9); buzz(12); } else { this.puff = 0; VIEW.u.puff.value.set(f.x, f.y, 0); f.lost = true; }
      if (r < RING) { this.stage = 'plate'; this.wait = 1.9; buzz([30, 50, 30]); }
    } else if (r < PLATE.r) { drawSplash(VIEW.plate.image.getContext('2d'), 256, f.x, f.y); VIEW.plate.needsUpdate = true; this.vs = 9; this.b.sound('sgong', 1, 1, .85); this.stage = 'done'; this.wait = 1.2; setTimeout(() => this.running && buzz([90, 40, 60]), 850); }
    else { this.puff = 0; VIEW.u.puff.value.set(PLATE.x + f.x, PLATE.y + f.y, 0); }
  }
  fresh_() {      // новый лист: пристрелка снова сбита
    if (!this.running || this.fly) return; const pick = c => { for (;;) { const d = (Math.random() < .5 ? -1 : 1) * (14 + Math.floor(Math.random() * 27)); if (Math.abs(c + d) < 58) return c + d; } }; this.wipe(); Object.assign(this, { sol: [pick(this.e), pick(this.s)], hit: null, stage: 'paper', wait: 0 }); this.b.sound('spaper', .6, .7); if (this.side) { this.side = false; this.seen = 9; this.b.look(true); }
  }
  dial(axis, n) { if (!n) return; const k = axis ? 's' : 'e', o = this[k]; this[k] = clamp(o + n, -90, 90); const d = this[k] - o; if (!d) return; if (axis) this.nx -= d * CLICK; else this.ny -= d * CLICK; for (let i = 0; i < Math.min(3, Math.abs(d)); i++) this.b.sound('sclick', .75 - i * .2, axis ? 1.06 : 1, i ? i * .022 : undefined); buzz(6); }

  touch(x, y, h) {
    const P = (a, b, c) => h.px(V(a * K, b * K, c * K)), me = this, c = P(0, 0, 143), R = Math.abs(P(16.7, 0, 143).x - c.x), hits = [];
    const E0 = P(0, 28, 0), ew = Math.hypot(P(12.4, 28, 0).x - E0.x, P(12.4, 28, 0).y - E0.y), W0 = P(29, 0, 0), wt = P(29, 12.4, 0), ww = Math.hypot(wt.x - W0.x, wt.y - W0.y); hits.push([Math.max(Math.abs(x - E0.x) / Math.max(26, ew * 1.35), Math.abs(y - E0.y) / Math.max(26, ew * 1.05)), 'e'], [Math.max(Math.abs(x - W0.x) / Math.max(26, ww * 1.15), Math.abs(y - W0.y) / Math.max(26, ww * 1.35)), 's']);
    let near = 9; for (let a = -1.35; a <= 1.35; a += .15) { const q = P(Math.sin(a) * 21, Math.cos(a) * 21, 72); near = Math.min(near, Math.hypot(q.x - x, q.y - y) / 26); } { const a = LEV - rho(this.m), q = P(Math.sin(a) * 25, Math.cos(a) * 25, 71); near = Math.min(near, Math.hypot(q.x - x, q.y - y) / 26); } hits.push([near * .9, 'm']);
    if (Math.hypot(x - c.x, y - c.y) < R) return this.side ? null : { orbit: true, move() {}, up(moved) { if (moved) return; if (me.blind) me.b.look(true); else me.shoot(); } };
    hits.sort((a, b) => a[0] - b[0]); const [d, k] = hits[0]; if (d > 1.1) return null; h.buzz(5); let lx = x, ly = y, sum = 0; const px = k === 'm' ? R / 16.7 * 20 * .8 : 0, per = Math.max(3.4, (k === 'e' ? ew : ww) * TAU / TURN / 1.5);
    return { move(x, y) { const dx = x - lx, dy = y - ly; lx = x; ly = y; if (k === 'm') { me.goal = clamp(me.goal + dx / (px * PHI), 0, 1); me.zoomed ||= me.goal > .8; return; } sum += k === 'e' ? dx : Math.abs(dy) > Math.abs(dx) ? dy : dx; const n = Math.trunc(sum / per); if (n) { sum -= n * per; me.dial(k === 's' ? 1 : 0, n); } }, up() {} };
  }
  key(k, on) {
    const a = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowRight: [1, 1], ArrowLeft: [1, -1] }[k], z = { '+': 1, '=': 1, '-': -1, _: -1 }[k]; if (!a && !z && k !== ' ' && k !== 'Enter' && k !== 'n') return false; if (!on) return true;
    if (a) this.dial(...a); else if (z) { this.goal = clamp(this.goal + z * .09, 0, 1); this.zoomed ||= this.goal > .8; } else if (k === 'n') this.fresh_(); else this.shoot(); return true;
  }

  /* показания */
  read() { const g = (n, a, b) => `${Math.abs(n)}${n < 0 ? b : a}`, h = this.hit, q = v => Math.round(Math.abs(v) / RING), l = []; if (h) { if (q(h.y)) l.push(g(q(h.y) * Math.sign(h.y), '↑', '↓')); if (q(h.x)) l.push(g(q(h.x) * Math.sign(h.x), '→', '←')); } return [['Power', `${(3 + 6 * this.m).toFixed(1)}×`], ['Clicks', `${g(this.e, '↑', '↓')} ${g(this.s, '→', '←')}`], ['Last hit', !h ? 'None yet' : h.far ? this.stage === 'done' ? 'Steel' : l.join(' ') || 'Edge' : Math.hypot(h.x, h.y) < RING ? 'Middle' : l.join(' ') || 'Close']]; }
  todo() { const h = this.hit, far = this.stage === 'plate', out = []; for (const a of [0, 1]) { let need; if (far && !(h && h.far)) need = this.sol[a] + (a ? 0 : Math.round(DROP / CLICK)) - (a ? this.s : this.e); else if (h) need = Math.round(-(a ? h.x : h.y) / CLICK) - (a ? this.s - h.s : this.e - h.e); else need = 0; if (Math.abs(need) > 2) out.push([a, need]); } return out; }
  lesson() {
    if (this.side) return 'The rays cross twice, so the world is upright'; if (this.fly) return 'Wait for it'; if (this.away > 1.4) return 'Tap the glass to look through it again'; const t = this.todo(), h = this.hit;
    if (this.stage === 'done') return this.wait > 0 || this.swing > .02 ? 'Steel. The sound needs a second to get here' : 'Press New target, everything shifts again';
    if (this.stage === 'plate') { if (this.glide < 1) return 'In the middle. Now the white plate, 300 m'; if (!t.length) return h?.far ? 'Good. Shoot at the plate again' : 'That covers the drop. Shoot at the plate'; const [a, n] = t[0]; return h?.far ? `Missed the plate: ${turnTo(a, n)}, ${many(Math.abs(n), 'click')}` : a ? `Set the ${turnTo(a, n)}, ${many(Math.abs(n), 'click')}` : `Far shots drop: ${turnTo(a, n)}, ${many(Math.abs(n), 'click')}`; }
    if (!h) return !this.zoomed && this.goal < .8 ? 'Drag the numbered ring right to zoom in' : 'Press Shoot and see where it lands';
    if (!t.length) return 'Both drums are set. Shoot again'; const [a, n] = t[0], v = a ? h.x : h.y, r = Math.round(Math.abs(v) / RING), was = (n > 0) === (v < 0); return !was ? `A bit too far: ${turnTo(a, n)}, ${many(Math.abs(n), 'click')}` : r ? `${many(r, 'ring')} ${WORD[a][v > 0 ? 1 : 0]}: ${turnTo(a, n)}, ${many(Math.abs(n), 'click')}` : `Almost: ${turnTo(a, n)}, ${many(Math.abs(n), 'click')}`;
  }

  step(dt) {
    const o = this.p, b = this.b, on = this.running, t = this.clock += dt, ex = k => 1 - Math.exp(-dt * k);
    // кулачок в сборке: его довернули до конца, постоял и сам вернулся на середину
    if (!on && !this.ready) { if (!o.cam.placed) { this.m = 0; this.home = false; this.rest = 0; } else if (!this.home) { this.rest = this.m >= .97 ? this.rest + dt : 0; if (this.rest > 1.4) this.home = true; } else this.m += (.5 - this.m) * ex(4); this.goal = this.m; }
    else { const m0 = this.m; this.m += (this.goal - this.m) * ex(on ? 14 : 4); if (on && this.play) this.spin = Math.max(this.spin, Math.min(1, Math.abs(this.m - m0) / Math.max(dt, .001) * .9)); }
    this.away = this.blind ? (this.away || 0) + dt : 0; this.spin *= Math.exp(-dt * 7); b.loop('szoom', this.spin > .04 ? Math.min(.8, this.spin) : 0, .85 + this.spin * .3); this.wind += ((on ? 1 : 0) - this.wind) * ex(1.2); b.loop('swind', this.wind > .02 ? this.wind * .4 : 0, 1);
    this.eA += (this.e - this.eA) * ex(30); this.sA += (this.s - this.sA) * ex(30);
    // рука держит сама: дыхание и пульс, каждый щелчок сдвигает картинку, и прицел возвращается
    const hold = this.fly || !on || calm ? .4 : 1; this.amp = lerp(this.amp ?? 1, hold, ex(6)); this.sx = (Math.sin(t * .83) * .6 + Math.sin(t * 1.9 + 1) * .3 + Math.sin(t * 5.7) * .08) * .009 * this.amp; this.sy = (Math.sin(t * 1.13 + 2) * .7 + Math.sin(t * 2.3) * .3 + Math.sin(t * 6.9) * .06) * .010 * this.amp; const back = Math.exp(-dt * 2.6); this.nx *= back; this.ny *= back;
    if (this.fly && (this.fly.t += dt) > (this.fly.far ? .5 : .3)) this.land(); if (this.wait > 0) this.wait -= dt; this.jump *= Math.exp(-dt * 5.5);
    const to = this.stage === 'paper' || this.stage === 'plate' && this.wait > 0 && this.glide === 0 ? 0 : 1; this.glide = clamp(this.glide + clamp(to - this.glide, -dt / 1.5, dt / 1.5), 0, 1);
    this.vs += (-46 * this.swing - 1.1 * this.vs) * dt; this.swing += this.vs * dt; this.puff += dt; this.mark += dt * 1.2;
    // заправка: баллон приходит, когда затянуты все винты
    const R = o.tube.obj.parent, all = o.tops.placed && o.tops.bolts.length === 8 && o.tops.bolts.every(q => q.parent !== R); if (!on && !this.ready) { if (!all) this.fresh = true; else if (this.fresh) this.armed = true; } else this.armed = false; this.propK += ((this.armed ? 1 : 0) - this.propK) * ex(5);
    // сквозной корпус: отходим вбок, чтобы увидеть лучи целиком
    const x = LOOK ? clamp((1 - LOOK.bodyS.opacity) / .8, 0, 1) : 0; if (on && this.play) { if (x > .02 && !this.side && !this.seen) { this.side = true; this.seen = 1; b.look(SIDE); } if (this.side && x < .97 && x < this.x0) { this.side = false; b.look(true); } if (x < .01) this.seen = 0; } this.x0 = x; this.x = x;
    const u = VIEW.u, f = 4.95 / (3 + 6 * this.m), [ax, ay] = this.aim, pr = this.progress(); u.aim.value.set(ax, ay + this.jump * f * .16 * Math.sin(Math.min(1, (1 - this.jump) * 5 + .25) * PI / 2)); u.field.value = f; u.time.value = t % 1000; u.blur.value = on ? 0 : Math.max(0, .95 * (1 - pr) ** 1.25 - .004); u.on.value = on ? 1 : .55 + .45 * pr; u.swing.value = this.swing; u.puff.value.z = this.puff; u.mark.value.z = this.mark;
  }
  fillUp(k) { this.armed = true; this.fill = k; if (k > .02 && !this.hiss) { this.hiss = true; this.b.sound('spuff', .9); } }

  pose(dt = 0) {
    const hang = this.running && !this.play ? HANG : this.side ? -.42 : 0; this.tilt = this.tilt === undefined || !dt ? hang : this.tilt + (hang - this.tilt) * (1 - Math.exp(-dt * 3.2)); { const R = this.p.tube.obj.parent; if (R) R.rotation.x = this.tilt; }
    const o = this.p, live = id => o[id].placed && !o[id].loose, q = new T.Quaternion(), P = V(0, 0, 0), up = o.gimbal.placed, ZQ = a => new T.Quaternion().setFromAxisAngle(ZZ, a), HUB = V(0, 0, 83);
    // внутренняя трубка: стол → за прицел → внутрь; барабаны качают её вокруг заднего кольца
    if (up) { const t = ease(this.load), A = V(0, -300, 210), Z = V(0, 0, 150 * (1 - this.slide)); P.copy(BENCH).multiplyScalar((1 - t) * (1 - t)).addScaledVector(A, 2 * t * (1 - t)).addScaledVector(Z, t * t); const a = this.eA * .011 / 83, b = -this.sA * .011 / 83; q.setFromEuler(new T.Euler(a, b, 0)); P.add(HUB).sub(HUB.clone().applyQuaternion(q)); } else P.copy(BENCH);
    const turn = rho(this.m); for (const id of DECK) if (live(id)) { const g = o[id].obj; g.position.copy(P).multiplyScalar(K); g.quaternion.copy(q); if (id === 'cam') g.quaternion.multiply(ZQ(turn)); if (id === 'reticle') g.quaternion.multiply(ZQ((this.level - .5) * TAU)); }
    const c = o.cells.obj.userData.list; c[0].position.z = zA(this.m) * K; c[1].position.z = zB(this.m) * K;
    if (live('crown')) o.crown.obj.quaternion.setFromAxisAngle(V(0, 0, -1), this.crownOff); if (live('zoom')) o.zoom.obj.quaternion.copy(ZQ(turn)); for (const id of ['ebody', 'lenses', 'lockE', 'gum']) if (live(id)) o[id].obj.quaternion.copy(ZQ(this.foc % TAU));
    o.turrets.obj.userData.list.forEach((g, i) => { const a = i ? this.sA : this.eA; g.userData.t.userData.drum.rotation.y = (a + .5) / TURN * TAU; });
    const T0 = o.tube.obj, d = o.lenses.obj.userData.disc; d.visible = live('lenses') && !(this.side && this.x > .3); if (d.visible) d.quaternion.copy(ZQ(-this.foc % TAU));
    if (LOOK) { if (!this.rays) { this.rays = new Rays(K); T0.add(this.rays.mesh); this.gas = bottle(LOOK); T0.add(this.gas); } const r = this.rays, x = this.running ? this.x || 0 : 0; r.mesh.visible = x > .02; if (r.mesh.visible) { r.mesh.material.opacity = x * .85; r.set(zA(this.m), zB(this.m), -this.sA * .006, this.eA * .006); } const k = this.propK * (1 - ease(this.off)); this.gas.visible = k > .01; if (this.gas.visible) { this.gas.position.x = -(1 - k) * 170 * K; this.gas.userData.needle.rotation.z = 2.36 - this.fill * 3.9; } }
  }
}

export const scope = {
  id: 'scope', short: 'Scope', name: 'Rifle Scope', about: 'Five lenses and two turrets', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, still: true, xray: ['bodyS', 'gumS', 'mountS'], words: { apart: 'The scope will come apart into pieces.', go: 'Look through', take: 'steel', heavy: 'iron' }, body: { c: at(0, -6, 0), w: 2.6, d: 9, low: 1.05 },
  sounds: 'tube slens ring brass estep barrel grub scap steel iron szoom thin glass twist glasstick wtick screw tight wscrew wtight wrong rail sclick spuff sshot sgong spaper swind'.split(' '), note: 'Two flips inside, so the world stays upright',
  controls: [{ label: 'Shoot', act: s => s.shoot() }, { label: 'New target', act: s => s.fresh_() }, { label: 'See-through case' }],
};
