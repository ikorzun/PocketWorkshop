// Числовая проверка роторного мотора: зазор вершин и боков по всему циклу, зубья не врезаются друг в друга. Запуск: node tools/tests/wankelgeo.mjs
import { E, R, SEAL, Z1, Z2, MOD, curve, wall, ring, center, flank, turn, fixed, inner, phase } from '../../js/engines/wankelgeo.js';
const PI = Math.PI, TAU = PI * 2, W = ring(SEAL, 2400); let bad = 0; const ok = (n, v, good) => { console.log(good ? 'ок ' : 'ПЛОХО', n, v); if (!good) bad++; };
const dist = (p, L) => { let m = 1e9; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(p[0] - a[0] - dx * k, p[1] - a[1] - dy * k)); } return m; };
const within = (p, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const a = L[i], b = L[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
let lo = 9, hi = -9, fl = 9, area = [[], [], []]; const F = Array.from({ length: 61 }, (_, i) => flank(i / 60));
for (let k = 0; k < 360; k++) {
  const f = -k / 360 * TAU * 3, r = f / 3, C = center(f);
  for (let i = 0; i < 3; i++) { const a = r + i * TAU / 3, p = [C[0] - Math.sin(a) * R, C[1] + Math.cos(a) * R], g = dist(p, W) - SEAL; lo = Math.min(lo, g); hi = Math.max(hi, g); }
  for (let i = 0; i < 3; i++) { const L = F.map(p => { const q = turn(p, r + i * TAU / 3); return [q[0] + C[0], q[1] + C[1]]; }); for (const q of L) fl = Math.min(fl, within(q, W) ? dist(q, W) : -1); const poly = [...L, ...Array.from({ length: 61 }, (_, j) => wall(r + i * TAU / 3 + (60 - j) / 60 * TAU / 3))]; area[i].push(Math.abs(poly.reduce((s, p, j) => { const q = poly[(j + 1) % poly.length]; return s + p[0] * q[1] - p[1] * q[0]; }, 0) / 2)); }
}
ok('зазор носка уплотнения, мм', `${(lo * 10).toFixed(4)} … ${(hi * 10).toFixed(4)}`, lo > -.002 && hi < .002); ok('бок до стенки, мм', (fl * 10).toFixed(2), fl > .2);
ok('отношение зубьев', `${Z2}:${Z1}`, Z2 * 2 === Z1 * 3 && Math.abs(MOD * (Z2 - Z1) / 2 - E) < 1e-9);
const G = fixed(), H = inner(); let hit = 0, near = 9; for (let k = 0; k < 240; k++) { const f = -k / 240 * TAU / 4, C = center(f), r = f / 3, Q = H.map(p => { const q = turn(p, r); return [q[0] + C[0], q[1] + C[1]]; }); for (const p of G) { const d = dist(p, Q); if (!within(p, Q)) hit = Math.max(hit, d); else near = Math.min(near, d); } for (const p of Q) if (within(p, G)) hit = Math.max(hit, dist(p, G)); }
ok('зубья врезаются, мм', (hit * 10).toFixed(3), hit < .012); ok('боковой зазор зубьев, мм', (near * 10).toFixed(3), near < .06);
const V = area[2], at = d => V[Math.round(d / 3) % 360]; ok('объём камеры: вспышка, раскрыта, перекрытие, раскрыта', [90, 360, 630, 900].map(d => at(d).toFixed(1)).join(' '), at(90) < at(360) * .2 && at(630) < at(900) * .2); ok('такт третьей камеры при 90°', phase(PI / 2, 2), phase(PI / 2, 2) < 1e-6);
console.log('проблем', bad); process.exit(bad ? 1 : 0);
