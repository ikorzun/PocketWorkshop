// «Curta», тип I: карманный арифмометр Курта Херцштарка. Размеры в миллиметрах сняты с заводских чертежей Contina (10.001–10.245) и с общего разреза 10.242.
// Y — главная ось, ноль на донышке, ручка сверху. Угол φ в градусах считается от зрителя (+Z) вправо; первый ползунок справа, дальше влево через 20°.
import * as T from '../../vendor/three.js';
import { cyl, lathe, ext, turned, tubePath, gearShape, spring, inside, click, Build } from '../kit.js';
import { caps, loadCaps, matcap, texture } from '../materials.js';
import { turnPlan, SET, RES, CNT, digits, number } from './curta-math.js';

const BRAND = true;      // надпись CURTA и текст донышка; false — без чужого знака
const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, K = .1, STEP = 20;
const B = () => new Build(K), sin = a => Math.sin(a * RAD), cos = a => Math.cos(a * RAD), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const P = (r, a, y = 0) => [r * sin(a), y, r * cos(a)], W = (r, a, y = 0) => P(r, a, y).map(v => v * K), V = (x, y, z) => new T.Vector3(x, y, z);
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

// где что стоит: ползунки и оси результата идут от +70° влево, счётчик — сзади
const SETA = i => 70 - i * STEP, RESA = j => 70 - j * STEP, CNTA = k => -170 - k * STEP, POSTS = [88, 198, -110], FEET = [-20, 160], REV = 142, CRANK = 100, CARRY = [...Array(10)].map((_, i) => 60 - i * STEP).concat([...Array(5)].map((_, i) => 180 - i * STEP));
const AXES = [...Array(RES)].map((_, i) => RESA(i)).concat([...Array(CNT)].map((_, i) => CNTA(i)));

/* ---------- отделка ---------- */
function looks(M) {
  if (M.curA) return; const metal = (n, grain, o) => matcap(n, { grain, shade: [.56, .56, .58], ...o });
  const black = () => metal('blackAlu', [.16, .05, 40], { tint: [1.9, 1.9, 1.96], shade: [.62, .62, .64] });
  Object.assign(M, {
    curA: metal('alu', [.17, .07, 34], { tint: [1.2, 1.2, 1.21] }), curF: metal('satin', [.13, .07, 30], { tint: [1.32, 1.33, 1.36] }), nickel: metal('satin', [.1, .06, 44], { tint: [1.28, 1.24, 1.12] }),
    curS: metal('ground', [.05, .025, 40], { tint: [1.1, 1.1, 1.12], shade: [.55, .56, .6] }), gilded: matcap('brass', { grain: [.05, .02, 30], shade: [.55, .5, .42] }), leaf: matcap('brassSatin', { grain: [.14, .06, 30], tint: [1.12, 1.08, 1], shade: [.55, .5, .42] }),
    blackS: black(), houseA: black(), sleeveA: black(), ringA: matcap('blackAlu', { tint: [2, 2, 2.06], shade: [.6, .6, .62] }), knurl: matcap('blackAlu', { tint: [2, 2, 2.06], shade: [.6, .6, .62] }),
    semi: metal('blackAlu', [.3, .06, 26], { tint: [1.45, 1.45, 1.5], shade: [.62, .62, .64] }), gloss: matcap('lacquer', { tint: [1.05, 1.05, 1.08], shade: [.7, .7, .72] }), silver: metal('satin', [.12, .06, 30], { tint: [1.5, 1.5, 1.52] }), chrome: matcap('polish', { tint: [1.35, 1.35, 1.38], shade: [.6, .6, .62] }),
    redA: matcap('redAlu', { tint: [1.7, 1.25, 1.2], shade: [.65, .6, .6] }), hole: matcap('blackAlu', { tint: [.28, .28, .3], shade: [.8, .8, .8] }), whiteP: matcap('porcelain', { tint: [1.2, 1.18, 1.12], shade: [.75, .75, .75] }),
    rollN: matcap('porcelain', { map: strip(false), tint: [1.2, 1.2, 1.18], shade: [.7, .7, .7] }), rollS: matcap('porcelain', { map: strip(true), tint: [1.2, 1.2, 1.18], shade: [.7, .7, .7] }),
  });
}
// лента цифр вокруг барабанчика
const strip = back => texture(1280, 208, (g, w, h) => { g.fillStyle = '#232326'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 150px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; for (let c = 0; c < 10; c++) g.fillText(back ? (10 - c) % 10 : c, c * 128 + 64, 158); });
const inked = (w, h, draw) => matcap('porcelain', { map: texture(w, h, (g, W, H) => { g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, W, H); }, { repeat: false }), transparent: true, tint: [1.15, 1.15, 1.12], shade: [.72, .72, .72], polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });

/* ---------- кирпичики: всё вокруг вертикальной оси ---------- */
const bx = (x, y, z) => { const g = new T.BoxGeometry(x, y, z); g.userData.along = x >= y && x >= z ? 'x' : y >= z ? 'y' : 'z'; return g; };
// плоская форма (x, z) толщиной от y0 до y1
const flat = (shape, y0, y1, bev = .15, seg = 16) => turned(ext(shape, Math.abs(y1 - y0), bev, seg).rotateX(-PI / 2).translate(0, (y0 + y1) / 2, 0), 'y');
const xy = (r, a) => [r * sin(a), -r * cos(a)], path = (pts, C = T.Path) => new C(pts.map(p => new T.Vector2(p[0], p[1])));
const circle = (r, n = 72, C = T.Shape, x = 0, y = 0, d = 1) => path([...Array(n)].map((_, i) => [x + Math.cos(d * i * TAU / n) * r, y + Math.sin(d * i * TAU / n) * r]), C), drill = (r, a, q, n = 14) => { const [x, y] = xy(r, a); return circle(q, n, T.Path, x, y, -1); };
const arc = (r, a0, a1, d = 4) => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / d)); return [...Array(n + 1)].map((_, i) => xy(r, a0 + (a1 - a0) * i / n)); };
const sector = (r0, r1, a0, a1, d) => path([...arc(r1, a0, a1, d), ...arc(r0, a1, a0, d)], T.Shape);
const tube = (r0, r1, y0, y1, n = 64, c = .15) => lathe([[r0, y0], [r1 - c, y0], [r1, y0 + c], [r1, y1 - c], [r1 - c, y1], [r0, y1], [r0, y0]], 'y', n);
const rod = (b, r, y0, y1, mat, x = 0, z = 0, n = 16) => b.add(cyl(r, r, y1 - y0, 'y', n), mat, [x, (y0 + y1) / 2, z]);
// рычаг: два круга, стянутые касательными; точки в плане (x, z)
function link(x0, z0, r0, x1, z1, r1, holes = []) {
  const a = Math.atan2(-(z1 - z0), x1 - x0), d = Math.hypot(x1 - x0, z1 - z0), t = Math.acos((r0 - r1) / d), pts = [], n = 12;
  for (let i = 0; i <= n; i++) { const q = a + t + (TAU - 2 * t) * i / n; pts.push([x0 + Math.cos(q) * r0, -z0 + Math.sin(q) * r0]); } for (let i = 0; i <= n; i++) { const q = a - t + 2 * t * i / n; pts.push([x1 + Math.cos(q) * r1, -z1 + Math.sin(q) * r1]); }
  const s = path(pts, T.Shape); holes.forEach(([x, z, r]) => s.holes.push(circle(r, 16, T.Path, x, -z, -1))); return s;
}
// накатка: пирамидки рядами
function knurl(r, y0, y1, n, rows, depth) {
  const p = [], h = (y1 - y0) / rows, a = 360 / n; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const c = [P(r - depth, i * a, y0 + j * h), P(r - depth, (i + 1) * a, y0 + j * h), P(r - depth, (i + 1) * a, y0 + (j + 1) * h), P(r - depth, i * a, y0 + (j + 1) * h)], t = P(r, (i + .5) * a, y0 + (j + .5) * h); for (let k = 0; k < 4; k++) p.push(...c[k], ...c[(k + 1) % 4], ...t); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
// лоскут поверхности вращения под рисунок: от угла a0 до a1, от (r0, y0) до (r1, y1)
function patch(mat, a0, a1, r0, y0, r1, y1, n = 28) {
  const p = [], q = [], uv = [], ix = [], L = Math.hypot(r1 - r0, y1 - y0), nr = (y1 - y0) / L, ny = -(r1 - r0) / L;
  for (let i = 0; i <= n; i++) for (let j = 0; j < 2; j++) { const a = a0 + (a1 - a0) * i / n; p.push(...W(j ? r1 : r0, a, j ? y1 : y0)); q.push(nr * sin(a), ny, nr * cos(a)); uv.push(i / n, j); if (i < n && !j) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new T.Mesh(g, mat); m.receiveShadow = true; m.userData.noGhost = m.userData.ink = true; return m;
}
const group = (...o) => { const g = new T.Group(); g.add(...o); return g; }, turnTo = (o, a) => { o.rotation.y = a * RAD; return o; };
// барабанчик с цифрами: ось вдоль ax, лента шириной l
function drum(r, l, ax, mat) {
  if (ax === 'y') return new T.Mesh(new T.CylinderGeometry(r, r, l, 40, 1, true, -PI / 10, TAU).scale(K, K, K), mat);
  const p = [], q = [], uv = [], ix = [], n = 40; for (let i = 0; i <= n; i++) for (const z of [1, -1]) { const a = (i / n * 10 - .5) * PI / 5; p.push(Math.sin(a) * r * K, Math.cos(a) * r * K, z * l / 2 * K); q.push(Math.sin(a), Math.cos(a), 0); uv.push(i / n, z > 0 ? 0 : 1); if (i < n && z > 0) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return new T.Mesh(g, mat);
}

/* ---------- детали ---------- */
const gear = (n, r, t = .5) => { const s = gearShape(n, 2 * r / (n + 1.9), 0); return turned(ext(s, t, 0, 1).rotateX(-PI / 2), 'y'); };
// диск с радиальными прорезями под движки переноса
function slotted(r, slots, w, depth, y0, y1, holes, bev = .2) {
  const pts = [], S = slots.map(a => (a + 720) % 360).sort((a, b) => a - b), h = Math.asin(w / 2 / r) / RAD; let a = S[0] + h;
  for (let i = 0; i < S.length; i++) { const s = S[i], e = (S[i + 1] ?? S[0] + 360) - h, [ux, uy] = xy(1, s), nx = -uy * w / 2, ny = ux * w / 2, q = r - depth; pts.push([ux * r + nx * -1, uy * r + ny * -1], [ux * q - nx, uy * q - ny], [ux * q + nx, uy * q + ny], [ux * r + nx, uy * r + ny]); pts.push(...arc(r, s + h, e, 5).slice(1, -1)); }
  const s = path(pts, T.Shape); holes.forEach(o => s.holes.push(o)); return flat(s, y0, y1, bev);
}
const starTop = b => { rod(b, 1.0, 15.6, 67, 'curS', 0, 0, 10); b.add(lathe([[1, 65.8], [1.9, 66.4], [1.95, 70.2], [1.5, 71.2], [.9, 71.4], [.9, 65.8]], 'y', 16), 'gilded'); for (let i = 0; i < 5; i++) b.add(cyl(.16, .5, 3.2, 'y', 6), 'gilded', P(1.32, i * 72, 72.4)); };
function axle(a, set) {      // ось передачи: сталь, латунная звёздочка на пять лучей, шестерёнки переноса; под ползунком ещё и подвижная пара
  const b = B(); starTop(b); b.add(tube(.9, 1.5, 49.6, 56, 14, .1), 'gilded').add(gear(10, 2.24), 'gilded', [0, 54.8, 0]).add(gear(10, 2.24), 'gilded', [0, 51.4, 0]); const slideB = B().add(tube(1, 1.6, 40.8, 45.6, 14, .1), 'gilded').add(gear(10, 2.24), 'gilded', [0, 44.3, 0]).add(gear(10, 2.24), 'gilded', [0, 42, 0]);
  return (M => { const slide = slideB.done(M), spin = group(b.done(M), slide), o = group(spin); o.position.set(...W(13.6, a)); return { o, spin, slide: set ? slide : null }; });
}
const axles = list => M => { const o = new T.Group(); o.userData.ax = list.map(([a, k]) => { const u = axle(a, k < SET)(M); o.add(u.o); return { ...u, k }; }); return o; };
const rolls = list => M => {      // барабанчики каретки: лежат по радиусам, цифра смотрит вверх
  const o = new T.Group(); o.userData.rolls = list.map(a => {
    const b = B().add(cyl(.8, .8, 11.8, 'z', 10), 'curS', [0, 0, 14.7]).add(turned(ext(gearShape(10, .36, 0), 3.4, 0, 1), 'z'), 'blackS', [0, 0, 15.4]).add(cyl(1.5, 1.5, 3, 'z', 14), 'blackS', [0, 0, 18.8]).add(new T.CircleGeometry(3, 24), 'blackS', [0, 0, 23.6]).add(new T.CircleGeometry(3, 24), 'blackS', [0, 0, 20.4], [0, PI, 0]);
    const d = drum(3, 3.2, 'z', M.rollN); d.position.z = 22 * K; const spin = group(b.done(M), d), g = turnTo(group(spin), a); g.position.y = 75.8 * K; o.add(g); return spin; });
  return o;
};
const carriers = M => {      // пять движков переноса: латунный направляющий башмачок, винт и мельхиоровый движок
  const o = new T.Group(); o.userData.sl = [-40, -20, 0, 20, 40].map(a => {
    const fixed = B().add(bx(2, 13.2, 1.5), 'leaf', [0, 64.4, 19.9]).add(bx(1.5, 3.4, 1.8), 'leaf', [0, 57.4, 20.2]).add(cyl(1, 1, 2.3, 'z', 14), 'leaf', [0, 64, 18.12]).add(cyl(1.15, 1.15, .9, 'z', 16), 'curS', [0, 64, 21]).add(bx(1.9, .3, .1), 'hole', [0, 64, 21.46]).done(M), move = B().add(bx(.75, 19.4, 1), 'nickel', [0, 65.6, 19.13]).add(bx(.75, 1.1, 2.6), 'nickel', [0, 55.88, 18.4]).add(bx(2.2, .8, 1.2), 'nickel', [0, 74.6, 19.3]).done(M);
    const g = group(fixed, move); g.userData.a = a; o.add(turnTo(group(g), a)); return move; });
  return o;
};
const knobs = M => {        // два ползунка: ось со спиральной канавкой и цифрами, чёрная головка на ней
  const o = new T.Group(); o.userData.units = [10, -10].map(a => {
    const spin = B(), n = 40; rod(spin, 1.5, 17, 52.4, 'curS', 0, 0, 18); rod(spin, .8, 52.4, 53.4, 'curS'); rod(spin, 1.1, 15.4, 17, 'gilded');
    spin.add(tubePath([...Array(n + 1)].map((_, i) => P(1.42, -i / n * 342, 40.5 - i / n * 19)), .3, 60, 5), 'hole').add(tube(1.4, 3.05, 46.5, 51.6, 32, .05), 'blackS');
    const ring = drum(3.1, 4.4, 'y', M.rollS); ring.position.y = 49.05 * K; const s = group(spin.done(M), ring);
    const k = B().add(bx(4.4, 9.2, 5), 'blackS', [0, 41.4, -.2]).add(bx(4.6, 1.1, 5.4), 'blackS', [0, 43.2, -3.6]).add(bx(2.3, 5, 3.4), 'blackS', [0, 43.4, 3.1]).add(bx(4.7, 6.2, 2.6), 'blackS', [0, 43.3, 4.9]); for (let i = 0; i < 6; i++) k.add(new T.CylinderGeometry(.72, .72, 4.7, 4, 1).rotateZ(PI / 2), 'blackS', [0, 40.7 + i * 1.03, 6.15]);
    const slide = k.done(M), g = turnTo(group(s, slide), a), h = new T.Group(); [s, slide].forEach(m => { m.position.z = 19.7 * K; }); h.add(g); o.add(h); return { spin: s, slide };
  });
  return inside(o);
};
const LOGO = inked(1024, 190, g => {      // тонкие буквы постоянной толщины, как на гильзе
  g.lineWidth = 15; g.lineCap = g.lineJoin = 'round'; const t = 34, h = 120, w = 128, q = 40, at = i => 78 + i * 185;
  const L = [x => { g.moveTo(x + w, t); g.arcTo(x, t, x, t + h, q); g.arcTo(x, t + h, x + w, t + h, q); g.lineTo(x + w, t + h); }, x => { g.moveTo(x, t); g.arcTo(x, t + h, x + w, t + h, q); g.arcTo(x + w, t + h, x + w, t, q); g.lineTo(x + w, t); }, x => { g.moveTo(x, t + h); g.lineTo(x, t); g.arcTo(x + w, t, x + w, t + h * .6, 34); g.arcTo(x + w, t + h * .6, x, t + h * .6, 34); g.lineTo(x, t + h * .6); g.moveTo(x + w * .55, t + h * .6); g.lineTo(x + w, t + h); }, x => { g.moveTo(x - 4, t); g.lineTo(x + w + 4, t); g.moveTo(x + w / 2, t); g.lineTo(x + w / 2, t + h); }, x => { g.moveTo(x, t + h); g.arcTo(x, t, x + w, t, q); g.arcTo(x + w, t, x + w, t + h, q); g.lineTo(x + w, t + h); g.moveTo(x, t + h * .62); g.lineTo(x + w, t + h * .62); }];
  g.beginPath(); if (BRAND) L.forEach((f, i) => f(at(i))); else { g.moveTo(80, 95); g.lineTo(944, 95); } g.stroke();
});
const ARROW = inked(64, 128, (g, w, h) => { g.beginPath(); g.moveTo(32, 4); g.lineTo(56, 60); g.lineTo(38, 60); g.lineTo(38, 124); g.lineTo(26, 124); g.lineTo(26, 60); g.lineTo(8, 60); g.fill(); });
const SLOTN = inked(1400, 64, (g, w, h) => { g.font = '600 46px "Helvetica Neue",Arial,sans-serif'; for (let i = 0; i < 8; i++) g.fillText(8 - i, w * (i + .5) / 8, h / 2 + 3); });
const RINGN = inked(4096, 64, (g, w, h) => { g.font = '600 46px "Helvetica Neue",Arial,sans-serif'; const put = (n, a) => g.fillText(n, ((a + 180 + 720) % 360) / 360 * w, h / 2 + 3); for (let i = 0; i < RES; i++) put(i + 1, RESA(i)); for (let i = 0; i < CNT; i++) put(i + 1, CNTA(i) === -190 ? 170 : CNTA(i)); });
const ENDT = inked(1024, 1024, (g, w) => {
  const f = (t, y, s, b = 500) => { g.font = `${b} ${s}px "Helvetica Neue",Arial,sans-serif`; g.fillText(t, w / 2, y); }; if (!BRAND) { f('Type I', 512, 70); return; }
  f('System Curt Herzstark', 250, 44); f('Made in Liechtenstein', 350, 66); f('by Contina AG Mauren', 690, 66); f('Type I  Nº 1948', 792, 46); g.lineWidth = 9; g.translate(w / 2, 520); for (let i = 0; i < 3; i++) { g.rotate(PI / 3); g.beginPath(); g.ellipse(0, 0, 70, 26, 0, 0, TAU); g.stroke(); } g.font = '800 40px Arial'; g.rotate(-PI); g.fillText('M', 0, 3);
});
const serial = inked(256, 80, g => { g.font = '600 52px "Helvetica Neue",Arial,sans-serif'; g.fillText('1948', 128, 42); });

const MAKE = {
  plate: M => {
    const s = circle(21.3, 96), b = B(); s.holes.push(circle(3.6, 24, T.Path, 0, 0, -1)); for (const a of AXES) s.holes.push(drill(13.6, a, 1.1, 10)); for (const a of [...POSTS, ...[...Array(SET)].map((_, i) => SETA(i))]) s.holes.push(drill(19, a, .9, 10)); s.holes.push(drill(19.5, REV, .9, 10));
    b.add(flat(s, 16.6, 18.7, .2), 'curA').add(lathe([[1.6, 18.6], [8, 18.6], [6.8, 19.6], [6.5, 20.6], [6.5, 25.9], [6.1, 26.3], [2.2, 26.3], [1.6, 25.8], [1.6, 18.6]], 'y', 56), 'curA').add(tube(1.6, 4.1, 11.9, 16.7, 40), 'curA').add(tube(1.55, 2.5, 26.2, 26.9, 28, .1), 'gilded');
    for (const a of [30, 150, 270]) b.add(cyl(.9, .9, .6, 'y', 14), 'curS', P(4.4, a, 26.5)); for (const a of FEET) { const [x, , z] = P(18.2, a); rod(b, 1.6, 1.9, 16.7, 'curA', x, z, 20); } b.add(bx(8.4, .5, 2.8), 'blackS', P(18.2, 180, 16.4)); const o = b.done(M), l = new T.Mesh(new T.PlaneGeometry(.78, .25), serial); l.position.set(...W(18.2, 180, 16.1)); l.rotation.set(PI / 2, 0, 0); l.userData.noGhost = l.userData.ink = true; o.add(l); return o;
  },
  axle: M => { const b = B().add(lathe([[0, 5.6], [1.3, 5.6], [1.5, 5.9], [1.5, 93], [1.2, 93.5], [0, 93.5], [0, 5.6]], 'y', 24), 'curS').add(tube(1.5, 3.1, 27, 31.2, 32, .2), 'leaf').add(tube(1.5, 3.1, 49.4, 50.7, 32, .2), 'leaf').add(cyl(.5, .5, 3.1, 'x', 12), 'hole', [0, 90.6, 0]); return b.done(M); },
  wheel: M => { const b = B(), s = gearShape(72, .305, 0); s.holes.push(circle(4.3, 28, T.Path, 0, 0, -1)); b.add(turned(ext(s, 1.6, 0, 1).rotateX(-PI / 2), 'y'), 'curA', [0, 14, 0]).add(tube(4.3, 10.2, 11.8, 13.2, 64), 'curA').add(lathe([[1.5, 6.4], [4.6, 6.4], [5, 6.8], [5, 11.4], [10.2, 11.8], [10.2, 11.9], [1.5, 11.9], [1.5, 6.4]], 'y', 48), 'curA'); const pin = B().add(cyl(.5, .44, 10.4, 'x', 12), 'curS', [0, 8, 0]).done(M), o = group(b.done(M), pin); o.userData.pin = pin; return o; },
  pawl: M => { const b = B().add(flat(link(0, 16.6, 2.4, 3.4, 12, .7), 13.2, 14.4, .12), 'nickel').add(tube(.9, 1.5, 12.2, 16.6, 18, .1), 'gilded').add(spring(1.9, 2, 4, .22).rotateZ(PI / 2), 'curS', [0, 14.5, 16.6]); return b.done(M); },
  lever: M => { const b = B().add(flat(link(0, 17, 2.6, 7.6, 14.4, 1.8, [[-1.3, 15.6, .5], [1.4, 15.3, .5]]), 13, 14.2, .12), 'curF').add(tube(.9, 1.6, 12, 16.6, 18, .1), 'gilded', [0, 0, 17]).add(tube(.4, 2, 14.2, 16.2, 28), 'curS', [7.6, 0, 14.4]).add(cyl(.9, .9, 2, 'y', 16), 'gilded', [7.6, 12.6, 14.4]); return b.done(M); },
  drum: M => {       // ступенчатый барабан: 37 мельхиоровых слоёв по полмиллиметра, зубьев в слое — по заводской таблице
    const b = B(), T0 = 41.4, rows = [[10, 1], [1, 5], [9, 2], [2, 6], [8, 2], [3, 6], [7, 2], [4, 6], [6, 2], [5, 5]].flatMap(([n, k]) => Array(k).fill(n)), pr = [[3.3, 27.2], [6.9, 27.2], [6.9, T0 - 18.5]], tooth = (n, y, r) => { for (let i = 0; i < n; i++) { const a = -34 + i * 7.6; b.add(bx(.85, .42, 2.4), 'nickel', P(r + .6, a, y), [0, a * RAD, 0]); } };
    rows.slice().reverse().forEach((n, i) => { const y = T0 - 18.5 + i * .5; pr.push([10.3, y], [10.3, y + .4], [10.05, y + .41], [10.05, y + .49]); }); rows.forEach((n, i) => tooth(n, T0 - .25 - i * .5, 10.3)); pr.push([3.3, T0], [3.3, 27.2]); b.add(lathe(pr, 'y', 44), 'nickel');
    b.add(tube(3.3, 10.6, T0, 45.4, 64, .3), 'curF'); const up = [[3.3, 45.4]]; for (let i = 0; i < 7; i++) up.push([9.6, 45.4 + i * .5], [9.6, 45.8 + i * .5], [9.35, 45.81 + i * .5], [9.35, 45.89 + i * .5]); up.push([3.3, 48.9], [3.3, 45.4]); b.add(lathe(up, 'y', 44), 'nickel'); [1, 1, 1, 9, 1, 1, 1].forEach((n, i) => tooth(n, 45.65 + i * .5, 9.6));
    for (const a of [60, 240]) b.add(cyl(1.3, 1.3, .7, 'y', 18), 'gilded', P(6.6, a, 49.2)).add(bx(2, .1, .35), 'hole', P(6.6, a, 49.56)); rod(b, 1.4, 48.9, 54.2, 'curS', 0, -4.8); for (const x of [-1, 1]) b.add(bx(1.7, .06, 3), 'hole', [5.85 * x, 48.92, 0]); b.add(cyl(.78, .78, .3, 'z', 16), 'hole', [0, 43.4, 10.55]).add(cyl(.55, .55, .12, 'y', 14), 'redA', [0, 48.98, 7.4]); return b.done(M);
  },
  dpin: M => B().add(cyl(.62, .74, 9.2, 'z', 18), 'curS', [0, 43.4, 6.1]).add(cyl(.74, .5, .3, 'z', 18), 'curS', [0, 43.4, 10.85]).done(M),
  bell: M => {       // колокол переноса: диски, сектор и две латунные вилочки
    const b = B().add(lathe([[1.7, 60], [7.6, 60], [7.9, 60.3], [7.9, 62.2], [7.6, 62.5], [2.9, 62.5], [2.75, 63.4], [2.75, 86.6], [2.5, 87], [1.7, 87], [1.7, 60]], 'y', 48), 'curF').add(tube(6.6, 7.9, 51.2, 60.1, 56, .1), 'curF'), s = r => { const q = path([...arc(r, 14, 346, 5), ...arc(r - 1.2, 346, 374, 5)], T.Shape); q.holes.push(circle(6.7, 40, T.Path, 0, 0, -1)); return q; };
    for (const [y, r] of [[59, 11.7], [56.4, 10.6], [54, 11.7], [51.6, 11]]) b.add(flat(s(r), y - .3, y + .3, .06), 'nickel'); for (const x of [-1, 1]) b.add(ext(path([[5.6, 59], [5.6, 49.4], [5.25, 48.7], [5.5, 47.9], [6.05, 47.9], [6.1, 49], [6.1, 59]].map(([u, v]) => [u * x, v]), T.Shape), 2.6, .08, 4), 'leaf'); return b.done(M);
  },
  body: M => {
    const all = CARRY, b = B(), stars = AXES.map(a => drill(13.6, a, 2.28, 18)), f = circle(15.95, 64); f.holes.push(circle(3.9, 28, T.Path, 0, 0, -1), ...stars);
    b.add(slotted(21.5, all, 2.2, 2.9, 69.4, 72.3, [circle(15.8, 64, T.Path, 0, 0, -1), ...POSTS.map(a => drill(18.92, a, 1.78, 18))]), 'curF').add(slotted(21.5, all, 2.2, 2.9, 56.5, 58.6, [circle(15.9, 64, T.Path, 0, 0, -1), ...POSTS.map(a => drill(18.9, a, .9, 10))]), 'curF').add(tube(15.8, 17, 58.5, 69.5, 72, 0), 'curF').add(flat(f, 63.6, 65.4, .1), 'curF').add(tube(9.4, 11.3, 65.3, 72.1, 56), 'curF').add(tube(2.8, 4, 65.3, 84.4, 40), 'curA').add(tube(2.8, 4.15, 84.3, 85.2, 36), 'leaf');
    for (const a of AXES) b.add(cyl(.62, .62, .2, 'z', 12), 'hole', P(16.95, a - 10, 66.6), [0, (a - 10) * RAD, 0]); for (const a of [100, 220, 340]) b.add(cyl(1.1, 1.1, .7, 'y', 16), 'curS', P(6.7, a, 65.7)).add(bx(1.8, .1, .3), 'hole', P(6.7, a, 66.06)); b.add(cyl(.5, .5, .2, 'z', 12), 'hole', P(4, 0, 76)); return b.done(M);
  },
  cover: M => {      // зубчатое кольцо: садится между звёздочками и запирает их
    const pts = []; for (let a = 0; a < 360; a += 2) { let r = 12.7; for (const s of AXES) { const d = Math.abs(wrap((a - s) * RAD)), q = 2.35 ** 2 - (13.6 * Math.sin(d)) ** 2; if (d < .3 && q > 0) r = Math.max(r, 13.6 * Math.cos(d) + Math.sqrt(q)); } pts.push(xy(Math.min(r, 15.3), -a)); }
    const s = circle(15.7, 80); s.holes.push(path(pts)); return B().add(flat(s, 71.2, 71.9, .08), 'silver').add(cyl(.5, .5, .5, 'y', 12), 'hole', P(15.1, -10, 71.8)).add(cyl(.5, .5, .5, 'y', 12), 'hole', P(15.1, 150, 71.8)).done(M);
  },
  rev: M => {        // реверс счётчика: чёрный гребень на стойке обнимает пять осей
    const inner = []; for (let a = 54; a >= -58; a -= 2) { let r = 16; for (const s of AXES.slice(RES)) { const d = Math.abs(wrap((a + REV - s) * RAD)), q = 2.7 ** 2 - (13.6 * Math.sin(d)) ** 2; if (d < .3 && q > 0) r = Math.max(r, 13.6 * Math.cos(d) + Math.sqrt(q)); } inner.push(xy(Math.min(r, 16.5), a)); }
    const post = B(); rod(post, 1.6, 18.7, 55.6, 'curA', 0, 19.5); const s = B().add(flat(path([...arc(17.2, -58, 54), ...inner], T.Shape), 49.8, 50.9, .08), 'blackS').add(bx(5.4, 7, 5.6), 'blackS', [0, 50.4, 19.4]).add(bx(2.3, 5, 2.6), 'blackS', [0, 50.4, 22.8]).add(bx(4.6, 5.6, 2.2), 'blackS', [0, 50.4, 24.6]);
    for (let i = 0; i < 5; i++) s.add(new T.CylinderGeometry(.72, .72, 4.6, 4, 1).rotateZ(PI / 2), 'blackS', [0, 48.3 + i * 1.05, 25.6]); const m = s.done(M), o = group(post.done(M), m); o.userData.slide = m; return o;
  },
  sleeve: M => { const o = B().add(lathe([[22.75, 50.4], [23, 50.4], [23.75, 51.2], [23.75, 72], [23.5, 72.3], [22.75, 72.3], [22.75, 50.4]], 'y', 96), 'sleeveA').done(M); o.add(patch(LOGO, -26, 26, 23.78, 54.6, 23.78, 58.6), patch(ARROW, 67.4, 72.6, 23.78, 56.6, 23.78, 60.8, 4)); return o; },
  ring: M => { const o = B().add(knurl(26.5, 64.6, 74.2, 120, 8, .62), 'knurl').add(lathe([[23.78, 62], [24.2, 62], [26, 64.2], [26, 64.65], [25.88, 64.65], [23.78, 64.65], [23.78, 62]], 'y', 96), 'ringA').add(lathe([[22.9, 72.32], [24.25, 72.32], [24.25, 72.9], [22.9, 72.9], [22.9, 72.32]], 'y', 96), 'ringA').add(lathe([[24.3, 74.15], [25.88, 74.15], [26, 74.2], [25.6, 75.6], [25.05, 76.6], [24.3, 76.6], [24.3, 74.15]], 'y', 96), 'ringA').add(new T.CylinderGeometry(24.2, 24.2, 14.4, 72, 1, true).scale(-1, 1, 1), 'blackS', [0, 69.3, 0]).done(M); o.add(patch(RINGN, -180, 180, 24.24, 62.02, 26.03, 64.2, 90)); return o; },
  cbody: M => { const s = slotted(13.6, AXES, 1.7, 4.9, 75, 78.2, [circle(6.1, 40, T.Path, 0, 0, -1)]); const b = B().add(s, 'curF').add(tube(6.1, 13.4, 74.05, 75.05, 64), 'curF').add(tube(6.1, 11.2, 72.12, 74.1, 56), 'curF').add(tube(6.1, 8, 78.1, 79.2, 48), 'curA'); for (let i = 0; i < 6; i++) b.add(cyl(.55, .55, .3, 'y', 14), 'curS', P(12.2, i * 60 + 20, 78.3)); return b.done(M); },
  rres: rolls([...Array(RES)].map((_, i) => RESA(i))), rcnt: rolls([...Array(CNT)].map((_, i) => CNTA(i))),
  star: M => { const pts = []; for (const a of AXES.slice().sort((p, q) => ((q + 720) % 360) - ((p + 720) % 360))) pts.push(...[[9.6, 7.5], [16, 3.1], [16.6, 1.6], [16.6, -1.6], [16, -3.1], [9.6, -7.5]].map(([r, d]) => xy(r, a + d))); pts.reverse(); const s = path(pts, T.Shape); s.holes.push(circle(8.1, 40, T.Path, 0, 0, -1)); return inside(B().add(flat(s, 78.5, 78.75, .05), 'leaf').done(M)); },
  cap: M => {
    const half = (a0, a1, list) => { const s = sector(18, 24.7, a0, a1, 3); for (const a of list) { const [ux, uy] = xy(1, a), q = ([r, w]) => [ux * r - uy * w, uy * r + ux * w]; s.holes.push(path([[20.7, -1.25], [23.9, -1.25], [23.9, 1.25], [20.7, 1.25]].map(q))); } return flat(s, 78.95, 79.5, .06); };
    return B().add(half(-140, 80, AXES.slice(0, RES)), 'semi').add(half(80, 220, AXES.slice(RES)), 'silver').add(lathe([[24.2, 75.5], [25, 75.5], [25, 78.9], [24.6, 79.5], [24.2, 79.5], [24.2, 75.5]], 'y', 96), 'semi').done(M);
  },
  clear: M => { const b = B().add(lathe([[8, 80.6], [18, 80.2], [19.2, 79.5], [20.2, 79.5], [20.5, 79.9], [20.5, 80.2], [18.7, 81.9], [17.7, 82], [17.3, 82.5], [15.6, 84.1], [15.2, 84.2], [8, 84.2], [8, 80.6]], 'y', 88), 'semi'); for (const a of [20, -40, -100, 140]) b.add(new T.SphereGeometry(.95, 16, 10), 'chrome', P(19.6, a, 81.4)); return b.done(M); },
  clever: M => { const b = B().add(flat(link(0, 12.6, 2.7, 0, 20.6, 1.6, [[0, 12.6, .9]]), 84.2, 85.6, .2), 'gloss').add(flat(link(0, 12.6, 2.4, 7.2, 13.6, 1), 84.2, 85.6, .2), 'gloss').add(new T.TorusGeometry(7.3, .75, 10, 48).rotateX(PI / 2), 'gloss', [0, 84.9, 28.8]); return b.done(M); },
  csleeve: M => B().add(lathe([[7, 84.2], [9.2, 84.2], [9.4, 84.4], [9.4, 86.8], [8.6, 87.8], [8.2, 87.9], [7.1, 87.9], [7, 87.8], [7, 84.2]], 'y', 64), 'semi').add(tube(5, 7.8, 83.2, 84.5, 48, .1), 'curA').add(tube(5, 6, 64.4, 83.3, 40, .2), 'curA').add(tube(5, 6.02, 64.2, 67.5, 40, .2), 'blackS').done(M),
  cspring: M => B().add(spring(4.55, 15.6, 5.5, .34).rotateZ(PI / 2), 'curS').done(M),
  bush: M => inside(B().add(tube(4.1, 4.9, 80, 83, 40), 'leaf').done(M)), snap: M => inside(B().add(flat(sector(3.6, 5.2, 24, 336, 5), 83.02, 83.9, .1), 'curS').add(cyl(.95, .95, .8, 'y', 14), 'curS', P(5, 24, 83.5)).add(cyl(.95, .95, .8, 'y', 14), 'curS', P(5, -24, 83.5)).done(M)),
  crank: M => {
    const dome = [[5.6, 84.2], [6.75, 84.2], [6.75, 85.3]], b = B(); for (let i = 0; i <= 14; i++) { const t = i / 14 * 90; dome.push([6.75 * cos(t), 88.9 + 6.7 * sin(t)]); } b.add(lathe([[6, 84.2], ...dome.slice(1), [0, 94.9], [0, 90.2], [6, 90.2], [6, 84.2]], 'y', 64), 'gloss').add(tube(6.4, 6.83, 85.6, 86.9, 64, .1), 'redA').add(flat(link(0, 0, 6.3, 0, 15, 4.1), 90.2, 93.4, .7, 24), 'gloss').add(cyl(3.3, 3.7, 1.4, 'y', 32), 'gloss', [0, 94, 15]);
    b.add(flat(path([[-1.6, -7], [1.7, -7.6], [-.6, -11.6]].map(([x, y]) => [x, y]), T.Shape), 93.42, 93.5, 0), 'whiteP'); for (const x of [-1, 1]) b.add(cyl(.55, .55, .3, 'x', 14), 'hole', [6.62 * x, 90.6 - .8, 0]); return b.done(M);
  },
  cpin: M => B().add(cyl(.5, .42, 12.9, 'x', 14), 'curS', [0, 89.8, 0]).done(M),
  handle: M => B().add(knurl(4.05, 1.7, 11.4, 27, 10, .55), 'knurl').add(lathe([[1.3, 0], [2.5, 0], [3.5, 1.3], [3.5, 1.72], [1.3, 1.72]], 'y', 32), 'gloss').add(lathe([[0, 11.35], [3.75, 11.35], [3.9, 11.6], [3.7, 12.1], [2.6, 13], [1.3, 13.5], [0, 13.65]], 'y', 32), 'gloss').add(cyl(1.25, 1.25, 4, 'y', 16), 'curS', [0, -1.8, 0]).done(M),
  housing: M => {
    const b = B(), R0 = 21.6, R1 = 22.7, cuts = w => { const L = [...Array(SET)].map((_, i) => [SETA(i), w]).concat([[REV, 4.2]]).map(([a, k]) => [a, k / R1 / RAD / 2]).sort((p, q) => p[0] - q[0]), S = []; L.forEach(([a, h], i) => { const [n, m] = L[i + 1] || [L[0][0] + 360, L[0][1]]; S.push([a + h, n - m]); }); return S; };
    b.add(flat(sector(R0, R1, 0, 359.99, 4), 12.6, 21, 0), 'houseA'); for (const [a, e] of cuts(2.55)) b.add(flat(sector(R0, R1, a, e, 4), 21, 56.4, 0), 'houseA');      // прорези под ползунки открыты сверху; над ползунком в прорези видна цифра
    b.add(flat(sector(R0, R1, REV - 5.4, REV + 5.4, 3), 21, 44.4, 0), 'houseA');
    b.add(lathe([[22.7, 1.92], [24.08, 1.92], [24.1, 0], [24.3, 0], [26, 2.2], [26, 2.65], [22.7, 2.65], [22.7, 1.92]], 'y', 96), 'ringA').add(knurl(26.5, 2.6, 12.2, 120, 8, .62), 'knurl').add(lathe([[22.7, 12.15], [25.88, 12.15], [26.2, 12.3], [26.2, 14.4], [25.4, 15.2], [24.7, 15.2], [24.4, 16], [23.4, 17.3], [22.7, 17.3]], 'y', 96), 'ringA').add(new T.CylinderGeometry(24.06, 24.06, 1.9, 72, 1, true).scale(-1, 1, 1), 'ringA', [0, .95, 0]);
    for (const a of [20, -40]) b.add(new T.SphereGeometry(.95, 16, 10), 'chrome', P(24.6, a, 16.1)); const o = b.done(M); o.add(patch(SLOTN, -80, 80, 22.74, 17.9, 22.74, 20.3, 48)); return o;
  },
  end: M => { const o = B().add(lathe([[0, .5], [22.6, .5], [22.9, .1], [23.7, .1], [24, .4], [24, 1.7], [23.8, 1.9], [0, 1.9], [0, .5]], 'y', 96), 'blackS').done(M), m = new T.Mesh(new T.CircleGeometry(2.1, 64), ENDT); m.rotation.x = PI / 2; m.position.y = .47 * K; m.userData.noGhost = m.userData.ink = true; o.add(m); return o; },
};
for (const n of [1, 2, 3]) MAKE['post' + n] = M => B().add(lathe([[0, 18.7], [1.55, 18.7], [1.55, 35.2], [1.2, 35.4], [1.2, 35.8], [1.55, 36], [1.55, 36.7], [1.2, 36.9], [1.2, 37.3], [1.55, 37.5], [1.55, 38.2], [1.2, 38.4], [1.2, 38.8], [1.55, 39], [1.55, 56.5], [0, 56.5]], 'y', 24), 'leaf').done(M);
const nums = (a, n) => [...Array(n)].map((_, i) => [AXES[a + i], a + i]); Object.assign(MAKE, { t1: axles(nums(0, 4)), t2: axles(nums(4, 4)), t3: axles(nums(8, 3)), t4: axles(nums(11, 6)) });
for (const n of [1, 2, 3]) MAKE['c' + n] = carriers; for (const n of [1, 2, 3, 4]) MAKE['k' + n] = knobs;

const HOME = Object.fromEntries('plate axle wheel pawl lever drum dpin bell post1 post2 post3 body t1 t2 t3 t4 cover c1 c2 c3 rev k1 k2 k3 k4 sleeve ring cbody rres rcnt star cap clear clever csleeve cspring bush snap crank cpin handle housing end'.split(' ').map(i => [i, [0, 0, 0]]));
POSTS.forEach((a, i) => { HOME['post' + (i + 1)] = W(18.9, a); }); HOME.cspring = [0, 6.6, 0]; HOME.handle = W(15, CRANK, 94.8);

/* ---------- порядок сборки ---------- */
const UPV = [0, 1, 0], DN = [0, -1, 0], down = (r, a, y) => ({ p: W(r, a, y), d: DN }), v = (az, el, r, y, h = 1) => ({ az, el, r, h, t: [0, y, 0] });
const LOW = v(-30, 24, 3.1, 2), UNDER = v(-20, -38, 3, 1.4), MID = v(-24, 26, 3.4, 4.2), TOP = v(-20, 50, 3.1, 7), HI = v(-20, 40, 3.2, 8.2), FULL = v(-20, 18, 3.9, 5.2, 1.5);
const slot = (r, a, y, s = .62) => ({ ...down(r, a, y), s, look: 'slot' });
const LEVEL = {
  overview: v(-22, 27, 4, 5.25, 1.52), title: v(-22, 24, 3.7, 5.2, 1.72), play: v(-12, 38, 3.75, 5.6, 1.5), idle: 'Built and counting', driver: 'driver', flips: [5, 9], wonTitle: 'It counts!', wonWait: 2.6,
  won: ['It counts!', 'One turn, and the counter shows 1'],
  trays: [['plate', 'axle', 'wheel', 'pawl', 'lever'], ['drum', 'dpin', 'bell'], ['rev', 'post1', 'post2', 'post3', 'body'], ['t1', 't2', 't3', 't4', 'cover'], ['c1', 'c2', 'c3'], ['k1', 'k2', 'k3', 'k4', 'sleeve'], ['ring', 'cbody', 'rres', 'rcnt'], ['star', 'cap', 'clear', 'clever', 'csleeve'], ['cspring', 'bush', 'snap'], ['crank', 'cpin', 'handle', 'housing', 'end']],
  service: [],
  start: { task: 'Turn the crank', tip: 'Clockwise, one full turn', view: v(-14, 44, 3.6, 7, 1.4), hub: [0, 9.6, 0], dial: [0, 9.7, 0], dialR: 2.35, r: 2.2, axis: UPV, dir: -1, oneway: true },
  parts: {
    plate: { name: 'Base plate', task: 'Start with the base plate', tip: 'Drag the part up to its outline', first: 'base plate', snd: 'base', take: 'steel', heavy: true, needs: [], ins: [0, 2.6, 0], show: [.5, .3, 0], view: LOW },
    axle: { name: 'Main shaft', task: 'Drop in the main shaft', first: 'main shaft', snd: 'shaft', needs: ['plate'], ins: [0, 3, 0], show: [0, 0, .9], view: v(-30, 26, 3.4, 4.2), rock: { axis: UPV, d: UPV, a: .5, travel: .7, hub: [0, 5, 0], n: 5, tick: 'wtick', snd: 'shaft', task: 'Work the shaft down', tip: 'Turn it left and right in the bearing' } },
    wheel: { name: 'Ratchet wheel', task: 'Fit the ratchet wheel from below', first: 'ratchet wheel', snd: 'wwheel', needs: ['axle'], ins: [0, -2, 0], show: [-.9, 0, 0], view: UNDER, fit: o => { o.userData.pin.position.x = 1.3; }, fitted: o => { o.userData.pin.position.x = 0; }, press: { points: [{ p: [1.0, .8, 0], d: [1, 0, 0] }], task: 'Push the pin through the shaft', tip: 'Press and hold', time: .8, snd: 'wtight', view: v(40, -22, 2.6, 1.2), move: (o, k) => { o.userData.pin.position.x = 1.3 * (1 - k[0]); } } },
    pawl: { name: 'Pawl', task: 'Hang the pawl on the ratchet', first: 'pawl', snd: 'thin', needs: ['wheel'], ins: [0, -1.6, 0], rot: [0, -90 * RAD, 0], show: [-.9, 0, 0], view: UNDER, bolts: [{ ...slot(16.6, -90, 12.2), len: .95 }],
      turn: { var: 'th', hub: [0, 1.3, 0], axis: UPV, dir: -1, r: 1.9, reach: 2.4, turns: 1, clicks: 36, tick: 'cratch', end: 'tight', task: 'Try the ratchet', tip: 'The shaft turns only one way', view: UNDER } },
    lever: { name: 'Zero stop', task: 'Fit the zero-stop lever', first: 'zero stop', snd: 'thin', needs: ['wheel'], ins: [0, -1.6, 0], rot: [0, 60 * RAD, 0], show: [-.9, 0, 0], view: UNDER, bolts: [{ ...slot(17, 60, 12, .72), len: .86 }] },
    drum: { name: 'Step drum', task: 'Lower the step drum', first: 'step drum', snd: 'mesh', heavy: true, needs: ['pawl', 'lever'], ins: [0, 3, 0], show: [.35, .4, 0], view: v(-10, 40, 3, 4.2),
      align: { key: 'drumOff', axis: UPV, hub: [0, 4.9, 0], off: 2.1, win: .09, teeth: 40, reach: 2.4, guide: [-.4, -1.9, 1.05], marks: [['drum', W(7.4, 0, 49.05)], ['axle', W(3, 0, 50.8)]], tick: 'tooth', snd: 'mesh', task: 'Line up the pin holes', tip: 'Turn the drum with your finger', view: v(-6, 56, 2.5, 4.6) } },
    dpin: { name: 'Drum pin', task: 'Push in the drum pin', first: 'drum pin', snd: 'wtight', needs: ['drum'], ins: [0, 0, 2.4], show: [0, .7, 0], view: v(-24, 18, 2.6, 4), tap: { points: [W(11, 0, 43.4)], d: [0, 0, 1], travel: .32, hits: 3, snd: 'hit', size: .7, task: 'Tap the pin home' } },
    bell: { name: 'Tens bell', task: 'Clip the tens bell to the drum', first: 'tens bell', snd: 'mesh', needs: ['dpin'], ins: [0, 3, 0], show: [.2, .4, 0], view: v(-24, 20, 3.2, 5.6), rock: { axis: UPV, d: UPV, a: .16, travel: .22, hub: [0, 5.6, 0], n: 5, tick: 'tooth', snd: 'wbezel', task: 'Twist it until the forks drop in', tip: 'Left and right, gently' } },
    body: { name: 'Machine body', task: 'Lower the body onto the posts', first: 'machine body', snd: 'base', take: 'steel', heavy: true, needs: ['bell', 'post1', 'post2', 'post3'], ins: [0, 3, 0], show: [.4, .4, 0], view: v(-24, 26, 3.4, 5.6), tap: { points: POSTS.map(a => W(20.6, a, 72.4)), d: UPV, travel: .2, hits: 2, view: v(-150, 34, 3.4, 6), task: 'Tap it down onto the posts' }, bolts: POSTS.map(a => ({ p: W(18.9, a, 58.6), d: UPV, s: .72, len: .75, look: 'slot', view: v(-a, 40, 2.8, 6) })) },
    cover: { name: 'Locking ring', task: 'Lay the locking ring over the stars', first: 'locking ring', snd: 'ring', needs: ['t1', 't2', 't3', 't4'], ins: [0, 2.2, 0], show: [.9, 0, 0], view: TOP,
      align: { key: 'coverOff', axis: UPV, hub: [0, 7.4, 0], off: -1.3, lift: .34, dir: UPV, win: .06, teeth: 90, reach: 2.3, guide: [-2.2, -1, 1.5], marks: [['cover', W(15.1, -10, 72)], ['body', W(16.6, -10, 72.4)]], tick: 'tooth', snd: 'mesh', task: 'Turn the ring until it drops', tip: 'Every star must find its notch', view: v(-4, 60, 2.6, 7) } },
    rev: { name: 'Reversing lever', task: 'Stand up the reversing lever', first: 'reversing lever', snd: 'pillar', needs: ['bell'], ins: W(20, REV), rot: [0, REV * RAD, 0], show: [.3, -.5, 0], view: v(-REV, 14, 3.1, 4.8), bolts: [{ ...slot(19.5, REV, 16.6, .6), len: .85, view: v(-REV + 10, -30, 2.6, 2) }] },
    sleeve: { name: 'Sleeve', task: 'Slide the sleeve over the body', first: 'sleeve', snd: 'case', take: 'cap', heavy: true, needs: ['k1', 'k2', 'k3', 'k4', 'rev'], ins: [0, 3, 0], show: [.3, 0, 0], view: v(-24, 24, 3.5, 6.4),
      align: { key: 'sleeveOff', axis: UPV, hub: [0, 7.2, 0], off: 1.5, win: .05, teeth: 72, reach: 2.9, guide: [-1.9, -.7, 2.35], marks: [['sleeve', W(23.8, 70, 60.4)], ['body', W(23.8, 70, 73.4)]], tick: 'tooth', snd: 'wbezel', task: 'Line up the arrow', tip: 'It points at the first slider', view: v(-46, 34, 3, 6.4) } },
    ring: { name: 'Knurled ring', task: 'Set the carriage ring on top', first: 'carriage ring', snd: 'case', take: 'cap', heavy: true, needs: ['sleeve'], ins: [0, 3, 0], show: [.45, 0, 0], view: v(-24, 32, 3.4, 7) },
    cbody: { name: 'Carriage disc', task: 'Put the carriage disc inside', first: 'carriage disc', snd: 'steel', needs: ['ring'], ins: [0, 2.6, 0], show: [.6, 0, 0], view: TOP },
    rres: { name: 'Eleven result dials', task: 'Lay in the eleven result dials', first: 'result dials', snd: 'wwheel', needs: ['cbody'], ins: [0, 2.4, 0], show: [.7, .6, 0], view: v(-10, 56, 2.9, 7.2), slow: true },
    rcnt: { name: 'Six counter dials', task: 'Lay in the six counter dials', first: 'counter dials', snd: 'wwheel', needs: ['cbody'], ins: [0, 2.4, 0], show: [.7, .6, 0], view: v(-150, 56, 2.9, 7.2), slow: true },
    star: { name: 'Star spring', task: 'Drop the star spring over the dials', first: 'star spring', snd: 'thin', needs: ['rres', 'rcnt'], ins: [0, 2.2, 0], show: [.9, 0, 0], view: TOP, ...click([0, .12, 0], { points: [0, 120, 240].map(a => ({ p: W(11, a, 79), d: UPV })), task: 'Press the spring flat', time: .16, snd: 'thin' }) },
    cap: { name: 'Window ring', task: 'Close the carriage with the window ring', first: 'window ring', snd: 'rail', take: 'cap', needs: ['star'], ins: [0, 2.2, 0], show: [.8, 0, 0], view: v(-10, 48, 3.1, 7.4), twist: { d: UPV, travel: .3, turns: 2, time: 2, task: 'Screw the window ring down' } },
    clear: { name: 'Clearing cap', task: 'Lay on the clearing cap', first: 'clearing cap', snd: 'cap', take: 'cap', needs: ['cap'], ins: [0, 2.2, 0], show: [.8, 0, 0], view: HI },
    clever: { name: 'Clearing ring', task: 'Fit the clearing ring', first: 'clearing ring', snd: 'thin', needs: ['clear'], ins: [0, 2, 0], rot: [0, -140 * RAD, 0], show: [1, 0, 0], view: v(60, 42, 3.5, 8), bolts: [{ p: W(12.6, -140, 85.6), d: UPV, s: .7, look: 'slim' }] },
    csleeve: { name: 'Carriage tube', task: 'Lock it all with the carriage tube', first: 'carriage tube', snd: 'tube', needs: ['clever'], ins: [0, 3, 0], show: [.3, 0, 0], view: HI, twist: { d: UPV, travel: .4, turns: 3, time: 2, task: 'Screw the tube in' } },
    cspring: { name: 'Carriage spring', task: 'Drop in the carriage spring', first: 'carriage spring', snd: 'compress', needs: ['csleeve'], ins: [0, 3, 0], show: [0, 0, .5], view: HI },
    bush: { name: 'Bushing', task: 'Press the spring down', tip: 'Push the bushing in', first: 'bushing', snd: 'brass', needs: ['cspring'], ins: [0, 2.2, 0], show: [.5, 0, 0], view: v(-20, 46, 2.4, 8.4), ...click([0, .34, 0], { points: [{ p: W(4.5, 0, 83.2), d: UPV }], task: 'Hold it down against the spring', time: 1, snd: 'compress' }) },
    snap: { name: 'Snap ring', task: 'Lock it with the snap ring', first: 'snap ring', snd: 'wbezel', needs: ['bush'], ins: [0, 2.2, 0], show: [.9, 0, 0], view: v(-20, 50, 2.2, 8.4), ...click([0, .1, 0], { points: [24, -24].map(a => ({ p: W(5, a, 84), d: UPV })), task: 'Press both ears until it snaps', time: .3, snd: 'ring' }) },
    crank: { name: 'Crank', task: 'Put the crank on the shaft', first: 'crank', snd: 'steel', take: 'cap', needs: ['snap'], ins: [0, 2.6, 0], rot: [0, CRANK * RAD, 0], show: [.6, .5, 0], view: HI,
      align: { key: 'crankOff', axis: UPV, hub: [0, 9.1, 0], off: -1.7, lift: .3, dir: UPV, win: .07, teeth: 36, reach: 2.4, guide: [-.9, .15, 1.6], marks: [['crank', [.7, 8.98, 0]], ['cap', W(9.2, 190, 88.4)]], tick: 'tooth', snd: 'mesh', task: 'Find the pin hole', tip: 'Turn the crank', view: v(-190 + 14, 44, 2.7, 8.6) } },
    cpin: { name: 'Taper pin', task: 'Tap in the taper pin', first: 'taper pin', snd: 'wtight', needs: ['crank'], ins: W(24, CRANK + 90), rot: [0, CRANK * RAD, 0], show: [0, .5, .4], view: v(-190 + 34, 22, 2.4, 8.8), tap: { points: [W(6.6, CRANK + 90, 89.8)], d: P(1, CRANK + 90), travel: .5, hits: 4, snd: 'hit', size: .7, task: 'Tap the pin through' } },
    handle: { name: 'Crank handle', task: 'Put on the crank handle', first: 'crank handle', snd: 'rail', needs: ['cpin'], ins: [0, 2.2, 0], show: [.3, 0, .3], view: v(-24, 26, 2.8, 9.2), twist: { d: UPV, travel: .34, turns: 4, time: 2, task: 'Screw the handle on' } },
    housing: { name: 'Housing', task: 'Slide the housing on from below', first: 'housing', snd: 'case', take: 'cap', heavy: true, slow: true, needs: ['handle'], ins: [0, -2.6, 0], show: [.2, 0, 0], view: v(-22, 6, 4.4, 3.5, 1.45), detents: { at: [.5], snd: 'rail' } },
    end: { name: 'End cap', task: 'Close the bottom', first: 'end cap', snd: 'lid', take: 'cap', needs: ['housing'], ins: [0, -2.2, 0], show: [-1.1, 0, 0], view: v(0, -52, 3.2, 1.2), bolts: FEET.map(a => slot(18.2, a, .5, .9)) },
  },
};
POSTS.forEach((a, i) => { LEVEL.parts['post' + (i + 1)] = { name: 'Post', task: i ? 'Stand up the next post' : 'Stand up the three posts', first: 'post', snd: 'pillar', twin: 'post', needs: ['bell'], ins: [0, 2.4, 0], show: [0, 0, .7], view: v(-24, 24, 3.3, 4), late: true, bolts: [{ ...slot(18.9, a, 16.6, .62), len: .85 }] }; });
LEVEL.starView = v(-24, -34, 3, 1.6); LEVEL.star = ['post1', 'post2', 'post3'];
const SETTLE = { axis: UPV, d: UPV, a: .035, travel: .16, hub: [0, 7, 0], n: 4, tick: 'tooth', snd: 'mesh', task: 'Jiggle them until the gears mesh', tip: 'Small moves, left and right' };
const set = (name, task, first, extra) => ({ name, task, first, snd: 'wwheel', needs: ['body'], ins: [0, 3, 0], show: [.2, .3, .5], slow: true, ...extra });
Object.assign(LEVEL.parts, {
  t1: set('Transmission shafts 1–4', 'Lower the first four shafts', 'first four shafts', { view: v(-40, 30, 3.3, 5.4), rock: SETTLE }), t2: set('Transmission shafts 5–8', 'Now shafts five to eight', 'shafts five to eight', { view: v(40, 30, 3.3, 5.4) }), t3: set('Transmission shafts 9–11', 'And nine to eleven', 'shafts nine to eleven', { view: v(110, 30, 3.3, 5.4), rock: SETTLE }),
  t4: set('Counter shafts', 'Add the six counter shafts', 'counter shafts', { view: v(-140, 30, 3.3, 5.4), turn: { var: 'th', hub: [0, 5, 0], axis: UPV, dir: -1, r: 2.3, reach: 3, turns: 1, clicks: 30, tick: 'cratch', hum: 'cturn', end: 'chome', task: 'Turn the drum', tip: 'All seventeen shafts should follow', view: v(-20, 30, 3.3, 4.8) } }),
});
[20, -80, 140].forEach((a, i) => { LEVEL.parts['c' + (i + 1)] = { name: 'Five carry slides', task: i ? 'Five more carry slides' : 'Fit five carry slides into the slots', first: 'carry slides', snd: 'thin', twin: 'carry', needs: ['cover'], ins: W(20, a), rot: [0, a * RAD, 0], show: [.2, .3, 0], view: v(-a, 24, 3, 6.2), each: o => o.children.map(g => ({ o: g, d: P(1, a + g.children[0].userData.a), len: 2 })), fit: o => o.children.forEach(g => { g.children[0].position.z = .14; }), fitted: o => o.children.forEach(g => { g.children[0].position.z = 0; }), press: { points: [-40, 0, 40].map(q => ({ p: W(21.6, a + q, 64), d: P(1, a + q) })), move: (o, k) => o.children.forEach((g, n) => { g.children[0].position.z = .14 * (1 - k[[0, 0, 1, 2, 2][n]]); }), task: 'Press them in until they click', time: .16, snd: 'wbezel' } }; });
[60, 20, -20, -60].forEach((a, i) => { LEVEL.parts['k' + (i + 1)] = { name: 'Two setting sliders', task: i ? 'Fit the next two sliders' : 'Fit the first two sliders', first: 'setting sliders', snd: 'pillar', twin: 'knob', needs: ['c1', 'c2', 'c3'], ins: W(20, a), rot: [0, a * RAD, 0], show: [.15, .3, 0], view: v(-a, 16, 3, 4.6), ...click([0, 0, .16], { points: [10, -10].map(q => ({ p: W(23, a + q, 49), d: P(1, a + q) })), task: 'Click both sliders in', time: .16, snd: 'wbezel' }), then: (s, tween) => tween(.9, k => { s.demo[i] = Math.sin(k * PI); }) }; });
LEVEL.order = LEVEL.trays.flat();

/* ---------- кинематика ---------- */
const CRANKED = ['axle', 'drum', 'dpin', 'crank', 'cpin', 'handle'], CARRIED = ['ring', 'cbody', 'rres', 'rcnt', 'star', 'cap', 'csleeve', 'clear', 'clever'], INK = ['housing', 'sleeve'];
const at0 = k => .07 + .036 * k, RUN = .22, AT1 = at0(16) + RUN + .07;      // когда барабан цепляет ось k и сколько длится перенос
const quick = (fn, d) => { try { return fn(); } catch { return d; } };
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.reset(); }
  reset() {
    Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, drumOff: 0, coverOff: 0, sleeveOff: 0, crankOff: 0, demo: [0, 0, 0, 0], set: Array(SET).fill(0), sv: Array(SET).fill(0), res: Array(RES).fill(0), cnt: Array(CNT).fill(0), rr: Array(RES).fill(0), rc: Array(CNT).fill(0), ax: Array(RES + CNT).fill(0), slide: Array(15).fill(0),
      pos: 0, ca: 0, cl: 0, clGoal: 0, la: 0, laGoal: null, sweep: null, up: 0, minus: false, rv: 0, rev: false, job: null, auto: false, v: 0, turns: 0, log: [], held: null, msg: null, tip: 99 });
  }
  stop() { this.running = false; }
  run() { this.running = true; this.set = [8, 7, 6, 5, 4, 3, 2, 1]; this.sv = this.set.slice(); this.res = digits(31415926535, RES); this.rr = this.res.slice(); this.cnt = digits(271828, CNT); this.rc = this.cnt.slice(); }      // на обложке — π и e
  hand(d, t) { this[t.var || 'th'] += d; return d; }
  kick(d) { if (this.ready && !this.running) this.crank(d); }
  progress() { return this.job ? (this.th - this.job.th) / TAU : 0; }
  // готовая машинка: всё обнулить, движок кольца обегает круг
  enter() { this.job = null; this.auto = false; this.minus = false; this.rev = false; this.set.fill(0); if (number(this.res) || number(this.cnt)) this.wipe(); this.tip = quick(() => localStorage.getItem('desk-curta-tip') ? 9 : 0, 0); this.mark(); }
  wipe() { if (this.job || this.sweep) return; this.clGoal = 1; this.grabRing(); this.sweep.auto = true; }

  /* ручка: только вперёд, пока оборот не закончен, каретка заперта */
  crank(d) {
    if (d <= 0) return 0; if (this.cl > .4 || this.clGoal) { this.say('Let the carriage drop first'); return 0; }
    if (!this.job) { const p = turnPlan({ set: this.set, res: this.res, cnt: this.cnt, pos: this.pos, minus: this.minus, rev: this.rev }); this.job = { th: this.th, res: p.res, cnt: p.cnt, r0: this.rr.slice(), c0: this.rc.slice(), a0: this.ax.slice(), hit: 0, minus: this.minus, pos: this.pos, set: number(this.set) }; }
    this.th += d; this.v += d; const j = this.job, u = (this.th - j.th) / TAU; this.roll(Math.min(u, 1));
    const n = Math.floor(u * 17); if (n > j.hit) { j.hit = n; this.b.sound('cratch', .35, .95 + n * .008); this.b.buzz(3); }
    if (u >= 1) { this.res = j.res.out; this.cnt = j.cnt.out; this.rr = this.res.slice(); this.rc = this.cnt.slice(); this.th = j.th + TAU; this.job = null; this.auto = false; this.turns++; this.log.push(j); this.b.sound('chome', .9); this.b.buzz(26); this.b.shake(.2); if (!this.running) { this.running = true; this.b.started(); } }
    return d;
  }
  roll(u) {       // где сейчас каждое колесо: сперва зубья барабана, потом перенос
    const j = this.job; this.slide.fill(0); const row = (steps, base, out, from) => { for (const { n, k, s, c } of steps) { const t = at0(k + base), a = ease((u - t) / RUN), b = ease((u - t - RUN - .01) / .05); out[n] = from[n] + s * a + c * b; this.ax[k + base] = j.a0[k + base] + (s * a + c * b) * 2; const q = base ? 9 + k : k - 1; if (c && q >= 0 && q < 15 && k) this.slide[q] = Math.sin(PI * clamp((u - t - RUN + .06) / .13, 0, 1)); } };
    row(j.res.steps, 0, this.rr, j.r0); row(j.cnt.steps, RES, this.rc, j.c0);
  }
  /* кольцо гашения: колесо встаёт на ноль, когда зубчатый сектор прошёл над ним */
  grabRing() { this.sweep ||= { from: this.la, r0: this.rr.slice(), c0: this.rc.slice(), n: 0 }; this.laGoal = null; }
  sweepBy(d) {
    const s = this.sweep; if (!s) return; this.la = clamp(this.la + d, s.from - TAU, s.from + TAU); const gone = Math.abs(this.la - s.from) / RAD, dir = Math.sign(this.la - s.from) || 1, base = -140 + s.from / RAD, near = a => (((a - base) * dir) % 360 + 360) % 360;
    const zero = (from, list, out, A) => list.forEach((v, i) => { const k = clamp((gone - near(A(i)) + 9) / 18, 0, 1), full = from[i] + (10 - v) % 10; out[i] = from[i] + (full - from[i]) * k; if (k >= 1 && v) { list[i] = 0; from[i] = out[i] = 0; } });
    zero(s.r0, this.res, this.rr, RESA); zero(s.c0, this.cnt, this.rc, CNTA); const n = Math.floor(gone / 20); if (n !== s.n) { s.n = n; this.b.sound('cratch', .5, 1.15); this.b.buzz(4); }
  }
  dropRing() { const s = this.sweep; if (!s) return; const a = this.la / RAD, stops = [-360, -140, 0, 220, 360], g = stops.reduce((p, q) => Math.abs(q - a) < Math.abs(p - a) ? q : p); this.laGoal = g * RAD; }      // стоп есть у нуля и между результатом и счётчиком

  /* палец на готовой машинке */
  touch(x, y, hand) {
    const ray = hand.ray(x, y), hit = (pick(ray, this)), c = V(0, .9, 0), ax = V(0, 1, 0), me = this; if (!hit) return null;
    if (hit.on === 'crank') {
      let a = hand.angle(x, y, V(0, 9.8, 0), ax), y0 = y, x0 = x, sum = 0, mode = '', back = 0; this.auto = false; hand.buzz(4);
      return { move(x, y, moved) { const b = hand.angle(x, y, V(0, 9.8, 0), ax), d = -wrap(b - a); a = b; if (mode === 'lift') return; const up = me.minus ? y - y0 : y0 - y; if (!me.job && !mode && up > 16 && up > Math.abs(x - x0) * 1.2) { mode = 'lift'; return me.pull(!me.minus); } if (!moved) return; if (d > 0) { sum += d; me.crank(Math.min(d, .5)); if (sum > .12) mode = 'turn'; } else if ((back -= d) > .5 && mode !== 'turn' && !me.job) { back = -9; me.b.sound('wtick', .8, .7); hand.buzz(12); me.say('The crank only turns clockwise'); } },
        up(moved) { if (mode === 'lift') return; if (me.job) me.auto = true; else if (!moved && !me.clGoal) { me.crank(.001); me.auto = !!me.job; } } };
    }
    if (hit.on === 'slider') {
      const i = hit.i, v0 = this.set[i], y0 = y, px = Math.max(12, 2 * K * hand.ppu * Math.cos(hand.view.el)); if (this.job) return this.busy(); this.held = i; hand.buzz(4);
      return { move(x, y, moved) { if (moved) me.dial(i, Math.round(v0 + (y - y0) / px)); }, up(moved) { if (!moved) me.dial(i, (v0 + 1) % 10); me.held = null; } };
    }
    if (hit.on === 'rev') return { move() {}, up(moved) { me.flip(!me.rev); } };
    if (hit.on === 'ring' || hit.on === 'carriage') {
      if (this.job) return this.busy(); const ring = hit.on === 'ring', flatHit = ring || hit.top, C = V(0, ring ? 8.5 : 7.9, 0), read = (x, y) => flatHit ? hand.angle(x, y, C, ax) : x / (2.65 * hand.ppu); let a = read(x, y), on = false, was = this.pos;
      return { move(x, y, moved) { const b = read(x, y), d = flatHit ? wrap(b - a) : b - a; a = b; if (!moved) return; if (!on) { on = true; me.clGoal = 1; me.b.sound('clift', .8); hand.buzz(10); if (ring) me.grabRing(); } if (ring) return me.sweepBy(d); me.ca = clamp(me.ca + d, -.12, STEP * 5 * RAD + .12); me.caHold = true; const p = clamp(Math.round(me.ca / RAD / STEP), 0, 5); if (p !== was) { was = p; me.b.sound('tooth', .7, .9); hand.buzz(8); } me.pos = p; },
        up(moved) { me.caHold = false; if (!on) return me.say(ring ? 'Sweep the ring in a circle to clear' : 'Drag the ring sideways to shift'); if (ring) me.dropRing(); else me.clGoal = 0; } };
    }
    return null;
  }
  busy() { this.say('Finish the turn first'); return { move() {}, up() {} }; }
  dial(i, v) { v = clamp(v, 0, 9); if (this.job) return; if (v !== this.set[i]) { this.set[i] = v; this.b.sound('cslide', .75, .94 + v * .014); this.b.buzz(6); } }
  pull(on) { if (this.job || this.minus === on) return; this.minus = on; this.b.sound(on ? 'clift' : 'cdrop', .7, 1.2); this.b.buzz(14); }
  flip(on) { if (this.job || this.rev === on) return; this.rev = on; this.b.sound('cslide', .9, .7); this.b.buzz(10); }
  say(t) { this.msg = { t, left: 2.4 }; }

  /* показания и урок: семь коротких шагов, каждый ждёт действия */
  read() { const f = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009'); return [['Set', f(number(this.set))], ['Turns', f(number(this.cnt))], ['Result', f(number(this.res))]]; }
  mark() { this.base = { turns: this.turns, set: number(this.set), pos: this.pos, res: number(this.res) }; }
  teach() { this.tip = 0; this.mark(); }
  lesson() {
    if (this.msg) return this.msg.t; const b = this.base ||= { turns: 0, set: 0, pos: 0, res: 0 }, n = number(this.set), r = number(this.res), idle = this.held == null && !this.job, turned = this.turns > b.turns && idle, last = this.log.at(-1), f = x => x.toLocaleString('en-US').replace(/,/g, '\u2009');
    const L = [['Let’s add 7 and 5. Pull the right-hand slider down to 7', () => n > 0 && idle], ['Turn the crank once, clockwise', () => turned], [`${f(r)} is in. Now move the slider to 5`, () => n !== b.set && n > 0 && idle], ['Turn the crank again', () => turned], [`${f(r)}! A brass slide carried the ten. Drag the knurled ring one step to multiply by 10`, () => this.pos !== b.pos && !this.caHold], ['Turn the crank: it adds ten times as much', () => turned], ['To subtract, pull the crank up, then turn it', () => turned && last?.minus], ['Sweep the clearing ring all the way around', () => !r && !number(this.cnt) && !this.sweep], ['That is everything. Try 123 × 45', () => turned]];
    const s = L[this.tip]; if (!s) return NOTE; if (s[1]()) { this.tip++; this.mark(); if (this.tip >= L.length) quick(() => localStorage.setItem('desk-curta-tip', '1')); this.b.buzz(8); return this.lesson(); } return s[0];
  }

  step(dt) {
    const go = (k, to, r) => { this[k] += (to - this[k]) * (1 - Math.exp(-dt * r)); if (Math.abs(this[k] - to) < 1e-3) this[k] = to; };
    if (this.auto && this.job) { const u = this.progress(); this.crank(dt * TAU * 1.15 * (.35 + .65 * Math.min(1, u * 6 + .2)) * (u > .93 ? .7 : 1)); }
    for (let i = 0; i < SET; i++) this.sv[i] += (this.set[i] - this.sv[i]) * (1 - Math.exp(-dt * 26));
    const c0 = this.cl; go('cl', this.clGoal, 16); if (c0 > .12 && this.cl <= .12 && !this.clGoal) { this.b.sound('cdrop', .9); this.b.buzz(18); } if (!this.caHold) go('ca', this.pos * STEP * RAD, 18); go('up', this.minus ? 1 : 0, 20); go('rv', this.rev ? 1 : 0, 20);
    if (this.sweep?.auto) { this.sweepBy(-dt * 4.6 * clamp(this.cl * 1.4 - .3, 0, 1)); if (this.la <= this.sweep.from - TAU + .001) { this.sweep.auto = false; this.dropRing(); } }
    if (this.laGoal != null) { const g = this.laGoal, d = g - this.la, k = Math.sign(d) * Math.min(Math.abs(d), dt * 7); if (this.sweep) this.sweepBy(k); else this.la += k; if (Math.abs(g - this.la) < 1e-3) { this.la = Math.abs(Math.abs(g) - TAU) < 1e-3 ? 0 : g; this.laGoal = null; this.sweep = null; this.rr = this.res.slice(); this.rc = this.cnt.slice(); this.clGoal = 0; } }
    if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; this.sp = (this.sp || 0) + (this.v / Math.max(dt, .001) - (this.sp || 0)) * (1 - Math.exp(-dt * 12)); this.v = 0; if (this.sp > .3 || this.hum) { this.hum = this.sp > .3; this.b.loop?.('cturn', this.hum ? clamp(this.sp * .09, 0, .6) : 0, clamp(.75 + this.sp * .05, .7, 1.4)); }
  }
  pose() {
    const o = this.p, wave = this.running || this.ready ? null : (this.th / TAU % 1 + 1) % 1, put = (id, a, up = 0) => { const q = o[id]; if (!q.placed || q.loose) return; const m = q.obj, r = (q.def.rot?.[1] || 0) + a; m.rotation.set(0, r, 0); m.position.copy(q.home); if (q.home.x || q.home.z) m.position.applyAxisAngle(m.up, a); m.position.y += up; };
    const T0 = -this.th, L = this.up * .3; for (const id of CRANKED) put(id, T0 + (id === 'drum' ? this.drumOff : id === 'crank' ? this.crankOff : 0), L); put('wheel', T0); put('bell', T0); put('cover', this.coverOff); put('sleeve', this.sleeveOff);
    for (const id of CARRIED) put(id, this.ca + (id === 'clear' || id === 'clever' ? this.la : 0), this.cl * .34);
    for (const id of ['t1', 't2', 't3', 't4']) for (const u of o[id].obj.userData.ax) { const w = o[id].placed ? wave == null ? this.ax[u.k] : 18 * ease((wave - at0(u.k)) / RUN) : 0; u.spin.rotation.y = w * 36 * RAD; if (u.slide) u.slide.position.y = -this.val(u.k) * 2 * K; }
    [1, 2, 3, 4].forEach((n, i) => o['k' + n].obj.userData.in.userData.units.forEach((u, j) => { const q = this.val(i * 2 + j, o['k' + n]); u.slide.position.y = -q * 2 * K; u.spin.rotation.y = q * 36 * RAD; }));
    [1, 2, 3].forEach((n, i) => o['c' + n].obj.userData.sl.forEach((m, j) => { m.position.y = -.16 * this.slide[i * 5 + 4 - j]; })); o.rev.obj.userData.slide.position.y = -this.rv * .4;
    o.rres.obj.userData.rolls.forEach((m, i) => { m.rotation.z = this.rr[i] * 36 * RAD; }); o.rcnt.obj.userData.rolls.forEach((m, i) => { m.rotation.z = this.rc[i] * 36 * RAD; });
    if (o.cspring.placed) o.cspring.obj.scale.y = (o.bush.placed ? .88 + o.bush.obj.userData.in.position.y * .75 * .47 : 1) * (1 - this.cl * .2); for (const id of INK) for (const m of o[id].obj.children) if (m.userData.ink) m.visible = !this.clearView?.();
  }
  val(i) { return this.running || this.ready ? this.sv[i] : this.demo[i >> 1] * 9; }
}
const NOTE = 'Drawn from the Contina factory prints, translated by Chris Hurt (CC BY 4.0). Unofficial model';

// Куда попал палец: простые тела вместо настоящих деталей, ручка и кольцо с запасом под палец
const RAY = new T.Raycaster(), solid = g => new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }));
const HIT = { crank: solid(new T.CylinderGeometry(.8, .8, 2.1, 12)), dome: solid(new T.CylinderGeometry(.8, .85, 1.1, 16)), arm: solid(new T.BoxGeometry(1.1, .9, 1.7)), ring: solid(new T.CylinderGeometry(1.15, 1.15, .7, 16)), carriage: solid(new T.CylinderGeometry(2.7, 2.7, 1.8, 40)), body: solid(new T.CylinderGeometry(2.6, 2.6, 4.6, 40)) };
function pick(ray, s) {
  const a = CRANK - s.th / RAD, up = s.up * .3, cl = s.cl * .34, put = (m, p, r = 0) => { m.position.set(...p); m.rotation.y = r * RAD; m.updateMatrixWorld(); }; put(HIT.crank, W(15, a, 101 + s.up * 3), a); put(HIT.dome, [0, 9.1 + up, 0]); put(HIT.arm, W(9, a, 91.8 + s.up * 3), a); put(HIT.ring, W(27.5, -140 + (s.la + s.ca) / RAD, 85 + cl * 10)); put(HIT.carriage, [0, 7.05 + cl, 0]); put(HIT.body, [0, 3.9, 0]);
  RAY.ray.copy(ray); const h = RAY.intersectObjects(Object.values(HIT), false)[0]; if (!h) return null; const on = Object.keys(HIT).find(k => HIT[k] === h.object); if (on === 'dome' || on === 'arm' || on === 'crank') return { on: 'crank' };
  if (on === 'ring') return { on }; if (on === 'carriage') return { on, top: Math.abs(h.point.y - 7.95 - cl) < .06 }; const f = Math.atan2(h.point.x, h.point.z) / RAD, near = g => Math.abs(wrap((f - g) * RAD)) / RAD; if (near(REV) < 14 && h.point.y > 4) return { on: 'rev' };
  let i = 0; for (let k = 1; k < SET; k++) if (near(SETA(k)) < near(SETA(i))) i = k; return near(SETA(i)) < 13 ? { on: 'slider', i } : null;
}

export const curta = {
  id: 'curta', short: 'Curta', words: { apart: 'The calculator will come apart into pieces.', go: 'Calculate', take: 'wpick', heavy: 'steel' }, name: 'Curta', about: 'Pocket calculator, 1948', price: 0, rate: 0, looks, upright: true,
  level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['houseA', 'sleeveA'], body: { c: [0, 5.2, 0], w: 5.4, d: 5.4, low: 7.4 },
  sounds: 'base shaft wwheel thin tight mesh tooth hit wtight wbezel pillar case cap steel tube compress brass ring lid rail wscrew wtick flip cratch cturn chome clift cdrop cslide'.split(' '), note: NOTE,
  controls: [{ label: 'Subtract', flip: (s, v) => s.pull(v), get: s => s.minus }, { label: 'X-ray body' }],
};
