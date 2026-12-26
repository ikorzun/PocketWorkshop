// Птичка из яйца: 25 мм, перья уложены по одному. Миллиметры: +Z — куда смотрит, начало — под лапками.
import * as T from '../../vendor/three.js';
import { matcap } from '../materials.js';
import { clay, sm, ball, egg3, limb } from './clay.js';

const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const C = h => new T.Color(h), TEAL = C('#12b5b0'), DEEP = C('#0a5fae'), NAVY = C('#123a86'), RUBY = C('#c4122f'), WINE = C('#7d0c24'), GOLD = C('#f0a92c'), SUN = C('#ffd66b'), MINT = C('#5fe0c0');
export const NECK = [0, 10.2, 3.4], JAW = [0, 12.55, 7.5], WING = [3.45, 8.7, 2.6], RUMP = [0, 5.2, -5.6], TILT = -.36;

/* ---------- перья ----------
   Каждое — выгнутая пластинка: у стержня светлее, к краю темнее, кончик скруглён */
const mixc = (a, b, k) => a.clone().lerp(b, clamp(k, 0, 1));
export function plumes(list, K) {
  const P = [], N = [], Q = [], ix = [], A = 6, B = 4;
  for (const { p, n, d, l, w, c, e = c, lift = .12, bend = 0, tip = .55, camber = .22 } of list) {
    const o = P.length / 3, s = d.clone().cross(n).normalize(), pt = (t, q) => { const wt = w * (t < .3 ? .45 + .55 * smooth(0, .3, t) : 1) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - tip) / (1 - tip)) ** 2)); return p.clone().addScaledVector(d, l * t).addScaledVector(s, wt * q / 2).addScaledVector(n, lift * l * t + bend * l * t * t + camber * w * (1 - q * q) * Math.min(1, wt / w * 1.2)); };
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
      const t = i / A * .985, q = j / B * 2 - 1, a = pt(t, q), h = .01, dt = pt(Math.min(1, t + h), q).sub(pt(t - h, q)), dq = pt(Math.min(t, .97), Math.min(1, q + .1)).sub(pt(Math.min(t, .97), Math.max(-1, q - .1))), m = dq.cross(dt).normalize(); if (m.dot(n) < 0) m.negate();
      P.push(a.x * K, a.y * K, a.z * K); N.push(m.x, m.y, m.z); const k = mixc(c, e, smooth(.45, .95, t)).multiplyScalar((q === 0 ? 1.25 : Math.abs(q) > .9 ? .62 : 1) * (.62 + .45 * t)); Q.push(k.r, k.g, k.b);
    }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = o + i * (B + 1) + j, b = a + 1, c1 = a + B + 1, d1 = c1 + 1; ix.push(a, b, c1, b, d1, c1); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Q, 3)); g.setAttribute('grain', new T.BufferAttribute(new Float32Array(P.length / 3 * 4), 4)); g.setIndex(ix); return g;
}
export function plumeMaterial() {      // перо отливает: на скользящем взгляде цвет уходит к соседнему
  const m = matcap('satin', { vertexColors: true, side: T.DoubleSide, shade: [.5, .5, .56] }), f = m.onBeforeCompile;
  m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace(/vec3 outgoingLight=([^;]*);/, 'vec3 outgoingLight;{float ndv=abs(dot(normal,V)),q=1.-ndv;vec3 b=diffuseColor.rgb;b=mix(b,b.brg*1.1+b*.25,q*q*.55);vec3 lit=capAt(normal,V,0.);outgoingLight=(b*(.22+1.75*pow(lit.g,1.35))+pow(lit,vec3(4.))*.32+b*q*.25)*mix(.62,1.,sh);}'); };
  m.customProgramCacheKey = () => 'plume'; return m;
}

/* ---------- форма ---------- */
const ct = Math.cos(TILT), st = Math.sin(TILT);
const trunk = (x, y, z) => { const Y = y - 7, Z = z + .6, y1 = Y * ct + Z * st, z1 = -Y * st + Z * ct; return egg3(x, y1, z1, 4.1, 4.4 + .1 * z1, 7.2); };
const skull = (x, y, z) => sm(ball(x, y - 13.1, z - 4.7, 3.35), limb(x, y, z, [0, 11.4, 4.2], [0, 9, 2.6], 2.9, 3.4), 1.6);
const face = (x, y, z) => sm(skull(x, y, z), ball(x, y - 12.7, z - 7, 1.7), 1.2);
const paintAt = p => { const { x, y, z } = p, side = Math.abs(x);
  if (y > 10.6 && z > .8) { const throat = smooth(12.9, 11.6, y) * smooth(4.2, 6.2, z), mask = smooth(1, 2.6, side) * smooth(14.6, 13.6, y) * smooth(5, 6.6, z); return mixc(mixc(mixc(TEAL, MINT, smooth(13.4, 16.2, y) * .5), NAVY, mask * .85), RUBY, throat); }
  const belly = smooth(7.4, 4.2, y - z * .25), breast = smooth(1.5, 4.6, z) * smooth(11, 8.5, y); return mixc(mixc(mixc(TEAL, DEEP, smooth(2, -5, z) * smooth(6, 9, y - z * .3)), GOLD, belly), RUBY, breast * .95); };

const hit = (f, o, d) => { let a = 0, b = 12; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; f(o.x + d.x * m, o.y + d.y * m, o.z + d.z * m) < 0 ? a = m : b = m; } return o.clone().addScaledVector(d, a); };
const grad = (f, p) => { const e = .05; return V(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e)).normalize(); };
// оперение тела: кольца вдоль оси от хвоста к шее, перья смотрят назад
function dress(f, a, b, rings, count, size, skip) {
  const ax = b.clone().sub(a), dir = ax.clone().normalize(), e1 = V(1, 0, 0), e2 = dir.clone().cross(e1).normalize(), out = [];
  for (let i = 0; i < rings; i++) { const u = i / (rings - 1), o = a.clone().addScaledVector(ax, u), n = count(u); for (let j = 0; j < n; j++) { const t = (j + (i & 1) / 2) / n * PI * 2, d = e1.clone().multiplyScalar(Math.cos(t)).addScaledVector(e2, Math.sin(t)), p = hit(f, o, d), m = grad(f, p), back = dir.clone().negate(); back.addScaledVector(m, -back.dot(m)).normalize(); if (skip?.(p)) continue; const [l, w] = size(u, p), c = paintAt(p), v = .9 + .22 * Math.sin(i * 12.9 + j * 78.2); out.push({ p: p.clone().addScaledVector(m, -.12).addScaledVector(back, -l * .3), n: m, d: back, l, w, c: c.clone().multiplyScalar(v), e: mixc(c, i & 1 ? MINT : TEAL, .12) }); } }
  return out;
}
const zero = g => { g.setAttribute('grain', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); return g; };
const bare = (g, K) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { const q = paintAt(v.fromBufferAttribute(p, i)); c.set([q.r * .5, q.g * .5, q.b * .5], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); zero(g); g.scale(K, K, K); return g; };
const mesh = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

// тело с головой: голова и нижняя створка клюва — отдельные группы
export function birdBody(M, K, Build, kit) {
  const o = new T.Group(), { tubePath } = kit;
  o.add(mesh(bare(clay(trunk, [-5.6, 1.4, -9.4, 5.6, 13, 8], .5), K), M.plume), mesh(plumes(dress(trunk, V(0, 4.9, -6), V(0, 9.2, 4.6), 10, t => Math.round(9 + 9 * Math.sin(clamp(t, 0, 1) * PI * .92 + .22)), t => [3 - t * .8, 2.2 - t * .35]), K), M.plume));
  const legs = new Build(K); for (const s of [1, -1]) legs.add(tubePath([[s * 1.5, 4.2, .4], [s * 1.6, 2.2, .1], [s * 1.35, .5, .5]], .3, 10, 7), 'gold').add(tubePath([[s * 1.35, .5, .4], [s * 1.7, .25, 1.6], [s * 1.8, .1, 2.4]], .22, 8, 6), 'gold').add(tubePath([[s * 1.35, .5, .4], [s * 1, .25, 1.6], [s * .7, .1, 2.3]], .22, 8, 6), 'gold').add(tubePath([[s * 1.35, .5, .4], [s * 1.3, .2, -.7]], .2, 6, 6), 'gold'); o.add(legs.done(M));
  const head = new T.Group(), H = V(...NECK); head.position.copy(H).multiplyScalar(K); const inn = new T.Group(); inn.position.copy(head.position).negate(); head.add(inn); o.add(head);
  inn.add(mesh(bare(clay(face, [-4.4, 5, -1.6, 4.4, 17.4, 9.4], .5), K), M.plume), mesh(plumes(dress(face, V(0, 9.4, 2.4), V(0, 14.6, 6.2), 9, t => Math.round(19 - 8 * t), t => [2.5 - t * .9, 1.8 - t * .5], p => p.z > 7.4 && p.y < 14.2 || Math.hypot(Math.abs(p.x) - 2.6, p.y - 13.75, p.z - 6.6) < 2), K), M.plume));
  // хохолок
  inn.add(mesh(plumes([-2, -1, 0, 1, 2].map(i => ({ p: V(i * .32, 16.2 - Math.abs(i) * .12, 4.4), n: V(i * .12, .55, .84).normalize(), d: V(i * .16, .86, -.52).normalize(), l: 3.6 - Math.abs(i) * .5, w: 1, c: TEAL, e: SUN, bend: -.12, lift: -.1, tip: .7 })), K), M.plume));
  // клюв: две половинки острого конуса, верхняя чуть загнута вниз
  const beak = up => {
    const g = new T.Group(), A = 10, B = 12, P = [], ix = [], L = up ? 4.1 : 3.5, S = up ? 1 : -1; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const t = i / A, a = j / B * PI, r = 1.22 * (1 - t) ** .72 + .02; P.push(Math.cos(a) * r, S * Math.sin(a) * r * (up ? .85 : .62) - (up ? .75 * t * t : 0), t * L); }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + 1, c = a + B + 1, d = c + 1; up ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(ix); q.computeVertexNormals(); { const n = q.attributes.normal; let s = 0; for (let i = 0; i < n.count; i++) s += n.getY(i) * S; if (s < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; q.setIndex(ix); q.computeVertexNormals(); } } zero(q); q.scale(K, K, K); g.add(mesh(q, M.ivory));
    const F = new T.BufferGeometry(), f = [], fi = []; for (let i = 0; i <= A; i++) { const t = i / A, r = 1.16 * (1 - t) ** .72 + .01, y = (up ? -.75 * t * t : 0) + S * .03; f.push(-r, y, t * L, r, y, t * L); } for (let i = 0; i < A; i++) { const a = i * 2; fi.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } F.setAttribute('position', new T.Float32BufferAttribute(f, 3)); F.setIndex(fi); F.computeVertexNormals(); zero(F); F.scale(K, K, K); g.add(mesh(F, M.maw)); return g;
  };
  const top = beak(true), low = beak(false); for (const b of [top, low]) { b.position.set(...JAW.map(v => v * K)); inn.add(b); }
  const eyes = new Build(K); for (const s of [1, -1]) eyes.add(new T.SphereGeometry(.68, 16, 12), 'onyx', [s * 2.62, 13.75, 6.15]).add(new T.TorusGeometry(.72, .13, 8, 20), 'gold', [s * 2.66, 13.76, 6.2], [0, s * 1.06, 0]); inn.add(eyes.done(M));
  o.userData = { head, low, top }; return o;
}
// крыло: s = 1 правое. Начало — плечо, где сидит штифт; в покое лежит вдоль тела назад
export function wing(M, K, s, Build, kit) {
  const o = new T.Group(), list = [], n = V(s, .28, 0).normalize(), way = (up, out) => V(s * out, up, -1).normalize();
  for (let i = 0; i < 7; i++) { const q = i / 6; list.push({ p: V(s * (.35 + q * .1), .9 - q * 2.7, -1 - q * .6), n, d: way(-.42 + q * .22, .06), l: 11.2 - q * 3.6, w: 1.75, c: i & 1 ? DEEP : NAVY, e: i & 1 ? TEAL : MINT, lift: -.02, bend: -.05, tip: .78, camber: .14 }); }
  for (let i = 0; i < 6; i++) { const q = i / 5; list.push({ p: V(s * (.75 + q * .1), 1.1 - q * 2.9, -.4 - q * .3), n, d: way(-.38 + q * .2, .05), l: 6.6 - q * 1.6, w: 1.8, c: TEAL, e: SUN, lift: .01, bend: -.05, tip: .62, camber: .16 }); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const q = i / 4; list.push({ p: V(s * (1.15 + r * .12), 1.35 - q * 3 - r * .05, .9 - r * 1.05 - q * .35 + (i & 1) * .3), n, d: way(-.32 + q * .16, .02), l: 3 - r * .2, w: 1.65, c: r === 0 ? TEAL : r === 1 ? GOLD : RUBY, e: r === 0 ? DEEP : r === 1 ? SUN : WINE, lift: 0, bend: -.06, tip: .5, camber: .2 }); }
  o.add(mesh(plumes(list, K), M.plume)); o.add(new Build(K).add(kit.cyl(.36, .36, 2.6, 'x', 12), 'gold', [s * .2, 0, 0]).add(new T.SphereGeometry(.72, 16, 10), 'gold', [s * 1.75, 0, 0], [0, 0, 0], [.6, 1, 1]).done(M)); return o;
}
export function tail(M, K, Build, kit) {
  const o = new T.Group(), list = []; for (let i = -3; i <= 3; i++) { const a = i * .15; list.push({ p: V(i * .42, -Math.abs(i) * .1 + (i & 1 ? .16 : 0), .6), n: V(-a * .5, 1, .16).normalize(), d: V(Math.sin(a), -.12, -Math.cos(a)).normalize(), l: 11.4 - Math.abs(i) * .9, w: 2, c: i & 1 ? RUBY : DEEP, e: i & 1 ? SUN : TEAL, lift: 0, bend: .1, tip: .82, camber: .16 }); }
  for (let i = -2; i <= 2; i++) list.push({ p: V(i * .5, .5 - Math.abs(i) * .12, 1.2), n: V(-i * .1, 1, .2).normalize(), d: V(i * .13, -.12, -1).normalize(), l: 5, w: 1.9, c: GOLD, e: RUBY, bend: .04, lift: 0, tip: .6 });
  o.add(mesh(plumes(list, K), M.plume)); o.add(new Build(K).add(kit.cyl(.45, .45, 2.4, 'z', 12), 'gold', [0, .05, 1.4]).done(M)); return o;
}
