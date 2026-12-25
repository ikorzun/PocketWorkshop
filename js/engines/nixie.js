// Ламповые часы: четыре газоразрядные лампы, неоновое двоеточие, настоящее время. Миллиметры, y = 0 — стол.
// Лампа по чертежам серийных: баллон Ø21, внутри десять проволочных цифр одна за другой, спереди шестигранная сетка анода, сзади тёмный экран.
import * as T from '../../vendor/three.js';
import { Build, box, brick, click, cyl, ext, hole, inside, knurl, lathe, poly, rounded, spring, tube, tubePath, wire } from '../kit.js';
import { caps, loadCaps, matcap, texture } from '../materials.js';
if (!caps.lacquer) await loadCaps('img/matcaps-watch.webp', ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

const K = .045, Z = 1.2, KL = K * Z, PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new T.Vector3(x, y, z), B = () => new Build(K), BL = () => new Build(KL), clamp = T.MathUtils.clamp, at = (x, y, z) => [x * K, (y - 43) * K, z * K];
const HX = 80, HZ = 32, RC = 14, TOP = 32, TX = [-51.5, -21.8, 21.8, 51.5], CORNER = [[-70, 22], [70, 22], [70, -22], [-70, -22]], SW = 17.4, INLET = 44;      // полкорпуса, верх латуни, оси ламп, углы под винты и ножки, высота тумблера, ввод кабеля
const ORDER = [6, 7, 5, 8, 4, 3, 9, 2, 0, 1], DEPTH = d => 5.4 - ORDER.indexOf(d) * 1.2, MID = 22;      // так цифры стоят в стопке от нас вглубь: соседние меньше всего заслоняют друг друга

/* ---------- цифры из проволоки ---------- */
const arc = (cx, cy, rx, ry, a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const q = (a + (b - a) * i / n) * PI / 180; return [cx + Math.cos(q) * rx, cy + Math.sin(q) * ry]; });
const six = [...new T.CatmullRomCurve3([[3.6, 9.8], [.2, 7.2], [-3, 2.6], [-4.6, -2.6]].map(p => V(...p, 0))).getPoints(14).map(p => [p.x, p.y]), ...arc(0, -4.7, 4.8, 5.3, 160, 520, 40)];
const GLYPH = [
  [[...arc(0, 4, 4.8, 6, 0, 180, 20), ...arc(0, -4, 4.8, 6, 180, 360, 20), [4.8, 4]]], [[[-2.8, 7], [0, 10], [0, -10]]], [[...arc(0, 4.9, 4.7, 5.1, 168, -32, 26), [-4.8, -10], [4.9, -10]]], [[...arc(-.2, 5.2, 4.3, 4.8, 158, -88, 26), ...arc(-.2, -4.8, 5, 5.2, 88, -158, 30)]],
  [[[2.2, -10], [2.2, 10], [-5, -4.2], [5, -4.2]]], [[[4.2, 10], [-3.4, 10], ...arc(-.2, -3.9, 4.9, 6.1, 141, -155, 32)]], [six], [[[-4.8, 10], [4.8, 10], [-1.4, -10]]], [arc(0, 5.2, 4, 4.8, -90, 270, 34), arc(0, -4.8, 4.9, 5.2, 90, 450, 36)], [six.map(([x, y]) => [-x, -y])],
];
const EARS = { 4: [[2.2, 10], [2.2, -10]], 6: [[3.6, 9.8], [0, -10]], 9: [[0, 10], [-3.6, -9.8]], 1: [[0, 10], [0, -10]], 7: [[0, 10], [-1.4, -10]] };
// проволока по плоской ломаной: угол срезан пополам, концы круглые
function bend(lines, r, m = 6) {
  const p = [], n = [], idx = [];
  for (const raw of lines) {
    const l = raw.filter((q, i) => !i || Math.hypot(q[0] - raw[i - 1][0], q[1] - raw[i - 1][1]) > .02), N = l.length, ring = [];
    const dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], h = Math.hypot(x, y) || 1; return [x / h, y / h]; };
    const add = (c, t, R, s, nx = 0) => { ring.push(p.length / 3); for (let k = 0; k < m; k++) { const a = k / m * TAU, u = Math.cos(a), w = Math.sin(a); p.push(c[0] - t[1] * u * R * s, c[1] + t[0] * u * R * s, w * R); const v = V(-t[1] * u + t[0] * nx, t[0] * u + t[1] * nx, w).normalize(); n.push(v.x, v.y, v.z); } };
    for (let i = 0; i < N; i++) {
      const a = dir(l[Math.max(0, i - 1)], l[Math.max(1, i)]), b = dir(l[Math.min(i, N - 2)], l[Math.min(i + 1, N - 1)]), t = dir([0, 0], [a[0] + b[0], a[1] + b[1]]), s = Math.min(1.7, 1 / Math.max(.5, t[0] * a[0] + t[1] * a[1]));
      if (!i) for (const [q, w] of [[-1, .05], [-.7, .7]]) add([l[0][0] + b[0] * q * r, l[0][1] + b[1] * q * r], b, r * w, 1, q);
      add(l[i], t, r, s); if (i === N - 1) for (const [q, w] of [[.7, .7], [1, .05]]) add([l[i][0] + a[0] * q * r, l[i][1] + a[1] * q * r], a, r * w, 1, q);
    }
    for (let i = 1; i < ring.length; i++) for (let k = 0; k < m; k++) { const a = ring[i - 1] + k, b = ring[i - 1] + (k + 1) % m, c = ring[i] + k, d = ring[i] + (k + 1) % m; idx.push(a, b, c, b, d, c); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(idx); return g;
}
const LIT = {}; const lit = (d, r) => LIT[d + ':' + r] ||= bend(GLYPH[d], r, 8).scale(KL, KL, KL);      // светящиеся цифры общие на все лампы
// тёмная цифра с ушками: ими она надета на два керамических стержня
function digitIn(b, d, z = DEPTH(d)) { const e = EARS[d] || [[0, 10], [0, -10]]; b.add(bend(GLYPH[d], .2), 'wireN', [0, MID, z]); for (const s of [0, 1]) { const y = s ? -11.9 : 11.9; b.add(new T.TorusGeometry(.85, .17, 6, 16), 'wireN', [0, MID + y, z]).add(bend([[[0, y * .915], e[s]]], .15), 'wireN', [0, MID, z]); } return b; }

/* ---------- материалы ---------- */
const HOT = { vertexShader: `uniform float near;varying vec3 vN,vV;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;
  float f=near*smoothstep(.05,.4,(normalMatrix*vec3(0.,0.,1.)).z);vec4 q=projectionMatrix*vec4(p.xyz*(1.-f/length(p.xyz)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}` };
// раскалённый газ: середина почти белая, край оранжевый; ореол гаснет к своему краю и потому виден и на белом
const hot = (soft, o = {}) => new T.ShaderMaterial({ ...HOT, transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, near: { value: 0 } }, fragmentShader: `uniform float k;varying vec3 vN,vV;void main(){float f=abs(dot(normalize(vN),normalize(vV)));${soft ? 'gl_FragColor=vec4(1.,.36,.04,k*.6*pow(f,2.));' : 'gl_FragColor=vec4(mix(vec3(1.,.42,.05),vec3(1.,.93,.66),pow(f,1.4)),min(1.,k*1.3)*.9);'}}`, ...o });
const fades = (s, draw) => texture(s, s, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * clamp(draw(x / (w - 1) * 2 - 1, y / (h - 1) * 2 - 1), 0, 1); } g.putImageData(d, 0, 0); }, { repeat: false });
const soft = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function pcb(g, W, H) {
  const m = W / 132, X = x => (x + 66) * m, Y = z => (z + 18.5) * m; g.fillStyle = '#0d5a3e'; g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#1c7d58'; g.lineWidth = .55 * m; for (const x of TX) for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(X(x - 6 + i * 1.5), Y(12)); g.lineTo(X(x - 6 + i * 1.5), Y(8 - Math.abs(i - 4) * .8)); g.lineTo(X(x - 3 + i * .75), Y(3)); g.stroke(); }
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(X(-60), Y(-16.4 + i * 1.1)); g.lineTo(X(-14 - i), Y(-16.4 + i * 1.1)); g.lineTo(X(-10 - i), Y(-12 + i * 1.1)); g.stroke(); g.beginPath(); g.moveTo(X(60), Y(-16.4 + i * 1.1)); g.lineTo(X(14 + i), Y(-16.4 + i * 1.1)); g.lineTo(X(10 + i), Y(-12 + i * 1.1)); g.stroke(); }
  g.fillStyle = '#d9b25a'; for (const x of TX) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.arc(X(x + Math.cos(a) * 7), Y(Math.sin(a) * 7), .8 * m, 0, TAU); g.fill(); } for (const s of [-1, 1]) for (const z of [-1, 1]) { g.beginPath(); g.arc(X(s * 60), Y(z * 15), 3 * m, 0, TAU); g.fill(); }
  g.strokeStyle = g.fillStyle = '#e9efe6'; g.lineWidth = .3 * m; for (const x of TX) { g.beginPath(); g.arc(X(x), Y(0), 12.4 * m, 0, TAU); g.stroke(); } g.font = `600 ${2.1 * m}px Inter,Arial,sans-serif`; g.textAlign = 'center'; TX.forEach((x, i) => g.fillText(['H 10', 'H 1', 'M 10', 'M 1'][i], X(x), Y(-.8))); g.fillText('170 V', X(0), Y(3.4)); g.strokeRect(X(-9.5), Y(-17.5), 19 * m, 17.5 * m);
}
function plateArt(g, W) {
  const m = W / 148, X = x => (x + 74) * m, Y = z => (z + 26) * m; g.clearRect(0, 0, W, W); g.strokeStyle = g.fillStyle = 'rgba(58,38,16,.86)'; g.lineWidth = .35 * m; const r = 6 * m, x0 = X(-71.6), y0 = Y(-23.6), x1 = X(71.6), y1 = Y(23.6); g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, r); g.stroke();
  g.font = `600 ${3.1 * m}px Inter,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [s, x] of [['HOURS', -36.6], ['MINUTES', 36.6]]) { const n = s.length; [...s].forEach((c, i) => g.fillText(c, X(x + (i - (n - 1) / 2) * 4.1), Y(18.4))); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(X(x + q * (n * 2.05 + 2.5)), Y(18.3)); g.lineTo(X(x + q * 25), Y(18.3)); g.lineTo(X(x + q * 25), Y(15.6)); g.stroke(); } }
}
function guard(g, W, H) { g.clearRect(0, 0, W, H); const m = W / 24, X = x => (x + 12) * m, Y = y => (11 - y) * m; g.strokeStyle = g.fillStyle = 'rgba(52,34,14,.9)'; g.lineWidth = .3 * m; g.beginPath(); g.roundRect(X(-11), Y(9.6), 22 * m, 19.2 * m, 2.2 * m); g.stroke(); g.font = `700 ${2.5 * m}px Inter,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ON', X(0), Y(7.7)); g.fillText('OFF', X(0), Y(-7.9)); }
function hexes(g, W, H) { const s = H / 3; g.clearRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = W * .13; g.lineCap = 'round'; const l = (a, b, c, d) => { g.beginPath(); g.moveTo(a * W, b * s); g.lineTo(c * W, d * s); g.stroke(); }; l(.5, -.5, .5, .5); l(.5, .5, 0, 1); l(.5, .5, 1, 1); l(0, 1, 0, 2); l(1, 1, 1, 2); l(0, 2, .5, 2.5); l(1, 2, .5, 2.5); l(.5, 2.5, .5, 3.5); }
function braid(g, W, H) { g.fillStyle = '#7c1f1c'; g.fillRect(0, 0, W, H); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const odd = (x + y) % 2, gold = (x + y * 7) % 8 === 0 || (x - y + 8) % 8 === 3; g.fillStyle = gold ? '#d8b069' : odd ? '#8f2824' : '#6a1816'; g.beginPath(); g.ellipse((x + .5) * W / 8, (y + .5) * H / 8, W / 13, H / 24, odd ? .5 : -.5, 0, TAU); g.fill(); } }
const veil = o => new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false, ...o });      // отсвет: светится сам, у каждого своя сила
function looks(M) {
  if (M.smokeN) return; const met = (cap, o) => matcap(cap, { shade: [.56, .54, .5], ...o });
  const blob = fades(128, (x, y) => (1 - soft(0, 1, Math.hypot(x, y))) ** 1.6), hex = texture(64, 111, hexes), tie = texture(128, 128, braid), rim = texture(4, 64, (g, w, h) => { for (let y = 0; y < h; y++) { const c = Math.round(255 * (1 - soft(.9, 1, y / (h - 1)))); g.fillStyle = `rgb(${c},${c},${c})`; g.fillRect(0, y, w, 1); } }, { srgb: false, repeat: false }); hex.repeat.set(22, 12); tie.repeat.set(30, 1);
  Object.assign(M, {
    walnutN: matcap('wood', { map: M.walnut.map, lacquer: true, shade: [.5, .46, .44] }), plateN: met('brassSatin', { grain: [.14, .06, 34], tint: [1.12, 1.08, .98] }), ringN: met('gilt', { tint: [1.16, 1.1, .98], grain: [.03, .015, 30] }), steelN: met('satin', { tint: [1.25, 1.26, 1.3], grain: [.08, .04, 34], shade: [.56, .56, .6] }),
    rawwoodN: matcap('porcelain', { own: .82, map: M.walnut.map, shade: [.5, .48, .46] }), feltN: matcap('rubber', { tint: [.8, 1.9, 1.25], shade: [.7, .7, .7] }), pcbN: matcap('silicone', { own: 1, map: texture(1584, 444, pcb, { repeat: false }), shade: [.62, .62, .64] }), chipN: matcap('oxide', { tint: [.8, .8, .84], shade: [.6, .6, .62] }), bakeN: matcap('wood', { lacquer: true, color: 0x241a17, shade: [.55, .52, .5] }), creamN: matcap('porcelain', { tint: [1.02, 1, .94], shade: [.68, .67, .68] }),
    copN: met('bronze', { grain: [.2, .1, 60], tint: [1.3, 1.02, .86] }), tapeN: matcap('wood', { lacquer: true, color: 0xf2c230, shade: [.62, .58, .5] }), canN: matcap('wood', { lacquer: true, color: 0x24408f, shade: [.55, .55, .62] }), wireN: met('steel', { tint: [1.24, 1.12, 1.02], shade: [.72, .68, .66] }), shieldN: matcap('oxide', { tint: [.62, .56, .54], side: T.DoubleSide, shade: [.7, .7, .7] }),
    smokeN: matcap('ground', { glass: true, color: 0x6f6660, transparent: true, opacity: .34, depthWrite: false }), footN: matcap('ground', { glass: true, color: 0xa9b7b4, transparent: true, opacity: .5, depthWrite: false }), beadN: matcap('ground', { glass: true, color: 0x7a5a48, transparent: true, opacity: .38, depthWrite: false }),
    getN: met('polish', { transparent: true, alphaMap: rim, depthWrite: false }), getA: met('polish', { transparent: true, alphaMap: rim, depthWrite: false, opacity: 0 }), hexN: matcap('steel', { map: hex, transparent: true, depthWrite: false, tint: [.92, .9, .88], shade: [.7, .7, .7], side: T.DoubleSide }), fabricN: matcap('rubber', { own: 1, map: tie, shade: [.6, .58, .58] }),
    printN: matcap('brassSatin', { map: texture(2048, 720, plateArt, { repeat: false }), own: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), guardN: matcap('brassSatin', { map: texture(384, 352, guard, { repeat: false }), own: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    blobN: blob,
  });
}

/* ---------- корпус ---------- */
// скруглённый прямоугольник, протянутый по профилю [отступ внутрь, высота]; windows — грани, которые пропускаем: там отверстия
function sweep(profile, skip) {
  const ring = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) { for (let i = 0; i <= 8; i++) { const a = (a0 + i * 11.25) * PI / 180; ring.push([sx * (HX - RC), sz * (HZ - RC), Math.cos(a), Math.sin(a)]); } if (a0 === 0) ring.push([13, HZ - RC, 0, 1], [-13, HZ - RC, 0, 1]); }
  const p = [], uv = [], n = ring.length, pt = (r, [e, y]) => [r[0] + r[2] * (RC - e), y, r[1] + r[3] * (RC - e)];
  for (let j = 1; j < profile.length; j++) for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; if (skip?.(j) && Math.abs(a[0]) === 13 && Math.abs(b[0]) === 13) continue; const q = [pt(a, profile[j - 1]), pt(b, profile[j - 1]), pt(b, profile[j]), pt(a, profile[j])]; p.push(...q[0], ...q[2], ...q[1], ...q[0], ...q[3], ...q[2]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const c = T.toCreasedNormals(g, .5); c.userData.along = 'x'; return c;
}
const flat = (hx, hz, r, y0, y1, bev = .3, holes = []) => { const s = rounded(-hx, -hz, hx, hz, r); s.holes = holes; return ext(s, y1 - y0, bev, 12).rotateX(-PI / 2).translate(0, (y0 + y1) / 2, 0); };
const turnedIn = (g, y0) => g.translate(0, y0, 0);
function base(M) {
  const round = Array.from({ length: 7 }, (_, i) => { const a = i / 6 * PI / 2; return [5 - 5 * Math.cos(a), 27 + 5 * Math.sin(a)]; }), P = [[2.2, 5], [1, 5.3], [.3, 6], [0, 7.2], ...round, [5.7, 32], [5.7, 30], [11, 30]], IN = [[11, 30], [11, 9]];
  const b = B().add(sweep(P, j => P[j][1] === 27), 'walnutN').add(sweep(IN, () => true), 'rawwoodN').add(flat(69.4, 21.4, 3.4, 7, 10, .05), 'rawwoodN').add(flat(78, 30, 12, 4.4, 5.2, .1), 'feltN');
  const wall = (y0, y1) => { const s = new T.Shape([[-13, y0], [13, y0], [13, y1], [-13, y1]].map(q => new T.Vector2(...q))); s.holes = [hole(0, SW, 4.4)]; return new T.ShapeGeometry(s, 20); };
  b.add(wall(7.2, 27), 'walnutN', [0, 0, HZ]).add(wall(9, 30).rotateY(PI), 'rawwoodN', [0, 0, HZ - 11]); const t = new T.CylinderGeometry(4.4, 4.4, 11, 32, 1, true).rotateX(PI / 2); { const n = t.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); const x = t.index; for (let i = 0; i < x.count; i += 3) { const q = x.getX(i); x.setX(i, x.getX(i + 1)); x.setX(i + 1, q); } } b.add(t, 'rawwoodN', [0, SW, HZ - 5.5]);
  const g = rounded(-11.6, -10.2, 11.6, 10.2, 2.6); g.holes = [hole(0, 0, 4.2)]; b.add(ext(g, .9, .2, 16), 'plateN', [0, SW, HZ + .45]); const card = new T.PlaneGeometry(24, 22); b.add(card, 'guardN', [0, SW, HZ + .92]);
  for (const [x, z] of [[-60, 15], [60, 15], [60, -15], [-60, -15]]) b.add(tube(1.1, 2.7, 10, 12.4, 'y', 24, .3), 'ringN', [x, 0, z]);
  // ввод кабеля сзади: фланец на двух винтах и резьбовой хвостовик
  b.add(ext(rounded(-10, -7.5, 10, 7.5, 3), 1.2, .3, 12), 'plateN', [INLET, 18, -HZ - .6]).add(tube(3.4, 5.4, -HZ - 8, -HZ - 1, 'z', 40, .4), 'ringN', [INLET, 18, 0]).add(cyl(3.5, 3.5, .4, 'z', 24), 'dark', [INLET, 18, -HZ - 3]); for (let i = 0; i < 5; i++) b.add(new T.TorusGeometry(5.35, .28, 6, 36), 'ringN', [INLET, 18, -HZ - 2.4 - i * 1.15]); for (const s of [-1, 1]) b.add(lathe([[0, .7], [.9, .6], [1.5, 0], [0, 0]].reverse(), 'z', 20), 'ringN', [INLET + s * 7.6, 18, -HZ - 1.2], [0, PI, 0]);
  const o = b.done(M); o.userData.skin = M.walnutN; return o;
}
// тумблер: корпус внутри, резьбовая втулка сквозь дерево, снаружи рычаг-груша
function toggle(M) {
  const o = B().add(box(13, 16, 8.6, .8), 'bakeN', [0, 0, 15.6]).add(box(13.6, 16.6, .9, .3), 'steelN', [0, 0, 20.3]).add(tube(2.4, 4, 20.6, 37.4, 'z', 36, .5), 'steelN'); for (let i = 0; i < 9; i++) o.add(new T.TorusGeometry(3.95, .26, 6, 32), 'steelN', [0, 0, 27.4 + i * 1.05]); for (const y of [-5, 0, 5]) o.add(box(4, .5, 2, .1), 'ringN', [0, y, 10.9]);
  const g = o.done(M), l = B().add(new T.SphereGeometry(2.5, 28, 18), 'ringN').add(lathe([[0, 0], [1.5, 0], [1.6, 2.6], [2.4, 7.6], [3.1, 11], [3.2, 12.1], [2.6, 13.5], [1.4, 14.2], [0, 14.4]], 'z', 40), 'ringN').done(M); l.position.z = 35.4 * K; g.add(l); g.userData.lever = l; return g;
}
const nut = M => { const b = B().add(tube(4.15, 5.7, 0, .9, 'z', 48, .25), 'steelN').add(tube(4.15, 5.2, .9, 3.4, 'z', 48, .5), 'ringN'); return b.add(knurl(5.6, 1.4, 2.9, 36, 2, .45, 'z'), 'ringN').done(M); };

/* ---------- плата ---------- */
function board(M) {
  const y = 13.2, q = new T.Shape(); [[-66, -18.5], [66, -18.5], [66, 18.5], [10, 18.5], [10, 6.5], [-10, 6.5], [-10, 18.5], [-66, 18.5]].forEach(([x, z], i) => i ? q.lineTo(x, -z) : q.moveTo(x, -z)); q.holes = [[-60, 15], [60, 15], [60, -15], [-60, -15]].map(([x, z]) => hole(x, -z, 1.4));
  const g = ext(q, 1.6, .08, 10).rotateX(-PI / 2), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 66) / 132, (18.5 - p.getZ(i)) / 37);
  const b = B().add(g, 'pcbN', [0, y, 0]), dip = (x, z, l, w = 6.4, up = 0) => { b.add(box(l, 3, w, .3), 'chipN', [x, y + 3 + up, z]).add(cyl(.7, .7, .1, 'y', 14), 'dark', [x - l / 2 + 1.4, y + 4.52 + up, z]); for (let i = 0; i < Math.round(l / 2.54); i++) for (const e of [-1, 1]) b.add(brick(.9, 2.6, .35), 'steelN', [x - l / 2 + 1.5 + i * 2.5, y + 1.9 + up, z + e * (w / 2 + .3)]); };
  for (const x of TX) dip(Math.abs(x) > 40 ? x - Math.sign(x) * 5.6 : x, 14.4, 19); dip(-33.5, -14, 30, 6.4);
  const can = (x, z, r, h) => b.add(lathe([[0, 0], [r, 0], [r, .8], [r * .92, 1.3], [r, 1.8], [r, h - .5], [r - .5, h], [0, h]], 'y', 36), 'canN', [x, y + .8, z]).add(cyl(r * .78, r * .78, .15, 'y', 28), 'steelN', [x, y + .85 + h, z]); can(60.4, 0, 4.8, 6); can(32.6, -14, 3.4, 11); can(40.6, -14, 3.4, 11);
  const ohm = (x, z) => { b.add(lathe([[0, -3], [.9, -3], [1.2, -2.6], [1.2, -1.8], [.9, -1.4], [.9, 1.4], [1.2, 1.8], [1.2, 2.6], [.9, 3], [0, 3]], 'x', 18), 'creamN', [x, y + 2, z]).add(cyl(.28, .28, 9, 'x', 8), 'steelN', [x, y + 2, z]); [-1.9, -.7, .5, 1.9].forEach((q, i) => b.add(cyl(i % 3 ? .95 : 1.24, i % 3 ? .95 : 1.24, .45, 'x', 18), ['bakeN', 'chipN', 'tapeN', 'copN'][i], [x + q, y + 2, z])); }; for (const z of [-15.6, -11.8]) { ohm(51.6, z); } ohm(-57, 6);
  b.add(cyl(7, 7, 2.6, 'y', 40), 'steelN', [-58.4, y + 2.9, -5]).add(tube(6.6, 8, -.2, 2.2, 'y', 40, .3), 'chipN', [-58.4, y + 1, -5]);
  return b.done(M);
}
function trafo(M) {      // повышающий трансформатор: феррит, медь, жёлтая лента
  const b = B().add(box(17, 2.6, 14, .4), 'bakeN', [0, 15.6, -9.6]), z = -9.6, y = 21.6; { const f = rounded(-14, -2.8, 14, 2.8, 2.6); f.holes = [-1, 1].map(q => hole(q * 11.3, 0, 1)); b.add(ext(f, 1, .15, 12).rotateX(-PI / 2), 'steelN', [0, 14.55, -12.4]); } b.add(box(17, 9.6, 4.6, .5), 'chipN', [0, y, z]).add(cyl(5.9, 5.9, 8.6, 'x', 40), 'copN', [0, y, z]).add(cyl(6.05, 6.05, 2.6, 'x', 40), 'tapeN', [0, y, z]); for (const s of [-1, 1]) b.add(tube(1, 6.5, s * 4.4 - .4, s * 4.4 + .4, 'x', 40, .2), 'bakeN', [0, y, z]).add(box(3.2, 9.8, 12.4, .5), 'chipN', [s * 7, y, z]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add(cyl(.45, .45, 3, 'y', 10), 'steelN', [-5.4 + i * 3.6, 13.2, z + s * 5.4]); return b.done(M);
}
const PINS = Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * TAU + .26) * 6.6, Math.sin(i / 12 * TAU + .26) * 6.6]);
function sockets(M) { const o = new T.Group(); for (const x of TX) { const b = B().add(tube(2, 11.6, 21, 29.4, 'y', 48, .6), 'creamN').add(tube(1.6, 11.95, 21, 22.6, 'y', 48, .4), 'creamN'); for (const [a, c] of PINS) b.add(cyl(.5, .4, 8.6, 'y', 8), 'ringN', [a * Z, 17.2, c * Z]).add(cyl(1.05, 1.05, .12, 'y', 14), 'dark', [a * Z, 29.4, c * Z]); const g = b.done(M); g.position.x = x * K; o.add(g); } return o; }

/* ---------- верх, кабель, ножки ---------- */
function plate(M) {
  const b = B().add(flat(74, 26, 8, 30, 32, .3, [...TX.map(x => hole(x, 0, 13)), hole(0, 0, 3.6)]), 'plateN'); for (const x of TX) b.add(lathe([[13, 32], [14.4, 32], [14.5, 32.4], [14.2, 32.9], [14.2, 35], [13.8, 35.6], [13.3, 35.6], [13, 35.3], [13, 32]].reverse(), 'y', 64), 'ringN', [x, 0, 0]); b.add(tube(3.6, 6.8, 32, 33.1, 'y', 40, .3), 'ringN');
  const art = new T.PlaneGeometry(148, 52).rotateX(-PI / 2); for (const [x, z] of CORNER) b.add(tube(.9, 3, 26, 30.2, 'y', 20, .2), 'ringN', [x, 0, z]);
  const o = b.add(art, 'printN', [0, 32.03, 0]).done(M); const dot = B().add(cyl(.7, .7, .2, 'y', 18), 'mark', [TX[3], 35.6, 13.6]).done(M); o.add(dot); o.userData.dot = dot; return o;
}
const feet = M => { const o = new T.Group(), one = B().add(lathe([[0, 0], [4.6, 0], [6, .5], [6.8, 1.7], [6.8, 3], [6, 3.8], [5.4, 4.2], [5.4, 4.6], [3.4, 4.6], [3.4, 2.6], [0, 2.6]], 'y', 44), 'ringN').add(cyl(4.2, 4.2, .4, 'y', 28), 'feltN', [0, .1, 0]).done(M); for (const [x, z] of CORNER) { const g = one.clone(); g.position.set(x * K, 0, z * K); o.add(g); } return o; };
function cable(M) {
  const b = B().add(tube(5.6, 8.2, -HZ - 9, -HZ - 1.6, 'z', 48, .6), 'ringN').add(knurl(8.7, -HZ - 8, -HZ - 3.6, 44, 3, .6, 'z'), 'ringN').add(lathe([[0, -HZ - 20], [2.7, -HZ - 20], [3.1, -HZ - 19], [3.6, -HZ - 13], [6.4, -HZ - 11], [6.4, -HZ - 8.6], [0, -HZ - 8.6]], 'z', 40), 'bakeN'); { const c = tubePath([[0, 0, -HZ - 27.4], [0, 0, -HZ - 23], [0, 0, -HZ - 18]], 2, 6, 14), q = c.attributes.uv; for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) * .07); b.add(c, 'fabricN'); }
  const o = b.done(M), k = p => p.map(v => v * K), pts = [[0, 0, -HZ - 27], [0, -5, -HZ - 35], [-3, -14, -HZ - 42], [-14, -16, -HZ - 45], [-30, -16, -HZ - 38], [-44, -16, -HZ - 24], [-58, -14.4, -HZ - 20.5], [-69, -10.4, -HZ - 23.4], [-76, -9.7, -HZ - 26.6]].map(k), w = wire(M, 'fabricN', pts, 2 * K);
  const plug = B().add(lathe([[0, 0], [2.6, 0], [3, 1], [3.4, 6], [7.6, 9], [8, 10], [8, 22], [7.4, 23], [0, 23]], 'x', 40), 'bakeN'); for (const s of [-1, 1]) plug.add(lathe([[2.3, 23], [2.3, 40], [1.6, 41.4], [0, 41.6]], 'x', 20), 'ringN', [0, 0, s * 4.6]); const g = plug.done(M); g.children.forEach(m => { const q = m.geometry; if (!q.index) q.setIndex(Array.from({ length: q.attributes.position.count }, (_, i) => i)); m.userData.wire = true; m.position.set(-73 * K, -9.8 * K, (-HZ - 25.6) * K); m.rotation.y = PI - .42; }); const ms = [...g.children]; o.add(w, ...ms); o.userData.wires = [w, ...ms]; return o;
}

/* ---------- лампа: начало координат — верх латуни, ось лампы вверх, масштаб свой (KL) ---------- */
const pins = b => { for (const [a, c] of PINS) b.add(cyl(.42, .3, 8, 'y', 8), 'steelN', [a, -4.6, c]); return b; };
function innards(b) {      // стеклянная ножка, стойки, тёмный экран сзади и два керамических стержня под цифры
  pins(b).add(lathe([[0, -.6], [8.4, -.6], [9, .2], [9, 1.6], [6.4, 2.6], [5, 5.6], [0, 6]], 'y', 44), 'footN'); for (const [x, z] of [[-5.6, -4.6], [5.6, -4.6], [0, -7]]) b.add(cyl(.42, .42, 34, 'y', 10), 'steelN', [x, 21, z]);
  b.add(new T.CylinderGeometry(9, 9, 30.4, 40, 1, true, PI / 2, PI), 'shieldN', [0, MID, 0]); for (const y of [7.2, 36.8]) b.add(lathe([[0, -.4], [8.95, -.4], [9.2, -.2], [9.2, .2], [8.95, .4], [0, .4]], 'y', 48), 'creamN', [0, y, 0]);
  for (const s of [-1, 1]) b.add(cyl(.62, .62, 14.2, 'z', 14), 'creamN', [0, MID + s * 11.9, -.6]); return b;
}
const cage = b => { b.add(new T.CylinderGeometry(9.3, 9.3, 28.6, 48, 1, true, -PI / 2, PI), 'hexN', [0, MID, 0]); for (const s of [-1, 1]) { b.add(box(1.5, 30.2, .5, .15), 'steelN', [s * 9.15, MID, .1]).add(new T.TorusGeometry(9.3, .28, 6, 40, PI).rotateX(PI / 2), 'steelN', [0, MID + s * 14.5, 0]); } return b; };
const curve = (p, n) => new T.CatmullRomCurve3(p.map(q => V(...q, 0))).getPoints(n).map(q => [q.x, q.y]), DOME = q => curve([[10.5 - q, 37], [10.4 - q, 39.6], [9.7 - q, 42.6], [8.2 - q, 45], [5.8 - q * .8, 46.7 - q], [3.3 - q * .6, 47.4 - q], [1.9, 47.8 - q]], 18);
const BULB = [[8.2, -1], [9.4, -.7], [10.2, 0], [10.5, 1.4], [10.5, 3], ...DOME(0)];
const shell = tip => lathe([...BULB, ...(tip ? curve([[1.4, 48.4], [1.1, 49.5], [1.35, 50.7], [.95, 51.8], [.02, 52.2]], 10) : [])], 'y', 64);
const mirror = () => { const g = new T.LatheGeometry([...DOME(.5), [0, 47.3]].map(q => new T.Vector2(...q)), 56); return g; };
const TICK = [0, 4.2, 10.6];
// свет лампы: горящая цифра и гаснущая рядом с ней, отсвет на экране и облако вокруг баллона
function light(M) {
  const o = new T.Group(); o.userData.noBox = true; const add = (m, order) => { m.renderOrder = order; m.userData.noGhost = true; m.visible = false; o.add(m); return m; }, slots = [0, 1].map(() => ({ d: -1, k: 0, halo: add(new T.Mesh(lit(8, 2.5), hot(true)), 3), core: add(new T.Mesh(lit(8, .66), hot(false)), 6) }));
  const back = add(new T.Mesh(new T.PlaneGeometry(17 * KL, 31 * KL), veil({ map: M.blobN, blending: T.AdditiveBlending, color: 0xff5a14 })), 1); back.position.set(0, MID * KL, -6.6 * KL); const air = new T.Sprite(new T.SpriteMaterial({ map: M.blobN, color: 0xff8a3a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); air.scale.set(58 * KL, 74 * KL, 1); air.position.set(0, MID * KL, 0); add(air, 9); air.onBeforeRender = (r, sc, cam) => { const e = air.matrixWorld.elements, c = cam.matrixWorld.elements, d = V(c[12] - e[12], c[13] - e[13], c[14] - e[14]).normalize(); d.setLength((12 + 32 * Math.max(0, d.y)) / Math.max(.4, Math.sqrt(1 - d.y * d.y)) * KL); e[12] -= d.x; e[13] -= d.y; e[14] -= d.z; };      // облако света всегда за лампой: внутри темно, а вокруг баллона на белом виден ореол
  o.userData.light = { slots, back, air }; return o;
}
function lamp(M, mark) { const b = innards(BL()); for (const d of ORDER) digitIn(b, d); cage(b).add(mirror(), 'getN').add(shell(true), 'smokeN'); const o = b.done(M); if (mark) { const dot = BL().add(cyl(.62, .62, .3, 'z', 18), 'mark', TICK).done(M); o.add(dot); o.userData.dot = dot; } const l = light(M); o.add(l); o.userData.light = l.userData.light; order(o, M); return o; }
const order = (o, M) => o.traverse(m => { if (m.material === M.hexN) m.renderOrder = 5; if (m.material === M.getN || m.material === M.getA) m.renderOrder = 7; if (m.material === M.smokeN || m.material === M.beadN) m.renderOrder = 8; });
function stem(M) { const o = innards(BL()).done(M), l = light(M); o.add(l); o.userData.light = l.userData.light; return o; }
function envelope(M) {      // баллон первой лампы: сверху ещё открытая трубка, её запаивают огнём
  const o = BL().add(mirror(), 'getA').add(shell(false), 'smokeN').done(M), open = BL().add(lathe([[1.9, 0], [1.7, 1.2], [1.6, 9.6], [1.75, 10]], 'y', 28), 'smokeN').add(new T.TorusGeometry(1.7, .16, 8, 28).rotateX(PI / 2), 'smokeN', [0, 10, 0]).done(M), tip = BL().add(lathe([[1.9, 0], [1.3, .7], [1.1, 1.7], [1.35, 2.9], [.95, 4], [0, 4.4]], 'y', 28), 'smokeN').done(M);
  open.position.y = tip.position.y = 47.8 * KL; tip.visible = false; tip.traverse(m => { m.userData.noGhost = true; }); const h = new T.Sprite(new T.SpriteMaterial({ map: M.blobN, color: 0xff7a1e, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); h.scale.set(15 * KL, 15 * KL, 1); h.position.y = 50 * KL; const f = new T.Group(); f.userData.noBox = true; f.add(h); o.add(open, tip, f); Object.assign(o.userData, { open, tip, heat: h }); order(o, M); return o;
}
// двоеточие: латунный столбик с двумя неоновыми бусинами
const DOTS = [15.2, 28.8];
function colon(M) {
  const b = BL().add(lathe([[0, 1.2], [5.2, 1.2], [5.6, 1.7], [5.6, 4.2], [5, 4.8], [2.6, 5.4], [2.2, 7], [2.2, 9.4], [3.6, 10.4], [3.6, 11.2], [0, 11.2]], 'y', 44), 'ringN').add(knurl(5.95, 1.9, 4, 36, 2, .4, 'y'), 'ringN').add(cyl(2.7, 2.7, 9, 'y', 24), 'ringN', [0, -3.2, 0]).add(cyl(.5, .5, 26, 'y', 12), 'steelN', [0, 22, 0]);
  b.add(lathe([[0, 19.2], [3.4, 19.2], [3.6, 19.8], [2.6, 21], [2.6, 23], [3.6, 24.2], [3.4, 24.8], [0, 24.8]], 'y', 36), 'ringN').add(lathe([[0, 32.8], [3.4, 32.8], [3.6, 33.4], [2.4, 34.8], [1.4, 36.4], [1.5, 37.4], [.9, 38.4], [0, 38.7]], 'y', 36), 'ringN'); for (const y of DOTS) b.add(new T.SphereGeometry(1.9, 24, 16), 'wireN', [0, y, 0]).add(new T.SphereGeometry(4.9, 36, 24), 'beadN', [0, y, 0]);
  const o = b.done(M), g = new T.Group(); g.userData.noBox = true; o.userData.dots = DOTS.map(y => [2.3, 3.9].map((r, i) => { const m = new T.Mesh(new T.SphereGeometry(r * KL, 24, 16), hot(!!i)); m.position.y = y * KL; m.renderOrder = 4 - i; m.visible = false; m.userData.noGhost = true; g.add(m); return m; })); o.add(g); order(o, M); return o;
}
const STACK = { digitsA: ORDER.slice(5), digitsB: ORDER.slice(0, 5) };
const MAKE = {
  base, switch: toggle, nut, board, trafo, sockets, cable, plate, feet, stem, colon, glass: envelope,
  digitsA: M => { const o = new T.Group(); for (const d of [...STACK.digitsA].reverse()) o.add(digitIn(BL(), d).done(M)); return o; }, digitsB: M => { const b = BL(); for (const d of STACK.digitsB) digitIn(b, d); return b.done(M); },
  mesh: M => { const o = cage(BL()).done(M); order(o, M); return inside(o); }, tubeB: M => lamp(M), tubeC: M => inside(lamp(M)), tubeD: M => lamp(M, true),
};
const tubeAt = i => at(TX[i], TOP, 0), HOME = { base: at(0, 0, 0), switch: at(0, SW, 0), nut: at(0, SW, HZ + .9), board: at(0, 0, 0), trafo: at(0, 0, 0), sockets: at(0, 0, 0), cable: at(INLET, 18, 0), plate: at(0, 0, 0), feet: at(0, 0, 0), stem: tubeAt(0), digitsA: tubeAt(0), digitsB: tubeAt(0), mesh: tubeAt(0), glass: tubeAt(0), tubeB: tubeAt(1), tubeC: tubeAt(2), tubeD: tubeAt(3), colon: at(0, TOP, 0) };
let FLAT = [], SPILL;      // отсветы на латуни, дереве и столе: неподвижная группа, деталями не считаются
function frame(M) {
  FLAT = ['wireN', 'hexN', 'smokeN', 'footN', 'beadN', 'printN', 'guardN', 'dark', 'steelN', 'feltN', 'rawwoodN', 'getN', 'getA', 'creamN', 'mark', 'tapeN', 'copN'].map(k => M[k]);      // тени от стекла, сетки и мелочи не нужны
  const o = new T.Group(), q = (w, h, x, y, z, flatly, op, c) => { const g = new T.PlaneGeometry(w * K, h * K); if (flatly) g.rotateX(-PI / 2); const m = new T.Mesh(g, veil({ map: M.blobN, color: c, polygonOffset: true, polygonOffsetFactor: -4 })); m.position.set(...at(x, y, z)); m.renderOrder = 2; m.visible = false; m.userData.op = op; o.add(m); return m; };
  SPILL = [TX.map(x => q(40, 46, x, 32.12, 5, true, .8, 0xff7a22)), [q(190, 26, 0, 25, HZ + .08, false, .4, 0xff7a22), q(330, 150, 0, .15, HZ + 6, true, .2, 0xff9a50)]]; return o;
}

/* ---------- уровень ---------- */
const v = (az, el, r, x, y, z = 0, h) => ({ az, el, r, ...(h && { h }), t: at(x, y, z) }), side = v(-24, 26, 4.1, 0, 22), first = (r = 1.7, el = 12, y = 42, h = 1.2) => v(-20, el, r, TX[0], y, 0, h), under = v(-18, -54, 4.2, 0, 16);
const LEVEL = {
  overview: v(-22, 13, 4.1, 0, 40), title: v(-22, 13, 4.1, 0, 40), play: v(-12, 11, 4.1, 0, 40), idle: 'It shows the time right now', driver: 'driver', flips: [3],
  trays: [['switch', 'base', 'nut'], ['trafo', 'board', 'sockets'], ['plate', 'cable', 'feet'], ['digitsA', 'stem', 'digitsB'], ['glass', 'mesh'], ['tubeC', 'colon', 'tubeB', 'tubeD']],
  order: ['base', 'switch', 'nut', 'board', 'trafo', 'sockets', 'cable', 'plate', 'feet', 'stem', 'digitsA', 'digitsB', 'mesh', 'glass', 'tubeB', 'tubeC', 'tubeD', 'colon'],
  parts: {
    base: { name: 'Walnut base', task: 'Place the walnut base', tip: 'Drag it onto the blue outline', first: 'walnut base', snd: 'woodbase', take: 'wood', heavy: 1, needs: [], ins: [0, 2.2, 0], show: [.35, -.4, 0], view: side },
    switch: { name: 'Toggle switch', task: 'Push the switch through the wood', tip: 'From inside, handle first', first: 'toggle switch', snd: 'eplug', needs: ['base'], ins: [0, 1.6, -1.33], via: [[0, 1.5, -1.33], [0, 0, -1.33]], show: [.2, -.7, 0], view: v(-30, 42, 3, 0, 20, 4) },
    nut: { name: 'Switch nut', task: 'Slip the nut over the handle', first: 'switch nut', snd: 'ring', take: 'brass', needs: ['switch'], ins: [0, 0, 1.9], show: [.3, -.6, 0], view: v(-26, 12, 1.8, 2, SW, 34), twist: { d: [0, 0, 1], travel: .28, turns: 5, time: 2.8, task: 'Screw the nut on by hand' } },
    board: { name: 'Circuit board', task: 'Lower the circuit board in', tip: 'Its chips pick which digit will glow', first: 'circuit board', snd: 'estep', needs: ['nut'], ins: [0, 2, 0], show: [.9, -.3, 0], view: v(-18, 46, 3.9, 0, 16), bolts: [[-60, 15], [60, 15], [60, -15], [-60, -15]].map(([x, z]) => ({ p: at(x, 14, z), d: [0, 1, 0], look: 'slim', s: .6 })) },
    trafo: { name: 'Transformer', task: 'Fit the transformer', tip: 'It turns wall power into 170 volts', first: 'transformer', snd: 'eplug', needs: ['board'], ins: [0, 1.7, 0], show: [.5, -.5, 0], view: v(-22, 44, 2.2, 0, 20, -5), rock: { axis: [1, 0, 0], d: [0, 1, 0], a: .1, travel: .16, n: 6, tick: 'rail', snd: 'eplug', task: 'Rock its pins into the board' }, bolts: [-1, 1].map(q => ({ p: at(q * 11.3, 15.1, -12.4), d: [0, 1, 0], look: 'slim', s: .45, len: .7 })) },
    sockets: { name: 'Tube sockets', task: 'Set out the four sockets', tip: 'One for each glowing digit', first: 'sockets', snd: 'estep', take: 'glass', needs: ['trafo'], ins: [0, 1.6, 0], show: [.6, -.3, 0], view: v(-18, 40, 3.7, 0, 24), ...pile(25, 4, .2), press: { points: TX.map(x => ({ p: at(x, 30, 0), d: [0, 1, 0] })), task: 'Click each socket down', time: .5, snd: 'eplug', move: (o, k) => lift4(o, k, .2) } },
    cable: { name: 'Power cable', task: 'Plug in the power cable', first: 'power cable', snd: 'eplug', take: 'brass', needs: ['base'], ins: [0, 0, -1.9], show: [.3, 2.4, 0], view: v(156, 18, 2.4, INLET - 8, 18, -30), twist: { d: [0, 0, -1], travel: .24, turns: 5, time: 2.6, task: 'Tighten the brass collar' } },
    plate: { name: 'Brass top', task: 'Lay the brass top on', tip: 'Four windows for four tubes', first: 'brass top', snd: 'steel', take: 'brass', heavy: 1, needs: ['sockets'], ins: [0, 1.8, 0], slow: 1, show: [.9, -.3, 0], view: v(-20, 34, 4.1, 0, 26), bolts: CORNER.map(([x, z]) => ({ p: at(x, 5.2, z), d: [0, -1, 0], look: 'slot', s: .6, len: 1.9, view: under })) },
    feet: { name: 'Brass feet', task: 'Set the four feet', tip: 'They hide the screws', first: 'brass feet', snd: 'ring', take: 'brass', needs: ['plate'], ins: [0, -1.6, 0], show: [.5, -.4, 0], view: under, ...pile(16, 2), tap: { points: CORNER.map(([x, z]) => at(x, .2, z)), d: [0, -1, 0], travel: .16, hits: 2, s: .7, snd: 'hit', end: 'woodbase', task: 'Tap the feet in' } },
    stem: { name: 'Glass foot', task: 'Start the first tube', tip: 'Twelve pins under a dark screen', first: 'glass foot', snd: 'glass', take: 'glass', needs: ['plate'], ins: [0, 1.9, 0], rail: 1.9, show: [.25, -.4, 0], view: first(2, 20, 44), rock: { axis: [1, 0, 0], d: [0, 1, 0], a: .07, travel: .2, n: 6, tick: 'glass', snd: 'nseat', task: 'Rock the pins into the socket' } },
    digitsA: { name: 'Back digits', task: 'Slide on 1, 0, 2, 9 and 3', tip: 'Each digit is one bent wire', first: 'back digits', snd: 'ltick', take: 'thin', needs: ['stem'], ins: [0, 0, 1.6], slow: 1, show: [.04, -.3, 0], view: first(1.7), each: o => o.children.map((g, i) => ({ o: g, d: [0, 0, 1], len: 1 + i * .22 })), detents: { at: [.3, .5, .68, .84], snd: 'ltick' } },
    digitsB: { name: 'Front digits', task: 'Slide on 4, 8, 5, 7 and 6', tip: 'Not in order, so less gets hidden', first: 'front digits', snd: 'ltick', take: 'thin', needs: ['digitsA'], ins: [0, 0, 1.5], show: [.04, -.3, 0], view: first(1.7), rock: { axis: [0, 1, 0], d: [0, 0, 1], a: .16, travel: .22, n: 6, tick: 'thin', snd: 'ltick', task: 'Wiggle them along the rods' } },
    mesh: { name: 'Honeycomb mesh', task: 'Close it with the mesh', tip: 'So fine that you look through it', first: 'mesh', snd: 'thin', take: 'thin', needs: ['digitsB'], ins: [0, 0, 1.5], show: [.15, -.6, 0], view: first(1.6), ...click([0, 0, .13], { points: [-1, 1].map(q => ({ p: at(TX[0] + q * 9.2 * Z, TOP + MID * Z, .8), d: [q * .5, 0, .87] })), task: 'Snap both edges on', time: .3, snd: 'wbezel' }) },
    glass: { name: 'Glass bulb', task: 'Lower the glass over it', tip: 'Slowly, it just clears the mesh', first: 'glass bulb', snd: 'glass', take: 'glass', needs: ['mesh'], ins: [0, 2.35, 0], rail: 2.35, slow: 1, show: [.2, -.4, 0], view: first(2.5, 12, 70, 1.3) },
    tubeB: { name: 'Second tube', task: 'Fit the second tube', first: 'second tube', snd: 'glass', take: 'glass', needs: ['glass'], ins: [0, 2.4, 0], rail: 2.4, show: [.2, -.4, 0], view: v(-20, 18, 2.9, -18, 58), rock: { axis: [0, 0, 1], d: [0, 1, 0], a: .06, travel: .2, n: 6, tick: 'glass', snd: 'nseat', task: 'Rock it into the socket' } },
    tubeC: { name: 'Third tube', task: 'Fit the third tube', first: 'third tube', snd: 'glass', take: 'glass', needs: ['tubeB'], ins: [0, 2.4, 0], rail: 2.4, show: [.2, -.4, 0], view: v(-16, 20, 2.9, 14, 58), ...click([0, .22, 0], { points: [{ p: at(TX[2], TOP + 51 * Z, 0), d: [0, 1, 0] }], task: 'Press it straight down', time: 1, snd: 'nseat' }) },
    tubeD: { name: 'Fourth tube', task: 'Fit the fourth tube', first: 'fourth tube', snd: 'nseat', take: 'glass', needs: ['tubeC'], ins: [0, 2.4, 0], rail: 2.4, show: [.2, -.4, 0], view: v(-14, 24, 2.7, 34, 54), align: { key: 'off', axis: [0, 1, 0], hub: at(TX[3], TOP + 24, 0), off: 1.9, win: .08, teeth: 24, reach: 1.5, guide: [0, .5, .8], marks: [['tubeD', TICK.map(q => q * KL)], ['plate', at(TX[3], 35.8, 13.6).map((q, i) => q - HOME.plate[i])]], tick: 'ltick', snd: 'nseat', task: 'Turn the digits to the front', tip: 'Match the two dots', view: v(-10, 34, 1.7, 45, 46, 0, 1.4) } },
    colon: { name: 'Neon colon', task: 'Stand the colon in the middle', tip: 'Two tiny neon lamps on a post', first: 'neon colon', snd: 'ring', take: 'glass', needs: ['plate'], ins: [0, 2, 0], rail: 2, show: [.3, -.3, 0], view: v(-18, 16, 2, 0, 48, 0, 1.2), twist: { d: [0, 1, 0], travel: .26, turns: 6, time: 3, task: 'Screw the post into the brass' } },
  },
  unpack: s => s.bare(), service: [{ tool: 'match', time: 3, task: 'Seal the first tube', tip: 'Hold the flame until the glass melts shut', view: first(1.5, 10, 76, .85), points: [{ p: at(TX[0], TOP + 56 * Z, 0), d: [0, 1, 0] }], on: (s, P, k) => { s.melt = k; }, then: (s, tween, say) => { s.melt = 1; say('The last air burns away', 'A silver mirror is left'); s.b.sound('nglow', .8, 1.25); return tween(1.25, k => { s.mirror = clamp((k - .25) / .6, 0, 1); s.flare = Math.sin(Math.min(1, k * 1.25) * PI); }); } }],
  won: ['It glows!', 'Right on time'], wonTitle: 'Right on time', wonWait: 4,
  start: { touch: true, task: 'Flip the switch', tip: '170 volts wake the neon', hub: at(0, SW, 46), r: 1, view: v(-14, 11, 4.1, 0, 38) },
};
function lift4(o, k, h) { o.children.forEach((g, i) => { g.position.y = h * (1 - k[i]); }); }
// четыре одинаковые мелочи: в лотке лежат тесно, в руке расходятся по своим местам. Первый вызов — при сборке силуэта, он снимается с мест
function heap(o, k) { const u = o.userData, d = u.d; if (!u.far) return; u.heap = k; o.children.forEach((g, i) => { const [x, z] = u.far[i]; g.position.x = T.MathUtils.lerp(x, (i % u.row - (u.row - 1) / 2) * d * K, k); g.position.z = T.MathUtils.lerp(z, (u.row > 2 ? 0 : Math.floor(i / 2) - .5) * d * K, k); }); }
function pile(d, row, h = 0) { return { fit: o => { lift4(o, [0, 0, 0, 0], h); if (o.userData.far) heap(o, 1); else Object.assign(o.userData, { d, row, far: o.children.map(g => [g.position.x, g.position.z]), heap: 0 }); }, fitted: o => { lift4(o, [1, 1, 1, 1], h); heap(o, 0); } }; }

/* ---------- работа ---------- */
const MODES = ['Time', 'Date', 'Seconds'], two = n => [Math.floor(n / 10), n % 10], noise = x => { x = Math.sin(x * 127.1) * 43758.5453; return x - Math.floor(x); }, LAG = .34, ROLL = .085, CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;      // кто просил меньше движения, тому без мигания
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.bright = 1; this.h24 = true; this.fake = null; this.reset(); }
  // на заставке собранные часы горят молча; разборка их гасит, и первая лампа снова не запаяна
  reset() { Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, off: 0, on: true, since: 99, lever: 1, warm: [1, 1, 1, 1], tube: this.want(0).map(d => ({ d, k: 1, was: -1, kw: 0 })), wash: [null, null, null, null], dots: [1, 1], mode: 0, melt: 1, mirror: 1, flare: 0, demo: true, dim: false, tapped: 0, seen: 0, msg: null, clock: 0 }); }
  bare() { Object.assign(this, { on: false, lever: -1, warm: [0, 0, 0, 0], dots: [0, 0], melt: 0, mirror: 0, demo: false }); }
  stop() { this.running = false; this.on = false; this.dim = true; }
  run() { Object.assign(this, { ready: true, running: true }); }
  enter() { this.demo = this.dim = false; if (!this.on) { this.on = true; this.since = 99; } this.running = true; this.melt = this.mirror = 1; }
  kick() { if (!this.on) this.flip(); } progress() { return this.on ? 1 : 0; } hand(d) { return d; }
  aim() { return at(0, SW + (this.on ? 6 : -6), HZ + 15); }
  flip() { this.melt = this.mirror = 1; this.on = !this.on; this.dim = false; this.since = 0; this.demo = false; this.wash.fill(null); this.b.sound('nswitch', 1, this.on ? 1 : .9); this.b.buzz(24); }
  next() { this.mode = (this.mode + 1) % 3; if (this.mode === 2) this.seen = 1; this.b.sound('ntick', .5); }
  cycle(i) { if (!this.on || this.wash[i]) return; this.tapped++; this.wash[i] = { n: 0, t: 0 }; }
  want(mode = this.mode) {      // что показать: -1 — лампа не горит
    if (this.fake) return this.fake; const d = new Date(), h = d.getHours(), a = this.h24 ? h : h % 12 || 12; if (mode === 1) return [...two(d.getDate()), ...two(d.getMonth() + 1)]; if (mode === 2) return [...two(d.getMinutes()), ...two(d.getSeconds())]; const q = two(a); if (!this.h24 && !q[0]) q[0] = -1; return [...q, ...two(d.getMinutes())];
  }
  touch(x, y, palm) {
    const c = palm.px(V(...this.aim())); if (Math.hypot(c.x - x, c.y - y) < Math.max(40, 13 * K * palm.ppu)) { if (this.running || !this.on) this.flip(); return { move() {}, up() {} }; }      // пока лампы разгораются, второй щелчок их не гасит
    if (!this.running || !this.on) return null; for (let i = 0; i < 4; i++) { const q = palm.px(V(...at(TX[i], TOP + MID * Z, 0))); if (Math.abs(q.x - x) < 14.8 * K * palm.ppu && Math.abs(q.y - y) < 32 * K * palm.ppu) return { orbit: true, move() {}, up: m => { if (!m) { palm.buzz(8); this.cycle(i); } } }; } return null;
  }
  key(k, down, again) { if (!down || again || !this.running) return false; if (k === 's' || k === 'S') { this.flip(); return true; } if (k >= '1' && k <= '4') { this.cycle(k - 1); return true; } return false; }
  teach() { this.msg = { t: 'Tap a tube to run through its digits', left: 6 }; }
  read() { const d = new Date(), q = this.want(), s = q.map(x => x < 0 ? '' : x).join(''), n = s.length - 2; return [['Showing', MODES[this.mode]], ['Reads', !this.on ? 'dark' : this.mode === 1 ? `${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}` : `${s.slice(0, n)}:${s.slice(n)}`], ['Supply', this.on ? '170 V' : '0 V']]; }
  lesson() {
    if (this.msg) return this.msg.t; if (!this.on) return 'Flip the switch on the front'; if (this.wash.some(Boolean)) return 'Ten wire digits stand one behind another'; if (!this.tapped) return 'Tap a tube to run through its digits'; if (!this.seen) return this.mode ? 'Press Date to see the seconds jump' : 'Press Time to change what it shows';
    return this.mode === 2 ? 'Each digit glows at its own depth' : 'Real clocks run all digits to keep them clean';
  }
  step(dt) {
    this.clock += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; const b = this.b, loud = !this.demo, want = this.want(), t0 = this.since; if (this.on) this.since += dt; let busy = false, ticked = false;
    for (let i = 0; i < 4; i++) {
      const t = this.since - i * LAG, was = t0 - i * LAG, s = this.tube[i], w = this.wash[i]; let d = want[i], level = 0;
      if (this.on) { level = t < 0 ? 0 : t < .42 && !CALM ? noise(Math.floor(t * 26) + i * 17) > .45 ? 1 : .12 : 1; if (loud && t > 0 && was <= 0) b.sound('nglow', .62, .94 + i * .05); const r = t - .3, n = Math.floor(r / ROLL); if (r < 0) d = 0; else if (n < 10) d = n; if (n < 12) busy = true; if (n >= 0 && n < 10 && n !== Math.floor((was - .3) / ROLL) && loud) b.sound('ntick', .16, .9 + n * .03); }
      if (w) { w.t += dt; const n = Math.floor(w.t / .13); if (n > 10) this.wash[i] = null; else { d = n < 10 ? ORDER[n] : d; if (n !== w.n - 1) { w.n = n + 1; if (loud) b.sound('ntick', .4, .85 + n * .035); } } }
      this.warm[i] += (level - this.warm[i]) * (1 - Math.exp(-dt * (level > this.warm[i] ? 45 : 16)));
      if (d !== s.d) { s.was = s.d; s.kw = s.k; s.d = d; s.k = 0; if (this.on && !busy && !w && loud && !ticked && this.since > 3) { ticked = true; b.sound('ntick', this.mode === 2 ? .22 : .4); } } s.k += ((d >= 0 ? 1 : 0) - s.k) * (1 - Math.exp(-dt * 15)); s.kw *= Math.exp(-dt * 11);
    }
    const beat = this.mode === 1 ? [1, 0] : Date.now() % 1000 < 520 || this.fake ? [1, 1] : [.16, .16], live = this.on && this.since > LAG * 4 + .5; for (let j = 0; j < 2; j++) this.dots[j] += ((live ? beat[j] : 0) - this.dots[j]) * (1 - Math.exp(-dt * 16));
    this.lever += ((this.on ? 1 : -1) - this.lever) * (1 - Math.exp(-dt * 26)); b.loop('nhum', loud && this.on ? .13 * this.bright : 0, 1);
    if (this.on && this.ready && !this.running && this.since > LAG * 3 + .3 + ROLL * 10 + .5) { this.running = true; b.started(); }
  }
  pose(dt = 0) {
    const o = this.p, there = id => o[id].placed && !o[id].loose, shut = o.tubeD.placed && o.colon.placed && !o.base.obj.userData.skin.transparent;
    for (const id of ['board', 'trafo']) o[id].obj.visible = !shut; for (const id of ['board', 'trafo', 'plate']) for (const q of o[id].bolts) q.visible = !shut;      // в закрытом корпусе начинки не видно, пока он не просвечен
    if (!this.lit) { this.lit = 1; for (const q of Object.values(o)) q.obj.traverse(m => { if (m.isMesh && FLAT.includes(m.material)) m.castShadow = false; }); } if (this.dim) this.warm = this.warm.map(x => x * Math.exp(-dt * 9));
    for (const id of ['feet', 'sockets']) { const g = o[id].obj, h = g.userData.heap; if (h && o.base.placed && g.parent === o.base.obj.parent) heap(g, h < .004 ? 0 : h * Math.exp(-dt * 16)); } o.switch.obj.userData.lever.rotation.x = there('nut') ? -this.lever * .4 : 0; if (there('tubeD')) o.tubeD.obj.rotation.y = this.off; o.plate.obj.userData.dot.visible = o.tubeD.obj.userData.dot.visible = !there('tubeD') || Math.abs(this.off) > .12;      // метки нужны, пока лампу поворачивают
    const g = o.glass.obj.userData, m = this.melt; g.open.visible = m < .97; g.tip.visible = m > .8; g.open.scale.set(1 - m * .35, 1 - m * .62, 1 - m * .35); const hot = clamp(m * 3, 0, 1) * (m < 1 ? 1 : 0); g.heat.material.opacity = Math.max(hot * .85, this.flare); g.heat.position.y = (this.flare > .02 ? 45 : 50) * KL; g.heat.scale.setScalar((15 + this.flare * 22) * KL); g.mirror ||= o.glass.obj.children.find(x => x.material?.alphaMap); g.mirror.material.opacity = this.mirror;
    const lamps = [o.stem.obj, o.tubeB.obj, o.tubeC.obj.userData.in, o.tubeD.obj]; let sum = 0;
    lamps.forEach((l, i) => {
      const { slots, back, air } = l.userData.light, s = this.tube[i], power = this.warm[i] * this.bright * (1 + (noise(Math.floor(this.clock * 24) + i * 9) - .5) * .05); let all = 0;
      [[s.d, s.k], [s.was, s.kw]].forEach(([d, k], j) => { const q = slots[j], e = d < 0 ? 0 : k * power, on = e > .012; all = Math.max(all, e); q.core.visible = q.halo.visible = on; if (!on) return; if (q.d !== d) { q.d = d; q.core.geometry = lit(d, .66); q.halo.geometry = lit(d, 2.5); q.core.position.set(0, MID * KL, DEPTH(d) * KL); q.halo.position.copy(q.core.position); q.core.material.uniforms.near.value = q.halo.material.uniforms.near.value = (6.4 - DEPTH(d)) * KL; } q.core.material.uniforms.k.value = Math.min(1, e); q.halo.material.uniforms.k.value = e; });
      const on = all > .012; back.visible = air.visible = SPILL[0][i].visible = on; back.material.opacity = all * .6; air.material.opacity = all * .8; SPILL[0][i].material.opacity = all * SPILL[0][i].userData.op; sum += all / 4;
    });
    for (const q of SPILL[1]) { q.visible = sum > .01; q.material.opacity = sum * q.userData.op; } o.colon.obj.userData.dots.forEach((pair, j) => pair.forEach(q => { const k = this.dots[j] * this.bright; q.visible = k > .012; q.material.uniforms.k.value = k; }));
  }
}

export const nixie = {
  id: 'nixie', short: 'Nixie Clock', still: true, words: { apart: 'The clock will come apart into pieces.', go: 'Read the time', take: 'steel', heavy: 'wood' }, name: 'Nixie Clock', about: 'Glowing digits, real time', price: 0, rate: 0, looks, frame, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, upright: true, xray: ['walnutN', 'rawwoodN'], body: { c: at(0, 42, 0), w: 7.4, d: 3.4, low: 1.95 },
  sounds: 'wood woodbase brass steel thin eplug estep ring twist rail glass hit ltick wbezel match bell wscrew wtight tight creak wrong nseat nswitch nglow ntick nhum'.split(' '), note: 'Neon at low pressure glows only around the wire that is switched on',
  controls: [{ label: 'Brightness', min: .5, max: 1.2, step: .01, value: 1, set: (s, x) => { s.bright = x; } }, { label: 'Time', act: s => s.next(), get: s => MODES[s.mode] }, { label: '24 hours', flip: (s, on) => { s.h24 = on; }, get: s => s.h24 }, { label: 'See inside' }],
};
