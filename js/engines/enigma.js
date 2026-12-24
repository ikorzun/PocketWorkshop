// «Энигма I»: 26 клавиш, 26 ламп, три ротора, рефлектор B и перемычки. Миллиметры, X вправо, Y вверх, Z к оператору.
import * as T from '../../vendor/three.js';
import { cyl, lathe, ext, tube, box, brick, rounded, hole, tubePath, link, inside, click, Build } from '../kit.js';
import { caps, loadCaps, matcap, inked, paint, texture } from '../materials.js';
import { Cipher } from './cipher.js';

const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, K = .02, A26 = TAU / 26, V = (x, y, z) => new T.Vector3(x, y, z), XX = V(1, 0, 0);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), at = (x, y, z) => [x * K, y * K, z * K], ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], L = k => ABC[k];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

/* ---------- раскладка ---------- */
const ROWS = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML'], P = 27, grid = (fn) => { const o = []; ROWS.forEach((s, r) => [...s].forEach((c, i) => { o[ABC.indexOf(c)] = fn((i - (s.length - 1) / 2) * P, r); })); return o; };
const KEYS = grid((x, r) => [x, 54 + r * 33]), LAMPS = grid((x, r) => [x, -47 + r * 30]), PLUG = grid((x, r) => [x, 84 - r * 27]);
const AY = 60, AZ = -112, UPY = 118, GAP = 7, RX = [-32, 0, 32], PLUGS = 'AV BS CG', FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif', SPOT = 30;
const spin = (i, r = SPOT) => [AY + r * Math.cos(i * A26), AZ - r * Math.sin(i * A26)];      // контакт номер i на диске: A сверху, дальше от оператора

/* ---------- краски ---------- */
const strip = () => { const c = document.createElement('canvas'), w = 96, h = 26 * 72; c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#d6d3c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#17171a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 56px ${FACE}`; for (let i = -1; i < 27; i++) { g.fillText(ABC[(i + 26) % 26], w / 2, h - i * 72 + 4); g.fillRect(0, h - (i + .5) * 72 - 1.5, w, 3); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const plan = (list, w, h, S, draw) => inked(w * S, h * S, (g, W, H) => { g.translate(W / 2, H / 2); list.forEach((p, k) => { g.save(); g.translate(p[0] * S, p[1] * S); draw(g, k, S); g.restore(); }); }, [1.12, 1.1, 1.02]);
const card = () => texture(560, 700, (g, w, h) => {
  g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#2b2620'; g.lineWidth = 3; g.strokeRect(20, 20, w - 40, h - 40); g.textAlign = 'center'; g.font = `700 46px ${FACE}`; g.fillText('DAILY KEY', w / 2, 92); g.fillRect(60, 116, w - 120, 3); g.textAlign = 'left';
  [['Rotors', 'I   II   III'], ['Rings', 'A   A   A'], ['Start', 'A   A   A'], ['Cables', PLUGS.replace(/ /g, '   ')]].forEach(([a, b], i) => { const y = 190 + i * 104; g.font = `500 28px ${FACE}`; g.globalAlpha = .7; g.fillText(a, 62, y); g.globalAlpha = 1; g.font = `700 44px ${FACE}`; g.fillText(b, 62, y + 48); g.fillRect(60, y + 66, w - 120, 1.5); }); g.font = `500 25px ${FACE}`; g.globalAlpha = .75; g.fillText('Both ends need the same key.', 62, 628);
}, { repeat: false });
const badge = () => texture(640, 260, (g, w, h) => { g.fillStyle = '#141416'; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 4, h / 2 - 4, 0, 0, TAU); g.fill(); g.strokeStyle = g.fillStyle = '#d9c48c'; g.lineWidth = 7; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 20, h / 2 - 20, 0, 0, TAU); g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 104px Georgia,"DejaVu Serif",serif`; g.fillText('ENIGMA', w / 2, h / 2 + 6, w - 130); }, { repeat: false });
function looks(M) {
  if (M.deckE) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .56, .58], ...o });
  Object.assign(M, {
    woodE: matcap('wood', { lacquer: true, map: M.maple.map, color: 0xb9ab9c, shade: [.5, .47, .46] }), woodI: matcap('wood', { lacquer: true, map: M.maple.map, color: 0xd9cdbf, shade: [.5, .48, .46] }), deckE: matcap('blackAlu', { tint: [1.25, 1.25, 1.3], shade: [.76, .76, .78] }), coverE: matcap('blackAlu', { tint: [1.25, 1.25, 1.3], shade: [.76, .76, .78] }), panelE: matcap('blackAlu', { tint: [1.05, 1.05, 1.12], shade: [.76, .76, .78] }),
    keyE: paint(0x141416), bakeE: matcap('rubber', { tint: [1.1, 1, .94], shade: [.6, .6, .62] }), nickE: met('rhodium', [.05, .02, 30], { tint: [1.06, 1.05, 1.02] }), steelE: met('ground', [.08, .04, 34]), brassE: met('gilt', [.06, .03, 30], { tint: [1.2, 1.06, .8] }), milkE: matcap('porcelain', { tint: [.21, .19, .17], shade: [.8, .8, .8] }), bulbE: matcap('porcelain', { tint: [1.02, .95, .8], shade: [.7, .68, .66] }),
    stripE: matcap('porcelain', { map: strip(), shade: [.62, .62, .64] }), cardE: matcap('porcelain', { map: card(), shade: [.66, .64, .62] }), badgeE: matcap('porcelain', { map: badge(), shade: [.66, .64, .62], transparent: true }), cordR: paint(0x6d1f22, { lacquer: false }), cordB: paint(0x25364e, { lacquer: false }), cordG: paint(0xa77a2c, { lacquer: false }), cellE: paint(0x8d2f22),
    inkK: plan(ABC.map((_, k) => [(k % 6 - 2.5) * 16, (Math.floor(k / 6) - 2) * 16]), 96, 80, 8, (g, k, S) => { g.font = `600 ${10.5 * S}px ${FACE}`; g.fillText(L(k), 0, .5 * S); }), inkL: plan(LAMPS, 252, 100, 6, (g, k, S) => { g.font = `600 ${10 * S}px ${FACE}`; g.globalAlpha = .72; g.fillText(L(k), 0, .5 * S); }),
    inkP: plan(PLUG.map(([x, y]) => [x - 8.4, 57 - y]), 262, 84, 6, (g, k, S) => { g.font = `600 ${7.4 * S}px ${FACE}`; g.fillText(L(k), 0, 0); }), inkC: inked(1056, 384, (g, W, H) => { g.font = `600 26px ${FACE}`; g.textAlign = 'left'; g.fillText('OFF', 906, 118); g.fillText('ON', 990, 196); ['I', 'II', 'III'].forEach((s, i) => { g.textAlign = 'center'; g.font = `600 24px ${FACE}`; g.fillText(s, W / 2 + (RX[i] - 4) * 4, 300); }); }, [1.1, 1.08, 1]),
    lampE: Object.assign(new T.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })), haloE: new T.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, blending: T.AdditiveBlending, color: 0xffa838, map: texture(128, 128, g => { const c = g.createRadialGradient(64, 64, 4, 64, 64, 63); c.addColorStop(0, 'rgba(255,255,255,.9)'); c.addColorStop(.35, 'rgba(255,255,255,.34)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); }, { repeat: false }) }),
    wireE: new T.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, toneMapped: false, depthTest: false, depthWrite: false }), wireB: new T.MeshBasicMaterial({ color: 0x2f8fff, transparent: true, toneMapped: false, depthTest: false, depthWrite: false }),
  });
}
const flat = (M, w, h, mat, x, y, z, up = true) => { const o = new T.Mesh(new T.PlaneGeometry(w * K, h * K), M[mat]); if (up) o.rotation.x = -PI / 2; o.position.set(x * K, y * K, z * K); o.userData.noGhost = o.userData.ink = true; o.receiveShadow = true; return o; };

/* ---------- детали ---------- */
const plate = (x0, z0, x1, z1, r, holes = []) => { const s = rounded(x0, -z1, x1, -z0, r); s.holes.push(...holes); return s; };      // лист в плоскости стола: (x, −z)
const lay = [-PI / 2, 0, 0], rect = (x, z, w, d, r = 1.5) => rounded(x - w / 2, -z - d / 2, x + w / 2, -z + d / 2, r, T.Path);
const ring = M => {      // кольцо с буквами: растущий номер уходит от оператора, буква стоит прямо, если смотреть спереди сверху
  const n = 104, R = 43.6 * K, w = 5 * K, p = [], q = [], u = [], ix = []; for (let j = 0; j <= n; j++) { const t = j / n, f = -t * TAU; for (const s of [-1, 1]) { p.push(s * w, R * Math.cos(f), R * Math.sin(f)); q.push(0, Math.cos(f), Math.sin(f)); u.push((s + 1) / 2, t); } if (j < n) { const a = j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); const o = new T.Mesh(g, M.stripE); o.position.x = -3 * K; o.userData.noGhost = true; o.receiveShadow = true; return o;
};
const wavy = (R, a, k, saw) => { const s = new T.Shape(), n = k * (saw ? 2 : 8); for (let i = 0; i < n; i++) { const t = i / n * TAU, r = saw ? (i % 2 ? R : R + a) : R + a * Math.cos(t * k), f = saw && i % 2 ? t + PI / k * .8 : t; s[i ? 'lineTo' : 'moveTo'](Math.cos(f) * r, Math.sin(f) * r); } s.closePath(); s.holes.push(hole(0, 0, 5)); return s; };
const rotor = no => M => {
  const q = B().add(tube(4.6, 38, -13.4, 9, 'x', 64), 'bakeE').add(tube(36, 43.4, -9, 3, 'x', 80), 'steelE').add(ext(wavy(50.6, 1.3, 26), 4.6, .5, 4), 'nickE', [6.6, 0, 0], [0, PI / 2, 0]).add(ext(wavy(37, 4, 26, true), 2.6, .2, 2), 'steelE', [11, 0, 0], [0, PI / 2, 0]).add(tube(4.6, 14, -14, 17.6, 'x', 40), 'nickE');
  for (let i = 0; i < 26; i++) { const y = SPOT * Math.cos(i * A26), z = -SPOT * Math.sin(i * A26); q.add(cyl(2, 2, .8, 'x', 14), 'brassE', [-13.7, y, z]).add(cyl(1.3, 1, 5.6, 'x', 12), 'brassE', [15.1, y, z]); }
  const o = q.done(M); o.add(ring(M)); return o;
};
const cord = (pair, mat, sag, out) => M => inside(lead(pair, mat, sag, out, M)), lead = (pair, mat, sag, out, M) => {
  const [a, b] = [...pair].map(c => PLUG[ABC.indexOf(c)]), q = B(), z = 162.5; for (const [x, y] of [a, b]) q.add(box(8.6, 22, 17, 2), 'keyE', [x, y - 1, z + 9.4]).add(cyl(2.3, 2.3, 8, 'z', 16), 'brassE', [x, y + 5.4, z - 2]).add(cyl(1.7, 1.7, 8, 'z', 16), 'brassE', [x, y - 6.6, z - 2]).add(cyl(2.6, 3.4, 7, 'z', 18), 'keyE', [x, y - 1, z + 20]);
  const f = [a[0], a[1] - 1, z + 22], t = [b[0], b[1] - 1, z + 22], m = [(f[0] + t[0]) / 2, Math.min(f[1], t[1]) - sag, z + out]; return q.add(tubePath([f, [f[0], f[1] - 2, z + out - 11], [f[0] * .72 + t[0] * .28, (f[1] + m[1]) / 2 - 4, z + out - 1], m, [f[0] * .28 + t[0] * .72, (t[1] + m[1]) / 2 - 4, z + out - 1], [t[0], t[1] - 2, z + out - 11], t], 2.5, 72, 12), mat).done(M);
};
const SCREW = { keys: [[-124, 41], [124, 41], [-124, 153], [124, 153]], film: [[-124, -57], [124, -57], [-124, 26], [124, 26]], lamps: [[-114, -17], [114, -17]], cover: [[-127, -152], [127, -152]], plugs: [[-124, 92], [124, 92], [-124, 22], [124, 22]] };
const MAKE = {
  case: M => {
    const q = B().add(box(284, 8, 344, 2), 'woodE', [0, 4, 0]); for (const x of [-137, 137]) q.add(box(10, 106, 344, 2), 'woodE', [x, 59, 0]).add(brick(5, 88, 5), 'woodI', [x * .945, 52, 30]); q.add(box(265, 106, 7, 1.5), 'woodE', [0, 59, -168.5]).add(box(265, 6, 10, 1.5), 'woodE', [0, 11, 167]);
    for (const x of [-1, 1]) { for (const z of [-1, 1]) q.add(box(3, 24, 24, 1), 'nickE', [x * 141.6, 98, z * 159]); q.add(box(4, 9, 78, 3), 'bakeE', [x * 148, 74, 0]).add(box(9, 12, 9, 2), 'nickE', [x * 144, 74, -40]).add(box(9, 12, 9, 2), 'nickE', [x * 144, 74, 40]).add(box(2, 14, 20, .6), 'nickE', [x * 142, 100, 60]); }
    for (const x of [-127, 127]) q.add(brick(10, 60, 14), 'woodI', [x, 38, 96]);
    for (const [x, z] of [...SCREW.keys, ...SCREW.film]) q.add(z > 100 ? brick(8, 89, 8) : brick(6, 89, 6), 'woodI', [x, 52.5, z]); for (const [x, z] of SCREW.cover) q.add(brick(6, 97, 6), 'woodI', [x, 56.5, z]); for (const [x, z] of SCREW.lamps) q.add(cyl(4, 4, 56.5, 'y', 20), 'steelE', [x, 36.25, z]);      // стойки под винты панелей
    for (const z of [-1, 1]) q.add(brick(46, 5, 3), 'steelE', [-66, 10.5, AZ + z * 29.8]); q.add(box(8, 56, 20, 1.5), 'steelE', [-96, 36, AZ]).add(brick(3, 14, 50), 'woodI', [82.3, 15, -132]);      // салазки рефлектора, упор рычага, бортик батареи
    return q.done(M);
  },
  cell: M => inside(B().add(box(38, 66, 46, 3), 'cellE', [108, 41, -132]).add(box(39, 16, 47, 3), 'brassE', [108, 26, -132]).add(box(34, 3, 40, 1), 'keyE', [108, 75, -132]).add(cyl(3, 3, 8, 'y', 20), 'brassE', [100, 80, -132]).add(cyl(3, 3, 8, 'y', 20), 'brassE', [116, 80, -132]).add(tubePath([[100, 82, -132], [96, 92, -126], [92, 84, -102], [90, 40, -97], [90, 11, -80], [90, 10, -36]], 1.3, 40, 8), 'cordR').add(tubePath([[116, 82, -132], [118, 92, -124], [108, 70, -99], [100, 30, -95], [98, 10, -74], [98, 10, -36]], 1.3, 40, 8), 'cordB').done(M)),
  keys: M => {
    const o = new T.Group(), q = B().add(ext(plate(-131, 33, 131, 161, 2, KEYS.map(([x, z]) => hole(x, -z, 4.4))), 3, .4, 20), 'deckE', [0, 98.5, 0], lay).add(box(250, 5, 12, 1), 'steelE', [0, 40, 54]).add(box(250, 5, 12, 1), 'steelE', [0, 40, 87]).add(box(250, 5, 12, 1), 'steelE', [0, 40, 120]); for (const x of [-118, 118]) q.add(brick(6, 60, 100), 'steelE', [x, 68, 92]); o.add(q.done(M));
    const c = B(), g = new T.BufferGeometry(), p = [], u = [], n = []; for (const [x, z] of KEYS) c.add(cyl(2.6, 2.6, 72, 'y', 14), 'nickE', [x, 77, z]).add(lathe([[0, 111], [8.6, 111], [9.6, 113], [9.6, 117.4], [9, 118.4], [8, 118.4]], 'y', 32), 'nickE', [x, 0, z]).add(lathe([[0, 116], [8, 116], [8, 118.6], [6.4, 117.5], [0, 117.1]], 'y', 28), 'keyE', [x, 0, z]);
    KEYS.forEach(([x, z], k) => { const U = (k % 6 * 16) / 96, W = 1 - (Math.floor(k / 6) * 16) / 80, r = 8; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { p.push((x + (i * 2 - 1) * r) * K, 118.5 * K, (z + (1 - j * 2) * r) * K); u.push(U + i / 6, W - (1 - j) / 5); n.push(0, 1, 0); } }); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    const caps = c.done(M), ink = new T.Mesh(g, M.inkK); ink.userData.ink = ink.userData.noGhost = true; caps.add(ink); o.userData.caps = caps; o.add(caps); return o;
  },
  lamps: M => { const q = B().add(ext(plate(-120, -57, 120, 34, 3), 3, .4, 6), 'bakeE', [0, 66, 0], lay); for (const x of [-68, 68]) q.add(cyl(4, 4, 57, 'y', 20), 'steelE', [x, 36.5, 28]); for (const [x, z] of LAMPS) q.add(tube(0, 5.4, 67, 76, 'y', 24), 'brassE', [x, 0, z]).add(lathe([[0, 76], [3.6, 76], [3.8, 79], [5, 82], [6.2, 85], [6.6, 87.6], [6.2, 90.2], [5, 92.6], [3.2, 94], [0, 94.6]], 'y', 24), 'bulbE', [x, 0, z]); return q.done(M); },
  film: M => {
    const q = B().add(ext(plate(-131, -65, 131, 32, 2, LAMPS.map(([x, z]) => hole(x, -z, 9))), 3, .4, 28), 'deckE', [0, 98.5, 0], lay); for (const [x, z] of LAMPS) q.add(cyl(9, 9, .8, 'y', 32), 'milkE', [x, 98.8, z]).add(tube(8.6, 10.2, 99.6, 100.9, 'y', 40, .3), 'nickE', [x, 0, z]); const o = q.done(M); o.add(flat(M, 252, 100, 'inkL', 0, 99.4, 0));
    const c = document.createElement('canvas'); c.width = c.height = 128; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (!M.lampE.map) { M.lampE.map = t; M.lampE.userData.canvas = c; } const lit = flat(M, 17.6, 17.6, 'lampE', 0, 99.7, 0), halo = flat(M, 52, 52, 'haloE', 0, 104, 0); halo.renderOrder = 5; lit.renderOrder = 6; lit.visible = halo.visible = false; o.userData.lit = lit; o.userData.halo = halo; o.add(lit, halo); return o;
  },
  entry: M => {
    const q = B().add(tube(4.4, 42, 50.4, 70, 'x', 64), 'bakeE', [0, AY, AZ]).add(tube(40, 45, 62, 68, 'x', 64), 'steelE', [0, AY, AZ]).add(box(12, 30, 72, 2), 'steelE', [64, 23, AZ]).add(cyl(9, 9, 10, 'x', 32), 'nickE', [70, AY, AZ]); for (let i = 0; i < 26; i++) { const [y, z] = spin(i); q.add(cyl(2, 2, .8, 'x', 14), 'brassE', [50.4, y, z]); }
    for (let i = 0; i < 9; i++) { const [y, z] = spin(i * 2.9, 26); q.add(tubePath([[70, y, z], [77, y - 4, z + 6], [80 - i * 1.4, 30 - i, -70], [70 - i * 13, 14, -40 + i * 2], [84 - i * 21, 14, 120], [84 - i * 21, 30, 156]], 1.25, 70, 7), ['cordR', 'cordG', 'cordB'][i % 3]); } return q.done(M);
  },
  bar: M => { const o = new T.Group(), q = B().add(cyl(3.4, 3.4, 116, 'x', 24), 'steelE', [-3, 0, 0]); o.add(B().add(box(6, 36, 12, 2), 'steelE', [-58, 0, 1]).add(box(6, 36, 12, 2), 'steelE', [52, 0, 1]).done(M)); for (const x of RX) q.add(box(3.4, 36, 7, 1.6), 'nickE', [x + 11, 18, 0]).add(box(4, 5, 14, 1), 'nickE', [x + 11, 34, -4]); o.add(o.userData.swing = q.done(M)); return o; },
  spindle: M => B().add(cyl(4.2, 4.2, 106.4, 'x', 32), 'steelE', [.2, AY, AZ]).add(cyl(7, 7, 3, 'x', 32), 'nickE', [-47.6, AY, AZ]).done(M),
  r3: rotor('III'), r2: rotor('II'), r1: rotor('I'),
  refl: M => {
    const o = new T.Group(), q = B().add(tube(8.2, 41, -70, -50, 'x', 64), 'bakeE', [0, AY, AZ]).add(tube(40, 43.6, -66, -54, 'x', 64), 'steelE', [0, AY, AZ]).add(box(9, 30, 56, 2), 'steelE', [-62, 23, AZ]); for (let i = 0; i < 26; i++) { const [y, z] = spin(i); q.add(cyl(1.3, 1, 3, 'x', 12), 'brassE', [-47.6, y, z]); } o.add(q.done(M));
    const l = o.userData.lever = B().add(tube(8, 14, -84, -69.9, 'x', 40), 'nickE').add(box(6, 44, 9, 2.4), 'nickE', [-79, 24, 0]).add(cyl(6, 6, 12, 'x', 28), 'keyE', [-80, 47, 0]).done(M); l.position.set(0, AY * K, AZ * K); o.add(l); return o;
  },
  cover: M => {
    const h = []; for (const x of RX) h.push(rect(x + 6.6, AZ, 8.4, 60, 2), rect(x - 3.4, AZ + 3.4, 10, 14, 1.2)); h.push(rect(-80, AZ - 2, 9, 40, 2)); const q = B().add(ext(plate(-131, -161.5, 131, -66, 2, h), 3, .4, 10), 'coverE', [0, 106.5, 0], lay).add(box(262, 6, 2.4, .6), 'coverE', [0, 103, -65.6]); for (const x of RX) { const f = plate(x - 10.8, AZ - 6, x + 2.2, AZ + 12.8, 1.8, [rect(x - 3.4, AZ + 3.4, 9.4, 13.4, 1.2)]); q.add(ext(f, 1, .3, 6), 'nickE', [0, 108.6, 0], lay); }
    q.add(tube(0, 13, 108, 110, 'y', 48), 'nickE', [106, 0, -128]).add(cyl(9, 9.6, 7, 'y', 36), 'keyE', [106, 113, -128]).add(box(3, 1, 9, .4), 'bulbE', [106 + 3, 116.8, -128 + 3]); const o = q.done(M); o.add(flat(M, 264, 96, 'inkC', 0, 108.2, -114)); return inside(o);
  },
  plugs: M => { const q = B().add(ext(rounded(-131, 14.6, 131, 98.6, 2), 5, .5, 10), 'panelE', [0, 0, 160]); for (const [x, y] of PLUG) q.add(tube(2.2, 3.7, 162, 163, 'z', 24, .2), 'nickE', [x, y + 5.4, 0]).add(tube(1.7, 3, 162, 163, 'z', 24, .2), 'nickE', [x, y - 6.6, 0]).add(cyl(2.3, 2.3, .2, 'z', 18), 'dark', [x, y + 5.4, 162.6]).add(cyl(1.8, 1.8, .2, 'z', 18), 'dark', [x, y - 6.6, 162.6]); const o = q.done(M); o.add(flat(M, 262, 84, 'inkP', 0, 57, 162.7, false)); return o; },
  c1: cord('AV', 'cordR', 26, 37), c2: cord('BS', 'cordB', 26, 45), c3: cord('CG', 'cordG', 22, 53),
  lid: M => {
    const o = new T.Group(), a = -9 * RAD, g = B().add(box(284, 344, 9, 2), 'woodE', [0, 172, -40]).add(box(264, 324, 2, .5), 'woodI', [0, 172, -35]); for (const x of [-137, 137]) g.add(box(10, 344, 44, 2), 'woodE', [x, 172, -22]); for (const y of [5, 339]) g.add(box(266, 10, 44, 1.5), 'woodE', [0, y, -22]); for (const x of [-80, 80]) g.add(cyl(4, 4, 34, 'x', 20), 'nickE', [x, 0, 1]).add(box(34, 16, 2, .5), 'nickE', [x, 9, .6]); for (const x of [-1, 1]) g.add(box(2, 22, 16, .6), 'nickE', [x * 142, 280, -16]); const leaf = B(); for (const x of [-80, 80]) leaf.add(box(34, 20, 2, .5), 'nickE', [x, 97, -173]); o.add(leaf.done(M));
    const q = g.add(box(118, 148, 1.6, .6), 'nickE', [0, 116, -33.6]).done(M); q.add(flat(M, 112, 140, 'cardE', 0, 116, -32.6, false), flat(M, 150, 61, 'badgeE', 0, 258, -33.8, false)); q.rotation.x = a; q.position.set(0, 109 * K, -177 * K); o.add(q); return o;
  },
};
const HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, [0, 0, 0]])); ['r1', 'r2', 'r3'].forEach((k, i) => { HOME[k] = at(RX[i] - GAP / 2, AY + UPY, AZ); }); HOME.bar = at(0, 26, -62); HOME.cell = at(-4, 0, 0); HOME.spindle = at(-GAP / 2, UPY, 0); HOME.refl = at(-GAP, 0, 0);      // роторы собирают на оси над ящиком и опускают все вместе, потом рычаг сдвигает ряд вправо

/* ---------- порядок сборки ---------- */
const v = (az, el, r, x = 0, y = 0, z = 0, h = 1.1) => ({ az, el, r, h, t: at(x, y, z) }), U = [0, 1, 0], sc = (list, y) => list.map(([x, z]) => ({ p: at(x, y, z), d: U, s: .5, look: 'slot' })), dets = { at: [.4, .72], snd: 'estep' }, MEET = { axis: [1, 0, 0], d: [1, 0, 0], a: .16, travel: .12, n: 4, tick: 'estep', snd: 'erotor', task: 'Turn it until the contacts meet', tip: 'Slide your finger left and right' };
const push = pair => click([0, 0, .16], { points: [...pair].map(c => PLUG[ABC.indexOf(c)]).map(([x, y]) => ({ p: at(x, y, 184), d: [0, 0, 1] })), task: 'Push both plugs in', time: .3, snd: 'eplug' });
const under = l => l.map(([x, z]) => ({ p: at(x, 0, z), d: [0, -1, 0], s: .5, len: .75, look: 'slot', view: v(-22, -32, 3.2, 0, 30, -70, 1) })), AIR = v(34, 18, 2.8, 0, AY + UPY, AZ, 1);
const WELL = v(-26, 44, 2.7, 0, 50, -90, 1), DECK = v(-14, 50, 3.55, 0, 80, 10, 1.15), FRONTV = v(-16, 24, 3.5, 0, 55, 140, 1);
const LEVEL = {
  overview: v(-24, 26, 3.9, 0, 205, -30, 1.5), title: v(-24, 26, 4.1, 0, 205, -30, 1.72), play: v(0, 47, 3.2, 0, 96, 8, .98), idle: 'Type and get a secret', driver: undefined, flips: [], wonTitle: 'It keeps secrets', wonWait: 3.2, won: ['It keeps secrets', 'One key, many answers'],
  trays: [['case', 'cell', 'entry'], ['bar', 'refl'], ['spindle', 'r1', 'r2', 'r3'], ['lamps', 'film', 'keys'], ['cover', 'plugs'], ['c1', 'c2', 'c3'], ['lid']], service: [],
  start: { touch: true, task: 'Type HELLO', tip: 'Hold a key and watch the lamps', view: v(0, 50, 3.2, 0, 96, 20, 1.05), hub: at(0, 118, 87), axis: [0, 1, 0], dial: at(0, 118, 87), r: 2 },
  parts: {
    case: { name: 'Oak case', task: 'Start with the oak case', tip: 'Drag the part up to its outline', first: 'oak case', snd: 'pillar', take: 'wood', heavy: true, needs: [], ins: [0, 1.7, 0], show: [.5, .5, 0], view: v(-26, 34, 3.4, 0, 50, 0, 1.1) },
    cell: { name: 'Battery', task: 'Drop in the battery', tip: '4 volts run the whole machine', first: 'battery', snd: 'estep', take: 'wood', needs: ['case'], ins: [0, 1.6, 0], show: [.4, .5, 0], view: v(-34, 40, 2.8, 30, 50, -80, 1), ...click([0, .14, 0], { points: [{ p: at(104, 76, -132), d: U }], task: 'Press it down into its bay', time: .6, snd: 'estep' }) },
    entry: { name: 'Entry disc', task: 'Set the entry disc and its wires', tip: '26 contacts, one per letter', first: 'entry disc', snd: 'cshell', take: 'wood', needs: ['case'], ins: [0, 1.7, 0], show: [.4, -.7, 0], view: v(24, 40, 3, 20, 50, -40, 1), bolts: under([[64, AZ - 26], [64, AZ + 26]]) },
    bar: { name: 'Stepping bar', task: 'Fit the stepping bar', tip: 'Every key press pushes these three pawls', first: 'stepping bar', snd: 'steel', needs: ['entry'], ins: [0, 1.4, 0], show: [.4, .5, 0], view: WELL, bolts: under([[-58, -61], [52, -61]]) },
    spindle: { name: 'Spindle', task: 'Hold up the spindle', tip: 'The rotors go on it outside the case', first: 'spindle', snd: 'rail', needs: ['refl'], ins: [0, 1.2, 0], show: [.2, .4, 0], view: AIR },
    refl: { name: 'Reflector B', task: 'Set the reflector on its rails', tip: 'It sends the current back through the rotors', first: 'reflector', snd: 'erotor', take: 'steel', needs: ['bar'], ins: [0, 1.6, 0], show: [.3, .8, 0], view: v(48, 32, 2.6, -40, 60, -105, 1) },
    r1: { name: 'Rotor I', task: 'Slide on rotor I', tip: 'The slowest of the three', first: 'rotor I', snd: 'erotor', take: 'steel', slow: true, needs: ['spindle'], ins: [1.9, 0, 0], show: [.2, .8, 0], view: AIR, detents: dets },
    r2: { name: 'Rotor II', task: 'Then rotor II', tip: 'It steps once per 26 letters', first: 'rotor II', snd: 'erotor', take: 'steel', needs: ['r1'], ins: [1.6, 0, 0], show: [.2, .8, 0], view: AIR, rock: MEET },
    r3: { name: 'Rotor III, the fast one', task: 'And rotor III', tip: 'It steps with every letter', first: 'rotor III', snd: 'erotor', take: 'steel', needs: ['r2'], ins: [1.4, 0, 0], show: [.2, .8, 0], view: AIR, rock: MEET, post: s => { s.lower = s.lock = 0; },
      press: { points: [{ p: at(0, AY + UPY + 52, AZ), d: U }], task: 'Lower the rotors into the case', tip: 'Press and hold', time: 1.5, snd: 'erotor', view: v(30, 32, 3.5, 0, 110, -105, 1.2), move: (o, k, s) => { s.lower = k[0]; } }, carry: ['spindle', 'r1', 'r2', 'r3'],
      turn: { var: 'lock', axis: [-1, 0, 0], dir: -1, hub: at(-82, AY, AZ), dial: at(-92, AY, AZ), r: .95, reach: 2.4, turns: .22, clicks: 6, tick: 'wbezel', end: 'eplug', task: 'Swing the lever over', tip: 'It presses the rotors together', view: v(44, 46, 2.1, -60, 70, AZ, 1) } },
    lamps: { name: 'Lamp board', task: 'Lower the lamp board', tip: '26 little bulbs', first: 'lamp board', snd: 'glass', take: 'steel', slow: true, needs: ['r3'], ins: [0, 1.6, 0], show: [.6, .4, 0], view: v(-18, 48, 2.9, 0, 80, -10, 1), bolts: sc(SCREW.lamps, 67.6) },
    film: { name: 'Letter windows', task: 'Cover it with the letter windows', first: 'letter windows', snd: 'thin', needs: ['lamps'], ins: [0, 1.5, 0], show: [.8, .3, 0], view: DECK, bolts: sc(SCREW.film, 100.4) },
    keys: { name: 'Keyboard', task: 'Drop in the keyboard', tip: 'No digits, no space, no mercy', first: 'keyboard', snd: 'cshell', take: 'steel', heavy: true, needs: ['lamps'], ins: [0, 1.7, 0], show: [.8, .3, 0], view: DECK, bolts: sc(SCREW.keys, 100.4) },
    cover: { name: 'Rotor cover', task: 'Close the rotor cover', tip: 'The three windows show the rotor letters', first: 'rotor cover', snd: 'thin', needs: ['keys', 'film'], ins: [0, 1.5, 0], show: [.8, .3, 0], view: v(-10, 50, 3.4, 0, 90, -40, 1), ...click([0, .12, 0], { points: [-80, 80].map(x => ({ p: at(x, 108.4, -72), d: U })), task: 'Press the front edge down', time: .25, snd: 'wbezel' }), bolts: sc(SCREW.cover, 108.4) },
    plugs: { name: 'Plugboard', task: 'Fit the plugboard in front', tip: 'It swaps letters in pairs', first: 'plugboard', snd: 'cshell', take: 'steel', needs: ['keys'], ins: [0, 0, 1.7], show: [-.2, .4, 0], view: FRONTV, bolts: SCREW.plugs.map(([x, y]) => ({ p: at(x, y, 162.6), d: [0, 0, 1], s: .5, look: 'slot' })) },
    c1: { name: 'Cable A–V', task: 'Plug A into V', tip: 'Follow the key sheet: AV BS CG', first: 'cable A–V', snd: 'eplug', take: 'wood', needs: ['plugs'], ins: [0, 0, 1.3], show: [.1, .5, 0], view: FRONTV, ...push('AV') },
    c2: { name: 'Cable B–S', task: 'Plug B into S', first: 'cable B–S', snd: 'eplug', take: 'wood', needs: ['plugs'], ins: [0, 0, 1.3], show: [.1, .5, 0], view: FRONTV, ...push('BS') },
    c3: { name: 'Cable C–G', task: 'Plug C into G', first: 'cable C–G', snd: 'eplug', take: 'wood', needs: ['plugs'], ins: [0, 0, 1.3], show: [.1, .5, 0], view: FRONTV, ...push('CG') },
    lid: { name: 'Lid with the key sheet', task: 'Hang the lid', tip: 'Today’s key is inside', first: 'lid', snd: 'pillar', take: 'wood', heavy: true, needs: ['cover'], ins: [0, 1.8, 0], show: [-.1, .4, 0], view: v(-22, 28, 3.8, 0, 200, -40, 1.4), bolts: [-90, -70, 70, 90].map(x => ({ p: at(x, 94, -174.1), d: [0, 0, -1], s: .5, len: .3, look: 'slot', view: v(-160, 14, 3.3, 0, 100, -170, 1) })) },
  },
};
LEVEL.order = LEVEL.trays.flat();

/* ---------- машина ---------- */
const tail = s => s.length > 9 ? '…' + s.slice(-8) : s || '–', DEMO = 'HELLO';
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, lock: 1, lower: 1, code: new Cipher(undefined, PLUGS), ang: [0, 0, 0], start: [0, 0, 0], typed: '', out: '', down: -1, dip: new Float32Array(26), glow: 0, lamp: -1, heat: 0, auto: null, wait: 0, msg: null, path: null, push: 0, count: 0 }); this.code.pos = [0, 0, 0]; this.sink(true); this.wires(); }
  stop() { this.running = false; this.auto = null; this.release(); }
  run() { this.running = true; }
  enter() { this.running = true; this.wait = 0; this.msg = this.typed ? { t: `${this.typed} became ${this.out}. Now press Decode it`, left: 9 } : null; }
  hand(d) { this.lock = clamp(this.lock + Math.abs(d) / (TAU * .22), 0, 1); return d; }
  kick() { if (this.ready && !this.running && this.down < 0) { this.press(ABC.indexOf(DEMO[this.count % 5])); this.release(.25); } }
  progress() { return this.count / DEMO.length; }
  aim() { const [x, z] = KEYS[ABC.indexOf(DEMO[Math.min(this.count, 4)])]; return at(x, 119, z); }

  // клавиша вниз: толкатель двигает роторы, потом замыкается лампа. Лампа горит, пока клавиша нажата
  press(k) {
    this.release(); this.down = k; const s = this.code.step(), t = this.code.trace(k); s.forEach((on, i) => { if (on) this.ang[i] += A26; }); this.push = 1; this.typed += L(k); this.out += L(t.out); this.show(t.out, k, t); this.heat = 0; this.msg = null;
    this.b.sound('ekey', .8, .97 + Math.random() * .08); if (s[1]) this.b.sound('estep', .8, .9); if (s[0]) this.b.sound('erotor', .4); this.b.buzz(10); this.glow = 1; if (this.ready && !this.running) this.count++;
  }
  release(after = 0) { if (this.down < 0) return; if (after) { this.let = after; return; } this.b.sound('estep', .32, 1.25); this.down = -1; this.glow = 0; this.let = 0; if (this.ready && !this.running && this.count >= DEMO.length) { this.running = true; this.b.started(); } }
  show(k, from, t) {
    const f = this.p.film.obj.userData, m = f.lit.material, c = m.userData.canvas, g = c.getContext('2d'), r = g.createRadialGradient(64, 58, 6, 64, 64, 64); r.addColorStop(0, '#fffbe4'); r.addColorStop(.55, '#ffe08a'); r.addColorStop(1, '#f2a531'); g.clearRect(0, 0, 128, 128); g.fillStyle = r; g.beginPath(); g.arc(64, 64, 63, 0, TAU); g.fill(); g.fillStyle = '#2a1a08'; g.font = `700 76px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L(k), 64, 68); m.map.needsUpdate = true;
    const [x, z] = LAMPS[k]; for (const o of [f.lit, f.halo]) { o.position.x = x * K; o.position.z = z * K; } this.lamp = k; this.wires(from, k, t);
  }
  // весь путь тока: клавиша → перемычки → три ротора → рефлектор → обратно → лампа. Туда оранжевый, назад синий
  wires(from, to, t) {
    this.lines ||= [0, 1].map(i => { const o = new T.Mesh(new T.BufferGeometry(), null); o.renderOrder = 20 + i; o.userData.noGhost = true; o.frustumCulled = false; o.visible = false; return o; }); if (from == null) { for (const o of this.lines) o.visible = false; return; }
    const v = t.via, plug = (a, b) => { const p = PLUG[a], q = PLUG[b]; return a === b ? [[p[0], p[1], 158]] : [[p[0], p[1], 158], [p[0], p[1], 184], [q[0], q[1], 184], [q[0], q[1], 158]]; }, face = [50, 50, 18, 18, -14, -14, -46], C = (x, i) => { const [y, z] = spin(i); return [x, y, z]; }, [kx, kz] = KEYS[from], [lx, lz] = LAMPS[to];
    const go = [[kx, 92, kz], [kx, 44, kz], [kx, 30, 150], ...plug(from, v[0]), [PLUG[v[0]][0], 26, 130], [84, 24, -40], C(74, v[0]), C(face[0], v[0]), C(face[1], v[0]), C(face[2], v[1]), C(face[3], v[1]), C(face[4], v[2]), C(face[5], v[2]), C(face[6], v[3]), C(-60, v[3])], back = [C(-60, v[3]), C(-60, v[4]), C(face[6], v[4]), C(face[5], v[4]), C(face[4], v[5]), C(face[3], v[5]), C(face[2], v[6]), C(face[1], v[6]), C(face[0], v[7]), C(74, v[7]), [90, 20, -30], [PLUG[v[7]][0], 22, 124], ...plug(v[7], to), [lx, 26, 120], [lx, 40, lz], [lx, 84, lz]];
    [go, back].forEach((pts, i) => { const c = new T.CurvePath(), q = pts.map(p => V(...p).multiplyScalar(K)); for (let j = 1; j < q.length; j++) if (q[j].distanceTo(q[j - 1]) > .001) c.add(new T.LineCurve3(q[j - 1], q[j])); this.lines[i].geometry.dispose(); this.lines[i].geometry = new T.TubeGeometry(c, 260, .036, 6); });
  }
  sink(force) {      // клавиши — одна сетка, опускаем вершины нужной буквы
    const c = this.p.keys?.obj.userData.caps; if (!c) return; this.dips ||= new Float32Array(26); for (let k = 0; k < 26; k++) { const d = this.dip[k]; if (!force && Math.abs(d - this.dips[k]) < .001) continue; this.dips[k] = d; for (const m of c.children) { const p = m.geometry.attributes.position, n = p.count / 26, y0 = m.geometry.userData.y0 ||= Float32Array.from({ length: p.count }, (_, i) => p.getY(i)); for (let i = k * n; i < (k + 1) * n; i++) p.setY(i, y0[i] - d * 7 * K); p.needsUpdate = true; } }
  }
  fresh(pos) { this.auto = null; this.release(); this.typed = this.out = ''; if (pos) { pos.forEach((x, i) => { const d = ((x - this.code.pos[i] + 39) % 26) - 13; this.ang[i] += d * A26; }); this.code.pos = [...pos]; } this.start = [...this.code.pos]; }
  decode() { if (this.auto) { this.auto = null; this.release(); return; } if (!this.out) { this.msg = { t: 'Type something first', left: 3 }; return; } const text = this.out.slice(0, 40), was = this.typed.slice(0, 40), all = this.start; this.fresh(all); this.b.sound('erotor', .7); this.auto = { text, was, i: 0, t: .8 }; }
  shuffle() { this.fresh([0, 1, 2].map(() => Math.floor(Math.random() * 26))); this.b.sound('erotor', .8); this.msg = { t: `New start: ${this.start.map(L).join(' ')}. Anyone who knows it can read you`, left: 6 }; }
  teach() { this.msg = { t: 'Press one key twice. The rotors moved, so the answer is new', left: 7 }; }
  read() { return [['You type', tail(this.typed)], ['It writes', tail(this.out)]]; }
  lesson() { return this.msg ? this.msg.t : this.auto ? 'Same start, and the code goes back in' : this.typed ? 'Decode it: the same key turns the code back' : 'Tap a key. The lit lamp is the secret letter'; }

  touch(x, y, h) {
    const r = h.ray(x, y), hit = Y => { const s = (Y * K - r.origin.y) / r.direction.y; return [(r.origin.x + r.direction.x * s) / K, (r.origin.z + r.direction.z * s) / K]; }; if (r.direction.y > -.1) return null; const me = this, [X, Z] = hit(118);
    let k = -1, best = 23; KEYS.forEach(([a, b], i) => { const d = Math.hypot(a - X, b - Z); if (d < best) { best = d; k = i; } }); if (k >= 0) { this.auto = null; this.press(k); h.buzz(10); return { tap: true, move() {}, up() { me.release(me.running || me.typed.length ? .12 : 0); } }; }
    if (!this.running) return null; const [RXx, RZ] = hit(108), i = RX.findIndex(a => Math.abs(a - RXx) < 16); if (i < 0 || Math.abs(RZ - AZ) > 44) return null;
    let last = y, sum = 0; return { move(_, y) { sum += (y - last) / (h.ppu * .22); last = y; while (Math.abs(sum) >= 1) { const s = Math.sign(sum); sum -= s; const p = [...me.code.pos]; p[i] = (p[i] + s + 26) % 26; me.fresh(p); me.b.sound('estep', .8, 1 + i * .06); h.buzz(8); } }, up() {} };
  }
  step(dt) {
    if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; if (this.let > 0 && (this.let -= dt) <= 0) { this.let = 0; this.release(); }
    const a = this.auto; if (a && (a.t -= dt) < 0) { if (this.down >= 0) { this.release(); a.t = .13; if (a.i >= a.text.length) { this.auto = null; this.msg = { t: `The code turned back into ${a.was.length > 12 ? 'your words' : a.was}`, left: 7 }; this.b.sound('bell', .5); } } else { this.press(ABC.indexOf(a.text[a.i++])); a.t = Math.max(.16, .34 - a.i * .006); } }
    for (let k = 0; k < 26; k++) { const g = k === this.down ? 1 : 0; this.dip[k] += (g - this.dip[k]) * (1 - Math.exp(-dt * (g ? 40 : 18))); } this.heat += (this.glow - this.heat) * (1 - Math.exp(-dt * (this.glow ? 22 : 9))); this.push += ((this.down >= 0 ? 1 : 0) - this.push) * (1 - Math.exp(-dt * 20));
    this.now ||= [0, 0, 0]; for (let i = 0; i < 3; i++) this.now[i] += (this.ang[i] - this.now[i]) * (1 - Math.exp(-dt * 22));
  }
  pose() {
    const o = this.p, live = id => o[id].placed && !o[id].loose, now = this.now || this.ang; ['r1', 'r2', 'r3'].forEach((id, i) => { if (live(id)) o[id].obj.quaternion.setFromAxisAngle(XX, now[i]); }); o.bar.obj.userData.swing.rotation.x = -.05 - this.push * .1;
    const full = live('r3'), lock = full ? this.lock : 0, low = full ? this.lower : 0; for (const id of ['spindle', 'r1', 'r2', 'r3']) if (live(id)) o[id].obj.position.copy(o[id].home).add(V(GAP / 2 * lock, -UPY * low, 0).multiplyScalar(K)); if (live('refl')) o.refl.obj.position.copy(o.refl.home).add(V(GAP * lock * K, 0, 0)); o.refl.obj.userData.lever.rotation.x = lock * -1.2 + 1; this.sink();
    const f = o.film.obj.userData, on = this.heat > .02 && live('film'); f.lit.visible = f.halo.visible = on; if (on) { f.lit.material.opacity = this.heat; f.halo.material.opacity = this.heat * .85; }
    const m = this.mat ||= { deck: null }; m.deck ||= o.film.obj.children[0].material; const see = m.deck && m.deck.transparent ? 1 - m.deck.opacity : 0; for (const [i, l] of this.lines.entries()) { if (!l.material) l.material = o.film.obj.userData.wire[i]; if (!l.parent) o.film.obj.parent?.add(l); l.visible = see > .1 && this.lamp >= 0 && this.typed !== '' && live('film'); l.material.opacity = Math.min(1, see * 1.3) * (.35 + .65 * this.heat); }
  }
}
{ const film = MAKE.film; MAKE.film = M => { const o = film(M); o.userData.wire = [M.wireE, M.wireB]; return o; }; }

export const enigma = {
  id: 'enigma', short: 'Enigma', still: true, words: { apart: 'The machine will come apart into pieces.', go: 'Send a secret', take: 'steel', heavy: 'wood' }, name: 'Enigma', about: 'It really encrypts', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['deckE', 'coverE', 'woodE', 'panelE'], body: { c: at(0, 200, -20), w: 6, d: 7, low: 4.4 },
  sounds: 'wood pillar steel estep cshell rail erotor wbezel eplug glass thin ekey screw tight wrong bell'.split(' '), note: 'Wiring of the 1930 machine: rotors I, II, III and reflector B',
  controls: [{ label: 'Decode it', act: s => s.decode(), get: s => s.auto ? 'Stop' : 'Decode it' }, { label: 'See the current' }, { label: 'New secret key', act: s => s.shuffle() }],
};
