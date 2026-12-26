// Кирпичики для всех моторов: точёные, фрезерованные и гнутые формы, шестерни, пружины, сборка детали, винт и инструменты.
import * as T from '../vendor/three.js';

const PI = Math.PI;
export const plain = !!globalThis.PLAIN;      // сборка для площадок, где нельзя чужие марки: надписи на вещах нейтральные

/* ---------- кирпичики ---------- */
export const axisFix = (g, a) => a === 'x' ? g.rotateZ(-PI / 2) : a === 'z' ? g.rotateX(PI / 2) : g;
export const turned = (g, a) => { g.userData.axis = a; return g; };       // ось токарной обработки: вдоль неё лягут риски
export const cyl = (r1, r2, h, a = 'y', n = 40) => turned(axisFix(new T.CylinderGeometry(r1, r2, h, n), a), a);
export const lathe = (pts, a = 'y', n = 64) => turned(T.toCreasedNormals(axisFix(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n), a), .55), a);
export const box = (x, y, z, r = .06) => { const g = new T.RoundedBoxGeometry(x, y, z, 3, Math.min(r, x / 2.1, y / 2.1, z / 2.1)); g.userData.along = x >= y && x >= z ? 'x' : y >= z ? 'y' : 'z'; return g; };
export function ext(shape, depth, bevel = .03, seg = 20) {
  const g = new T.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: seg });
  g.translate(0, 0, -depth / 2 + bevel);
  const c = T.toCreasedNormals(g, .5), P = c.attributes.position, N = c.attributes.normal, z = depth / 2 - 1e-4;
  for (let i = 0; i < P.count; i += 3) {      // плоские торцы не сглаживаются с фаской, иначе на них видны складки
    const s = Math.sign(P.getZ(i)); if ([0, 1, 2].every(k => P.getZ(i + k) * s > z)) for (let k = 0; k < 3; k++) N.setXYZ(i + k, 0, 0, s);
  }
  c.userData.along = 'x';
  return c;
}
// втулка вдоль оси от a до b; простой брусок без скруглений; лоскут кольца под рисунок (UV — вид сверху)
export const tube = (r0, r1, a, b, ax = 'z', n = 64, c = .12) => lathe([[r0, a], [r1 - c, a], [r1, a + c], [r1, b - c], [r1 - c, b], [r0, b], [r0, a]], ax, n);
export const brick = (x, y, z) => { const g = new T.BoxGeometry(x, y, z); g.userData.along = x >= y && x >= z ? 'x' : y >= z ? 'y' : 'z'; return g; };
export const rounded = (x0, y0, x1, y1, r, C = T.Shape) => { const s = new C(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -PI / 2, 0); s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, PI / 2); s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, PI / 2, PI); s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, PI, PI * 1.5); return s; };
export function link(x0, y0, r0, x1, y1, r1, holes = []) {      // рычаг: два круга и касательные к ним
  const a = Math.atan2(y1 - y0, x1 - x0), t = Math.acos((r0 - r1) / Math.hypot(x1 - x0, y1 - y0)), p = [], n = 12;
  for (let i = 0; i <= n; i++) { const q = a + t + (PI * 2 - 2 * t) * i / n; p.push([x0 + Math.cos(q) * r0, y0 + Math.sin(q) * r0]); } for (let i = 0; i <= n; i++) { const q = a - t + 2 * t * i / n; p.push([x1 + Math.cos(q) * r1, y1 + Math.sin(q) * r1]); }
  const s = new T.Shape(p.map(q => new T.Vector2(q[0], q[1]))); holes.forEach(h => s.holes.push(hole(...h))); return s;
}
export function knurl(r, a, b, n, rows, depth, ax = 'z') {      // накатка: пирамидки рядами
  const p = [], h = (b - a) / rows, st = PI * 2 / n, q = (R, i, y) => [Math.sin(i * st) * R, y, Math.cos(i * st) * R];
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const c = [q(r - depth, i, a + j * h), q(r - depth, i + 1, a + j * h), q(r - depth, i + 1, a + (j + 1) * h), q(r - depth, i, a + (j + 1) * h)], t = q(r, i + .5, a + (j + .5) * h); for (let k = 0; k < 4; k++) p.push(...c[k], ...c[(k + 1) % 4], ...t); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); axisFix(g, ax); g.computeVertexNormals(); return g;
}
// плоская спиральная лента: заводная пружина, волосок. Меняет виток на ходу
export class Coil {
  constructor(mat, n, h, K) {
    this.n = n; this.h = h; this.K = K; const g = this.g = new T.BufferGeometry(), idx = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 6), 3));
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setIndex(idx); this.mesh = new T.Mesh(g, mat); this.mesh.castShadow = true;
  }
  set(r0, r1, turns, start, twist, pow = 1) {
    const K = this.K, p = this.g.attributes.position.array, q = this.g.attributes.normal.array, n = this.n;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), a = start + t * turns * PI * 2 + twist * (1 - t), r = r0 + (r1 - r0) * t ** pow, x = Math.cos(a), y = Math.sin(a), j = i * 6; p[j] = p[j + 3] = x * r * K; p[j + 1] = p[j + 4] = y * r * K; p[j + 2] = -this.h * K / 2; p[j + 5] = this.h * K / 2; q[j] = q[j + 3] = x; q[j + 1] = q[j + 4] = y; }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; this.g.boundingSphere = new T.Sphere(new T.Vector3(), r1 * K * 1.3);
  }
}
export const poly = pts => new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
export const hole = (x, y, r) => new T.Path().absarc(x, y, r, 0, PI * 2, true);
export const tubePath = (pts, r, seg = 48, n = 10) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'centripetal'), seg, r, n);
class Helix extends T.Curve {
  constructor(r, l, n) { super(); this.r = r; this.l = l; this.n = n; }
  getPoint(t, o = new T.Vector3()) { const a = t * this.n * PI * 2; return o.set(t * this.l, Math.cos(a) * this.r, Math.sin(a) * this.r); }
}
export const spring = (r, l, n, w = .035) => new T.TubeGeometry(new Helix(r, l, n), n * 16, w, 6);

export function gearShape(teeth, m, offset) {
  const s = new T.Shape(), rp = teeth * m / 2, ro = rp + m * .95, ri = rp - m * 1.15, st = PI * 2 / teeth;
  for (let i = 0; i < teeth; i++) {
    const c = offset + i * st;
    [[-.36, ri], [-.17, ro], [.17, ro], [.36, ri]].forEach(([k, r], j) => {
      const x = Math.cos(c + k * st) * r, y = Math.sin(c + k * st) * r;
      i + j === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
    });
  }
  s.closePath();
  return s;
}

// Риски от инструмента: у точёных деталей по кругу, у фрезерованных вдоль; w — координата поперёк рисок
const AX = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
function grainOf(g, { axis, along }) {
  const p = g.attributes.position, a = new Float32Array(p.count * 4), A = new T.Vector3(...AX[axis || along || 'x']), v = new T.Vector3(), t = new T.Vector3();
  if (axis || along) for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const h = v.dot(A), rest = v.addScaledVector(A, -h).length();
    if (axis) t.crossVectors(A, v).normalize(); else t.copy(A);
    a.set([t.x, t.y, t.z, axis ? h + rest : v.x + v.y * .97 + v.z * 1.03], i * 4);
  }
  g.setAttribute('grain', new T.BufferAttribute(a, 4));
}

// UV «коробкой»: текстура дерева и литья ложится в мировом масштабе
function boxUV(g, k) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay >= ax && ay >= az ? [x, z] : az >= ax ? [x, y + .37] : [y + .11, z];
    uv[i * 2] = u * k; uv[i * 2 + 1] = v * k * 1.7;
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
}

export class Build {
  constructor(scale = 1) { this.m = {}; this.k = scale; }       // scale: чертёжные миллиметры или дюймы → единицы сцены
  add(geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    const g = geo.clone();      // общие вершины остаются общими: их втрое–вшестеро меньше
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.morphAttributes = {}; grainOf(g, geo.userData);
    const m = new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s)), q = g.attributes.grain, v = new T.Vector3();
    g.applyMatrix4(m); for (let i = 0; i < q.count; i++) { v.set(q.getX(i), q.getY(i), q.getZ(i)).transformDirection(m); if (v.lengthSq() > .5) q.setXYZ(i, v.x, v.y, v.z); }
    (this.m[mat] ||= []).push(g);
    return this;
  }
  done(M) {
    const o = new T.Group();
    for (const [k, list] of Object.entries(this.m)) {
      if (list.some(x => x.index)) for (const x of list) if (!x.index) x.setIndex(Array.from({ length: x.attributes.position.count }, (_, i) => i));
      const g = T.mergeGeometries(list), q = g.attributes.grain; if (this.k !== 1) { g.scale(this.k, this.k, this.k); for (let i = 0; i < q.count; i++) q.setW(i, q.getW(i) * this.k); }
      if (/wood|pine|red|walnut|maple/i.test(k)) boxUV(g, /red/.test(k) ? .55 : .16);
      const mesh = new T.Mesh(g, M[k]);
      mesh.castShadow = k !== 'glass'; mesh.receiveShadow = true;
      o.add(mesh);
    }
    return o;
  }
}

export function wire(M, mat, pts, r = .07) {
  const m = new T.Mesh(tubePath(pts, r, 90, 8), M[mat]); m.castShadow = true; m.userData.wire = true;
  return m;
}

/* ---------- винты и инструменты ---------- */
const SCREW = {
  hex: M => new Build().add(lathe([[0, .2], [.13, .2], [.17, .17], [.17, 0], [0, 0]].reverse(), 'y', 28), 'oxide').add(cyl(.085, .085, .55, 'y', 16), 'spring', [0, -.27, 0]).add(cyl(.09, .09, .012, 'y', 6), 'dark', [0, .2, 0]),
  zinc: M => new Build().add(lathe([[0, .2], [.13, .2], [.17, .17], [.17, 0], [0, 0]].reverse(), 'y', 28), 'zinc').add(cyl(.085, .085, .55, 'y', 16), 'spring', [0, -.27, 0]).add(cyl(.09, .09, .012, 'y', 6), 'dark', [0, .2, 0]),
  slot: M => new Build().add(lathe([[0, .12], [.17, .12], [.2, .09], [.2, 0], [0, 0]].reverse(), 'y', 28), 'brass').add(cyl(.085, .085, .55, 'y', 16), 'brass', [0, -.27, 0]).add(box(.36, .012, .05, .005), 'dark', [0, .121, 0]),
  slim: M => new Build().add(lathe([[0, .1], [.18, .1], [.2, .08], [.2, 0], [0, 0]].reverse(), 'y', 28), 'polish').add(cyl(.085, .085, .4, 'y', 16), 'ground', [0, -.2, 0]).add(box(.38, .012, .055, .005), 'dark', [0, .101, 0]),
  blue: M => new Build().add(lathe([[0, .12], [.17, .12], [.2, .09], [.2, 0], [0, 0]].reverse(), 'y', 28), 'blued').add(cyl(.085, .085, .4, 'y', 16), 'ground', [0, -.2, 0]).add(box(.36, .012, .05, .005), 'dark', [0, .121, 0]),
};
// бронзовый клин: винтов у древних не было, оси держались на забитых штифтах
SCREW.peg = M => new Build().add(lathe([[0, .15], [.1, .14], [.135, .08], [.12, 0], [0, 0]].reverse(), 'y', 24), M.pegB ? 'pegB' : 'brass').add(cyl(.1, .06, .55, 'y', 16), M.pegB ? 'pegB' : 'brass', [0, -.27, 0]);
// барашек: гайка с двумя ушками, крутят пальцами
SCREW.wing = M => new Build().add(lathe([[0, .34], [.13, .34], [.2, .12], [.24, 0], [0, 0]].reverse(), 'y', 28), 'polish').add(ext(poly([[.1, .06], [.5, .3], [.62, .52], [.5, .62], [.32, .5], [.1, .3]]), .07, .02), 'polish').add(ext(poly([[-.1, .06], [-.1, .3], [-.32, .5], [-.5, .62], [-.62, .52], [-.5, .3]]), .07, .02), 'polish');
// болт с широкой шайбой
SCREW.wide = M => new Build().add(lathe([[0, .06], [.42, .06], [.44, .04], [.44, 0], [0, 0]].reverse(), 'y', 36), 'zinc').add(lathe([[0, .28], [.15, .28], [.2, .24], [.2, .06], [0, .06]].reverse(), 'y', 28), 'oxide').add(cyl(.12, .12, .55, 'y', 16), 'spring', [0, -.27, 0]).add(cyl(.09, .09, .012, 'y', 6), 'dark', [0, .28, 0]);
// винт с тремя крылышками: такие ставили, чтобы дети не лезли внутрь
SCREW.tri = M => { const b = new Build().add(lathe([[0, .1], [.18, .1], [.2, .08], [.2, 0], [0, 0]].reverse(), 'y', 28), 'ground').add(cyl(.085, .085, .4, 'y', 16), 'ground', [0, -.2, 0]).add(cyl(.035, .035, .012, 'y', 12), 'dark', [0, .101, 0]); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; b.add(brick(.14, .012, .05), 'dark', [Math.cos(a) * .08, .101, -Math.sin(a) * .08], [0, a, 0]); } return b; };
// мелкий винт с крестом: ими держат платы
SCREW.cross = M => new Build().add(lathe([[0, .13], [.07, .125], [.14, .1], [.19, .055], [.2, 0], [0, 0]].reverse(), 'y', 28), 'ground').add(cyl(.085, .085, .4, 'y', 16), 'ground', [0, -.2, 0]).add(brick(.2, .03, .05), 'dark', [0, .12, 0]).add(brick(.05, .03, .2), 'dark', [0, .12, 0]);
export const bolt = (M, look = 'hex', len) => { const b = SCREW[look](M); if (len) b.add(cyl(.085, .085, len, 'y', 16), look === 'hex' || look === 'zinc' ? 'spring' : 'ground', [0, -len / 2, 0]); return b.done(M); };
const handle = (b, y) => b.add(lathe([[0, 2.3], [.24, 2.28], [.34, 2.1], [.34, 1.5], [.27, 1.3], [.33, 1], [.33, .3], [.2, .02], [0, 0]].reverse(), 'y', 32), 'rubber', [0, y, 0]).add(cyl(.345, .345, .12, 'y', 32), 'silicone', [0, y + 1.7, 0]);
export const TOOLS = {
  hex: M => handle(new Build().add(cyl(.075, .075, 1.7, 'y', 6), 'zinc', [0, .85, 0]), 1.6).done(M),
  flat: M => handle(new Build().add(cyl(.09, .09, 1.6, 'y', 20), 'zinc', [0, .9, 0]).add(box(.32, .26, .045, .01), 'zinc', [0, .1, 0]), 1.6).done(M),
  driver: M => new Build().add(cyl(.07, .07, 1.5, 'y', 20), 'ground', [0, .95, 0]).add(box(.3, .3, .05, .01), 'ground', [0, .1, 0]).add(cyl(.17, .17, 2, 'y', 24), 'brassSatin', [0, 2.6, 0]).add(cyl(.2, .2, .5, 'y', 14), 'steel', [0, 2.1, 0]).add(lathe([[0, .3], [.26, .27], [.3, .2], [.3, .06], [.2, 0], [0, 0]].reverse(), 'y', 32), 'steel', [0, 3.6, 0]).done(M),
  oil: M => new Build().add(lathe([[0, 0], [.75, 0], [.8, .06], [.8, .9], [.72, 1.05], [.2, 1.5], [.12, 1.6], [0, 1.6]], 'y', 40), 'brass', [0, 1.5, 0]).add(tubePath([[0, 3.0, 0], [0, 3.6, 0], [-.35, 3.9, 0], [-1.3, 3.0, 0], [-2.1, 1.1, 0]], .07, 40), 'brass')
    .add(tubePath([[.75, 1.8, 0], [1.4, 1.9, 0], [1.4, 2.7, 0], [.5, 2.75, 0]], .06, 24), 'brass').done(M),
  fuel: M => new Build().add(lathe([[0, 0], [.8, 0], [.86, .08], [.86, 2.1], [.7, 2.5], [.3, 2.8], [.26, 3.1], [0, 3.1]], 'y', 40), 'glass').add(lathe([[0, .05], [.78, .05], [.8, .1], [.8, 1.7], [0, 1.7]], 'y', 40), 'fuel').add(cyl(.12, .28, .5, 'y'), 'silicone', [0, 3.3, 0]).add(cyl(.06, .1, .5, 'y', 20), 'zinc', [0, 3.75, 0]).done(M),
  // деревянная киянка: боёк бьёт нижним торцом в начале координат, ручка уходит вбок
  mallet: M => new Build().add(lathe([[0, 0], [.42, 0], [.5, .08], [.52, .3], [.52, 1.2], [.5, 1.42], [.42, 1.5], [0, 1.5]], 'y', 40), 'maple').add(cyl(.525, .525, .1, 'y', 40), 'bronze', [0, .3, 0]).add(cyl(.525, .525, .1, 'y', 40), 'bronze', [0, 1.2, 0]).add(cyl(.13, .17, 3.4, 'x', 20), 'walnut', [2, .75, 0]).add(cyl(.16, .16, .16, 'x', 20), 'walnut', [-.52, .75, 0]).done(M),
  match: M => { const o = new Build().add(box(.12, 3.4, .12, .02), 'maple', [0, 1.75, 0]).add(lathe([[0, -.16], [.1, -.1], [.12, 0], [.1, .14], [.06, .2], [0, .2]], 'y', 20), 'dark').done(M), f = flame(M); o.add(f); o.userData.flame = f; return o; },
};
// Язычок пламени: плоская картинка, всегда лицом к камере и всегда вверх
export function flame(M, h = 1.3) { const g = new T.Group(), s = new T.Sprite(M.flame); s.center.set(.5, .08); s.scale.set(h * .5, h, 1); g.add(s); g.userData.noBox = true; g.userData.sprite = s; return g; }
// Деталь, которую дожимают пальцем: тело лежит в обёртке со сдвигом v и садится до щелчка
export const inside = o => { const g = new T.Group(); g.add(o); g.userData.in = o; return g; };
export const click = (v, p) => { const put = (o, k) => o.userData.in.position.set(v[0] * k, v[1] * k, v[2] * k); return { fit: o => put(o, 1), fitted: o => put(o, 0), press: { ...p, move: (o, k) => put(o, 1 - k.reduce((a, b) => a + b, 0) / k.length) } }; };
