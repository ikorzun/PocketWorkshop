// Кузов заводной машинки: гладкая форма из слитых тел (js/engines/clay.js), водитель-кеглька, наклейки по форме кузова.
// Миллиметры: X вперёд, Y вверх от стола, Z вправо по ходу.
import * as T from '../../vendor/three.js';
import { clay, egg3, limb, sm, len } from './clay.js';

const PI = Math.PI, TAU = PI * 2;
export const REAR = [-22, 8.5], FRONT = [24, 7.5], SEAT = [11.3, 0];
const rb = (x, y, z, a, b, c, r) => { const X = Math.abs(x) - a + r, Y = Math.abs(y) - b + r, Z = Math.abs(z) - c + r; return len(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r; };
const cut = (d, c, k) => -sm(-d, c, k);      // вычесть с мягкой кромкой
// сплошной кузов без вырезов: по нему же ложатся наклейки и фары
export function solid(x, y, z) {
  const q = Math.abs(z); let d = rb(x + 15.5, y - 10.2, z, 21.5, 8.2, 13.8, 4.6);
  d = sm(d, rb(x - 18, y - 7.6, z, 20.4, 5.2, 10.5, 4.2), 5); d = sm(d, egg3(x - 9, y - 10.5, z, 19, 6.4, 13.4), 4);
  d = sm(d, rb(x + 22, y - 11, q - 15.8, 15.4, 9.4, 5.9, 4.4), 3.4); d = sm(d, rb(x - 24, y - 9.4, q - 15.2, 13.9, 8.2, 5.7, 4.3), 3.6);
  return sm(d, limb(x, y, z, [-1.4, 18.2, 0], [-32, 15.4, 0], 4.4, 2.2), 3);
}
const shellF = (x, y, z) => {
  const s = solid(x, y, z), q = Math.abs(z); let d = Math.max(s, -solid(x, Math.max(y, 8), z) - 1.1);      // дна нет: ниже 8 мм стенка идёт отвесно
  d = cut(d, Math.max(len((x - SEAT[0]) / 7.4, z / 6.5) * 6.9 - 6.9, 9 - y), .5);      // проём кабины
  if (q > 9) { for (const [c, r, z] of ARCH) { const l = len(x - c[0], y - c[1]); d = cut(d, Math.max(l - r, 11.9 - q), .5); d = sm(d, len(l - r - .35, q - z) - .75, .5); } }      // арка с валиком по краю
  if (x > 34) d = cut(d, egg3(x - 40, y - 8, z, 5, 2.3, 6.6), .4); return cut(d, y - 4.32, .5);
};
const ARCH = [[REAR, 9.3, 21.1], [FRONT, 8.2, 20.3]];
let shell; export const shellGeo = () => shell ||= clay(shellF, [-39.4, 3.6, -22.8, 39.8, 24, 22.8], .66);
// точка на поверхности: сверху вниз (y) или сбоку внутрь (z)
export const topAt = (x, z) => { let a = 28, b = 6; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; solid(x, m, z) > 0 ? a = m : b = m; } return a; };
export const sideAt = (x, y, s) => { let a = 26, b = 8; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; solid(x, y, s * m) > 0 ? a = m : b = m; } return a * s; };
export const noseAt = (y, z) => { let a = 44, b = 20; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; solid(m, y, z) > 0 ? a = m : b = m; } return a; };
export const tailAt = (y, z) => { let a = -46, b = -20; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; solid(m, y, z) > 0 ? a = m : b = m; } return a; };
export const normal = (x, y, z) => { const e = .05; return new T.Vector3(solid(x + e, y, z) - solid(x - e, y, z), solid(x, y + e, z) - solid(x, y - e, z), solid(x, y, z + e) - solid(x, y, z - e)).normalize(); };
/* Круглая наклейка: диск ложится точно по кузову. at(u, v) → точка поверхности; k — сколько уже притёрто: от края к краю.
   Не притёртая часть стоит плоско и чуть отогнута */
export function decal(K, r, put, up) {
  const N = 14, M = 40, P = [], uv = [], ix = [], on = [], off = []; const add = (u, v) => { const p = put(u * r, v * r), n = normal(...p); on.push(p.map((c, i) => c + n.getComponent(i) * .07)); uv.push(.5 + u / 2, .5 + v / 2); const c = put(0, 0); off.push([u, v]); };
  add(0, 0); for (let j = 1; j <= N; j++) for (let i = 0; i < M; i++) add(Math.cos(i / M * TAU) * j / N, Math.sin(i / M * TAU) * j / N);
  for (let i = 0; i < M; i++) { ix.push(0, 1 + i, 1 + (i + 1) % M); for (let j = 0; j < N - 1; j++) { const a = 1 + j * M + i, b = 1 + j * M + (i + 1) % M; ix.push(a, a + M, b + M, a, b + M, b); } }
  const g = new T.BufferGeometry(), pos = new Float32Array(on.length * 3); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(on.length * 3), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('grain', new T.BufferAttribute(new Float32Array(on.length * 4), 4));
  const c = on[0], e = put(r, 0), f = put(0, r), U = new T.Vector3(...e).sub(new T.Vector3(...put(-r, 0))).normalize(), W = new T.Vector3(...f).sub(new T.Vector3(...put(0, -r))).normalize(), n = normal(...c); if (new T.Vector3().crossVectors(U, W).dot(n) < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix);
  const lay = k => { on.forEach((p, i) => { const [u, v] = off[i], t = Math.min(1, Math.max(0, k * 2.2 - (u + 1) * .6)), s = t * t * (3 - 2 * t), h = (1 - s) * (.9 + .9 * (u + 1)); for (let q = 0; q < 3; q++) { const flat = c[q] + U.getComponent(q) * u * r + W.getComponent(q) * v * r + n.getComponent(q) * h; pos[i * 3 + q] = (flat + (p[q] - flat) * s) * K; } }); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingBox = null; };
  lay(1); return { g, lay };
}
