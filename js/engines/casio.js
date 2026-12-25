// Электронные часы F-91W, модуль 593. Миллиметры: X вправо, Y к двенадцати часам, Z к зрителю, ноль в середине корпуса.
// Модуль собирают под корпусом, задней стороной к игроку, потом он целиком уходит в корпус. Ремешок — лента, которая гнётся по кривой.
import * as T from '../../vendor/three.js';
import { cyl, lathe, ext, tube, box, brick, rounded, poly, hole, tubePath, spring, inside, click, Build, plain } from '../kit.js';
import { caps, loadCaps, matcap, paint, inked, texture } from '../materials.js';
import { draw, W as LW, H as LH, S as LS } from './lcd.js';

const PI = Math.PI, TAU = PI * 2, K = .1, V = (x, y, z) => new T.Vector3(x, y, z), XX = V(1, 0, 0), ZZ = V(0, 0, 1);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, at = (x, y, z) => [x * K, y * K, z * K];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);
const FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif', NAME = plain ? 'DIGITAL' : 'CASIO', MODEL = plain ? 'QUARTZ' : 'F-91W';

/* ---------- формы ---------- */
// восьмиугольник: прямоугольник со срезанными углами, углы скруглены
function oct(w, h, c, r = 1.2, x0 = 0, y0 = 0, n = 5) {
  const a = w / 2, b = h / 2, q = [[a, b - c], [a - c, b], [c - a, b], [-a, b - c], [-a, c - b], [c - a, -b], [a - c, -b], [a, c - b]], p = [];
  q.forEach((v, i) => { const u = q[(i + 7) % 8], t = q[(i + 1) % 8], cut = o => { const l = Math.hypot(o[0] - v[0], o[1] - v[1]) || 1, k = Math.min(r, l * .48) / l; return [v[0] + (o[0] - v[0]) * k, v[1] + (o[1] - v[1]) * k]; }, s = cut(u), e = cut(t); for (let j = 0; j <= n; j++) { const k = j / n, m = 1 - k; p.push([m * m * s[0] + 2 * m * k * v[0] + k * k * e[0] + x0, m * m * s[1] + 2 * m * k * v[1] + k * k * e[1] + y0]); } });
  return p;
}
const dot = (z, x = 0, y = 0) => [oct(0, 0, 0, 0).map(() => [x, y]), z];
// тело из сечений [контур, z]; ring — сечения замкнуты в кольцо, между первым и последним тоже стенка
function loft(rings, ring, crease = .5) {
  const p = [], n = rings[0][0].length, v = (i, j) => [...rings[i][0][j % n], rings[i][1]], tri = (a, b, c) => { const d = (u, w) => Math.hypot(u[0] - w[0], u[1] - w[1], u[2] - w[2]); if (d(a, b) > 1e-5 && d(b, c) > 1e-5 && d(a, c) > 1e-5) p.push(...a, ...b, ...c); };
  for (let i = 0; i < rings.length - (ring ? 0 : 1); i++) { const k = (i + 1) % rings.length; for (let j = 0; j < n; j++) { const a = v(i, j), b = v(i, j + 1), c = v(k, j + 1), d = v(k, j); tri(a, b, c); tri(a, c, d); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const q = T.toCreasedNormals(g, crease); q.userData.along = 'x'; return q;
}
const shape = pts => poly(pts), path = (x0, y0, x1, y1, r) => rounded(x0, y0, x1, y1, r, T.Path), holed = (s, ...h) => { s.holes.push(...h); return s; };
const stick = (M, w, h, mat, x, y, z, back) => { const o = new T.Mesh(new T.PlaneGeometry(w * K, h * K), M[mat]); o.position.set(x * K, y * K, z * K); if (back) o.rotation.y = PI; o.userData.noGhost = o.userData.ink = true; o.receiveShadow = true; return o; };

/* ---------- ремешок ---------- */
// Половина ремешка идёт по кривой в плоскости YZ. b = 1 — застёгнут, 0 — свободно свисает: та же лента, но разогнутая
class Path {
  constructor(pts, open, lift) {
    const c = new T.CatmullRomCurve3(pts.map(([y, z]) => V(0, y, z)), false, 'centripetal'), n = this.n = 220, p = c.getSpacedPoints(n); this.d = c.getLength() / n; this.y0 = pts[0][0]; this.z0 = pts[0][1]; this.open = open; this.lift = lift; this.th = [];
    for (let i = 0; i < n; i++) { let a = Math.atan2(p[i + 1].z - p[i].z, p[i + 1].y - p[i].y); if (i) a = this.th[i - 1] + Math.atan2(Math.sin(a - this.th[i - 1]), Math.cos(a - this.th[i - 1])); this.th.push(a); } this.Y = new Float32Array(n + 1); this.Z = new Float32Array(n + 1); this.A = new Float32Array(n + 1);
  }
  set(b) { if (b === this.b) return false; this.b = b; const t = this.th, f = this.open + (1 - this.open) * b; let y = this.y0, z = this.z0; for (let i = 0; i <= this.n; i++) { const a = t[0] + this.lift * (1 - b) + (t[Math.min(i, this.n - 1)] - t[0]) * f; this.Y[i] = y; this.Z[i] = z; this.A[i] = a; y += Math.cos(a) * this.d; z += Math.sin(a) * this.d; } return true; }
  at(s) { const u = s / this.d, i = clamp(Math.floor(u), 0, this.n - 1), k = u - i, a = this.A[i] + (this.A[i + 1] - this.A[i]) * clamp(k, 0, 1); return [this.Y[i] + (k < 0 || k > 1 ? Math.cos(a) * this.d * k : (this.Y[i + 1] - this.Y[i]) * k), this.Z[i] + (k < 0 || k > 1 ? Math.sin(a) * this.d * k : (this.Z[i + 1] - this.Z[i]) * k), a]; }
}
const BAR = [18.5, -1.9], LS1 = 64, LS2 = 104, HOLES = [58, 63.5, 69, 74.5, 80, 85.5, 91];
const SHORT = new Path([BAR, [23.6, -6.2], [27.2, -14], [27.8, -24], [24.4, -35], [16.5, -44], [6, -48.6], [-6, -49.6], [-14, -47.4]], .66, .16), LONG = new Path([BAR, [23.6, -6.2], [27.2, -14], [27.8, -24], [24.6, -35], [16.2, -44.4], [5, -49.9], [-2, -51.7], [-10, -50.7], [-18.4, -46.3], [-26.9, -36.4], [-30.6, -24.5], [-31, -16]], .62, .16);
SHORT.set(0); LONG.set(0);
// плоская развёртка ленты: x поперёк, s вдоль, t — толщина; по ней потом считается изгиб
function ribbon(L, tip, holes) {
  const G = 2.2, half = s => { let w = s < 4 ? 8.8 : s < 7 ? mix(8.8, 10.9, ease((s - 4) / 3)) : s < 34 ? mix(10.9, 8.5, ease((s - 9) / 25)) : mix(8.5, 7.9, (s - 34) / (L - 34)); if (tip && s > L - 9) w *= Math.sqrt(Math.max(.05, 1 - ((s - L + 9) / 9.3) ** 2)); return w; };
  const thick = s => { let t = s < 0 ? Math.sqrt(Math.max(.02, 2.9 - s * s)) : mix(1.7, 1.15, ease(s / 16)); if (!tip && s > L - 4) t = s > L ? Math.sqrt(Math.max(.02, 2.9 - (s - L) ** 2)) : mix(1.15, 1.7, ease((s - L + 4) / 4)); if (tip && s > L - 1.4) t *= Math.sqrt(Math.max(.1, 1 - ((s - L + 1.4) / 1.5) ** 2)); return t; };
  const rib = s => [9, 11.4, 13.8].some(q => Math.abs(s - q) < .45) ? .42 : 0, rows = new Set([-1.7, -1.6, -1.35, -.9, -.4, 0]); for (let s = 0; s <= L; s += 2) rows.add(s); for (const q of [9, 11.4, 13.8]) for (const e of [-.62, -.44, .44, .62]) rows.add(q + e); for (const h of holes) for (let i = -2; i <= 2; i++) rows.add(h + i * 1.1); if (tip) for (const e of [8, 7, 5, 4, 3, 2, 1.4, .9, .5, .2, 0]) rows.add(L - e); else for (const e of [.4, .9, 1.35, 1.6, 1.7]) rows.add(L + e);
  const R = [...rows].sort((a, b) => a - b).filter((s, i, a) => !i || s - a[i - 1] > .07), cut = s => holes.some(h => s > h - 2.21 && s < h + 2.1);
  const sect = s => { const w = half(s), t = thick(s), q = Math.min(1, w / 7.6), r = Math.min(t * .6, .5), d = rib(s), g = Math.min(.38, t * .4) * (s < 4 || s > L - (tip ? 10 : 5) ? 0 : 1), top = [[-w, t - r * 1.7], [-w + .14, t - r * .7], [-w + .5, t - r * .15], [-w + 1.1, t], [-w + 2.2 * q, t], [-w + 2.45 * q, t - g], [-w + 2.85 * q, t - g], [-w + 3.1 * q, t], [-w + 3.5 * q, t - d], [-G * q, t - d], [-G / 2 * q, t - d], [0, t - d]], bot = [[-G / 2 * q, -t], [-G * q, -t], [-w + 1.1, -t], [-w + .5, -t + r * .15], [-w + .14, -t + r * .7]], m = l => l.map(([x, z]) => [-x, z]).reverse(); return [...top, ...m(top.slice(0, -1)), ...m(bot), [0, -t], ...bot]; };
  const S = R.map(sect), n = S[0].length, p = [], v = (i, j) => [S[i][j % n][0], R[i], S[i][j % n][1]], tri = (...a) => a.forEach(q => p.push(...q)), C = [9, 10, 11, 12], D = [26, 27, 28, 29];      // C и D — середина сверху и снизу, где пробиты дырки
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { if (cut(R[i]) && (C.includes(j) || D.includes(j))) continue; const a = v(i, j), b = v(i, j + 1), c = v(i + 1, j + 1), d = v(i + 1, j); tri(a, b, c, a, c, d); }
  for (const i of [0, R.length - 1]) for (let j = 1; j < n - 1; j++) i ? tri(v(i, 0), v(i, j), v(i, j + 1)) : tri(v(i, 0), v(i, j + 1), v(i, j));
  for (const h of holes) { const t = thick(h), q = [-2, -1, 0, 1, 2], e = [...q.map(i => [i, -2]), ...q.slice(1).map(i => [2, i]), ...q.slice(0, -1).reverse().map(i => [i, 2]), ...q.slice(1, -1).reverse().map(i => [-2, i])].map(([i, j]) => { const a = Math.atan2(j, i); return [[i * 1.1, h + j * 1.1], [Math.cos(a) * 1.5, h + Math.sin(a) * 1.3]]; });
    e.forEach(([o, k], i) => { const [o2, k2] = e[(i + 1) % e.length], P = (a, z) => [a[0], a[1], z]; tri(P(o, t), P(o2, t), P(k2, t), P(o, t), P(k2, t), P(k, t)); tri(P(o2, -t), P(o, -t), P(k, -t), P(o2, -t), P(k, -t), P(k2, -t)); tri(P(k, t), P(k2, t), P(k2, -t), P(k, t), P(k2, -t), P(k, -t)); }); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return T.toCreasedNormals(g, .7);
}
// лента целиком: сетка и пересчёт изгиба; side = −1 — нижняя половина, та же, повёрнутая вокруг Z
function band(M, way, L, tip, holes, side) {
  const g = ribbon(L, tip, holes), P = g.attributes.position, N = g.attributes.normal, p0 = P.array.slice(), n0 = N.array.slice(), o = new T.Mesh(g, M.strapD); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; let was = null;
  o.userData.bend = () => { if (was === way.b) return; was = way.b; let s0 = NaN, y, z, c, s; for (let i = 0; i < P.count; i++) { const j = i * 3, q = p0[j + 1]; if (q !== s0) { s0 = q; const a = way.at(q); y = a[0]; z = a[1]; c = Math.cos(a[2]); s = Math.sin(a[2]); } const t = p0[j + 2]; P.array[j] = side * p0[j] * K; P.array[j + 1] = side * (y - s * t) * K; P.array[j + 2] = (z + c * t) * K; N.array[j] = side * n0[j]; N.array[j + 1] = side * (c * n0[j + 1] - s * n0[j + 2]); N.array[j + 2] = s * n0[j + 1] + c * n0[j + 2]; } P.needsUpdate = N.needsUpdate = true; };
  o.userData.bend(); return o;
}

/* ---------- краски ---------- */
const PX = 36, print = () => texture(28.4 * PX, 25.4 * PX, (g, w, h) => {
  g.translate(w / 2, h / 2); g.scale(PX, PX); const o = (a, b, c, f, x = 0, y = 0) => { g.beginPath(); oct(a, b, c, f, x, y).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); }, t = (s, x, y, size, col, al = 'left', font = '700', sp = 0) => { g.font = `${font} ${size}px ${FACE}`; g.fillStyle = col; g.textAlign = al; g.letterSpacing = `${sp}px`; g.fillText(s, x, y); g.letterSpacing = '0px'; };
  g.textBaseline = 'middle'; o(28.4, 25.4, 5, 1); g.fillStyle = '#0b0c0f'; g.fill(); g.strokeStyle = '#49a0e2'; g.lineWidth = .42; o(26.2, 23.2, 3.7, 1); g.stroke();
  t(NAME, -10.1, -8.8, 2.55, '#f3f4f6', 'left', '900', .12); t(MODEL, 10.2, -8.8, 2.05, '#a9d6f7', 'right', '700', .06);
  t('LIGHT', -9.5, -6.85, 1.12, '#dfe3e8'); t('ALARM CHRONOGRAPH', 10.4, -6.85, 1.12, '#e9c765', 'right', '700', .05); t('MODE', -9.5, 6.75, 1.12, '#dfe3e8'); t('ALARM ON·OFF/24HR', 9.5, 6.75, 1.12, '#dfe3e8', 'right');
  g.fillStyle = '#e8463c'; for (const [x, y, s] of [[-10.5, -6.85, 1], [-10.5, 6.75, 1], [10.5, 6.75, -1]]) { g.beginPath(); g.moveTo(x - .3 * s, y); g.lineTo(x + .5 * s, y - .5); g.lineTo(x + .5 * s, y + .5); g.fill(); }
  t('WATER', -2.7, 9, 1.85, '#e8463c', 'right', 'italic 800', .1); t('RESIST', 2.7, 9, 1.85, '#e8463c', 'left', 'italic 800', .1); g.strokeStyle = '#49a0e2'; g.lineWidth = .24; g.beginPath(); g.roundRect(-1.85, 7.87, 3.7, 2.2, .55); g.stroke(); t('WR', 0, 9.02, 1.6, '#f3f4f6', 'center', 'italic 900');
  g.strokeStyle = '#2b3138'; g.lineWidth = .3; g.beginPath(); g.roundRect(-10.95, -5.95, 21.9, 11.9, .7); g.stroke(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.roundRect(-10.65, -5.65, 21.3, 11.3, .5); g.fill();
}, { repeat: false });
const back = () => texture(28.4 * 12, 25.4 * 12, (g, w, h) => { g.translate(w / 2, h / 2); g.scale(12, 12); g.beginPath(); oct(28.4, 25.4, 5, 1).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.fill(); g.globalCompositeOperation = 'destination-out'; g.fillRect(-10.65, -5.65, 21.3, 11.3); }, { repeat: false });
const glass = () => texture(432, 232, (g, w, h) => { const c = g.createLinearGradient(0, 0, w * .3, h); c.addColorStop(0, '#b4bfa8'); c.addColorStop(1, '#a3af98'); g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const q = (i * 7919) % 251 / 251; g.fillStyle = `rgba(${q < .5 ? '255,255,255' : '40,50,30'},.035)`; g.fillRect((i * 5471) % w, (i * 3631) % h, 2, 2); } }, { repeat: false });
const led = () => texture(432, 232, (g, w, h) => { g.fillStyle = 'rgba(38,120,20,.62)'; g.fillRect(0, 0, w, h); const c = g.createRadialGradient(-10, h * .4, 10, 0, h * .4, w * 1.05); c.addColorStop(0, 'rgba(214,255,140,1)'); c.addColorStop(.22, 'rgba(150,255,70,.95)'); c.addColorStop(.6, 'rgba(90,225,40,.6)'); c.addColorStop(1, 'rgba(50,160,20,.15)'); g.fillStyle = c; g.fillRect(0, 0, w, h); }, { repeat: false });
const soft = () => texture(128, 128, g => { const c = g.createRadialGradient(64, 64, 2, 64, 64, 63); c.addColorStop(0, 'rgba(255,255,255,1)'); c.addColorStop(.4, 'rgba(255,255,255,.36)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); }, { repeat: false });
const stripes = () => texture(1024, 32, (g, w, h) => { g.fillStyle = '#efc9c2'; g.fillRect(0, 0, w, h); g.fillStyle = '#33272a'; for (let x = 4; x < w; x += 12) g.fillRect(x, 0, 6, h); });
const TRACE = [[2.5, -.6], [-10.9, -2.5], [-4.5, -8.7], [8.6, -8.2]];
function looks(M) {
  if (M.resinD) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .56, .58], ...o }), ink = (w, h, d, t) => inked(w, h, d, t), basic = o => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...o }), seg = document.createElement('canvas'); seg.width = LW * LS; seg.height = LH * LS; const st = new T.CanvasTexture(seg); st.colorSpace = T.SRGBColorSpace; st.anisotropy = 8;
  Object.assign(M, {
    resinD: matcap('blackAlu', { tint: [1.45, 1.45, 1.5], shade: [.7, .7, .72] }), strapD: matcap('blackAlu', { tint: [1.3, 1.3, 1.35], shade: [.66, .66, .68] }), creamD: paint(0xe9e5da), pcbD: paint(0x1b6a45), epoxD: paint(0x131316), goldD: met('gilt', [.05, .03, 30], { tint: [1.3, 1.08, .76] }), steelD: met('satin', [.1, .05, 34], { tint: [1.12, 1.12, 1.14] }), coverD: met('satin', [.13, .07, 30], { tint: [1.14, 1.14, 1.16] }), polish: met('polish', [.05, .03, 30], { tint: [.9, .9, .93] }), shineD: met('polish', [.04, .02, 30], { tint: [1.2, 1.2, 1.22] }), cellD: met('rhodium', [.08, .04, 34], { tint: [1.14, 1.14, 1.15] }), copD: met('gilt', [.05, .03, 30], { tint: [1.25, .8, .56] }),
    gasketD: matcap('porcelain', { tint: [.62, .66, .7], shade: [.6, .6, .62] }), plateD: matcap('porcelain', { tint: [.98, .97, .94], shade: [.7, .7, .72] }), tanD: paint(0xb98a52), edgeD: matcap('porcelain', { tint: [.62, .74, .66], shade: [.7, .7, .7] }), filmD: met('satin', [.05, .02, 30], { tint: [.86, .9, .86] }), seeD: matcap('ground', { glass: true, color: 0xd8ebe2, transparent: true, opacity: .2, depthWrite: false }), crysD: matcap('polish', { glass: true, color: 0xeaf2f8, transparent: true, opacity: .1, depthWrite: false }),
    bulbD: matcap('ground', { glass: true, color: 0xa9e08a, transparent: true, opacity: .75, depthWrite: false }), zebD: matcap('porcelain', { map: stripes(), shade: [.7, .7, .7] }), printD: matcap('porcelain', { map: print(), transparent: true, shade: [.8, .8, .8], tint: [1.12, 1.12, 1.12] }), blackD: matcap('porcelain', { map: back(), transparent: true, shade: [.7, .7, .7] }),
    lcdD: matcap('porcelain', { map: glass(), tint: [1.02, 1.02, 1.02], shade: [.86, .86, .86] }), segD: basic({ map: st }), segS: basic({ map: st, opacity: .26 }), ledD: basic({ map: led(), opacity: 0 }), haloD: basic({ map: soft(), color: 0x7dff48, blending: T.AdditiveBlending, opacity: 0 }),
    padD: ink(1024, 48, (g, w, h) => { for (let x = 4; x < w; x += 14) g.fillRect(x, 4, 7, h - 8); }, [1.1, .9, .6]), trD: ink(1008, 888, (g, w, h) => { g.translate(w / 2, h / 2); g.scale(-40, -40); g.lineCap = g.lineJoin = 'round'; const line = (d, ...p) => { g.lineWidth = d; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.stroke(); }; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, c = Math.cos(a), s = Math.sin(a), x = 2.5 + c * 4, y = -.6 + s * 4, X = 2.5 + c * (5.4 + i % 3 * .5), Y = -.6 + s * (5.4 + i % 3 * .5); line(.2, [x, y], [X, Y], [clamp(X + Math.sign(c) * (1.4 + i % 4 * .7), -11.6, 11.6), Y + Math.sign(s) * .9]); }
      for (const x of [-8, -3, 2, 6.8]) line(.24, [x, 9.6], [x + 1.6, 8.2], [x + 3.4, 8.2]); line(.3, [-11.2, 4.6], [-9.4, 4.6], [-8.2, 3.4]); line(.3, [-11.2, -.6], [-9, -.6], [-6.4, .8]); g.beginPath(); g.arc(-10.9, -2.5, 1.35, 0, 7); g.fill(); for (const [x, y] of [[-8.6, 7.6], [-8.6, -6.6], [8.8, 6.4], [9.6, -4.6], [-5.6, 6.2], [5.8, -8.4]]) { g.beginPath(); g.arc(x, y, .5, 0, 7); g.fill(); } }, [1.4, 1.12, .6]),
    backD: ink(1008, 888, (g, w, h) => { const f = (s, y, z, c = 700) => { g.font = `${c} ${z}px ${FACE}`; g.fillText(s, w / 2, y); }; g.globalAlpha = .82; f(NAME, 210, 112, 900); f(plain ? 'DIGITAL WATCH' : '593  F-91W', 330, 62); f('STAINLESS STEEL BACK', 452, 48); f('WATER RESIST', 532, 48); f('3V CR2016', 612, 48); f('1/100 SEC STOPWATCH', 692, 40); g.lineWidth = 5; g.strokeRect(w / 2 - 250, 386, 500, 1); }, [.2, .2, .22]), cellI: ink(600, 600, (g, w) => { g.globalAlpha = .7; g.font = `800 74px ${FACE}`; g.fillText('CR2016', w / 2, 150); g.font = `700 56px ${FACE}`; g.fillText('3V', w / 2 - 60, 440); g.font = `700 90px ${FACE}`; g.fillText('+', w / 2 + 60, 436); g.font = `600 30px ${FACE}`; g.fillText('LITHIUM BATTERY', w / 2, 505); }, [.32, .32, .34]),
  });
  M.segD.userData.canvas = seg;
}

/* ---------- детали ---------- */
const M0 = [0, -40, -14], BTN = [[-17.6, 7], [-17.6, -7], [17.6, -7]], BZ = -.7, CELL = [1.6, .4], COIL = [-10.9, -2.5], SCREWS = [[-11.4, 12.3], [11.4, 12.3], [-11.4, -12.3], [11.4, -12.3]], LEGS = [[-13.6, 4.8], [13.6, 4.8], [13.6, -4.8], [-13.6, -4.8]], LAMP = [-11.8, 1.4];
const lay = (g, ...l) => { for (const x of l) g.add(x); return g; }, arcs = (r0, r1, a, w) => { const s = new T.Shape(); s.absarc(0, 0, r1, a - w, a + w, false); s.absarc(0, 0, r0, a + w, a - w, true); s.closePath(); return s; };
const button = (M, side) => { const o = new T.Group(), q = B(), s = side; q.add(lathe([[0, -.2], [1.5, -.2], [1.6, 0], [1.6, 1], [1.35, 1.3], [0, 1.36]].map(([r, x]) => [r, x * 1]), 'x', 36), 'shineD', [0, 0, 0], s < 0 ? [0, 0, PI] : [0, 0, 0]).add(cyl(.72, .72, 3.8, 'x', 18), 'steelD', [-s * 1.95, 0, 0]).add(spring(1.12, 3, 5, .15), 'shineD', [s < 0 ? .25 : -3.25, 0, 0]); const b = q.done(M), c = B().add(tube(.7, 1.5, -.13, .13, 'x', 20, .05), 'goldD').done(M); c.position.x = -s * 3.5 * K; o.add(b); b.add(c); o.userData.in = b; o.userData.clip = c; o.userData.s = s; return o; };
const buttons = list => M => { const o = new T.Group(); o.userData.b = list.map(i => { const [x, y] = BTN[i], b = button(M, Math.sign(x)); b.position.set(...at(x, y, BZ)); b.userData.i = i; o.add(b); return b; }); return o; };
const pins = (o, k) => o.userData.pins.forEach((p, i) => { p.position.x = -(i ? 1 : -1) * (1 - k[i]) * .15; });
const strap = (way, L, tip, holes, side) => M => { const o = new T.Group(), b = o.userData.band = band(M, way, L, tip, holes, side); o.add(b); o.userData.pins = [-1, 1].map(s => { const p = B().add(cyl(.62, .62, 3, 'x', 16), 'shineD', [s * 8.9, side * BAR[0], BAR[1]]).done(M); o.add(p); return p; }); return o; };
// корпус пружинит на четырёх защёлках: каждый угол садится сам
const legs = (o, k) => { const z = k.map(v => (1 - v) * 1.25), m = z.reduce((a, b) => a + b) / 4, b = o.userData.in; b.position.z = -m * K; b.rotation.set((z[2] + z[3] - z[0] - z[1]) / 2 / 10.4 * -1, (z[1] + z[2] - z[0] - z[3]) / 2 / 27.2, 0); };
const GASK = oct(29.9, 26.7, 6.3, 2.4), PRESS = [[14.95, 0], [8, 13.35], [-8, 13.35], [-14.95, 0], [-8, -13.35], [8, -13.35]];
const seal = (o, k) => { const m = o.userData.ring, P = m.geometry.attributes.position, p0 = m.userData.p0 ||= P.array.slice(), w = m.userData.w ||= Array.from({ length: P.count }, (_, i) => { const q = PRESS.map(([x, y]) => 1 / (.02 + Math.hypot(p0[i * 3] / K - x, p0[i * 3 + 1] / K - y) ** 3)), s = q.reduce((a, b) => a + b); return q.map(v => v / s); }); for (let i = 0; i < P.count; i++) { let z = 0; for (let j = 0; j < 6; j++) z += (1 - k[j]) * w[i][j]; P.array[i * 3 + 2] = p0[i * 3 + 2] - z * 1.5 * K; } P.needsUpdate = true; m.geometry.computeVertexNormals(); };
const strip = (o, k) => { o.userData.in.rotation.y = -.15 * (1 - k[0]); };
const MAKE = {
  frame: M => { const o = [26.9, 23.9, 5.5], q = B().add(loft([[oct(26.3, 23.3, 5.35), -1.6], [oct(...o), -1.3], [oct(...o), 2.05], [oct(26.3, 23.3, 5.35), 2.35], [oct(24, 13.5, .6, .5), 2.35], [oct(24, 13.5, .6, .5), 1.9], [oct(25.3, 14.3, .5, .4), 1.9], [oct(25.3, 14.3, .5, .4), 0], [oct(25.5, 22.5, 5.2), 0], [oct(25.5, 22.5, 5.2), -1.6]], true), 'creamD'); for (const [x, y] of LEGS) q.add(box(.8, 1.9, .5, .15), 'creamD', [Math.sign(x) * 13.55, y, .85]); for (const [x, y] of [[-6, 9.6], [6, 9.6], [6, -9.6]]) q.add(cyl(.55, .7, 1.1, 'z', 16), 'creamD', [x, y, -.55]); return q.done(M); },
  lcd: M => { const o = B().add(brick(25, 11.6, .5), 'edgeD', [0, 0, 1.1]).add(brick(24.6, 11.2, .06), 'filmD', [0, 0, .83]).add(brick(25, 14.1, .48), 'seeD', [0, 0, 1.6]).done(M), l = [[24.9, 14, 'lcdD', 1.37], [24.9, 14, 'ledD', 1.38], [LW, LH, 'segS', 1.39], [LW, LH, 'segD', 1.82]].map(([w, h, m, z], i) => { const p = stick(M, w, h, m, 0, 0, z); p.renderOrder = i + 1; return p; }); Object.assign(o.userData, { led: l[1], map: M.segD.map, canvas: M.segD.userData.canvas }); for (const m of o.children) if (m.material === M.seeD) { m.renderOrder = 6; m.castShadow = false; } o.add(...l); for (const y of [6.45, -6.45]) { const p = stick(M, 23.6, .9, 'padD', 0, y, 1.35, true); o.add(p); } return o; },
  lamp: M => { const [x, y] = LAMP, leg = q => tubePath([[x, y + q * 1.8, .4], [x, y + q * 2.7, .35], [x, y + q * 2.9, -.05], [x, y + q * 2.9, -.95]], .13, 16, 6); return inside(B().add(lathe([[0, -1.9], [.3, -1.8], [.41, -1.5], [.41, 1.5], [.3, 1.8], [0, 1.9]], 'y', 20), 'bulbD', [x, y, .4]).add(cyl(.09, .09, 2.6, 'y', 8), 'shineD', [x, y, .4]).add(cyl(.43, .43, .5, 'y', 20), 'goldD', [x, y + 1.6, .4]).add(cyl(.43, .43, .5, 'y', 20), 'goldD', [x, y - 1.6, .4]).add(leg(1), 'shineD').add(leg(-1), 'shineD').done(M)); },
  zebra: M => { const o = new T.Group(); o.userData.z = [1, -1].map(s => { const g = B().add(brick(22.6, 1.1, 1.32), 'zebD', [0, s * 6.5, .68]).done(M), w = new T.Group(); w.add(g); w.userData.in = g; o.add(w); return w; }); return o; },
  board: M => {
    const s = holed(shape(oct(25.1, 22.1, 5.2)), path(-7.9, -9.7, -1.1, -7.7, .4), hole(LAMP[0], LAMP[1] + 2.9, .3), hole(LAMP[0], LAMP[1] - 2.9, .3), hole(-6, 9.6, .75), hole(6, 9.6, .75), hole(6, -9.6, .75)), q = B().add(ext(s, .6, .05, 12), 'pcbD', [0, 0, -.35]).add(lathe([[0, -.9], [1.6, -.84], [2.9, -.62], [3.6, -.25], [3.7, 0], [0, 0]], 'z', 40), 'epoxD', [2.5, -.6, -.62]).add(cyl(.78, .78, 5.8, 'x', 24), 'shineD', [-4.6, -8.7, -.72]).add(cyl(.6, .6, .5, 'x', 20), 'tanD', [-1.5, -8.7, -.72]);
    for (const [x, y, a, m] of [[-5.6, 3.4, 0, 'tanD'], [-5.6, 5, 0, 'tanD'], [-6.6, -4.4, 1, 'epoxD'], [8.4, 3.2, 1, 'tanD'], [9.6, .4, 1, 'epoxD'], [-2.8, 7.4, 0, 'tanD']]) { const r = [0, 0, a * PI / 2]; q.add(box(1.7, .95, .7, .08), m, [x, y, -.98], r).add(box(.42, 1, .74, .06), 'shineD', [x + (a ? 0 : .78), y + (a ? .78 : 0), -.98], r).add(box(.42, 1, .74, .06), 'shineD', [x - (a ? 0 : .78), y - (a ? .78 : 0), -.98], r); } q.add(cyl(1.35, 1.35, .2, 'z', 28), 'epoxD', [8.6, -7.6, -1.45]).add(cyl(1.05, 1.05, .7, 'z', 28), 'copD', [8.6, -7.6, -1]).add(cyl(1.35, 1.35, .15, 'z', 28), 'epoxD', [8.6, -7.6, -.72]);
    const o = q.done(M); o.add(stick(M, 25.2, 22.2, 'trD', 0, 0, -.66, true)); const pad = stick(M, 23.6, 1, 'padD', 0, 6.5, -.045), pad2 = stick(M, 23.6, 1, 'padD', 0, -6.5, -.045); o.add(pad, pad2); return o;
  },
  shield: M => {
    const s = holed(shape(oct(25.4, 22.4, 5.2)), hole(2.5, -.6, 5.6), path(-8.2, -10, -.8, -7.4, .8), hole(...COIL, 1.5), hole(8.6, -7.6, 1.7), path(-6.8, 2.6, -4.4, 6, .5), path(-7.6, -5.6, -5.6, -3, .5)), q = B().add(ext(s, .25, .05, 24), 'steelD', [0, 0, -1.73]);
    for (const [x, y] of LEGS) { const t = holed(rounded(-1.5, -1.75, 1.5, 1.85, .3), path(-1.05, .5, 1.05, 1.15, .1)); q.add(ext(t, .22, .04, 6), 'steelD', [Math.sign(x) * 13.72, y, -.05], [PI / 2, PI / 2, 0]).add(box(1.2, 3, .24, .06), 'steelD', [Math.sign(x) * 13.2, y, -1.74]); }
    for (const a of [-.72, .72]) q.add(ext(arcs(10.15, 10.4, a, .14), 2.1, .04, 10), 'steelD', [...CELL, -2.72]).add(ext(arcs(9.5, 10.4, a, .14), .2, .04, 10), 'steelD', [...CELL, -3.68]); for (const a of [2.2, 4.08]) q.add(ext(arcs(10.2, 10.45, a, .16), .9, .04, 10), 'steelD', [...CELL, -2.2]); q.add(box(.25, 4.2, 1.9, .06), 'steelD', [12.45, CELL[1], -2.75]).add(box(.25, 3.6, 1.6, .06), 'steelD', [-9.3, CELL[1], -2.6]);
    for (const [x, y] of BTN) { const d = Math.sign(x); const Y = y + Math.sign(y) * .3; q.add(box(4.1, 1.2, .22, .06), 'goldD', [d * 11.4, Y, -1.74]).add(box(.2, 1.2, 1.9, .06), 'goldD', [d * 13.36, Y, -.9]); } return inside(q.done(M));
  },
  cell: M => { const q = B().add(lathe([[0, -1.9], [8.3, -1.9], [8.5, -2], [8.9, -2.02], [9, -1.94], [9.5, -1.94], [9.9, -2.2], [10, -2.5], [10, -3.3], [9.8, -3.48], [9.5, -3.5], [0, -3.5]].reverse(), 'z', 72), 'cellD', [...CELL, 0]).add(tube(8.4, 8.95, -1.98, -1.9, 'z', 64, .02), 'epoxD', [...CELL, 0]), o = q.done(M); o.add(stick(M, 15, 15, 'cellI', ...CELL, -3.51, true)); return inside(o); },
  strip: M => { const q = B(), y = CELL[1]; q.add(ext(poly([[-10.4, -1.7], [-8.6, -2.1], [11.4, -2.1], [12.8, -1.7], [12.8, 1.7], [11.4, 2.1], [-8.6, 2.1], [-10.4, 1.7]]), .24, .05), 'goldD', [0, y, -3.68]).add(box(.24, 3.4, 1.1, .06), 'goldD', [12.72, y, -3.2]).add(box(.24, 3.4, 1.2, .06), 'goldD', [-9.55, y, -3.15]).add(cyl(1.5, 1.8, .24, 'z', 32), 'goldD', [CELL[0], y, -3.84]).add(box(1.4, 1.2, .3, .1), 'goldD', [-10.2, y, -3.84]); const g = q.done(M), w = new T.Group(); g.position.x = -12.7 * K; g.position.z = 3.68 * K; w.position.set(12.7 * K, 0, -3.68 * K); w.add(g); const o = new T.Group(); o.add(w); o.userData.in = w; return o; },
  coil: M => B().add(spring(.95, 3.1, 5.5, .17), 'goldD', [...COIL, -.72], [0, PI / 2, 0]).done(M),
  case: M => {
    const c = [28.6, 25.4, 6.5], c2 = [28.6, 25.4, 3.6], q = B().add(loft([[oct(31.7, 31.6, 5), -3.7], [oct(33.8, 33.2, 5.9), -3], [oct(35.2, 34.2, 6.9, 1.8), -1.4], [oct(35.2, 34.2, 6.9, 1.8), 1.1], [oct(34.7, 33.7, 6.8, 1.8), 1.5], [oct(33.4, 32.2, 6.4, 1.8), 1.75], [oct(31.6, 29, 5.8, 1.6), 3.5], [oct(31.2, 28.5, 5.7, 1.6), 3.95], [oct(30.6, 27.8, 5.5, 1.5), 4.15], [oct(29.4, 26.5, 5.2, 1.2), 4.15], [oct(28.7, 25.7, 5.05, 1), 3.9], [oct(28.7, 25.7, 5.05, 1), 3], [oct(26.4, 23.4, 4.4, 1), 3], [oct(26.4, 23.4, 4.4, 1), 2.5], [oct(...c2), 2.5], [oct(...c2), -2.4], [oct(...c), -2.6], [oct(...c), -3.7], [oct(29.2, 26, 6.4), -3.7], [oct(29.2, 26, 6.4), -3.35], [oct(30.6, 27.4, 6.2), -3.35], [oct(30.6, 27.4, 6.2), -3.7]], true), 'resinD');
    for (const x of [-10.95, 10.95]) for (const s of [1, -1]) q.add(ext(holed(poly([[-1.6, 13.4], [-1.2, 16], [-.1, 18.6], [1.3, 20.1], [2.6, 20.4], [3.5, 19.4], [3.7, 17], [3.7, 13.4]].map(([a, b]) => [a, b * s]).sort((a, b) => 0)), hole(-BAR[1], s * BAR[0], .66)), 3.3, .4, 10), 'resinD', [x, 0, 0], [0, PI / 2, 0]);
    for (const [x, y] of BTN) { const d = Math.sign(x); q.add(tube(1.75, 2.35, Math.min(d * 17.3, d * 18), Math.max(d * 17.3, d * 18), 'x', 36, .2), 'resinD', [0, y, BZ]).add(cyl(1.8, 1.8, .1, 'x', 28), 'dark', [d * 17.6, y, BZ]).add(cyl(1.6, 1.6, .06, 'x', 28), 'dark', [d * 14.29, y, BZ]); } for (const [x, y] of SCREWS) q.add(cyl(.5, .5, .06, 'z', 16), 'dark', [x, y, -3.7]); return q.done(M);
  },
  crystal: M => { const o = B().add(loft([dot(3.04), [oct(28.3, 25.3, 5), 3.04], [oct(28.3, 25.3, 5), 3.95], [oct(27.5, 24.5, 4.8), 4.3], [oct(16, 13, 2, 3), 4.42], dot(4.44)]), 'crysD').done(M); for (const m of o.children) { m.castShadow = false; m.renderOrder = 9; } const p = stick(M, 28.4, 25.4, 'printD', 0, 0, 3.05), b = stick(M, 28.4, 25.4, 'blackD', 0, 0, 3.02, true), h = stick(M, 16, 16, 'haloD', -10.4, 1, 3.3); p.renderOrder = 8; b.renderOrder = 0; h.renderOrder = 8.5; h.userData.noBox = true; o.userData.halo = h; o.userData.case = M.resinD; o.userData.paint = [M.printD, M.blackD]; o.add(p, b, h); return o; },
  btnL: buttons([0, 1]), btnR: buttons([2]),
  gasket: M => { const c = new T.CatmullRomCurve3(GASK.map(([x, y]) => V(x, y, -3.66)), true, 'centripetal'), o = B().add(new T.TubeGeometry(c, 180, .42, 8, true), 'gasketD').done(M); o.userData.ring = o.children[0]; return o; },
  back: M => { const o = B().add(loft([dot(-4.78), [oct(24.8, 21.8, 5.8), -4.78], [oct(26, 23, 6.1), -4.6], [oct(26.8, 23.8, 6.3), -4.16], [oct(30.6, 30.2, 4.5), -4.12], [oct(31.1, 30.7, 4.6), -3.98], [oct(31.1, 30.7, 4.6), -3.74], [oct(26.4, 23.4, 6.2), -3.74], [oct(25.8, 22.8, 6.1), -4.28], dot(-4.28)]), 'coverD').add(cyl(8.6, 8.6, .18, 'z', 56), 'goldD', [-3.4, 0, -4.2]).add(cyl(6.6, 6.6, .14, 'z', 48), 'plateD', [-3.4, 0, -4.06]).add(cyl(.9, .9, .2, 'z', 16), 'shineD', [1.4, 1.6, -3.98]).done(M); o.add(stick(M, 25.2, 22.2, 'backD', 0, 0, -4.79, true)); return o; },
  long: strap(LONG, LS2, true, HOLES, -1), short: strap(SHORT, LS1, false, [], 1),
  keeper: M => { const o = [-10.1, -2.7, 10.1, 5.1, 1.7], i = [-8.8, -1.5, 8.8, 3.9, .9]; return B().add(ext(holed(rounded(...o), path(...i)), 5.2, .35, 12), 'strapD', [0, 0, 0], [PI / 2, 0, 0]).done(M); },
  buckle: M => {
    const o = new T.Group(), b = new T.Group(), f = holed(rounded(-11.4, -2.4, 11.4, 10.2, 2.6), path(-8.5, -4, 8.5, 6.6, .8)); f.holes = []; const ring = new T.Shape(); ring.moveTo(-11.4, -2); for (const [x, y] of [[-11.4, 7.6], [-10.6, 9.6], [-8.6, 10.4], [8.6, 10.4], [10.6, 9.6], [11.4, 7.6], [11.4, -2], [10.8, -2.4], [9.1, -2.4], [8.7, -2], [8.7, 6.4], [8.1, 7], [-8.1, 7], [-8.7, 6.4], [-8.7, -2], [-9.1, -2.4], [-10.8, -2.4]]) ring.lineTo(x, y); ring.closePath();
    b.add(B().add(ext(ring, 2.3, .5, 8), 'strapD').add(box(4.2, 2.6, .3, .1), 'strapD', [0, 8.7, 1.2]).done(M)); const t = B().add(tube(1.78, 2.25, -1.1, 1.1, 'x', 28, .1), 'shineD').add(tubePath([[0, 1.4, 1.5], [0, 3.6, 1.9], [0, 7, 1.75], [0, 9.6, 1.85]], .62, 24, 10), 'shineD').done(M); b.add(t); const p = B().add(cyl(.85, .85, 22.4, 'x', 20), 'shineD').done(M); o.add(b, p); Object.assign(o.userData, { body: b, pin: p }); return o;
  },
};

// зажимы кнопок надевают изнутри: шайба скользит по стержню до канавки
const clipOn = (o, k) => o.userData.b.forEach((b, i) => { const c = b.userData.clip, q = k[i]; c.scale.setScalar(q > .01 ? 1 : .001); c.position.x = -b.userData.s * (3.5 + (1 - q) * 2.6) * K; });
const HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, [0, 0, 0]])), MOD = ['frame', 'lcd', 'zebra', 'lamp', 'board', 'shield', 'cell', 'strip', 'coil'], KS = 45; for (const k of MOD) HOME[k] = at(...M0);
const onBand = s => { const [y, z, a] = SHORT.at(s); return { p: at(0, y, z), a }; }, KP = onBand(KS), BK = onBand(LS1); HOME.keeper = KP.p; HOME.buckle = BK.p;

/* ---------- порядок сборки ---------- */
const v = (az, el, r, x = 0, y = 0, z = 0, h = 1.1) => ({ az, el, r, h, t: at(x, y, z) }), F = [0, 0, 1], R = [0, 0, -1], mod = (x, y, z) => at(x + M0[0], y + M0[1], z + M0[2]);
const BACK = v(156, 18, 1.93, 0, M0[1], -16), NEAR = v(156, 22, 1.59, 0, M0[1], -16), REAR = v(158, 16, 2.48, 0, 0, -4), slide = (home, list, by) => list.map(s => { const q = onBand(s); return [0, q.p[1] - home.p[1], q.p[2] - home.p[2], q.a - home.a, 0, 0]; });
const BK_ = [.3, PI + .5, 0];      // детали модуля лежат в лотке спинкой к игроку, как и собираются
const LEVEL = {
  overview: v(-24, 12, 2.7, 0, 0, -18, 1.2), title: v(-24, 12, 2.75, 0, 0, -18, 1.3), play: v(-8, 6, 2.25, 0, 0, 0, 1.24), idle: 'Right on time', driver: 'driver', flips: [3, 5], wonTitle: 'Right on time', wonWait: 3, won: ['Right on time', 'It beeps on every hour'],
  trays: [['frame', 'lcd', 'zebra'], ['lamp', 'board', 'shield'], ['cell', 'strip'], ['case', 'crystal'], ['btnL', 'btnR', 'coil'], ['gasket', 'back'], ['short', 'long'], ['keeper', 'buckle']], service: [],
  start: { touch: true, task: 'Press the light button', tip: 'Top left, just like the real one', view: v(-22, 10, 2.42, 2, 0, 0, 1.1), hub: at(-17.6, 7, BZ), axis: [1, 0, 0], dial: at(-17.6, 7, BZ), r: 1 },
  parts: {
    frame: { name: 'Module frame', task: 'Start with the module frame', tip: 'We build it from the back', first: 'module frame', snd: 'cshell', take: 'wood', needs: [], ins: [0, 0, -1.4], show: [-.3, .5, 0], view: BACK },
    lcd: { name: 'Display', task: 'Lay the display into the frame', tip: 'Two sheets of glass, liquid crystal between', first: 'display', snd: 'glass', take: 'glass', needs: ['frame'], ins: [0, 0, -1.3], show: [-.3, .5, 0], view: NEAR },
    zebra: { name: 'Two contact strips', task: 'Lay in the two striped strips', tip: 'Rubber wires, hundreds in each strip', first: 'contact strips', snd: 'twist', take: 'wood', needs: ['lcd'], ins: [0, 0, -1.2], show: [-.3, .5, 0], view: NEAR, fit: o => o.userData.z.forEach(g => { g.position.z = -.12; }), fitted: o => o.userData.z.forEach(g => { g.position.z = 0; }), press: { points: [6.5, -6.5].map(y => ({ p: mod(0, y, 0), d: R })), task: 'Press both strips flat', time: .4, snd: 'estep', move: (o, k) => o.userData.z.forEach((g, i) => { g.position.z = -.12 * (1 - k[i]); }) } },
    lamp: { name: 'Little lamp', task: 'Drop in the little lamp', tip: 'One lamp lights the display from the side', first: 'little lamp', snd: 'wtick', take: 'glass', needs: ['lcd'], ins: [0, 0, -1.1], show: BK_, view: v(150, 24, 1.16, -6, M0[1] + 1, -16), ...click([0, 0, -.12], { points: [{ p: mod(...LAMP, -.1), d: R }], task: 'Push it into its corner', time: .4, snd: 'estep' }) },
    board: { name: 'Circuit board', task: 'Cover it with the circuit board', tip: 'The whole computer is under the black drop', first: 'circuit board', snd: 'thin', take: 'wood', needs: ['zebra', 'lamp'], ins: [0, 0, -1.4], show: BK_, view: NEAR, rock: { axis: [1, 0, 0], d: R, a: .09, travel: .16, n: 4, tick: 'wtick', snd: 'estep', task: 'Rock it down over the three pins' } },
    shield: { name: 'Steel shield', task: 'Clip on the steel shield', tip: 'It holds the whole stack together', first: 'steel shield', snd: 'thin', take: 'thin', needs: ['board'], ins: [0, 0, -1.4], show: BK_, view: NEAR, fit: o => legs(o, [0, 0, 0, 0]), fitted: o => legs(o, [1, 1, 1, 1]), press: { points: LEGS.map(([x, y]) => ({ p: mod(x * .95, y, -1.9), d: R })), task: 'Snap down the four hooks', time: .22, snd: 'estep', move: legs } },
    cell: { name: 'Battery', task: 'Slide the battery under the clips', tip: 'One coin cell lasts seven years', first: 'battery', snd: 'steel', take: 'steel', needs: ['shield'], ins: [0, 0, -1.2], via: [[-.45, 0, -1.3, 0, -.4, 0], [-.11, 0, -.05, 0, -.12, 0], [-.1, 0, 0, 0, -.06, 0], [0, 0, 0, 0, -.06, 0]], pivot: mod(CELL[0] + 10, CELL[1], -1.9), show: BK_, view: NEAR },
    strip: { name: 'Battery clamp', task: 'Hook on the battery clamp', first: 'battery clamp', snd: 'thin', take: 'thin', needs: ['cell'], ins: [0, 0, -1.2], show: BK_, view: NEAR, fit: o => strip(o, [0]), fitted: o => strip(o, [1]), press: { points: [{ p: mod(-9.6, CELL[1], -3.9), d: R }], task: 'Press the clamp shut', tip: 'And watch what happens', time: .7, snd: 'estep', move: strip }, then: s => { s.wake = 0; }, after: v(-14, 10, 1.93, 0, M0[1], -12) },
    case: { name: 'Resin case', task: 'Hold up the resin case', tip: 'The time set itself. The real one needs help', first: 'resin case', snd: 'cshell', take: 'wood', heavy: true, needs: ['strip'], ins: [0, 0, 1.6], show: [.3, -.5, 0], view: v(-18, 12, 2.97, 0, -10, 0, 1.2) },
    crystal: { name: 'Printed crystal', task: 'Set the printed crystal in front', tip: 'The print sits behind the clear plastic', first: 'crystal', snd: 'wcrystal', take: 'glass', needs: ['case'], ins: [0, 0, 1.4], show: [.3, -.5, 0], view: v(-18, 14, 2.42), tap: { d: F, travel: .09, points: [[-9, 9.5], [9, -9.5], [9, 9.5], [-9, -9.5]].map(([x, y]) => at(x, y, 4.4)), hits: 1, snd: 'tap', end: 'wcrystal', size: .3, task: 'Tap the corners in, gently' } },
    btnL: { name: 'Light and mode buttons', task: 'Push in the two left buttons', tip: 'Each one has its own little spring', first: 'left buttons', snd: 'cbtn', take: 'thin', needs: ['case'], ins: [-1.2, 0, 0], show: [.3, .6, 0], view: v(-46, 12, 2.2, -8, 0, 0), fit: o => clipOn(o, [0, 0]), fitted: o => clipOn(o, [1, 1]), press: { points: [0, 1].map(i => ({ p: at(BTN[i][0] + 4, BTN[i][1], BZ), d: [1, 0, 0] })), task: 'Clip both from the inside', time: .35, snd: 'wbezel', move: clipOn, view: v(136, 14, 1.59, -10, 0, 0) } },
    btnR: { name: 'Right button', task: 'And the right button', tip: 'Hold this one later for a secret', first: 'right button', snd: 'cbtn', take: 'thin', needs: ['case'], ins: [1.2, 0, 0], show: [.3, -.6, 0], view: v(46, 12, 2.2, 8, 0, 0), fit: o => clipOn(o, [0]), fitted: o => clipOn(o, [1]), press: { points: [{ p: at(BTN[2][0] - 4, BTN[2][1], BZ), d: [-1, 0, 0] }], task: 'Clip it from the inside', time: .35, snd: 'wbezel', move: clipOn, view: v(-136, 14, 1.59, 10, 0, 0) } },
    coil: { name: 'Beeper spring', task: 'Stand the beeper spring in place', tip: 'It carries the beep to the case back', first: 'beeper spring', snd: 'ring', needs: ['strip', 'crystal', 'btnL', 'btnR'], ins: [0, 0, -1], show: [.3, .6, 0], view: v(152, 26, 1.04, -7, M0[1] - 2, -16), post: s => { s.lower = 0; }, press: { points: [{ p: mod(CELL[0], CELL[1], -4), d: R }], task: 'Push the module into the case', tip: 'Press and hold', time: 1.6, snd: 'cshell', view: v(150, 14, 3.08, 0, -18, -6, 1.2), move: (o, k, s) => { s.lower = k[0]; } }, carry: MOD },
    gasket: { name: 'Rubber gasket', task: 'Lay the gasket into its groove', tip: 'This keeps the rain out', first: 'gasket', snd: 'twist', take: 'wood', needs: ['coil'], ins: [0, 0, -1.4], show: [.3, .5, 0], view: REAR, fit: o => seal(o, [0, 0, 0, 0, 0, 0]), fitted: o => seal(o, [1, 1, 1, 1, 1, 1]), press: { points: PRESS.map(([x, y]) => ({ p: at(x, y, -3.7), d: R })), task: 'Press it in all the way round', time: .2, snd: 'cbtn', move: seal } },
    back: { name: 'Case back', task: 'Close it with the steel back', tip: 'The beeper is glued inside it', first: 'case back', snd: 'steel', take: 'steel', needs: ['gasket'], ins: [0, 0, -1.4], show: BK_, view: REAR, bolts: SCREWS.map(([x, y]) => ({ p: at(x, y, -4.12), d: R, s: .45, look: 'slim' })) },
    short: { name: 'Short strap', task: 'Fit the short strap at the top', tip: 'The buckle goes on this half', first: 'short strap', snd: 'cstrap', take: 'wood', needs: ['back'], ins: [0, 1.2, -.3], show: [.4, .4, 0], view: v(-42, 16, 3.41, 0, 14, -8, 1.2), fit: o => pins(o, [0, 0]), fitted: o => pins(o, [1, 1]), press: { points: [-1, 1].map(s => ({ p: at(s * 11, BAR[0], BAR[1]), d: [0, 1, 0] })), task: 'Snap in both ends of the bar', time: .3, snd: 'estep', move: pins, view: v(-24, 40, 1.98, 0, 16, 0) } },
    long: { name: 'Long strap', task: 'And the long one at the bottom', tip: 'Seven holes, you will use one', first: 'long strap', snd: 'cstrap', take: 'wood', needs: ['back'], ins: [0, -1.2, -.3], show: [.4, .4, 0], view: v(-42, 8, 4.07, 0, -18, -10, 1.3), fit: o => pins(o, [0, 0]), fitted: o => pins(o, [1, 1]), press: { points: [-1, 1].map(s => ({ p: at(s * 11, -BAR[0], BAR[1]), d: [0, -1, 0] })), task: 'Snap in both ends of the bar', time: .3, snd: 'estep', move: pins, view: v(-24, -34, 1.98, 0, -16, 0) } },
    keeper: { name: 'Keeper loop', task: 'Slide the loop on the short strap', tip: 'It tucks the loose end away', first: 'keeper loop', snd: 'cstrap', take: 'wood', needs: ['short'], rot: [KP.a, 0, 0], ins: [0, 1, 0], via: slide(KP, [82, 76, 72, 68, 64, 61, 58, 55, 52, 48.5]), show: [.4, .4, 0], view: v(168, 42, 2.5, 0, 26, -40, 1.1) },
    buckle: { name: 'Buckle', task: 'Set the buckle on the end', first: 'buckle', snd: 'cbtn', take: 'wood', needs: ['keeper', 'long'], rot: [BK.a, 0, 0], ins: [0, 1, 0], via: slide(BK, [78, 74, 70, 67]), show: [.4, .4, 0], view: v(168, 42, 2.4, 0, 22, -46, 1.1), fit: o => { o.userData.pin.position.x = -1.5 * K * 6; }, fitted: o => { o.userData.pin.position.x = 0; }, press: { points: [{ p: [-11.4 * K, BK.p[1], BK.p[2]], d: [-1, 0, 0] }], task: 'Push the pin through', time: .6, snd: 'estep', move: (o, k) => { o.userData.pin.position.x = -9 * K * (1 - k[0]); } }, post: s => { s.close = 0; },
      turn: { var: 'close', axis: [-1, 0, 0], dir: 1, hub: at(0, 0, -26), dial: at(-12, 0, -26), r: 1.9, reach: 5, turns: .6, free: true, clicks: 9, tick: 'cstrap', end: 'cshell', task: 'Wrap the strap round and buckle up', tip: 'Turn it like the arrow shows', view: v(-78, 8, 4.95, 0, 0, -26, 1.2) } },
  },
};
LEVEL.order = LEVEL.trays.flat();

/* ---------- часы ---------- */
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], two = n => String(n).padStart(2, '0'), sp = n => String(n).padStart(2, ' '), SECRET = plain ? ['HELL', '0 '] : ['CASI', 'o '];
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, lower: 1, close: 1, wake: 99, mode: 0, fld: 0, h24: false, alarm: false, chime: true, al: [7, 0], sw: { t: 0, on: false, lap: null }, shift: 0, down: [false, false, false], dip: [0, 0, 0], glow: 0, lamp: false, held: 0, secret: 0, auto: 0, go: 0, let: 0, ring: 0, park: 0, rest: 0, seen: {}, msg: null, was: null, clock: 0 }); }
  stop() { Object.assign(this, { running: false, lamp: false, auto: 0, go: 0, ring: 0, secret: 0 }); for (const i of [0, 1, 2]) this.up(i, true); }
  run() { this.running = true; }
  enter() { this.running = true; this.go = 0; this.seen.light = true; }
  hand(d) { this.close = clamp(this.close + Math.abs(d) / (TAU * .6), 0, 1); return d; }
  kick() { if (this.ready && !this.running && !this.go && this.rest > .5) { this.press(0); this.let = .5; } }
  progress() { return this.go ? 1 : 0; }
  aim() { return at(-18.8, 7, BZ); }
  get now() { return new Date(Date.now() + this.shift); }

  beep(n = 1) { for (let i = 0; i < n; i++) this.b.sound('cbeep', .5, 1, i * .13); }
  // три кнопки, как у настоящих: 0 — свет, 1 — режим, 2 — правая
  press(i) {
    if (this.down[i]) return; this.down[i] = true; this.b.sound('cbtn', .7, i === 1 ? .95 : 1.03); const m = this.mode, was = this.ring; this.ring = 0; this.msg = null;
    if (i === 0) { this.lamp = true; this.seen.light = true; if (this.ready && !this.running) { this.go ||= 1.1; this.beep(); return; } }
    if (this.auto && i !== 2) this.auto = 0; if (was) return;
    if (i === 0) { if (m === 2) { const w = this.sw; if (w.lap !== null) w.lap = null; else if (w.on) { w.lap = w.t; this.seen.lap = true; } else { if (w.t) this.seen.clear = true; w.t = 0; } } else if (m === 1) this.fld = (this.fld + 1) % 3; else if (m === 3) this.fld = (this.fld + 1) % 5; }
    if (i === 1) { this.mode = (m + 1) % 4; this.fld = 0; this.beep(); this.seen['m' + this.mode] = true; }
    if (i === 2) { this.held = 0; this.beep(); if (m === 0) this.h24 = !this.h24; else if (m === 1 && !this.fld) { const n = (this.alarm + this.chime * 2 + 1) % 4; this.alarm = !!(n & 1); this.chime = n > 1; this.seen.alarm = true; } else if (m === 2) { this.sw.on = !this.sw.on; this.seen.watch = true; } else this.adjust(); }
  }
  up(i, quiet) { if (!this.down[i]) return; this.down[i] = false; if (i === 0) this.lamp = false; if (i === 2) { if (this.secret) this.linger = .9; this.held = 0; } if (!quiet) this.b.sound('cbtn', .25, 1.25); }
  adjust() {
    if (this.mode === 1) { const k = this.fld - 1; this.al[k] = (this.al[k] + 1) % (k ? 60 : 24); return; } if (this.mode !== 3) return; this.seen.set = true; const d = this.now, t = d.getTime(), f = this.fld;
    if (f === 0) d.setSeconds(d.getSeconds() < 30 ? 0 : 60, 0); else if (f === 1) d.setHours((d.getHours() + 1) % 24); else if (f === 2) d.setMinutes((d.getMinutes() + 1) % 60); else if (f === 3) { const day = d.getDate(); d.setDate(1); d.setMonth((d.getMonth() + 1) % 12); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); } else d.setDate(d.getDate() >= new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() ? 1 : d.getDate() + 1); this.shift += d.getTime() - t; this.was = null;
  }
  hold3() { if (this.auto) return; this.mode = 0; this.fld = 0; this.auto = 5.2; this.up(2, true); this.press(2); }

  // что сейчас на экране
  face() {
    const d = this.now, m = this.mode, w = this.wake, blink = this.clock % .6 < .3 && !this.down[2], s = { main: '    ', sec: '  ', day: '  ', date: '  ', colon: true, alarm: this.alarm, signal: this.chime, pm: false, h24: this.h24, lap: false }, clock = (h, n) => { s.pm = !this.h24 && h > 11; return sp(this.h24 ? h : h % 12 || 12) + two(n); };
    if (w < .4) return { off: true }; if (w < 1.7) return { ...s, all: true };
    if (w < 3.7) { const k = ease((w - 2.7) / 1), all = d.getHours() * 60 + d.getMinutes(), n = Math.round(720 + (all + (all < 720 ? 1440 : 0) - 720) * k) % 1440; s.main = clock(Math.floor(n / 60), n % 60); s.sec = two(k ? Math.round(mix(1, d.getSeconds(), k)) : Math.floor(w - 1.7)); s.day = DAYS[Math.floor(mix(0, d.getDay() + .5, k))]; s.date = sp(Math.max(1, Math.round(d.getDate() * k))); return s; }
    if (this.secret) { [s.main, s.sec] = SECRET; s.colon = s.h24 = s.pm = s.alarm = s.signal = false; return s; }
    const hide = (f, x) => m !== 0 && this.fld === f && blink ? ' '.repeat(x.length) : x;
    if (m === 1) { s.day = 'AL'; const t = clock(...this.al); s.main = hide(1, t.slice(0, 2)) + hide(2, t.slice(2)); return s; }
    if (m === 2) { const t = this.sw.lap ?? this.sw.t, c = Math.floor(t * 100); s.day = 'ST'; s.main = two(Math.floor(c / 6000) % 60) + two(Math.floor(c / 100) % 60); s.sec = two(c % 100); s.lap = this.sw.lap !== null; return s; }
    const t = clock(d.getHours(), d.getMinutes()); s.day = DAYS[d.getDay()]; s.main = t; s.sec = two(d.getSeconds()); s.date = sp(d.getDate());
    if (m === 3) { s.main = hide(1, t.slice(0, 2)) + hide(2, t.slice(2)); s.sec = hide(0, s.sec); s.date = hide(4, s.date); if (this.fld === 3) { s.day = '  '; s.date = hide(3, sp(d.getMonth() + 1)); } } return s;
  }
  read() { return [['Mode', ['Time', 'Alarm', 'Stopwatch', 'Set time'][this.mode]], ['Alarm', this.alarm ? `${this.al[0]}:${two(this.al[1])}` : 'Off'], ['Hourly beep', this.chime ? 'On' : 'Off']]; }
  lesson() {
    const e = this.seen, m = this.mode, w = this.sw; if (this.msg) return this.msg.t; if (this.secret) return plain ? 'Hello to you too' : 'It says CASIo: this one is genuine'; if (this.held > .5 && m === 0) return 'Keep holding';
    if (m === 1) return this.fld ? 'Right button changes it, top left goes on' : e.alarm ? 'MODE again for the stopwatch' : 'Right button: alarm and hourly beep';
    if (m === 2) return w.on ? w.lap !== null ? 'Lap time. Top left again to go on' : 'Right button stops it, top left takes a lap' : w.t ? 'Top left button clears it' : e.clear ? 'MODE again to set the time' : 'Right button starts the stopwatch';
    if (m === 3) return ['Right button sets the seconds to zero', 'Right button changes the hour', 'Right button changes the minutes', 'Right button changes the month', 'Right button changes the date'][this.fld];
    return !e.m1 ? 'Press MODE, the bottom left button' : e.secret ? 'It beeps on every hour, all day long' : 'Hold the right button for three seconds';
  }
  teach() { this.msg = { t: 'Top left: light. Bottom left: mode', left: 5 }; }

  touch(x, y, h) {
    const r = h.ray(x, y); if (r.direction.z > -.25) return null; const s = (3 * K - r.origin.z) / r.direction.z, X = (r.origin.x + r.direction.x * s) / K, Y = (r.origin.y + r.direction.y * s) / K, me = this;
    let i = BTN.findIndex(([a, b]) => X * Math.sign(a) > 4.2 && X * Math.sign(a) < 27 && Math.abs(Y - b) < 6); if (i < 0) i = BTN.findIndex(([a, b]) => { const q = h.px(V(a * K * 1.04, b * K, BZ * K)); return Math.hypot(q.x - x, q.y - y) < 40; });
    if (i < 0 || !this.running && i) return null; h.buzz(12); this.auto = 0; this.press(i); return { tap: true, move() {}, up() { me.up(i); } };
  }
  key(k, on) { const i = { l: 0, m: 1, a: 2 }[k.toLowerCase()]; if (i === undefined) return false; on ? this.press(i) : this.up(i); return true; }

  step(dt) {
    this.clock += dt; this.rest = this.ready && !this.running ? this.rest + dt : 0; const P = this.p; this.park += ((P.case.placed && !(P.crystal.placed && P.btnL.placed && P.btnR.placed) ? 1 : 0) - this.park) * (1 - Math.exp(-dt * 5)); if (this.wake < 9) { const a = this.wake; this.wake += dt; if (a < .4 && this.wake >= .4) this.beep(); if (a < 3.7 && this.wake >= 3.7) this.beep(2); } if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; if (this.sw.on) this.sw.t += dt;
    if (this.let > 0 && (this.let -= dt) <= 0) this.up(0); if (this.go > 0 && !this.running && (this.go -= dt) <= 0) { this.running = true; this.go = 0; this.beep(2); this.b.started(); }
    if (this.auto > 0 && (this.auto -= dt) <= 0) { this.auto = 0; this.up(2); }
    if (this.down[2]) { const a = this.held; this.held += dt; if (this.mode === 0 && a < 3 && this.held >= 3) { this.secret = 1; this.seen.secret = true; this.beep(); this.b.buzz(30); } if (this.fld && this.mode !== 2 && this.held > .7 && Math.floor(a / .16) !== Math.floor(this.held / .16)) this.adjust(); }
    if (this.linger > 0 && (this.linger -= dt) <= 0) this.secret = 0;
    // каждый час два коротких сигнала; будильник пищит, пока не нажмёшь кнопку
    const d = this.now, n = d.getHours() * 60 + d.getMinutes(); if (this.running && this.was !== null && n !== this.was) { if (this.chime && n % 60 === 0) this.beep(2); if (this.alarm && n === this.al[0] * 60 + this.al[1]) this.ring = 20; } this.was = n; if (this.ring > 0) { const a = this.ring; this.ring = Math.max(0, a - dt); if (Math.floor(a * 2) !== Math.floor(this.ring * 2)) this.beep(2); }
    for (let i = 0; i < 3; i++) { const g = this.down[i] ? 1 : 0; this.dip[i] += (g - this.dip[i]) * (1 - Math.exp(-dt * (g ? 45 : 22))); } this.glow += ((this.lamp || this.on ? 1 : 0) - this.glow) * (1 - Math.exp(-dt * (this.lamp || this.on ? 26 : 10)));
  }
  pose() {
    const o = this.p, live = id => o[id].placed && !o[id].loose, k = live('coil') ? this.lower : 0, up = ease(k / .62), fw = ease((k - .58) / .42); for (const id of MOD) if (live(id) || id === 'coil' && o.coil.placed) o[id].obj.position.set(0, (M0[1] * (1 - up) - this.park * 34) * K, M0[2] * (1 - fw) * K);
    const b = live('buckle') ? ease(this.close) : 0; if (SHORT.set(b) | LONG.set(b) || !this.bent) { this.bent = true; for (const id of ['short', 'long']) o[id].obj.userData.band.userData.bend(); } for (const [id, s] of [['keeper', KS], ['buckle', LS1]]) if (live(id)) { const [y, z, a] = SHORT.at(s); o[id].obj.position.set(0, y * K, z * K); o[id].obj.rotation.set(a, 0, 0); }
    for (const id of ['btnL', 'btnR']) for (const q of o[id].obj.userData.b) q.userData.in.position.x = -q.userData.s * this.dip[q.userData.i] * .5 * K;
    const f = o.lcd.obj.userData, on = o.strip.placed; f.led.material.opacity = this.glow * (on ? 1 : 0); const halo = o.crystal.obj.userData.halo; halo.material.opacity = this.glow * .5; halo.visible = this.glow > .01;
    const see = o.crystal.obj.userData; for (const m of see.paint) m.opacity = see.case.transparent ? .15 + .85 * see.case.opacity : 1;      // рентген: печать на стекле тоже бледнеет
    const s = on ? this.face() : { off: true }, key = JSON.stringify(s); if (key !== f.key) { f.key = key; draw(f.canvas.getContext('2d'), s); f.map.needsUpdate = true; }
  }
}

export const casio = {
  id: 'casio', short: 'Digital', still: true, words: { apart: 'The watch will come apart into pieces.', go: 'Wear It', take: 'wood', heavy: 'wood' }, name: plain ? 'Digital Watch' : 'Casio F-91W', about: 'Beeps on every hour', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['resinD', 'creamD', 'coverD', 'steelD'], body: { c: at(0, 0, -24), w: 3.4, d: 5.4, low: 3.4 },
  sounds: 'cbeep cbtn cstrap cshell estep twist thin glass wtick wbezel wcrystal wscrew wtight steel ring tap wood wrong bell'.split(' '), note: 'One button battery, seven years',
  controls: [{ label: 'Light', flip: (s, on) => { s.on = on; if (on) s.b.sound('cbtn', .6); }, get: s => !!s.on }, { label: 'Hold 3 s', act: s => s.hold3() }, { label: 'X-ray' }],
};
