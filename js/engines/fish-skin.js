// Шкура поющей рыбы: одна мягкая сетка, которая гнётся вместе со скелетом. Миллиметры: X от головы к хвосту, Y вверх, Z к зрителю.
import * as T from '../../vendor/three.js';
import { texture } from '../materials.js';

const PI = Math.PI, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// плавная кривая через точки, без выбросов
function curve(p) {
  const n = p.length, m = p.map((q, i) => { if (!i || i === n - 1) { const [a, b] = i ? [p[i - 1], q] : [q, p[1]]; return (b[1] - a[1]) / (b[0] - a[0]); } const l = (q[1] - p[i - 1][1]) / (q[0] - p[i - 1][0]), r = (p[i + 1][1] - q[1]) / (p[i + 1][0] - q[0]); return l * r <= 0 ? 0 : 2 * l * r / (l + r); });
  return x => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}

/* ---------- форма: верх, низ, линия рта, середина и половина толщины ---------- */
export const TIP = -138, END = 102, NECK = [5, 35], CORNER = -91, JAW = [-86, -10], TAIL = [84, 23], WIDE = -96;
export const YT = curve([[-138, 1], [-134, 6], [-126, 12], [-114, 18.5], [-98, 26], [-78, 34], [-52, 40], [-22, 43], [8, 41], [40, 32], [66, 22.5], [86, 16.5], [102, 15]]);
export const YB = curve([[-138, -5], [-134, -11], [-126, -17], [-114, -23], [-98, -28.5], [-78, -34], [-52, -39], [-22, -41], [8, -38.5], [40, -30], [66, -21], [86, -16], [102, -14.5]]);
export const YM = curve([[-138, -2], [-120, -6], [-104, -10.5], [-91, -13], [-76, -9], [-50, -2], [-20, 0], [102, 0]]);
export const ZC = curve([[-138, 30], [10, 30], [45, 28.5], [70, 25.5], [88, 23], [102, 23]]);
const HB = curve([[-96, 24], [-60, 26.5], [-20, 28], [10, 27], [45, 22], [70, 15], [88, 10.5], [102, 9]]);
// полуширина рыбы на высоте y
export const wide = (x, y) => { const m = YM(x), c = Math.min(1, Math.abs(y > m ? (y - m) / (YT(x) - m) : (m - y) / (m - YB(x)))) ** (1 / .9); return HZ(x) * Math.sqrt(1 - c * c) ** .92; };
export const HZ = x => x < WIDE ? 24 * Math.sqrt(Math.max(0, 1 - ((WIDE - x) / 42) ** 2)) : HB(x);
const pw = (v, p) => Math.sign(v) * Math.abs(v) ** p;
export const edge = y => -50 - .0085 * (y + 4) * (y + 4);      // задний край жаберной крышки
// точка поверхности: a — доля от спины к брюху, s — сторона, i — на сколько мм внутрь
export function skinAt(x, a, s, i = 0) {
  const c = pw(Math.cos(a * PI), .9), q = pw(Math.sin(a * PI), .92), m = YM(x), y = m + (c > 0 ? Math.max(.5, YT(x) - m - i) : Math.max(.5, m - YB(x) - i)) * c, e = edge(y);
  const g = i ? 0 : 3 * smooth(e - 30, e - 2, x) * (1 - smooth(e - 1, e + 1.6, x)) * smooth(.12, .3, a) * (1 - smooth(.74, .92, a));
  return [x, y, ZC(x) + s * (Math.max(.3, HZ(x) - i) * q + g * q)];
}

/* ---------- краски ---------- */
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const W = 1536, H = 768, U = x => (x - TIP) / (END - TIP), PX = x => U(x) * W, spot = (g, x, y, rx, ry, c, k) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, .1, 0, 0, 1); q.addColorStop(0, c + k + ')'); q.addColorStop(.6, c + k * .75 + ')'); q.addColorStop(1, c + '0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
const eachScale = f => { const dx = 26, dy = 21; for (let x = PX(END) + dx; x > PX(-62); x -= dx / 2) { const o = Math.round((PX(END) - x) / (dx / 2)) & 1; for (let y = o ? dy / 2 : 0; y < H + dy; y += dy) f(x, y, dx * .74, dy * .62); } };
const gill = (g, dx) => { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = .1 + i / 60 * .82, m = YM(-52), c = Math.cos(a * PI), y = m + (c > 0 ? YT(-52) - m : m - YB(-52)) * c; g.lineTo(PX(edge(y) + dx), a * H); } };
export const coat = () => texture(W, H, g => {
  seed = 5; const v = g.createLinearGradient(0, 0, 0, H); [[0, '#2c3812'], [.14, '#3f4d18'], [.3, '#66752a'], [.42, '#8d9140'], [.52, '#b9b468'], [.62, '#e2d79c'], [.76, '#f3e8c2'], [1, '#f5ecd0']].forEach(q => v.addColorStop(...q)); g.fillStyle = v; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) spot(g, rnd() * W, rnd() * H * .4, 14 + rnd() * 34, 8 + rnd() * 18, rnd() < .62 ? 'rgba(28,38,10,' : 'rgba(150,164,70,', .16 + rnd() * .24);
  for (let i = 0; i < 34; i++) { const x = PX(-40) + i / 33 * (W - PX(-40)), y = H * (.455 + .018 * Math.sin(i * 1.3)); spot(g, x, y, 34 + rnd() * 20, 26 + rnd() * 26, 'rgba(24,30,8,', .8); if (i % 2) spot(g, x + rnd() * 16, y - 60 - rnd() * 30, 20, 34, 'rgba(24,32,8,', .34); }      // тёмная полоса вдоль бока
  for (let r = 0; r < 4; r++) for (let x = PX(-34) + r * 9; x < W; x += 24) spot(g, x, H * (.58 + r * .03), 6, 5, 'rgba(70,66,22,', .5 - r * .09);
  eachScale((x, y, rx, ry) => { if (x < PX(edge(0) + 3) || y > H * .8) return; g.lineWidth = 1.6; g.strokeStyle = `rgba(20,26,6,${y < H * .5 ? .3 : .13})`; g.beginPath(); g.ellipse(x, y, rx, ry, 0, -1.25, 1.25); g.stroke(); g.strokeStyle = `rgba(235,235,170,${y < H * .5 ? .16 : .1})`; g.beginPath(); g.ellipse(x - 2.4, y, rx, ry, 0, -1.1, 1.1); g.stroke(); });
  for (const [x, a, l, k] of [[-86, .36, 30, .2], [-84, .42, 34, .12], [-86, .47, 30, .04]]) { g.strokeStyle = 'rgba(30,36,10,.55)'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(PX(x), a * H); g.quadraticCurveTo(PX(x + l * .5), (a + k * .3) * H, PX(x + l), (a + k * .6) * H); g.stroke(); }      // полоски от глаза
  g.save(); gill(g, 5.4); g.strokeStyle = '#8e1f18'; g.lineWidth = 32; g.lineCap = 'butt'; g.stroke(); gill(g, 4); g.strokeStyle = '#c63a2c'; g.lineWidth = 10; g.stroke(); gill(g, 11); g.strokeStyle = 'rgba(25,20,6,.5)'; g.lineWidth = 7; g.stroke(); gill(g, -1.5); g.strokeStyle = 'rgba(232,222,150,.6)'; g.lineWidth = 9; g.stroke(); g.restore();
  spot(g, PX(-122), H * .2, 12, 9, 'rgba(12,14,4,', .95); const q = g.createLinearGradient(PX(-138), 0, PX(-88), 0); q.addColorStop(0, 'rgba(150,120,60,.6)'); q.addColorStop(1, 'rgba(150,120,60,0)'); g.fillStyle = q; g.fillRect(0, H * .4, PX(-88), H * .2);
}, { repeat: false });
export const bumps = () => texture(W, H, g => {      // чешуя рядами: передняя лежит на задней
  g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, W, H); eachScale((x, y, rx, ry) => { const q = g.createLinearGradient(x - rx, 0, x + rx, 0); q.addColorStop(0, '#4e4e4e'); q.addColorStop(.8, '#a9a9a9'); q.addColorStop(1, '#8a8a8a'); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); });
  g.fillStyle = '#7a7a7a'; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 60; i++) { const a = i / 60, m = YM(-52), c = Math.cos(a * PI), y = m + (c > 0 ? YT(-52) - m : m - YB(-52)) * c; g.lineTo(PX(edge(y) + 2), a * H); } g.lineTo(0, H); g.fill(); seed = 9; for (let i = 0; i < 620; i++) spot(g, PX(-124) + rnd() * PX(-70), rnd() * H, 4 + rnd() * 5, 3 + rnd() * 4, rnd() < .5 ? 'rgba(60,60,60,' : 'rgba(170,170,170,', .35);
  const f = g.createLinearGradient(0, H * .7, 0, H); f.addColorStop(0, 'rgba(122,122,122,0)'); f.addColorStop(1, 'rgba(122,122,122,.75)'); g.fillStyle = f; g.fillRect(0, H * .7, W, H * .3);
}, { srgb: false, repeat: false });
export const rays = () => texture(512, 256, (g, w, h) => {      // плавник: лучи от основания к краю
  const v = g.createLinearGradient(0, h, 0, 0); v.addColorStop(0, '#59661f'); v.addColorStop(.45, '#8a8a34'); v.addColorStop(.85, '#c98a34'); v.addColorStop(1, '#d9702a'); g.fillStyle = v; g.fillRect(0, 0, w, h); for (let i = 0; i <= 16; i++) { g.fillStyle = 'rgba(38,42,10,.55)'; g.fillRect(i * 32 - 3, 0, 6, h); g.fillStyle = 'rgba(240,220,140,.22)'; g.fillRect(i * 32 + 5, 0, 5, h); }
  seed = 3; for (let i = 0; i < 60; i++) spot(g, rnd() * w, rnd() * h * .8, 6 + rnd() * 10, 5 + rnd() * 6, 'rgba(34,38,8,', .4);
}, { repeat: false });
export const throat = () => texture(256, 16, (g, w, h) => { const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, '#d98a80'); v.addColorStop(.3, '#c2504e'); v.addColorStop(.7, '#6d1a1e'); v.addColorStop(1, '#1c0507'); g.fillStyle = v; g.fillRect(0, 0, w, h); }, { repeat: false });

/* ---------- мягкая сетка ----------
   Каждая вершина помнит место в покое и веса: шея, челюсть, хвост. Поворот на долю угла вокруг шарнира гнёт плавно. */
export class Rubber {
  constructor(K) { this.K = K; this.list = []; this.key = ''; }
  // jaw(x, y, z) — вес челюсти: 1 нижняя, меньше нуля верхняя
  add(o, g, mat, jaw = () => 0, grid, low) {      // low — губы и рот: при натягивании не растут
    g.computeVertexNormals(); const p = g.attributes.position, n = p.count, rest = Float32Array.from(p.array), nr = Float32Array.from(g.attributes.normal.array), w = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2]; w[i * 4] = 1 - smooth(-40, 36, x); w[i * 4 + 1] = jaw(x, y, z, i); w[i * 4 + 2] = smooth(62, 97, x); w[i * 4 + 3] = clamp((x - 100) / 44, 0, 1) ** 1.3; }
    g.setAttribute('grain', new T.BufferAttribute(new Float32Array(n * 4), 4)); const m = new T.Mesh(g, mat), still = new T.BufferGeometry(); m.castShadow = m.receiveShadow = true; m.userData.noGhost = true; m.frustumCulled = false; o.add(m);
    still.setAttribute('position', new T.BufferAttribute(rest.map(v => v * this.K), 3)); still.setAttribute('normal', new T.BufferAttribute(nr.slice(), 3)); still.setIndex(g.index); const s = new T.Mesh(still, mat); s.visible = false; s.userData.noBox = true; o.add(s);      // неподвижный двойник: по нему рисуется силуэт места
    const e = { m, g, rest, nr, w, n, grid, soft: !low }; this.list.push(e); return e;
  }
  // yaw — шея, jaw — рот, tail — хвост, flop — отстающий край хвоста; pull — на сколько мм шкура ещё не дотянута: она растянута по скелету
  bend(yaw = 0, jaw = 0, tail = 0, flop = 0, pull = 0) {
    const key = [yaw, jaw, tail, flop, pull].map(v => v.toFixed(4)).join(); if (key === this.key) return; this.key = key; const K = this.K;
    for (const { g, rest, nr, w, n, grid, soft } of this.list) {
      const P = g.attributes.position.array, N = g.attributes.normal.array;
      for (let i = 0; i < n; i++) {
        const j = i * 3, k = i * 4; let x = rest[j], y = rest[j + 1], z = rest[j + 2], a = nr[j], b = nr[j + 1], c = nr[j + 2];
        if (pull > .05 && soft) { const q = x - pull; if (q > -130 && q < END) { const m = YM(x), up = y > m, eye = 3.4 * Math.exp(-(((q + 99) / 9) ** 2)), h = up ? YT(x) - m : m - YB(x), ky = Math.max(0, (up ? YT(q) - m + eye : m - YB(q)) + .3 - h), w0 = HZ(x), kz = Math.max(0, HZ(q) + .5 - w0 + Math.abs(ZC(q) - ZC(x))), zc = ZC(x); y += (up ? 1 : -1) * ky * Math.min(1, Math.abs(y - m) / h); z += Math.sign(z - zc) * kz * Math.min(1, Math.abs(z - zc) / w0); } }
        const wj = w[k + 1] * jaw, wt = w[k + 2] * tail + w[k + 3] * flop, wy = w[k] * yaw;
        if (wj) { const u = Math.cos(wj), s = Math.sin(wj), X = x - JAW[0], Y = y - JAW[1]; x = JAW[0] + X * u - Y * s; y = JAW[1] + X * s + Y * u; const q = a * u - b * s; b = a * s + b * u; a = q; }
        if (wt) { const u = Math.cos(wt), s = Math.sin(wt), X = x - TAIL[0], Z = z - TAIL[1]; x = TAIL[0] + X * u - Z * s; z = TAIL[1] + X * s + Z * u; const q = a * u - c * s; c = a * s + c * u; a = q; }
        if (wy) { if (grid && c > .2) z += Math.sin(rest[j] * .62 + rest[j + 1] * .05) * w[k] * (1 - w[k]) * 4.4 * yaw * c; const u = Math.cos(wy), s = Math.sin(wy), X = x - NECK[0], Z = z - NECK[1]; x = NECK[0] + X * u + Z * s; z = NECK[1] - X * s + Z * u; const q = a * u + c * s; c = -a * s + c * u; a = q; }      // складки на внутренней стороне сгиба
        P[j] = x * K; P[j + 1] = y * K; P[j + 2] = z * K; N[j] = a; N[j + 1] = b; N[j + 2] = c;
      }
      if (grid) this.normals(P, N, grid); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    }
  }
  normals(P, N, { rows, cols, corner }) {      // две половины сеткой rows × cols; за углом рта края половин — одна линия
    const h = rows * cols; for (let s = 0; s < 2; s++) for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const o = s * h + i * cols + j, a = (i < rows - 1 ? o + cols : o) * 3, b = (i ? o - cols : o) * 3, c = (j < cols - 1 ? o + 1 : o) * 3, d = (j ? o - 1 : o) * 3, ux = P[a] - P[b], uy = P[a + 1] - P[b + 1], uz = P[a + 2] - P[b + 2], vx = P[c] - P[d], vy = P[c + 1] - P[d + 1], vz = P[c + 2] - P[d + 2];
      let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const l = Math.hypot(x, y, z) || 1, q = o * 3; N[q] = x / l; N[q + 1] = y / l; N[q + 2] = z / l;
    }
    for (let i = corner; i < rows; i++) for (const [j, k] of [[0, cols - 1], [cols - 1, 0]]) { const a = (i * cols + j) * 3, b = (h + i * cols + k) * 3; let x = N[a] + N[b], y = N[a + 1] + N[b + 1], z = N[a + 2] + N[b + 2]; const l = Math.hypot(x, y, z) || 1; N[a] = N[b] = x / l; N[a + 1] = N[b + 1] = y / l; N[a + 2] = N[b + 2] = z / l; }
  }
}
const sheetGeo = (p, u, ix) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
// сетка nu × nv по функции f(u, v) → [x, y, z]
export function net(nu, nv, f, uv = (u, v) => [u, v], flip) { const p = [], q = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, j / nv)); q.push(...uv(i / nu, j / nv)); if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; flip ? ix.push(a, a + 1, b, a + 1, b + 1, b) : ix.push(a, b, a + 1, a + 1, b, b + 1); } } return sheetGeo(p, q, ix); }

// вес челюсти: у линии рта сходит на нет к углу, ниже держится дальше, до горла
export const hang = (x, low) => { const seam = 1 - smooth(-100, CORNER + 1, x), far = 1 - smooth(CORNER, -68, x); return seam + (far - seam) * low; };
const HALF = 20, COLS = HALF * 2 + 1, SLOT = [14, .35, .65];
// Наружная оболочка: верхняя и нижняя половины, спереди между ними рот, сзади разрез под стойки скелета
export function outer() {
  const X = []; for (let i = 0; i < 9; i++) X.push(TIP + .15 + 14 * (1 - Math.cos(i / 9 * PI / 2))); for (let x = -124; x < -92; x += 3.3) X.push(x); X.push(CORNER); for (let x = -88; x < -61; x += 3) X.push(x); for (let x = -61; x < -46; x += .95) X.push(x); for (let x = -46; x < 60; x += 2.3) X.push(x); for (let x = 60; x <= END - 1; x += 3) X.push(x); X.push(END);
  const rows = X.length, corner = X.indexOf(CORNER), p = [], u = [], ix = [];
  for (let s = 0; s < 2; s++) for (let i = 0; i < rows; i++) for (let j = 0; j < COLS; j++) {
    const b = (j - HALF) / HALF, a = s ? 1 - Math.abs(b) * .5 : Math.abs(b) * .5, side = (s ? -b : b) >= 0 ? 1 : -1; p.push(...skinAt(X[i], a, side)); u.push(U(X[i]), 1 - a);
    if (i < rows - 1 && j < COLS - 1) { const am = s ? 1 - Math.abs((j + .5 - HALF) / HALF) * .5 : Math.abs((j + .5 - HALF) / HALF) * .5, sd = (s ? -1 : 1) * (j + .5 - HALF); if (sd < 0 && X[i] > SLOT[0] && am > SLOT[1] && am < SLOT[2]) continue; const o = (s * rows + i) * COLS + j, q = o + COLS; ix.push(o, o + 1, q, o + 1, q + 1, q); }
  }
  return { g: sheetGeo(p, u, ix), grid: { rows, cols: COLS, corner }, jaw: (x, y, z, i) => i >= rows * COLS ? hang(x, smooth(0, 9, YM(x) - y)) : -.14 * smooth(-88, -120, x) };
}
// Губа: валик вдоль края рта от угла до угла
export function lip(low) {
  const n = 56, C = t => { const k = Math.abs(t * 2 - 1), x = WIDE - 42 * Math.cos(Math.min(1, k * 1.08) * PI / 2) + Math.max(0, k * 1.08 - 1) * 60, s = t < .5 ? 1 : -1; return [x - (low ? 1.6 : 0), YM(x) + (low ? -1.7 : 1.7), ZC(x) + s * HZ(x) * .955]; };
  return net(n, 12, (u, v) => { const a = C(Math.max(0, u - .01)), b = C(Math.min(1, u + .01)), c = C(u), d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(...d) || 1, k = Math.abs(u * 2 - 1), r = lerp(3.5, 1.7, k ** 2.4) * Math.sqrt(1 - smooth(.86, 1, k) * .97), f = v * PI * 2, s = Math.sin(f) * r * .95; return [c[0] - d[1] / l * s, c[1] + Math.cos(f) * r * .82, c[2] + d[0] / l * s]; }, undefined, true);
}
// Полость рта: нёбо или дно, темнеет к горлу
export const BACK = -76;
export const gum = low => net(26, 24, (u, v) => { const x = TIP + 1.5 + (BACK - TIP - 1.5) * u ** .8, t = v * 2 - 1, w = x <= CORNER ? HZ(x) - 1.4 : (HZ(CORNER) - 1.4) * Math.sqrt(Math.max(0, 1 - ((x - CORNER) / (BACK - CORNER)) ** 2)), h = (low ? -7.5 : 11) * smooth(0, .3, u) * Math.sqrt(Math.max(0, 1 - Math.max(0, u - .62) ** 2 / .1444)), q = t / lerp(.9, .56, smooth(-122, -101, x)); return [x, YM(x) + h * Math.sqrt(Math.max(0, 1 - q * q)) ** .8, ZC(x) + t * Math.max(.1, w)]; }, (u, v) => [u, v], !low);
// Щека: складка в углу рта, прячет шарнир; верхний край на черепе, нижний на челюсти
export const cheek = s => net(14, 12, (u, v) => { const k = Math.min(1, u * 2), b = Math.max(0, u * 2 - 1), x = lerp(-90.5, -99, smooth(0, .7, k)) + 22 * b - 1.2 * Math.cos(v * PI * 2) * k * (1 - b); return [x, YM(x) + (1 - v * 2) * .6, 30 + s * (lerp(HZ(x) * .955, 11.5, k) - 3 * b)]; }, (u, v) => [.3 + u * .5, v], s < 0);
export const floorJaw = (x, y, z, i) => hang(x, 1 - Math.abs(i % 25 / 12 - 1) ** 6);
export function tongue() { const g = new T.SphereGeometry(1, 28, 16); g.applyMatrix4(new T.Matrix4().makeScale(17, 3.4, 10.5).setPosition(-108, -15.2, 30)); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 30; p.setY(i, p.getY(i) + (x + 108) * -.18 - 1.6 * Math.exp(-z * z / 5)); } return g; }
// Плавник: двусторонний лист с рёбрами. A(u) — основание, D(u) — направление и высота луча, N — куда толщина
export const fin = (nu, nv, A, D, N, ribs, thick = 1.7) => net(nu, nv * 2 + 1, (u, q) => { const j = Math.round(q * (nv * 2 + 1)), back = j > nv, v = (back ? nv * 2 + 1 - j : j) / nv, a = A(u), d = D(u), r = Math.abs(Math.sin(u * ribs * PI)), t = (back ? -1 : 1) * (lerp(thick, .45, v ** .7) + .55 * r * Math.sin(Math.min(1, v * 1.2) * PI) ** .5), k = v * (1 - .1 * (1 - r) * v); return a.map((c, i) => c + d[i] * k + N[i] * t); }, (u, q) => [u, 1 - Math.abs(q * 2 - 1)]);
// Хвост: от мягкой муфты на хвостовом стебле к раздвоенному краю
export const tailFin = () => net(30, 41, (u, q) => { const j = Math.round(q * 41), back = j > 20, v = (back ? 41 - j : j) / 20, e = (1 - Math.cos(u * PI)) / 2, t = lerp(u, e, .6) * 2 - 1, r = Math.abs(Math.sin((t + 1) / 2 * 9 * PI)), L = 37 + 13 * Math.abs(t) ** 1.7 - 2.6 * (1 - r) * v, x = 90 + v ** .92 * (L + 10), y = t * lerp(17.6, 38, smooth(.16, 1, v) ** .85) * (1 - .06 * v * t * t), z = lerp(11.6, .7, smooth(.14, .8, v) ** .8) * Math.max(0, 1 - Math.abs(t) ** 2.6) ** .5 + .6 * r * smooth(.25, .6, v) * Math.min(1, (1 - Math.abs(t)) * 12); return [x, y, 23 + (back ? -1 : 1) * z]; }, (u, q) => [lerp(u, (1 - Math.cos(u * PI)) / 2, .6), 1 - Math.abs(q * 2 - 1)], true);
