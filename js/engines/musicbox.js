// Музыкальная шкатулка с заводной пружиной. Устройство по патенту US 461633 (полый валик со штифтами, стальной гребень со свинцом на басах, воздушный тормоз), размеры условные.
// Миллиметры. X — ось валика (слева регулятор, справа пружина и ключ), Y вверх, гребень спереди.
import * as T from '../../vendor/three.js';
import { cyl, lathe, ext, tube, brick, rounded, link, spring, tubePath, poly, hole, gearShape, Coil, Build } from '../kit.js';
import { caps, loadCaps, matcap, texture, inked } from '../materials.js';
import { TUNES, TEETH, PITCH } from './tunes.js';

const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, K = .05, V = (x, y, z) => new T.Vector3(x, y, z);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, at = (x, y, z) => [x * K, y * K, z * K];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

const AY = 17, AZ = -8, R = 11, TIP = 12.3, BETA = 4.5 * RAD, BITE = 6 * RAD, N = TEETH.length, X0 = -29.2, PT = 2.2, SHIFT = .72, tx = i => X0 + i * PT;      // ось валика, радиусы, угол срыва зубчика
const G1 = 44, G2 = 12, GM = .7, WZ = AZ + (G1 + G2) * GM / 2, WW = 30, WM = .55, FZ = WZ + WW * WM / 2 + 1.5, FX = -39, GX = -45, TOP = 37, TURN = 22;      // шестерни регулятора; TURN — секунд на оборот
const X = [0, PI / 2, 0], ZY = [0, -PI / 2, 0], XZ = [PI / 2, 0, 0], AX = at(0, AY, AZ), HINGE = [TOP, -36], WIDE = 104 * RAD;

function looks(M) {
  if (M.walnutB) return; const metal = (n, grain, o) => matcap(n, { grain, shade: [.56, .54, .5], ...o }), wood = o => matcap('wood', { lacquer: true, shade: [.5, .46, .44], ...o });
  Object.assign(M, {
    walnutB: wood({ map: M.walnut.map }), mapleB: wood({ map: M.maple.map, shade: [.56, .5, .46] }), bedB: metal('brassSatin', [.1, .05, 34], { tint: [1.14, 1.1, 1.02], shade: [.55, .5, .42] }), nickel: metal('satin', [.16, .08, 30], { tint: [1.36, 1.33, 1.24] }), ironB: matcap('blackAlu', { grain: [.08, .04, 34], tint: [2.1, 2.05, 2], shade: [.62, .62, .64] }), drumB: metal('brass', [.12, .05, 40], { tint: [1.06, 1.05, 1.02], shade: [.55, .5, .42] }), gearB: metal('brass', [.05, .02, 30], { shade: [.55, .5, .42] }),
    pinS: matcap('polish', { tint: [1.4, 1.4, 1.42], shade: [.6, .6, .62] }), combS: metal('satin', [.13, .07, 34], { tint: [1.4, 1.41, 1.45] }), lead: matcap('zinc', { tint: [.74, .74, .78], shade: [.6, .6, .62] }), shaftS: metal('ground', [.05, .025, 40], { tint: [1.1, 1.1, 1.12] }), ribbonB: matcap('blueSteel', { grain: [.06, .03, 30], tint: [1.25, 1.25, 1.3], shade: [.55, .55, .6], side: T.DoubleSide }),
    fanB: matcap('gilt', { tint: [1.2, 1.15, 1.05], shade: [.6, .54, .46] }), ruby: matcap('ruby', { tint: [1.7, 1.3, 1.4], shade: [.85, .8, .8] }), feltG: matcap('silicone', { tint: [.62, .34, .4], shade: [.42, .34, .36] }), paneG: matcap('ground', { glass: true, color: 0xb4d2da, transparent: true, opacity: .42, depthWrite: false }), dark: matcap('blackAlu', { tint: [.3, .28, .26], shade: [.8, .8, .8] }),
    inlay: inked(1240, 720, (g, W, H) => {      // инкрустация: рамка и роза ветров
      g.lineWidth = 7; g.strokeRect(70, 70, W - 140, H - 140); g.lineWidth = 3; g.strokeRect(92, 92, W - 184, H - 184); for (const [x, y] of [[70, 70], [W - 70, 70], [70, H - 70], [W - 70, H - 70]]) { g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x + 34, y); g.lineTo(x, y + 34); g.lineTo(x - 34, y); g.fill(); }
      g.translate(W / 2, H / 2); g.lineWidth = 6; for (const r of [205, 188]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.lineWidth = 3; } for (let i = 0; i < 16; i++) { const r = i % 2 ? 96 : i % 4 ? 132 : 178; g.save(); g.rotate(i * PI / 8); g.beginPath(); g.moveTo(0, -r); g.lineTo(i % 2 ? 13 : 24, -(i % 2 ? 40 : 46)); g.lineTo(0, 0); g.fill(); g.globalAlpha = .45; g.beginPath(); g.moveTo(0, -r); g.lineTo(-(i % 2 ? 13 : 24), -(i % 2 ? 40 : 46)); g.lineTo(0, 0); g.fill(); g.restore(); }
    }, [1.2, .9, .56]),
  });
}

/* ---------- детали ---------- */
const plate = (pts, d, x, holes = []) => [Object.assign(poly(pts), { holes: holes.map(h => hole(...h)) }), d, x];      // пластина поперёк оси: точки (z, y)
const FOOT = { brL: [[-28.4, -16], [-28.4, 6]], brM: [[27.6, -16], [27.6, 0]], brR: [[53, -17], [53, 1]], cage: [[-53.9, 1], [-53.9, 24.5]] }, PINS = [[-26.5, 23.4], [14.5, 21]], STOPW = [-32.6, 26.4];
const bracket = (M, [shape, d, x], feet, extra) => { const b = B().add(ext(shape, d, .25, 24), 'bedB', [x, 0, 0], ZY), dir = Math.sign(feet[0][0] - x); for (const [fx, fz] of feet) b.add(brick(Math.abs(fx - x) + 2.2, 2.2, 7), 'bedB', [(fx + x) / 2 + dir * 1.1, 1.1, fz]); extra?.(b); return b.done(M); };
const saw = (n, r, d) => { const s = new T.Shape(); for (let i = 0; i < n; i++) { const a = i / n * TAU, q = (i + .86) / n * TAU; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * (r - d), Math.sin(a) * (r - d)); s.lineTo(Math.cos(q) * r, Math.sin(q) * r); } return s; };
const toothL = i => 14.5 - i / (N - 1) * 6.5;
const MAKE = {
  bed: M => { const s = rounded(-56.3, -27, 54, 28.5, 4), b = B(); s.holes.push(hole(...STOPW, 1.25)); for (const [x, z] of [...FOOT.brL, ...FOOT.brM, ...FOOT.brR, ...FOOT.cage]) s.holes.push(hole(x, z, .7)); for (const [x, z] of PINS) b.add(cyl(1.2, 1.2, 3.6, 'y', 20), 'shaftS', [x, 1.4, z]); b.add(ext(s, 3, .35, 10), 'nickel', [0, -1.5, 0], XZ); for (const x of [-47, 47]) for (const z of [-22, 23]) if (x > 0 || z < 0) b.add(cyl(2, 2, .3, 'y', 20), 'dark', [x, .02, z]); b.add(tube(1, 2.6, 0, 2.4, 'y', 24), 'gearB', [FX, 0, FZ]); return b.done(M); },
  brL: M => bracket(M, plate([[-20, 0], [18, 0], [18, 9], [16, 22], [6, 27], [-14, 27], [-20, 21]], 2.6, -33, [[AZ, AY, 1.8], [WZ, AY, 1.4]]), FOOT.brL, b => { b.add(tube(1.8, 3.6, -34.8, -31.2, 'x', 28), 'gearB', [0, AY, AZ]).add(tube(1.4, 2.8, -34.8, -31.2, 'x', 24), 'gearB', [0, AY, WZ]); }),
  brM: M => bracket(M, plate([[-20, 0], [4, 0], [4, 20], [-1, 27], [-15, 27], [-20, 20]], 2.4, 22, [[AZ, AY, 1.8]]), FOOT.brM, b => { b.add(tube(1.8, 3.6, 20.4, 23.6, 'x', 28), 'gearB', [0, AY, AZ]); }),
  brR: M => bracket(M, plate([[-21, 0], [5, 0], [5, 22], [0, 31], [-16, 31], [-21, 22]], 2.6, 48, [[AZ, AY, 2.6]]), FOOT.brR, b => { b.add(tube(2.6, 5, 46.5, 49.8, 'x', 28), 'gearB', [0, AY, AZ]); }),
  cyl: M => {       // полый валик: все три мелодии рядом, сдвигом на доли шага
    const b = B(), hw = PT * N / 2 + 1.2, cx = tx((N - 1) / 2); b.add(lathe([[R - .8, -hw], [R, -hw], [R, hw], [R - .8, hw], [R - .8, -hw]], 'x', 72), 'drumB', [cx, 0, 0]);
    for (const s of [-1, 1]) { const c = new T.Shape(); c.absarc(0, 0, R - .7, 0, TAU, false); for (let i = 0; i < 5; i++) c.holes.push(hole(Math.cos(i * TAU / 5) * 6.6, Math.sin(i * TAU / 5) * 6.6, 2.3)); b.add(ext(c, 1.2, .1, 40), 'gearB', [cx + s * (hw - 1), 0, 0], X); } b.add(cyl(1.7, 1.7, 77.7, 'x', 24), 'shaftS', [-11.35, 0, 0]);
    const pin = new T.CylinderGeometry(.2, .3, 1.5, 6); TUNES.forEach((t, k) => t.ev.forEach(e => { const a = BETA - e.p * TAU, r = R + .55; b.add(pin, 'pinS', [tx(e.i) + (k - 1) * SHIFT, r * Math.sin(a), r * Math.cos(a)], [PI / 2 - a, 0, 0]); })); return b.done(M);
  },
  gear: M => { const s = gearShape(G1, GM, 0); s.holes.push(hole(0, 0, 1.7)); for (let i = 0; i < 6; i++) s.holes.push(hole(Math.cos(i * PI / 3) * 8.4, Math.sin(i * PI / 3) * 8.4, 2.9)); return B().add(ext(s, 2.2, .1, 8), 'gearB', [GX, 0, 0], X).add(tube(1.7, 3.6, GX - 5.4, GX + 2.8, 'x', 28), 'gearB').add(dot(), 'mark', [GX - 1.2, 0, 13]).done(M); },
  wheel2: M => { const s = gearShape(G2, GM, PI / G2), w = gearShape(WW, WM, 0); w.holes.push(...[0, 1, 2, 3].map(i => hole(Math.cos(i * PI / 2) * 5, Math.sin(i * PI / 2) * 5, 1.8))); return B().add(ext(s, 4, .1, 8), 'shaftS', [GX, 0, 0], X).add(ext(w, 2, .1, 8), 'gearB', [FX, 0, 0], X).add(tube(1.2, 2.6, FX - 1.8, FX + 1.8, 'x', 24), 'gearB').add(cyl(1.2, 1.2, 19, 'x', 20), 'shaftS', [-42.2, 0, 0]).add(dot(.62), 'mark', [GX - 2.1, 0, -2.7]).done(M); },
  worm: M => { const n = 90, p = [...Array(n)].map((_, i) => { const a = i / (n - 1) * TAU * 5; return [Math.cos(a) * 1.75, -4.4 + i / (n - 1) * 8.8, Math.sin(a) * 1.75]; }), b = B().add(cyl(1.25, 1.25, 11, 'y', 20), 'shaftS', [0, 0, 0]).add(tubePath(p, .42, 160, 6), 'shaftS').add(cyl(.75, .75, 27, 'y', 16), 'shaftS', [0, -1.2, 0]).add(tube(.7, 1.9, 5, 6.4, 'y', 24), 'gearB'); for (const s of [-1, 1]) b.add(ext(rounded(0, -2.9, 5.6, 2.9, .8), .35, .05, 6), 'fanB', [s * .6, 9, 0], [0, s > 0 ? .3 : PI + .3, 0]); return b.done(M); },
  cage: M => bracket(M, plate([[-3, 0], [28.5, 0], [28.5, 29], [14, 29], [14, 25], [4, 22], [-3, 10]], 2.4, -49.6, [[WZ, AY, 1.2]]), FOOT.cage.map(([x, z]) => [x, z]), b => { b.add(brick(5, 4, 8), 'bedB', [-48.1, 27, FZ]).add(tube(1.2, 2.8, -51.7, -50.6, 'x', 24), 'gearB', [0, AY, WZ]); }),
  jewel: M => B().add(brick(15, 2.6, 8), 'bedB', [FX - 4.5, 30.3, FZ]).add(tube(.8, 2.8, 31.5, 32.3, 'y', 28), 'gearB', [FX, 0, FZ]).add(lathe([[0, 0], [1.7, 0], [1.6, .5], [.9, .8], [0, .9]], 'y', 24), 'ruby', [FX, 31.7, FZ]).done(M),
  barrel: M => B().add(lathe([[1.7, 26], [13, 26], [13.4, 26.4], [13.4, 44.6], [12.4, 44.6], [12.4, 28], [1.7, 28], [1.7, 26]], 'x', 72), 'drumB').add(tube(1.7, 4, 24, 26.2, 'x', 28), 'gearB').add(brick(2.4, 1.4, 1.4), 'shaftS', [29, 11.6, 0]).done(M),
  mspring: M => { const o = new T.Group(), c = new Coil(M.ribbonB, 460, 14, K); c.set(2.9, 12.1, 9, 0, 0); c.mesh.rotation.y = PI / 2; o.add(c.mesh); o.userData.coil = c; return o; },
  arbor: M => B().add(cyl(2.5, 2.5, 22, 'x', 28), 'shaftS', [39, 0, 0]).add(brick(12, 3.1, 3.1), 'shaftS', [55, 0, 0]).add(brick(3, .8, 1.4), 'shaftS', [36, 2.8, 0]).done(M),
  cap: M => { const s = new T.Shape(); s.absarc(0, 0, 13.4, 0, TAU, false); s.holes.push(hole(0, 0, 2.7)); return B().add(ext(s, 1.2, .3, 48), 'nickel', [45.2, 0, 0], X).add(tube(2.7, 4.4, 44.8, 46.4, 'x', 28), 'gearB').done(M); },
  ratchet: M => { const s = saw(20, 9, 1.7); s.holes.push(poly([[-1.6, -1.6], [-1.6, 1.6], [1.6, 1.6], [1.6, -1.6]])); return B().add(ext(s, 1.8, .1, 6), 'shaftS', [51.4, 0, 0], X).done(M); },
  click: M => B().add(ext(link(0, 0, 2.2, -5.6, -4.6, .9, [[0, 0, .9]]), 1.8, .15), 'combS', [51.4, 0, 0], ZY).add(tubePath([[51.4, 1.4, 1.2], [51.4, 3.6, -1], [51.4, 3.4, -5], [51.4, .4, -5.6]], .3, 24, 6), 'shaftS').done(M),
  block: M => { const b = B(), s = poly([[-30.4, 27], [18.4, 27], [18.4, 13.2], [-30.4, 20]]); s.holes.push(...PINS.map(q => hole(...q, 1.25))); b.add(ext(s, 15.4, .3, 4), 'ironB', [0, 7.7, 0], XZ); return b.done(M); },
  comb: M => {      // гребень: корни зубчиков идут наискось, у басов снизу свинец
    const o = new T.Group(), s = poly([[-30.4, 27], [18.4, 27], [18.4, 4.5 + toothL(N - 1)], [-30.4, 4.5 + toothL(0)]]), b = B().add(ext(s, 1.3, .12, 4), 'combS', [0, 16.1, 0], XZ), t = o.userData.teeth = []; o.add(b.done(M));
    for (let i = 0; i < N; i++) { const L = toothL(i), z = AZ + TIP * Math.cos(BETA) + .02, root = z + L, q = B().add(ext(poly([[-.24, 0], [.24, 0], [.82, 4], [.82, L + .8], [-.82, L + .8], [-.82, 4]]), 1.1, .06, 2), 'combS', [0, 0, -L], XZ); if (i < 11) q.add(brick(1.5, 3.4 - i * .22, 4.6 - i * .2), 'lead', [0, -2 + i * .1, -L + 5.6]); const g = q.done(M); g.position.set(tx(i) * K, 16.1 * K, root * K); o.add(g); t.push(g); }
    return o;
  },
  stopw: M => B().add(tube(0, 2.6, 0, 1.6, 'y', 24), 'gearB').add(cyl(1.3, 1.3, 27, 'y', 20), 'shaftS', [0, 13.5, 0]).add(cyl(1.2, 1.2, 2.8, 'y', 20), 'shaftS', [0, -1.4, 0]).add(ext(link(0, 0, 2, -7.4, 0, .9), 1.2, .1), 'gearB', [0, 25.6, 0], XZ).add(cyl(.7, .7, 9, 'y', 14), 'shaftS', [0, 30.5, 0]).add(lathe([[0, 34.4], [1.5, 34.8], [1.7, 35.8], [1.2, 36.6], [0, 36.8]], 'y', 20), 'gearB').done(M),
  box: M => {
    const W = 62, D = 36, w = rounded(-W, -D, W, D, 4); w.holes.push(rounded(-W + 4, -D + 4, W - 4, D - 4, 1.5, T.Path)); const l = rounded(-W + 3.9, -D + 3.9, W - 3.9, D - 3.9, 1.6); l.holes.push(rounded(-W + 5.2, -D + 5.2, W - 5.2, D - 5.2, 1, T.Path));
    const b = B().add(ext(w, TOP + 5, .3, 10), 'walnutB', [0, (TOP - 5) / 2, 0], XZ).add(ext(rounded(-W - 2, -D - 2, W + 2, D + 2, 5), 6.4, 1.4, 10), 'walnutB', [0, -8, 0], XZ).add(ext(l, 36.5, .1, 6), 'mapleB', [0, 13.85, 0], XZ).add(brick(114, .8, 62), 'feltG', [0, -4, 0]);
    for (const [x, z] of [[-47, -22], [47, -22], [47, 23], [-47, 23]]) b.add(cyl(3, 3, .8, 'y', 20), 'rubber', [x, -3.4, z]);
    b.add(tube(3, 6.4, W - .2, W + 1, 'x', 40), 'gearB', [0, AY, AZ]).add(cyl(3.1, 3.1, .3, 'x', 28), 'dark', [W + .1, AY, AZ]).add(ext(rounded(-5, -7, 5, 7, 2), 1, .3, 8), 'gearB', [0, 27, D + .3]).add(cyl(1.1, 1.1, .3, 'z', 18), 'dark', [0, 28.4, D + .9]).add(brick(.9, 4, .3), 'dark', [0, 26, D + .9]);
    return b.done(M);
  },
  glass: M => B().add(ext(Object.assign(rounded(-56.6, -30.6, 56.6, 30.6, 1), { holes: [hole(...STOPW, 2.3)] }), 1.4, .15, 16), 'paneG', [0, 32.9, 0], XZ).add(lathe([[0, 33.5], [2.6, 33.5], [2.9, 34.1], [1.6, 34.7], [1.8, 35.8], [0, 36.2]], 'y', 28), 'gearB', [44, 0, 22]).done(M),
  lid: M => {       // начало координат в оси петель
    const b = B().add(ext(rounded(-62, -36, 62, 36, 4), 6.4, 1.5, 10), 'walnutB', [0, 3.3, 36], XZ).add(ext(rounded(-56.8, -30.8, 56.8, 30.8, 1.5), .5, .1, 6), 'mapleB', [0, .05, 36], XZ).add(ext(rounded(-4.4, -4, 4.4, 4, 1.6), 1, .3, 8), 'gearB', [0, 2.6, 72.3]); for (const x of [-38, 38]) b.add(brick(16.6, 4.6, 1), 'gearB', [x, 2.9, -.4]);
    const o = b.done(M), h = B(), m = new T.Mesh(new T.PlaneGeometry(116 * K, 67 * K), M.inlay); for (const x of [-38, 38]) h.add(brick(17, 5.4, 1), 'gearB', [x, -2.9, -.4]).add(cyl(1.5, 1.5, 17, 'x', 20), 'gearB', [x, .2, -.7]); o.add(o.userData.hinge = h.done(M));      // петли крепятся к коробке и остаются на месте m.rotation.x = -PI / 2; m.position.set(0, 6.56 * K, 36 * K); m.userData.noGhost = m.userData.ink = true; o.add(m);
    const c = document.createElement('canvas'); c.width = 900; c.height = 420; const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const card = new T.Mesh(new T.PlaneGeometry(75 * K, 35 * K), matcap('porcelain', { map, shade: [.72, .72, .72], polygonOffset: true, polygonOffsetFactor: -2 })); card.rotation.x = PI / 2; card.position.set(0, -.3 * K, 36 * K); card.userData.noGhost = true; o.add(card);
    o.userData.card = k => { const g = c.getContext('2d'), t = TUNES[k]; g.fillStyle = '#f4ead2'; g.fillRect(0, 0, 900, 420); g.strokeStyle = '#8a6a35'; g.lineWidth = 6; g.strokeRect(24, 24, 852, 372); g.lineWidth = 2; g.strokeRect(36, 36, 828, 348); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a2a18'; g.font = 'italic 700 104px Georgia,"Times New Roman",serif'; g.fillText(t.name, 450, 176); g.font = '400 42px Georgia,"Times New Roman",serif'; g.fillText(t.by, 450, 276); g.fillStyle = '#8a6a35'; for (let i = 0; i < 3; i++) { g.globalAlpha = i === k ? 1 : .3; g.beginPath(); g.arc(450 + (i - 1) * 40, 338, 9, 0, TAU); g.fill(); } g.globalAlpha = 1; map.needsUpdate = true; }; o.userData.card(0); return o;
  },
  key: M => { const w = new T.Shape(); w.absellipse(0, 0, 8.4, 7, 0, TAU, false, 0); w.holes.push(hole(0, 0, 3.9)); const b = B().add(tube(1.7, 3.1, 0, 14, 'x', 32), 'gearB').add(lathe([[0, 13.6], [3.6, 13.6], [4, 14.2], [3.6, 17], [2, 18], [0, 18]], 'x', 32), 'gearB'); for (const s of [-1, 1]) b.add(ext(w, 2.2, .7, 40), 'gearB', [19.6, s * 8, 0]); return b.done(M); },
};
const dot = (r = .9) => { const g = new T.CylinderGeometry(r, r, .3, 20); g.rotateZ(PI / 2); return g; };
const feet = s => M => { const o = new T.Group(); for (const z of [-31, 31]) { const g = B().add(lathe([[0, -8.6], [2.6, -8.6], [4.6, -7], [5.2, -4.6], [4.4, -2.2], [3, -1.2], [4.4, -.4], [4.4, 0], [0, 0], [0, -8.6]], 'y', 32), 'gearB').add(cyl(1, 1, 3.8, 'y', 16), 'shaftS', [0, 1.8, 0]).done(M); g.position.set(s * 56 * K, 0, z * K); o.add(g); } return o; };
MAKE.feet1 = feet(-1); MAKE.feet2 = feet(1);
const HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, [0, 0, 0]])), CLICK = [AY + 11.2, AZ + 5.6];
for (const k of ['cyl', 'gear', 'barrel', 'arbor', 'cap', 'ratchet']) HOME[k] = AX; Object.assign(HOME, { mspring: at(36.6, AY, AZ), wheel2: at(0, AY, WZ), worm: at(FX, AY, FZ), click: at(0, ...CLICK), stopw: at(STOPW[0], 0, STOPW[1]), feet1: at(0, -11.2, 0), feet2: at(0, -11.2, 0), lid: at(0, ...HINGE), key: at(58, AY, AZ) });

/* ---------- порядок сборки ---------- */
const v = (az, el, r, x = 0, y = 14, z = 0, h = 1.05) => ({ az, el, r, h, t: at(x, y, z) }), UP = [0, 1, 0], screw = (list, s = .52) => list.map(([x, z]) => ({ p: at(x, 2.2, z), d: UP, s, look: 'slot' }));
const LEFT = v(58, 22, 3.1, -30, 15, 0), RIGHT = v(-50, 24, 3.2, 34, 15, -4), TOPV = v(-14, 46, 3.5, -8, 14, 6), WHOLE = v(-24, 34, 6.1, 0, 14, 0);
const LEVEL = {
  overview: v(-26, 32, 5.2, 5, 28, -8, 1.12), title: v(-24, 32, 4.9, 6, 28, -10, 1.25), play: v(-12, 50, 4.9, 6, 24, -6, 1.02), idle: 'Wind the key and open the lid', driver: 'flat', flips: [], wonTitle: 'It plays', wonWait: 3, won: ['It plays', 'Every pin plucks one tooth of the comb'],
  trays: [['bed', 'brL', 'cyl', 'brM'], ['barrel', 'mspring', 'arbor', 'cap'], ['brR', 'ratchet', 'click'], ['block', 'comb', 'wheel2', 'gear'], ['cage', 'worm', 'jewel'], ['stopw', 'box', 'glass'], ['lid', 'feet1', 'feet2'], ['key']],
  service: [], unpack: s => { s.lidGoal = 0; },
  start: { task: 'Wind it up', tip: 'Turn the key clockwise', view: v(-62, 14, 4, 40, 18, -4), hub: at(74, AY, AZ), axis: [1, 0, 0], dial: at(78, AY, AZ), dialR: 1.35, r: 1.9, dir: -1, oneway: true },
  parts: {
    bed: { name: 'Bedplate', task: 'Start with the bedplate', tip: 'Drag the part up to its outline', first: 'bedplate', snd: 'brass', take: 'brass', heavy: true, needs: [], ins: [0, 1.6, 0], show: [.5, -.5, 0], view: v(-24, 34, 4.5, 0, 4, 0) },
    brL: { name: 'Left bearing', task: 'Stand the left bearing', first: 'left bearing', snd: 'mesh', take: 'brass', needs: ['bed'], ins: [0, 1.8, 0], show: [.3, -.8, 0], view: v(-38, 30, 3.5, -26, 12, 0), bolts: screw(FOOT.brL) },
    cyl: { name: 'Pinned cylinder', task: 'Slide in the pinned cylinder', tip: '323 pins, three tunes', first: 'cylinder', snd: 'case', take: 'brass', heavy: true, slow: true, needs: ['brL'], ins: [2.6, 0, 0], show: [.3, -.6, 0], view: v(-22, 26, 4, -4, 14, 0) },
    brM: { name: 'Middle bearing', task: 'Close the cylinder with the next bearing', first: 'middle bearing', snd: 'mesh', take: 'brass', needs: ['cyl'], ins: [1.8, 0, 0], show: [.3, -.8, 0], view: v(-36, 28, 3.4, 16, 13, -2), rock: { axis: [0, 1, 0], d: [1, 0, 0], a: .07, travel: .2, hub: at(22, AY, AZ), n: 4, tick: 'mesh', snd: 'mesh', task: 'Ease it over the end of the shaft' }, bolts: screw(FOOT.brM) },
    barrel: { name: 'Spring barrel', task: 'Put the spring barrel on the shaft', first: 'spring barrel', snd: 'brass', take: 'brass', heavy: true, needs: ['brM'], ins: [2, 0, 0], show: [.2, -.9, 0], view: RIGHT, tap: { points: [at(28, AY, AZ)], d: [1, 0, 0], travel: .16, hits: 3, end: 'brass', task: 'Tap it onto the shaft' } },
    mspring: { name: 'Mainspring', task: 'Lay in the mainspring', first: 'mainspring', snd: 'thin', needs: ['barrel'], ins: [1.5, 0, 0], show: [0, -.9, 0], view: v(-62, 16, 2.7, 38, 17, -8), turn: { key: 'coil', pitch: .36, win: [.96, 1.01], axis: [1, 0, 0], hub: at(46, AY, AZ), reach: 3, hum: 'wwind', end: 'wbridge', task: 'Coil the mainspring', tip: 'Turn until it drops into the barrel', good: 'It’s in', view: v(-68, 16, 2.7, 38, 17, -8) } },
    arbor: { name: 'Winding shaft', task: 'Push the winding shaft through', first: 'winding shaft', snd: 'rail', needs: ['mspring'], ins: [1.8, 0, 0], show: [.3, -.5, 0], view: RIGHT },
    cap: { name: 'Barrel cap', task: 'Press on the barrel cap', first: 'barrel cap', snd: 'lid', take: 'brass', needs: ['arbor'], ins: [1.2, 0, 0], show: [.2, -.9, 0], view: RIGHT, tap: { points: [90, 210, 330].map(a => at(45.9, AY + Math.sin(a * RAD) * 12, AZ + Math.cos(a * RAD) * 12)), d: [1, 0, 0], travel: .09, hits: 2, end: 'wbezel', task: 'Tap the cap in around its rim' } },
    brR: { name: 'Right bearing', task: 'Stand the right bearing', first: 'right bearing', snd: 'mesh', take: 'brass', needs: ['cap'], ins: [1.5, 0, 0], show: [.3, -.8, 0], view: v(-48, 26, 3.2, 40, 15, -4), bolts: screw(FOOT.brR) },
    ratchet: { name: 'Ratchet wheel', task: 'Slip on the ratchet wheel', first: 'ratchet wheel', snd: 'thin', needs: ['brR'], ins: [1.2, 0, 0], show: [.2, -.9, 0], view: v(-62, 18, 2.5, 48, 18, -6) },
    click: { name: 'Click', task: 'Fit the click', tip: 'It keeps the spring from unwinding', first: 'click', snd: 'wtick', needs: ['ratchet'], ins: [1.2, 0, 0], show: [.2, -.8, 0], view: v(-62, 18, 2.3, 48, 20, -4), bolts: [{ p: at(52.4, ...CLICK), d: [1, 0, 0], s: .44, look: 'slim' }],
      turn: { var: 'ka', free: true, axis: [1, 0, 0], dir: -1, hub: at(51, AY, AZ), dial: at(58, AY, AZ), r: 1, reach: 2.6, turns: 1, clicks: 20, tick: 'cratch', end: 'tight', task: 'Try the ratchet', tip: 'Turn it clockwise, listen to the click', view: v(-66, 16, 2.4, 48, 18, -6) } },
    block: { name: 'Comb base', task: 'Set the comb base', first: 'comb base', snd: 'base', take: 'steel', heavy: true, needs: ['click'], ins: [0, 1.7, 0], show: [.5, -.5, 0], view: v(-16, 36, 4, -5, 10, 8), tap: { points: [at(-23, 15.4, 23.4), at(11, 15.4, 21)], d: UP, travel: .09, hits: 2, end: 'base', task: 'Tap it down onto its two pins' } },
    comb: { name: 'Steel comb', task: 'Lay the comb on its base', tip: 'Long teeth are low notes, short ones are high', first: 'comb', snd: 'mtine', take: 'steel', slow: true, needs: ['block'], ins: [0, 1.5, 0], show: [.8, -.3, 0], view: v(-12, 48, 3.5, -5, 14, 8), bolts: [[-22, 23.6], [-6, 23.2], [10, 22.6]].map(([x, z]) => ({ p: at(x, 16.8, z), d: UP, s: .62, len: 1.52, look: 'slot' })) },
    wheel2: { name: 'Second wheel', task: 'Slide in the second wheel', first: 'second wheel', snd: 'camgear', take: 'brass', needs: ['comb'], ins: [-1.6, 0, 0], show: [.2, .9, 0], view: LEFT },
    gear: { name: 'Great wheel', task: 'Fit the great wheel beside it', first: 'great wheel', snd: 'camgear', take: 'brass', needs: ['wheel2'], ins: [-1.8, 0, 0], show: [.2, .9, 0], view: LEFT,
      align: { key: 'w2Off', axis: [1, 0, 0], hub: at(GX, AY, WZ), off: .95, lift: .5, dir: [-1, 0, 0], teeth: G2, win: .09, reach: 1.9, guide: [0, .9, 1], marks: [['gear', at(GX - 1.4, 0, 13)], ['wheel2', at(GX - 2.2, 0, -2.7)]], tick: 'tooth', snd: 'mesh', task: 'Bring the dots together', tip: 'Turn the small gear with your finger', view: v(74, 14, 2.1, -44, 17, 4) },
      bolts: [{ p: at(GX - 5.45, AY, AZ), d: [-1, 0, 0], s: .5, look: 'slot', host: P => P.gear.obj, view: v(66, 18, 2.6, -46, 17, -4) }],
      turn: { var: 'ph', free: true, axis: [1, 0, 0], dir: -1, hub: at(GX, AY, AZ), dial: at(-54, AY, AZ), r: 1.15, reach: 3, turns: .55, clicks: 80, end: 'mesh', task: 'Play it by hand', tip: 'Turn the wheel, the pins pluck the comb', view: v(44, 38, 3.9, -16, 15, 2) } },
    cage: { name: 'Governor bridge', task: 'Stand the governor bridge', tip: 'It holds the second wheel', first: 'governor bridge', snd: 'wbridge', take: 'brass', needs: ['gear'], ins: [-1.6, 0, 0], show: [.2, .9, 0], view: v(48, 28, 3.1, -44, 16, 8), bolts: screw(FOOT.cage, .4) },
    worm: { name: 'Worm and fan', task: 'Drop in the worm with its fan', tip: 'Air slows the fan and sets the tempo', first: 'worm', snd: 'thin', needs: ['cage'], ins: [0, 1.7, 0], show: [.2, .4, 0], view: v(38, 26, 2.7, -40, 19, 12), twist: { d: UP, travel: .3, turns: 3, time: 1.7, task: 'Thread it down along the wheel' } },
    jewel: { name: 'Ruby bearing', task: 'Cap the fan with its ruby bearing', first: 'ruby bearing', snd: 'wtick', take: 'brass', needs: ['worm'], ins: [0, 1.4, 0], show: [.5, .4, 0], view: v(34, 38, 2.5, -42, 24, 14), bolts: [-2.3, 2.3].map(z => ({ p: at(-47.6, 31.6, FZ + z), d: UP, s: .36, len: .75, look: 'slim' })) },
    stopw: { name: 'Stop lever', task: 'Fit the stop lever', tip: 'The lid pushes it and the fan stops', first: 'stop lever', snd: 'wtight', needs: ['jewel'], ins: [0, 1.6, 0], show: [.2, .4, 0], view: v(14, 36, 3, -34, 18, 14), tap: { points: [at(STOPW[0], 36.8, STOPW[1])], d: UP, travel: .13, hits: 3, s: .7, end: 'wtight', task: 'Tap its post into the bedplate' } },
    box: { name: 'Walnut box', task: 'Bring up the walnut box', first: 'walnut box', snd: 'pillar', take: 'wood', heavy: true, slow: true, needs: ['stopw'], ins: [0, -3, 0], show: [.4, -.5, 0], view: v(-24, 24, 5, 0, 6, 0), bolts: [[-47, -22], [47, -22], [47, 23], [-47, 23]].map(([x, z]) => ({ p: at(x, -11.4, z), d: [0, -1, 0], s: .7, len: .78, look: 'slot', view: v(-20, -38, 4.9, 0, 0, 0) })) },
    glass: { name: 'Glass pane', task: 'Lay the glass over the movement', first: 'glass pane', snd: 'glass', take: 'glass', needs: ['box'], ins: [0, 1.6, 0], show: [.6, -.4, 0], view: v(-20, 44, 4.7, 0, 20, 0) },
    lid: { name: 'Lid', task: 'Hang the lid', first: 'lid', snd: 'pillar', take: 'wood', heavy: true, needs: ['glass'], ins: [0, 2, 0], show: [.6, -.4, 0], view: v(-24, 32, 4.9, 0, 18, 0), bolts: [-44, -32, 32, 44].map(x => ({ p: at(x, TOP - 3.4, -36.92), d: [0, 0, -1], s: .4, look: 'slim', view: v(162, 22, 4.7, 0, 22, 0) })) },
    feet1: { name: 'Brass feet', task: 'Screw in the brass feet', first: 'brass feet', snd: 'wtight', take: 'brass', twin: 'feet', needs: ['lid'], ins: [0, -1.3, 0], show: [.3, .3, 0], view: v(-24, -20, 5, 0, 8, 0), each: o => o.children.map((g, i) => ({ o: g, d: [0, -1, 0], len: 1.3, p: at(-56, -19.8, i ? 31 : -31) })), twist: { each: true, travel: .2, turns: 3, time: .9, task: 'Screw in each foot' } }, feet2: { name: 'Brass feet', task: 'Two more', first: 'brass feet', snd: 'wtight', take: 'brass', twin: 'feet', needs: ['lid'], ins: [0, -1.3, 0], show: [.3, .3, 0], view: v(24, -20, 5, 0, 8, 0), each: o => o.children.map((g, i) => ({ o: g, d: [0, -1, 0], len: 1.3, p: at(56, -19.8, i ? 31 : -31) })), twist: { each: true, travel: .2, turns: 3, time: .9, task: 'Screw in each foot' } },
    key: { name: 'Winding key', task: 'Push the key onto the shaft', first: 'key', snd: 'mesh', take: 'brass', needs: ['feet1', 'feet2'], ins: [1.7, 0, 0], show: [.2, -.5, .3], view: v(-54, 16, 4.2, 30, 16, -4), rock: { axis: [1, 0, 0], d: [1, 0, 0], a: .32, travel: .24, n: 4, tick: 'wtick', snd: 'mesh', task: 'Wiggle it onto the square', tip: 'Turn it left and right' } },
  },
};
LEVEL.order = LEVEL.trays.flat();

/* ---------- кинематика и музыка ---------- */
const XX = V(1, 0, 0), WMAX = 6, PER = .8;      // сколько оборотов ключа держит пружина и сколько валика даёт один
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, ph: 0, tune: 0, slide: -1, wind: 0, ka: 0, kv: 0, lid: 1, lidGoal: 1, coil: 0, w2Off: 0, tempo: 1, vib: Array(N).fill(0), amp: Array(N).fill(0), clock: 0, cur: 0, clk: 0, msg: null, played: 0 }); this.p.lid.obj.userData.card(0); }
  stop() { this.running = false; }
  run() { this.running = true; this.lid = this.lidGoal = 1; this.wind = WMAX; this.w = 1 / TURN; }
  enter() { this.wind = Math.min(this.wind, 3.2); this.seek(0); this.lidGoal = 1; }
  seek(p) { this.ph = p; this.cur = 0; }
  hand(d) { this.roll(Math.abs(d) / TAU, 0); return d; }
  kick(d) { if (!this.ready || this.running) return; this.turnKey(d); if (this.wind >= 3) { this.running = true; this.seek(0); this.lidGoal = 1; this.b.sound('creak', .35, 1.3); this.b.started(); } }
  turnKey(d) { if (this.wind >= WMAX) { if (!this.full) { this.full = true; this.b.sound('tight', .5); this.b.buzz(30); } return; } this.full = false; this.wind = Math.min(WMAX, this.wind + d / TAU); this.ka += d; const c = Math.floor(this.ka / TAU * 20); if (c !== this.clk) { this.clk = c; this.b.sound('cratch', .5); this.b.buzz(4); } }
  progress() { return clamp(this.wind / 3, 0, 1); }

  pluck(i, v = 1, late = 0) { const f = PITCH[i], low = f < 640; this.b.sound(low ? 'mlow' : 'mtine', v * (low ? 1.25 : 1), f / (low ? 343.6 : 1046.5), late); this.amp[i] = v; this.vib[i] = this.clock; }
  roll(d, dt) {      // повернуть валик на d оборота; каждый штифт срывает зубчик точно в свой момент
    const ev = TUNES[this.tune].ev, from = this.ph, base = Math.floor(from); let to = from + d; for (let g = 0; g < 400; g++) { const e = ev[this.cur % ev.length], at = base + e.p + (this.cur >= ev.length ? 1 : 0); if (at > to) break; if (at >= from) this.pluck(e.i, e.v, dt ? (at - from) / d * dt : 0); this.cur++; }
    this.ph = to; if (Math.floor(to) > base) { this.cur = Math.max(0, this.cur - ev.length); this.played++; }
  }
  next() { this.tune = (this.tune + 1) % 3; this.seek(0); this.w = 0; this.b.sound('wbridge', .7); this.b.buzz(14); this.p.lid.obj.userData.card(this.tune); if (!this.lidGoal) this.flip(); }
  flip() { this.lidGoal = this.lidGoal ? 0 : 1; this.b.sound(this.lidGoal ? 'creak' : 'lid', .4, 1.2); this.b.buzz(10); }
  teach() { this.msg = { t: 'Tap the comb with your finger. It has 22 teeth, you can play your own tune', left: 6 }; }
  read() { return [['Tune', TUNES[this.tune].name], ['Spring', this.wind < .05 ? 'Empty' : `${this.wind.toFixed(1)} turns`]]; }
  lesson() {
    if (this.msg) return this.msg.t; if (!this.lidGoal) return 'The lid holds the fan. Tap it and the music goes on'; if (this.wind < .05) return 'The spring has run down. Swipe the key on the right to wind it';
    if (this.wind < 1) return 'The spring is getting weak. Swipe the key on the right'; return this.played % 2 ? 'Tap the comb: all 22 teeth are yours to play' : `${TUNES[this.tune].by}. ${TUNES[this.tune].ev.length} pins play it`;
  }

  touch(x, y, hand) {
    const key = hand.px(V(76 * K, AY * K, AZ * K)), me = this; if (Math.hypot(key.x - x, key.y - y) < 58) { let px = x, py = y; hand.buzz(5); return { move(x, y) { me.turnKey(Math.min(.9, Math.hypot(x - px, y - py) / (hand.ppu * .42))); px = x; py = y; }, up() {} }; }
    const r = hand.ray(x, y), o = r.origin, d = r.direction, hit = h => { const t = (h * K - o.y) / d.y; return t > 0 ? [(o.x + d.x * t) / K, (o.z + d.z * t) / K] : null; };
    if (!this.lidGoal) { const h = hit(TOP + 6); return h && Math.abs(h[0]) < 62 && Math.abs(h[1]) < 36 ? { orbit: true, move() {}, up(m) { if (!m) me.flip(); } } : null; }
    const tooth = (x, y) => { const q = hand.ray(x, y), t = (16.7 * K - q.origin.y) / q.direction.y, X = (q.origin.x + q.direction.x * t) / K, Z = (q.origin.z + q.direction.z * t) / K, i = Math.round((X - X0) / PT); return t > 0 && Z > 1 && Z < 28 && i > -2 && i <= N ? clamp(i, 0, N - 1) : -1; };
    let last = tooth(x, y); if (last >= 0) { this.pluck(last); hand.buzz(5); return { move(x, y) { const i = tooth(x, y); if (i >= 0 && i !== last) { const s = Math.sign(i - last); for (let k = last + s, n = 0; n < Math.abs(i - last) && n < 6; k += s, n++) me.pluck(k, .8, n * .012); hand.buzz(3); last = i; } }, up() {} }; }
    const c = hand.px(this.p.lid.obj.localToWorld(V(0, 0, 36 * K)).applyMatrix4(this.p.lid.obj.parent.matrixWorld.clone().invert())); return Math.hypot(c.x - x, c.y - y) < 80 ? { orbit: true, move() {}, up(m) { if (!m) me.flip(); } } : null;
  }

  step(dt) {
    this.clock += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; if (this.lid !== this.lidGoal) { const was = this.lid; this.lid = clamp(this.lid + Math.sign(this.lidGoal - this.lid) * dt / .9, 0, 1); if (!this.lid && was) { this.b.sound('pillar', .8); this.b.shake(.25); } }
    const go = this.running && this.lid > .3 && this.wind > 0, force = clamp(.45 + this.wind * .55, 0, 1), goal = go ? this.tempo * force / TURN : 0; this.w += (goal - this.w) * (1 - Math.exp(-dt * (go ? 5 : 16))); if (!go && this.w < .0004) this.w = 0;
    if (this.w) { const d = this.w * dt; this.roll(d, dt); this.wind = Math.max(0, this.wind - d / PER); } this.b.loop('mfan', this.w * TURN * .22, .8 + this.w * TURN * .3); this.slide += (this.tune - 1 - this.slide) * (1 - Math.exp(-dt * 12)); this.flash = 0;
  }
  // штифт подводит зубчик снизу, потом срыв и затухающая дрожь
  pose() {
    const o = this.p, live = id => o[id].placed && !o[id].loose, spin = (id, a) => { if (live(id)) o[id].obj.quaternion.setFromAxisAngle(XX, a); }, a = -this.ph * TAU, sh = -this.slide * SHIFT * K;
    if (live('cyl')) { spin('cyl', a); o.cyl.obj.position.x = sh; } spin('gear', a); spin('barrel', a); spin('cap', a); if (live('wheel2')) o.wheel2.obj.quaternion.setFromAxisAngle(XX, -a * G1 / G2 + this.w2Off); if (live('worm')) o.worm.obj.rotation.set(0, a * G1 / G2 * WW, 0);
    spin('arbor', -this.ka); spin('ratchet', -this.ka); if (live('click')) o.click.obj.quaternion.setFromAxisAngle(XX, .11 * Math.max(0, 1 - ((this.ka / TAU * 20) % 1) * 1.15)); if (live('key')) o.key.obj.quaternion.setFromAxisAngle(XX, -this.ka);
    if (o.comb.placed || o.cyl.placed) { const ev = TUNES[this.tune].ev, up = this.up ||= []; up.length = 0; if (o.comb.placed && o.cyl.placed) for (let j = this.cur; j < this.cur + 14; j++) { const e = ev[j % ev.length], rem = (e.p + (j >= ev.length ? 1 : 0) + Math.floor(this.ph) - this.ph) * TAU; if (rem > BITE) break; if (rem >= 0) up[e.i] = Math.max(up[e.i] || 0, TIP * (Math.sin(BETA - rem) - Math.sin(BETA - BITE))); } o.comb.obj.userData.teeth.forEach((t, i) => { const q = this.clock - this.vib[i], y = up[i] || (q < .7 && this.amp[i] ? Math.sin(q * 95) * .7 * this.amp[i] * Math.exp(-q * 6) : 0); t.rotation.x = y / toothL(i); }); }
    const l = ease(this.lid); if (live('lid')) { o.lid.obj.rotation.set(-l * WIDE, 0, 0); o.lid.obj.userData.hinge.rotation.x = l * WIDE; } if (live('stopw')) o.stopw.obj.rotation.set(0, (o.lid.placed ? l : 1) * -.75, 0);
    const s = o.mspring; if (s.placed) { const c = o.arbor.placed || this.running ? 1 : this.coil; if (c !== this.c0) { this.c0 = c; s.obj.userData.coil.set(2.6 + (1 - c) * 1, 12.1 + (1 - c) * 3.4, 6 + c * 3, 0, 0); } s.obj.position.x = s.home.x + (s.loose ? 0 : (1 - clamp((c - .82) / .14, 0, 1)) * 13 * K); }
  }
}

export const musicbox = {
  id: 'musicbox', short: 'Music Box', words: { apart: 'The music box will come apart into pieces.', go: 'Play', take: 'wpick', heavy: 'steel' }, name: 'Music Box', about: 'Three tunes on one cylinder', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['walnutB', 'mapleB', 'feltG'], body: { c: at(0, 16, 0), w: 7, d: 4.2, low: 3.1 },
  sounds: 'tap twist brass mesh case thin rail lid wbezel wtick wtight wbridge tight cratch base camgear tooth pillar wood glass wwind creak steel coin wrong wscrew mtine mlow mfan'.split(' '), note: 'Movement drawn after US patent 461,633. The music is in the public domain',
  controls: [{ label: 'Tempo', min: .6, max: 1.6, step: .01, value: 1, set: (s, x) => { s.tempo = x; } }, { label: 'X-ray' }, { label: 'Next tune', act: s => s.next() }, { label: 'Lid', act: s => s.flip(), get: s => s.lidGoal ? 'Close the lid' : 'Open the lid' }],
};
