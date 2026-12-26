// Латунный микроскоп около 1900 года. Миллиметры: луч идёт по Y через ноль, рука со стойкой позади (−X), ручки по Z.
// Предмет лежит на высоте 113, линзы ввинчены в 45 мм над ним, окуляр в 160 мм над линзой — как у настоящих.
import * as T from '../../vendor/three.js';
import { buzz } from '../audio.js';
import { host } from '../host.js';
import { cyl, lathe, ext, tube, box, brick, knurl, hole, poly, tubePath, gearShape, turned, inside, click, Build } from '../kit.js';
import { caps, loadCaps, matcap, inked, texture, rim } from '../materials.js';
import { coat } from './scope-view.js';
import { makeView, THINGS, SLIDES, LENS } from './microscope-view.js';

const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, PI = Math.PI, TAU = PI * 2, K = .024, V = (x, y, z) => new T.Vector3(x, y, z), YY = V(0, 1, 0), ZZ = V(0, 0, 1);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, at = (x, y, z) => [x * K, y * K, z * K], ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
if (!caps.lacquer) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

/* ---------- размеры ---------- */
const PX = -56, JY = 80, KX = -29.5, KY = 222, MY = 46, UP_ = 10 * PI, QY = 194, TH = 24 / 180 * PI, FX = -58, SEAT = 318, EYE = 330.2;      // стойка и сустав, ось ручек, зеркало, запас хода трубы, вершина конуса револьвера и его наклон, тонкая ручка, край трубы, линза окуляра
const Q0 = V(0, QY, 0), AX = V(Math.sin(TH), -Math.cos(TH), 0), qA = a => new T.Quaternion().setFromAxisAngle(AX, a), qZ = a => new T.Quaternion().setFromAxisAngle(ZZ, a);
// в какую сторону крутить револьвер, чтобы свободное гнездо смотрело на игрока
const eul = q => { const e = new T.Euler().setFromQuaternion(q); return [e.x, e.y, e.z]; };
const SIDE = V(0, -1, 0).applyQuaternion(qA(TAU / 3)).z > 0 ? 1 : -1, FRONT = V(0, -1, 0).applyQuaternion(qA(SIDE * TAU / 3)), IRIS = { n: 10, ri: 8.6, w: 5.3, rp: 12.2 }, FACE = 'Georgia,"Times New Roman","Liberation Serif",serif';

/* ---------- краски ---------- */
let LOOK = null;
const ATLAS = [1024, 512], uvOf = (x, y, w, h) => [x / ATLAS[0], 1 - (y + h) / ATLAS[1], (x + w) / ATLAS[0], 1 - y / ATLAS[1]];
// гравировка, забитая чёрным лаком
const marks = () => inked(...ATLAS, (g, W) => {
  g.font = `italic 700 92px ${FACE}`; g.fillText('N', 60, 62); g.font = `italic 700 54px ${FACE}`; g.fillText('o', 108, 42); g.fillRect(94, 66, 28, 4); g.font = `italic 700 92px ${FACE}`; g.fillText('1742', 236, 62);
  ['4×', '10×', '40×'].forEach((t, i) => { g.font = `700 74px ${FACE}`; g.fillText(t, 440 + i * 180, 62); });
  // шкала выдвижной трубы: миллиметры, низ — длиннее
  for (let i = 0; i <= 44; i++) { const y = 140 + i * 8, big = i % 10 === 0, five = i % 5 === 0; g.fillRect(20, y - 1.5, big ? 78 : five ? 58 : 36, 3); if (big) { g.font = `700 40px ${FACE}`; g.fillText(130 + i, 142, y); } }
  // барабан тонкой ручки: пятьдесят делений
  for (let i = 0; i < 50; i++) { const x = 240 + (i + .5) / 50 * 780, big = i % 10 === 0; g.fillRect(x - 1.6, 200, 3.2, big ? 44 : i % 5 ? 24 : 34); if (big) { g.font = `700 38px ${FACE}`; g.fillText(i, x, 268); } }
  g.font = `700 60px ${FACE}`; g.fillText('10×', 320, 360);
}, [.17, .12, .08]);
const tagFace = i => texture(256, 256, g => { g.fillStyle = '#f3ead2'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#9a7440'; g.lineWidth = 5; g.strokeRect(12, 12, 232, 232); g.lineWidth = 2; g.strokeRect(22, 22, 212, 212); g.fillStyle = '#3b2a1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 700 58px ${FACE}`; const w = SLIDES[i].tag; w.forEach((t, n) => g.fillText(t, 128, 128 + (n - (w.length - 1) / 2) * 66)); }, { repeat: false });
function looks(M) {
  LOOK = M; if (M.japM) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .5, .42], ...o });
  Object.assign(M, {
    japM: matcap('lacquer', { tint: [1.5, 1.5, 1.56], shade: [.62, .62, .66], emissive: 0x14161a }), ebonM: matcap('rubber', { tint: [.92, .92, .97], shade: [.6, .6, .62] }),
    giltM: met('gilt', [.05, .025, 30], { tint: [1.12, .98, .74] }), brsM: met('brass', [.05, .02, 34], { tint: [1.02, .98, .92] }), knuM: matcap('brassSatin', { tint: [1.08, 1.02, .94], shade: [.55, .5, .42] }),
    stlM: met('polish', [.05, .02, 34], { tint: [1.02, 1.02, 1.04], shade: [.56, .57, .6] }), rackM: met('brassSatin', [.12, .05, 28]), bladM: matcap('blueSteel', { tint: [1.25, 1.2, 1.25], shade: [.6, .6, .66] }), mirM: matcap('rhodium', { tint: [1.12, 1.14, 1.18], shade: [.7, .72, .76] }),
    corkM: matcap('wood', { lacquer: true, color: 0x9a6b3f, shade: [.6, .55, .5] }), inkM: marks(), glsM: coat(), eyeM: coat([.50, .20, .86], [.10, .62, .44], 0, .22, .3), frosM: matcap('porcelain', { color: 0xcfe0dc, transparent: true, opacity: .62, shade: [.75, .75, .75] }),
    sliM: matcap('ground', { glass: true, color: 0xbfd8d6, transparent: true, opacity: .40, depthWrite: false }), edgM: matcap('porcelain', { color: 0x9fcbbf, transparent: true, opacity: .78, shade: [.75, .75, .75] }), watM: matcap('ground', { glass: true, color: 0x9ec3a4, transparent: true, opacity: .55, depthWrite: false }),
    pipM: matcap('ground', { glass: true, color: 0xb9ccd4, transparent: true, opacity: .5, depthWrite: false }), bulbM: matcap('porcelain', { color: 0xb8402c, shade: [.66, .66, .66] }), tagM: SLIDES.map((_, i) => new T.MeshBasicMaterial({ map: tagFace(i), toneMapped: false })), holM: new T.MeshBasicMaterial({ color: 0x0b0a09 }),
  });
}

/* ---------- кирпичики ---------- */
function wrap(r0, h0, r1, h1, a0, a1, [u0, v0, u1, v1], n = 40) {      // лоскут гравировки на точёной поверхности; угол от +Z к +X
  const p = [], uv = [], ix = [], q = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), s = Math.sin(a), c = Math.cos(a); for (const [r, h, v] of [[r0, h0, v0], [r1, h1, v1]]) { p.push(s * r, h, c * r); q.push(s, 0, c); uv.push(lerp(u0, u1, i / n), v); } if (i < n) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
const decal = (g, m) => { const o = new T.Mesh(g.scale(K, K, K), m); o.userData.noGhost = true; o.receiveShadow = true; return o; };
const thread = (r, a, b, d = .4, step = 1) => { const o = [], s = Math.sign(b - a), n = Math.round(Math.abs(b - a) / step); for (let i = 0; i < n; i++) { const z = a + s * i * step; o.push([r, z], [r + d, z + s * step * .5]); } o.push([r, b]); return o; };
const under = a => a.map(([r, h]) => [r, -h]);      // то же для чаш: снаружи внутрь
const down = a => a.map(([r, h]) => [r, -h]).reverse();      // профиль, снятый вниз от вершины конуса
const dome = (r, y, s, up = 1, n = 9) => { const F = []; for (let i = 0; i <= n; i++) { const q = r * i / n; F.push([up > 0 ? r - q : q, y + up * s * (1 - (up > 0 ? 1 - i / n : i / n) ** 2)]); } return lathe(F, 'y', 48); };      // выпуклое лицо линзы вверх или вниз
const glassy = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = false; c.renderOrder = 2; } }); return o; };
const slotTop = (q, r, y, w = 1.1) => q.add(brick(r * 1.8, .3, w), 'holM', [0, y, 0]);

/* ---------- штатив ---------- */
function horse(d, C = T.Shape) {      // подкова; d — отступ внутрь
  const s = new C(), R = 12.5 - d, zc = 33.5; s.moveTo(34, zc + R); s.absarc(34, zc, R, PI / 2, -PI / 2, true); s.lineTo(-14, 21 + d); s.absarc(-14, 0, 21 + d, PI / 2, PI * 1.5, false); s.lineTo(34, -21 - d); s.absarc(34, -zc, R, PI / 2, -PI / 2, true); s.lineTo(-44, -46 + d); s.absarc(-44, 0, 46 - d, -PI / 2, -PI * 1.5, true); s.closePath(); return s;
}
const foot = M => {
  const q = B(), a = horse(0), b = horse(3.6), l = horse(9.2), F = [-PI / 2, 0, 0]; a.holes.push(hole(PX, 0, 8.6)); b.holes.push(hole(PX, 0, 3.4)); l.holes.push(new T.Path(horse(9.9).getPoints(24)));
  q.add(ext(a, 10, 1.3, 32), 'japM', [0, 7.2, 0], F).add(ext(b, 10.4, 2.6, 32), 'japM', [0, 16.9, 0], F).add(ext(l, .16, 0, 32), 'giltM', [0, 22.12, 0], F).add(tube(6.6, 8.7, 2, 12, 'y', 40, .3), 'brsM', [PX, 0, 0]);
  for (const [x, z] of [[36, 33.5], [36, -33.5], [-79, 0]]) q.add(lathe([[0, 0], [5.4, 0], [6.2, .5], [6.2, 2.4], [0, 2.4]], 'y', 32), 'corkM', [x, 0, z]); return q.done(M);
};
const pillar = M => {
  const sq = (a, b, r) => { const s = new T.Shape(); const x0 = -a, x1 = a, y0 = -b, y1 = b; s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -PI / 2, 0); s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, PI / 2); s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, PI / 2, PI); s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, PI, PI * 1.5); return s; }, F = [-PI / 2, 0, 0], bore = s => { s.holes.push(hole(0, 0, 3.4)); return s; };
  const q = B().add(ext(bore(sq(17, 18.6, 3)), 4.4, .9, 8), 'brsM', [PX, 24.3, 0], F).add(ext(bore(sq(14.4, 16.4, 2.6)), 3, .8, 8), 'japM', [PX, 27.6, 0], F).add(ext(bore(sq(12.4, 14.6, 1.6)), 9, 0, 6), 'japM', [PX, 33, 0], F).add(ext(sq(12.4, 14.6, 1.6), 29, .7, 6), 'japM', [PX, 51.4, 0], F);
  const c = new T.Shape(); c.moveTo(-12.4, 62); c.lineTo(12.4, 62); c.lineTo(12.4, JY); c.absarc(0, JY, 12.4, 0, PI, false); c.lineTo(-12.4, 62); c.holes.push(hole(0, JY, 4.5)); for (const k of [-1, 1]) q.add(ext(c, 6, .7, 24), 'japM', [PX, 0, k * 11.6]).add(tube(4.5, 7.6, 14.5, 15.3, 'z', 40, .3), 'brsM', [PX, JY, k < 0 ? -29.8 : 0]);
  for (const k of [-1, 1]) q.add(brick(17, .5, .3), 'giltM', [PX, 60, k * 14.55]).add(brick(17, .5, .3), 'giltM', [PX, 35, k * 14.55]); return q.done(M);
};
const limb = M => {
  const s = new T.Shape(), a = .34; s.moveTo(PX + 12.4 * Math.cos(a), JY - 12.4 * Math.sin(a)); s.lineTo(-43.4, 90); s.lineTo(-34, 90.4); s.lineTo(-34, 103.6); s.lineTo(-47.4, 104); s.bezierCurveTo(-49, 120, -65, 132, -65, 158); s.bezierCurveTo(-65, 177, -54, 189, -38, 191); s.lineTo(-38, 240); s.lineTo(-66.5, 240); s.bezierCurveTo(-70, 218, -86, 198, -86, 163); s.bezierCurveTo(-86, 134, -70, 120, -69.4, 100); s.lineTo(PX - 12.4 * Math.cos(a), JY - 12.4 * Math.sin(a)); s.absarc(PX, JY, 12.4, PI + a, TAU - a, false); s.holes.push(hole(PX, JY, 4.5));
  const q = B().add(ext(s, 16.4, 1.5, 28), 'japM');
  { const bez = (a, b, c, d, w) => Array.from({ length: 19 }, (_, i) => { const t = i / 18, u = 1 - t, f = k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k], g = k => u * u * (b[k] - a[k]) + 2 * u * t * (c[k] - b[k]) + t * t * (d[k] - c[k]), l = Math.hypot(g(0), g(1)); return [f(0) - g(1) / l * w, f(1) + g(0) / l * w]; }), P = [...bez([-47.4, 106], [-49, 120], [-65, 132], [-65, 158], 4.2), ...bez([-65, 158], [-65, 177], [-54, 189], [-38, 191], 4.2).slice(1, 15)], O = [...bez([-66.5, 232], [-70, 218], [-86, 198], [-86, 163], 4.2), ...bez([-86, 163], [-86, 134], [-70, 120], [-69.4, 106], 4.2).slice(1)];      // золотой кант вдоль обоих краёв
    for (const k of [-1, 1]) for (const l of [P, O]) q.add(tubePath(l.map(([x, y]) => [x, y, k * 8.16]), .32, 64, 6), 'giltM'); }
  // голова: две щеки, между ними полость шестерни и паз под рейку
  const c = r => { const h = new T.Shape(); h.moveTo(-50, 196); h.quadraticCurveTo(-46, 190, -40, 190); h.lineTo(-19.5, 190); h.quadraticCurveTo(-16.5, 190, -16.5, 193); h.lineTo(-16.5, 247); h.quadraticCurveTo(-16.5, 250, -19.5, 250); h.lineTo(-44, 250); h.quadraticCurveTo(-50, 250, -50, 244); h.closePath(); h.holes.push(hole(KX, KY, r)); return h; };
  q.add(ext(c(7.3), 5.6, 1.1, 24), 'japM', [0, 0, 10.9]).add(ext(c(3.3), 5.6, 1.1, 24), 'japM', [0, 0, -10.9]); for (const [y0, y1] of [[191.2, 213], [231, 248.8]]) q.add(brick(14.4, y1 - y0, 16.4), 'japM', [-32, (y0 + y1) / 2, 0]); q.add(brick(3, 9, 16.4), 'japM', [-39.4, 244.3, 0]);
  for (const k of [-1, 1]) q.add(brick(1.7, 57, 2.6), 'japM', [-17.8, 220, k * 6.9]);
  // полка столика и колонка тонкой ручки
  q.add(box(21, 13.6, 38, 1.4), 'japM', [-44, 97, 0]).add(lathe([[3.1, 226], [8, 226], [10.6, 230], [10.6, 249.2], [9.8, 250], [3.1, 250], [3.1, 226]], 'y', 48), 'japM', [FX, 0, 0]).add(lathe([[3.1, 250], [11, 250], [11.4, 250.4], [11.4, 253.6], [11, 254], [3.1, 254], [3.1, 250]], 'y', 48), 'brsM', [FX, 0, 0]).add(cyl(3, 3, .4, 'y', 20), 'holM', [FX, 236, 0]);
  { const p = [Math.sin(.52) * 11.5, Math.cos(.52) * 11.5]; q.add(brick(.7, 3.2, .3), 'holM', [FX + p[0], 252, p[1]], [0, .52, 0]); }
  return q.done(M);
};
const pin = M => B().add(lathe([[0, -21], [3.4, -21], [4.3, -20], [4.3, 15.4], [6.6, 15.4], [7.6, 16], [7.6, 17.4], [8.6, 18], [8.6, 24.6], [7.6, 25.4], [4, 25.8], [0, 25.8]], 'z', 40), 'brsM').add(knurl(9.1, 18.4, 24.2, 44, 4, .7, 'z'), 'knuM').done(M);

/* ---------- под столиком ---------- */
const sub = M => {
  const p = new T.Shape(); p.moveTo(-18.4, -6.4); p.lineTo(18.4, -6.4); p.lineTo(18.4, 6.4); p.lineTo(-18.4, 6.4); p.closePath(); for (const z of [-14, 14]) p.holes.push(hole(z, 0, 2));
  const q = B().add(ext(p, 5, .7, 16), 'giltM', [-31, 97, 0], [0, PI / 2, 0]).add(ext(poly([[-33.4, 92], [-28.6, 92], [-28.6, 83], [-31.6, 74], [-31.8, 50], [-38.8, 50], [-38.8, 75], [-34.6, 86]]), 10.4, .7, 6), 'giltM');
  q.add(tube(2.6, 7, -40.2, -30.6, 'x', 40, .6), 'giltM', [0, MY, 0]).add(tube(15.1, 18.8, 78, 90, 'y', 64, .6), 'giltM').add(ext(poly([[-32, 78.6], [-32, 88.6], [-17, 88.6], [-17, 80.6]]), 9, .6, 4), 'giltM').add(knurl(4.4, 19, 27, 24, 4, .6, 'z'), 'knuM', [-1, 84, 0]).add(cyl(4, 4, 8.6, 'z', 28), 'brsM', [-1, 84, 23]).add(cyl(1.8, 1.8, 6, 'z', 16), 'stlM', [-1, 84, 20]); return q.done(M);
};
const PHI = k => 2 * Math.asin(clamp(k, 0, 1) * 7.55 / (2 * IRIS.rp));      // на сколько повернуть лепесток, чтобы дырка сжалась с 8,6 до 1
const iris = M => {
  const { n, ri, w, rp } = IRIS, q = B().add(lathe([[14.2, 79], [14.9, 79], [14.9, 90], [18, 90], [18.2, 90.3], [18.2, 90.9], [9.2, 90.9], [9.2, 90.2], [14.2, 90.2], [14.2, 79]], 'y', 72), 'giltM').add(lathe([[9.2, 86.8], [14.3, 86.8], [14.3, 87.6], [9.2, 87.6], [9.2, 86.8]], 'y', 64), 'giltM');
  const o = q.done(M), s = new T.Shape(), a0 = -.16, a1 = 2.4; s.absarc(0, 0, ri + w, a0, a1, false); s.absarc(0, 0, ri, a1, a0, true); s.closePath(); const g = ext(s, .16, 0, 26), list = o.userData.blades = [];
  for (let i = 0; i < n; i++) { const hub = new T.Group(), b = B().add(g, 'bladM', [-rp, 0, 0], [0, 0, 0]).add(cyl(.7, .7, .4, 'z', 10), 'bladM').done(M), tilt = new T.Group(); tilt.add(b); tilt.rotation.set(-PI / 2 + .045, .0, 0); hub.add(tilt); const a = i / n * TAU; hub.position.set(Math.cos(a) * rp * K, 88.9 * K, -Math.sin(a) * rp * K); hub.rotation.y = a; b.children.forEach(c => { c.castShadow = false; }); list.push(b); o.add(hub); }
  // поводок: кольцо с хвостиком и шариком
  const l = B().add(lathe([[9.2, 91], [17.8, 91], [18.1, 91.3], [18.1, 92.3], [17.8, 92.6], [9.2, 92.6], [9.2, 91]], 'y', 72), 'brsM').add(box(16, 1.4, 3.6, .3), 'brsM', [24, 91.9, 0]).add(lathe([[0, -3.4], [2, -3.2], [3.4, -1.8], [3.7, 0], [3.4, 1.8], [2, 3.2], [0, 3.4]], 'y', 28), 'brsM', [33.5, 91.9, 0]).done(M); o.userData.lever = l; o.add(l); return o;
};
const cond = M => {
  const q = B().add(lathe([[7.6, 92.7], [16, 92.7], [16.4, 93.1], [16.4, 97.4], [15.8, 98], [12.6, 98], [12.6, 102.6], [12, 103.2], [10.4, 107.4], [8.8, 109.2], [7.6, 109.2], [7.6, 92.7]], 'y', 64), 'giltM').add(knurl(16.9, 93.3, 97.2, 72, 3, .6, 'y'), 'knuM'), o = q.done(M); o.add(glassy(B().add(dome(7.7, 109, 1.6), 'glsM').add(cyl(7.6, 7.6, .3, 'y', 40), 'frosM', [0, 107.6, 0]).done(M))); return o;
};
const stage = M => {
  const pl = (d, r) => { const s = new T.Shape(), x0 = -46.6 + d, x1 = 44 - d, z = 44 - d, c = 7 - d; s.moveTo(x0 + c, -z); s.lineTo(x1 - c, -z); s.absarc(x1 - c, -z + c, c, -PI / 2, 0); s.lineTo(x1, z - c); s.absarc(x1 - c, z - c, c, 0, PI / 2); s.lineTo(x0 + c, z); s.absarc(x0 + c, z - c, c, PI / 2, PI); s.lineTo(x0, -z + c); s.absarc(x0 + c, -z + c, c, PI, PI * 1.5); s.holes.push(hole(0, 0, r)); for (const k of [-1, 1]) s.holes.push(hole(-28, k * 17.5, 1.8), hole(-40.5, k * 6, 2)); return s; }, F = [-PI / 2, 0, 0];
  return B().add(ext(pl(1.6, 17.2), 3.2, .5, 20), 'giltM', [0, 105.7, 0], F).add(ext(pl(0, 15.6), 4.7, .9, 24), 'ebonM', [0, 109.65, 0], F).add(lathe([[14, 104.1], [17, 104.1], [17, 107], [15.5, 107], [15.5, 112.02], [14, 112.02], [14, 104.1]], 'y', 64), 'brsM').done(M);
};
const clips = M => {
  const o = new T.Group(), up = [[-32, .3], [-24, .3], [-20, .8], [-14, 3], [-8, 3.4], [-2, 2], [3.4, -.28], [5, -.3], [7, .5], [10, 3]], c = new T.CatmullRomCurve3(up.map(([x, y]) => V(x, y, 0)), false, 'centripetal').getPoints(40), s = new T.Shape([...c.map(p => new T.Vector2(p.x, p.y)), ...c.reverse().map(p => new T.Vector2(p.x, p.y + .75))]);
  o.userData.list = [1, -1].map(k => { const leaf = B().add(ext(s, 7, .12, 6), 'stlM', [28, 113.6, 0]).done(M), g = B().add(lathe([[0, 105], [1.3, 105], [1.6, 105.4], [1.6, 114], [3.8, 114.4], [4.2, 115], [4.2, 118.4], [3.6, 119], [0, 119.4]], 'y', 28), 'brsM').add(knurl(4.6, 115, 118.4, 24, 3, .5, 'y'), 'knuM').done(M), t = new T.Group(); t.rotation.y = -k * .02; t.add(leaf); g.add(t); g.userData.leaf = leaf; const h = inside(g), w = new T.Group(); w.position.set(-28 * K, 0, k * 17.5 * K); w.add(h); w.userData.in = g; return w; }); o.add(...o.userData.list); return o;
};
const fork = M => {
  const R = 29.6, pts = Array.from({ length: 25 }, (_, i) => { const a = PI / 2 + i / 24 * PI; return [Math.cos(a) * R, 0, Math.sin(a) * R]; }), q = B().add(tubePath([[4, 0, R], [2, 0, R], ...pts, [2, 0, -R], [4, 0, -R]], 2.3, 90, 14), 'giltM').add(lathe([[0, -43], [2, -43], [2.5, -42.4], [2.5, -30.4], [4.6, -30], [4.6, -28], [0, -28]], 'x', 28), 'giltM');
  for (const k of [-1, 1]) q.add(cyl(3.9, 3.9, 5, 'z', 32), 'giltM', [0, 0, k * R]).add(cyl(1.2, 1.2, 5, 'z', 16), 'stlM', [0, 0, k * 26.6]).add(cyl(3.2, 3.2, 3.4, 'z', 28), 'brsM', [0, 0, k * 33.6]).add(brick(5.4, .8, .3), 'holM', [0, 0, k * 35.25]); return q.done(M);
};
const mirror = M => {
  const q = B().add(lathe([[20.6, -4.4], [23, -4.4], [24, -3.6], [24.2, -2], [24.2, 2], [24, 3.6], [23, 4.4], [20.6, 4.4], [20.6, 3.2], [21.8, 3], [21.8, -3], [20.6, -3.2], [20.6, -4.4]], 'y', 72), 'brsM'), H = []; for (let i = 0; i <= 12; i++) { const r = 21.8 * i / 12; H.push([r, -3 + 2.1 * (1 - (i / 12) ** 2)]); }
  q.add(cyl(21.8, 21.8, .3, 'y', 64), 'mirM', [0, 2.8, 0]).add(lathe(H, 'y', 64), 'mirM'); for (const k of [-1, 1]) q.add(tube(1.5, 2.9, 24, 25.1, 'z', 24, .2), 'brsM', [0, 0, k < 0 ? -49.1 : 0]); return inside(q.done(M));
};

/* ---------- ручки и труба ---------- */
const knobOf = (q, s) => { const L = a => s > 0 ? a : a.map(([r, z]) => [r, -z]).reverse(); q.add(lathe(L([[2.7, 15.2], [5.6, 15.2], [6.2, 15.8], [6.2, 18.4], [12.6, 19.2], [14.6, 20.2], [15, 21], [15, 29.6], [14.4, 30.6], [12.6, 31], [11.8, 30.2], [8, 28.8], [5.4, 28.8], [4.8, 30.2], [3.4, 31.2], [0, 31.4], [0, 25], [2.7, 25], [2.7, 15.2]]), 'z', 64), 'giltM').add(knurl(15.7, s > 0 ? 21.2 : -29.4, s > 0 ? 29.4 : -21.2, 64, 5, .9, 'z'), 'knuM'); return q; };
const pinion = M => knobOf(B(), 1).add(cyl(2.6, 2.6, 47, 'z', 28), 'stlM', [0, 0, .5]).add(ext(gearShape(12, 1, 0), 14, .3, 4), 'brsM').add(tube(2.6, 7.1, 8.1, 13.9, 'z', 40, .4), 'brsM').add(tube(2.6, 9.4, 13.8, 15.2, 'z', 48, .4), 'brsM').done(M);
const knob = M => knobOf(B(), -1).add(tube(2.7, 9.4, -15.2, -13.9, 'z', 48, .4), 'brsM').done(M);
const tubeP = M => {
  const q = B().add(lathe([[12.2, 176], [13.4, 176], [15.2, 176.8], [15.2, 180.2], [14.6, 181], [14, 182], [14, 279], [14.5, 280], [15.6, 281], [15.6, 285], [14.8, 286], [12.2, 286], [12.2, 176]], 'y', 72), 'giltM').add(knurl(16, 281.4, 284.6, 64, 2, .6, 'y'), 'knuM');
  const y0 = 194, y1 = 274, s = new T.Shape(), m = PI, n = Math.floor((y1 - y0) / m); s.moveTo(-19, y0); s.lineTo(-22.35, y0); for (let i = 0; i < n; i++) { const c = y0 + (i + .5) * m; for (const [d, x] of [[-1.13, -22.35], [-.53, -24.45], [.53, -24.45], [1.13, -22.35]]) s.lineTo(x, c + d); } s.lineTo(-22.35, y1); s.lineTo(-19, y1); s.closePath();
  q.add(ext(s, 10, .15, 2), 'rackM').add(brick(3.2, y1 - y0, 14.8), 'giltM', [-20.6, (y0 + y1) / 2, 0]).add(brick(6, y1 - y0, 10.4), 'giltM', [-16.4, (y0 + y1) / 2, 0]);
  const o = q.done(M); o.add(decal(wrap(14.06, 262, 14.06, 272, .5 - .98, .5 + .98, uvOf(4, 4, 330, 116)), M.inkM)); return o;
};
const MESH = PI / 12 - ((KY - 194) / PI - .5) % 1 * PI / 6;      // при таком повороте зуб рейки стоит во впадине шестерни
const fine = M => {
  const q = B().add(lathe([[0, 241], [2.3, 241], ...thread(2.3, 241.6, 250.6, .3, 1), [2.3, 254.4], [10.4, 254.4], [10.8, 254.8], [10.8, 260.6], [10.4, 261], [11.6, 261.8], [12.2, 262.4], [12.2, 271.6], [11.6, 272.4], [10, 273], [6, 274.6], [0, 275]], 'y', 56), 'giltM').add(knurl(12.9, 262.6, 271.4, 56, 5, .8, 'y'), 'knuM'), o = q.done(M); o.add(decal(wrap(10.86, 254.9, 10.86, 260.6, 0, TAU, uvOf(240, 200, 780, 90), 72), M.inkM)); return o;
};
/* револьвер: две чаши с общим центром в вершине конуса, линзы смотрят из неё лучами */
const arc = (R, a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const p = lerp(a, b, i / n); return [R * Math.sin(p), R * Math.cos(p)]; });
const nose = M => {
  const q = B().add(lathe([[0, -26], [8, -26], [9.2, -24.6], [12.6, -23.4], [13.4, -22.8], [13.4, -18.8], [12.8, -18.2], [11.2, -18.2], ...thread(11.4, -17.8, -11.8, .5, 1), [11.2, -11], [8, -11], [8, -14], [0, -14]], 'y', 56), 'giltM').add(knurl(13.9, -22.6, -19, 56, 2, .5, 'y'), 'knuM').add(lathe(under([...arc(27.2, 0, .74), [18.9, 20.4], [18.2, 20.1], ...arc(25.6, .74, 0)]), 'y', 64), 'giltM', [0, 0, 0], [0, 0, TH]);
  const o = q.done(M), r = new T.Group(), rim = 29.6 * Math.sin(.76), h = 29.6 * Math.cos(.76), b = B().add(lathe(under([...arc(29.6, 0, .74), [rim + .6, h], [rim + .8, h - .5], [rim + .8, h - 3.6], [rim + .2, h - 4], [rim - 1, h - 4], ...arc(27.6, .74, 0)]), 'y', 72), 'brsM').add(lathe(under([[0, 31.8], [3.6, 31.6], [4.2, 31], [4.2, 29]]), 'y', 32), 'stlM').add(brick(6.4, .3, .9), 'holM', [0, -31.72, 0]).add(knurl(rim + 1.3, -h + .7, -h + 3.4, 80, 2, .5, 'y'), 'knuM').done(M);
  const t = new T.Group(); t.rotation.z = TH; t.add(b); r.add(t); const w = B(), cup = lathe(down([[10.6, 27.6], [10.6, 34.8], [10.2, 35.2], [9.4, 35.2], [8.7, 34.6], [8.7, 27.6]]), 'y', 48), well = turned(new T.CylinderGeometry(8.7, 8.7, .3, 40).translate(0, -29.9, 0), 'y'); for (let i = 0; i < 3; i++) { const e = eul(qA(SIDE * i * TAU / 3)); w.add(cup, 'brsM', [0, 0, 0], e).add(well, 'holM', [0, 0, 0], e); } r.add(w.done(M)); o.add(r); o.userData.rev = r; return o;
};
const OBJ = [
  [[10.4, 41], [9.4, 41.8], [9.2, 42.4], [9.2, 51], [8.6, 51.8], [7.6, 52.2], [7.6, 58.6], [6.8, 59.8], [5.2, 60], [5, 59]],
  [[10.4, 41], [9.4, 41.8], [9.2, 42.4], [9.2, 53], [8.4, 54], [7.6, 54.4], [7.6, 62], [7, 63], [5.6, 67.4], [4.2, 69.6], [3.2, 69.8], [3, 69]],
  [[10.4, 41], [9.4, 41.8], [9.2, 42.4], [9.2, 53], [8.6, 54], [8, 54.4], [8, 67], [7.4, 68], [6.6, 68.6], [6.2, 73], [3.6, 79.2], [2.2, 79.7], [1.7, 79.2]]
];
const objective = i => M => {
  const L = OBJ[i], e = L[L.length - 1], q = B().add(lathe(down([[0, 30.4], [7.4, 30.4], ...thread(7.8, 30.8, 34.8, .5, .8), [7.8, 35.4], [10.4, 35.4], [10.7, 35.8], [10.7, 40.7], ...L, [0, e[1]]]), 'y', 56), 'giltM').add(knurl(11.2, -40.6, -36, 56, 3, .6, 'y'), 'knuM');
  if (i) q.add(lathe(down([[9.1, 44], [9.45, 44.2], [9.45, 44.9], [9.1, 45.1]]), 'y', 56), 'brsM').add(lathe(down([[9.1, 51], [9.45, 51.2], [9.45, 51.8], [9.1, 52]]), 'y', 56), 'brsM');
  const o = q.done(M); o.add(glassy(B().add(dome(e[0], -e[1] - .05, e[0] * .22, -1), 'glsM').done(M))); o.add(decal(wrap(9.26, i ? -50.7 : -50.4, 9.26, i ? -45.3 : -43.4, .5 - (i ? .72 : .82), .5 + (i ? .72 : .82), uvOf(350 + i * 180, 10, 180, 104)), M.inkM)); return o;
};
const draw = M => {
  const q = B().add(lathe([[10.7, 236], [11.4, 236], [12, 236.8], [12, 311.4], [13.6, 312], [14.2, 312.6], [14.2, SEAT - .6], [13.6, SEAT], [10.7, SEAT], [10.7, 236]], 'y', 64), 'brsM').add(knurl(14.7, 313, 317.4, 60, 2, .6, 'y'), 'knuM'), b = q.done(M); b.add(decal(wrap(12.05, 276, 12.05, 312, .5 - .62, .5 + .78, uvOf(0, 124, 200, 384)), M.inkM)); return inside(b);
};
const eyep = M => {
  const q = B().add(lathe([[8.4, 296], [10.2, 296], [10.5, 296.4], [10.5, SEAT + .1], [13.8, SEAT + .1], [14.4, SEAT + .7], [14.4, 323.4], [13.8, 324], [8.4, 324], [8.4, 296]], 'y', 56), 'giltM').add(lathe([[13, 324], [15.4, 324], [16.2, 324.8], [16.2, 330], [15.4, 332.4], [13.4, 333.8], [11.4, 334], [9.4, 332.8], [8, 330.6], [7.2, 329.8], [7.2, 324], [13, 324]], 'y', 64), 'ebonM'), o = q.done(M); o.add(glassy(B().add(dome(7.2, 329.4, .9), 'eyeM').done(M)), decal(wrap(14.46, 319, 14.46, 323.2, .5 - .5, .5 + .5, uvOf(230, 322, 180, 76)), M.inkM)); return o;
};

/* ---------- стёкла ---------- */
const slide = M => {
  const q = B().add(brick(26, 1.1, 76), 'sliM', [0, 112.62, 0]), o = glassy(q.done(M)); o.add(glassy(B().add(brick(26, .9, .5), 'edgM', [0, 112.62, 37.8]).add(brick(26, .9, .5), 'edgM', [0, 112.62, -37.8]).add(brick(.5, .9, 75.4), 'edgM', [12.8, 112.62, 0]).add(brick(.5, .9, 75.4), 'edgM', [-12.8, 112.62, 0]).done(M)));
  const t = o.userData.tag = decal(new T.PlaneGeometry(15.4, 15.4), M.tagM[0]); t.rotation.set(-PI / 2, 0, PI / 2); t.position.set(0, 113.2 * K, 29.6 * K); o.add(t);
  const w = o.userData.drop = new T.Mesh(lathe([[1, 0], [.96, .3], [.8, .62], [.5, .88], [0, 1]], 'y', 40), M.watM); w.position.y = 113.18 * K; w.visible = false; w.castShadow = false; w.renderOrder = 3; Object.assign(w.userData, { noGhost: true, noBox: true }); o.add(w); return o;
};
const cover = M => { const o = glassy(B().add(brick(20, .3, 20), 'sliM', [10, .15, 0]).add(brick(20, .3, .35), 'edgM', [10, .15, 9.9]).add(brick(20, .3, .35), 'edgM', [10, .15, -9.9]).add(brick(.35, .3, 19.4), 'edgM', [19.9, .15, 0]).add(brick(.35, .3, 19.4), 'edgM', [.1, .15, 0]).done(M)); return inside(o); };
const MAKE = { foot, pillar, limb, pin, sub, iris, cond, stage, clips, fork, mirror, pinion, knob, tube: tubeP, fine, nose, o4: objective(0), o10: objective(1), o40: objective(2), draw, eyep, slide, cover };

/* ---------- места и порядок ---------- */
const ROT = SIDE * TAU / 3, sock = eul(qA(ROT)), fr = k => FRONT.clone().multiplyScalar(k * K).toArray(), OUT = FRONT.toArray(), OBJS = ['o4', 'o10', 'o40'], TUBE = ['tube', 'nose', ...OBJS, 'draw', 'eyep'];
const HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, [0, 0, 0]])); Object.assign(HOME, { pin: at(PX, JY, 0), fine: at(FX, 0, 0), fork: at(0, MY, 0), mirror: at(0, MY, 0), pinion: at(KX, KY, 0), knob: at(KX, KY, 0), tube: at(0, UP_, 0), nose: at(0, QY, 0), o4: at(0, QY, 0), o10: at(0, QY, 0), o40: at(0, QY, 0), cover: at(-10, 113.3, 0) });
const v = (az, el, w, x = 0, y = 0, z = 0, h = 1.1) => ({ az, el, r: w * K * .48, h, t: at(x, y, z) }), U = [0, 1, 0], D_ = [0, -1, 0], F_ = [0, 0, 1], X_ = [1, 0, 0];
const UNDER = v(-26, -52, 118, PX, 12, 0), GUTS = v(-34, 50, 84, 0, 92, 0), SLIDEV = v(-28, 27, 76, 3, 120, 3), NOSEV = v(-46, -9, 96, 15, 158, 8), Q = Q0.toArray();
const lensPart = (i, name, task, tip, len) => ({ name, task, tip, first: name.toLowerCase(), snd: 'othread', take: 'brass', needs: [i ? OBJS[i - 1] : 'nose'], rot: sock, ins: fr(46 + len * .5), show: [.5, .4, .3], view: v(-46, -7, 112, 26, 148, 14), twist: { d: OUT, travel: .19, turns: 3, time: 1.5, task: 'Screw the lens in', view: NOSEV } });
const click_ = { var: 'nose', free: true, turns: 1 / 3, dir: SIDE, axis: AX.toArray(), hub: at(AX.x * 30, QY + AX.y * 30, 0), dial: at(AX.x * 33, QY + AX.y * 33, 0), r: .72, reach: 1.7, clicks: 24, end: 'oclick', task: 'Turn it to the next lens', tip: 'A small spring clicks at each lens', view: v(-52, -20, 104, 14, 158, 6) };
const TILT0 = -PI / 4 + (.1 - .5) * TAU / 3, PLAZ = -34, PLEL = 64, LOOKD = V(-Math.sin(PLAZ / 180 * PI) * Math.cos(PLEL / 180 * PI), Math.sin(PLEL / 180 * PI), Math.cos(PLAZ / 180 * PI) * Math.cos(PLEL / 180 * PI)), RD = 46, AIR = V(0, 334, 0).addScaledVector(LOOKD, 34);      // картинка вырастает из окуляра и повисает перед глазом
const LEVEL = {
  overview: v(-34, 13, 268, -14, 172, 0, 1.4), title: v(-34, 13, 272, -14, 176, 0, 1.42), play: { ...v(PLAZ, PLEL, 108, AIR.x, AIR.y, AIR.z, 1.02) }, idle: 'The light is on, have a look', wonTitle: 'A zoo in a drop!', wonWait: 3.2, won: ['The light goes all the way up', 'One drop of pond water is waiting'],
  trays: [['foot', 'pillar', 'limb', 'pin'], ['sub', 'iris', 'cond', 'stage', 'clips'], ['fork', 'mirror'], ['pinion', 'knob', 'tube'], ['nose', 'o4', 'o10', 'o40'], ['fine', 'draw', 'eyep'], ['slide', 'cover']],
  unpack(s, P, kept) { const n = id => kept > LEVEL.order.indexOf(id); Object.assign(s, { tilt: .1, iris: n('iris') ? .25 : 0, open: n('iris'), wet: n('cover') ? 1 : 0, drip: n('slide') ? 1 : 0, rise: 0, rack: n('slide') && !n('cover') ? 1 : 0 }); s.nose = s.noseTo = n('o10') ? 2 : n('o4') ? 1 : 0; },
  start: { touch: true, task: 'Look into the eyepiece', tip: 'Tap the very top of the tube', hub: at(0, 332, 0), axis: U, dial: at(0, 334, 0), r: .5, view: v(-34, 30, 150, -4, 290, 0, 1.1) },
  service: [{ turn: { key: 'tilt', pitch: 3, win: [.475, .525], axis: F_, hub: at(0, MY, 0), dial: at(0, MY, 28), r: .75, reach: 2.4, tick: 'wtick', end: 'obrass', good: 'There is the light', task: 'Tilt the mirror to the window', tip: 'Send the light straight up', view: v(-22, 9, 176, 14, 84, 0, 1.2) }, then: (s, tw) => { s.b.sound('oglass', .5, .8); tw(1, k => { s.rise = Math.max(s.rise, k); }); return tw(.4, () => {}); } }],
  parts: {
    foot: { name: 'Horseshoe foot', task: 'Start with the heavy foot', tip: 'Heavy iron, so nothing shakes at 400×', first: 'heavy foot', snd: 'ofoot', take: 'iron', heavy: true, needs: [], ins: [0, 1.5, 0], show: [.5, -.5, 0], view: v(-34, 30, 140, -22, 14, 0) },
    pillar: { name: 'Pillar', task: 'Stand the pillar on the foot', tip: 'One bolt from below will hold it', first: 'pillar', snd: 'iron', take: 'iron', needs: ['foot'], ins: [0, 1.9, 0], show: [.3, .5, 0], view: v(-34, 22, 176, -26, 46, 0), bolts: [{ p: at(PX, 12.2, 0), d: D_, s: .72, look: 'slot', view: UNDER }] },
    limb: { name: 'Curved arm', task: 'Lower the arm into the fork', tip: 'You carry a microscope by this arm', first: 'curved arm', snd: 'iron', take: 'iron', heavy: true, needs: ['pillar'], ins: [0, 1.7, 0], show: [.2, .4, 0], view: v(-32, 14, 250, -40, 134, 0, 1.2) },
    pin: { name: 'Joint pin', task: 'Put the pin through the joint', tip: 'The whole arm can lean back on it', first: 'joint pin', snd: 'obrass', take: 'brass', needs: ['limb'], ins: [0, 0, 1.5], show: [.4, .6, 0], view: v(-36, 16, 108, PX, JY, 14), tap: { points: [at(PX, JY, 25.8)], d: F_, travel: .34, task: 'Tap the pin home', snd: 'tap', end: 'obrass', view: v(-44, 18, 104, PX, JY, 16) } },
    sub: { name: 'Light bracket', task: 'Bring the bracket to the arm', tip: 'Everything about light sits on it', first: 'light bracket', snd: 'obrass', take: 'brass', needs: ['pin'], ins: [1.9, 0, 0], show: [.4, .8, 0], view: v(-54, 14, 142, -12, 78, 0), bolts: [-14, 14].map(z => ({ p: at(-28.5, 97, z), d: X_, s: .42, look: 'slot', view: v(-58, 14, 92, -20, 92, 0) })) },
    iris: { name: 'Iris diaphragm', task: 'Lower the iris into the ring', tip: 'Ten thin blades, like in a camera', first: 'iris', snd: 'obrass', take: 'brass', needs: ['sub'], ins: [0, 1.5, 0], show: [.8, .4, 0], view: v(-34, 42, 104, 0, 92, 0), pre: s => { s.iris = 0; s.open = false; }, turn: { key: 'iris', pitch: TAU / .8, win: [.94, 1], axis: U, hub: at(0, 92, 0), dial: at(0, 92, 0), r: .8, reach: 2, tick: 'wtick', end: 'oiris', good: 'Closed like an eye', task: 'Swing the lever, close the eye', tip: 'A smaller hole gives a sharper picture', view: v(-34, 62, 82, 4, 91, 6) } },
    cond: { name: 'Condenser lens', task: 'Set the condenser on top', tip: 'It gathers light into one small spot', first: 'condenser', snd: 'oglass', take: 'glass', needs: ['iris'], ins: [0, 1.5, 0], show: [.6, .4, 0], view: v(-34, 36, 104, 0, 98, 0), pre: s => { s.open = true; }, rock: { axis: U, d: U, a: .3, travel: .14, n: 5, tick: 'wtick', snd: 'obrass', task: 'Wiggle it down into its seat', view: GUTS } },
    stage: { name: 'Stage', task: 'Bring the stage in from the front', tip: 'The top is ebonite, a hard black rubber', first: 'stage', snd: 'obrass', take: 'brass', heavy: true, needs: ['cond'], ins: [2, .62, 0], via: [[2, .62, 0], [0, .62, 0]], show: [.7, .4, 0], view: v(-40, 34, 150, 4, 108, 0), bolts: [-6, 6].map(z => ({ p: at(-40.5, 112, z), d: U, s: .4, len: .95, look: 'slot', view: v(-52, 40, 96, -20, 112, 0) })) },
    clips: { name: 'Two spring clips', task: 'Drop a clip into each hole', tip: 'They will hold the glass down', first: 'spring clips', snd: 'ltick', take: 'thin', needs: ['stage'], ins: [0, 1.1, 0], show: [.6, .5, 0], view: v(-40, 42, 122, -4, 112, 0), each: o => o.userData.list.map(g => ({ o: g, d: U, len: 1.1 })), ...(() => { const put = (o, k) => o.userData.list.forEach((g, i) => { g.userData.in.position.y = .2 * (1 - k[i]); }); return { fit: o => put(o, [0, 0]), fitted: o => put(o, [1, 1]), press: { points: [1, -1].map(k => ({ p: at(-28, 119.4, k * 17.5), d: U })), task: 'Press both clips in', time: .4, snd: 'oclick', move: put } }; })() },
    fork: { name: 'Mirror fork', task: 'Push the fork into the bracket', tip: 'The mirror will hang between its arms', first: 'mirror fork', snd: 'obrass', take: 'brass', needs: ['stage'], ins: [2, 0, 0], show: [.6, .8, 0], view: v(-50, 12, 146, 2, 58, 0), rock: { axis: X_, d: X_, a: .3, travel: .24, n: 4, tick: 'wtick', snd: 'obrass', task: 'Wiggle it in all the way', view: v(-50, 14, 112, 0, 50, 0) } },
    mirror: { name: 'Double mirror', task: 'Hang the mirror in the fork', tip: 'Flat on one side, hollow on the other', first: 'mirror', snd: 'oglass', take: 'glass', needs: ['fork'], rot: [0, 0, TILT0], ins: [1.9, .1, 0], show: [.9, .5, 0], view: v(-46, 16, 126, 0, 50, 0), ...click([.16 * Math.cos(TILT0), -.16 * Math.sin(TILT0), 0], { points: [{ p: at(12, 50, 6), d: [.7, .7, 0] }], task: 'Push until both points click', time: .5, snd: 'oclick' }), then: (s, tw) => tw(1.7, k => { s.flip = TAU * ease(k); }).then(() => { s.flip = 0; }) },
    pinion: { name: 'Pinion and knob', task: 'Slide the pinion into the head', tip: 'Twelve teeth will carry the tube', first: 'pinion', snd: 'obrass', take: 'brass', needs: ['mirror'], rot: [0, 0, MESH], ins: [0, 0, 1.7], show: [.3, .7, 0], view: v(-38, 14, 128, -26, 222, 14) },
    knob: { name: 'Second knob', task: 'Start the other knob', tip: 'One for each hand', first: 'second knob', snd: 'othread', take: 'brass', needs: ['pinion'], ins: [0, 0, -1.5], show: [.3, .7, 0], view: v(212, 14, 128, -26, 222, -14), twist: { d: [0, 0, -1], travel: .2, turns: 4, time: 1.7, task: 'Screw the knob on' } },
    tube: { name: 'Main tube', task: 'Lower the tube into the slot', tip: 'The toothed bar goes in first', first: 'main tube', snd: 'obrass', take: 'brass', heavy: true, needs: ['knob'], ins: [0, 1.7, 0], show: [.3, -.7, 0], view: v(-34, 15, 226, -16, 262, 0, 1.2), pre: s => { s.rack = 1; }, turn: { var: 'rack', free: true, turns: UP_ / (TAU * 6), dir: -1, axis: F_, hub: at(KX, KY, 31), dial: at(KX, KY, 32), r: .62, reach: 2, clicks: 14, tick: 'wtick', end: 'obrass', task: 'Turn the knob, the tube comes down', tip: 'Teeth on the bar, teeth on the shaft', view: v(-26, 13, 172, -14, 240, 0, 1.15) } },
    nose: { name: 'Nosepiece', task: 'Bring the nosepiece from below', tip: 'Three lenses, one click apart', first: 'nosepiece', snd: 'othread', take: 'brass', needs: ['tube'], ins: [1.6, -.6, 0], via: [[1.6, -.6, 0], [0, -.6, 0]], show: [.6, .5, .4], view: v(-46, -5, 136, 4, 166, 0), twist: { d: D_, travel: .17, turns: 3, time: 1.6, task: 'Screw the nosepiece on', view: v(-46, -5, 104, 4, 164, 0) } },
    o4: { ...lensPart(0, 'Short lens, 4×', 'Offer up the short lens', 'The weak one, for finding things', 24), turn: click_ },
    o10: { ...lensPart(1, 'Middle lens, 10×', 'Now the middle lens', 'The same thread since 1858', 34), turn: click_ },
    o40: { ...lensPart(2, 'Long lens, 40×', 'And the long lens', 'It will almost touch the glass', 44) },
    fine: { name: 'Fine focus knob', task: 'Start the fine focus knob', tip: 'For the last hair of sharpness', first: 'fine focus knob', snd: 'othread', take: 'brass', needs: ['o40'], ins: [0, 1.4, 0], show: [.5, .4, 0], view: v(-42, 24, 116, -46, 256, 0), twist: { d: U, travel: .26, turns: 5, time: 1.7, task: 'Screw the fine knob in' } },
    draw: { name: 'Draw tube', task: 'Slide the inner tube in', tip: 'Lenses were made for a 160 mm tube', first: 'draw tube', snd: 'brass', take: 'thin', needs: ['fine'], ins: [0, 1.8, 0], show: [.4, .5, 0], view: v(-34, 18, 146, -6, 306, 0), ...click([0, .74, 0], { points: [{ p: at(0, SEAT, 0), d: U }], task: 'Push it down to the 160 line', tip: 'Press and hold, watch the scale', time: 1.5, snd: 'obrass' }) },
    eyep: { name: 'Eyepiece', task: 'Drop the eyepiece in', tip: 'Ten times the lens: 40, 100 or 400', first: 'eyepiece', snd: 'oglass', take: 'glass', needs: ['draw'], ins: [0, 1.3, 0], show: [.5, .5, 0], view: v(-34, 24, 124, -4, 316, 0) },
    slide: { name: 'Glass slide', task: 'Slide the glass under the clips', tip: 'Three inches by one, all over the world', first: 'glass slide', snd: 'oglass', take: 'glass', needs: ['eyep'], ins: [1.9, 0, 0], show: [.9, .7, 0], view: v(-36, 30, 134, 8, 114, 0), pre: (s, tw) => { s.drip = s.wet = 0; tw(.7, k => { s.rack = k; }); }, post: (s, tw) => tw(.5, k => { s.pip = k; }), press: { points: [{ p: at(0, 114, 0), d: U }], task: 'Add a drop of pond water', tip: 'Press and hold to squeeze it out', time: 1.5, snd: 'owater', view: SLIDEV, move: (o, k, s) => { s.drip = k[0]; } }, then: (s, tw) => tw(.45, k => { s.pip = 1 - k; }) },
    cover: { name: 'Cover glass', task: 'Lay the cover glass on the drop', tip: 'One edge first, so no air stays under', first: 'cover glass', snd: 'ocover', take: 'glass', needs: ['slide'], ins: [0, 1, 0], show: [.8, .6, 0], view: SLIDEV, ...(() => { const put = (o, k) => { o.userData.in.rotation.z = .62 * (1 - k); }; return { fit: o => put(o, 0), fitted: o => put(o, 1), press: { points: [{ p: at(9, 116, 0), d: U }], task: 'Lower it slowly, no bubbles', tip: 'Press and hold', time: 1.5, snd: 'ocover', move: (o, k, s) => { put(o, k[0]); s.wet = k[0]; } } }; })(), then: (s, tw) => { s.b.sound('obrass', .4, .9, .85); return tw(1, k => { s.rack = 1 - k; }); } },
  },
};
LEVEL.order = LEVEL.trays.flat();

/* ---------- свет, пипетка, оправа картинки ---------- */
function beam(r0, r1, len, f0 = 0, f1 = 0) {      // мягкий столб света от нуля вверх; f0, f1 — насколько он тает у начала и у конца
  const g = new T.CylinderGeometry(r1 * K, r0 * K, len * K, 48, 1, true); g.translate(0, len * K / 2, 0); const m = new T.ShaderMaterial({ uniforms: { a: { value: 0 }, d: rim }, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, vertexShader: 'varying vec3 n,e;varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;h=uv.y;gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec3 n,e;varying float h;uniform float a,d;void main(){float k=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(mix(vec3(1.,.80,.24),vec3(1.,.90,.62),clamp(d,0.,1.)),a*k*k*smoothstep(0.,${(f0 + .001).toFixed(3)},h)*smoothstep(1.,${(1 - f1 - .001).toFixed(3)},h));}` }), o = new T.Mesh(g, m); o.renderOrder = 3; return o;
}
const quiet = o => { o.traverse(c => { c.userData.noGhost = c.userData.noBox = true; c.castShadow = false; }); return o; };
function lights() {
  const g = new T.Group(), a = g.userData = {}; a.in = beam(16, 15, 150, 0, .9); a.in.rotation.z = -PI / 2; a.in.position.y = MY * K; a.up = beam(13.5, 12.5, 33, 0, 0); a.up.position.y = MY * K; a.off = beam(14, 15, 74, 0, .9); a.off.position.y = MY * K; a.spot = beam(6.6, .8, 3.4); a.spot.position.y = 110.2 * K; a.fan = beam(.8, 4.6, 21, 0, .25); a.fan.position.y = 113.7 * K; a.eye = beam(6.6, 11, 46, 0, .95); a.eye.position.y = (EYE + .3) * K;
  a.drop = new T.Mesh(new T.CircleGeometry(4.6 * K, 40), new T.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); a.drop.rotation.x = -PI / 2; a.drop.position.y = 113.75 * K; a.drop.renderOrder = 4; g.add(a.in, a.up, a.off, a.spot, a.fan, a.eye, a.drop); return quiet(g);
}
function pipette(M) {
  const o = new T.Group(), q = B().add(lathe([[0, 0], [.7, 0], [.8, 1], [1, 12], [2.5, 17], [2.7, 19], [2.7, 52], [0, 52]], 'y', 28), 'pipM').add(lathe([[0, 1], [.35, 1], [.6, 12], [1.9, 17], [2.1, 19], [2.1, 40], [0, 40]], 'y', 24), 'watM').add(lathe([[0, 50], [3.4, 50], [3.7, 50.6], [3.7, 54], [3.2, 55], [5, 58], [5.8, 64], [5.4, 71], [3.6, 75], [0, 76]], 'y', 32), 'bulbM').done(M), d = new T.Mesh(lathe([[0, -1.4], [.8, -1.2], [1.35, -.4], [1.3, .5], [.7, 1.5], [0, 2.4]], 'y', 24).scale(K, K, K), M.watM); q.quaternion.setFromUnitVectors(YY, V(.62, .50, .60).normalize()); q.position.y = 121.5 * K; o.add(q, d); o.userData = { q, d }; return quiet(o);
}
// чёрная оправа и восемь латунных точек внизу: сколько найдено, столько горит
function bezel(M) {
  const o = new T.Group(), q = new Build(1).add(lathe([[1.0, -.05], [1.085, -.05], [1.1, -.03], [1.1, .035], [1.08, .06], [1.035, .06], [1.0, .02], [1.0, -.05]], 'z', 120), 'ebonM').add(lathe([[.985, .012], [1.004, .024], [1.012, .036], [1.022, .036], [1.022, .01], [.985, .012]].reverse(), 'z', 120), 'brsM').done(M); o.add(q);
  o.userData.dots = THINGS.map((_, i) => { const a = -PI / 2 + (i - 3.5) * .15, m = new T.Mesh(new T.CircleGeometry(.021, 24), new T.MeshBasicMaterial({ color: 0x55524c, toneMapped: false })); m.position.set(Math.cos(a) * 1.059, Math.sin(a) * 1.059, .062); m.renderOrder = 1; o.add(m); return m; }); return o;
}

/* ---------- жизнь ---------- */
const SAVE = 'microscope-found', START = [[-250, 60], [160, 90], [40, 30], [430, -300]], BACK = v(-34, 14, 292, -10, 176, 0, 1.36), DIM = new T.Color(0x55524c), LIT = new T.Color(0xffc23a), FLAT = new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, 0, PLAZ / 180 * PI)), FACING = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), PLEL / 180 * PI).multiply(new T.Quaternion().setFromAxisAngle(YY, PLAZ / 180 * PI)).invert();
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.found = new Set(); this.reset(); }
  reset() { Object.assign(this, { w: 0, th: 0, rack: 0, iris: .12, open: true, nose: 2, noseTo: 2, tilt: .5, flip: 0, drip: 1, wet: 1, pip: 0, rise: 1, win: 0, ready: false, running: false, play: false, back: false, eye: 0, eyeTo: 0, foc: .38, knob: .38, turnK: 0, slide: 0, job: null, sx: START[0][0], sy: START[0][1], vx: 0, vy: 0, rot: 0, hold: 0, cur: null, curT: 0, hit: 9, hitQ: [0, 0], idle: 0, fy: 0, held: null, tries: 0, moved: false, near: null, told: 0, away: 0 }); }
  stop() { Object.assign(this, { running: false, play: false, back: false, eyeTo: 0, eye: 0 }); this.b.loop('oknob', 0); }
  run() { Object.assign(this, { running: true, rise: 1, play: false }); this.first(); }
  enter() { this.play = true; this.back = false; const l = host.get(SAVE); this.found = new Set(Array.isArray(l) ? l.filter(i => THINGS.some(t => t.id === i)) : []); this.first(); this.eyeTo = 1; this.b.sound('oglass', .35, 1.2); }
  first() { Object.assign(this, { slide: 0, job: null, sx: START[0][0], sy: START[0][1], vx: 0, vy: 0, rot: 0, foc: .38, knob: .38, cur: null, idle: 0, tilt: .5, iris: .12 }); this.noseTo = this.nose = 2; }
  get lens() { return ((Math.round(this.noseTo) + 1) % 3 + 3) % 3; }
  get shown() { return ((Math.round(this.nose) + 1) % 3 + 3) % 3; }
  hand(d, t) { if (t.var === 'rack') this.rack = clamp(this.rack + d / (t.turns * TAU), 0, 1); else if (t.var === 'nose') { this.nose += d * SIDE / (TAU / 3); this.noseTo = this.nose; } return d; }

  /* пуск: коснуться окуляра */
  aim() { return at(0, 333, 0); }
  progress() { return this.running ? 1 : 0; }
  kick() { if (this.running || !this.ready) return; this.running = true; this.first(); this.b.sound('oglass', .6); this.b.started(); }

  /* ручки */
  focus(x) { const n = clamp(x, -1, 1); this.turnK = Math.min(1, this.turnK + Math.abs(n - this.foc) * 9); this.knob = this.foc = n; this.idle = 0; this.moved = true; }
  next() { if (this.job || Math.abs(this.nose - this.noseTo) > .3) return; this.noseTo = Math.round(this.noseTo) + 1; this.b.sound('oclick', .8, 1, .22); buzz(12); this.idle = 0; this.cur = null; this.hold = 0; }
  swap() { if (this.job) return; this.job = { t: 0, from: this.slide, to: (this.slide + 1) % SLIDES.length }; this.cur = null; this.hold = 0; this.idle = 0; if (this.lens) { this.noseTo = Math.round(this.noseTo) + 3 - this.lens; } this.b.sound('oglass', .7); buzz(10); }
  look(on) { this.back = !on; this.eyeTo = on ? 1 : 0; this.b.look(on ? true : BACK); this.b.sound('oglass', .3, on ? 1.2 : .9); this.idle = 0; }

  touch(x, y, h) {
    const P = (a, b, c) => h.px(V(a * K, b * K, c * K)), me = this; if (!this.running) { const q = P(0, 328, 0); return Math.hypot(q.x - x, q.y - y) < Math.max(64, 34 * h.ppu * K) ? { tap: true, move() {}, up() { me.kick(); } } : null; }
    if (!this.back) {
      const c = h.px(AIR.clone().multiplyScalar(K)), e = h.px(AIR.clone().add(V(RD, 0, 0).applyQuaternion(FACING)).multiplyScalar(K)), R = Math.hypot(e.x - c.x, e.y - c.y), r = Math.hypot(x - c.x, y - c.y); if (r > R * 1.02 || this.job) return null; const spin = this.slide === 2 && r > R * .66; let lx = x, ly = y; this.vx = this.vy = 0; this.px = this.sx; this.py = this.sy; this.held = spin ? 'spin' : 'pan';
      return { move(x, y) { const k = LENS[me.shown].F / R; if (spin) { const a = Math.atan2(c.y - y, x - c.x) - Math.atan2(c.y - ly, lx - c.x); me.rot += Math.atan2(Math.sin(a), Math.cos(a)); me.spun = true; } else { const dx = (x - lx) * k, dy = (y - ly) * k, cs = Math.cos(me.rot), sn = Math.sin(me.rot), ax = cs * -dx + sn * dy, ay = -sn * -dx + cs * dy; me.pan(ax, ay); } lx = x; ly = y; me.idle = 0; }, up(moved) { me.held = null; if (!moved) { me.vx = me.vy = 0; if (me.away > .3) me.b.look(true); } } };
    }
    const near = (q, r) => Math.hypot(q.x - x, q.y - y) / Math.max(32, r), px = h.ppu * K, hits = [[near(P(0, 326, 0), 24 * px), 'eye'], [near(P(KX, KY, 26), 17 * px), 'knob'], [near(P(0, MY, 0), 26 * px), 'mirror'], [near(P(...this.ball()), 9 * px), 'iris'], [near(P(16, 142, 6), 24 * px), 'nose'], [near(P(6, 113, 14), 17 * px), 'slide']].sort((a, b) => a[0] - b[0]), [d, k] = hits[0]; if (d > 1.25) return null; h.buzz(5); this.idle = 0;
    if (k === 'eye') return { tap: true, move() {}, up(m) { if (!m) me.look(true); } }; if (k === 'nose') return { tap: true, move() {}, up(m) { me.next(); } }; if (k === 'slide') return { tap: true, move() {}, up(m) { me.swap(); } };
    const c = k === 'knob' ? P(KX, KY, 26) : P(0, MY, 0); let lx = x, ly = y; return { move(x, y) { if (k === 'iris') me.iris = clamp(me.iris - (x - lx) / 90, 0, 1); else { const a = Math.atan2(c.y - y, x - c.x) - Math.atan2(c.y - ly, lx - c.x), w = Math.atan2(Math.sin(a), Math.cos(a)) * clamp(Math.hypot(x - c.x, y - c.y) / 30, 0, 1); k === 'knob' ? me.focus(me.foc + w * .22) : me.tilt = clamp(me.tilt + w / TAU * 3, 0, 1); } lx = x; ly = y; me.idle = 0; if (k === 'iris') { const n = Math.round(me.iris * 12); if (n !== me.notch) { me.notch = n; me.b.sound('wtick', .35); } } }, up() {} };
  }
  ball() { const a = this.lever(); return [Math.cos(a) * 33.5, 92, -Math.sin(a) * 33.5]; }
  lever() { return -(1.35 - this.iris * .8); }
  pan(dx, dy) { const s = SLIDES[this.slide]; this.sx = clamp(this.sx + dx, -s.w, s.w); this.sy = clamp(this.sy + dy, -s.h, s.h); if (Math.abs(dx) + Math.abs(dy) > .2) this.panned = true; }
  key(k, on) {
    const F = LENS[this.shown].F * .09, a = { ArrowLeft: [-F, 0], ArrowRight: [F, 0], ArrowUp: [0, F], ArrowDown: [0, -F] }[k], z = { '+': 1, '=': 1, '-': -1, _: -1 }[k], n = { 1: 0, 2: 1, 3: 2 }[k]; if (!a && !z && n === undefined && k !== ' ' && k !== 'n') return false; if (!on) return true; this.idle = 0;
    if (a) { if (!this.back) this.pan(...a); } else if (z) this.focus(this.foc + z * .02); else if (k === ' ') this.look(this.back); else if (k === 'n') this.swap(); else if (n !== this.lens) { if (Math.abs(this.nose - this.noseTo) < .3 && !this.job) { this.noseTo = Math.round(this.noseTo) + (n - this.lens + 3) % 3; this.b.sound('oclick', .8, 1, .22); this.cur = null; } } return true;
  }

  /* что видно */
  view() { return VIEW; }
  get dz() { const l = LENS[this.shown]; return (this.foc - l.best) * l.rng; }
  sharp(z = 0) { const l = LENS[this.shown]; return Math.abs(this.dz - z) * l.na / l.F; }
  see(id) { const l = LENS[this.shown], t = VIEW?.where(id, { x: this.sx, y: this.sy }) || { x: 0, y: 0, z: 0 }, x = (t.x - this.sx) / l.F, y = (t.y - this.sy) / l.F, c = Math.cos(this.rot), s = Math.sin(this.rot); return { x: c * x - s * y, y: s * x + c * y, z: t.z }; }
  left(s = this.slide) { return THINGS.filter(t => t.s === s && !this.found.has(t.id)); }
  read() { const n = LENS[this.lens].n * 10; return [['Power', `${n}×`], ['Found', `${this.found.size} of ${THINGS.length}`], ['On the glass', SLIDES[this.job ? this.job.to : this.slide].name]]; }
  lesson() {
    if (this.back) return this.light < .35 ? 'It is dark: tilt the mirror back to the light' : 'Touch any part. Tap the eyepiece to look in'; if (this.away > .6) return 'Tap the picture to look straight in'; if (this.job) return 'A fresh slide is going in'; if (this.light < .35) return 'It is dark inside. Step back and tilt the mirror';
    const l = this.left(), all = this.found.size === THINGS.length, i = this.lens; if (this.cur === 'bear' && this.told < 2.6) return 'You found the water bear'; if (this.cur && this.told < 8) return THINGS.find(t => t.id === this.cur).fact; if (this.sharp(this.near?.z || 0) > .022) return i === 2 ? 'Move Focus a hair at a time, depth is thin here' : 'Move Focus until the edges are sharp';
    if (!l.length) return all ? 'All 8 found. This drop has no more secrets' : 'Everything here is found. Press Next slide'; const n = this.near, t = n && l.find(t => t.id === n.id);
    if (this.slide === 2) return i ? 'Drag along the edge to turn the slide' : 'Color made by light. Press Lens to go closer'; if (this.slide === 1) return i ? 'Hold still and look at one cell' : 'A brick wall? Press Lens to go closer'; if (this.slide === 3) return i === 2 ? 'Put the plate in the middle' : t && Math.hypot(n.x, n.y) < .42 ? 'Press Lens to go closer' : 'Drag the tiny speck to the middle';
    if (t && Math.hypot(n.x, n.y) < .42) return i ? 'Keep it in the middle' : 'Press Lens to go closer'; if (t && Math.hypot(n.x, n.y) < .95) return 'Drag it to the middle'; return (this.goal || l[0]).near;
  }
  got(t) { this.found.add(t.id); host.set(SAVE, [...this.found]); this.hit = 0; const q = this.see(t.id); this.hitQ = [q.x, q.y]; this.b.sound('bell', .3, 1.25); buzz([20, 40, 30]); if (t.id === 'bear') VIEW.st.be.stop = 5; }

  step(dt) {
    const o = this.p, b = this.b, on = this.running, ex = k => 1 - Math.exp(-dt * k), go = on && this.play; this.idle += dt; this.hit += dt / 1.1;
    this.turnK *= Math.exp(-dt * 8); b.loop('oknob', go && this.turnK > .03 ? Math.min(.55, this.turnK * .8) : 0, .85 + this.turnK * .35);
    if (this.noseTo !== this.nose) { const d = this.noseTo - this.nose; this.nose = Math.abs(d) < .004 ? this.noseTo : this.nose + clamp(d * ex(11), -dt * 4.5, dt * 4.5); }
    const err = (this.tilt - .5) * 120, aimK = Math.exp(-((err / 6.5) ** 2)); this.win += ((on || this.ready || o.cover.placed && this.wet === 1 ? 1 : 0) - this.win) * ex(3.2);
    const m = Math.abs(this.nose - Math.round(this.nose)); this.shut = clamp(1 - m * 3.2, 0, 1); this.bright = aimK * lerp(1.03, .42, this.iris) * [1.03, 1.01, .97][this.shown]; this.light = aimK;
    if (this.job) { const j = this.job; j.t += dt / 1.5; if (j.t > .5 && this.slide !== j.to) { this.slide = j.to; [this.sx, this.sy] = START[j.to]; this.rot = 0; this.spun = false; b.sound('oglass', .55, 1.1); } if (j.t >= 1) this.job = null; }
    if (this.held) { if (dt > .001) { const k = ex(16); this.vx += ((this.sx - this.px) / dt - this.vx) * k; this.vy += ((this.sy - this.py) / dt - this.vy) * k; this.px = this.sx; this.py = this.sy; } } else if (this.vx || this.vy) { const k = Math.exp(-dt * 5); this.pan(this.vx * dt, this.vy * dt); this.vx *= k; this.vy *= k; if (Math.hypot(this.vx, this.vy) < LENS[this.shown].F * .01) this.vx = this.vy = 0; }
    this.eye += clamp(this.eyeTo - this.eye, -dt / .7, dt / .7); this.fy += ((on ? clamp(this.foc * 3, this.lens === 2 ? -.4 : -3, 4) + 4 * Math.sin(m * PI) : 0) - this.fy) * ex(14);
    if (!VIEW || !LOOK || !go) return; this.away = CAM && this.eye > .95 && CAM.getWorldDirection(D1).dot(VIEW.root.getWorldDirection(D2)) > -.86 ? this.away + dt : 0;
    // что посередине: незнакомца запоминаем, знакомому подписываем имя
    const list = THINGS.filter(t => t.s === this.slide).map(t => ({ ...this.see(t.id), id: t.id, t })), mid = q => Math.hypot(q.x, q.y), near = this.near = list.sort((a, b) => mid(a) - mid(b))[0], ok = near && !this.job && !this.back && this.eye > .9 && this.shut > .9 && this.lens >= (this.slide === 3 ? 2 : 1) && mid(near) < .45 && this.sharp(near.z) < .022 && this.light > .35 && (this.slide !== 2 || this.spun);
    this.hold = ok ? this.hold + dt : 0; if (ok && this.hold > .55) { if (!this.found.has(near.id)) this.got(near.t); if (this.cur !== near.id) this.told = 0; this.cur = near.id; this.curT = 3.4; this.told += dt; } else if (this.cur) { this.curT -= dt; const c = list.find(q => q.id === this.cur); if (this.curT < 0 || !c || mid(c) > 1.05) { this.cur = null; this.curT = 0; } }
    const want = list.filter(q => !this.found.has(q.id)).sort((a, b) => mid(a) - mid(b)), g = this.slide === 0 ? want[0] : null; this.goal = g?.t; const show = g && mid(g) > .97 && !this.cur && this.idle > 2.2 ? 1 : 0; this.arrow = (this.arrow || 0) + (show - (this.arrow || 0)) * ex(show ? 4 : 12); this.arrowQ = g && mid(g) > .1 ? [g.x / mid(g), g.y / mid(g)] : this.arrowQ || [0, 1];
  }

  pose(dt = 0) {
    const o = this.p, live = id => o[id].placed && !o[id].loose, Y = V(0, 1, 0), run = this.running;
    if (!this.fx && LOOK && o.foot.placed) { this.fx = lights(); o.foot.obj.add(this.fx); this.pp = pipette(LOOK); o.foot.obj.add(this.pp); }
    const dy = this.rack * UP_ + (run ? this.fy : 0); for (const id of TUBE) if (live(id)) o[id].obj.position.y = (dy + (id === 'nose' || id[0] === 'o' ? QY : 0)) * K;
    for (const id of ['pinion', 'knob']) if (live(id)) o[id].obj.quaternion.copy(qZ(MESH + dy / 6)); if (live('fine')) o.fine.obj.rotation.y = run ? this.foc * 9 : 0;
    const step3 = SIDE * TAU / 3; o.nose.obj.userData.rev.quaternion.copy(qA(step3 * this.nose)); OBJS.forEach((id, i) => { if (live(id)) o[id].obj.quaternion.copy(qA(step3 * (this.nose + 1 - i))); });
    { const u = o.iris.obj.userData, f = PHI(this.open ? .06 + this.iris * .9 : this.iris); u.lever.rotation.y = this.lever(); for (const b of u.blades) b.rotation.z = f; }
    const ang = -PI / 4 + (this.tilt - .5) * TAU / 3 + this.flip; if (live('mirror')) o.mirror.obj.quaternion.copy(qZ(ang));
    // стекло на столике: в жизни картинка перевёрнута, поэтому стекло едет навстречу
    const j = this.job, out = j ? ease(1 - Math.abs(j.t - .5) * 2) : 0, gx = (run ? -this.sy / 1000 * .9 : 0) + out * 78, gz = run ? this.sx / 1000 * .9 : 0; for (const id of ['slide', 'cover']) if (live(id)) { const h = HOME[id]; o[id].obj.position.set(h[0] + gx * K, h[1], h[2] + gz * K); }
    { const s = o.slide.obj, x = s.parent && (o.slide.placed || s.parent === o.foot.obj.parent) ? s.position.x / K - 13 : 99, k = ease((11 - x) / 6); for (const g of o.clips.obj.userData.list) { const l = g.userData.in.userData.leaf, a = -.037 * (1 - k), c = Math.cos(a), n = Math.sin(a), y = 113.6 * K; l.rotation.z = a; l.position.set(n * y, y - c * y, 0); } }
    { const u = o.slide.obj.userData, d = clamp((this.drip - .5) * 2, 0, 1), w = this.wet; u.drop.visible = d > .01; if (d > .01) { const r = lerp(5.6 * ease(d) ** .5, 9.2, ease(w)), h = lerp(2 * (1 + .5 * Math.sin(d * PI) * (d < 1 ? 1 : 0)) * ease(d), .2, ease(w)); u.drop.scale.set(r * K, h * K, r * K); } if (LOOK) u.tag.material = LOOK.tagM[run ? this.slide : 0]; }
    if (this.pp) { const k = ease(this.pip), u = this.pp.userData, t = clamp(this.drip / .5, 0, 1), f = clamp((t - .6) / .4, 0, 1); this.pp.visible = k > .01; this.pp.position.set((1 - k) * 78 * K, (1 - k) * 58 * K, (1 - k) * 58 * K); u.d.visible = t > .02 && t < 1; u.d.position.y = (120.6 - 6.4 * f * f) * K; u.d.scale.setScalar(.35 + .75 * Math.min(1, t / .6)); }
    if (this.fx) {
      const f = this.fx.userData, w = ease(this.win), e = 2 * (ang - this.flip + PI / 4), k = Math.exp(-(((this.tilt - .5) * 120 / 6.5) ** 2)), set = (m, a) => { m.visible = a > .004; m.material.uniforms ? m.material.uniforms.a.value = a : m.material.opacity = a; }, r = this.rise, mir = o.mirror.placed ? 1 : 0; set(f.in, w * .27 * mir); set(f.up, w * .6 * k * mir); set(f.off, w * .4 * (1 - k) * mir * (Math.cos(e) > -.2 ? 1 : 0)); f.off.rotation.z = e; set(f.spot, w * k * .8 * clamp(r * 4, 0, 1)); set(f.drop, w * k * .85 * clamp(r * 4 - .5, 0, 1) * lerp(1, .5, this.iris)); set(f.fan, this.shown === 2 ? 0 : w * k * .45 * clamp(r * 4 - 1, 0, 1)); f.fan.scale.y = this.shown === 1 ? .52 : 1; set(f.eye, w * k * .5 * clamp(r * 2 - 1, 0, 1) * (1 - ease(this.eye * 3)) * (o.eyep.placed ? 1 : 0)); f.eye.position.y = (EYE + .4 + dy) * K;
    }
    if (LOOK && live('eyep')) {
      if (!VIEW) { VIEW = makeView(LOOK, BEZ = bezel(LOOK)); VIEW.root.children[0].onBeforeRender = (r, s, cam) => { CAM = cam; }; }
      const d = VIEW.root, L = this.win * ease(this.rise * 2.2 - 1.2) * this.light; if (d.parent !== o.eyep.obj) o.eyep.obj.add(d); d.visible = L > .01 || this.eye > .01; if (!d.visible) return; const e = ease(this.eye), s = 6.9 * (RD / 6.9) ** e; d.position.lerpVectors(V(0, (EYE + .35) * K, 0), AIR.clone().sub(V(0, dy, 0)).multiplyScalar(K), e); d.quaternion.copy(FLAT).slerp(FACING, e); d.scale.setScalar(s * K); BEZ.visible = e > .02; BEZ.scale.z = e;
      const l = LENS[this.shown], sl = j ? (j.t < .5 ? -1 : 1) * ease(1 - Math.abs(j.t - .5) * 2) * (j.t < .5 ? 1 : 1) : 0, m = this.nose - Math.round(this.nose); VIEW.set({ slide: this.slide, aim: { x: this.sx - sl * l.F * 3.2 + m * l.F * 2.2, y: this.sy + m * l.F * .7 }, F: l.F, rot: this.rot, dz: this.dz, na: l.na, light: (run && this.play ? this.bright * this.shut : L) * (run ? 1 : 1), con: .82 + .35 * this.iris, dt });
      const h = VIEW.over; h.hit.value.set(this.hitQ[0], this.hitQ[1], this.hit); h.go.value.set(...(this.arrowQ || [0, 1])).multiplyScalar(run && this.play ? this.arrow || 0 : 0); const c = this.cur && THINGS.find(t => t.id === this.cur); if (c) VIEW.write(c.name, c.s === 2); const N = VIEW.name.material; N.opacity += ((c ? 1 : 0) - N.opacity) * (dt ? 1 - Math.exp(-dt * 8) : 1); VIEW.name.visible = N.opacity > .02;
      BEZ.userData.dots.forEach((m, i) => m.material.color.copy(this.found.has(THINGS[i].id) ? LIT : DIM));
    }
  }
}
let VIEW = null, BEZ = null, CAM = null; const D1 = V(0, 0, 0), D2 = V(0, 0, 0);

export const microscope = {
  id: 'microscope', short: 'Microscope', name: 'Brass Microscope', about: 'A zoo in a drop of water', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => { const o = MAKE[id](M), l = []; o.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingSphere(); l.push(m); } }); l.sort((a, b) => b.geometry.boundingSphere.radius - a.geometry.boundingSphere.radius).forEach((m, i) => { m.castShadow = !i && !['iris', 'cond', 'draw', 'slide', 'cover'].includes(id); }); return o; }, home: HOME, Sim, still: true, words: { apart: 'The microscope will come apart into pieces.', go: 'Look In', take: 'brass', heavy: 'iron' }, body: { c: at(-20, 160, 0), w: 3.4, d: 2.6, low: 4.1 },
  sounds: 'ofoot obrass oglass ocover oclick oknob othread oiris owater iron brass thin tap wtick ltick screw tight twist creak rail wrong bell'.split(' '), note: 'Every lens needs its own touch of focus',
  controls: [{ label: 'Focus', min: -100, max: 100, step: 1, value: 38, set: (s, v) => s.focus(v / 100) }, { label: 'Lens', act: s => s.next(), get: s => `Lens ${LENS[s.lens].n}×` }, { label: 'Next slide', act: s => s.swap() }, { label: 'Step back', act: s => s.look(s.back), get: s => s.back ? 'Look in' : 'Step back' }],
};
