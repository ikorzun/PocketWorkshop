// Лужайка вокруг счётчика: овцы бегут по кругу и прыгают через забор, за спиной стоит поворотное небо — день, закат, ночь.
// Миллиметры от столешницы: X вправо, Y вверх, Z к зрителю; овца смотрит в +X
import * as T from '../../vendor/three.js';
import { Build, cyl, brick, ext, poly, tubePath } from '../kit.js';
import { matcap, texture } from '../materials.js';

const PI = Math.PI, TAU = PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, back = x => { x = clamp(x, 0, 1) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647, NIGHT = [.44, .5, .78], TINTED = ['yGrass', 'yBlade', 'yWool', 'yDark', 'yCream', 'yFace', 'ySkin', 'yFur', 'yEar', 'yPlank', 'yFar', 'yNear', 'yPetal', 'yYolk', 'yEye'];
const SKY = { r: 50, y: 17, z: -37 }, TOP = 1.5;

export function meadowLooks(M) {
  const soft = (color, o) => matcap('porcelain', { color, shade: [.62, .64, .72], ...o });
  Object.assign(M, {
    yGrass: soft(0xffffff, { map: turf() }), yBlade: soft(0x5f9f3a, { side: T.DoubleSide }), yWool: soft(0xfffaf0, { tint: [1.04, 1.03, 1] }), yDark: soft(0x4a4340), yCream: soft(0xfff0d8), yFace: soft(0x39322f), ySkin: soft(0xe9c3a4), yFur: soft(0xc98a4a), yEar: soft(0x7a4722), yFar: soft(0x9cc77e), yNear: soft(0x7db356), yPlank: soft(0xf6f1e6), yPetal: soft(0xffffff), yYolk: soft(0xf2b81f), yEye: soft(0xffffff), yInk: soft(0x15130f),
    ySky: new T.MeshBasicMaterial({ map: sky(), toneMapped: false }), yRim: matcap('wood', { map: M.maple.map, color: 0xe6dccb, lacquer: true, shade: [.56, .5, .46] }),
  });
}
const turf = () => { const t = texture(512, 512, (g, w) => { const r = rng(9); g.fillStyle = '#6fae45'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { g.fillStyle = ['#5f9f3a', '#7fbd50', '#69a840', '#8cc65b', '#578f35'][r() * 5 | 0]; g.globalAlpha = .5; const x = r() * w, y = r() * w; g.fillRect(x, y, 2, 4 + r() * 7); } }); t.repeat.set(1 / 40, 1 / 40); return t; };
// верх круга — день, низ — ночь: круг повернётся на пол-оборота
const sky = () => { const t = texture(1024, 1024, (g, w) => {
  const r = rng(31), c = w / 2, q = g.createLinearGradient(0, 0, 0, w), s = w / 108; [[0, '#5fb2e8'], [.24, '#93cff1'], [.36, '#d3ebf2'], [.42, '#ffe6bd'], [.46, '#ffc48e'], [.5, '#e98b86'], [.54, '#8a5a96'], [.61, '#38397c'], [.74, '#1b2156'], [1, '#0f1539']].forEach(a => q.addColorStop(...a)); g.fillStyle = q; g.fillRect(0, 0, w, w);
  const P = (x, y) => [c + x * s, c - y * s], cloud = (x, y, k) => { g.fillStyle = 'rgba(255,255,255,.92)'; for (const [a, b, d] of [[-5, 0, 3], [-1.5, 1.6, 4], [3, .6, 3.4], [6.5, -.4, 2.4]]) { g.beginPath(); g.arc(...P(x + a * k, y + b * k), d * k * s, 0, 7); g.fill(); } g.fillRect(...P(x - 5 * k, y - .2 * k), 11.5 * k * s, 2.8 * k * s); };
  let a = P(-33, 27); g.fillStyle = 'rgba(255,236,170,.5)'; g.beginPath(); g.arc(...a, 8.4 * s, 0, 7); g.fill(); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(...a, 6 * s, 0, 7); g.fill(); cloud(31, 27, 1); cloud(4, 45, .62); cloud(-44, 8, .6); cloud(41, 7, .5);
  for (let i = 0; i < 150; i++) { const x = (r() - .5) * 108, y = -11 - r() * 43, d = .16 + r() ** 3 * .5; g.globalAlpha = .5 + r() * .5; g.fillStyle = r() < .3 ? '#ffe9b8' : '#ffffff'; g.beginPath(); g.arc(...P(x, y), d * s, 0, 7); g.fill(); } g.globalAlpha = 1;
  const star = (x, y, k) => { g.fillStyle = '#fff3c4'; g.beginPath(); for (let i = 0; i < 10; i++) { const A = i / 10 * TAU + PI / 2, R = (i % 2 ? .42 : 1) * k; g.lineTo(...P(x + Math.cos(A) * R, y + Math.sin(A) * R)); } g.fill(); }; [[28, -30, 1.7], [38, -16, 1.2], [10, -46, 1.5], [44, -24, .9], [20, -39, 1], [-12, -47, 1.2], [-44, -14, 1.2]].forEach(q => star(...q));
  a = P(-32, -29); const h = g.createRadialGradient(...a, 5 * s, ...a, 15 * s); h.addColorStop(0, 'rgba(255,244,205,.5)'); h.addColorStop(1, 'rgba(255,244,205,0)'); g.fillStyle = h; g.fillRect(0, c, w, c); g.fillStyle = '#fff1c2'; g.beginPath(); g.arc(...a, 6.6 * s, 0, 7); g.fill(); g.fillStyle = 'rgba(214,186,120,.5)'; for (const [x, y, d] of [[-34, -31, 1.5], [-30, -27, 1.1], [-30.5, -32, .8], [-34.5, -26.6, .7]]) { g.beginPath(); g.arc(...P(x, y), d * s, 0, 7); g.fill(); }
}, { repeat: false }); t.center.set(.5, .5); return t; };

/* ---------- кто живёт на лужайке ---------- */
function puff(seed, rx, ry, rz, n, q, w = 40, h = 26) {      // облако: шарики по поверхности, видна только их общая оболочка
  const r = rng(seed), c = Array.from({ length: n }, (_, i) => { const y = 1 - (i + .5) * 2 / n, s = Math.sqrt(1 - y * y), a = i * 2.4 + r() * .5; return new T.Vector3(Math.cos(a) * s, y, Math.sin(a) * s).multiplyScalar(1 - q * .55); }), g = new T.SphereGeometry(1, w, h), p = g.attributes.position, d = new T.Vector3();
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); let t = .7; for (const k of c) { const b = d.dot(k), e = q * q - k.lengthSq() + b * b; if (e > 0) t = Math.max(t, b + Math.sqrt(e)); } p.setXYZ(i, d.x * t * rx, d.y * t * ry, d.z * t * rz); }
  g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j <= h; j++) { const a = j * (w + 1), b = a + w; d.fromBufferAttribute(N, a).add(new T.Vector3().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, d.x, d.y, d.z); N.setXYZ(b, d.x, d.y, d.z); } return g;
}
const egg = (a, b, c, n = Math.max(a, b, c) > 1.4 ? 18 : 12) => new T.SphereGeometry(1, n, n * .7 | 0).scale(a, b, c);
function animal(M, K, kind) {
  const dog = kind === 'dog', W = { black: 'yDark', lamb: 'yCream' }[kind] || 'yWool', F = { black: 'yEar', lamb: 'ySkin', dog: 'yFur' }[kind] || 'yFace', B = () => new Build(K), g = new T.Group(), body = new T.Group(), head = new T.Group(), all = new T.Group(), seed = { black: 5, lamb: 7, dog: 11 }[kind] || 3;
  const b = B().add(dog ? puff(seed, 5.3, 3.5, 3.3, 90, .3, 48, 30) : puff(seed, 5.5, 4.1, 4, 26, .46), W, [0, 7.3, 0]); if (dog) b.add(new T.TorusGeometry(2, .75, 10, 24), W, [4.4, 8.7, 0], [0, PI / 2, .5]).add(egg(1.2, 1.4, 1.3), F, [4.6, 8.8, 0]); else b.add(puff(seed + 1, 1.3, 1.3, 1.2, 9, .6, 16, 12), W, [-5.9, 7.9, 0]); body.add(b.done(M));
  const leg = l => { const o = B(); for (const [x, z] of l) o.add(cyl(.72, .62, 4.6, 'y', 12), F, [x, -2.2, z]).add(egg(.85, .5, .75), F, [x + .15, -4.4, z]); const q = o.done(M); q.position.y = 4.8 * K; return q; }, l1 = leg([[3, 1.8], [-3, -1.8]]), l2 = leg([[3, -1.8], [-3, 1.8]]);
  const h = B(); if (dog) { h.add(egg(2.4, 2.2, 2.1), F, [1.9, .8, 0]).add(egg(1.7, 1, 1.15), F, [4, .1, 0]).add(egg(.55, .45, .55), 'yInk', [5.6, .55, 0]); for (const s of [-1, 1]) h.add(egg(.95, 2, .55), 'yEar', [1.2, -.1, s * 2.15], [s * .18, 0, .2]); }
  else { h.add(egg(2.55, 1.95, 1.75), F, [2.2, .4, 0], [0, 0, -.38]).add(puff(seed + 2, 2, 1.55, 1.9, 12, .55, 20, 14), W, [.4, 2, 0]); for (const s of [-1, 1]) h.add(egg(.62, .42, 1.5), F, [.5, .8, s * 2.6], [s * .35, 0, 0]); }
  head.add(h.done(M)); const eyes = new T.Group(), e = B(); for (const s of [-1, 1]) dog ? e.add(egg(.42, .5, .3), 'yInk', [3.3, 1.7, s * 1.35]) : e.add(egg(.68, .72, .45), 'yEye', [2.7, 1.15, s * 1.45], [0, s * .3, 0]).add(egg(.36, .4, .22), 'yInk', [2.98, 1.1, s * 1.8], [0, s * .3, 0]); eyes.add(e.done(M)); eyes.position.y = 1.2 * K; eyes.children[0].position.y = -1.2 * K;
  const lids = B(); for (const s of [-1, 1]) lids.add(tubePath([[2.2, 1.25, s * (dog ? 1.75 : 1.72)], [2.8, .95, s * (dog ? 1.85 : 1.84)], [3.4, 1.2, s * (dog ? 1.5 : 1.55)]], .16, 8, 5), F === 'yFace' || F === 'yEar' ? 'yEye' : 'yInk'); const shut = lids.done(M); shut.visible = false; const mouth = B().add(egg(.95, .8, .75), 'yInk', [3.9, -.75, 0]).done(M); mouth.visible = false; head.add(eyes, shut, mouth);
  head.position.set(4.7 * K, 9.4 * K, 0); all.add(body, l1, l2, head); let tail = null; if (dog) { tail = B().add(tubePath([[0, 0, 0], [-1.6, 1.2, 0], [-2.6, 3, 0], [-2.4, 4.4, 0]], .5, 12, 7), F).done(M); tail.position.set(-4.8 * K, 8 * K, 0); all.add(tail); }
  g.add(all); const k = kind === 'lamb' ? .66 : 1.12; g.scale.setScalar(k); if (kind === 'lamb') head.scale.setScalar(1.28); return { kind, g, all, body, head, eyes, shut, mouth, l1, l2, tail, k };
}

/* ---------- дорожка ---------- */
const PTS = [[0, -28], [-22, -27], [-39, -17], [-46, 0], [-39, 17], [-22, 28], [0, 31], [22, 28], [39, 17], [46, 0], [39, -17], [22, -27]], CURVE = new T.CatmullRomCurve3(PTS.map(p => new T.Vector3(p[0], 0, p[1])), true, 'centripetal'), LEN = CURVE.getLength(), LUT = CURVE.getSpacedPoints(360), MID = (() => { let b = 0; LUT.forEach((p, i) => { if (p.z > 0 && Math.abs(p.x) < Math.abs(LUT[b].z > 0 ? LUT[b].x : 1e9)) b = i; }); return b / 360 * LEN; })();
const where = s => { const f = clamp(s / LEN, 0, .99999) * 360, i = f | 0, a = LUT[i], b = LUT[i + 1], k = f - i; return [mix(a.x, b.x, k), mix(a.z, b.z, k), Math.atan2(-(b.z - a.z), b.x - a.x)]; }, near = x => { let b = 0; LUT.forEach((p, i) => { if (p.z > 0 && Math.abs(p.x - x) < Math.abs((LUT[b].z > 0 ? LUT[b].x : 1e9) - x)) b = i; }); return b / 360 * LEN; };
// кто идёт: s — овца, b — чёрная, l — ягнёнок, 2 — две сразу, y — зевает, u — передумала, d — пёс в свитере. Настоящих прыжков ровно тридцать
const SHOW = 's s l s 2 s b u s s | s 2 l s d s b s 2 | s l s u s y 2 s b l'.replace(/\|/g, '').split(/\s+/), HOP = 9, BEDS = { w0: [-14, 1, 0, .25], w1: [-27.5, 1, 2, .1], black: [-41, 1, 0, -.5], lamb: [-33, 1, 10.5, .5], w2: [15, -1, .5, .1], w3: [29, -1, 1, -.2], dog: [42, -1, 0, .3] };
export const FLOCK = SHOW.reduce((n, c) => n + ({ u: 0, d: 0, 2: 2 }[c] ?? 1), 0);

export class Meadow {
  constructor(M, ay, K) {
    this.M = M; this.K = K; const g = this.g = new T.Group(), r = rng(77), B = () => new Build(K); g.position.y = -ay * K; g.visible = false; g.userData.med = this;
    const oval = (a, b, w) => { const s = new T.Shape(); for (let i = 0; i <= 120; i++) { const q = i / 120 * TAU, e = 1 + w * (Math.sin(q * 3 + 1) + .6 * Math.sin(q * 7) + .4 * Math.sin(q * 11 + 2)); i ? s.lineTo(Math.cos(q) * a * e, Math.sin(q) * b * e) : s.moveTo(Math.cos(q) * a * e, Math.sin(q) * b * e); } return s; };
    const land = B().add(ext(oval(54, 41, .012), TOP, .6), 'yGrass', [0, TOP / 2, 2], [-PI / 2, 0, 0]), p = [], blade = (x, z, h, a, w) => { const c = Math.cos(a) * w, s = Math.sin(a) * w, l = (r() - .5) * h * .9, m = (r() - .5) * h * .9; p.push(x - c, TOP - .1, z - s, x + c, TOP - .1, z + s, x + l, TOP + h, z + m); };
    const free = (x, z) => ((x / 51) ** 2 + ((z - 2) / 38) ** 2 < 1) && !(Math.abs(x) < 14 && z > -22 && z < 18) && z > -34; for (let i = 0; i < 520; i++) { const x = (r() - .5) * 112, z = 2 + (r() - .5) * 82; if (!free(x, z)) continue; const lane = Math.abs(Math.hypot(x / 46, (z - 1) / 30) - 1) < .16, h = lane ? .8 : 1.4 + r() * 2; for (let j = 0; j < 4; j++) blade(x + (r() - .5) * 1.6, z + (r() - .5) * 1.6, h * (.7 + r() * .5), r() * PI, .28); }
    for (const [x, z] of [[-10, 18.2], [-6, 18.6], [-2, 18.4], [3, 18.7], [7, 18.3], [11, 18]]) for (let j = 0; j < 7; j++) blade(x + (r() - .5) * 4, z + r(), 1.8 + r() * 1.6, (r() - .5) * 1.4, .3); const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); bg.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? .82 : i % 3 === 2 ? .57 : 0), 3)); land.add(bg, 'yBlade');
    for (let i = 0, n = 0; i < 200 && n < 20; i++) { const x = (r() - .5) * 106, z = 2 + (r() - .5) * 76; if (!free(x, z) || Math.abs(Math.hypot(x / 46, (z - 1) / 30) - 1) < .15) continue; n++; for (let j = 0; j < 6; j++) { const a = j / 6 * TAU; land.add(egg(.55, .16, .34, 7), 'yPetal', [x + Math.cos(a) * .75, TOP + 1.2, z + Math.sin(a) * .75], [0, -a, 0]); } land.add(egg(.42, .3, .42, 8), 'yYolk', [x, TOP + 1.28, z]); }
    this.land = land.done(M); g.add(this.land);
    // забор: пять штакетин под углом к дорожке, иначе с лица видно только торец
    const pick = poly([[-1.15, 0], [1.15, 0], [1.15, 6.4], [0, 7.7], [-1.15, 6.4]]); this.fence = new T.Group(); this.fence.position.set(0, TOP * K, 31 * K); this.fence.rotation.y = -.86; this.pales = [-7.2, -3.6, 0, 3.6, 7.2].map(x => { const o = B().add(ext(pick, .9, .15), 'yPlank').done(M); o.position.x = x * K; this.fence.add(o); return o; }); this.rails = B().add(brick(18, 1.1, .6), 'yPlank', [0, 2, -.7]).add(brick(18, 1.1, .6), 'yPlank', [0, 5, -.7]).done(M); this.fence.add(this.rails); g.add(this.fence);
    // небо
    const a0 = Math.asin((1 - SKY.y) / SKY.r), arch = o => { const s = new T.Shape(); s.absarc(0, SKY.y, SKY.r - o, a0, PI - a0, false); s.closePath(); return s; }, face = new T.ShapeGeometry(arch(.6), 72), P = face.attributes.position, U = face.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / SKY.r / 2 + .5, (P.getY(i) - SKY.y) / SKY.r / 2 + .5); face.scale(K, K, K); face.translate(0, 0, .9 * K);
    const hills = (y, h, q) => { const s = new T.Shape(), n = 60; for (let i = 0; i <= n; i++) { const X = Math.sqrt((SKY.r - 1.4) ** 2 - (y - SKY.y) ** 2) * (i / n * 2 - 1), Y = y + h * Math.sin(X * .11 + q) + h * .5 * Math.sin(X * .23 + q * 2); i ? s.lineTo(X, Y) : s.moveTo(X, Y); } for (let i = 0; i <= 8; i++) { const Y = mix(y - h, 1, i / 8); s.lineTo(Math.sqrt((SKY.r - 1.4) ** 2 - (Y - SKY.y) ** 2), Y); } for (let i = 8; i >= 0; i--) { const Y = mix(y - h, 1, i / 8); s.lineTo(-Math.sqrt((SKY.r - 1.4) ** 2 - (Y - SKY.y) ** 2), Y); } s.closePath(); return s; };
    this.sky = new T.Group(); this.sky.position.set(0, 0, SKY.z * K); const rimPts = Array.from({ length: 41 }, (_, i) => { const a = mix(a0, PI - a0, i / 40); return [Math.cos(a) * SKY.r, SKY.y + Math.sin(a) * SKY.r, 0]; }); this.sky.add(B().add(tubePath(rimPts, 1.3, 120, 10), 'yRim').done(M), new T.Mesh(face, M.ySky)); this.sky.add(B().add(ext(hills(15, 2.4, .4), .7, .15), 'yFar', [0, 0, 1.5]).add(ext(hills(11.5, 2, 2.6), .7, .15), 'yNear', [0, 0, 2.4]).done(M)); g.add(this.sky);
    this.who = { w0: animal(M, K, 'sheep'), w1: animal(M, K, 'sheep'), w2: animal(M, K, 'sheep'), w3: animal(M, K, 'sheep'), black: animal(M, K, 'black'), lamb: animal(M, K, 'lamb'), dog: animal(M, K, 'dog') }; this.list = Object.entries(this.who).map(([id, a]) => Object.assign(a, { id })); for (const a of this.list) g.add(a.g);
    g.traverse(o => { o.userData.noGhost = o.userData.noBox = true; }); this.reset();
  }
  reset() { Object.assign(this, { on: false, grow: 0, open: false, night: 0, dusk: 0, i: 0, next: 0, passed: 0, asleep: false, clock: 0, lastBaa: 0, tell: null, wait: 0 }); for (const a of this.list) this.home(a); this.g.visible = false; }
  home(a) { Object.assign(a, { st: 'home', s: 0, dir: 1, v: 0, lie: 0, lieTo: 0, t: 0, act: null, turn: 0, hopped: false, landed: false, x: 0, z: 0, off: 0, bed: null, phase: Math.random() * 6, jolt: 0, h: 0 }); a.g.visible = false; }
  get idle() { return this.list.every(a => a.st === 'home'); }
  start() { this.on = true; this.i = 0; this.next = .5; this.passed = 0; this.asleep = false; this.dusk = 0; }
  halt() { this.on = false; if (this.asleep) this.wake(); }
  wake() { this.on = this.asleep = false; this.dusk = 0; for (const a of this.list) if (a.st === 'bed') { a.lieTo = 0; a.st = 'go'; a.off0 = a.off; a.act = null; a.hopped = true; a.t = Math.random() * .8 + .4; a.hold = true; } }
  go(id, act, lag = 0) { const a = this.who[id]; if (!a || a.st !== 'home') return false; this.home(a); a.st = 'go'; a.act = act; a.t = lag; a.hold = lag > 0; a.g.visible = true; return true; }
  free() { return ['w0', 'w1', 'w2', 'w3'].filter(i => this.who[i].st === 'home'); }
  baa(n, v = .5, r = 1) { if (this.clock - this.lastBaa < 1.1) return; this.lastBaa = this.clock; this.b.sound(n, v * (1 - this.night * .45), r); }
  spawn() {
    const c = SHOW[this.i], f = this.free(), n = this.night; let ok = false;
    if (c === '2') { if (f.length > 1) { this.go(f[0]); ok = this.go(f[1], null, .42); } } else if (c === 'b') ok = this.go('black'); else if (c === 'l') { ok = this.go('lamb'); if (ok) this.baa('ylamb', .45); } else if (c === 'd') ok = this.go('dog', 'd'); else if (f.length) ok = this.go(f[0], c === 'u' || c === 'y' ? c : null);
    if (!ok) { this.next = .2; return; } if (c === 's' && this.i % 3 === 0) this.baa(this.i % 2 ? 'ysheep' : 'ysheep2', .5, .94 + Math.random() * .12); this.i++; this.next = (1.55 + n * 1.2) * (c === '2' ? 1.35 : c === 'u' ? 1.5 : c === 'y' ? 1.9 : 1) * (.88 + Math.random() * .24);
  }
  // палец на овце: подпрыгнет и ответит
  poke(a) { if (a.kind === 'dog') this.b.sound('hit', .2, 1.6); else this.baa(a.kind === 'lamb' ? 'ylamb' : a.kind === 'black' ? 'ysheep2' : 'ysheep', .5); a.jolt = 1; }
  pick(x, y, h) { let best = null, m = Math.max(22, 7 * this.K * h.ppu); for (const a of this.list) if (a.g.visible) { const q = h.px(a.g.position.clone().add(new T.Vector3(0, 7 * this.K, 0))), d = Math.hypot(q.x - x, q.y - y); if (d < m) { m = d; best = a; } } return best; }

  step(dt, b) {
    this.b = b; this.clock += dt; const g0 = this.grow; this.grow = clamp(this.grow + (this.open ? dt / 2.1 : -dt * 2), 0, 1); const hit = x => g0 < x && this.grow >= x; if (hit(.02)) b.sound('spaper', .45, .8); if (hit(.3)) b.sound('wood', .3, 1.2); if (hit(.66)) b.sound('hit', .25, 1.3); if (hit(.8)) b.sound('hit', .22, 1.5); if (this.grow <= 0) return;
    this.night += clamp(this.dusk - this.night, -dt * .42, dt * .16);
    if (this.on && this.grow === 1 && this.i < SHOW.length && (this.next -= dt) <= 0) this.spawn();
    if (this.on && !this.asleep && this.i >= SHOW.length && this.idle) { if (this.wait === 0) this.dusk = 1; if ((this.wait += dt) > 1) { this.wait = 0; this.asleep = true; let n = 0; for (const [id, q] of Object.entries(BEDS)) { this.go(id, null, .01 + (n++ % 4) * .75 + (n > 4 ? .3 : 0)); const a = this.who[id]; a.st = 'bed'; a.dir = q[1]; a.s = q[1] > 0 ? 0 : LEN; a.bed = { s: near(q[0]), off: q[2], yaw: q[3] }; } } }
    for (const a of this.list) if (a.st !== 'home') this.walk(a, dt);
  }
  walk(a, dt) {
    const sp = (a.kind === 'lamb' ? 46 : 42) * (1 - this.night * .36) * (this.on ? 1 : 1.7), was = a.s - MID; let want = 1; a.jolt = Math.max(0, a.jolt - dt * 2.4); a.lie += clamp(a.lieTo - a.lie, -dt * 1.4, dt * 1.1);
    if (a.hold) { if ((a.t -= dt) > 0 || a.lie > .05) want = 0; else a.hold = false; }
    if (a.st === 'bed') { const left = (a.bed.s - a.s) * a.dir; a.off = a.bed.off * ease(1 - left / 22); if (left < 6) want *= clamp(left / 6, .12, 1); if (left < .4) { want = 0; if (!a.lieTo && (a.t += dt) > .7) { a.lieTo = 1; a.t = 0; } } }
    else if (a.off) a.off *= Math.exp(-dt * 2);
    if ((a.act === 'u' || a.act === 'y') && was > -14.5 && !a.done2) { want = 0; if ((a.pt = (a.pt || 0) + dt) > (a.act === 'y' ? 2.2 : 1.1)) { a.done2 = true; if (a.act === 'u') a.turning = true; } if (a.act === 'y' && a.pt > .3 && !a.yawned) { a.yawned = true; this.lastBaa = this.clock; this.b.sound('yyawn', .5); } }
    if (a.turning) { want = 0; a.turn = Math.min(1, a.turn + dt * 1.9); if (a.turn >= 1) { a.turning = false; a.dir = -1; a.turn = 0; a.act = 'back'; } }
    if (a.act === 'd' && was > 13 && was < 30) want = .6;
    a.v += (sp * want - a.v) * (1 - Math.exp(-dt * (want ? 7 : 14))); a.s += a.v * dt * a.dir; a.phase += a.v * dt * .62; const d = a.s - MID;
    a.h = 0; if (a.act !== 'back' && a.st !== 'bed' && !(a.act === 'gone')) { if (Math.abs(d) < HOP) { a.h = 1 - (d / HOP) ** 2; if (d > 0 && !a.hopped) { a.hopped = true; if (this.on && a.kind !== 'dog') this.passed++; this.tell?.(a); } } if (!a.landed && d > HOP - a.v * .042) { a.landed = true; if (a.hopped) this.b.sound('yhop', a.kind === 'lamb' ? .35 : .5, a.kind === 'lamb' ? 1.25 : .95 + Math.random() * .1); } }
    if (a.dir > 0 ? a.s >= LEN : a.s <= 0) { this.home(a); a.done2 = a.yawned = a.turning = false; a.pt = 0; if (this.on && this.passed >= 10) this.dusk = Math.max(this.dusk, this.passed >= 20 ? .72 : .4); }
  }
  pose() {
    const g = this.grow, K = this.K; this.g.visible = g > 0; if (!g) return; const l = back(g / .42); this.land.scale.set(Math.max(.01, l), 1, Math.max(.01, l)); this.land.position.y = -TOP * K * (1 - ease(g / .2)); this.sky.rotation.x = -PI / 2 * (1 - back((g - .22) / .42)); this.sky.visible = g > .22; this.pales.forEach((o, i) => { const k = back((g - .6 - i * .04) / .16); o.scale.set(1, Math.max(.01, k), 1); o.visible = k > .02; }); const rl = ease((g - .82) / .16); this.rails.scale.x = Math.max(.01, rl); this.rails.visible = rl > .02;
    this.M.ySky.map.rotation = this.night * PI; for (const n of TINTED) { const c = this.M[n].color, z = c.day ||= c.clone(); c.setRGB(z.r * mix(1, NIGHT[0], this.night), z.g * mix(1, NIGHT[1], this.night), z.b * mix(1, NIGHT[2], this.night)); }
    for (const a of this.list) if (a.st !== 'home') {
      const [x, z, yaw] = where(a.s), run = clamp(a.v / 30, 0, 1), L = ease(a.lie), e = clamp(Math.min(a.s, LEN - a.s) / 7, 0, 1), bob = Math.abs(Math.sin(a.phase * .5)) * 1.3 * run * (a.h ? 0 : 1), d = a.s - MID; a.g.visible = true; a.g.scale.setScalar(a.k * Math.max(.05, ease(e)));
      a.g.position.set(x * K, (TOP + bob + a.h * 8.6 + Math.sin(a.jolt * PI) * 3) * K, (z + a.off) * K); a.g.rotation.y = yaw + (a.dir < 0 ? PI : 0) + a.turn * PI + (a.bed ? a.bed.yaw * L * (a.dir > 0 ? -1 : 1) : 0);
      a.all.rotation.z = a.h ? -d / HOP * .42 : Math.sin(a.phase * .5 + .6) * .05 * run; a.all.position.y = -3.7 * K * L; const w = Math.sin(a.phase * .5 + .4) * .62 * run; a.l1.rotation.z = a.h ? .75 : w; a.l2.rotation.z = a.h ? -.75 : -w; a.l1.visible = a.l2.visible = L < .75; a.l1.scale.y = a.l2.scale.y = 1 - L * .8;
      const br = L * Math.sin(this.clock * 1.5 + a.phase) * .028; a.body.scale.set(1 - br * .4, 1 + br, 1 + br); const yawn = a.act === 'y' && a.yawned && a.pt ? ease((a.pt - .3) / .5) * (1 - ease((a.pt - 1.7) / .4)) : 0, no = a.act === 'u' && a.pt > .25 && !a.turning && a.dir > 0 ? Math.sin(a.pt * 13) * .5 * (1 - ease((a.pt - .9) / .2)) : 0;
      a.head.rotation.set(0, no - L * .45 * (a.dir > 0 ? 1 : -1), yawn * .55 - L * .42 + Math.sin(a.phase * .5) * .07 * run + Math.sin(a.jolt * PI) * .4); a.head.position.y = (9.4 - L * 2.3) * K; const shut = L > .5 || yawn > .3 || (this.clock + a.phase) % 3.4 < .1; a.eyes.visible = !shut; a.shut.visible = shut; a.mouth.visible = yawn > .1; a.mouth.scale.setScalar(Math.max(.1, yawn)); if (a.tail) a.tail.rotation.set(Math.sin(this.clock * 15) * .5 * (1 - L), 0, L * .8);
    }
  }
}
