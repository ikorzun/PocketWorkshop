// Трещотка с переключением и быстрым сбросом головки. Чертежи: US 6,109,140 (рис. 1–5: колесо, собачка на оси рычажка, шарик с пружиной, стержень с выемкой),
// US 3,208,318 (рис. 1–4: стержень, пружина и шарик в квадрате), US 4,520,697 (рис. 3, 5, 9: головка, крышка на винтах, порядок сборки).
// Миллиметры: ось колеса — Y, рычажок и крышка сверху, квадрат вниз, рукоятка уходит в −X. На плане u = x, v = −z.
import * as T from '../../vendor/three.js';
import { cyl, lathe, brick, box, ext, tube, hole, rounded, poly, link, knurl, tubePath, spring, inside, click, Build } from '../kit.js';
import { caps, loadCaps, matcap, paint, inked, texture } from '../materials.js';
import { N, PITCH, RT, RR, D, PHI, BALL, SLOT, SLOT_X, wheelPts, pawlPts, cavity, lift, ballAt } from './ratchet-teeth.js';
import { Pit, KINDS } from './ratchet-pit.js';
import { host } from '../host.js';

const PI = Math.PI, TAU = PI * 2, K = .06, V = (x, y, z) => new T.Vector3(x, y, z), XX = V(1, 0, 0), YY = V(0, 1, 0), ZZ = V(0, 0, 1);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, at = (x, y, z = 0) => [x * K, y * K, z * K];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);
const FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif';
const noGrain = g => { g.setAttribute('grain', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); return g; }, skin = (g, mat) => { const o = new T.Mesh(noGrain(g), mat); o.castShadow = o.receiveShadow = true; return o; }, group = (...a) => { const g = new T.Group(); g.add(...a); return g; };
const shift = (o, h) => { const g = new T.Group(); o.position.set(-h[0], -h[1], -h[2]); g.add(o); return g; };

/* ---------- поверхности по контуру ---------- */
const flat = (s, h, b = .1, n = 16) => { const g = ext(s, h, b, n); g.rotateX(-PI / 2); g.userData.along = 'x'; return g; };
// стенка: кольца точек плана на разных высотах; rings = [[точки], y]. inn — лицом внутрь
function wall(rings, inn, f = (u, y) => y, crease = .5) {
  const P = [], q = (p, y) => [p[0], f(p[0], y), -p[1]]; for (let i = 0; i < rings.length - 1; i++) { const [a, ya] = rings[i], [b, yb] = rings[i + 1], n = a.length; for (let j = 0; j < n; j++) { const k = (j + 1) % n, s = [q(a[j], ya), q(a[k], ya), q(b[k], yb), q(b[j], yb)]; for (const e of inn ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) P.push(...s[e]); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); return T.toCreasedNormals(g, crease);
}
// плоская грань на высоте y, вверх или вниз; высота может плавно меняться вдоль u
function cap(s, y, down, f, df) {
  let g = new T.ShapeGeometry(s, 24).toNonIndexed(); const p = g.attributes.position, n = g.attributes.normal, c = down ? -1 : 1; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), k = V(df ? -df(u) * y * c : 0, c, 0).normalize(); p.setXYZ(i, u, f ? f(u, y) : y, -v); n.setXYZ(i, k.x, k.y, k.z); }
  if (down) for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i), p.getY(i), p.getZ(i)], m = [n.getX(i), n.getY(i), n.getZ(i)]; p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); n.setXYZ(i, n.getX(i + 1), n.getY(i + 1), n.getZ(i + 1)); p.setXYZ(i + 1, ...a); n.setXYZ(i + 1, ...m); } g.userData.along = 'x'; return g;
}
const holed = (s, ...h) => { s.holes.push(...h); return s; }, pathOf = p => new T.Path(p.map(([x, y]) => new T.Vector2(x, y))), circle = (x, y, r, n = 64) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r]);

/* ---------- головка ---------- */
const TOP = 6.5, LEDGE = 4.3, FLOOR = -4.2, NECK = -49, SCREWS = [[8.2, 11.7], [-27.6, -5.4], [8.2, -11.7], [-27.6, 5.4]], HUB = 8.75, STUB = 1.7, BY = 1.9;      // BY — высота шарика с пружиной: у самого верха, чтобы были видны
const half = (() => { const p = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 122 * PI / 180; p.push([Math.cos(a) * 18, Math.sin(a) * 18]); } const c = new T.CatmullRomCurve3([p.at(-2), p.at(-1), [-15.4, 13.5], [-20.5, 12.9], [-26.5, 11.5], [-32.5, 8.8], [-39, 6.2], [NECK, 4.6], [NECK - 7, 4.5]].map(([x, y]) => V(x, y, 0)), false, 'centripetal'); for (let i = 1; i < 90; i++) { const q = c.getPoint(1 / 8 + i / 90 * 6.05 / 8); if (q.x < p.at(-1)[0] && q.x > NECK) p.push([q.x, q.y]); } return p; })();
const outline = d => { const l = half.map(([x, y], i) => { const a = half[Math.max(0, i - 1)], b = half[Math.min(half.length - 1, i + 1)], tx = i ? b[0] - a[0] : 0, ty = i ? b[1] - a[1] : 1, L = Math.hypot(tx, ty); return [x - ty / L * d, Math.max(0, y + tx / L * d)]; }); return [...l, ...l.slice(1).reverse().map(([x, y]) => [x, -y])]; };      // контур, сдвинутый внутрь на d
const low = u => mix(.68, 1, ease((u - NECK) / 17)), tall = (u, y) => y * low(u), slope = u => (low(u + .1) - low(u - .1)) / .2;      // к рукоятке головка становится ниже
const grow = d => { const a = 15.9 + d, b = 10.3 + d, L = 22.4, t = Math.acos((a - b) / L), p = [], n = 44; for (let i = 0; i <= n; i++) { const q = -(PI - t) + (2 * PI - 2 * t) * i / n; p.push([Math.cos(q) * a, Math.sin(q) * a]); } for (let i = 0; i <= n; i++) { const q = PI - t + 2 * t * i / n; p.push([-L + Math.cos(q) * b, Math.sin(q) * b]); } return p; }, plate = grow(0);      // груша: два круга и касательные, мелким шагом

/* ---------- краски ---------- */
const SIZES = ['10', '13', '17', '19', '21'];
function looks(M) {
  if (M.chromeR) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .57, .6], ...o }), plastic = (tint, o) => matcap('porcelain', { tint, shade: [.6, .6, .66], ...o });
  Object.assign(M, {
    chromeR: met('polish', 0, { tint: [1.06, 1.07, 1.1] }), headR: met('polish', 0, { tint: [1.06, 1.07, 1.1] }), millR: met('ground', [.05, .03, 26], { tint: [.8, .81, .85] }), plateR: met('satin', 0, { tint: [.92, .93, .96] }), wheelR: met('steel', [.05, .02, 30], { tint: [1.12, 1.1, 1.04] }), pawlR: met('satin', 0, { tint: [.26, .5, 1.08] }),
    ballR: met('polish', 0, { tint: [1.1, 1.1, 1.12] }), springR: met('spring', 0), pinR: met('polish', [.05, .03, 30], { tint: [.96, .96, .98] }), capR: met('redAlu', [.05, .02, 30]), leverR: met('rhodium', 0, { tint: [1.02, 1.03, 1.06] }), dotR: paint(0xd3261c), gripR: plastic([.1, .46, .58]), ribR: matcap('rubber', { tint: [1.1, 1.1, 1.15], shade: [.6, .6, .62] }), sockR: met('rhodium', 0, { tint: [.98, .99, 1.02] }), satR: met('satin', 0, { tint: [.86, .87, .9] }),
    greaseR: plastic([1.12, .5, .08], { transparent: true, opacity: .96 }), filmR: plastic([1.12, .55, .12], { transparent: true, opacity: .3, depthWrite: false }), railR: met('blackAlu', [.04, .03, 24], { tint: [1.5, 1.5, 1.6] }), polish: M.polish || met('polish', [.08, .03, 30]),
    sizeR: inked(1000, 100, (g, w, h) => { g.font = `800 84px ${FACE}`; SIZES.forEach((s, i) => g.fillText(s, (i + .5) * w / 5, h / 2 + 4)); }, [.1, .1, .11]), sizeW: inked(1000, 100, (g, w, h) => { g.font = `800 84px ${FACE}`; SIZES.forEach((s, i) => g.fillText(s, (i + .5) * w / 5, h / 2 + 4)); }, [1.1, 1.1, 1.05]),
    wordR: inked(512, 128, (g, w, h) => { g.font = `800 92px ${FACE}`; g.fillText('ON', w * .25, h / 2 + 4); g.fillText('OFF', w * .75, h / 2 + 4); }, [.08, .08, .09]),
  });
}
// бирка из листа: i-я из n колонок; дуга на цилиндре или плоский лоскут
const tag = (g, i, n) => { const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, (i + u.getX(k)) / n); return g; }, ink = (g, m) => { const o = new T.Mesh(noGrain(g), m); o.userData.ink = o.userData.noGhost = true; o.receiveShadow = true; return o; };

/* ---------- детали ---------- */
const FL = -66, RZ = 9, ROW = [[-99.6, 10, 8.2], [-77, 13, 9.6], [-53.4, 17, 11.8], [-27.4, 19, 13.2]], DRIVE = 10.8;      // пол под рейкой; место, размер под ключ, радиус головки
const HOME = {
  handle: at(-14, 0), grip: at(-77, 0), wheel: at(0, 0), dspring: at(SLOT_X + .1, BY), dball: at(ballAt(PHI), BY), pawl: at(-D, 0), cball: at(0, -12.5, 5.15), rspring: at(0, -2.4), pin: at(0, 0), grease: at(0, 0), plate: at(-8, 5.3), lever: at(-D, 7), cap: at(0, 10.6), rail: at(-61.6, FL + 1, RZ), sockets: at(-52, FL + 16, RZ), ext: at(0, -28), socket: at(0, -53),
};
const hexPath = (af, C = T.Path) => { const r = af / Math.sqrt(3), p = new C(); for (let i = 0; i < 6; i++) p[i ? 'lineTo' : 'moveTo'](Math.cos(i * PI / 3) * r, Math.sin(i * PI / 3) * r); p.closePath(); return p; }, sq = (a, r, C = T.Path) => rounded(-a, -a, a, a, r, C), disc = r => new T.Shape().absarc(0, 0, r, 0, TAU);
// головка: шестигранник смотрит вверх, квадрат вниз; низ в y = 0
function sock(q, af, R, h, y = 0, up = 1) {
  const r2 = Math.max(DRIVE, R - 1.6), dn = h * .44, Y = t => y + (up > 0 ? t : h - t), f = up > 0 ? p => p : p => p.map(([r, t]) => [r, h - t]).reverse(), L = [[r2 - .7, 0], [r2, .7], [r2, dn - 1.6], [r2 - .5, dn - 1.2], [r2 - .5, dn - .4], [R, dn + 1.6], [R, h - .9], [R - .9, h]]; q.add(lathe(f(L), 'y', 56), 'sockR', [0, y, 0]);
  q.add(flat(holed(disc(r2 - .6), sq(6.45, .5)), dn, 0, 28), 'sockR', [0, Y(dn / 2), 0]).add(flat(holed(disc(R - .85), hexPath(af)), h - dn, .12, 28), 'sockR', [0, Y(dn + (h - dn) / 2), 0]); return q;
}
const label = (M, i, r, y, az, white) => { const g = new T.CylinderGeometry(r, r, 3.6, 10, 1, true, az - 3.6 / r, 7.2 / r); g.scale(K, K, K); g.translate(0, y * K, 0); return ink(tag(g, i, 5), white ? M.sizeW : M.sizeR); };
const MAKE = {
  handle: M => {
    const o = outline, q = B(), h = B(), up = [[o(.95), -TOP], [o(.42), -TOP + .16], [o(.12), -TOP + .5], [o(0), -TOP + 1.1], [o(0), TOP - 1.1], [o(.12), TOP - .5], [o(.42), TOP - .16], [o(.95), TOP]]; h.add(wall(up, 0, tall, .9), 'headR');
    h.add(cap(holed(poly(o(.95)), pathOf(grow(.12))), TOP, 0, tall, slope), 'headR').add(cap(holed(poly(o(.95)), pathOf(circle(0, 0, HUB + .15))), -TOP, 1, tall, slope), 'headR');
    const pl = grow(.12), cv = cavity, hub = circle(0, 0, HUB + .15), ax = circle(-D, 0, 2.5, 28); h.add(wall([[pl, LEDGE], [pl, TOP]], 1), 'headR').add(cap(holed(poly(pl), pathOf(cv), ...SCREWS.map(([u, v]) => hole(u, v, .85))), LEDGE), 'millR').add(wall([[cv, FLOOR], [cv, LEDGE]], 1), 'millR').add(cap(holed(poly(cv), pathOf(hub), pathOf(ax)), FLOOR), 'millR').add(wall([[hub, -TOP], [hub, FLOOR]], 1), 'millR').add(wall([[ax, FLOOR - 1.5], [ax, FLOOR]], 1), 'dark').add(cap(poly(ax), FLOOR - 1.5), 'dark');
    for (const [u, v] of SCREWS) { const c = circle(u, v, .85, 18); h.add(wall([[c, -.5], [c, LEDGE]], 1), 'dark').add(cap(poly(c), -.5), 'dark'); }
    h.add(brick(-D - 7.4 - SLOT_X, BY - 1.5 - FLOOR, SLOT * 2), 'millR', [(SLOT_X - D - 7.4) / 2, (FLOOR + BY - 1.5) / 2, 0]);      // дно паза под пружину
    q.add(cyl(4.9, 4.9, 58, 'x', 36), 'chromeR', [-74.6, 0, 0]).add(lathe([[4.6, -51.6], [6.3, -51.6], [6.6, -51.2], [6.6, -48.4], [6.1, -47.7], [4.4, -47.5]], 'x', 44), 'chromeR').add(knurl(4.95, -103, -53, 40, 28, .3, 'x'), 'satR');
    return shift(group(h.done(M), q.done(M)), HOME.handle);
  },
  grip: M => {
    const q = B(), n = 12; q.add(lathe([[5.27, -103.8], [6.2, -103.8], [7.4, -103.2], [8.3, -101.6], [8.5, -99], [8.1, -95.6], [7.5, -93.8], [7.4, -92.8], [7.4, -65.2], [7.5, -64.2], [8.2, -61.6], [8.5, -58.6], [8.1, -55], [7.3, -53], [6.6, -52.2], [5.27, -52.2], [5.27, -103.8]], 'x', 52), 'gripR'); for (let i = 0; i < n; i++) { const x = -92 + i * 2.36; q.add(lathe([[7.3, x], [7.95, x + .15], [8.25, x + .6], [8.25, x + 1.35], [7.95, x + 1.8], [7.3, x + 1.95], [7.3, x]], 'x', 44), 'ribR'); }
    q.add(lathe([[0, -106.6], [4.6, -106.6], [5.6, -106.1], [6.1, -105.2], [6.1, -104.1], [0, -104.1]], 'x', 44), 'chromeR').add(tube(1.3, 2.2, -.1, .25, 'x', 28, .08), 'satR', [-106.75, 0, 0]); return shift(q.done(M), HOME.grip);
  },
  wheel: M => {
    const q = B(), w = poly(wheelPts()); q.add(flat(holed(poly(wheelPts()), hole(0, 0, 4.9)), 6.5, .22), 'wheelR', [0, .75, 0]).add(flat(holed(w, hole(0, 0, 3.35)), 1.6, .15), 'wheelR', [0, -3.2, 0]).add(tube(4.95, 7.1, 3.8, 4.25, 'y', 48, .12), 'wheelR').add(tube(3.35, HUB, -6.7, -3.9, 'y', 56, .3), 'wheelR');
    const a = 6.35, s = new T.Shape(), y0 = -18, y1 = -6.6; s.moveTo(-a, -3.3); s.lineTo(-a, a - .7); s.quadraticCurveTo(-a, a, -a + .7, a); s.lineTo(a - .7, a); s.quadraticCurveTo(a, a, a, a - .7); s.lineTo(a, -3.3); s.lineTo(.6, -3.3); s.absarc(0, 0, 3.355, -PI / 2 + .18, -PI / 2 - .18, false); s.closePath();      // квадрат: три стенки одним профилем, четвёртая с окошком под шарик
    q.add(flat(s, y1 - y0, 0, 28), 'wheelR', [0, (y0 + y1) / 2, 0]); const f = rounded(-a, y0, a, y1, .05); f.holes.push(hole(0, -12.5, 1.72)); q.add(ext(f, a - 3.3, 0, 28), 'wheelR', [0, 0, (a + 3.3) / 2]).add(tube(1.72, 2.5, 0, .1, 'z', 32, .04), 'satR', [0, -12.5, a - .02]);
    return q.done(M);
  },
  dspring: M => { const g = spring(1.15, 5, 6, .2), o = skin(g.scale(K, K, K), M.springR); return group(o); },
  dball: M => { const o = skin(new T.SphereGeometry(BALL * K, 28, 20), M.ballR); return group(o); },
  pawl: M => {
    const s = poly(pawlPts), d = new T.Path(), r = 3.3; d.absarc(0, 0, r, .62, TAU - .62, false); d.closePath(); s.holes.push(d); return B().add(flat(s, 6.2, .16, 24), 'pawlR', [0, .8, 0]).add(flat(holed(poly(pawlPts), hole(0, 0, .8)), 1.7, .14, 24), 'pawlR', [0, -3.05, 0]).add(tube(.8, 2.35, -5.3, -3.8, 'y', 32, .15), 'pinR').done(M);
  },
  cball: M => { const o = skin(new T.SphereGeometry(1.9 * K, 32, 22), M.ballR); return group(o); },
  rspring: M => { const g = spring(4.05, 5.1, 4.5, .4); g.rotateZ(PI / 2); return group(skin(g.scale(K, K, K), M.springR)); },
  pin: M => {
    const q = B(), s = new T.Shape(); s.absarc(0, 0, 3.2, -PI / 2 + 1.2, PI * 1.5 - 1.2, false); s.closePath();
    q.add(lathe([[0, -17.6], [2.7, -17.6], [3.2, -17.1], [3.2, -11.4]], 'y', 40), 'pinR').add(flat(s, 2.9, 0, 30), 'pinR', [0, -9.95, 0]).add(cyl(3.2, 3.2, 11.1, 'y', 40), 'pinR', [0, -2.95, 0]).add(lathe([[3.2, 2.7], [4.6, 2.7], [4.75, 2.85], [4.75, 3.85], [4.6, 4], [STUB, 4], [STUB, 10.1], [STUB - .4, 10.5], [0, 10.5]], 'y', 40), 'pinR').add(knurl(STUB + .06, 6.8, 10, 20, 7, .16, 'y'), 'satR');
    return inside(q.done(M));
  },
  grease: M => {
    const o = new T.Group(), l = [], f = skin(flat(holed(poly(wheelPts(.13)), hole(0, 0, 8.4)), 6.8, .1).scale(K, K, K), M.filmR); f.castShadow = false; f.userData.noGhost = f.userData.noBox = true; f.renderOrder = 2; f.position.y = .75 * K; for (let i = 0; i < 6; i++) { const a = (i * 58 + 24) * PI / 180, c = 1 + i % 3 * .12, g = new T.LatheGeometry([[2.3, -.35], [2.5, .1], [2.25, .6], [1.6, 1.05], [.85, 1.45], [.35, 1.95], [0, 2.35]].map(([x, y]) => new T.Vector2(x * c, y * c)), 28), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = Math.max(0, p.getY(k)); p.setX(k, p.getX(k) * 1.12 + y * y * .2); } g.computeVertexNormals(); const b = skin(g.scale(K, K, K), M.greaseR); b.position.set(Math.cos(a) * 11.5 * K, 4.9 * K, -Math.sin(a) * 11.5 * K); b.rotation.y = a; l.push(b); }
    o.add(...l, f); o.userData.list = l; o.userData.film = f; return o;
  },
  plate: M => {
    const s = holed(poly(plate), hole(0, 0, 2.15), hole(-D, 0, 3.5), ...SCREWS.map(([u, v]) => hole(u, v, .95))), q = B().add(flat(s, 1.95, .2, 40), 'plateR', [0, 5.3, 0]).add(tube(2.15, 3.2, 6.22, 6.42, 'y', 40, .08), 'polish'); const word = (i, u, v, w) => { const g = new T.PlaneGeometry(w, w / 2).rotateX(-PI / 2); g.scale(K, K, K); const m = ink(tag(g, i, 2), M.wordR); m.position.set(...at(u, 6.29, -v)); return m; };
    for (const s of [1, -1]) q.add(brick(1.5, .05, .5), 'dark', [-D + Math.cos(PHI) * 9.4, 6.28, s * Math.sin(PHI) * 9.4], [0, -s * PHI, 0]); return shift(group(q.done(M), word(1, -9.4, 5.9, 7), word(0, -9.4, -5.9, 7)), HOME.plate);
  },
  lever: M => {
    const q = B(), r = 3.2, d = new T.Shape(); d.absarc(0, 0, r, .62, TAU - .62, false); d.closePath(); d.holes.push(hole(0, 0, 1)); q.add(flat(d, 8.9, .1, 24), 'pinR', [0, 2.4, 0]);
    q.add(lathe([[1, 6.6], [5.7, 6.6], [6.1, 7], [6.1, 8.2], [5.4, 9], [1.9, 9.1], [1.9, 8.4], [1, 8.4], [1, 6.6]], 'y', 48), 'leverR').add(flat(holed(link(-3, 0, 4.4, -14.6, 0, 3), hole(0, 0, 1.3)), 1.9, .3, 20), 'leverR', [0, 7.45, 0]); for (let i = 0; i < 4; i++) q.add(box(.7, .5, 4.2, .2), 'leverR', [-11.2 - i * 1.25, 8.9, 0]);
    q.add(ext(poly([[4.9, -1.9], [8.3, 0], [4.9, 1.9], [4.1, 0]]), 2.3, .2, 4).rotateX(-PI / 2), 'dotR', [0, 7.9, 0]); return shift(q.done(M), at(0, 7));
  },
  cap: M => { const q = B().add(lathe([[STUB, 9.1], [3.9, 9.1], [4.4, 9.5], [4.4, 11.2], [4.05, 12], [2.9, 12.5], [0, 12.65]], 'y', 44), 'capR').add(knurl(4.44, 9.7, 11.1, 44, 2, .16, 'y'), 'capR').add(cyl(STUB, STUB, .1, 'y', 24), 'dark', [0, 9.12, 0]); return inside(shift(q.done(M), HOME.cap)); },
  rail: M => {
    const q = B(), L = 96, X = -61.6; q.add(ext(poly([[-7.2, 2.8], [-7.2, .6], [-6.6, 0], [6.6, 0], [7.2, .6], [7.2, 2.8], [6.4, 2.8], [6.4, 1], [-6.4, 1], [-6.4, 2.8]]), L, .12, 6).rotateY(PI / 2), 'railR', [X, FL, RZ]); const o = new T.Group(), tags = [];
    ROW.forEach(([x], i) => { for (const s of [1, -1]) q.add(tubePath([[x + s * 1.4, FL + 1, RZ], [x + s * 5, FL + 1.3, RZ], [x + s * 5.7, FL + 4, RZ], [x + s * 6.1, FL + 7, RZ], [x + s * 5.5, FL + 9.4, RZ], [x + s * 4, FL + 10.2, RZ]], .62, 22, 8), 'springR'); q.add(cyl(1.3, 1.3, .5, 'y', 20), 'polish', [x, FL + 1.3, RZ]); });
    for (const s of [1, -1]) q.add(cyl(1.7, 1.7, .3, 'y', 24), 'dark', [X + s * 45.8, FL + 1.05, RZ]); const strip = B(); strip.add(brick(L - 1, .1, .1), 'railR', [X, FL + .4, RZ + 7]); ROW.forEach(([x], i) => { const g = new T.PlaneGeometry(4.6, 2.3); g.scale(K, K, K); const m = ink(tag(g, i, 5), M.sizeW); m.position.set(...at(x, FL + 1.5, RZ + 7.26)); tags.push(m); });
    const ten = sock(B(), 10, 8.6, 21, 0, 1).done(M); ten.position.set(...at(ROW[0][0], FL + 3, RZ)); ten.visible = false; ten.traverse(c => { c.userData.noGhost = c.userData.noBox = true; }); ten.userData.noBox = true; const t10 = label(M, 0, DRIVE + .06, 5.2, 0); ten.add(t10); o.add(q.done(M), ...tags, ten); const r = shift(o, HOME.rail); r.userData.ten = ten; return r;
  },
  sockets: M => { const o = new T.Group(), l = ROW.slice(1).map(([x, af, R], i) => { const g = group(sock(B(), af, R, 23 + i, 0, 1).done(M), label(M, i + 1, Math.max(DRIVE, R - 1.6) + .06, 5, 0)); g.position.set(...at(x, FL + 3, RZ)); o.add(g); return g; }), r = shift(o, HOME.sockets); r.userData.list = l; return r; },
  ext: M => {
    const q = B(), top = -7.2, y0 = -50; q.add(lathe([[5.4, -39], [5.4, -27], [6, -25.4], [9.8, -23.4], [10.8, -22.4], [10.8, top - .7], [10.1, top]], 'y', 52), 'sockR').add(flat(holed(disc(10.15), sq(6.45, .5)), 13, 0, 28), 'sockR', [0, top - 6.5, 0]).add(cyl(10, 10, .4, 'y', 40), 'dark', [0, top - 13.2, 0]).add(knurl(10.86, -19.6, -12, 52, 5, .32, 'y'), 'satR').add(flat(rounded(-6.35, -6.35, 6.35, 6.35, .7), 11.6, .3, 6), 'sockR', [0, y0 + 5.8, 0]).add(new T.SphereGeometry(1.8, 24, 16), 'ballR', [0, y0 + 5.6, 5.2]).add(tube(1.7, 2.4, 0, .1, 'z', 30, .04), 'satR', [0, y0 + 5.6, 6.33]);
    return inside(shift(q.done(M), HOME.ext));
  },
  socket: M => inside(shift(group(sock(B(), 21, 14.3, 26, FL, -1).done(M), label(M, 4, 12.76, FL + 20, 0)), HOME.socket)),
};
const drop = (o, k) => o.userData.list.forEach((g, i) => { const e = ease(k[i]); g.position.y = (FL + 3 + (1 - e) * 15) * K; g.rotation.y = (1 - e) * .5; });

/* ---------- уровень ---------- */
const U = [0, 1, 0], DN = [0, -1, 0], ZP = [0, 0, 1], v = (az, el, r, x, y, z, h) => ({ az, el, r, t: at(x, y, z), ...(h && { h }) });
const IN = v(-14, 56, 1.75, -10, 0, 0, 1), SIDE = v(-24, 4, 1.7, -3, -5, 0, 1.1), WHOLE = v(-38, 26, 4.5, -46, -8, 0, 1);
const LEVEL = {
  overview: v(-36, 24, 4.6, -47, -27, 0, .95), title: v(-36, 22, 4.6, -47, -24, 0, 1.3), idle: 'Lever to ON, lever to OFF', wonWait: 2.6, driver: 'driver',
  trays: [['handle', 'grip', 'wheel'], ['dspring', 'dball', 'pawl'], ['cball', 'rspring', 'pin'], ['grease', 'plate'], ['lever', 'cap'], ['rail', 'sockets'], ['ext', 'socket']],
  parts: {
    handle: { name: 'Forged handle', task: 'Place the forged handle', tip: 'Open side of the head up', first: 'handle', snd: 'iron', take: 'steel', heavy: true, needs: [], ins: [0, 1.8, 0], show: [.6, .5, 0], view: WHOLE },
    grip: { name: 'Grip', task: 'Slide the grip on from the end', tip: 'A tight fit, so the oil stays outside', first: 'grip', snd: 'rail', take: 'thin', needs: ['handle'], ins: [-2, 0, 0], show: [.5, .6, 0], view: v(-30, 24, 4.2, -62, 0, 0, 1), tap: { d: [-1, 0, 0], travel: .55, points: [at(-106.6, 0, 0)], size: .5, task: 'Knock the grip home', snd: 'tap', end: 'pulley', view: v(-34, 22, 4, -72, 0, 0, 1) } },
    wheel: { name: 'Toothed wheel, 36 teeth', task: 'Lower the toothed wheel in', tip: 'Square end first, through the head', first: 'toothed wheel', snd: 'rwsock', take: 'steel', needs: ['handle'], ins: [0, 1.7, 0], show: [.7, .4, 0], view: v(-20, 34, 2.1, -6, -2, 0, 1) },
    dspring: { name: 'Lever spring', task: 'Lay a spring in its slot', tip: 'The narrow slot in the wall', first: 'small spring', snd: 'thin', take: 'thin', needs: ['handle'], ins: [0, 1.5, 0], via: [[.5, 1.5, 0], [.5, 0, 0]], show: [.5, .5, 0], view: v(-14, 52, 1.35, -22, 0, 0, 1) },
    dball: { name: 'Tiny steel ball', task: 'Set the ball on the spring', tip: 'Do not lose the ball', first: 'ball', snd: 'rwball', take: 'thin', needs: ['dspring'], ins: [0, 1.5, 0], via: [[.32, 1.5, 0], [.32, 0, 0]], show: [0, 0, 0], view: v(-14, 52, 1.35, -22, 0, 0, 1), press: { points: [{ p: at(-24.2, BY + 1, 0), d: U }], task: 'Press the ball into the slot', tip: 'A dab of grease keeps it there', time: .5, snd: 'pcsnap', move: (o, k, s) => { s.squeeze = k[0]; } } },
    pawl: { name: 'Pawl', task: 'Drop the pawl in beside it', tip: 'Teeth to the wheel, notches to the ball', first: 'pawl', snd: 'steel', take: 'steel', needs: ['wheel', 'dball'], ins: [0, 1.5, 0], show: [.6, .5, 0], view: IN, rock: { axis: U, d: U, travel: .2, a: .14, n: 5, tick: 'tooth', snd: 'rwball', task: 'Wiggle until the teeth meet', hub: at(-D, 4, 0) } },
    cball: { name: 'Catch ball', task: 'Drop a ball down the middle', tip: 'It rolls to the window in the square', first: 'second ball', snd: 'rwball', take: 'thin', needs: ['wheel'], ins: [0, 2, 0], via: [[0, 2.2, -.31], [0, 0, -.31]], show: [0, 0, 0], view: SIDE },
    rspring: { name: 'Button spring', task: 'Then a spring down the same hole', tip: 'It stops on a step, above the ball', first: 'wide spring', snd: 'xcoil', take: 'thin', needs: ['wheel', 'cball'], ins: [0, 1.5, 0], show: [.5, .3, 0], view: v(-18, 40, 1.8, -4, 0, 0, 1) },
    pin: { name: 'Release pin', task: 'Slide the pin in after it', tip: 'The cut-out faces the ball', first: 'pin', snd: 'shaft', take: 'steel', needs: ['cball', 'rspring'], ins: [0, 1.7, 0], show: [.35, .6, 0], view: SIDE, ...click([0, .3, 0], {}), press: { points: [{ p: at(0, 10.6, 0), d: U, view: v(-22, 10, 1.75, -3, -3, 0, 1.1) }], task: 'Push the pin, watch the ball', tip: 'It pops out and cannot go back', time: .7, snd: 'pcsnap', move: (o, k, s) => { o.userData.in.position.y = .3 * (1 - k[0]); s.out = ease((k[0] - .45) / .35); } } },
    grease: { name: 'Grease', task: 'Dab some grease on the teeth', tip: 'A little, not the whole tube', first: 'grease', snd: 'drop', take: 'drop', needs: ['pawl', 'pin'], ins: [0, 1.3, 0], show: [.8, .2, 0], view: IN, fit: o => smear(o, 0), fitted: o => smear(o, 1), pre: s => { s.dab = true; s.spun = 0; }, turn: { task: 'Turn the wheel, listen to it', tip: 'It only goes one way', hub: at(0, 5), axis: U, dial: at(0, 5), r: 1.1, reach: 1.7, turns: 1, dir: -1, clicks: 36, end: 'rwclick', var: 'rel', id: 'wheel', view: v(-10, 62, 1.8, -7, 0, 0, 1) } },
    plate: { name: 'Cover plate', task: 'Cover it with the plate', tip: 'The pin looks through the round hole', first: 'cover plate', snd: 'rwplate', take: 'steel', needs: ['grease'], ins: [0, 1.6, 0], show: [.7, .4, 0], view: v(-14, 54, 1.8, -8, 4, 0, 1), star: true, bolts: SCREWS.map(([a, b]) => ({ p: at(a, 6.28, -b), d: U, look: 'cross', s: .5, len: 1, view: v(-14, 50, 1.7, -8, 5, 0, 1) })) },
    lever: { name: 'Reversing lever', task: 'Push the lever into the pawl', tip: 'Through the big hole in the plate', first: 'lever', snd: 'shaft', take: 'steel', needs: ['plate'], ins: [0, 1.6, 0], show: [.5, .5, 0], view: v(-14, 48, 1.7, -14, 5, 0, 1), align: { axis: U, off: -2.1, key: 'camOff', hub: at(-D, 9, 0), reach: 1.3, guide: [0, 0, .7], teeth: 24, tick: 'tooth', snd: 'rwball', lift: .2, dir: U, win: .11, task: 'Point the red tip at ON', view: v(-10, 56, 1.7, -19, 6, 0, 1), marks: [['lever', at(7, 2, 0)], ['plate', at(0, 0, 0)]] }, bolts: [{ p: at(-D, 8.42, 0), d: U, look: 'cross', s: .5, len: 1.4, view: v(-14, 48, 1.6, -16, 6, 0, 1) }] },
    cap: { name: 'Release button', task: 'Put the red button on the pin', tip: 'This lets the socket go', first: 'button', snd: 'thin', take: 'thin', needs: ['plate', 'pin'], ins: [0, 1.4, 0], show: [.4, .4, 0], view: v(-22, 26, 1.7, -4, 2, 0, 1), twist: { d: U, travel: .2, turns: 3, time: 1.4, task: 'Screw the button on' }, then: async (s, tween) => { await tween(.35, k => { s.btn = ease(k); }); s.b.sound('rwball', .7); await tween(.3, () => {}); await tween(.16, k => { s.btn = 1 - k; }); s.b.sound('pcsnap', .7); await tween(.35, () => {}); s.flip(-1); await tween(.5, () => {}); } },
    rail: { name: 'Socket rail', task: 'Lay the socket rail down', tip: 'Four clips, sizes 10 to 19', first: 'rail', snd: 'thin', take: 'thin', needs: ['handle'], ins: [0, 0, 1.7], show: [.8, .3, 0], view: v(-30, 26, 4.2, -56, -46, 6, 1) },
    sockets: { name: 'Three sockets', task: 'Bring the sockets', tip: 'The 10 is missing, as always', first: 'sockets', snd: 'thin', take: 'steel', needs: ['rail'], ins: [0, .5, 1.6], show: [.6, .2, 0], view: v(-24, 34, 3.7, -54, -52, 8, 1), fit: o => drop(o, [0, 0, 0]), fitted: o => drop(o, [1, 1, 1]), press: { points: ROW.slice(1).map(([x]) => ({ p: at(x, FL + 28, RZ), d: U })), task: 'Press each one onto its clip', tip: 'Smallest first, or not', time: .3, snd: 'rwsock', move: drop } },
    ext: { name: 'Extension bar', task: 'Bring the extension from below', tip: 'For nuts that hide deep in a wheel', first: 'extension', snd: 'rail', take: 'steel', needs: ['cap'], ins: [0, -1.4, 0], show: [.3, .6, 0], view: v(-30, 10, 2.6, -8, -16, 0, 1.1), ...click([0, -.42, 0], {}), press: { points: [{ p: at(0, 12.6, 0), d: U }], task: 'Press the button, let it on', tip: 'The ball hides, then it bites', time: .7, snd: 'rwsock', move: (o, k, s) => { o.userData.in.position.y = -.42 * (1 - ease((k[0] - .3) / .5)); s.btn = k[0] < .8 ? ease(k[0] / .3) : ease((1 - k[0]) / .2); } } },
    socket: { name: 'Socket, 21', task: 'The last one: the 21 socket', tip: 'Racing wheels want this one', first: 'socket', snd: 'rail', take: 'steel', needs: ['ext'], ins: [0, -1.4, 0], show: [.4, .7, 0], view: v(-30, -2, 2.8, -8, -34, 0, 1.1), ...click([0, -.46, 0], { points: [{ p: at(0, FL, 8), d: DN, view: v(-24, -14, 2.7, -6, -36, 0, 1.1) }], task: 'Push it up until it clicks', time: .5, snd: 'rwsock' }) },
  },
};
LEVEL.order = LEVEL.trays.flat(); LEVEL.won = ['It turns!', 'Tight one way, clicks the other'];
const smear = (o, k) => { o.userData.list.forEach((b, i) => { const s = 1 - .97 * ease(k * 1.3 - i * .05); b.scale.set(s, s * s, s); b.visible = s > .06; }); const f = o.userData.film; f.visible = k > .02; f.scale.setScalar(1 - .012 * (1 - k)); };
{ const [x, , z] = at(-D + Math.cos(PHI) * 9.4, 0, Math.sin(PHI) * 9.4), h = HOME.plate; LEVEL.parts.lever.align.marks[1][1] = [x - h[0], (6.4 * K) - h[1], z - h[2]]; }

/* ---------- работа ----------
   h — угол рукоятки, rel — колесо относительно головки, оба растут против часовой, если смотреть на рычажок; side: 1 — затягивает, −1 — откручивает.
   Собачка держит колесо в одну сторону, в другую зубья отжимают её и она падает в следующую впадину: щелчок */
const LIM = 52 * PI / 180, NEED = 250 * PI / 180, GRIP = [-77, 0, 0], STAR = [0, 2, 4, 1, 3], SAVE = 'ratchet', REACH = 67, WHEELED = ['wheel', 'cball', 'rspring', 'pin', 'grease', 'cap', 'ext', 'socket'], INNER = ['dspring', 'dball', 'pawl', 'rspring', 'grease'], TOOL = ['handle', 'grip', 'dspring', 'dball', 'pawl', 'plate', 'lever', ...WHEELED];
const PLAY = v(-15, 8, 7.4, -21, -12, 0, 1.12), PARK = at(-39, -101, 192), nutAt = i => { const a = PI / 2 - i * TAU / 5; return [Math.cos(a) * 30, Math.sin(a) * 30]; };
LEVEL.play = PLAY; LEVEL.start = { touch: true, task: 'Swing the handle down and up', tip: 'Down turns the nut, up only clicks', hub: at(0, 0, 67), r: 2.4, view: PLAY };
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; const s = host.get(SAVE) || {}; this.best = s.best || 0; this.ten = !!s.ten; this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, idle: 0, demo: false, camOff: 0, rel: 0, side: 1, tilt: 1, btn: 0, out: null, squeeze: null, h: 0, want: 0, k: 0, msg: null, clock: 0, time: 0, going: false, rounds: 0, kind: 0, last: 0, rate: 0, since: 9, pumps: 0, pump: null, grab: null, auto: 0, phase: 'none', cur: 0, from: null, hop: 1, clear: false, swings: 0, flips: 0, peeked: false, t: 0, spun: 0, dab: false, blocked: 0 }); this.b.loop('rwback', 0); if (this.pit) this.pit.o.visible = false; }
  save() { host.set(SAVE, { best: this.best, ten: this.ten }); }
  stop() { this.running = this.demo = false; this.b.loop('rwback', 0); }
  run() { this.running = this.demo = true; this.side = 1; this.t = 0; }      // витрина: ключ сам покачивает рукояткой
  enter() { this.running = true; this.demo = false; if (this.phase === 'none') this.arrive(); this.b.look(this.clear ? this.close() : PLAY); }
  say(t, left = 4) { this.msg = { t, left }; }
  flip(s = -this.side) { if (s === this.side) return; this.side = s; this.flips++; this.b.sound('rwflip', .9, .97 + Math.random() * .06); this.b.buzz(14); if (this.phase === 'off' || this.phase === 'on') this.say(this.fits() ? s > 0 ? 'ON. Now it tightens' : 'OFF. Now it loosens' : s > 0 ? 'ON tightens. These have to come off' : 'OFF loosens. These have to go on', 3); }
  fits() { return this.phase === 'on' ? this.side > 0 : this.side < 0; }
  // колесо повернули относительно головки: сколько зубьев проскочило
  click(a, b) { const n = Math.abs(Math.floor(a / PITCH + 1e-6) - Math.floor(b / PITCH + 1e-6)); if (!n) return; this.clicks = (this.clicks || 0) + n; const gap = this.clock - (this.lastClick ?? -9); if (gap > .078) { this.lastClick = this.clock; this.b.sound('rwclick', .75, .95 + Math.random() * .1); } this.b.buzz(4); }
  hand(d) { if (d >= 0) return 0; const r = this.rel; this.rel += d; this.click(-r, -this.rel); this.spun = clamp(-this.rel / TAU, 0, 1); return d; }
  seat() { return this.side > 0 ? Math.ceil(this.rel / PITCH - 1e-6) * PITCH : Math.floor(this.rel / PITCH + 1e-6) * PITCH; }      // последняя впадина, в которую упала собачка
  // рукоятка повернулась на dh; возвращает, на сколько ей позволили
  swing(dh) {
    const n = this.hop >= 1 && this.pit?.nuts[this.cur], seat = this.seat(), s = this.side; let r = this.rel - dh; const over = s > 0 ? r - seat : seat - r;
    if (over <= 0) { const a = this.rel; this.rel = r; this.click(s > 0 ? -a : a, s > 0 ? -r : r); this.h += dh; this.slip = Math.abs(dh); return dh; }
    // собачка держит: дальше гайка идёт вместе с ключом
    let turn = over; if (!n || n.off) turn = over; else { const room = (s > 0 ? n.a : 1 - n.a) * NEED; turn = Math.min(over, room); n.a = clamp(n.a - s * turn / NEED, 0, 1); n.rot -= s * turn; if (turn < over - 1e-6 && room < 1e-4) this.blocked += Math.abs(dh); }
    const free = Math.abs(dh) - over, real = Math.sign(dh) * (free + turn); this.rel = seat; this.h += real; this.drive = turn; return real;
  }
  close() { const [x, y] = nutAt(this.cur); return v(-5, 9, 2.15, x - 8, y - 1, REACH, 1.15); }
  nut() { return this.pit?.nuts[this.cur]; }
  goTo(i) { if (this.cur === i && this.hop >= 1 && !this.parked) return; this.from = this.spot(); this.cur = i; this.parked = false; this.hop = 0; if (this.clear && this.running) this.b.look(this.close()); }
  park() { if (this.parked) return; this.from = this.spot(); this.parked = true; this.hop = 0; }
  spot() { return this.tool ? { p: this.tool.p.clone(), q: this.tool.q.clone() } : null; }

  /* пит-стоп по шагам */
  arrive() { this.phase = 'arrive'; this.t = 0; this.time = 0; this.going = false; if (!this.rounds) this.side = -1; }
  begin() { this.phase = 'off'; this.t = 0; this.order = [...STAR]; this.goTo(0); }
  loose() {
    const n = this.nut(); n.off = true; n.a = 1; this.pit.drop(this.cur); this.b.buzz(18); if (this.ready && !this.running) { this.running = true; this.b.started(); }
    const left = STAR.filter(i => !this.pit.nuts[i].off); if (left.length) return this.goTo(left.sort((a, b) => STAR.indexOf(a) - STAR.indexOf(b))[0]); this.phase = 'pull'; this.t = 0; this.pull = this.auto = 0; this.park();
  }
  tight() {
    const n = this.nut(); n.done = true; this.b.sound('rwtight', .9); this.b.buzz(30); this.b.shake(.2); this.done.push(this.cur); const next = i => (i + 2) % 5, left = STAR.filter(i => !this.pit.nuts[i].done); if (!left.length) { this.phase = 'drop'; this.t = 0; this.park(); return; }
    let i = next(this.cur); while (this.pit.nuts[i].done) i = (i + 1) % 5; this.goTo(i);
  }
  finish() {
    this.going = false; this.rounds++; this.last = this.time; const best = !this.best || this.time < this.best; if (best) { this.best = Math.round(this.time * 10) / 10; } this.save(); this.star = this.done.every((q, i) => !i || (q - this.done[i - 1] + 5) % 5 === 2 || (q - this.done[i - 1] + 5) % 5 === 3);
    this.say(this.star ? `${this.time.toFixed(1)} seconds${best && this.rounds > 1 ? ', your best' : ''}. ${KINDS[this.pit.fresh.kind].note}` : 'It wobbles. Next time cross to the far nut', 5);
  }
  progress() { if (this.running && !this.ready) return 1; const n = this.pit?.nuts[0]; return this.phase === 'none' || this.phase === 'arrive' ? .02 : n ? .05 + .95 * n.a : 0; }
  aim() { if (this.parked && this.phase !== 'pull' && this.phase !== 'put') return [0, 1.4, 1.5]; if (this.phase === 'pull' || this.phase === 'put') return this.pit.grabAt(this.phase); const q = V(...at(...GRIP)); return (this.tool ? q.applyQuaternion(this.tool.q).add(this.tool.p) : q).toArray(); }
  kick() { if (this.phase === 'pull' || this.phase === 'put') this.auto = 1; else this.pumps = Math.min(2, this.pumps + 1); }
  touch(x, y, h) {
    if (this.demo || this.phase === 'none') return null; const me = this, C = h.px(this.tool ? this.tool.p : V(0, 0, 0)), G = h.px(V(...this.aim())), L = [G.x - C.x, C.y - G.y], l = Math.max(60, Math.hypot(...L)), work = this.phase === 'off' || this.phase === 'on', roll = this.phase === 'pull' || this.phase === 'put'; 
    const g = this.grab = { t: 0, x, y, px: x, py: y, move: false, roll, k0: this.pull || 0 }; h.buzz(6);
    return {
      move(X, Y) { const d = Math.hypot(X - x, Y - y); if (!g.move && d > 6) { g.move = true; g.px = x; g.py = y; } if (!g.move) return; if (g.roll) { g.d = d; return; } const u = [L[0] / l, L[1] / l], f = [X - g.px, g.py - Y], a = me.h + PI, c = Math.cos(a), s = Math.sin(a), q = (c * f[1] - s * f[0]) / l; g.px = X; g.py = Y; me.want = clamp(clamp(me.want + q, me.h - .5, me.h + .5), -LIM, LIM); },
      up() { me.grab = null; if (!me.tool) return; if (g.move || g.t > .28) { if (g.roll && (me.pull > .3 || g.t > .28)) me.auto = 1; return; } me.tap(x, y, h); },
    };
  }
  tap(x, y, h) {
    if (this.phase === 'pull' || this.phase === 'put') { const t = this.pit.tenAt(); if (t) { const q = h.px(t); if (Math.hypot(q.x - x, q.y - y) < 40) return this.pick(); } this.auto = 1; return; } const t = this.pit.tenAt(); if (t) { const q = h.px(t); if (Math.hypot(q.x - x, q.y - y) < 34) return this.pick(); }
    const C = h.px(this.tool.p.clone().add(V(...at(-D, 0, 7)).applyAxisAngle(ZZ, this.h))); if (Math.hypot(C.x - x, C.y - y) < Math.max(30, h.ppu * .95)) return this.flip();
    for (let i = 0; i < 5; i++) { const n = this.pit.nuts[i], [a, b] = nutAt(i); if (i === this.cur || (this.phase === 'off' ? n.off : n.done)) continue; const q = h.px(V(...at(a, b, 10))); if (Math.hypot(q.x - x, q.y - y) < Math.max(26, h.ppu * .8)) return this.goTo(i); }
    this.pumps = Math.min(2, this.pumps + 1);
  }
  pick() { if (this.ten) return; this.ten = true; this.save(); this.pit.found(); this.b.sound('rwsock', .7, 1.25); this.say('The 10 is back on its clip', 5); }
  key(k, down, rep) { if (k === ' ' || k === 'Enter') { if (down && !rep) this.kick(); return true; } if (k === 'l' || k === 'L') { if (down && !rep) this.flip(); return true; } if (k === 'ArrowUp' || k === 'ArrowDown') { this.ky = down ? k === 'ArrowUp' ? -1 : 1 : 0; return true; } return false; }

  step(dt) {
    this.clock += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; const to = this.side; this.tilt += clamp(to - this.tilt, -dt * 14, dt * 14); if (this.demo) return this.show(dt);
    if (!this.ready && !this.running) { this.k = 0; return; } if (this.phase === 'none') this.arrive(); const pit = this.pit ||= new Pit(MAT, this.p.handle.obj.parent, this.b, { K, nutAt, link: this }); this.k = Math.min(1, this.k + dt / .8); this.t += dt;
    const clear = MAT.headR.transparent; if (clear !== this.clear) { this.clear = clear; if (clear) this.peeked = true; if (this.running) this.b.look(clear ? this.close() : PLAY); }
    this.hop = Math.min(1, this.hop + dt / (this.parked ? .5 : .36)); if (this.hop >= 1 && this.landed !== this.cur + (this.parked ? 9 : 0)) { this.landed = this.cur + (this.parked ? 9 : 0); if (this.parked) this.b.sound('rwnut', .35, .7); else { pit.meet(this.cur, this.h + this.rel); this.b.sound('tooth', .5, .8); } }
    const P = this.phase, work = (P === 'off' || P === 'on') && this.hop >= 1, h0 = this.h; this.slip = this.drive = 0;
    if (work) {
      const g = this.grab, s = this.side; if (this.ky) this.want = clamp(this.want + this.ky * dt * 5, -LIM, LIM); if (g) g.t += dt; const hold = g && !g.move && g.t > .22; if (hold && !this.pumps) this.pumps = 1; if (this.pumps && !this.pump) this.pump = -s; if (g?.move) this.pumps = this.pump = 0;
      if (this.pump) { const goal = this.pump * LIM; const q = dt * (this.clear ? 2.1 : 6.5); this.want += clamp(goal - this.want, -q, q); if (Math.abs(this.h - goal) < .02 || this.blocked > .25) { if (this.pump === -s) this.pump = s; else { this.pump = null; this.pumps--; } this.blocked = 0; } }
      const n = this.nut(), stiff = n && !n.off && (n.a < .035 && s < 0 || n.a < .07 && s > 0), dir = Math.sign(this.want - this.h), driving = dir === -s, sp = stiff && driving ? 1.1 : 14; let d = clamp(this.want - this.h, -sp * dt, sp * dt); d *= 1 - Math.exp(-dt * 40); if (Math.abs(d) > 1e-5) { if (!this.going && this.running) { this.going = true; if (this.rounds || this.time === 0) this.b.sound('rwstart', .5); } const was = n?.a, r = this.swing(d); if (Math.abs(r) < Math.abs(d) * .5) this.want = this.h + clamp(this.want - this.h, -.12, .12);
        if (this.drive > 0 && n && was < .01 && s < 0 && n.a > 0 && !n.crack) { n.crack = true; this.b.sound('creak', .5, 1.15); this.b.buzz(16); } if (this.drive > 0 && s === (P === 'on' ? 1 : -1)) this.swings += this.drive; if (this.blocked > .3 && !this.fits() && !this.msg) { this.blocked = 0; this.b.sound('wrong', .25); this.say(P === 'off' ? 'Wrong way. Flip the lever to OFF' : 'Wrong way. Flip the lever to ON', 3); }
        if (n) { if (P === 'off' && n.a >= 1 && !n.off) this.loose(); else if (P === 'on' && n.a <= 0 && !n.done && s > 0) this.tight(); } }
      if (!g && !this.pump && !this.ky) this.want += clamp(this.h - this.want, -dt * 4, dt * 4);
    } else { this.pump = null; if (P !== 'off' && P !== 'on') this.pumps = 0; if (this.grab) this.grab.t += dt; const rest = this.parked ? 0 : this.h; this.h += (rest - this.h) * (1 - Math.exp(-dt * 7)); this.want = this.h; this.blocked = 0; }
    const v = Math.abs(this.slip) / dt / PITCH; this.rate = mix(this.rate, v, 1 - Math.exp(-dt * 18)); this.b.loop('rwback', this.rate > 14 ? clamp((this.rate - 12) / 14, 0, .8) : 0, clamp(this.rate / 21, .7, 1.6));
    if (this.going && P !== 'drop' && P !== 'leave' && P !== 'arrive') this.time += dt; this.stage(dt, pit); pit.step(dt, this);
  }
  stage(dt, pit) {
    const P = this.phase, t = this.t, roll = () => { const g = this.grab; if (g?.roll) { g.t += dt; if (g.move) this.pull = clamp(g.k0 + (g.d || 0) / 190, 0, 1); else if (g.t > .25) this.auto = 1; } if (this.auto) this.pull = Math.min(1, this.pull + dt * 1.5); else if (!g) this.pull = this.pull > .3 ? Math.min(1, this.pull + dt * 1.5) : Math.max(0, this.pull - dt * 2); return this.pull; };
    if (P === 'arrive') { if (!this.set) { this.set = true; pit.arrive(this.rounds); this.b.sound(this.rounds ? 'rrev' : 'pcwheel', .35, .8); this.park(); } if (pit.roll(t)) { this.set = false; this.done = []; this.begin(); } }
    else if (P === 'pull') { const k = roll(); if (pit.off(k)) { this.phase = 'put'; this.t = 0; this.pull = this.auto = 0; this.grab = null; pit.bring(this.rounds); this.say(KINDS[pit.fresh.kind].hello, 5); } }
    else if (P === 'put') { if (t > .75) { const k = roll(); if (pit.on(k)) { this.phase = 'on'; this.t = 0; this.pull = this.auto = 0; this.grab = null; this.done = []; this.b.sound('rwwheel', .9); this.b.shake(.35); this.b.buzz(24); pit.back(); this.goTo(0); } } else pit.come(t / .75); }
    else if (P === 'drop') { if (t > .35 && pit.lower(t - .35) && t > 1.1) { this.finish(); this.phase = 'leave'; this.t = 0; this.b.sound('rwgo', .85); this.b.shake(.3); } }
    else if (P === 'leave') { if (pit.leave(t, dt) && t > 2.4) this.arrive(); }
  }
  show(dt) { this.t += dt; const c = this.t % 6, a = c < .5 ? -ease(c / .5) * .3 : c < 1.3 ? -.3 + ease((c - .5) / .8) * .5 : c < 1.8 ? .2 - ease((c - 1.3) / .5) * .2 : 0; const d = a - this.h; if (d > 0) { const r = this.rel; this.rel -= d; this.click(-r, -this.rel); } this.h = a; }

  read() { const n = this.pit?.nuts || [], on = this.phase === 'on' || this.phase === 'drop' || this.phase === 'leave', c = on ? n.filter(q => q.done).length : n.filter(q => q.off).length; return [['Lever', this.side > 0 ? 'ON' : 'OFF'], [on ? 'Tight' : 'Loose', `${c} of 5`], this.best && !this.going && !this.time ? ['Best', `${this.best.toFixed(1)} s`] : ['Time', `${this.time.toFixed(1)} s`]]; }
  lesson() {
    if (this.msg) return this.msg.t; const P = this.phase; if (this.pit?.tenAt()) return 'The missing 10. Tap it'; if (P === 'pull') return 'Drag the old wheel off'; if (P === 'put') return `Drag the ${KINDS[this.pit.fresh.kind].name} onto the studs`; if (P === 'drop') return 'Down it goes'; if (P === 'leave') return 'And off it goes'; if (P === 'arrive' || P === 'none') return this.rounds % 2 ? 'Here comes the next one' : this.rounds ? 'Patented in Vermont in 1863' : 'Here comes a customer';
    if (!this.fits()) return P === 'on' ? 'Tap the lever, it must say ON' : 'Tap the lever, it must say OFF'; if (P === 'on') return this.done?.length ? this.clear ? 'The pawl holds one way, slips the other' : 'Star pattern, the far nut next' : 'Pull up to tighten, down to click back';
    return this.rounds ? this.peeked || this.rounds < 2 ? 'Down turns the nut, up only clicks' : 'Try Open head and swing slowly' : this.clear ? '36 teeth: a click every 10 degrees' : 'Down turns the nut, up only clicks';
  }

  pose(dt) {
    const p = this.p, live = id => p[id].placed && !p[id].loose, still = dt === 0, run = !still && (this.running || this.ready), s = still ? 1 : this.side, tilt = still ? 1 : this.tilt, rel = still ? 0 : this.rel, slip = s > 0 ? -rel : rel, L = still ? 0 : lift(Math.max(0, slip - Math.floor(slip / PITCH + 1e-6) * PITCH)) * (Math.abs(tilt) > .98 ? 1 : 0);
    const pa = -tilt * PHI + s * L, Q = new T.Quaternion(), bx = live('pawl') ? ballAt(-pa) : mix(-23.9, ballAt(PHI), still || this.squeeze == null ? 1 : this.squeeze), out = still ? 1 : live('pin') ? (this.out ?? 1) : p.pin.loose ? 0 : p.pin.placed ? this.out ?? 1 : 0, btn = still ? 0 : this.btn, off = this.camOff;
    const own = (id, a, pos) => { if (!live(id)) return; const o = p[id].obj; o.quaternion.setFromAxisAngle(YY, a); o.position.set(...(pos || HOME[id])); if (a && WHEELED.includes(id)) o.position.applyAxisAngle(YY, a); };
    for (const id of WHEELED) if (id !== 'grease' || live('grease')) own(id, rel, id === 'cball' ? at(0, -12.5, 5.15 - .85 * (1 - out * (1 - ease(btn * 1.4)))) : null); if (live('grease')) smear(p.grease.obj, this.dab ? this.spun : 1);
    own('pawl', pa); if (live('lever')) { p.lever.obj.quaternion.setFromAxisAngle(YY, pa + off); if (!off) p.lever.obj.position.set(...HOME.lever); } if (live('dball')) own('dball', 0, at(bx, BY)); if (live('dspring')) { own('dspring', 0); p.dspring.obj.children[0].scale.x = Math.max(.5, (bx - BALL * .8 - SLOT_X - .1) / 5); } else if (p.dspring.placed === false) p.dspring.obj.children[0].scale.x = 1;
    if (live('pin') && live('cap')) { p.pin.obj.userData.in.position.y = -2.6 * K * btn; p.cap.obj.userData.in.position.y = -2.6 * K * btn; } if (live('rspring')) p.rspring.obj.children[0].scale.y = live('pin') ? 1 - 2.6 / 5.1 * btn : 1; for (const id of ['handle', 'grip', 'plate']) own(id, 0);
    for (const id of ['rail', 'sockets']) if (live(id)) { p[id].obj.position.set(...HOME[id]); p[id].obj.quaternion.identity(); } p.rail.obj.userData.ten.visible = this.ten && live('rail') && !this.pit?.flying;
    const full = p.socket.placed; if (run && full && this.demo) { for (const id of TOOL) if (live(id)) { const o = p[id].obj; if (WHEELED.includes(id)) continue; Q.setFromAxisAngle(YY, this.h); o.position.applyQuaternion(Q); o.quaternion.premultiply(Q); } this.pit && (this.pit.o.visible = false); }
    else if (run && full && this.phase !== 'none') this.carry(live); else if (this.pit) this.pit.o.visible = false;
    const open = run && this.clear && this.phase !== 'none'; const shut = run && full && !open; if (open !== this.lid || shut !== this.shut) { this.lid = open; this.shut = shut; p.plate.obj.visible = p.lever.obj.visible = !open; for (const id of INNER) p[id].obj.visible = !shut; }      // открытая головка: крышка и рычажок сняты; закрытая: нутро не рисуем, его не видно
  }
  // весь ключ едет к гайке: рычажком к нам, головкой в колесо
  carry(live) {
    const k = ease(this.k), up = new T.Quaternion().setFromAxisAngle(XX, PI / 2), [nx, ny] = nutAt(this.cur), nut = this.nut(), goal = this.parked ? V(...PARK) : V(...at(nx, ny, REACH + (nut ? this.pit.nutZ(this.cur) : 0))), e = ease(this.hop), f = this.from, q = new T.Quaternion().setFromAxisAngle(ZZ, this.h).multiply(up), pos = f ? f.p.clone().lerp(goal, e) : goal; if (f) pos.z += Math.sin(e * PI) * (this.parked ? 1.1 : 1.7); if (k < 1) { pos.multiplyScalar(k); q.copy(new T.Quaternion().slerp(q, k)); pos.y += Math.sin(k * PI) * 1.6; }
    this.tool = { p: pos, q }; for (const id of TOOL) if (live(id)) { const o = this.p[id].obj; o.position.applyQuaternion(q).add(pos); o.quaternion.premultiply(q); }
    const r = this.pit.railAt(k); for (const id of ['rail', 'sockets']) if (live(id)) this.p[id].obj.position.add(r); this.pit.pose(k, this);
  }
}
let MAT;
export const ratchet = {
  id: 'ratchet', short: 'Ratchet', still: true, words: { apart: 'The wrench will come apart into pieces.', go: 'Pit stop', take: 'steel', heavy: 'iron' }, name: 'Ratchet Wrench', about: 'Tight one way, clicks the other', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => MAKE[id](MAT = M), home: HOME, Sim, xray: ['headR'], body: { c: at(-47, -20, 0), w: 8, d: 3, low: 2.8 },
  sounds: 'iron rail tap pulley thin steel xcoil shaft drop tooth creak screw tight wscrew wtight twist wrong bell pcsnap pcwheel rrev rwback rwclick rwflip rwsock rwball rwtight rwnut rwplate rwjack rwgo rwstart rwwheel'.split(' '), note: 'A pawl holds the wheel one way and lets it slip the other',
  controls: [{ label: 'Flip lever', act: s => s.flip() }, { label: 'Open head' }],
};
