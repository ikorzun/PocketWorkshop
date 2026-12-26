// С чем играет кисть: камень, лист бумаги, ножницы и сырое яйцо, которое можно удержать, уронить или раздавить.
import * as T from '../../vendor/three.js';
import { ext, box, cyl, tube, hole, poly } from '../kit.js';
import { clay, len, sm } from './clay.js';
import { Kit, K, V, PI, TAU, RAD, clamp, lerp } from './hand-parts.js';

const geo = (P, ix, uv) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const mesh = (g, m) => { const o = new T.Mesh(g.scale(K, K, K), m); o.castShadow = true; return o; };
// речной камень: сплюснутый, с двумя сколами
export function stone(M) {
  const g = clay((x, y, z) => { const w = .9 * Math.sin(x * .19 + 1) * Math.sin(y * .23 + z * .11) + .5 * Math.sin(x * .41 + z * .33) * Math.sin(y * .37 + 2), a = len(x / 18.5, y / 14, z / 14.5), b = len((x + 7) / 12, (y + 3) / 10.5, z / 13); return sm((a - 1) * 14, (b - 1) * 11, 5) + w; }, [-23, -19, -19, 23, 19, 19], 2.1), p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + p.getZ(i) * .6) / 34; uv[i * 2 + 1] = (p.getY(i) + p.getZ(i) * .5) / 34; } g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return wrapT(mesh(g, M.stoneH));
}
const wrapT = (...l) => { const g = new T.Group(); g.add(...l); return g; };
// тетрадный лист: чуть выгнут, угол отогнут
export function paper(M) {
  const P = [], ix = [], uv = [], n = 14; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n, x = (u - .5) * 30, y = (v - .5) * 38, c = Math.max(0, (u + v - 1.55) / .45); P.push(x - c * c * 2, y - c * c * 2, 2.6 * Math.cos((u - .5) * 2.4) - 2 * (v - .5) ** 2 + c * c * 7); uv.push(u, v); if (i < n && j < n) { const a = j * (n + 1) + i; ix.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } } return wrapT(mesh(geo(P, ix, uv), M.paperH));
}
// ножницы: две половинки на винте, кольца оранжевые
export function scissors(M) {
  const half = s => {
    const q = new Kit(), b = new T.Shape(); b.moveTo(-2.4, -3); b.lineTo(-2.9, 4); b.quadraticCurveTo(-2.4, 15, 1.2, 25); b.lineTo(1.6, 24.6); b.lineTo(1.9, -3); b.lineTo(-2.4, -3); b.holes.push(hole(-.3, 0, .8)); q.add(ext(b, 1.1, .2, 14), 'steelH', [0, 0, s * .62]);
    const r = new T.Shape(); r.absellipse(3.4, -16, 6.3, 8, 0, TAU, false, -.22); const h = new T.Path(); h.absellipse(3.4, -16, 3.9, 5.5, 0, TAU, true, -.22); r.holes.push(h); q.add(ext(r, 3.4, .9, 26), 'orangeP', [0, 0, s * .3]).add(ext(poly([[-2.7, -1.8], [2.1, -1.8], [4.6, -9.6], [-.6, -9.8]]), 2.6, .6), 'orangeP', [0, 0, s * .62]);
    if (s > 0) q.add(cyl(1.7, 1.9, .8, 'z', 24), 'brassH', [-.3, 0, 1.5]).add(box(2.4, .4, .2, .05), 'inkP', [-.3, 0, 1.92], [0, 0, .5]); const o = q.done(M); if (s < 0) o.scale.x = 1; return o;
  }, a = half(1), b = half(-1), B = new T.Group(); B.add(b); b.rotation.y = PI; const g = wrapT(a, B); g.userData.open = k => { a.rotation.z = k; B.rotation.z = -k; }; g.userData.open(.2); return g;
}

/* ---------- яйцо ---------- */
export const EGG = [21.5, 28.5];
const NORM = (() => { let m = 0; for (let y = -1; y < 1; y += .01) m = Math.max(m, Math.sqrt(1 - y * y) * (1 - .17 * y)); return m; })(), prof = y => EGG[0] * Math.sqrt(Math.max(0, 1 - y * y)) * (1 - .17 * y) / NORM, jag = a => { const t = a / TAU * 13, i = Math.floor(t), f = t - i, h = n => { n = ((n % 13) + 13) % 13; return ((n % 2 ? 1 : -1) * (1.4 + (n * 37 % 7) * .28)); }; return (1 + lerp(h(i), h(i + 1), f)) / EGG[1]; };
function skin(from, to, d = 0, flip = false, n = 40, m = 22) {      // от широты from(a) до to(a); d — внутрь на толщину скорлупы
  const P = [], uv = [], ix = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, A = Math.asin(clamp(from(a), -1, 1)), B = Math.asin(clamp(to(a), -1, 1)), y = Math.sin(lerp(A, B, j / m)), r = Math.max(0, prof(y) - d); P.push(Math.sin(a) * r, y * (EGG[1] - d), Math.cos(a) * r); uv.push(i / n, y * .5 + .5); if (i < n && j < m) { const k = j * (n + 1) + i, l = k + n + 1; flip ? ix.push(k, l, k + 1, k + 1, l, l + 1) : ix.push(k, k + 1, l, k + 1, l + 1, l); } }
  const g = geo(P, ix, uv), N = g.attributes.normal; for (let j = 0; j <= m; j++) { const a = j * (n + 1), b = a + n, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) N.setXYZ(k, x / l, y / l, z / l); } return g;
}
export function egg(M) {
  const lo = () => -1, hi = () => 1, whole = mesh(skin(lo, hi), M.eggH), half = (a, b) => wrapT(mesh(skin(a, b), M.eggH), mesh(skin(a, b, .7, true), M.shellH)), bot = half(lo, jag), top = half(jag, hi), pts = Array.from({ length: 131 }, (_, i) => { const a = i / 130 * TAU, y = jag(a), r = prof(y) + .08; return V(Math.sin(a) * r, y * EGG[1], Math.cos(a) * r); });
  const line = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', 0), 390, .3, 5), M.seamH); line.castShadow = false;
  // разлитое яйцо: белок неровной лужицей, желток куполом
  const blob = (R, h, wob, p) => { const P = [0, h, 0], ix = [], n = 48, m = 9; for (let j = 1; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * TAU, r = R * (1 + wob * (.16 * Math.sin(3 * a + .6) + .1 * Math.sin(5 * a + 2) + .05 * Math.sin(8 * a))), k = j / m; P.push(Math.cos(a) * r * k, h * (1 - k ** p) ** (1 / p), -Math.sin(a) * r * k); } for (let i = 0; i < n; i++) ix.push(0, 1 + i, 1 + (i + 1) % n); for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = 1 + j * n + i, b = 1 + j * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); } return geo(P, ix); };
  const white = mesh(blob(30, 2.6, 1, 2.2), M.albumH), yolk = mesh(blob(11.5, 8, 0, 2.1), M.yolkH), ball = mesh(new T.SphereGeometry(10.5, 28, 18), M.yolkH); white.renderOrder = 2; yolk.position.set(3 * K, .8 * K, -2 * K); const pool = wrapT(white, yolk), root = wrapT(whole, bot, top, line, ball); return { root, whole, bot, top, line, ball, pool, seam: line.geometry.index.count };
}
