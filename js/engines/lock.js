// Сейф с секретом: наборный замок на три диска. Устройство по чертежам патента US 4905490 (рычаг, носик, вырез в кулачке, диски с пазами), пропорции обычного сейфового замка.
// Миллиметры. Z — ось лимба, вперёд к игроку; дверца от z=0 до −10, замок за ней. Петли справа, ригель выходит влево.
import * as T from '../../vendor/three.js';
import { inside, click, cyl, lathe, ext, turned, tube, brick, rounded, link, knurl, spring, tubePath, poly, hole, Build } from '../kit.js';
import { caps, loadCaps, matcap, texture, inked, paint } from '../materials.js';

const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, K = .075, U = TAU / 100;      // U — одно деление лимба
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mod = x => ((x % 100) + 100) % 100, near = (a, b) => { const d = mod(a - b); return Math.min(d, 100 - d); };
const at = (x, y, z) => [x * K, y * K, z * K], pol = (r, a) => [Math.cos(a * RAD) * r, Math.sin(a * RAD) * r];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

const FENCE = 68.7, NOSE = 98, NOTCH = 5, PULL = 10, PIV = [-28, 19], HINGE = [53, 3], WZ = [-18.5, -23.5, -28.5], TOL = 2, WIDE = 115 * RAD;      // угол планки, угол носика, деление выреза, ход открывания, ось рычага, ось петель

/* ---------- секрет: три числа, выбитые на дисках ---------- */
const quick = (fn, d) => { try { return fn() ?? d; } catch { return d; } };
const fresh = () => { const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), far = (x, l) => l.every(y => near(x, y) > 9); let a = r(12, 95), b, c; do b = r(12, 95); while (!far(b, [a])); do c = r(24, 92); while (!far(c, [a, b])); return [a, b, c]; };
const code = { v: null, get() { return this.v ||= quick(() => { const a = JSON.parse(localStorage.getItem('desk-lock-code')); return Array.isArray(a) && a.length === 3 ? a : null; }) || this.put(fresh()); }, put(a) { quick(() => localStorage.setItem('desk-lock-code', JSON.stringify(a))); return this.v = a; } };

/* ---------- отделка ---------- */
function looks(M) {
  if (M.safe) return; const metal = (n, grain, o) => matcap(n, { grain, shade: [.56, .56, .58], ...o });
  Object.assign(M, {
    safe: paint(0x0e3b30), doorS: metal('satin', [.2, .1, 26], { tint: [1.3, 1.31, 1.34] }), caseZ: metal('zinc', [.1, .05, 30], { tint: [1.12, 1.08, 1.05] }), dialB: metal('blackAlu', [.16, .05, 40], { tint: [1.9, 1.9, 1.96], shade: [.62, .62, .64] }), ringS: metal('satin', [.12, .06, 40], { tint: [1.42, 1.43, 1.46] }),
    knob: matcap('polish', { tint: [1.35, 1.35, 1.38], shade: [.6, .6, .62] }), wheelA: metal('brassSatin', [.12, .05, 34], { tint: [1.12, 1.08, 1], shade: [.55, .5, .42] }), hubA: metal('alu', [.17, .07, 34], { tint: [1.2, 1.2, 1.21] }), boltB: matcap('brass', { grain: [.05, .02, 30], shade: [.55, .5, .42] }), camS: metal('ground', [.05, .025, 40], { tint: [1.1, 1.1, 1.12], shade: [.55, .56, .6] }),
    leverS: metal('satin', [.13, .07, 30], { tint: [1.28, 1.24, 1.12] }), hole: matcap('blackAlu', { tint: [.28, .28, .3], shade: [.8, .8, .8] }), clearC: matcap('ground', { glass: true, color: 0xb4d2da, transparent: true, opacity: .6, depthWrite: false }), velvet: matcap('silicone', { tint: [.62, .34, .4], shade: [.42, .34, .36] }), gem: matcap('ruby', { tint: [1.9, 1.5, 1.6], shade: [.85, .8, .8] }), gold: matcap('gilt', { tint: [1.25, 1.2, 1.1], shade: [.6, .54, .46] }),
    dialN: inked(1024, 1024, (g, w) => { const c = w / 2; for (let i = 0; i < 100; i++) { g.save(); g.translate(c, c); g.rotate(i * U); const big = i % 10 === 0, mid = i % 5 === 0; g.fillRect(big ? -4 : -2.5, -508, big ? 8 : 5, big ? 58 : mid ? 46 : 30); if (big) { g.font = '700 74px "Helvetica Neue",Arial,sans-serif'; g.fillText(i, 0, -404); } g.restore(); } }),
  });
}

/* ---------- детали ---------- */
// диск: ступица и кольцо с пазом; кольцо повёрнуто на секретное число, оно же выбито рядом с пазом
const wheel = i => M => {
  const s = new T.Shape(), h = 2.15, g = Math.asin(h / 21.5); s.absarc(0, 0, 21.5, g, TAU - g, false); s.lineTo(16.4, -h); s.lineTo(16.4, h); s.holes.push(hole(0, 0, 13.6)); for (let k = 0; k < 9; k++) s.holes.push(hole(...pol(18.6, 60 + k * 30), k % 3 ? .5 : .9));
  const ring = B().add(ext(s, 3.2, .16, 48), 'wheelA').done(M), hub = B(), c = new T.Shape(); c.absarc(0, 0, 13.7, 0, TAU, false); c.holes.push(hole(0, 0, 6.7), ...[0, 1, 2, 3, 4].map(k => hole(...pol(10.2, k * 72 + 20), 1.7))); hub.add(ext(c, 2.6, .12, 40), 'hubA').add(tube(6.65, 8, -1.9, 1.9), 'boltB').add(cyl(.9, .9, 5.2, 'z', 14), 'camS', [...pol(12, 90), 0]);
  const tex = document.createElement('canvas'); tex.width = 256; tex.height = 160; const map = new T.CanvasTexture(tex); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const tag = new T.Mesh(new T.PlaneGeometry(8.4 * K, 5.25 * K), new T.MeshBasicMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false, toneMapped: false })); tag.rotation.set(0, PI, 0); tag.userData.noGhost = true; const hold = new T.Group(); hold.add(tag); ring.add(hold);
  const o = new T.Group(); o.add(ring, hub.done(M)); o.position.z = WZ[i] * K; const out = new T.Group(); out.add(o);
  out.userData.setCode = n => { const g = tex.getContext('2d'); g.clearRect(0, 0, 256, 160); g.font = '800 128px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,240,200,.75)'; g.fillText(n, 129, 87); g.fillStyle = '#2a1a06'; g.fillText(n, 128, 84); map.needsUpdate = true;
    const a = FENCE * RAD - n * U, q = (FENCE + 21) * RAD - n * U; ring.rotation.z = a; hold.rotation.z = -a; hold.position.set(Math.cos(q - a) * 17.6 * K, Math.sin(q - a) * 17.6 * K, -1.63 * K); hold.rotation.z = -n * U - a; };      // число стоит прямо, когда паз смотрит на планку
  out.userData.setCode(code.get()[i]); return out;
};
const spacer = z => M => { const s = new T.Shape(); s.absarc(0, 0, 9.6, 0, TAU, false); s.holes.push(hole(0, 0, 6.7)); return B().add(ext(s, .8, .05, 32), 'camS', [0, 0, z]).add(brick(3.4, 2.4, .8), 'camS', [...pol(11, 200), z]).done(M); };
const CASE = [-42, -27, 27, 35], SCREWS = [[-36.5, -21.5], [21.5, -21.5], [21.5, 29.5], [-36.5, 30.2]], MOUNT = [[-20, -19], [16.5, -19], [16.5, 27], [-14, 28.5]];      // крышка и крепление к двери
const knuckle = (b, y0, y1) => b.add(tube(1.7, 3.6, y0, y1, 'y', 28, .2), 'ringS', [HINGE[0], 0, HINGE[1]]);
const MAKE = {
  door: M => {
    const s = rounded(-47, -47, 47, 47, 4); s.holes.push(hole(0, 0, 5.5)); const b = B().add(ext(s, 9.4, .5, 10), 'doorS', [0, 0, -5]).add(ext(Object.assign(rounded(-44, -44, 44, 44, 3), { holes: [hole(0, 0, 5.5)] }), .7, .2, 24), 'doorS', [0, 0, 0]);
    for (const y of [-31, 31]) { b.add(ext(rounded(36, y - 8, 50, y + 8, 1.6), 1.7, .25, 8), 'ringS', [0, 0, .95]).add(brick(3, 8, 2), 'ringS', [50.5, y, 1.6]); knuckle(b, y - 4, y + 4); for (const d of [-5, 5]) b.add(cyl(1.4, 1.4, .3, 'z', 16), 'ringS', [40, y + d, 1.9]).add(brick(2.2, .4, .1), 'hole', [40, y + d, 2.06]); }
    for (const [x, y] of MOUNT) b.add(cyl(1.3, 1.3, .4, 'z', 16), 'hole', [x, y, -9.55]); return b.done(M);
  },
  tube: M => B().add(tube(4.3, 5.5, -11.6, .2), 'boltB').add(tube(5.4, 7.6, -11.6, -9.75), 'boltB').done(M),
  glass: M => { const s = rounded(-41, -26, 26, 34, 3); s.holes.push(hole(0, 0, 8.2), ...MOUNT.map(([x, y]) => hole(x, y, 1.6))); return B().add(ext(s, 1.9, .15, 12), 'clearC', [0, 0, -10.75]).done(M); },
  case: M => {      // литой корпус: дно с трубкой для дисков, стенки, в левой окно под ригель
    const [x0, y0, x1, y1] = CASE, b = B(), f = rounded(x0, y0, x1, y1, 5); f.holes.push(hole(0, 0, 4.3)); b.add(ext(f, 3.2, .3, 10), 'caseZ', [0, 0, -13.4]);
    const w = poly([[x0, 2.6], [x0, y0 + 5], [x0 + 5, y0], [x1 - 5, y0], [x1, y0 + 5], [x1, y1 - 5], [x1 - 5, y1], [x0 + 5, y1], [x0, y1 - 5], [x0, 27.4], [x0 + 3, 27.4], [x0 + 3, y1 - 6], [x0 + 6, y1 - 3], [x1 - 6, y1 - 3], [x1 - 3, y1 - 6], [x1 - 3, y0 + 6], [x1 - 6, y0 + 3], [x0 + 6, y0 + 3], [x0 + 3, y0 + 6], [x0 + 3, 2.6]]);
    b.add(ext(w, 25, .2, 6), 'caseZ', [0, 0, -27.4]).add(brick(3, 25, 7.65), 'caseZ', [x0 + 1.5, 15, -18.72]).add(brick(3, 15, 7.65), 'caseZ', [-29, 15, -18.72]).add(tube(4.3, 6.55, -31.8, -14.8), 'caseZ');
    for (const [x, y] of SCREWS) b.add(tube(.7, 3.2, -39.9, -14.8, 'z', 20), 'caseZ', [x, y, 0]); for (const [x, y] of MOUNT) b.add(cyl(1, 1, .1, 'z', 16), 'hole', [x, y, -15.02]); b.add(cyl(2.6, 2.6, 14.1, 'z', 20), 'caseZ', [-32, -13, -21.75]); return b.done(M);
  },
  bolt: M => B().add(ext(poly([[-52.6, 3.6], [-33, 3.6], [-33, 15.6], [-23.4, 15.6], [-23.4, 26.4], [-52.6, 26.4]]), 10.6, .5, 6), 'boltB', [0, 0, -27.8]).add(cyl(2.4, 2.4, 1.2, 'z', 24), 'boltB', [...PIV, -33.6]).done(M),
  reloc: M => B().add(ext(link(0, 0, 3.6, 3.5, 13.6, 2.2, [[0, 0, .9]]), 2.4, .2), 'leverS').add(brick(4.6, 3, 2.4), 'leverS', [1.4, 14.4, 0]).add(cyl(1, 1, 2.6, 'z', 14), 'boltB', [2.4, 9, 1.8]).done(M),
  rspring: M => B().add(spring(1.5, 6.4, 6, .28), 'camS').done(M),
  clip: M => { const s = new T.Shape(); s.absarc(0, 0, 8.6, -PI / 2 + .55, PI * 1.5 - .55, false); s.absarc(0, 0, 6, PI * 1.5 - .8, -PI / 2 + .8, true); return inside(B().add(ext(s, .9, .08, 32), 'camS', [0, 0, -31]).add(cyl(1.4, 1.4, .9, 'z', 16), 'camS', [3.6, -7, -31]).add(cyl(1.4, 1.4, .9, 'z', 16), 'camS', [-3.6, -7, -31]).done(M)); },
  lever: M => {     // рычаг: носик ходит по кулачку, планка лежит на дисках. Начало координат в оси рычага
    const r = ([x, y]) => [x - PIV[0], y - PIV[1]], s = poly([[-32.4, 21], [-30.5, 23.4], [-24, 25.6], [-8, 27.4], [6, 26.6], [11.5, 24.6], [11.6, 20], [6.4, 19.6], [3.4, 19.2], [.9, 16.4], [-.6, 14.3], [-1.9, 13.8], [-3.2, 14.4], [-4.2, 17], [-7, 19.4], [-14, 20], [-21, 18.4], [-24.8, 15.4], [-29, 14.4], [-32, 16.2]].map(r)); s.holes.push(hole(0, 0, 1.2));
    return B().add(ext(s, 3, .25), 'leverS').add(brick(3.1, 4.2, 20), 'camS', [8 - PIV[0], 21.2 - PIV[1], 8.4]).add(cyl(1, 1, 2, 'z', 14), 'boltB', [12, 6.6, -1.6]).done(M);
  },
  lspring: M => { const b = B(), n = 44; b.add(tubePath([[-9, 9, -.4], [-5, 5.4, -.4], ...[...Array(n)].map((_, i) => { const a = 2.2 - i / (n - 1) * TAU * 2.2; return [Math.cos(a) * 3.3, Math.sin(a) * 3.3, -.4 - i / n * 1.6]; }), [6, 5.2, -2], [12, 8, -2]], .42, 120, 8), 'camS'); return b.done(M); },
  ring: M => { const b = B().add(lathe([[38.6, .4], [43, .4], [43, 2.4], [41.6, 4.2], [39.4, 4.6], [38.6, 4.2], [38.6, .4]], 'z', 96), 'ringS').add(tube(6, 38.8, .4, 1.5), 'dialB'); const o = b.done(M); o.add(mark(M)); return o; },
  dial: M => {
    const b = B().add(lathe([[4, 2.4], [37.8, 2.4], [38.2, 2.8], [38.2, 5.4], [37.6, 6], [24.4, 11.4], [22.6, 12], [22, 13.2], [4, 13.2]], 'z', 96), 'dialB').add(knurl(17.6, 13.6, 25.4, 60, 6, .8), 'knob').add(lathe([[15, 13], [17, 13], [17, 13.7], [15, 13.7], [15, 13]], 'z', 60), 'knob').add(lathe([[0, 25.3], [16.9, 25.3], [17.2, 25.7], [16.4, 26.9], [14, 27.6], [12.4, 27.2], [0, 26.8]], 'z', 60), 'knob').add(cyl(4.1, 4.1, 44, 'z', 28), 'camS', [0, 0, -18.5]);
    const g = new T.RingGeometry(23.4, 37.7, 96, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.hypot(p.getX(i), p.getY(i)) > 30 ? 6.02 : 11.86); g.scale(K, K, K); g.computeVertexNormals(); const m = new T.Mesh(g, M.dialN); m.userData.noGhost = m.userData.ink = true; const o = b.done(M); o.add(m); return o;
  },
  cam: M => {       // кулачок с вырезом: крутой край тянет носик, пологий выталкивает
    const a = NOSE - NOTCH * 3.6, s = new T.Shape(); s.absarc(0, 0, 17, (a + 7.5) * RAD, (a - 15 + 360) * RAD, false); for (const [d, r] of [[-10, 15.4], [-5.5, 13.5], [0, 13], [5.5, 13.2]]) s.lineTo(...pol(r, a + d)); const slot = () => { const p = new T.Path(), g = Math.asin(1 / 4.2); p.absarc(0, 0, 4.2, PI / 2 + g, PI * 2.5 - g, false); p.lineTo(1, 6); p.lineTo(-1, 6); p.closePath(); return p; }, c = new T.Shape(); c.absarc(0, 0, 7.4, 0, TAU, false); c.holes.push(slot()); s.holes.push(slot(), hole(...pol(10.6, a + 180), 2.2), hole(...pol(10.6, a + 120), 1.6), hole(...pol(10.6, a + 240), 1.6));
    return B().add(ext(s, 3.4, .25, 60), 'camS', [0, 0, -35.2]).add(ext(c, 2.3, .15, 40), 'camS', [0, 0, -37.5]).add(cyl(.95, .95, 3, 'z', 14), 'boltB', [...pol(12, 90), -32.4]).done(M);
  },
  key: M => B().add(brick(1.9, 1.9, 7.6), 'boltB', [0, 0, 0]).add(brick(1.9, 3.4, 1), 'boltB', [0, .75, -4.2]).done(M),
  cover: M => { const s = rounded(...CASE, 5); s.holes.push(hole(0, 0, 4.6), ...SCREWS.map(([x, y]) => hole(x, y, .9))); return B().add(ext(s, 2, .2, 12), 'clearC', [0, 0, -41]).done(M); },
  body: M => {
    const sh = rounded(-56, -56, 56, 56, 9), b = B(); sh.holes.push(rounded(-47.6, -47.6, 47.6, 47.6, 3.4, T.Path)); b.add(ext(sh, 86, 1.1, 12), 'safe', [0, 0, -43]).add(ext(rounded(-56, -56, 56, 56, 9), 7, 1.1, 12), 'safe', [0, 0, -89]);
    const li = rounded(-47.5, -47.5, 47.5, 47.5, 3.2); li.holes.push(rounded(-45.6, -45.6, 45.6, 45.6, 3, T.Path)); b.add(ext(li, 40, .1, 10), 'velvet', [0, 0, -65.6]).add(brick(92, 92, 1.4), 'velvet', [0, 0, -84.8]).add(brick(.2, 24, 12), 'hole', [-47.62, 15, -27.8]);
    for (const y of [-31, 31]) { for (const d of [-1, 1]) { knuckle(b, y + d * 4.2 + (d < 0 ? -6 : 0), y + d * 4.2 + (d > 0 ? 6 : 0)); b.add(brick(2.4, 6, 3.4), 'ringS', [54, y + d * 7.2, .6]); } }
    b.add(lathe([[0, 0], [15, 0], [15.4, .5], [14.6, 1.6], [6, 2.6], [3.4, 5], [3, 9], [6.4, 11.4], [6.4, 12], [0, 12]], 'y', 48), 'gold', [0, -45.6, -66]); const o = b.done(M);
    const g = B().add(gemGeo(), 'gem').done(M), hold = new T.Group(); for (let i = 0; i < 4; i++) { const p = B().add(tubePath([[0, 0, 0], [6, 3, 0], [11.5, 11, 0], [13, 16.4, 0], [11.6, 17.6, 0]], .55, 20, 8), 'gold').done(M); p.rotation.y = i * PI / 2 + PI / 4; hold.add(p); } hold.position.set(...at(0, -34, -66)); g.position.y = 12.5 * K; hold.add(g); hold.visible = false; o.add(hold); o.userData.gem = hold; return o;
  },
};
const gemGeo = () => { const p = [[0, -11], [12.6, 2.4], [13, 3.6], [12.6, 4.4], [8, 8.2], [0, 8.6]], g = new T.LatheGeometry(p.map(q => new T.Vector2(...q)), 12).toNonIndexed(); g.computeVertexNormals(); return g; };      // огранка: плоские грани
const mark = M => { const m = new T.Mesh(new T.ShapeGeometry(poly([[-1.5, 43], [1.5, 43], [.5, 39.4], [-.5, 39.4]]).clone()), M.hole); m.geometry.scale(K, K, K); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getY(i) > 41 * K ? 3.3 : 4.72) * K); m.geometry.computeVertexNormals(); m.position.z = .05 * K; m.userData.noGhost = m.userData.ink = true; return m; };
const pin = M => B().add(cyl(1.55, 1.55, 21, 'y', 20), 'camS').add(lathe([[0, 10.4], [2.6, 10.4], [2.8, 11], [2.4, 13], [1, 14.2], [0, 14.4]], 'y', 28), 'boltB').done(M), feet = M => { const b = B(); for (const z of [-14, -78]) b.add(lathe([[0, -6], [6.6, -6], [7.4, -5.2], [6.6, 0], [0, 0], [0, -6]], 'y', 32), 'rubber', [0, 0, z]); return inside(b.done(M)); };
Object.assign(MAKE, { w1: wheel(0), w2: wheel(1), w3: wheel(2), s1: spacer(-21), s2: spacer(-26), hinge1: pin, hinge2: pin, feet1: feet, feet2: feet });
const HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, [0, 0, 0]]));
Object.assign(HOME, { lever: at(...PIV, -35.4), lspring: at(...PIV, -37), reloc: at(-32, -13, -30), rspring: at(-38.6, -4.6, -28.4), key: at(0, 4.9, -36.6), hinge1: at(HINGE[0], 31, HINGE[1]), hinge2: at(HINGE[0], -31, HINGE[1]), feet1: at(-40, -56, 0), feet2: at(40, -56, 0) });

/* ---------- порядок сборки ---------- */
const v = (az, el, r, x = 0, y = 0, z = 0, h = 1.05) => ({ az, el, r, h, t: at(x, y, z) }), BACK = v(158, 16, 4.6, -4, 2, -12), IN = v(166, 14, 3.4, -6, 3, -24), PACK = v(172, 12, 2.9, 0, 2, -26), FRONT = v(-22, 16, 4.6), OUT = v(-24, 18, 6.2, 0, -3, -34, 1.1), DZ = [0, 0, -1], back = (x, y, z, s = .5, look = 'slot') => ({ p: at(x, y, z), d: DZ, s, look });
const W = (n, extra) => ({ name: `Wheel ${n}`, task: ['Slide on the first wheel', 'Slide on the second wheel', 'Slide on the third wheel'][n - 1], tip: 'Remember the number by the notch', first: `wheel ${n}`, snd: 'wwheel', ins: [0, 0, -1.8], slow: true, show: [.1, PI - .25, 0], view: PACK, ...extra });
const LEVEL = {
  overview: v(-26, 18, 5.6, 2, -2, -34, 1.12), title: v(-28, 16, 5.5, 2, -2, -34, 1.2), play: v(-10, 10, 5.3, 2, -2, -20, 1.05), idle: 'Locked. Remember the secret?', driver: 'driver', flips: [1, 8], wonTitle: 'Locked', wonWait: 2.2, won: ['Locked', 'Now open it. You saw the three numbers'],
  unpack: (s, _, kept) => { if (!kept) s.secret(fresh()); },      // новая сборка — новый секрет
  trays: [['door', 'tube', 'glass', 'case'], ['bolt', 'reloc', 'rspring'], ['w1', 's1', 'w2'], ['s2', 'w3', 'clip'], ['lever', 'lspring', 'ring', 'dial'], ['cam', 'key', 'cover'], ['body', 'hinge1', 'hinge2'], ['feet1', 'feet2']],
  service: [],
  start: { task: 'Lock it', tip: 'Spin the dial to the left', view: v(-8, 8, 4.9, 0, 0, 0, 1.05), hub: at(0, 0, 8), dial: at(0, 0, 14), dialR: 3.45, r: 3.2, dir: 1, oneway: true },
  parts: {
    door: { name: 'Door', task: 'Start with the door', tip: 'Drag the part up to its outline', first: 'door', snd: 'base', take: 'steel', heavy: true, needs: [], ins: [0, 2.6, 0], show: [.2, PI - .5, 0], view: BACK },
    tube: { name: 'Spindle tube', task: 'Start the spindle tube in its hole', first: 'spindle tube', snd: 'brass', needs: ['door'], ins: [0, 0, -2], show: [.3, .9, 0], view: v(160, 16, 3.4, 0, 0, -8), tap: { points: [at(0, 0, -11.6)], d: DZ, travel: .3, hits: 3, snd: 'hit', end: 'brass', task: 'Tap the tube home' } },
    glass: { name: 'Glass plate', task: 'Lay the glass plate over it', tip: 'If someone drills it, it shatters and jams the bolt', first: 'glass plate', snd: 'glass', take: 'glass', needs: ['tube'], ins: [0, 0, -2], show: [.2, PI - .5, 0], view: BACK },
    case: { name: 'Lock case', task: 'Put the lock case on', first: 'lock case', snd: 'case', take: 'steel', heavy: true, needs: ['glass'], ins: [0, 0, -2.2], show: [.2, PI - .5, 0], view: v(158, 16, 4.1, -6, 3, -20), bolts: MOUNT.map(([x, y]) => ({ ...back(x, y, -15.05, .5, 'slim'), len: 1.35 })) },
    bolt: { name: 'Bolt', task: 'Drop the bolt into its slot', first: 'bolt', snd: 'mesh', take: 'brass', heavy: true, needs: ['case'], ins: [0, 0, -2], show: [.3, PI - .5, 0], view: v(150, 14, 3.5, -16, 6, -24) },
    reloc: { name: 'Relocker', task: 'Fit the relocker', tip: 'It blocks the bolt if the lock is forced', first: 'relocker', snd: 'thin', needs: ['bolt'], ins: [0, 0, -1.6], show: [.2, PI - .4, 0], view: v(152, 12, 3, -20, 0, -26), bolts: [{ ...back(-32, -13, -31.22, .5), len: .9 }] },
    rspring: { name: 'Relocker spring', task: 'Squeeze in its spring', first: 'relocker spring', snd: 'compress', needs: ['reloc'], ins: [0, 0, -1.4], show: [.3, .5, 0], slow: true, view: v(150, 12, 2.6, -24, -2, -28), detents: { at: [.7, .9], snd: 'compress' } },
    w1: W(1, { needs: ['rspring'] }), w2: W(2, { needs: ['s1'] }), w3: W(3, { needs: ['s2'] }),
    s1: { name: 'Fly', task: 'Add the thin fly', tip: 'It lets one wheel pick up the next', first: 'fly', snd: 'thin', twin: 'fly', needs: ['w1'], ins: [0, 0, -1.6], show: [.3, .5, 0], view: PACK }, s2: { name: 'Fly', task: 'One more fly', first: 'fly', snd: 'thin', twin: 'fly', needs: ['w2'], ins: [0, 0, -1.6], show: [.3, .5, 0], view: PACK },
    clip: { name: 'Retaining clip', task: 'Snap on the retaining clip', first: 'retaining clip', snd: 'ring', needs: ['w3'], ins: [0, 0, -1.6], show: [.3, .4, 0], view: v(172, 14, 2.4, 0, 0, -28), ...click([0, 0, -.09], { points: [-1, 1].map(s => ({ p: at(s * 3.6, -7, -31.5), d: DZ })), task: 'Press both ears until it snaps', time: .25, snd: 'wbezel' }) },
    lever: { name: 'Lever', task: 'Hang the lever on the bolt', tip: 'Its bar drops into the three notches', first: 'lever', snd: 'ldrop', needs: ['clip'], rot: [0, 0, .11], ins: [0, 0, -2], show: [.2, PI - .4, 0], view: v(166, 18, 3.1, -6, 10, -28), bolts: [back(...PIV, -36.95, .7, 'slim')] },
    lspring: { name: 'Lever spring', task: 'Set the lever spring', first: 'lever spring', snd: 'compress', needs: ['lever'], rot: [0, 0, .055], ins: [0, 0, -1.4], show: [.2, PI - .4, 0], slow: true, view: v(160, 16, 2.6, -18, 14, -30), detents: { at: [.75], snd: 'compress' } },
    ring: { name: 'Dial ring', task: 'Turn it over. Fit the dial ring', first: 'dial ring', snd: 'ring', take: 'cap', needs: ['lspring'], ins: [0, 0, 2], show: [.3, -.4, 0], view: FRONT, bolts: [{ p: at(24, 0, 1.52), d: [0, 0, 1], s: .5, look: 'slim' }, { p: at(-24, 0, 1.52), d: [0, 0, 1], s: .5, look: 'slim' }] },
    dial: { name: 'Dial and spindle', task: 'Push the dial through', first: 'dial', snd: 'rail', take: 'cap', heavy: true, needs: ['ring'], ins: [0, 0, 3], show: [.3, -.6, 0], view: FRONT },
    cam: { name: 'Drive cam', task: 'Back again. Screw on the drive cam', first: 'drive cam', snd: 'steel', needs: ['dial'], ins: [0, 0, -1.8], show: [.2, PI - .4, 0], view: v(168, 16, 2.9, 0, 3, -30), twist: { d: DZ, travel: .3, turns: 3, time: 2, task: 'Screw the cam on' } },
    key: { name: 'Spline key', task: 'Set the spline key in its slot', first: 'spline key', snd: 'wtight', needs: ['cam'], ins: [0, 0, -1.4], show: [.3, .7, 0], view: v(160, 22, 2, 0, 2, -34), tap: { points: [at(0, 4.9, -41)], d: DZ, travel: .2, hits: 3, s: .6, snd: 'hit', end: 'wtight', task: 'Tap the key flush' },
      turn: { var: 'c', hub: at(0, 0, -36), axis: [0, 0, 1], dir: 1, r: 1.9, reach: 2.6, turns: 3, clicks: 50, tick: 'ltick', end: 'lpick', task: 'Try the wheels', tip: 'Three turns: each wheel picks up the next', view: v(168, 14, 2.9, 0, 3, -30) } },
    cover: { name: 'Clear cover', task: 'Close the lock with the clear cover', first: 'cover', snd: 'lid', take: 'cap', needs: ['key'], ins: [0, 0, -2], show: [.2, PI - .5, 0], view: v(160, 14, 3.7, -6, 3, -34), bolts: SCREWS.map(([x, y]) => ({ ...back(x, y, -42.02, .55), len: .75 })), post: (s, tween) => { s.unlock(0); return tween(.7, k => s.unlock(k)); } },
    body: { name: 'Safe', task: 'Put it all into the safe', first: 'safe', snd: 'lclose', take: 'steel', heavy: true, slow: true, needs: ['cover'], ins: [0, 0, -3.4], show: [.25, -.6, 0], view: OUT },
    hinge1: { name: 'Hinge pin', task: 'Drop in the hinge pins', first: 'hinge pin', snd: 'wtight', twin: 'hinge', needs: ['body'], ins: [0, 1.8, 0], show: [0, 0, .5], view: v(28, 18, 3.4, 40, 24, 0), tap: { points: [at(HINGE[0], 45.4, HINGE[1])], d: [0, 1, 0], travel: .3, hits: 3, snd: 'hit', end: 'wtight', task: 'Tap the pin down' } }, hinge2: { name: 'Hinge pin', task: 'And the other one', first: 'hinge pin', snd: 'wtight', twin: 'hinge', needs: ['body'], ins: [0, 1.8, 0], show: [0, 0, .5], view: v(28, 18, 3.4, 40, -20, 0), tap: { points: [at(HINGE[0], -16.6, HINGE[1])], d: [0, 1, 0], travel: .3, hits: 3, snd: 'hit', end: 'wtight', task: 'Tap the pin down' } },
    feet1: { name: 'Rubber feet', task: 'Stick on the rubber feet', first: 'rubber feet', snd: 'pulley', twin: 'feet', needs: ['body'], ins: [0, -1.5, 0], show: [.5, .3, 0], view: v(-26, -24, 5.4, 0, -20, -40), ...click([0, -.12, 0], { points: [-14, -78].map(z => ({ p: at(-40, -62, z), d: [0, -1, 0] })), task: 'Press each foot on', time: .3, snd: 'pulley' }) }, feet2: { name: 'Rubber feet', task: 'Two more', first: 'rubber feet', snd: 'pulley', twin: 'feet', needs: ['body'], ins: [0, -1.5, 0], show: [.5, .3, 0], view: v(26, -24, 5.4, 0, -20, -40), ...click([0, -.12, 0], { points: [-14, -78].map(z => ({ p: at(40, -62, z), d: [0, -1, 0] })), task: 'Press each foot on', time: .3, snd: 'pulley' }) },
  },
};
LEVEL.order = LEVEL.trays.flat();

/* ---------- кинематика ---------- */
const FIXED = ['body', 'hinge1', 'hinge2', 'feet1', 'feet2'], YY = new T.Vector3(0, 1, 0), ZZ = new T.Vector3(0, 0, 1), H = new T.Vector3(HINGE[0] * K, 0, HINGE[1] * K), Q = new T.Quaternion();
const LOOKIN = { ...v(27, 14, 8.5, 40, -4, -14, .95) };
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, armed: false, code: code.get(), c: NOTCH, ws: code.get().slice(), hook: true, e: 0, lift: 0, door: 0, doorGoal: 0, wait: 0, spun: 0, seq: { dir: 1, from: NOTCH, far: NOTCH, stage: 0 }, msg: null, auto: 0, gem: 0, glint: 0, n: NOTCH, fast: 0 }); this.secret(this.code, true); }
  stop() { this.running = false; }
  run() { this.running = true; this.armed = true; this.scramble(); }
  scramble() { const c = this.code; this.hook = false; this.e = 0; this.door = this.doorGoal = 0; this.c = 100 * Math.ceil(this.c / 100); do this.ws = [0, 0, 0].map(() => this.c + Math.random() * 99); while (near(this.ws[2], c[2]) < 8 || near(this.ws[0], c[0]) < 8); this.restart(); }
  restart() { this.seq = { dir: 1, from: this.c, far: this.c, stage: 0 }; }
  secret(a, keep) { this.code = keep ? a : code.put(a); ['w1', 'w2', 'w3'].forEach((id, i) => this.p[id].obj.userData.setCode(this.code[i])); if (!this.running) this.ws = this.code.slice(); }
  unlock(k) { this.armed = true; this.ws = this.code.map(x => x + 100); this.hook = true; this.c = NOTCH - PULL * k; this.e = k; this.lift = 0; this.start0 = null; }
  hand(d) { this.dial(d / U); return d; }
  kick(d) { if (!this.ready || this.running) return; this.start0 ??= this.c; this.dial(d / U); if (this.c - this.start0 > 128) { this.running = true; this.restart(); this.b.started(); } }
  progress() { return this.start0 == null ? 0 : clamp((this.c - this.start0) / 128, 0, 1); }
  enter() { if (!this.hook) this.restart(); }

  get set() { return this.ws.every((w, i) => near(w, this.code[i]) <= TOL); }
  // лимб: диски подхватывают друг друга через поводки, свободный ход у каждого ровно оборот
  dial(d) { const n = Math.max(1, Math.ceil(Math.abs(d) / .5)); for (let i = 0; i < n; i++) this.nudge(d / n); this.spun += Math.abs(d); }
  nudge(d) {
    if (this.door > .01 || this.doorGoal) return; const was = this.c;
    if (this.hook) {      // носик в вырезе: вправо тянет ригель, влево выталкивает
      this.c = Math.max(NOTCH - PULL, this.c + d); this.e = clamp((NOTCH - this.c) / PULL, 0, 1);
      if (this.e >= 1 && was > NOTCH - PULL && this.running) { this.b.sound('lbolt', 1); this.b.buzz(40); this.wait = .55; } if (this.c > NOTCH + 2) { this.hook = false; this.e = 0; this.b.sound('lpick', .7); }
    } else {
      this.c += d; const m = mod(this.c - NOTCH), m0 = mod(was - NOTCH);
      if (d < 0 && m0 < 50 && m > 50 && this.set) { this.hook = true; const k = 100 * Math.round((this.c - NOTCH) / 100), q = this.seq; this.c = NOTCH; this.ws = this.ws.map(x => x - k); q.from -= k; q.far -= k; this.b.sound('ldrop', 1); this.b.buzz(34); }      // целые обороты дальше не нужны
      else if ((m0 < 50) !== (m < 50) && Math.min(m, 100 - m) < 4) this.b.sound('lpick', .22, 1.5);      // носик чуть клюёт в вырез: так замок «чувствуют» пальцами
    }
    const l = this.ws, near0 = l.slice(); for (let i = 2, from = this.c; i >= 0; i--) { if (l[i] > from + 100) l[i] = from + 100; if (l[i] < from) l[i] = from; from = l[i]; }
    for (let i = 0; i < 3; i++) { const mv = Math.abs(l[i] - near0[i]) > 1e-6; if (mv && !(this.mv ||= [])[i]) { this.b.sound('lpick', .55, 1.1 - i * .08); this.b.buzz(12); } (this.mv ||= [])[i] = mv || (this.mv[i] && Math.sign(d) === this.md); } if (Math.sign(d) !== this.md) { this.mv = [false, false, false]; this.md = Math.sign(d); }
    const s = this.seq, k = Math.round(this.c); if ((this.c - s.far) * s.dir > 0) s.far = this.c; else if ((s.far - this.c) * s.dir > 4) { const run = Math.abs(s.far - s.from), ok = s.dir > 0 ? (s.stage === 0 ? run > 290 : s.stage === 2 && run > 95) : s.stage === 1 && run > 190; s.stage = ok ? s.stage + 1 : s.dir > 0 && run > 290 ? 1 : 0; Object.assign(s, { dir: -s.dir, from: s.far, far: this.c }); }
    if (k !== this.n) { this.n = k; if (this.fast < 45 || k % 3 === 0) { this.b.sound('ltick', k % 10 ? .4 : .7, k % 10 ? 1 : .88); this.b.buzz(3); } }
  }
  turns() { const s = this.seq; return Math.abs(this.c - s.from) / 100; }

  touch(x, y, hand) {
    const r = hand.ray(x, y), o = r.origin, d = r.direction, t = (9 * K - o.z) / d.z, px = o.x + d.x * t, py = o.y + d.y * t, c = new T.Vector3(0, 0, 9 * K), me = this;
    if (this.door > .5) { const g = this.p.body.obj.userData.gem.position, q = hand.px(g.clone().add(new T.Vector3(0, .8, 0))); return Math.hypot(q.x - x, q.y - y) < 60 ? { move() {}, up(m) { if (!m) { me.glint = 1; me.b.sound('coin', .5, 1.4); hand.buzz(8); } } } : null; }
    if (this.door > 0 || d.z > 0 || t < 0 || Math.hypot(px, py) > 47 * K || this.wait || this.auto) return null; let a = hand.angle(x, y, c, ZZ); hand.buzz(4);
    return { move(x, y, moved) { const b = hand.angle(x, y, c, ZZ), w = wrap(b - a); a = b; if (moved) me.dial(w / U); }, up() {} };
  }
  say(t, s = 2.6) { this.msg = { t, left: s }; }
  lock() { if (this.auto || this.wait) return; if (this.door > .5) { this.doorGoal = 0; this.spin = true; this.b.look(true); } else if (!this.doorGoal) { this.auto = 1; } }
  renew() { if (this.door < .5) return this.say('Open the safe first. The secret is changed from the inside'); this.secret(fresh()); this.ws = this.code.map(x => x + 100); this.b.sound('mesh', .8); this.b.buzz(20); this.say(`New secret: ${this.code.join(' – ')}. Remember it and lock the safe`, 9); }
  teach() { this.say(`Psst: ${this.code.join(' – ')}`, 5); }
  read() { const s = this.seq, n = mod(Math.round(this.c)), moved = Math.abs(this.c - s.from) > 1.5; return [['Dial', String(n)], ['Turning', moved ? s.dir > 0 ? 'Left' : 'Right' : '–'], ['Full turns', String(Math.floor(this.turns() + .02))]]; }
  lesson() {
    if (this.msg) return this.msg.t; if (this.door > .02 || this.wait) return 'It’s open! Nobody else has seen this ruby. Lock it again or set a new secret';
    const s = this.seq, T = this.turns(), L = ['Turn left. Pass the first number three times and stop on it the fourth time', 'Turn right. Pass the second number twice and stop on it the third time', 'Turn left. Pass the third number once and stop on it the second time', 'Turn right until the dial stops'];
    if (s.stage === 3 && !this.hook && T > 1.15) return 'Not the right numbers. Start again: four turns to the left'; if (s.stage === 0 && s.dir < 0 && T > .1) return 'Start to the left: four turns, stop on the first number'; return L[s.stage];
  }

  step(dt) {
    this.fast += (this.spun / Math.max(dt, .001) - this.fast) * (1 - Math.exp(-dt * 10)); this.spun = 0; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null;
    if (this.wait && (this.wait -= dt) <= 0) { this.wait = 0; this.doorGoal = 1; this.b.sound('lopen', 1); this.b.look(LOOKIN); }
    if (this.auto) { this.auto += dt; if (!this.door) this.dial(dt * 190 * Math.min(1, (1.9 - this.auto) * 2)); if (this.auto > 1.85) { this.auto = 0; this.scramble(); } }
    const d0 = this.door; if (this.door !== this.doorGoal) { this.door = clamp(this.door + Math.sign(this.doorGoal - this.door) * dt / (this.doorGoal ? 1.5 : 1), 0, 1); if (!this.door && d0) { this.b.sound('lclose', 1); this.b.buzz(50); this.b.shake(.7); if (this.spin) { this.spin = false; this.auto = 1; } } if (d0 < .35 && this.door >= .35 && this.doorGoal) { this.b.sound('coin', .5, 1.2); this.glint = 1; } }
    const goal = this.hook ? 0 : (m => m < 8 || m > 96)(mod(this.c - NOTCH)) ? .105 : .125; this.lift += (goal - this.lift) * (1 - Math.exp(-dt * 30)); this.glint = Math.max(0, this.glint - dt * .8); this.gem += dt * (.5 + this.glint * 7);
    this.flash = this.door > .05 ? .18 * ease(this.door) + .5 * this.glint : 0;
  }
  pose() {
    const o = this.p, A = -this.e * 22.8 * RAD, open = ease(this.door) * WIDE; Q.setFromAxisAngle(YY, open); if (o.cover.placed && !this.armed && !this.running) this.unlock(1);
    const put = (id, x = 0, rz = 0) => { const q = o[id]; if (!q.placed || q.loose) return; const m = q.obj; m.position.copy(q.home); m.position.x += x; m.quaternion.setFromAxisAngle(ZZ, rz); if (open) { m.position.sub(H).applyQuaternion(Q).add(H); m.quaternion.premultiply(Q); } };
    for (const id in o) if (!FIXED.includes(id) && !SPIN.has(id)) put(id); const x = this.e * 9 * K;
    put('bolt', x); put('lever', x, this.lift - this.e * .077); put('lspring', x, this.lift * .5); put('dial', 0, this.c * U); put('cam', 0, this.c * U); const k = o.key; if (k.placed && !k.loose) { const a = this.c * U, r = k.home.y; put('key', 0, a); if (!open) k.obj.position.set(-Math.sin(a) * r, Math.cos(a) * r, k.home.z); else k.obj.position.copy(new T.Vector3(-Math.sin(a) * r, Math.cos(a) * r, k.home.z).sub(H).applyQuaternion(Q).add(H)); }
    ['w1', 'w2', 'w3'].forEach((id, i) => put(id, 0, this.ws[i] * U + A)); put('s1', 0, this.ws[1] * U + A); put('s2', 0, this.ws[2] * U + A);
    const g = o.body.obj.userData.gem; g.visible = this.door > .02; g.children.at(-1).rotation.y = this.gem;
  }
}
const SPIN = new Set(['bolt', 'lever', 'lspring', 'dial', 'cam', 'key', 'w1', 'w2', 'w3', 's1', 's2']);

export const lock = {
  id: 'lock', short: 'Safe', words: { apart: 'The safe will come apart into pieces.', go: 'Open It', take: 'wpick', heavy: 'steel' }, name: 'Secret Safe', about: 'Three-wheel combination lock', price: 0, rate: 0, looks, glow: at(0, -20, -60), glowAlways: true,
  level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['doorS', 'caseZ', 'dialB', 'knob', 'ringS', 'safe', 'velvet'], body: { c: at(0, 0, -40), w: 8.6, d: 7, low: 6.6 },
  sounds: 'tap base brass hit glass case mesh thin compress wwheel ring wbezel rail steel wtight lid pulley pillar cap coin wrong tight wscrew wtick ltick lpick ldrop lbolt lopen lclose'.split(' '), note: 'Lever, nose and wheel pack drawn after US patent 4,905,490',
  controls: [{ label: 'X-ray' }, { label: 'New secret', act: s => s.renew() }, { label: 'Lock it', act: s => s.lock(), get: s => s.door > .02 || s.doorGoal ? 'Close and lock' : 'Scramble the dial' }],
};
