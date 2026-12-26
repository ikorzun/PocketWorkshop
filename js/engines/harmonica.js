// Губная гармошка на десять отверстий, до мажор. Миллиметры: X вдоль отверстий, Y вверх, Z к губам, начало в середине корпуса.
// Язычки выдоха прячутся под верхней доской, язычки вдоха стоят снаружи нижней. Поэтому собирают её низом вверх, а потом переворачивают.
import * as T from '../../vendor/three.js';
import { cyl, lathe, brick, ext, hole, rounded, poly, inside, click, Build } from '../kit.js';
import { caps, loadCaps, matcap, paint, inked, texture } from '../materials.js';
import { BLOW, DRAW, BEND, SONGS, note, letter } from './harp-songs.js';

const PI = Math.PI, TAU = PI * 2, K = .074, V = (x, y, z) => new T.Vector3(x, y, z), UPV = V(0, 1, 0), ZZ = V(0, 0, 1), Q = (a, ax = ZZ) => new T.Quaternion().setFromAxisAngle(ax, a);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, at = (x, y, z = 0) => [x * K, y * K, z * K];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

/* ---------- размеры: 102 × 27 × 20, шаг отверстий 8,7 ---------- */
const HL = 51, ZF = 13.5, CH = 3.2, PT = 1, TOP = CH + PT, STEP = 8.7, TEN = [...Array(10).keys()], X = i => (i - 4.5) * STEP;
const BH = 6.2, DT = 8.4, LB = i => 16 - i * .82, LD = i => 15.6 - i * .8, RW = i => 3 - i * .09, END = i => -11 + i * .82;      // BH — корень язычка выдоха, DT — кончик язычка вдоха, END — где кончается канал
const PINS = [[-45.2, -8.6], [45.2, 8.6]], SCREWS = [[-34.8, -8], [-17.4, 6.4], [0, -9.6], [17.4, 6.4], [34.8, -9]], EAR = 47.4, HD = i => DT - LD(i), RIV = i => HD(i) - 1.5;
const flip = (x, y, z = 0) => at(-x, -y, z);      // то же место, пока гармошка лежит низом вверх

/* ---------- краски ---------- */
const FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif', WARM = [.93, .42, .13], COOL = [.16, .5, .95], css = (c, a = 1) => `rgba(${c.map(v => Math.round(v * 255)).join()},${a})`;
const pear = () => texture(1024, 512, (g, w, h) => {      // груша: розоватая, ровная, с тонкими штрихами вдоль
  g.fillStyle = '#a4664a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const y = rnd() * h, a = 2 + rnd() * 7, p = rnd() * 6.3; g.strokeStyle = rnd() < .55 ? '#6b3a26' : '#c98d6c'; g.globalAlpha = .04 + rnd() * .13; g.lineWidth = .8 + rnd() * 3.4; g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * TAU + p) * a); g.stroke(); }
  for (let i = 0; i < 2600; i++) { g.globalAlpha = .06 + rnd() * .16; g.fillStyle = rnd() < .6 ? '#5a2a16' : '#d9986f'; g.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 14, 1); } g.globalAlpha = 1;
});
// гравировка: тёмный штрих и светлый край со стороны света
const cut = (w, h, s, draw) => texture(w * s, h * s, g => { for (const dark of [0, 1]) { g.save(); g.scale(s, s); g.translate(dark ? 0 : .07, dark ? 0 : .09); g.strokeStyle = g.fillStyle = dark ? 'rgba(30,33,40,.86)' : 'rgba(255,255,255,.9)'; g.lineCap = g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); g.restore(); } }, { repeat: false });
// ласточка летит вдоль нотного стана
const swallow = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(9.6, -1.5); g.quadraticCurveTo(8.2, -2.9, 6.3, -2.3); g.quadraticCurveTo(3.4, -1.7, 1.6, -2.2); g.quadraticCurveTo(-1.4, -6.2, -8.2, -8); g.quadraticCurveTo(-4.6, -4.4, -2.7, -.7); g.quadraticCurveTo(-5.4, .7, -11.6, .6); g.quadraticCurveTo(-7.6, 1.6, -5.2, 1.7); g.quadraticCurveTo(-7.6, 2.9, -10.6, 4.4); g.quadraticCurveTo(-5.6, 3.9, -1.6, 2.2); g.quadraticCurveTo(-1.2, 4.6, -3, 8.2); g.quadraticCurveTo(2.2, 5.6, 3.6, 1.6); g.quadraticCurveTo(6.6, 1, 7.6, -.4); g.closePath(); g.fill(); g.restore(); };
const stave = (g, y0, x0, x1, gap) => { g.lineWidth = .16; for (let i = 0; i < 5; i++) { g.beginPath(); for (let k = 0; k <= 40; k++) { const u = k / 40, x = mix(x0, x1, u); g[k ? 'lineTo' : 'moveTo'](x, y0 + (i - 2) * gap + Math.sin(u * TAU) * 1.5); } g.stroke(); } };
const notes = (g, list) => { for (const [x, y] of list) { g.beginPath(); g.ellipse(x, y, .78, .58, -.4, 0, TAU); g.fill(); g.lineWidth = .2; g.beginPath(); g.moveTo(x + .7, y - .2); g.lineTo(x + .7, y - 4); g.stroke(); } };
function looks(M) {
  if (M.coverTop) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .57, .6], ...o }), cover = () => met('polish', [.05, .04, 24], { tint: [1.08, 1.09, 1.12] }), ply = { transparent: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }, print = map => matcap('porcelain', { map, shade: [.75, .75, .78], ...ply });
  const plate = () => met('brassSatin', [.12, .07, 26], { tint: [1.12, 1.1, 1.06], shade: [.55, .5, .42] });
  Object.assign(M, {
    pearWood: matcap('wood', { map: pear(), lacquer: true, shade: [.56, .5, .48] }), plateTop: plate(), plateLow: plate(), reedH: met('gilt', [.05, .03, 30], { tint: [1.34, 1, .66], shade: [.6, .5, .42] }), rivetH: met('brass', 0, { tint: [1.12, 1.1, 1] }), pinH: met('brass', [.05, .02, 30]), coverTop: cover(), coverLow: cover(), boltH: met('polish', 0, { tint: [1.02, 1.02, 1.05] }), nutH: met('steel', [.1, .05, 30], { tint: [1.35, 1.36, 1.4] }),
    cutTop: print(cut(92, SL, 20, (g, w, h) => {      // верх холста — задняя кромка, низ — губы
      g.font = `700 3.5px ${FACE}`; TEN.forEach(i => g.fillText(String(i + 1), X(i) + 46, h - 5.9));
      g.lineWidth = .16; g.beginPath(); g.roundRect(46 - 28, 5.4, 56, 12, 1.6); g.stroke(); g.save(); g.beginPath(); g.roundRect(46 - 27.4, 6, 54.8, 10.8, 1.2); g.clip(); stave(g, 11.4, 18, 74, 1.7); g.restore(); notes(g, [[24.4, 13.6], [29.6, 11.6], [34.2, 9.6], [61.2, 9.9], [65.6, 11.8], [70, 10.4]]); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.ellipse(47, 11.2, 11, 5, 0, 0, TAU); g.fill(); g.restore(); swallow(g, 47.4, 11.3, .56);
    })), cutLow: print(cut(92, SL, 20, (g, w, h) => { g.lineWidth = .16; g.beginPath(); g.roundRect(18, 5.4, 56, 12, 1.6); g.stroke(); g.font = `600 2.7px ${FACE}`; g.letterSpacing = '.55px'; g.save(); g.translate(46, 11.4); g.rotate(PI); g.fillText('TEN HOLES', 0, -2); g.fillText('TWENTY REEDS', 0, 2); g.restore(); g.letterSpacing = '0px'; })),
    names: stamps(BLOW, i => [X(i), BH - LB(i) - 2.1]), namesLow: stamps(DRAW, i => [-X(i), RIV(i) - 2.9]), grooveTop: new T.MeshBasicMaterial({ color: 0x4d3b1c }), grooveLow: new T.MeshBasicMaterial({ color: 0x4d3b1c }),
    smudge: new T.MeshBasicMaterial({ map: texture(1104, SL * 12, prints, { repeat: false }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
    enamelC: paint(0xa81d22), tagInk: inked(160, 160, (g, w, h) => { g.font = `800 118px ${FACE}`; g.fillText('C', w / 2, h / 2 + 6); }, [1.2, 1.17, 1.05]), cloth: matcap('porcelain', { map: felt(), shade: [.66, .68, .74] }), stickWood: matcap('wood', { color: 0xd9b27c, lacquer: true, shade: [.6, .56, .5] }), fileSteel: met('steel', [.3, .4, 60], { tint: [.92, .92, .96] }), dialFace: matcap('porcelain', { map: dial(), shade: [.72, .72, .74] }), needle: new T.MeshBasicMaterial({ color: 0xc2261c }), gaugeRim: met('polish', [.05, .02, 30]),
  });
}
const stamps = (tune, p) => inked(2020, 520, (g, w, h) => { g.font = `700 46px ${FACE}`; TEN.forEach(i => { const [x, z] = p(i); g.fillText(letter(tune[i]), w / 2 + x * 20, h / 2 + z * 20); }); }, [.36, .27, .14]);      // буквы у язычков: x вправо, z к зрителю
function prints(g, w, h) {      // отпечатки пальцев: видны, пока крышку не протёрли
  for (const [x, y, a, s] of [[.13, .4, .5, 1], [.3, .62, -.3, .9], [.56, .34, .2, 1.05], [.76, .6, -.6, .95], [.9, .36, .4, .9]]) { g.save(); g.translate(x * w, y * h); g.rotate(a); g.scale(s, s * 1.25); g.lineWidth = 2.6; for (let r = 4; r < 46; r += 5.4) { g.strokeStyle = `rgba(74,82,98,${.5 - r * .006})`; g.beginPath(); for (let k = 0; k <= 60; k++) { const t = k / 60 * TAU, q = r * (1 + .07 * Math.sin(t * 3 + r)); if (rnd() < .1) g.moveTo(Math.cos(t) * q, Math.sin(t) * q); else g.lineTo(Math.cos(t) * q, Math.sin(t) * q); } g.stroke(); } g.restore(); }
}
function felt() { return texture(512, 360, (g, w, h) => { g.fillStyle = '#6f9bc4'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const v = (x + y) / 4 % 2 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${.05 + rnd() * .06})`; g.fillRect(x, y, 3, 3); } g.strokeStyle = 'rgba(240,246,252,.85)'; g.lineWidth = 4; g.setLineDash([12, 8]); g.beginPath(); g.roundRect(30, 28, w - 60, h - 56, 16); g.stroke(); }, { repeat: false }); }      // вафельная ткань со строчкой по краю
function dial() { return texture(512, 512, (g, w, h) => {      // тюнер: середина — точный тон
  g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, w, h); g.translate(w / 2, h * .62); const A = u => -PI / 2 + (u - .5) * 2 * .86; g.lineWidth = 26; g.strokeStyle = '#2f9e55'; g.beginPath(); g.arc(0, 0, 186, A(.45), A(.55)); g.stroke(); g.strokeStyle = '#2a2622'; for (let i = 0; i <= 20; i++) { const a = A(i / 20), L = i % 5 ? 22 : 40; g.lineWidth = i % 5 ? 4 : 8; g.beginPath(); g.moveTo(Math.cos(a) * 204, Math.sin(a) * 204); g.lineTo(Math.cos(a) * (204 - L), Math.sin(a) * (204 - L)); g.stroke(); }
  g.fillStyle = '#2a2622'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 46px ${FACE}`; g.fillText('low', -128, -44); g.fillText('high', 128, -44); g.font = `800 92px ${FACE}`; g.fillText('D', 0, 92);
}, { repeat: false }); }

/* ---------- кирпичики ---------- */
const flat = g => g.rotateX(PI / 2);      // контур (x, z) → плоская деталь, лежащая на столе
const slab = (h, r, holes, pad = 0) => { const s = rounded(-HL + pad, -13 + pad * .3, HL - pad, 13 - pad * .3, r); holes.forEach(q => s.holes.push(q)); return s; };
const slot = (x, w, z0, z1) => new T.Path([[x - w / 2, z0], [x - w / 2, z1], [x + w / 2, z1], [x + w / 2, z0]].map(p => new T.Vector2(...p)));
const common = () => [...PINS.map(p => hole(...p, .95)), ...SCREWS.map(p => hole(...p, .72)), hole(-EAR, 0, 1.25), hole(EAR, 0, 1.25)];
// Профиль крышки от губ к спине: [z, y]
const PROF = new T.CatmullRomCurve3([[10.9, 0], [10.72, 1], [9.95, 2.7], [8.1, 4.3], [5.2, 5.2], [1, 5.6], [-5, 5.65], [-9.6, 5.45], [-12.3, 5], [-13.2, 4.2]].map(([z, y]) => V(0, y, z)), false, 'centripetal'), SL = PROF.getLength(), CW = 46, CT = .45, table = [...Array(241)].map((_, i) => PROF.getPointAt(i / 240));
const prof = s => { const f = clamp(s, 0, 1) * 240, i = Math.min(239, Math.floor(f)), a = table[i], b = table[i + 1], k = f - i; return [mix(a.z, b.z, k), mix(a.y, b.y, k)]; };
const skin = (x, s) => { const [z, y] = prof(s), e = ease((CW - Math.abs(x)) / 8.4), qx = Math.max(0, Math.abs(x) - 28.6), qz = Math.max(0, Math.abs(z + 2.7) - 5.4), d = qx || qz ? Math.hypot(qx, qz) : Math.max(Math.abs(x) - 28.6, Math.abs(z + 2.7) - 5.4); return V(x, y * e + Math.min(CT, s * SL) * (1 - e) - .26 * Math.exp(-(((d - 1.1) / .42) ** 2)) * e, z); };
const norm = (x, s) => { const a = skin(x + .12, s).sub(skin(x - .12, s)), b = skin(x, Math.min(1, s + .004)).sub(skin(x, Math.max(0, s - .004))); return a.cross(b).normalize(); };
function sheet(nx, ns, off, back) {
  const P = [], N = [], U = [], ix = []; for (let j = 0; j <= ns; j++) for (let i = 0; i <= nx; i++) { const x = mix(-CW, CW, i / nx), s = j / ns, n = norm(x, s), p = skin(x, s).addScaledVector(n, off); P.push(p.x, p.y, p.z); if (back) n.negate(); N.push(n.x, n.y, n.z); U.push(i / nx, s); }
  for (let j = 0; j < ns; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; ix.push(...(back ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.userData.along = 'x'; return g;
}
const edge = (n, f) => { const P = [], ix = []; for (let i = 0; i <= n; i++) { const [x, s] = f(i / n), a = skin(x, s), b = a.clone().addScaledVector(norm(x, s), -CT); P.push(a.x, a.y, a.z, b.x, b.y, b.z); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k, k + 2, k + 1, k + 2, k + 3, k + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); const c = g.toNonIndexed(); c.computeVertexNormals(); return c; };
let shell; const pressed = () => shell ||= [sheet(150, 54, 0), sheet(44, 20, -CT, true), edge(60, u => [mix(-CW, CW, u), 1]), edge(16, u => [-CW, u]), edge(16, u => [CW, u])];
const plane = (M, w, h, mat, x, y, z) => { const o = new T.Mesh(new T.PlaneGeometry(w * K, h * K), M[mat]); o.position.set(x * K, y * K, z * K); o.rotation.x = -PI / 2; o.userData.noGhost = o.userData.ink = true; return o; };
const cover = (M, mat, ink) => {
  const o = new T.Group(), q = B(); for (const g of pressed()) q.add(g, mat, [0, TOP, 0]);
  const ear = rounded(43.2, -4.3, 50.3, 4.3, 1.8); ear.holes.push(hole(EAR, 0, 1.25)); for (const r of [0, PI]) q.add(flat(ext(ear, CT, .06, 14)), mat, [0, TOP + CT / 2 + .01, 0], [0, r, 0]);
  o.add(q.done(M)); const d = new T.Mesh(sheet(90, 40, .02).scale(K, K, K), M[ink]); d.position.y = TOP * K; d.userData.noGhost = d.userData.ink = d.userData.noBox = true; o.add(d); return o;
};
// Язычок: корень с заклёпкой стоит, лепесток качается вокруг корня. Свободный конец смотрит в +Z, наружу — +Y
const leaf = i => (L, w) => { const n = 14, up = [], dn = []; for (let k = 0; k <= n; k++) { const u = k / n, y = .06 + .55 * u ** 1.7; up.push([u * L, y + .2]); dn.unshift([u * L, y]); } return ext(poly([...up, ...dn]), w, .03, 4).rotateY(-PI / 2); };
const pad = (q, i, turn, x, y, z) => q.add(flat(ext(rounded(-RW(i) / 2 - .3, -3, RW(i) / 2 + .3, .1, .35), .34, .04, 6)), 'reedH', [x, y + (turn[2] || turn[0] ? -.17 : .17), z], turn);
const dome = lathe([[0, 0], [.95, 0], [.95, .16], [.72, .5], [.36, .66], [0, .7]], 'y', 20);
const tongue = (M, i, L, x, y, z, turn) => { const o = new T.Group(); o.position.set(x * K, y * K, z * K); o.rotation.set(...turn); const f = B().add(leaf(i)(L, RW(i)), 'reedH').done(M); f.userData.L = L; o.add(f); o.userData.leaf = f; return o; };
const calm = o => { o.traverse(m => { m.castShadow = false; }); return o; };      // мелочь, чьей тени не видно
const DOWN = [0, 0, PI], UNDER = [PI, 0, 0];
// язычок вдоха: снаружи нижней доски, кончиком к губам
const drawReed = (M, i, rivet) => { const o = new T.Group(), q = B(); pad(q, i, DOWN, X(i), -TOP, HD(i)); o.add(q.done(M)); if (rivet) o.add(calm(B().add(dome, 'rivetH', [X(i), -TOP - .34, RIV(i)], DOWN).done(M))); const t = tongue(M, i, LD(i), X(i), -TOP, HD(i), DOWN); o.add(t); o.userData.leaf = t.userData.leaf; return o; };
const drawReeds = (M, list) => { const o = new T.Group(); o.userData.leaves = {}; for (const i of list) { const r = drawReed(M, i, true); o.userData.leaves[i] = r.userData.leaf; o.add(r); } return o; };
const raise = (o, k) => { for (const [i, f] of Object.entries(o.userData.leaves)) f.userData.up = GAP.includes(+i) ? k : 0; }, GAP = [5, 7, 9];

/* ---------- детали ---------- */
const MAKE = {
  comb: M => {
    const s = new T.Shape(), h = 2.95, c = .45, r = 1.1; s.moveTo(-HL + 1.2, -ZF); s.lineTo(HL - 1.2, -ZF); s.absarc(HL - 1.2, -ZF + 1.2, 1.2, -PI / 2, 0); s.lineTo(HL, ZF - 1.2); s.absarc(HL - 1.2, ZF - 1.2, 1.2, 0, PI / 2);
    for (const i of [...TEN].reverse()) { const x = X(i), e = END(i); s.lineTo(x + h + c, ZF); s.lineTo(x + h, ZF - c); s.lineTo(x + h, e + r); s.absarc(x + h - r, e + r, r, 0, -PI / 2, true); s.lineTo(x - h + r, e); s.absarc(x - h + r, e + r, r, -PI / 2, -PI, true); s.lineTo(x - h, ZF - c); s.lineTo(x - h - c, ZF); } s.lineTo(-HL + 1.2, ZF); s.absarc(-HL + 1.2, ZF - 1.2, 1.2, PI / 2, PI); s.lineTo(-HL, -ZF + 1.2); s.absarc(-HL + 1.2, -ZF + 1.2, 1.2, PI, PI * 1.5);
    PINS.forEach(p => s.holes.push(hole(...p, .8))); SCREWS.forEach(p => s.holes.push(hole(...p, .55))); for (const e of [-EAR, EAR]) s.holes.push(hole(e, 0, 1.25));
    const o = new T.Group(); o.add(B().add(flat(ext(s, CH * 2, .3, 8)), 'pearWood').done(M)); Object.assign(o.userData, { glow: lights(), rows: rows(), aid: aids(M), air: breath() }); o.add(o.userData.glow, o.userData.rows, o.userData.aid.root, ...o.userData.air); return o;
  },
  pinA: M => B().add(lathe([[0, -TOP + .05], [.45, -TOP + .05], [.78, -TOP + .4], [.78, TOP - .4], [.45, TOP - .05], [0, TOP - .05]], 'y', 24), 'pinH').done(M), pinB: M => MAKE.pinA(M),
  draw: M => { const s = slab(PT, 1, [...common(), ...TEN.map(i => slot(X(i), RW(i) + .5, HD(i) - .1, DT + .4)), ...TEN.map(i => hole(X(i), RIV(i), .5))]), o = new T.Group(); o.add(B().add(flat(ext(s, PT, .08, 14)), 'plateLow', [0, -CH - PT / 2, 0]).add(brick(92, .03, .55), 'grooveLow', [0, -TOP, 10.7]).done(M)); const n = plane(M, 101, 26, 'namesLow', 0, -TOP - .015, 0); n.rotation.set(PI / 2, 0, PI); o.add(n); return inside(o); },
  reed: M => { const o = drawReed(M, 0); o.children[0].children[0].geometry.computeBoundingBox(); return o; },
  rivet: M => B().add(dome, 'rivetH', [X(0), -TOP - .34, RIV(0)], DOWN).add(cyl(.48, .48, 3, 'y', 16), 'rivetH', [X(0), -TOP + 1.1, RIV(0)]).done(M),
  reedsA: M => drawReeds(M, [1, 2, 3, 4]), reedsB: M => drawReeds(M, [5, 6, 7, 8, 9]),
  blow: M => {
    const s = slab(PT, 1, [...common(), ...TEN.map(i => slot(X(i), RW(i) + .5, BH - LB(i) - .4, BH + .1))]), o = new T.Group(), q = B().add(flat(ext(s, PT, .08, 14)), 'plateTop', [0, CH + PT / 2, 0]).add(brick(92, .03, .55), 'grooveTop', [0, TOP, 10.7]); for (const i of TEN) { pad(q, i, UNDER, X(i), CH, BH); q.add(dome, 'rivetH', [X(i), CH - .34, BH + 1.5], UNDER).add(dome, 'rivetH', [X(i), TOP - .1, BH + 1.5]); }
    o.add(q.done(M)); o.userData.leaves = {}; for (const i of TEN) { const t = calm(tongue(M, i, LB(i), X(i), CH, BH, UNDER)); o.add(t); o.userData.leaves[i] = t.userData.leaf; } o.add(plane(M, 101, 26, 'names', 0, TOP + .015, 0)); return o;
  },
  top: M => { const g = new T.Group(), o = cover(M, 'coverTop', 'cutTop'), d = new T.Mesh(sheet(60, 24, .05).scale(K, K, K), M.smudge); d.position.y = TOP * K; d.userData.noGhost = d.userData.noBox = true; o.add(d); o.userData.smudge = d; return hinge(g, o); },
  tag: M => { const y = TOP + 5.58, o = B().add(lathe([[0, -.5], [.5, -.5], [.5, 0], [3.3, 0], [3.5, .16], [3.5, .62], [3.3, .8], [3, .8], [2.9, .62], [0, .62]], 'y', 56), 'rivetH').add(lathe([[0, .72], [2.6, .72], [2.86, .64], [2.86, .5], [0, .5]].reverse(), 'y', 56), 'enamelC').done(M), i = plane(M, 4.6, 4.6, 'tagInk', 0, .735, 0), g = new T.Group(); const w = new T.Group(); g.add(o, i); g.position.set(35.4 * K, y * K, -2.7 * K); w.add(g); return inside(w); },
  bottom: M => { const g = new T.Group(), o = cover(M, 'coverLow', 'cutLow'); o.rotation.z = PI; g.add(o); return g; },
  boltA: M => B().add(lathe([[0, 0], [2.3, 0], [2.3, .5], [1.9, 1.05], [1, 1.35], [0, 1.42]], 'y', 36), 'boltH').add(brick(3.9, .5, .55), 'dark', [0, 1.24, 0], [0, .5, 0]).add(cyl(1.02, 1.02, 11.6, 'y', 20), 'nutH', [0, -5.8, 0]).done(M), boltB: M => MAKE.boltA(M),
  nutA: M => { const h = new T.Shape([...Array(6)].map((_, i) => new T.Vector2(Math.cos(i * PI / 3) * 2.4, Math.sin(i * PI / 3) * 2.4))); h.holes.push(hole(0, 0, 1.06)); return B().add(flat(ext(h, 1.7, .22, 10)), 'nutH').done(M); }, nutB: M => MAKE.nutA(M),
};
// крышка: передняя кромка сидит в канавке, спина ходит вниз
const hinge = (g, o) => { const p = new T.Group(); p.position.set(0, TOP * K, 10.7 * K); o.position.set(0, -TOP * K, -10.7 * K); p.add(o); g.add(p); g.userData.tilt = p; g.userData.smudge = o.userData.smudge; return g; }, tilt = (o, k) => { o.userData.tilt.rotation.x = k * .17; };

/* ---------- свет в отверстиях, ряды «выдох» и «вдох», дыхание ---------- */
const NOPE = o => { o.traverse(m => { m.userData.noGhost = m.userData.noBox = true; m.castShadow = m.receiveShadow = false; }); return o; };
// n прямоугольников одной сеткой, у каждого свой цвет и прозрачность
function quads(list, map, order) { const g = new T.BufferGeometry(), P = [], U = [], ix = []; list.forEach(([o, u, v], i) => { for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(o.x + u.x * s + v.x * t, o.y + u.y * s + v.y * t, o.z + u.z * s + v.z * t); U.push((s + 1) / 2, (t + 1) / 2); } ix.push(...[0, 1, 2, 0, 2, 3].map(k => k + i * 4)); }); g.setAttribute('position', new T.Float32BufferAttribute(P.map(x => x * K), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(list.length * 16), 4)); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide })); m.renderOrder = order; m.userData.set = (i, c, a) => { const q = g.attributes.color; for (let k = 0; k < 4; k++) q.setXYZW(i * 4 + k, c[0], c[1], c[2], a); q.needsUpdate = true; }; return m; }
const blob = () => texture(64, 64, g => { const c = g.createRadialGradient(32, 32, 2, 32, 32, 32); c.addColorStop(0, 'rgba(255,255,255,1)'); c.addColorStop(.55, 'rgba(255,255,255,.62)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(0, 0, 64, 64); }, { repeat: false });
const lights = () => NOPE(quads([...TEN.map(i => [V(X(i), 0, ZF - 1.6), V(3.4, 0, 0), V(0, 3.6, 0)]), ...TEN.map(i => [V(X(i), 0, (END(i) + ZF) / 2), V(3.4, 0, 0), V(0, 0, -(ZF - END(i)) / 2 * 1.05)])], blob(), 3));
const EL = .66, RU = V(0, Math.cos(EL), -Math.sin(EL)), RF = V(0, Math.sin(EL), Math.cos(EL)), UB = 26, UD = -23.6, PW = 3.85, PH = 6.4, pill = (g, x, y, s) => { g.beginPath(); g.roundRect(x - PW * s, y - PH * s, PW * 2 * s, PH * 2 * s, 2.6 * s); };
const row = draw => texture(1840, 480, (g, w, h) => {      // десять кнопок в ряд; выдох — стрелка от себя, вдох — к себе
  const s = 20, c = draw ? COOL : WARM, y = draw ? 8.6 : 15.4, d = draw ? 1 : -1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = g.lineCap = 'round';
  TEN.forEach(i => { const x = w / 2 + X(i) * s; g.fillStyle = css(c, .13); pill(g, x, y * s, s); g.fill(); g.strokeStyle = css(c, .55); g.lineWidth = 5; pill(g, x, y * s, s * .985); g.stroke(); g.strokeStyle = css(c); g.lineWidth = 11; const a = y * s + d * 3 * s; g.beginPath(); g.moveTo(x - 28, a - d * 15); g.lineTo(x, a + d * 15); g.lineTo(x + 28, a - d * 15); g.stroke(); g.fillStyle = css(c); g.font = `800 92px ${FACE}`; g.fillText(letter((draw ? DRAW : BLOW)[i]), x, y * s - d * 1.7 * s + 5); });
  g.font = `700 84px ${FACE}`; g.fillStyle = css(c); g.fillText(draw ? 'Draw' : 'Blow', w / 2, draw ? h - 86 : 84);
}, { repeat: false });
function rows() {
  const o = new T.Group(), full = texture(160, 256, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 54); g.fill(); }, { repeat: false }), lit = quads([UB, UD].flatMap(u => TEN.map(i => [V(X(i), 0, 0).addScaledVector(RU, u).addScaledVector(RF, 2), V(PW, 0, 0), RU.clone().multiplyScalar(PH)])), full, 11);
  const ink = [0, 1].map(d => { const m = new T.Mesh(new T.PlaneGeometry(92 * K, 24 * K), new T.MeshBasicMaterial({ map: row(d), transparent: true, depthWrite: false, toneMapped: false })), c = RU.clone().multiplyScalar(d ? UD - 3.4 : UB + 3.4).addScaledVector(RF, 2.2); m.position.copy(c).multiplyScalar(K); m.rotation.x = -EL; m.renderOrder = 12; return m; });
  o.add(lit, ...ink); Object.assign(o.userData, { lit, ink }); o.visible = false; return NOPE(o);
}
const NB = 12; function breath() { const m = blob(); return [...Array(NB)].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: m, transparent: true, depthWrite: false, opacity: 0, toneMapped: false })); s.visible = false; s.userData = { t: 1, noGhost: true, noBox: true }; return s; }); }

/* ---------- то, чем работают: палочка, надфиль с тюнером, тряпочка. В координатах перевёрнутой гармошки ---------- */
function aids(M) {
  const root = new T.Group(), stick = B().add(lathe([[0, 0], [.5, .1], [1.1, 2.6], [1.5, 5], [1.5, 44], [1.3, 44.6], [0, 44.6]], 'y', 24), 'stickWood').done(M), file = B().add(ext(poly([[-.9, 0], [.9, 0], [1.6, 6], [1.6, 21], [-1.6, 21], [-1.6, 6]]), .9, .08), 'fileSteel').add(lathe([[0, 19], [1.5, 19], [1.6, 19.6], [1.6, 21], [2.3, 22.8], [2.7, 27], [2.4, 33], [2.8, 38], [2, 40.6], [0, 41]], 'y', 32), 'stickWood').add(cyl(1.68, 1.68, 1.6, 'y', 32), 'rivetH', [0, 20.3, 0]).done(M);
  const gauge = new T.Group(), face = new T.Mesh(new T.CircleGeometry(10.2 * K, 56), M.dialFace), hand = new T.Group(); face.position.z = 2.05 * K; hand.position.set(0, -2.45 * K, 2.5 * K); hand.add(B().add(ext(poly([[-.42, -2], [.42, -2], [.16, 9.6], [-.16, 9.6]]), .22, 0), 'needle').add(cyl(1.05, 1.05, .5, 'z', 24), 'dark').done(M));
  gauge.add(B().add(lathe([[0, -2.4], [11, -2.4], [11.6, -1.8], [11.6, 1.6], [11, 2.5], [10.3, 2.5], [10.1, 1.9], [0, 1.9]], 'z', 72), 'gaugeRim').add(cyl(.95, .95, 15, 'y', 18), 'gaugeRim', [0, -18, -.4]).done(M), face, hand); const foot = B().add(brick(9, 2, 5.4), 'gaugeRim').done(M);
  const cloth = new T.Group(), g = new T.RoundedBoxGeometry(25, 3.6, 17, 10, 1.7), n = 26, p0 = new T.BoxGeometry(25, 3.6, 17, n, 6, 20), p = p0.attributes.position; g.dispose();
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const r = 1.7, c = V(clamp(x, -12.5 + r * 1.9, 12.5 - r * 1.9), clamp(y, -.1, .1), clamp(z, -8.5 + r * 1.9, 8.5 - r * 1.9)), d = V(x, y, z).sub(c), l = Math.max(Math.abs(d.x) / 1.9, Math.abs(d.y), Math.abs(d.z) / 1.9), e = d.lengthSq() ? d.clone().set(d.x / 1.9, d.y, d.z / 1.9).normalize().multiplyScalar(l) : d; x = c.x + e.x * 1.9; y = c.y + e.y; z = c.z + e.z * 1.9; if (y > 0) y += .5 * Math.sin(x * .42 + z * .2) * Math.cos(z * .3) + .9 * Math.exp(-((x + 2) ** 2 + z * z) / 40); p.setXYZ(i, x, y + 1.9, z); }
  p0.computeVertexNormals(); cloth.add(B().add(T.toCreasedNormals(p0, 1.2), 'cloth').done(M));
  root.rotation.z = PI; root.add(stick, file, gauge, foot); for (const o of [stick, file, gauge, foot, cloth]) o.visible = false; const wrap = new T.Group(); wrap.add(root, cloth); NOPE(wrap); return { root: wrap, stick, file, gauge, hand, foot, cloth };
}
const GAUGE = V(33, 21, -19), R0 = flip(X(0), -TOP, RIV(0));

/* ---------- порядок сборки ---------- */
const v = (az, el, r, x = 0, y = 0, z = 0, h = .8) => ({ az, el, r, h, t: at(x, y, z) }), F = [0, 0, 1], U = [0, 1, 0], over = { rot: [0, 0, PI] }, WORK = v(-14, 46, 4.05), NEAR = v(12, 50, 1.3, 38.4, 4, -.6, 1.1), HOME = { ...Object.fromEntries(['comb', 'draw', 'reed', 'rivet', 'reedsA', 'reedsB', 'blow', 'top', 'tag', 'bottom'].map(k => [k, [0, 0, 0]])), pinA: flip(PINS[0][0], 0, PINS[0][1]), pinB: flip(PINS[1][0], 0, PINS[1][1]), boltA: at(-EAR, TOP + CT + .04), boltB: at(EAR, TOP + CT + .04), nutA: at(-EAR, -TOP - CT - .9), nutB: at(EAR, -TOP - CT - .9) }, PLAY = v(0, 37.8, 3.92, 0, -1.6, 0, .8), UNDERV = v(-16, -30, 4.05);
const PIN = { name: 'Brass pin', first: 'brass pins', snd: 'lpick', take: 'lpick', twin: 'pin', needs: ['comb'], ...over, ins: [0, 1.6, 0], show: [.4, .3, .5], view: v(-14, 46, 4.5) }, tapPin = i => ({ d: U, travel: .3, points: [flip(PINS[i][0], -TOP, PINS[i][1])], size: .4, s: .7, task: 'Tap it home', snd: 'tap' });
const BOLT = { name: 'Cover bolt', first: 'cover bolts', snd: 'steel', take: 'steel', twin: 'bolt', needs: ['bottom'], ins: [0, 1.9, 0], show: [.5, .3, .4], view: v(-18, 34, 4.1, 0, 2, 0, .85) }, NUT = { name: 'Nut', first: 'nuts', snd: 'steel', take: 'steel', twin: 'nut', needs: ['boltA', 'boltB'], ins: [0, -1.7, 0], show: [-.7, .4, 0], view: UNDERV, twist: { d: [0, -1, 0], travel: .13, turns: 3, time: 1.2, task: 'Screw it up by hand' } };
const LEVEL = {
  overview: v(-26, 30, 4, 0, 0, 0, .8), title: v(-26, 30, 4.05, 0, 0, 0, .9), play: PLAY, driver: 'driver', idle: 'Take a breath and play', wonTitle: 'It sings!', wonWait: 3.6, won: ['It sings!', 'Ten holes, twenty reeds'],
  trays: [['comb', 'pinA', 'pinB'], ['draw', 'reed', 'rivet'], ['reedsA', 'reedsB'], ['blow', 'top', 'tag'], ['bottom', 'boltA', 'boltB'], ['nutA', 'nutB']], unpack: (s, P, kept) => s.unpack(kept),
  service: [{ turn: { id: 'wipe', var: 'idle', free: true, axis: U, dir: -1, hub: at(0, TOP + 5, 0), dial: at(0, TOP + 7, 0), r: 1.5, reach: 5, turns: 2, clicks: 7, tick: 'zcotton', end: 'zcotton', task: 'Wipe off the fingerprints', tip: 'Rub it in circles', view: v(0, 56, 4, 0, 4, 0, .8) } }],
  start: { touch: true, task: 'Take the first breath', tip: 'Press a hole and hold it', view: PLAY, hub: at(X(3), 0, ZF), axis: F, dial: at(X(3), 0, ZF), r: 1 },
  parts: {
    comb: { name: 'Pear wood comb', task: 'Start with the pear wood comb', tip: 'Ten air channels, open to your lips', first: 'comb', snd: 'hbox', take: 'wood', heavy: true, needs: [], ...over, ins: [0, 1.6, 0], show: [.6, .4, 0], view: WORK },
    pinA: { ...PIN, task: 'Stand a brass pin in it', tip: 'Two of them hold the plates in line', tap: tapPin(0) },
    pinB: { ...PIN, task: 'And one at the other end', tap: tapPin(1) },
    draw: { name: 'Reed plate', task: 'Lay the first plate on the pins', tip: 'One slot over every channel', first: 'reed plate', snd: 'wbezel', take: 'thin', needs: ['pinA', 'pinB'], ...over, ins: [0, 1.6, 0], show: [.8, .3, 0], view: WORK, ...click([0, -.09, 0], { points: PINS.map(([x, z]) => ({ p: flip(x * .97, -TOP, z), d: U })), task: 'Press it down at both ends', time: .3, snd: 'hcover' }) },
    reed: { name: 'Longest reed', task: 'Lay a reed over its slot', tip: 'This one plays the lowest draw note', first: 'reed', snd: 'hreed', take: 'lpick', needs: ['draw'], ...over, ins: [0, 1, 0], show: [.8, .5, 0], view: NEAR, align: { key: 'reedA', axis: U, hub: R0, off: .42, win: .045, teeth: 90, reach: 1.6, guide: [0, 0, .92], marks: [['reed', at(X(0), -TOP - .8, DT - .5)], ['draw', at(X(0), -TOP, DT + 1.7)]], tick: 'wtick', snd: 'lpick', task: 'Turn it to clear the slot', tip: 'It swings through and never touches', view: NEAR } },
    rivet: { name: 'Rivet', task: 'Drop a rivet through its foot', first: 'rivet', snd: 'lpick', take: 'lpick', needs: ['reed'], ...over, ins: [0, 1, 0], show: [.6, .5, 0], view: NEAR, tap: { d: U, travel: .09, points: [flip(X(0), -TOP - .9, RIV(0))], size: .26, s: .5, task: 'Tap the rivet flat', snd: 'tap', end: 'hreed' }, then: s => { s.gauge = 1; s.tune = .08; },
      turn: { key: 'tune', free: true, axis: [0, 0, -1], pitch: .34, win: [.475, .525], good: 'In tune', hub: [GAUGE.x * K, GAUGE.y * K, GAUGE.z * K], r: 1, reach: 2.6, tick: 'hfile', end: 'hreed', task: 'File the reed into tune', tip: 'The tip raises it, the foot lowers it', view: v(-10, 30, 2.05, 32, 13, -6, 1.05) } },
    reedsA: { name: 'Four long reeds', task: 'Set the next four reeds', tip: 'The shorter the reed, the higher it sings', first: 'long reeds', snd: 'hreed', take: 'lpick', needs: ['rivet'], ...over, ins: [0, 1.4, 0], show: [.8, .3, 0], view: v(-6, 48, 2.5, 16, 4, 0, .95), each: o => o.children.map((g, i) => ({ o: g, d: U, len: 1 + i * .5 })) },
    reedsB: { name: 'Five short reeds', task: 'Then the five short ones', first: 'short reeds', snd: 'hreed', take: 'lpick', needs: ['reedsA'], ...over, ins: [0, 1.4, 0], show: [.8, .3, 0], view: v(-10, 48, 2.4, -20, 4, 0, .95), each: o => o.children.map((g, i) => ({ o: g, d: U, len: 1 + i * .45 })), fit: o => raise(o, 1), fitted: o => raise(o, 0),
      press: { points: GAP.map(i => ({ p: flip(X(i), -TOP - 1, DT - 1), d: U })), task: 'Press the high ones to set the gap', tip: 'Too wide wastes air, too tight stays mute', time: .7, snd: 'hreed', move: (o, k, s) => { GAP.forEach((i, n) => { o.userData.leaves[i].userData.up = 1 - k[n]; }); if (s) s.poke = k; } },
      turn: { id: 'over', var: 'idle', free: true, axis: F, dir: 1, hub: [0, 0, 0], dial: at(0, 0, 16), r: 2.4, reach: 5, turns: .5, clicks: 12, tick: 'lpick', end: 'wood', task: 'Turn it over', tip: 'The other plate goes on this side', view: v(0, 20, 4.3, 0, 0, 0, 1) } },
    blow: { name: 'Blow plate', task: 'Lay on the plate with blow reeds', tip: 'Its reeds hide inside the channels', first: 'second plate', snd: 'wbezel', take: 'thin', needs: ['reedsB'], ins: [0, 1.6, 0], show: [-1.95, .35, 0], view: WORK, rock: { axis: F, d: U, a: .02, travel: .1, n: 4, tick: 'thin', snd: 'hcover', task: 'Wiggle it down over the pins' }, bolts: SCREWS.map(([x, z]) => ({ p: at(x, TOP, z), d: U, look: 'slot', s: .5, len: 1.2, view: v(-10, 50, 3.5, 0, 4, 0, .8) })) },
    top: { name: 'Top cover', task: 'Hook the top cover in front', tip: 'Its edge drops into a fine groove', first: 'top cover', snd: 'thin', take: 'thin', needs: ['blow'], ins: [0, 1.6, .5], show: [.5, .4, 0], view: WORK, fit: o => tilt(o, 1), fitted: o => tilt(o, 0), press: { points: [-26, 26].map(x => ({ p: at(x, TOP + 5.4, -9), d: U })), task: 'Press its back edge down', time: .45, snd: 'hcover', move: (o, k) => { tilt(o, 1 - (k[0] + k[1]) / 2); } } },
    tag: { name: 'Key tag', task: 'Press in the key tag', tip: 'This harp plays in the key of C', first: 'key tag', snd: 'lpick', take: 'lpick', needs: ['top'], ins: [0, 1.2, 0], show: [.8, .3, 0], view: v(10, 50, 1.75, 31, 9, -1, 1), ...click([0, .05, 0], { points: [{ p: at(35.4, TOP + 6.2, -2.7), d: U }], task: 'Push it until it clicks', time: .35, snd: 'wbezel' }) },
    bottom: { name: 'Bottom cover', task: 'Now the bottom cover, from below', tip: 'Its curve throws the sound back', first: 'bottom cover', snd: 'thin', take: 'thin', needs: ['tag'], ins: [0, -1.6, .4], show: [-1.75, .35, 0], view: UNDERV, rock: { axis: [1, 0, 0], d: [0, -1, 0], a: .06, travel: .14, n: 4, tick: 'thin', snd: 'hcover', task: 'Rock it into its groove' } },
    boltA: { ...BOLT, task: 'Drop in the two cover bolts' }, boltB: { ...BOLT, task: 'And the second one' },
    nutA: { ...NUT, task: 'A nut for each, from below' }, nutB: { ...NUT, task: 'And the last nut' },
  },
};
LEVEL.order = LEVEL.trays.flat();
const FIRST = LEVEL.order.slice(0, 8), SPOT = { pinA: V(...at(PINS[0][0], 0, PINS[0][1])), pinB: V(...at(PINS[1][0], 0, PINS[1][1])) }, O = V(0, 0, 0);

/* ---------- работа ---------- */
// записи: три опорные ноты по два дубля; берём ближайшую свободную и подгоняем скоростью
const BASE = { hlow: 0, hlow2: 0, hmid: 12, hmid2: 12, hhigh: 24, hhigh2: 24 }, loud = n => mix(.62, .4, clamp(n / 30, 0, 1));
const TIPS = ['Press above the harp to blow', 'Press below it to draw', 'Slide along for a run', 'Between two holes you get a chord', 'Drag down slowly to bend the note'];
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.wah = .3; this.reset(); }
  reset() { this.quiet(); Object.assign(this, { th: 0, w: 0, ready: false, running: false, open: false, idle: 0, turnA: 0, turned: true, reedA: 0, tune: .5, gauge: 0, was: .5, rub: 0, near: 0, way: 1, poke: [0, 0, 0], wipe: 1, dirty: false, circ: 0, breath: 0, fingers: new Map(), v: {}, amp: [Array(10).fill(0), Array(10).fill(0)], clock: 0, last: null, song: null, auto: null, pick: this.pick || 0, msg: null, did: {}, puff: 0, air: 0, bent: 0 }); }
  unpack(kept) { this.turned = kept >= FIRST.length; this.dirty = true; this.wipe = 0; this.tune = .5; }
  stop() { this.running = false; this.quiet(); }
  run() { this.running = true; }
  enter() { this.running = this.open = true; }
  quiet() { for (const k of Object.keys(this.v || {})) this.b.loop(this.v[k].n, 0); this.v = {}; this.fingers?.clear(); this.auto = null; for (const n of ['hlow', 'hlow2']) this.b.loop(n, 0); }
  hand(d, t) { if (t.id === 'over') { this.turnA = clamp(this.turnA + d, PI, TAU); if (this.turnA >= TAU - .02) this.turned = true; } if (t.id === 'wipe') { this.circ += d; this.wipe = clamp(this.wipe + Math.abs(d) / (TAU * 2), 0, 1); } return d; }
  progress() { return Math.min(1, this.air / .7); }
  aim() { return at(X(3), -1.5, ZF); }
  kick() { if (this.ready && !this.running && !this.auto) this.playback([{ i: 3, draw: false, len: 1.2 }], 60, 'kick'); }

  /* ---------- звук: язычок отвечает в тот же миг, как палец коснулся ---------- */
  tones() { const m = new Map(); for (const f of this.fingers.values()) for (const i of f.on) m.set((f.draw ? 'd' : 'b') + i, { i, draw: f.draw, n: (f.draw ? DRAW : BLOW)[i] - (f.draw ? f.bend * BEND[i] : 0), bend: f.draw ? f.bend * BEND[i] : 0, vol: f.vol ?? 1 }); return m; }
  sing() {
    const want = this.tones(), b = this.b; for (const k of Object.keys(this.v)) if (!want.has(k)) { b.loop(this.v[k].n, 0); delete this.v[k]; }
    const busy = new Set(Object.values(this.v).map(q => q.n)), many = Math.max(1, want.size) ** -.42; for (const [k, q] of want) { let s = this.v[k]; if (!s) { const n = Object.keys(BASE).filter(x => !busy.has(x)).sort((x, y) => Math.abs(BASE[x] - q.n) - Math.abs(BASE[y] - q.n))[0]; if (!n) continue; busy.add(n); s = this.v[k] = { n, t: 0 }; this.last = q; this.heard(q); } s.q = q; const w = this.wah, wv = (1 - Math.cos(this.clock * TAU * 4.3)) / 2, env = 1 + .22 * Math.exp(-s.t * 14); b.loop(s.n, loud(q.n) * many * q.vol * env * (1 - w * .62 * wv) * (1 - .12 * q.bend), 2 ** ((q.n - BASE[s.n]) / 12) * (1 + w * .006 * Math.sin(this.clock * TAU * 4.3))); if (Math.abs(q.bend) > .3) this.did.bend = true; }
    if (want.size) { const q = [...want.values()].at(-1); this.now = q; if (this.fingers.has('auto') && !this.running) return; if (want.size > 1) this.did.chord = true; }
  }
  // новая нота: песня ждёт именно её
  heard(q) { this.puff = 0; if (this.fingers.has('auto')) return; this.did[q.draw ? 'draw' : 'blow'] = true; const s = this.song; if (!s || s.end) return; const w = s.notes[s.k]; if (w.i !== q.i || w.draw !== q.draw || s.at === this.clock) return; s.at = this.clock; s.k++; if (s.k >= s.notes.length) { s.end = 1.1; } }
  playback(notes, bpm, id) { this.quiet(); let t = 0; this.auto = { id, t: 0, k: -1, list: notes.map(n => { const o = { ...n, t0: t, t1: t + n.len * 60 / bpm }; t = o.t1; return o; }), end: t }; }
  act() { if (this.song || this.auto) { this.song = null; this.quiet(); return; } this.song = { ...SONGS[this.pick], k: 0 }; this.pick = (this.pick + 1) % SONGS.length; this.msg = null; }
  listen() { this.msg = null; if (this.auto) { this.quiet(); return; } const s = this.song || SONGS[this.pick]; if (this.song) { this.song.k = 0; this.song.end = 0; } this.playback(s.notes, s.bpm, 'listen'); this.auto.name = s.name; }
  say(t, left = 5) { this.msg = { t, left }; }
  teach() { this.tip = ((this.tip ?? -1) + 1) % TIPS.length; this.say(TIPS[this.tip], 6); }
  read() { const s = this.song, q = this.last; if (this.auto?.name) return [['Song', this.auto.name], ['Note', `${this.auto.k + 1} of ${this.auto.list.length}`]]; if (s && !s.end) return [['Song', s.name], ['Note', `${s.k + 1} of ${s.notes.length}`]]; return q ? [['Hole', String(q.i + 1)], ['Breath', q.draw ? 'Draw' : 'Blow'], ['Note', note(Object.keys(this.v).length ? this.now.n : q.n)]] : [['Hole', '–'], ['Breath', '–'], ['Note', '–']]; }
  lesson() {
    if (this.msg) return this.msg.t; const s = this.song, d = this.did; if (this.auto) return this.auto.id === 'reward' ? 'That was you. Now with a wah' : this.auto.id === 'listen' ? 'Listen first, then press Song' : 'Hear it sing';
    if (s) { if (s.end) return 'Every note in place'; const w = s.notes[s.k]; return `${w.draw ? 'Draw' : 'Blow'} ${w.i + 1}`; }
    return !d.blow ? 'Press a hole to blow' : !d.draw ? 'Press below the harp to draw' : !d.slide ? 'Slide along for a run' : !d.bend ? 'Drag down slowly to bend it' : 'Press Song and follow the light';
  }
  key(k, down, rep) {      // цифры — выдох, ряд QWERTY под ними — вдох, с Shift вдох тянется вниз
    const low = k.toLowerCase(), a = '1234567890'.indexOf(k), b = 'qwertyuiop'.indexOf(low), i = a >= 0 ? a : k.length === 1 ? b : -1; if (i < 0) return false; const id = 'key' + (a >= 0 ? a : low); if (rep) return true; if (!down) { this.fingers.delete(id); this.sing(); return true; }
    if (this.auto) this.quiet(); for (const f of this.fingers.values()) f.draw = a < 0; this.fingers.set(id, { on: [i], draw: a < 0, bend: k !== low ? 1 : 0 }); this.sing(); return true;
  }

  /* ---------- палец: отверстие по горизонтали, выше губ — выдох, ниже — вдох, ещё ниже — бенд ---------- */
  spot(x, y, h) {
    const line = (y0, z0) => { const a = h.px(V(...at(X(0), y0, z0))), b = h.px(V(...at(X(9), y0, z0))), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy); return { L, t: ((x - a.x) * dx + (y - a.y) * dy) / L / L * 9, d: ((y - a.y) * dx - (x - a.x) * dy) / L }; }, lips = line(-3.6, ZF); if (lips.L < 150) return null;
    const mm = lips.L / (STEP * 9), row = u => { const c = RU.clone().multiplyScalar(u).addScaledVector(RF, 2); return line(c.y, c.z); }, far = row(lips.d > 0 ? UD : UB), k = clamp(Math.abs(lips.d) / Math.max(1, Math.abs(lips.d - far.d)), 0, 1);      // ряды кнопок ближе или дальше губ, поэтому шаг у них свой
    return { t: mix(lips.t, far.t, k), d: lips.d / mm };
  }
  touch(x, y, h) {
    const s = this.spot(x, y, h); if (!s || s.t < -.8 || s.t > 9.8 || s.d < -46 || s.d > 27) return null; if (this.auto) this.quiet(); h.buzz(6);
    const id = Symbol(), f = { on: [], draw: s.d > 0, bend: 0, y0: s.d, first: null }; for (const g of this.fingers.values()) g.draw = f.draw; const set = q => { const i = clamp(Math.round(q.t), 0, 9), o = q.t - i, on = Math.abs(o) > .37 && q.t > 0 && q.t < 9 ? [i, i + Math.sign(o)].sort((a, b) => a - b) : [i], same = on.join() === f.on.join(); f.on = on; f.first ??= i; if (Math.abs(i - f.first) > 2) this.did.slide = true; return same; };
    set(s); this.fingers.set(id, f); this.sing(); const me = this;
    return { tap: true, many: true, move(x, y) { const q = me.spot(x, y, h); if (!q || !me.fingers.has(id)) return; const was = f.draw; if (f.draw ? q.d < -1.5 : q.d > 1.5) f.draw = !f.draw; const same = set(q); if (!same || f.draw !== was) { f.y0 = Math.max(q.d, 0); if (f.draw !== was) for (const g of me.fingers.values()) g.draw = f.draw; h.buzz(4); } f.y0 = Math.min(f.y0, q.d); f.bend = f.draw ? ease((q.d - f.y0 - 4) / 15) : 0; me.sing(); }, up() { me.fingers.delete(id); me.sing(); } };
  }

  step(dt) {
    const b = this.b; this.clock += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; for (const s of Object.values(this.v)) s.t += dt;
    const A = this.auto; if (A) { A.t += dt; const k = A.list.findIndex(n => A.t < n.t1), n = A.list[k]; if (k < 0) { this.fingers.delete('auto'); this.auto = null; this.sing(); if (A.id === 'reward') { this.song = null; this.say('Press Song for another tune', 7); } } else { if (k !== A.k) { this.fingers.delete('auto'); this.sing(); A.k = k; this.fingers.set('auto', { on: n.on || [n.i], draw: n.draw, bend: 0, vol: .92 }); } else if (A.t > n.t1 - Math.min(.05, (n.t1 - n.t0) * .25)) this.fingers.delete('auto'); } }
    const s = this.song; if (s?.end && !s.done && !this.fingers.size && (s.end -= dt) <= 0) { s.end = 1; s.done = true; const w = this.wah; this.playback(s.notes, s.bpm, 'reward'); this.auto.name = s.name; this.auto.wah = w; this.wah = Math.max(.7, w); this.keep = w; } if (this.keep != null && !this.auto) { this.wah = this.keep; this.keep = null; }
    if (this.fingers.size || Object.keys(this.v).length) this.sing(); const on = Object.keys(this.v).length > 0; this.breath += ((on ? 1 : 0) - this.breath) * (1 - Math.exp(-dt * 14));
    if (this.ready && !this.running) { if (on) this.air += dt; if (this.air > .7 && !this.over) { this.over = true; this.running = true; b.started(); this.encore = .9; } }
    if (this.encore > 0 && (this.encore -= dt) <= 0 && !this.fingers.size) this.playback([{ i: 3, len: .5 }, { i: 4, len: .5 }, { i: 5, len: .5 }, { i: 6, len: 1 }, { i: 5, len: .5 }, { i: 6, on: [3, 4, 5, 6], len: 2.4 }].map(n => ({ draw: false, ...n })), 150, 'won');
    for (const [r, list] of this.amp.entries()) for (let i = 0; i < 10; i++) { const q = this.v[(r ? 'd' : 'b') + i], other = r ? this.v['b' + i] : this.v['d' + i], goal = q ? 1 : other?.q?.bend > .3 ? .6 : 0; list[i] += (goal - list[i]) * (1 - Math.exp(-dt * (goal > list[i] ? 30 : 9))); if (list[i] < .004) list[i] = 0; }      // на бенде поют оба язычка отверстия
    this.tuning(dt); if (this.breath > .3 && (this.puff -= dt) <= 0) { this.puff = .085; this.exhale(); }
  }
  // настройка: язычок звучит рядом с эталоном, и чем ближе тон, тем медленнее они бьются
  tuning(dt) {
    const d = this.tune - this.was; this.was = this.tune; if (!this.gauge) return; if (Math.abs(d) > 1e-5) { this.rub = .5; this.way = Math.sign(d); } this.rub = Math.max(0, this.rub - dt); this.near = Math.abs(this.tune - .5) < .03 ? this.near + dt : 0; if (this.near > 1.1) this.gauge = Math.max(0, this.gauge - dt * 3); const g = this.gauge * (this.rub > 0 || this.near ? 1 : .35), r = 2 ** (2 / 12); this.b.loop('hlow', .3 * g, r); this.b.loop('hlow2', .42 * g, r * 2 ** ((this.tune - .5) * 2.6 / 12));
  }
  exhale() { const pool = this.p.comb.obj.userData.air, list = Object.values(this.v).map(s => s.q); if (!list.length) return; const q = list[Math.random() * list.length | 0], s = pool.find(x => x.userData.t >= 1); if (s) Object.assign(s.userData, { t: 0, x: X(q.i) + (Math.random() - .5) * 5, draw: q.draw, s: 7 + Math.random() * 5 }); }

  /* ---------- вид ---------- */
  pose(dt) {
    const o = this.p, live = id => o[id].placed && !o[id].loose; if (dt === 0) { this.turned = o.blow.placed || o.blow.loose; this.turnA = this.turned ? TAU : PI; } else if (!this.turned) { if (this.turnA < PI) this.turnA = Math.min(PI, this.turnA + dt * 5); } else if (this.turnA < PI) this.turnA = 0;
    const A = this.turnA, F = Q(A), H = V(...R0); for (const id of FIRST) if (live(id)) { o[id].obj.position.copy(SPOT[id] || O).applyQuaternion(F); o[id].obj.quaternion.copy(F); }
    if (this.reedA && live('reed')) { const q = Q(this.reedA, UPV); o.reed.obj.position.copy(H).sub(H.clone().applyQuaternion(q)); o.reed.obj.quaternion.copy(q).multiply(F); }
    const draw = i => i === 0 ? o.reed.obj.userData.leaf : (i < 5 ? o.reedsA : o.reedsB).obj.userData.leaves[i], shake = i => Math.sin(this.clock * (96 + i * 7)); for (const i of TEN) { const a = o.blow.obj.userData.leaves[i], c = draw(i); a.rotation.x = -this.amp[0][i] * .1 * shake(i); c.rotation.x = -(c.userData.up || 0) * .13 - this.amp[1][i] * .1 * shake(i); } if (this.gauge && this.rub > 0) draw(0).rotation.x = -.05 * shake(0);
    const u = o.comb.obj.userData, a = u.aid; this.tools(o, a); const smudge = o.top.obj.userData.smudge; smudge.visible = this.dirty && this.wipe < .99 && !this.ready; smudge.material.opacity = .62 * (1 - this.wipe); this.ink(o); this.guides(u, dt || 0);
    a.cloth.visible = this.dirty && live('nutA') && live('nutB') && !this.ready; if (a.cloth.visible) { const t = this.circ; a.cloth.position.set(Math.cos(t) * 25 * K, (TOP + 5.7) * K, (-2 - Math.sin(t) * 3.6) * K); a.cloth.rotation.y = Math.sin(t) * .3; }
    for (const s of u.air) { const d = s.userData; if (d.t < 1 && dt > 0) d.t += dt * 1.5; s.visible = d.t < 1; if (!s.visible) continue; const k = d.draw ? 1 - d.t : d.t, w = Math.sin(PI * d.t); s.position.set((d.x + Math.sin(d.t * 5 + d.x) * 1.2) * K, (d.draw ? 1.5 : 4 + k * 11) * K, (d.draw ? ZF + 1 + k * 15 : -13 - k * 9) * K); s.scale.setScalar(d.s * (.5 + d.t * .8) * K); s.material.color.setRGB(...(d.draw ? COOL : WARM)); s.material.opacity = .16 * w; }
  }
  tools(o, a) {
    const n = this.poke.findIndex(k => k > 0 && k < 1), on = n >= 0 && o.reedsB.placed && !this.turned; a.stick.visible = on; if (on) { const k = this.poke[n], i = GAP[n]; a.stick.rotation.set(.5, 0, -.35); a.stick.position.set(-X(i) * K, (TOP + .9 + (1 - k) * 1.7 + 3 * Math.max(0, 1 - k * 6) * 1) * K, (DT - 1.2) * K); }
    const g = this.gauge * (o.rivet.placed && !this.turned ? 1 : 0), G = ease(g); a.gauge.visible = a.foot.visible = a.file.visible = g > .01; if (g <= .01) return; a.gauge.position.copy(GAUGE).multiplyScalar(K); a.gauge.rotation.x = -.42; a.gauge.scale.setScalar(Math.max(.01, G)); a.foot.position.set(GAUGE.x * K, 3.4 * K, (GAUGE.z + 5.2) * K); a.foot.scale.setScalar(Math.max(.01, G)); a.hand.rotation.z = -(clamp(this.tune, 0, 1) - .5) * 2 * .86 + (this.rub > 0 ? .012 * Math.sin(this.clock * 60) : 0);
    const z = this.way > 0 ? DT - 2.2 : HD(0) + 2, st = this.rub > 0 ? Math.sin(this.tune * 150) * 2.2 : 0; this.fz = mix(this.fz ?? z, z, .2); a.file.position.set((-X(0) + st * .35) * K, (TOP + 1.15 + (this.rub > 0 ? 0 : 2.4)) * K, (this.fz + st) * K); a.file.rotation.set(1.18, 0, -.5, 'YXZ'); a.file.rotation.y = .62; a.file.scale.setScalar(Math.max(.01, G));
  }
  ink(o) { const m = o.top.obj.userData.tilt; let s; m.traverse(c => { if (c.isMesh && !c.userData.ink && !c.userData.noBox) s ||= c.material; }); const a = s.transparent ? s.opacity : 1; m.traverse(c => { if (c.userData.ink) c.material.opacity = Math.max(.35, a); }); }
  guides(u, dt) {
    const m = this.p.comb.obj.matrixWorld.elements, eye = V(m[2], m[6], m[10]).normalize(), face = clamp((eye.dot(RF) - .94) / .03, 0, 1), show = this.ready || this.open ? face : 0; this.seen = (this.seen ?? 0) + (show - (this.seen ?? 0)) * (1 - Math.exp(-dt * 9)); const k = this.seen, R = u.rows; R.visible = k > .02; const s = this.song, w = s && !s.end && !this.auto ? s.notes[s.k] : null, beat = .5 + .5 * Math.sin(this.clock * 6);
    for (const r of [0, 1]) { const c = r ? COOL : WARM; for (const i of TEN) { const n = w && w.i === i && w.draw === !!r, a = this.amp[r][i] * (this.v[(r ? 'd' : 'b') + i] ? 1 : .5); R.userData.lit.userData.set(r * 10 + i, c, k * Math.min(.9, a * .42 + (n ? .2 + .34 * beat : 0))); } R.userData.ink[r].material.opacity = k * (w && w.draw !== !!r ? .42 : 1); }
    for (const i of TEN) { const b = this.amp[0][i], d = this.amp[1][i], n = w && w.i === i ? .3 + .4 * beat : 0, c = d > b || n && w.draw ? COOL : WARM, a = Math.max(b, d, n); u.glow.userData.set(i, c, a * .85); u.glow.userData.set(10 + i, c, Math.max(b, d) * .7); } u.glow.visible = true;
  }
}

export const harmonica = {
  id: 'harmonica', short: 'Harmonica', name: 'Blues Harp', about: 'Ten holes, twenty reeds', price: 0, rate: 0, still: true, words: { apart: 'The harmonica will come apart into pieces.', go: 'Play it', take: 'thin', heavy: 'wood' }, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['coverTop', 'plateTop', 'grooveTop'], body: { c: [0, 0, 0], w: 7.5, d: 2, low: .8 },
  sounds: 'hlow hlow2 hmid hmid2 hhigh hhigh2 hbreath hreed hfile hcover hbox wood lpick thin tap wbezel wtick wscrew wtight steel twist tight creak zcotton rail wrong bell'.split(' '), note: 'Blow and draw play two different reeds',
  controls: [{ label: 'Wah', min: 0, max: 1, step: .01, value: .3, set: (s, x) => { s.wah = x; s.keep = null; } }, { label: 'Song', act: s => s.act(), get: s => s.song || s.auto ? 'Stop' : 'Song' }, { label: 'Listen', act: s => s.listen() }, { label: 'See inside' }],
};
