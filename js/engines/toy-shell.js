// Литой пластмассовый корпус игрушки: оболочка z = Z(x, y) с вырезами, накладками и крышками. Кромки берут настоящую нормаль поверхности, поэтому стык не виден.
import * as T from '../../vendor/three.js';
import { caps, matcap } from '../materials.js';
import { trace, sheet, zone } from './pad-shell.js';

const TAU = Math.PI * 2;
const slope = (Z, x, y) => { const e = .04, a = (Z(x + e, y) - Z(x - e, y)) / (2 * e), b = (Z(x, y + e) - Z(x, y - e)) / (2 * e), l = Math.hypot(a, b, 1); return [-a / l, -b / l, 1 / l]; };
// кромка: четверть круга радиуса c по контуру, потом стенка до Zb. Нормали линии l смотрят в пластмассу
export function lip(l, Zo, Zb, c, n = 3) {
  const row = l.map(([x, y, a, b]) => { const X = x + a * (c + .1), Y = y + b * (c + .1); return [X, Y, Zo(X, Y), ...slope(Zo, X, Y)]; }), rows = [row];
  for (let k = 0; k <= n; k++) { const t = k / n * Math.PI / 2, s = Math.sin(t), q = Math.cos(t); rows.push(l.map(([x, y, a, b]) => { const X = x + a * c * (1 - s), Y = y + b * c * (1 - s), m = slope(Zo, x + a * c, y + b * c); return [X, Y, Zo(X, Y) - c * (1 - q), m[0] * q - a * s, m[1] * q - b * s, m[2] * q]; })); }
  rows.push(l.map(([x, y, a, b]) => [x, y, Zb(x, y), -a, -b, 0])); return sheet(rows);
}
// вырез: контур f = 0, начиная от точки p с шагом ds
export const cut = (f, p, ds, Zo, Zb, c, n) => lip(trace(f, p[0], p[1], ds), Zo, Zb, c, n);
// остров: кусок поверхности с закруглённым краем (накладка, окно, крышка); holes — [контур, отступ]
export const patch = (f, p, ds, Zo, Zb, c, h, box, holes = []) => [zone((x, y) => Math.max(f(x, y) + c, ...holes.map(([g, k]) => k - g(x, y))), Zo, 1, box, h), lip(trace(f, p[0], p[1], ds).reverse().map(([a, b, u, v]) => [a, b, -u, -v]), Zo, Zb, c)];
// та же деталь по другую сторону плоскости z = 0
export function mirror(g) {
  g = g.clone(); const p = g.attributes.position, n = g.attributes.normal, ix = g.index; for (let i = 0; i < p.count; i++) { p.setZ(i, -p.getZ(i)); n.setZ(i, -n.getZ(i)); }
  if (ix) for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); } else for (const q of Object.values(g.attributes)) for (let i = 0; i < q.count; i += 3) for (let c = 0; c < q.itemSize; c++) { const j = (i + 1) * q.itemSize + c, v = q.array[j]; q.array[j] = q.array[j + q.itemSize]; q.array[j + q.itemSize] = v; } return g;
}
// стойка на внутренней стенке: край у стенки повторяет её изгиб (Zw) отдельно снаружи и внутри, поэтому на крутом месте она не вылезает из корпуса
export function post(x, y, r0, r1, Zw, end, n = 20) {
  const p = [], m = [], ix = [], band = (a, b) => { const o = p.length / 3; for (let i = 0; i <= n; i++) { const t = i / n * TAU, c = Math.cos(t), s = Math.sin(t); for (const f of [a, b]) { const [X, Y, Z, k, z] = f(c, s); p.push(X, Y, Z); m.push(c * k, s * k, z); } } for (let i = 0; i < n; i++) { const q = o + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } };
  const on = (r, z, k, nz) => (c, s) => { const X = x + r * c, Y = y + r * s; return [X, Y, z === null ? Zw(X, Y) : z, k, nz]; };
  if (r0 > .1) band(on(r0, null, -1, 0), on(r0, end, -1, 0)); band(on(r0, end, 0, -1), on(r1, end, 0, -1)); band(on(r1, end, 1, 0), on(r1, null, 1, 0));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(m, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix);
  // порядок обхода — по нормалям
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), P = i => new T.Vector3().fromArray(p, i * 3); for (let i = 0; i < ix.length; i += 3) { a.copy(P(ix[i])); b.copy(P(ix[i + 1])).sub(a); c.copy(P(ix[i + 2])).sub(a); if (b.cross(c).dot(new T.Vector3().fromArray(m, ix[i] * 3)) < 0) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } } g.setIndex(ix); return g;
}

/* Шар для литой пластмассы. В фотошарах на больших пологих стенках видны квадраты сжатия, поэтому этот посчитан: тело гладкое, свет стоит там же, где у остальных.
   Красный канал — тело вместе с бликом, синий — один блик: шейдер лака красит только их разницу. soft — насколько размыт блик. */
export function plastic(color, { soft = .05, shine = .8, shade = [.6, .6, .62], ...o } = {}) {
  const name = `plastic${soft}|${shine}`;
  if (!caps[name]) {
    const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n), S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, box = (x, a, b, w) => S(a - w, a + w, x) * (1 - S(b - w, b + w, x)), out = v => 255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2) + Math.random() - .5;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let x = (i + .5 - n / 2) / (n * .485), y = (n / 2 - j - .5) / (n * .485), r = Math.hypot(x, y); if (r > .999) { x *= .999 / r; y *= .999 / r; r = .999; } const z = Math.sqrt(1 - r * r), a = Math.atan2(y, x), L = Math.max(0, -.341 * x + .72 * y + .606 * z);
      const body = .6 + .17 * y + .4 * L - .1 * r ** 6, u = x + .1 * y, v = y - .16 * x, key = box(u, -.6, -.2, soft) * box(v, .3 + .06 * x, .78, soft) * (.72 + .5 * (y - x - .8)), strip = box(r, .86, .95, soft * .7) * box(a, -.12, .42, .06 + soft), floor = S(.86, 1, r) * S(.1, .9, -y) * .16, spec = shine * (key + strip * .8 + floor) + .012, k = (j * n + i) * 4;
      d.data[k] = out(body + spec); d.data[k + 1] = out(spec); d.data[k + 2] = out(spec); d.data[k + 3] = 255;
    }
    g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; caps[name] = { t, mean: [1, 0, 0] };
  }
  return matcap(name, { lacquer: true, color, shade, ...o });
}
