// Чистая геометрия роторного мотора, без three.js: её же проверяет tools/tests/wankelgeo.mjs. Единица — 10 мм, угол t — против часовой от верха.
const PI = Math.PI, TAU = PI * 2;
export const E = 1.5, R = 10.5, SEAL = .25, GAP = .07, Z1 = 24, Z2 = 36, MOD = .25;      // эксцентриситет, радиус вершин, радиус носка уплотнения, зазор бока; зубья 24 : 36 = 2 : 3
// эпитрохоида: её чертит ось носка уплотнения, рабочая стенка отстоит на радиус носка
export const curve = t => [-(E * Math.sin(3 * t) + R * Math.sin(t)), E * Math.cos(3 * t) + R * Math.cos(t)];
export function wall(t, o = SEAL) { const [x, y] = curve(t), dx = -(3 * E * Math.cos(3 * t) + R * Math.cos(t)), dy = -(3 * E * Math.sin(3 * t) + R * Math.sin(t)), l = Math.hypot(dx, dy); return [x + dy / l * o, y - dx / l * o]; }
export const ring = (o, n = 160, a = 0, b = TAU) => Array.from({ length: n }, (_, i) => wall(a + (b - a) * i / (b - a > TAU - .01 ? n : n - 1), o));
export const center = f => [-E * Math.sin(f), E * Math.cos(f)];      // куда смотрит кулачок вала
// бок ротора между вершинами 0° и 120°: внутренняя огибающая эпитрохоиды, чуть подрезанная внутрь
function env(v) { const q = Math.sqrt(1 - 9 * E * E / R / R * Math.sin(3 * v) ** 2), k = 1.5 * E * E / R, x = R * Math.cos(2 * v) + k * (Math.cos(8 * v) - Math.cos(4 * v)) + E * q * (Math.cos(5 * v) + Math.cos(v)), y = R * Math.sin(2 * v) + k * (Math.sin(8 * v) + Math.sin(4 * v)) + E * q * (Math.sin(5 * v) - Math.sin(v)), c = Math.cos(PI / 6), s = .5; return [x * c - y * s, x * s + y * c]; }
export function flank(u, g = GAP) { const v = PI / 6 + u * PI / 3, h = 1e-4, a = env(Math.max(PI / 6, v - h)), b = env(Math.min(PI / 2, v + h)), [x, y] = env(v), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [x - dy / l * g, y + dx / l * g]; }
export const turn = ([x, y], a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
// зубчатый контур с эвольвентой 20°. Для внутреннего венца это контур выреза: «зуб» здесь — его впадина
export function teeth(z, m, lo, hi, thick, a0 = 0, n = 5) {
  const rp = m * z / 2, al = PI / 9, rb = rp * Math.cos(al), inv = a => Math.tan(a) - a, psi = r => Math.max(.004, thick / 2 / rp + inv(al) - inv(Math.acos(Math.min(1, rb / Math.max(rb, r))))), out = [];
  for (let i = 0; i < z; i++) { const c = a0 + i * TAU / z; for (let s = -1; s < 2; s += 2) for (let k = 0; k <= n; k++) { const r = lo + (hi - lo) * (s < 0 ? k : n - k) / n, a = c + s * psi(r); out.push([Math.cos(a) * r, Math.sin(a) * r]); } }
  return out;
}
export const fixed = () => teeth(Z1, MOD, 2.69, 3.22, PI * MOD / 2 - .02, -PI / 2);      // неподвижная шестерня: зуб смотрит вниз
export const inner = () => teeth(Z2, MOD, 4.27, 4.81, PI * MOD / 2 + .02, -PI / 2);      // венец ротора: внизу впадина
// такт камеры i: 0 — вспышка у свечей, 270 — внизу раскрыта, 540 — выпуск сменяется впуском, 810 — наверху раскрыта
export const phase = (th, i) => (((th * 180 / PI - 450 - 360 * i) % 1080) + 1080) % 1080;
