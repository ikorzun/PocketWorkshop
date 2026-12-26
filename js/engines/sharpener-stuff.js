// Что точат в точилке: карандаши, мелок, палочка, морковка. Форма считается на ходу: призма или морковь, срезанная конусом.
// Здесь же стружка, графитовая пыль и карточка, на которой рисуют. Миллиметры: заготовка лежит вдоль X, острый конец в +X.
import * as T from '../../vendor/three.js';
import { lathe, cyl, tube, tubePath, Build } from '../kit.js';
import { matcap, paint, texture } from '../materials.js';

const PI = Math.PI, TAU = PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, V = (x, y, z) => new T.Vector3(x, y, z);
export const TILT = 12 * PI / 180, TAN = Math.tan(TILT);      // наклон осей резцов: он же половина угла заточки
const FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif';
let seed = 41; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

/* ---------- что бывает ----------
   L — длина, u0 — где начинается крашеное тело, R(u, a) — радиус, rl — радиус грифеля, hole — номер отверстия в диске, w — ширина линии острым и тупым, wear — сколько миллиметров линии до тупого */
const hex = a => 3.6 / Math.cos(((a / TAU * 6) % 1 - .5) * PI / 3), bump = (u, a) => .16 * Math.sin(u * .9 + Math.sin(a * 2) * 1.1) + .1 * Math.sin(u * 2.3 + a * 3);
const bite = (u, a, r) => { const y = Math.cos(a) * r, z = Math.sin(a) * r; let d = 0; for (const [bu, by, R] of [[23, 8.6, 6.4], [32, 8.6, 7], [41, 8, 6.2]]) { const q = R * R - (u - bu) ** 2 - (z * .5) ** 2; if (q > 0) d = Math.max(d, y - (by - Math.sqrt(q) * .95)); } return Math.max(0, d); };
const carrot = (u, a, bitten) => { const k = clamp(u / 58, 0, 1), end = clamp((104 - u) / 9, 0, 1), top = clamp(u / 6, 0, 1); let r = (mix(11.6, 5.7, k ** .8) + bump(u, a)) * Math.sqrt(1 - (1 - end) ** 2) * (.45 + .55 * Math.sqrt(1 - (1 - top) ** 2)); if (bitten && Math.cos(a) > 0) r -= bite(u, a, r) / Math.max(.45, Math.cos(a)); return Math.max(.05, r); };
export const KINDS = [
  { name: 'Yellow pencil', L: 104, u0: 20, R: (u, a) => hex(a), hex: true, rl: 1.15, hole: 4, line: '#33343a', w: [.55, 2.3], wear: 900, curl: ['#f0b429', '#e8c08c', '#8a7c70'], stub: 52, big: 4.16 },
  { name: 'Red pencil', other: 1, L: 52, u0: 0, R: (u, a) => hex(a), hex: true, rl: 1.5, hole: 4, line: '#c8262b', w: [.7, 2.9], wear: 700, curl: ['#c5232b', '#e8c08c', '#d0474a'], stub: 24, big: 4.16 },
  { name: 'Blue pencil', L: 52, u0: 0, R: (u, a) => hex(a), hex: true, rl: 1.5, hole: 4, line: '#2257b8', w: [.7, 2.9], wear: 700, curl: ['#1f55ad', '#e8c08c', '#4a77c8'], stub: 24, big: 4.16 },
  { name: 'Green crayon', L: 78, u0: 2, R: () => 4.7, rl: 0, hole: 6, line: '#3a9a4b', w: [1.4, 4.4], wear: 600, curl: ['#46a857', '#46a857', '#3a944b'], stub: 44, big: 4.7 },
  { name: 'Chopstick', L: 104, u0: 0, R: u => 4 - 1.2 * u / 104, rl: 0, hole: 3, line: '#6b3a1c', w: [.8, 2.4], wear: 420, curl: ['#6d1716', '#ead09a', '#e0c084'], stub: 70, big: 2.9 },
  { name: 'Carrot', L: 104, u0: 0, R: carrot, rl: 1.9, hole: 0, line: '#ef7d1a', w: [1.6, 5.4], wear: 480, curl: ['#f07a1c', '#f58b2a', '#f7a94a'], stub: 66, big: 5.9 },
];
const SEQ = [[0], [1, 2], [3], [4], [5]];      // порядок под кнопкой Next; у двуцветного карандаша два конца
export const ITEMS = SEQ.map((k, i) => ({ kinds: k, name: ['Yellow pencil', 'Two-color pencil', 'Green crayon', 'Chopstick', 'Carrot'][i] }));

/* ---------- краски ---------- */
const body = (bg, draw) => texture(1024, 384, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); for (let i = 1; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, i * h / 6 - 2, w, 4); } draw?.(g, w, h); }, { repeat: false });
const text = (g, s, x, y, font, color) => { g.font = font; g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
const grain = (base, dark, n = 500) => texture(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.globalAlpha = .06 + rnd() * .2; g.fillStyle = rnd() < .75 ? dark : '#fff2d8'; g.fillRect(rnd() * w, rnd() * h, 20 + rnd() * 90, 1 + rnd() * 1.4); } g.globalAlpha = 1; });
export function stuffLooks(M) {
  const gloss = map => matcap('porcelain', { map, tint: [1.04, 1.04, 1.02], shade: [.62, .6, .62] }), px = 1024 / 104;
  Object.assign(M, {
    shell0: gloss(body('#f2b21d', (g, w, h) => { for (const [k, s] of [[1, 'SPARE PARTS  HB 2'], [3, 'SHARPEN ME'], [5, 'HB 2']]) text(g, s, 26 * px, (k + .5) * h / 6 + 2, `800 40px ${FACE}`, '#1d4a35'); g.fillStyle = '#1d4a35'; g.fillRect(20 * px, 0, 2.2 * px, h); })),
    shell1: gloss(body('#c4202a', (g, w, h) => text(g, 'RED END', 14 * px * 2, 1.5 * h / 6, `800 38px ${FACE}`, '#f6dca0'))), shell2: gloss(body('#1f55b4', (g, w, h) => { text(g, 'BLUE END', 14 * px * 2, 1.5 * h / 6, `800 38px ${FACE}`, '#f6dca0'); text(g, 'BLUE END', 14 * px * 2, 4.5 * h / 6, `800 38px ${FACE}`, '#f6dca0'); })),
    shell3: matcap('porcelain', { map: body('#3f9a50', (g, w, h) => { g.fillStyle = '#17351d'; for (const x of [70, 86, 900, 916]) g.fillRect(x, 0, 7, h); g.save(); g.fillStyle = '#17351d'; for (let k = 0; k < 2; k++) { const y = 96 + k * 192; g.beginPath(); g.ellipse(480, y, 270, 62, 0, 0, TAU); g.fill(); text(g, 'GRASS GREEN', 268, y + 3, `800 62px ${FACE}`, '#9fdca6'); } g.restore(); }), tint: [1, 1, 1], shade: [.62, .6, .62] }),
    shell4: gloss(body('#5d1213', (g, w, h) => { g.fillStyle = '#d9aa4c'; for (const x of [60, 82, 150]) g.fillRect(x, 0, x === 82 ? 40 : 7, h); g.fillStyle = '#e9cf9c'; g.fillRect(700, 0, 400, h); g.fillStyle = '#d9aa4c'; g.fillRect(690, 0, 10, h); })),
    shell5: matcap('porcelain', { map: texture(512, 256, (g, w, h) => { g.fillStyle = '#ee7a1e'; g.fillRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, 70, 0); q.addColorStop(0, '#8f7a28'); q.addColorStop(1, 'rgba(238,122,30,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = rnd() ** .8 * w, y = rnd() * h, l = 14 + rnd() * 60; g.fillStyle = rnd() < .6 ? 'rgba(150,62,8,.34)' : 'rgba(255,190,110,.3)'; g.fillRect(x, y, 1.5 + rnd() * 2, l); } }, { repeat: true }), vertexColors: true, tint: [1.02, 1, .98], shade: [.6, .5, .46] }),
    cut0: matcap('porcelain', { map: grain('#e2b27c', '#a06a38'), tint: [1, 1, 1], shade: [.62, .58, .56] }), cut3: matcap('porcelain', { color: 0x44a655, shade: [.62, .6, .62] }), cut4: matcap('porcelain', { map: grain('#ecd6a4', '#b8924f'), shade: [.62, .58, .56] }), cut5: matcap('porcelain', { map: grain('#f58a26', '#d9650e', 200), shade: [.62, .52, .48] }),
    lead0: matcap('oxide', { tint: [1.02, 1, 1], shade: [.6, .6, .62] }), lead1: matcap('porcelain', { color: 0xc8262b, shade: [.6, .56, .56] }), lead2: matcap('porcelain', { color: 0x2257b8, shade: [.56, .56, .62] }), lead5: matcap('porcelain', { color: 0xf9b04a, shade: [.62, .54, .5] }),
    rubP: matcap('porcelain', { color: 0xe58a80, shade: [.62, .56, .58] }), ferP: matcap('gilt', { grain: [.05, .02, 40], tint: [1.12, 1, .78], shade: [.56, .5, .42] }), leafP: paint(0x3f8a34, { side: T.DoubleSide }), stemP: paint(0x6ea04a),
    curlP: matcap('porcelain', { vertexColors: true, side: T.DoubleSide, shade: [.6, .56, .54] }), dustP: matcap('oxide', { tint: [.9, .9, .94], shade: [.6, .6, .62] }), waxP: matcap('porcelain', { color: 0x3f9a50, shade: [.62, .6, .62] }),
  });
}

/* ---------- заготовка, срезанная конусом ----------
   A — где была бы вершина конуса, F — где на деле кончается остриё; всё в миллиметрах от заднего торца */
const N = 48, FLAT = [0, .2, .4, .6, .8, 1];
export class Stick {
  constructor(kind, M, K) {
    this.kind = kind; this.k = KINDS[kind]; this.K = K; const k = this.k, g = this.g = new T.Group(), cols = this.cols = [];
    if (k.hex) for (let f = 0; f < 6; f++) for (let i = 0; i <= 8; i++) cols.push({ a: (f + i / 8 + (i === 8 ? -1e-6 : 0)) * TAU / 6, n: (f + .5) * TAU / 6 }); else for (let i = 0; i <= N; i++) cols.push({ a: i / N * TAU, n: i / N * TAU });
    this.rows = k.hex ? 2 : kind === 5 ? 46 : 6; const mk = (rows, mat, colors) => { const n = cols.length, geo = new T.BufferGeometry(), ix = []; for (const [q, w] of [['position', 3], ['normal', 3], ['uv', 2], ...(colors ? [['color', 3]] : [])]) geo.setAttribute(q, new T.BufferAttribute(new Float32Array(rows * n * w), w)); for (let j = 0; j < rows - 1; j++) for (let i = 0; i < n - 1; i++) { const p = j * n + i; ix.push(p, p + 1, p + n, p + 1, p + n + 1, p + n); } geo.setIndex(ix); geo.boundingSphere = new T.Sphere(V(k.L / 2 * K, 0, 0), k.L * .7 * K); const m = new T.Mesh(geo, M[mat]); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; };
    this.shell = mk(this.rows, 'shell' + kind, kind === 5); this.wood = mk(4, M['cut' + kind] ? 'cut' + kind : 'cut0'); if (k.rl) this.lead = mk(8, M['lead' + kind] ? 'lead' + kind : 'lead0');
    const b = new Build(K), X = 'x'; let has = true;
    if (kind === 0) b.add(lathe([[0, 0], [2.9, 0], [3.6, .5], [3.75, 1.4], [3.75, 9], [0, 9]], X, 32), 'rubP').add(lathe([[3.9, 8], [4.05, 8.2], [4.05, 9.4], [3.8, 9.8], [4.2, 10.4], [4.2, 11.2], [3.8, 11.7], [4.2, 12.2], [4.2, 13], [3.8, 13.5], [4.2, 14], [4.2, 14.8], [3.85, 15.3], [4.05, 16], [4.05, 19.6], [4.2, 20], [4.15, 20.4], [3.4, 20.5]], X, 40), 'ferP');
    else if (kind === 3) b.add(lathe([[0, 0], [4, 0], [4.5, .5], [4.5, 2.4], [0, 2.4]], X, 36), 'waxP'); else if (kind === 4) b.add(lathe([[0, -.6], [2.6, -.5], [3.6, 0], [3.9, 1], [0, 1]], X, 36), 'ferP');
    else if (kind === 5) { b.add(cyl(3.6, 4.6, 3, X, 20), 'stemP', [.2, 0, 0]); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, s = .5 + (i % 3) * .3, end = [-22 - (i % 2) * 7, Math.cos(a) * 7 * s, Math.sin(a) * 7 * s], mid = [-9, Math.cos(a) * 3.4 * s, Math.sin(a) * 3.4 * s]; b.add(tubePath([[0, Math.cos(a) * 1.6, Math.sin(a) * 1.6], mid, end], .75, 14, 6), 'stemP'); for (let j = 0; j < 5; j++) for (const d of [-1, 1]) { const t = .36 + j * .15, x = mix(-3, end[0], t), y = mix(0, end[1], t), z = mix(0, end[2], t), l = 5.4 - j * .7; b.add(leaf(l), 'leafP', [x, y, z], [a + d * 1.1, 0, PI - d * .75]); } } } else has = false;
    if (has) { const o = b.done(M); g.add(o); this.tail = o; } this.bitten = false; this.set(k.L + k.big / TAN, k.L, 0, true);
  }
  set(A, F, dome = 0, force) {
    if (!force && A === this.A && F === this.F && dome === this.dome && this.was === this.bitten) return; Object.assign(this, { A, F, dome, was: this.bitten }); const { k, K, cols } = this, n = cols.length, sn = Math.sin(TILT), cs = Math.cos(TILT), R = (u, a) => k.R(u, a, this.bitten), cone = u => Math.max(0, (A - u) * TAN), tip = cone(F);
    const put = (m, j, i, u, r, nx, nr, c, uv) => { const q = j * n + i, P = m.geometry.attributes, a = c.a, b = c.n; P.position.setXYZ(q, u * K, Math.cos(a) * r * K, Math.sin(a) * r * K); P.normal.setXYZ(q, nx, Math.cos(b) * nr, Math.sin(b) * nr); P.uv.setXY(q, uv ? uv[0] : u / 26, uv ? uv[1] : a / TAU * 1.6); };
    cols.forEach((c, i) => {
      let b = F; if (cone(F) < R(F, c.a)) { b = Math.min(F, A - R(F, c.a) / TAN); for (let q = 0; q < (k.hex ? 0 : 5); q++) b = Math.min(F, A - R(b, c.a) / TAN); } b = Math.max(k.u0 + .1, b);
      for (let j = 0; j < this.rows; j++) { const u = mix(k.u0, b, j / (this.rows - 1)), r = R(u, c.a), s = k.hex ? 0 : (R(u + .4, c.a) - R(Math.max(0, u - .4), c.a)) / .8, l = Math.hypot(1, s), raw = this.bitten && this.kind === 5 && Math.cos(c.a) > 0 && bite(u, c.a, carrot(u, c.a)) > .05; put(this.shell, j, i, u, r, -s / l, 1 / l, raw ? { a: c.a, n: Math.atan2(Math.sin(c.a), Math.cos(c.a)) * .3 } : c, [u / k.L * (k.L / 104) * (this.kind === 1 || this.kind === 2 ? 2 : this.kind === 3 ? 104 / 78 : 1), 1 - c.a / TAU]); if (this.kind === 5) this.shell.geometry.attributes.color.setXYZ(j * n + i, raw ? 1.12 : 1, raw ? 1.8 : 1, raw ? 7 : 1); }
      const ul = clamp(A - k.rl / TAN, b, F), rF = Math.min(R(F, c.a), tip), rf = Math.min(k.rl, rF), cu = c.a / TAU;
      put(this.wood, 0, i, b, Math.min(R(b, c.a), cone(b) || 9), sn, cs, { a: c.a, n: c.a }, [b / 26, cu]); put(this.wood, 1, i, ul, k.rl && ul < F ? k.rl : Math.min(cone(ul), R(ul, c.a)), sn, cs, { a: c.a, n: c.a }, [ul / 26, cu]); const bare = k.rl && ul < F - 1e-6, uc = bare ? ul : F;      // грифель вышел из дерева: торца у дерева больше нет
      put(this.wood, 2, i, uc, bare ? k.rl : rF, 1, 0, c, [cu, .3]); put(this.wood, 3, i, uc, bare ? k.rl : k.rl ? rf : 0, 1, 0, c, [cu, .3 + rF / 26]);
      if (this.lead) { put(this.lead, 0, i, ul, ul < F ? k.rl : rf, sn, cs, { a: c.a, n: c.a }); put(this.lead, 1, i, F, rf, sn, cs, { a: c.a, n: c.a }); FLAT.forEach((f, j) => { const r = rf * (1 - f), d = dome * rf * .5; put(this.lead, 2 + j, i, F + d * (1 - (1 - f) ** 2), r, 1, dome * (1 - f) * .9, { a: c.a, n: c.a }); }); }
    });
    for (const m of [this.shell, this.wood, this.lead]) if (m) for (const q of ['position', 'normal', 'uv', 'color']) if (m.geometry.attributes[q]) m.geometry.attributes[q].needsUpdate = true;
  }
}
function leaf(l) { const g = new T.BufferGeometry(), w = l * .3; g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, l * .45, 0, w, l * .4, .5, 0, l * .45, 0, -w, l, 0, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 4, 0, 2, 3, 2, 4, 3]); g.computeVertexNormals(); return g; }

/* ---------- стружка ----------
   Завиток: веер из дерева, по краю волна краски — след граней карандаша */
export const CURLS = 110, DUST = 90;
function curlGeo([edge, wood, core], wavy) {
  const P = [], C = [], ix = [], n = 26, turns = 1.35, col = [core, wood, wood, edge, edge].map(c => new T.Color(c)), rows = [.16, .3, .82, .82, 1];
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * TAU, big = 5.6 * (.72 + .28 * t) * (1 - .55 * (2 * t - 1) ** 8), w = wavy ? 1 - .1 * Math.abs(Math.sin(a * 3)) : 1; rows.forEach((f, j) => { const r = big * f * (j > 1 ? w : 1), up = (1 - f) * 3.1 + t * 2.2; P.push(Math.cos(a) * r, up - 2.4, Math.sin(a) * r); C.push(col[j].r, col[j].g, col[j].b); }); }
  const m = rows.length; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { if (j === 2) continue; const q = i * m + j; ix.push(q, q + m, q + 1, q + 1, q + m, q + m + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function crumb(r) { const v = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map(p => p.map(x => x * r * .58)), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([[2, 1, 0], [0, 3, 2], [1, 3, 0], [2, 3, 1]].flatMap(f => f.flatMap(i => v[i])), 3)); g.computeVertexNormals(); return g; }
export function makeCurls(M, K) {
  const g = new T.Group(); g.userData.noGhost = g.userData.noBox = true; const inst = (geo, mat, n) => { geo.scale(K, K, K); const m = new T.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.userData.noGhost = m.userData.noBox = true; g.add(m); return m; };
  const list = KINDS.map((k, i) => inst(curlGeo(k.curl, k.hex), M.curlP, CURLS)), dust = inst(crumb(.62), M.dustP, DUST); return { g, list, dust };
}

/* ---------- карточка ---------- */
export const CARD = { w: 128, d: 92, px: 9 };
export function makeCard(K) {
  const W = CARD.w * CARD.px, H = CARD.d * CARD.px, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const blank = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, W, H); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(120,96,60,${.02 + rnd() * .05})`; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 5, 1); } g.strokeStyle = 'rgba(84,120,170,.2)'; g.lineWidth = 1.4; for (let y = 126; y < H - 60; y += 63) { g.beginPath(); g.moveTo(40, y); g.lineTo(W - 40, y); g.stroke(); } g.fillStyle = 'rgba(70,78,96,.66)'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `700 27px ${FACE}`; g.fillText('POINT TEST CARD', 44, 58); g.textAlign = 'right'; g.font = `500 23px ${FACE}`; g.fillText('Draw anything. It is not graded.', W - 44, 58);
    g.fillStyle = 'rgba(70,60,40,.18)'; g.beginPath(); g.moveTo(W - 104, H); g.lineTo(W, H - 104); g.lineTo(W, H); g.fill(); g.fillStyle = '#e9e2cf'; g.beginPath(); g.moveTo(W - 98, H); g.lineTo(W, H - 98); g.lineTo(W - 76, H - 76); g.closePath(); g.fill(); g.strokeStyle = 'rgba(90,80,60,.5)'; g.lineWidth = 2; g.stroke(); map.needsUpdate = true; }; blank();
  const grains = {}, pattern = (color, k) => grains[color + k] ||= (() => { const q = document.createElement('canvas'); q.width = q.height = 128; const h = q.getContext('2d'), d = h.createImageData(128, 128), [r, a, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)); for (let i = 0; i < 128 * 128; i++) { const v = rnd(), t = v > k ? .28 + .3 * rnd() : .82 + .18 * rnd(); d.data.set([...[r, a, b].map(q => 255 + (q - 255) * t), 255], i * 4); } h.putImageData(d, 0, 0); return g.createPattern(q, 'repeat'); })();
  const geo = new T.BoxGeometry(CARD.w * K, .5 * K, CARD.d * K), uv = geo.attributes.uv; for (let i = 0; i < 24; i++) if (i < 8 || i > 11) uv.setXY(i, .5, .99);      // рисунок только сверху, кромки берут чистую бумагу
  const mesh = new T.Mesh(geo, matcap('porcelain', { map, tint: [1.04, 1.04, 1.04], shade: [.7, .7, .74] })); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.noGhost = mesh.userData.noBox = true; mesh.visible = false;
  return { mesh, blank, dirty: 0, dot(x, y, r, color, a = 1) { g.globalAlpha = a; g.fillStyle = color; g.beginPath(); g.arc(x * CARD.px, y * CARD.px, r * CARD.px, 0, TAU); g.fill(); g.globalAlpha = 1; map.needsUpdate = true; },
    line(x0, y0, x1, y1, w, color, soft) {      // «темнее» вместо прозрачности: стыки отрезков не темнят дважды
      g.globalAlpha = 1; g.globalCompositeOperation = 'darken'; g.strokeStyle = pattern(color, soft); g.lineCap = g.lineJoin = 'round'; g.lineWidth = w * CARD.px; g.beginPath(); g.moveTo(x0 * CARD.px, y0 * CARD.px); g.lineTo(x1 * CARD.px, y1 * CARD.px); g.stroke(); g.globalCompositeOperation = 'source-over'; map.needsUpdate = true; } };
}
