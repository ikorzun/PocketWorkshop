// Пит-стоп для трещотки: гоночная машинка с полки, выросшая в двенадцать раз, пять гаек, домкрат и колёса на смену.
// Начало координат — середина ступицы, гайки прижимаются к плоскости z = 0, Z к зрителю. Миллиметры × K.
import * as T from '../../vendor/three.js';
import { cyl, lathe, brick, box, ext, tube, hole, rounded, poly, link, tubePath, Build } from '../kit.js';
import { matcap, paint, inked, texture } from '../materials.js';
import { shellGeo, decal, sideAt, noseAt, tailAt, normal, REAR, FRONT, SEAT } from './pullcar-body.js';

const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif', K = .06, Q = 11.76, R = 100, UP = 1.25, GROUND = -(R * K + UP), JACK = -8.2;      // Q — во сколько раз машинка больше игрушки
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const noGrain = g => { g.setAttribute('grain', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); return g; }, solid = (g, m) => { const o = new T.Mesh(noGrain(g), m); o.castShadow = o.receiveShadow = true; return o; }, group = (...a) => { const g = new T.Group(); if (a.length) g.add(...a); return g; };
export const KINDS = [
  { name: 'new slick', hello: 'A fresh slick. Very round', note: 'Round again' },
  { name: 'snow tire', hello: 'A snow tire. In July', note: 'Ready for snow' },
  { name: 'cheese', hello: 'This one smells like cheese', note: 'Mice love it' },
  { name: 'doughnut', hello: 'The spare is a doughnut', note: 'Eat after the race' },
];

/* ---------- краски ---------- */
// надпись по кругу шины: слова встают дугой сверху и снизу
const ringText = (words, color) => texture(1024, 1024, (g, w) => {
  const c = w / 2; g.clearRect(0, 0, w, w); g.fillStyle = g.strokeStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 78px ${FACE}`; const r = c * .815; words.forEach((t, n) => { const step = 66 / r, m = (t.length - 1) / 2; [...t].forEach((ch, i) => { const a = (i - m) * step + n * PI; g.save(); g.translate(c, c); g.rotate(a); g.translate(0, -r); g.fillText(ch, 0, 0); g.restore(); }); });
  g.lineWidth = 7; for (const s of [0, 1]) { g.beginPath(); g.arc(c, c, r, s * PI - .42, s * PI + .42); g.stroke(); }
}, { repeat: false });
const asphalt = () => texture(1024, 1024, (g, w) => {      // площадка бокса: асфальт с жёлтой рамкой, края тают
  g.fillStyle = '#6d7178'; g.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { const v = 88 + rnd() * 62 | 0; g.fillStyle = `rgba(${v},${v + 2},${v + 7},.6)`; g.fillRect(rnd() * w, rnd() * w, 2 + rnd() * 3, 2 + rnd() * 3); }
  g.strokeStyle = '#f2b92c'; g.lineWidth = 13; g.strokeRect(w * .2, w * .56, w * .6, w * .125); g.fillStyle = 'rgba(30,32,36,.34)'; for (const [x, y, a, b] of [[.36, .61, .035, .016], [.4, .635, .014, .008]]) { g.beginPath(); g.ellipse(x * w, y * w, a * w, b * w, 0, 0, TAU); g.fill(); }
  g.globalCompositeOperation = 'destination-in'; const q = g.createRadialGradient(w / 2, w * .54, w * .16, w / 2, w * .54, w * .46); q.addColorStop(0, '#000'); q.addColorStop(.55, 'rgba(0,0,0,.92)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w);
}, { repeat: false });
const seven = () => texture(512, 512, (g, w) => { const c = w / 2; g.clearRect(0, 0, w, w); g.fillStyle = '#f6f2e8'; g.beginPath(); g.arc(c, c, w * .485, 0, TAU); g.fill(); g.fillStyle = '#17181b'; g.font = `900 330px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('7', c, c + 14); }, { repeat: false });
const crust = () => texture(512, 512, (g, w) => { g.fillStyle = '#ffcb48'; g.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) { g.fillStyle = rnd() < .5 ? 'rgba(255,214,108,.5)' : 'rgba(214,140,24,.32)'; g.beginPath(); g.arc(rnd() * w, rnd() * w, 2 + rnd() * 10, 0, TAU); g.fill(); } });
function looks(M) {
  if (M.carR) return; const soft = o => matcap('porcelain', { shade: [.6, .59, .62], ...o }), met = (n, o) => matcap(n, { shade: [.56, .57, .6], ...o }), ring = (w, c) => matcap('porcelain', { map: ringText(w, c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, shade: [.7, .7, .7] });
  Object.assign(M, {
    carR: paint(0xd2281a), padR: soft({ map: asphalt(), transparent: true, depthWrite: false }), tyreR: matcap('rubber', { tint: [1.1, 1.1, 1.14], shade: [.6, .6, .62] }), wellR: matcap('rubber', { tint: [.5, .5, .54], shade: [.6, .6, .62], side: T.DoubleSide }), rimR: met('satin', { tint: [1.04, 1.05, 1.08] }), rimB: met('blackAlu', { tint: [2.1, 2.1, 2.2] }), lipR: met('polish', { tint: [1.06, 1.06, 1.1] }), discR: met('ground', { tint: [.74, .75, .8] }), calR: paint(0xf0b21e), nutR: met('gilt', { tint: [1.22, 1.08, .8] }), studR: met('steel', { tint: [.9, .9, .94] }),
    lampR: met('rhodium', { tint: [1.1, 1.1, 1.08] }), tailR: matcap('ruby', { tint: [1.5, 1.2, 1.2] }), jackR: paint(0x1f6fb8), helmR: paint(0xf4efe2, { shade: [.66, .66, .7] }), visR: matcap('rubber', { tint: [.7, .74, .86] }), scarR: paint(0xf2c230), sevR: matcap('porcelain', { map: seven(), transparent: true, polygonOffset: true, polygonOffsetFactor: -2, shade: [.68, .68, .72], side: T.DoubleSide }),
    roundR: ring(['VERY ROUND', 'VERY ROUND'], '#f6d13a'), coldR: ring(['COLD FEET', 'COLD FEET'], '#f4f6f8'), cheR: soft({ map: crust(), tint: [1.2, 1.2, 1.1] }), cheD: soft({ tint: [1.02, .62, .12] }), doughR: soft({ tint: [1.02, .72, .4] }), glazeR: paint(0xf2699a, { shade: [.7, .62, .66] }), sprA: paint(0x2f8fe0), sprB: paint(0xffd23a), sprC: paint(0xffffff), sprD: paint(0x35b36a), snowR: soft({ tint: [1.05, 1.06, 1.1] }),
    blockR: matcap('rubber', { tint: [.86, .86, .9], shade: [.62, .62, .64] }),
  });
}

/* ---------- колёса ---------- */
const B = () => new Build(K), NUTS = Array.from({ length: 5 }, (_, i) => { const a = PI / 2 - i * TAU / 5; return [Math.cos(a) * 30, Math.sin(a) * 30]; }), studs = (r = 6.4) => NUTS.map(([x, y]) => hole(x, y, r)), disc = r => new T.Shape().absarc(0, 0, r, 0, TAU), pierced = (s, ...h) => { s.holes.push(...h); return s; };
const TREAD = [[61, 17], [63, 21.5], [68, 25], [90, 25], [95, 23], [98.6, 18], [100, 11], [100, -52], [98.6, -59], [95, -64], [88, -66], [66, -66], [62, -62], [61, -58]].reverse();
// диск: глубокая чаша, спицы парами, гайки на дне
function rim(q, mat = 'rimR') {
  const s = pierced(disc(60), ...studs()); for (let i = 0; i < 5; i++) for (const d of [-1, 1]) { const a = PI / 2 - (i + .5) * TAU / 5 + d * .3, w = .235, p = new T.Path(); p.absarc(0, 0, 57, a - w, a + w, false); p.absarc(0, 0, 47.5, a + w * .74, a - w * .74, true); p.closePath(); s.holes.push(p); }
  q.add(ext(s, 9, .8, 22), mat, [0, 0, -4.5]).add(lathe([[59, -58], [61.6, -58], [61.6, 20], [64.2, 22], [64.4, 23.6], [62.8, 24.2], [60, 22.6], [59, 19], [59, -58]], 'z', 88), 'lipR').add(lathe([[0, 6.6], [9, 6.4], [12.4, 5], [13.4, 2.4], [13.4, -1], [0, -1]].reverse(), 'z', 44), 'lipR'); for (const [x, y] of NUTS) q.add(tube(6.4, 10.4, -.2, .5, 'z', 32, .1), 'lipR', [x, y, 0]); return q;
}
const words = (M, m) => { const g = new T.RingGeometry(69, 91, 96, 1); g.scale(K, K, K); g.translate(0, 0, 25.15 * K); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, .5 + p.getX(i) / (200 * K), .5 + p.getY(i) / (200 * K)); const o = solid(g, m); o.castShadow = false; return o; };
const WHEELS = {
  flat: M => {      // спущенное: низ расплющен и всегда остаётся внизу, крутится только диск
    const g = lathe(TREAD, 'z', 120), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, y), k = clamp((r - 63) / 30, 0, 1), d = Math.max(0, -y - 82) , s = Math.exp(-((x / 52) ** 2)) * clamp((-y - 55) / 30, 0, 1); p.setXYZ(i, x * (1 + .05 * s * k), y + d * .98 * k, z + (z > -20 ? 1 : -1) * 9 * s * k * Math.sin(clamp((r - 63) / 37, 0, 1) * PI)); } g.computeVertexNormals();
    const tyre = B().add(g, 'tyreR').add(cyl(2.4, 2.4, 9, 'y', 16), 'lipR', [44, 86, 6], [0, 0, -.47]).add(cyl(5, 5, 1.4, 'y', 20), 'lipR', [46.2, 90.4, 6], [0, 0, -.47]).done(M), r = rim(B(), 'rimB').done(M); return Object.assign(group(tyre, r), { userData: { spin: [r] } });
  },
  slick: M => group(rim(B()).add(lathe(TREAD, 'z', 112), 'tyreR').done(M), words(M, M.roundR)),
  snow: M => {
    const q = rim(B(), 'rimB').add(lathe(TREAD.map(([r, z]) => [r > 94 ? r - 5 : r, z]), 'z', 96), 'tyreR'), n = 26; for (let i = 0; i < n; i++) for (const s of [0, 1, 2]) { const a = (i + (s === 1 ? .5 : 0)) / n * TAU, z = [11, -20, -51][s]; q.add(box(17, 9, 25, 1.4), 'blockR', [Math.cos(a) * 95.5, Math.sin(a) * 95.5, z], [0, 0, a - PI / 2]); if (s !== 1 && i % 2) q.add(cyl(1.8, 2.2, 2.4, 'y', 12), 'lipR', [Math.cos(a) * 101, Math.sin(a) * 101, z], [0, 0, a - PI / 2]); }
    return group(q.done(M), words(M, M.coldR));
  },
  cheese: M => {
    const s = disc(95), q = B(), holes = [[58, 34, 13], [-62, 22, 16], [-28, -66, 14], [40, -58, 10], [-22, 68, 9], [70, -18, 7], [-70, -26, 8], [12, 74, 6], [6, -78, 6.5]]; s.holes.push(...studs(5.6), ...holes.map(h => hole(...h))); q.add(ext(s, 8, 0, 40), 'cheR', [0, 0, -4]).add(lathe([[60, -60], [92, -60], [98, -57], [100, -51], [100, -8], [99, -3], [95, 0], [94.6, -4], [94, -8], [60, -8]], 'z', 96), 'cheR');
    for (const [x, y, r] of holes) { const p = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * PI / 2; p.push([Math.sin(a) * r, -.2 - Math.cos(a) * r * .95]); } q.add(lathe(p.reverse(), 'z', 32), 'cheD', [x, y, 0]); } for (let i = 0; i < 17; i++) { const a = i * 2.4, z = -14 - (i * 37 % 40); q.add(new T.SphereGeometry(4 + i % 4 * 1.6, 18, 12), 'cheD', [Math.cos(a) * 98.6, Math.sin(a) * 98.6, z], [0, 0, a], [.34, 1, 1]); }
    for (const [x, y] of NUTS) q.add(tube(5.6, 14.5, 0, 1.6, 'z', 36, .3), 'lipR', [x, y, 0]); return Object.assign(group(q.done(M)), { userData: { pit: holes[1] } });
  },
  donut: M => {
    const q = B(), t = [], g = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU; t.push([69 + Math.cos(a) * 31, -20 - Math.sin(a) * 30]); } q.add(lathe(t.reverse(), 'z', 88), 'doughR'); for (let i = 0; i <= 16; i++) { const a = mix(-.16, PI + .16, i / 16); g.push([69 + Math.cos(a) * 32.4, -20 + Math.sin(a) * 31.6]); }
    const l = lathe(g, 'z', 120), p = l.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), r = Math.hypot(x, y), e = clamp((-6 - z) / 14, 0, 1) * (r > 69 ? 1 : 0); p.setZ(i, z - e * (6 + 6 * Math.sin(a * 7) + 4 * Math.sin(a * 11 + 1))); } l.computeVertexNormals(); q.add(l, 'glazeR');
    for (let i = 0; i < 120; i++) { const a = i * 2.39996 + rnd() * .3, u = rnd(), w = mix(.42, PI - .42, u), r = 69 + Math.cos(w) * 33.2, n = i * 1.7; q.add(lathe([[0, -4.6], [1, -4.2], [1.55, -3], [1.55, 3], [1, 4.2], [0, 4.6]], 'y', 8), 'spr' + 'ABCD'[i % 4], [Math.cos(a) * r, Math.sin(a) * r, -20 + Math.sin(w) * 32.4], [Math.sin(n) * .3 + (PI / 2 - w) * Math.sin(a) * -.7, (PI / 2 - w) * Math.cos(a) * .7, n]); }
    q.add(ext(pierced(disc(45), ...studs()), 7, .8, 48), 'rimR', [0, 0, -3.5]).add(lathe([[0, 6.6], [9, 6.4], [12.4, 5], [13.4, 2.4], [13.4, -1], [0, -1]].reverse(), 'z', 44), 'lipR'); for (const [x, y] of NUTS) q.add(tube(6.4, 10.4, -.2, .5, 'z', 32, .1), 'lipR', [x, y, 0]); return group(q.done(M));
  },
};
const ORDER = ['slick', 'snow', 'cheese', 'donut'];

/* ---------- машина, домкрат, гайки ---------- */
const CX = (x, y, z = 0) => [(x - REAR[0]) * Q, (y - REAR[1]) * Q, z * Q - 216];      // точка игрушечной машинки → мм от ступицы; ступица глубже крыла
function car(M) {
  const o = group(), k = Q * K, sh = shellGeo().clone(); sh.scale(k, k, k); sh.translate(...CX(0, 0).map(c => c * K)); const body = solid(sh, M.carR); o.add(body); const q = B();
  q.add(new T.CylinderGeometry(108.6, 108.6, 106, 60, 1, true, PI / 2 - .46, PI + .92).rotateX(PI / 2), 'wellR', [0, 0, -25]).add(cyl(112, 112, 2, 'z', 48), 'wellR', [0, 0, -74]).add(brick(720, 10, 300), 'wellR', [190, -44, -216]).add(tubePath(Array.from({ length: 25 }, (_, i) => { const a = mix(-.46, PI + .46, i / 24); return [Math.cos(a) * 109.6, Math.sin(a) * 109.6, 39.5]; }), 4.2, 96, 12), 'lipR');
  for (const s of [1, -1]) { const y = 12.2, z = s * 15.2, x = noseAt(y, z) + 1.1, c = CX(x, y, z); q.add(lathe([[0, -20], [25, -20], [32, -4], [32, 3], [29, 5], [27, 1], [0, -9]], 'x', 36), 'lampR', c); const e = CX(tailAt(13, z) - .1, 13, z); q.add(lathe([[0, 9], [9, 7], [15, 2], [17, -6], [0, -6]].reverse(), 'x', 32).rotateY(PI), 'tailR', e).add(lathe([[15.6, -6], [18.6, -6], [18.6, 3], [16.4, 4]], 'x', 32).rotateY(PI), 'lipR', e); }
  for (const z of [6, 11]) q.add(tube(9, 12, -34, 60, 'x', 28, 1), 'lipR', CX(-39.6, 6.2, z));
  const f = CX(...FRONT, 18.4), arc = (r, z) => Array.from({ length: 25 }, (_, i) => { const a = mix(-.36, PI + .36, i / 24); return [f[0] + Math.cos(a) * r, f[1] + Math.sin(a) * r, z]; });      // передняя арка: ниша и хром по краю
  q.add(new T.CylinderGeometry(96, 96, 98, 48, 1, true, PI / 2 - .36, PI + .72).rotateX(PI / 2), 'wellR', [f[0], f[1], -29]).add(cyl(99, 99, 2, 'z', 40), 'wellR', [f[0], f[1], -74]).add(tubePath(arc(96.6, 30), 4, 80, 12), 'lipR');
  const lip = []; for (let i = 0; i <= 36; i++) { const a = i / 36 * TAU, y = 8 + Math.cos(a) * 2.35, z = Math.sin(a) * 6.5; lip.push(CX(noseAt(y, z) - .1, y, z)); } q.add(tubePath(lip, 4.4, 120, 12), 'lipR').add(cyl(80, 80, 3, 'x', 48), 'wellR', CX(35.2, 8, 0), [0, 0, 0], [1, .38, 1]); for (const y of [6.9, 8, 9.1]) q.add(cyl(3, 3, 144, 'z', 14), 'lipR', CX(36.6, y, 0));      // решётка в пасти
  const sill = [], xs = Array.from({ length: 31 }, (_, i) => mix(-12.6, 15.6, i / 30)); for (const s of [1, -1]) { sill.push(...xs.map(x => { const c = CX(x, 0, 0); return [c[0], -(sideAt(x, 5.4, s) + s * .24) * Q]; })); xs.reverse(); } q.add(ext(poly(sill), 23, 3, 4).rotateX(-PI / 2), 'lipR', [0, CX(0, 5.05)[1], -216]); o.add(q.done(M)); const w = WHEELS.slick(M); w.position.set(f[0] * K, f[1] * K, 0); w.scale.setScalar(.88); const nuts = B(); for (const [x, y] of NUTS) nuts.add(nutGeo(), 'nutR', [x, y, 0]); w.add(nuts.done(M)); o.add(w);
  const a = 6.4, sg = decal(k, a, (u, v) => { const x = 1.5 + u, y = 12 + v; return [x, y, sideAt(x, y, 1)]; }), sm = solid(sg.g, M.sevR); sm.castShadow = false; sm.position.set(...CX(0, 0).map(c => c * K)); o.add(sm);
  const d = B(), c = CX(SEAT[0], 0); d.add(new T.SphereGeometry(62, 40, 28), 'helmR', [c[0], 176, -216]).add(new T.SphereGeometry(63.4, 40, 14, -.95, 1.9, 1.32, .52).rotateY(PI / 2), 'visR', [c[0], 176, -216]).add(lathe([[50, 0], [62, 6], [66, 16], [60, 26], [46, 30]], 'y', 40), 'scarR', [c[0], 96, -216]).add(limbGeo([-60, 122, 30], [-150, 138, 60], 11), 'scarR', [c[0], 0, -216]).add(limbGeo([-60, 116, 10], [-160, 104, 26], 11), 'scarR', [c[0], 0, -216]).add(lathe([[0, -40], [70, -40], [66, 60], [44, 104], [0, 106]], 'y', 40), 'jackR', [c[0], 0, -216]); o.add(d.done(M));
  return Object.assign(o, { userData: { front: w } });
}
const limbGeo = (a, b, r) => tubePath([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 9, (a[2] + b[2]) / 2], b], r, 14, 10);
const nutGeo = () => { const r = 21 / Math.sqrt(3) - .15, s = new T.Shape(); for (let i = 0; i < 6; i++) s[i ? 'lineTo' : 'moveTo'](Math.cos(i * PI / 3) * r, Math.sin(i * PI / 3) * r); s.closePath(); s.holes.push(hole(0, 0, 5.2)); const g = ext(s, 11, 1, 10); g.translate(0, 0, 7); return g; };
const nut = M => B().add(nutGeo(), 'nutR').add(tube(5.2, 13.2, .4, 2.2, 'z', 40, .5), 'nutR').done(M);
function hub(M) {
  const s = pierced(disc(60), hole(0, 0, 12)); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = 50 + (i % 3 - 1) * 4.4; s.holes.push(hole(Math.cos(a) * r, Math.sin(a) * r, 1.9)); } const q = B(); q.add(ext(s, 7, .4, 9), 'discR', [0, 0, -25]).add(ext(disc(60), 7, .4, 48), 'discR', [0, 0, -36]).add(lathe([[0, -9.6], [37, -9.6], [39, -11], [39, -28], [0, -28]].reverse(), 'z', 56), 'rimB').add(lathe([[0, -4], [11, -4], [12.6, -6], [12.6, -12], [0, -12]].reverse(), 'z', 36), 'studR');
  for (const [x, y] of NUTS) q.add(lathe([[0, 17], [3.4, 17], [4.8, 15], [4.8, -12], [0, -12]].reverse(), 'z', 20), 'studR', [x, y, 0]); const c = new T.Shape(); c.absarc(0, 0, 66, -.52, .52, false); c.absarc(0, 0, 40.5, .52, -.52, true); c.closePath(); const o = q.done(M), f = B().add(ext(c, 34, 3, 16), 'calR', [0, 0, -31], [0, 0, 2.5]).done(M); return Object.assign(group(o, f), { userData: { spin: o } });
}
function jack(M) {
  const base = B().add(ext(rounded(-34, -9, 34, 9, 7), 74, 1.5, 8), 'jackR', [0, 9, 0], [0, 0, 0]).add(tube(17, 24, 14, 50, 'y', 40, 1.5), 'jackR').add(cyl(9, 9, 70, 'z', 24), 'tyreR', [-30, 8, 0]).add(cyl(9, 9, 70, 'z', 24), 'tyreR', [30, 8, 0]).add(tubePath([[-20, 22, 10], [-60, 34, 16], [-112, 62, 22]], 5, 20, 12), 'lipR').add(cyl(8, 8, 34, 'x', 20), 'tyreR', [-126, 70, 23.6], [0, 0, -.5]).done(M), top = B().add(cyl(16, 16, 46, 'y', 36), 'lipR', [0, -23, 0]).add(cyl(26, 23, 8, 'y', 36), 'tyreR', [0, 3, 0]).done(M);
  const o = group(base, top); o.userData.top = top; return o;
}

export class Pit {
  constructor(M, root, bus, { link }) {
    looks(M); this.M = M; this.b = bus; this.sim = link; this.o = group(); root.add(this.o); this.t = 0; this.last = {};
    const pad = this.pad = solid(new T.PlaneGeometry(74, 74).rotateX(-PI / 2), M.padR); pad.castShadow = false; pad.renderOrder = -3; pad.position.set(0, GROUND, 0); this.o.add(pad);
    this.car = car(M); this.hub = hub(M); this.car.add(this.hub); this.o.add(this.car); this.jack = jack(M); this.jack.position.set(JACK, GROUND, -3); this.o.add(this.jack);
    this.nuts = NUTS.map(([x, y], i) => { const o = nut(M); this.o.add(o); return { o, i, x: x * K, y: y * K, a: 0, rot: 0, off: false, done: false, crack: false, fly: null, back: null, lie: V(-2.6 + i * 1.5, GROUND + .06, 1.5 + i % 2 * .85) }; });
    this.set = {}; this.wheel = this.old = this.fresh = null; this.y = 0; this.x = 0; this.bob = 0; this.vy = 0; this.tilt = V(0, 0, 0); this.ten = null;
  }
  make(k) { return this.set[k] ||= (w => { this.o.add(w); w.visible = false; return { o: w, kind: ORDER.indexOf(k), id: k }; })(WHEELS[k](this.M)); }
  sound(n, v, r) { if (this.t - (this.last[n] ?? -9) < .085) return; this.last[n] = this.t; this.b.sound(n, v, r ?? .94 + rnd() * .12); }
  mount(w) { if (this.wheel && this.wheel !== w) this.wheel.o.visible = false; this.wheel = w; w.o.visible = true; w.o.scale.setScalar(1); w.o.rotation.set(0, 0, 0); }

  /* приезд, замена, отъезд */
  arrive(n) { this.mount(this.make(n ? ORDER[(n - 1) % 4] : 'flat')); this.low = n ? UP : UP + 17.6 * K; this.x = n ? -58 : -44; this.y = -this.low; this.go = 0; this.car.visible = true; for (const q of this.nuts) Object.assign(q, { a: 0, off: false, done: false, crack: false, fly: null, back: null, home: true }); this.lifted = false; this.jackY = 0; this.dropped = false; }
  roll(t) { const d = this.sim.rounds ? 1.9 : 1.35, k = clamp(t / d, 0, 1), from = this.sim.rounds ? -58 : -44; this.x = from * (1 - k) ** 3 * (1 + 0 * k); if (k < 1) return false; const u = clamp((t - d) / .45, 0, 1); if (!this.lifted) { this.lifted = true; this.sound('rwjack', .35, 1.5); } this.y = -this.low * (1 - ease(u)); return u >= 1; }
  drop(i) { const n = this.nuts[i], p = V(n.x, n.y, 9 * K); n.home = false; n.fly = { t: 0, from: p, to: n.lie, hit: 0 }; }
  back() { this.nuts.forEach((n, i) => { n.off = n.done = n.crack = false; n.a = 1; n.fly = null; n.back = { t: -i * .05, from: n.o.position.clone() }; }); }
  meet(i, a) { const n = this.nuts[i], s = PI / 3, d = a + PI / 6 - n.rot; n.rot += d - Math.round(d / s) * s; }      // пока гайка под головкой не видна, её грани встают по граням головки
  nutZ(i) { const n = this.nuts[i]; return n.a * 5 + 1.4; }
  off(k) { const w = this.wheel.o, e = ease(k); w.position.set(0, .35 * e, 7.2 * e); w.rotation.y = -.12 * Math.sin(k * PI); if (k < 1) return false; this.old = { w: this.wheel, t: 0, x: w.position.x, z: w.position.z }; this.wheel = null; return true; }
  bring(n) { const id = ORDER[n % 4], w = this.fresh = this.make(id); w.o.visible = true; w.o.scale.setScalar(1); this.come(0); if (id === 'cheese' && !this.sim.ten && !this.ten) { const g = this.sim.p.rail.obj.userData.ten.clone(); g.visible = true; g.traverse(c => { c.visible = true; }); this.o.add(g); this.ten = { o: g, t: -.95, from: null }; } }
  come(k) { const w = this.fresh.o, u = 1 - (1 - clamp(k, 0, 1)) ** 2, x = mix(19, 3.4, u); w.position.set(x, -UP, 7.5); w.rotation.set(0, 0, -(x - 3.4) / (R * K)); }
  on(k) { const w = this.fresh.o, a = ease(k / .48), b = ease((k - .44) / .56); w.position.set(mix(3.4, 0, a), mix(-UP, 0, a), mix(7.5, 4.6, a) - 4.6 * b); w.rotation.set(0, 0, 0); if (k < 1) return false; this.mount(this.fresh); return true; }
  grabAt() { return [0, 1.4, 1.5]; }
  lower(t) { if (!this.dropped) { this.dropped = true; this.sound('rwjack', .95); this.b.buzz(30); } if (this.y > -UP) { this.vy = (this.vy || 0) - 46 * this.dt; this.y = Math.max(-UP, this.y + this.vy * this.dt); if (this.y === -UP) { this.bob = -.34; this.vy = 0; this.b.shake(.5); } return false; } return true; }
  leave(t, dt) { const v = Math.min(46, t * 34); this.x += v * dt; if (t < .8 && (this.puff = (this.puff || 0) - dt) < 0) { this.puff = .07; this.b.smoke(2, [this.x - 1.4, GROUND + .5, .6], 1.5, .8); } if (this.x > 30) this.car.visible = false; return !this.car.visible; }
  tenAt() { const t = this.ten; return t && t.t > .55 && !t.home ? t.o.position.clone().add(V(0, .6, 0)) : null; }
  found() { this.ten.home = this.ten.o.position.clone(); this.ten.t = 0; }
  get flying() { return !!this.ten?.home; }
  railAt(k) { return V(0, (GROUND + 66 * K) * k + Math.sin(k * PI) * .6, 5.4 * k); }

  step(dt, s) {
    this.t += dt; this.dt = dt; this.bob += (this.bv = ((this.bv || 0) - this.bob * 260 * dt) * Math.exp(-dt * 9)) * dt;
    for (const n of this.nuts) { if (n.fly) { n.fly.t += dt; } if (n.back) { const was = n.back.t; n.back.t += dt; if (was < .34 && n.back.t >= .34) this.sound('rwnut', .4, 1.2 + n.i * .05); if (n.back.t > .5) { n.back = null; n.home = true; } } }
    if (this.old) { const q = this.old; const was = q.t; q.t += dt; if (was < .95 && q.t >= .95) { this.sound('rwwheel', .5, .8); this.b.shake(.15); } if (q.t > 1.2) { q.w.o.visible = false; this.old = null; } } const e = this.ten; if (e) { e.t += dt; if (e.home && e.t > .7) { this.o.remove(e.o); this.ten = null; } }
  }
  pose(k, s) {
    const o = this.o; o.visible = k > .02; o.scale.setScalar(Math.max(.02, k)); if (!o.visible) return; const x = this.x, y = this.y, bob = this.bob; this.car.position.set(x, y + bob, 0); this.hub.position.set(0, -bob, 0); const roll = -x / (R * K); this.hub.userData.spin.rotation.z = roll; const f = this.car.userData.front; f.rotation.z = roll / .88; f.visible = Math.abs(x) > 3; this.pad.visible = true;
    // колесо на ступице: пока гайки затянуты с одного края, оно сидит криво
    if (this.wheel) { const w = this.wheel.o; if (s.phase !== 'pull') { w.position.set(x, y, 0); const m = V(0, 0, 0); let a = 0, b = 0, c = 0; if (s.phase === 'on') for (const n of this.nuts) { const g = 1 - n.a; a += n.x * g; b += n.y * g; c += g; } const f = s.phase === 'on' ? (5 - c) / 5 : 0; m.set(-b * .012 * f, a * .012 * f, 0); this.tilt.lerp(m, .2); const spin = this.wheel.o.userData.spin; const wob = s.phase === 'leave' && s.star === false ? .07 : 0; w.rotation.set(this.tilt.x + Math.cos(roll) * wob, this.tilt.y + Math.sin(roll) * wob, spin ? 0 : roll); if (spin) for (const q of spin) q.rotation.z = roll; w.position.z = this.tilt.length() * .9; } }
    if (this.old) { const q = this.old, u = q.t, w = q.w.o, dx = 9 * u + 16 * u * u; w.position.set(q.x - dx, .35 + 7 * u - 9 * u * u, q.z + 3 * u); w.rotation.set(0, 0, 0); const sp = w.userData.spin; if (sp) for (const g of sp) g.rotation.z = dx / 6; else w.rotation.z = dx / 6; }
    for (const n of this.nuts) {
      const p = n.o.position, r = n.o.rotation; n.o.visible = true; if (n.fly) { const t = n.fly.t, a = clamp(t / .2, 0, 1), b = clamp((t - .2) / .42, 0, 1), c = clamp((t - .62) / .24, 0, 1); p.copy(n.fly.from); p.z += a * 1.0; r.set(0, 0, n.rot + a * 9); if (b > 0) { const f = p.clone(); p.lerpVectors(f, n.fly.to, b); p.y = mix(f.y, n.fly.to.y, b * b) + (c ? Math.sin(c * PI) * .42 : 0); r.set(-b * PI / 2, 0, n.rot + 9 + b * 5); if (b >= 1 && !n.fly.hit) { n.fly.hit = 1; this.sound('rwnut', .7, .9 + n.i * .05); } } }
      else if (n.back) { const t = Math.max(0, n.back.t), a = ease(t / .34), b = clamp((t - .3) / .2, 0, 1), z = 17 * K; p.lerpVectors(n.back.from, V(n.x, n.y, z + 1.2), a); p.y += Math.sin(a * PI) * 1.2; p.z -= b * (1.2 + z - 5 * K); r.set(-(1 - a) * PI / 2, 0, n.rot + a * 6 + b * 5); }
      else if (n.home) { const c = Math.cos(roll), q = Math.sin(roll); p.set(x + n.x * c - n.y * q, y + n.x * q + n.y * c, n.a * 5 * K); r.set(0, 0, n.rot + roll); }
    }
    const j = this.jack, up = -(4.18 * Q * K) - GROUND + Math.min(0, y) - .1; j.visible = Math.abs(x) < .05 || x > 0; j.userData.top.position.y = Math.max(50 * K, j.visible && s.phase !== 'leave' ? up : 50 * K); 
    const e = this.ten; if (e) { const w = this.fresh?.o || this.wheel?.o; if (e.home) { const u = ease(e.t / .6), to = s.p.rail.obj.localToWorld ? V(...[0, 0, 0]) : null, g = s.p.rail.obj, h = g.userData.ten.position.clone().applyQuaternion(g.quaternion).add(g.position); e.o.position.lerpVectors(e.home, h, u); e.o.position.y += Math.sin(u * PI) * 2; e.o.rotation.set((1 - u) * 1.2, u * TAU, 0); } else { const h = V(-62 * K, 22 * K, 0), t = e.t; if (t < 0) { h.applyAxisAngle(V(0, 0, 1), w.rotation.z).add(w.position); e.o.position.copy(h); e.o.rotation.set(PI / 2, 0, 0); e.from = h.clone(); } else { const u = clamp(t / .5, 0, 1), v = clamp((t - .5) / .3, 0, 1), to = V(.6, GROUND, 11); e.o.position.lerpVectors(e.from, to, u); e.o.position.y = mix(e.from.y, GROUND, u * u) + Math.sin(v * PI) * .5; e.o.rotation.set(PI / 2 * (1 - ease(u)), u * 4, 0); if (u >= 1 && !e.hit) { e.hit = 1; this.sound('rwnut', .7, 1.3); } } } }
  }
}
