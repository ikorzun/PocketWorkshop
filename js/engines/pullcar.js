// Заводная машинка «оттяни и отпусти»: плоский моторчик из трёх рамок по чертежам US 5,103,936, под ним пластмассовое шасси и гладкий кузов.
// Миллиметры: X вперёд по ходу, Y вверх от стола, Z вправо. Пружина на оси S, корончатая шестерня на оси C прямо над задней осью.
// Завод: ось → шестерёнка 12 → корона 24/28 → плавающая A → 20 на валу пружины. Ход: пружина → 36 → плавающая B → 10 → корона → ось.
import * as T from '../../vendor/three.js';
import { cyl, lathe, brick, box, ext, tube, hole, rounded, poly, link, knurl, tubePath, inside, click, Build } from '../kit.js';
import { caps, loadCaps, matcap, paint, inked, texture } from '../materials.js';
import { Track, NAMES, LOOP, SLIPPER, NOSE } from './pullcar-track.js';
import { host } from '../host.js';
import { shellGeo, decal, topAt, sideAt, noseAt, tailAt, normal, REAR, FRONT, SEAT } from './pullcar-body.js';

const PI = Math.PI, TAU = PI * 2, K = .1, V = (x, y, z) => new T.Vector3(x, y, z), XX = V(1, 0, 0), YY = V(0, 1, 0), ZZ = V(0, 0, 1);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, at = (x, y, z = 0) => [x * K, y * K, z * K];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);
const FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif';

/* ---------- шестерни ---------- */
const m = .5, S = [-8, 0], C = [-22, 0], D = 14, Z = { ax: 12, cr: 24, w: 28, p: 10, s: 20, d: 36, f: 12 };      // ось, корона, её обод, малая сверху; на валу пружины: завод и ход; плавающие
const RA = (Z.w + Z.f) * m / 2, RB = (Z.d + Z.f) * m / 2, angle = (a, b) => Math.acos((D * D + a * a - b * b) / (2 * D * a));
const A1 = angle(RA, (Z.s + Z.f) * m / 2), A0 = 41.5 * PI / 180, B1 = angle(RB, (Z.p + Z.f) * m / 2), B0 = 28.4 * PI / 180;      // 1 — в зацеплении, 0 — отошла
// углы на плане: x = cos, z = −sin, тогда rotation.y растёт туда же
const spotA = e => { const a = -mix(A0, A1, e); return { a, x: C[0] + Math.cos(a) * RA, z: -Math.sin(a) * RA }; }, spotB = e => { const a = PI + mix(B0, B1, e); return { a, x: S[0] + Math.cos(a) * RB, z: -Math.sin(a) * RB }; };
const mesh = (za, alpha, beta, zb) => beta + PI - PI / zb + za / zb * (beta - alpha);      // зуб против впадины: как стоит вторая шестерня, если первая повёрнута на alpha, а вторая от неё в стороне beta
const near = (a, ref, step) => a + Math.round((ref - a) / step) * step;
const WOUND = Z.ax / Z.cr * Z.w / Z.s, DRIVE = Z.d / Z.p * Z.cr / Z.ax, FULL = 2.4;      // оборотов пружины на оборот колёс назад; оборотов колёс на оборот пружины; сколько оборотов берёт пружина
function gear(z, bore, o = 0) {
  const s = new T.Shape(), rp = z * m / 2, st = TAU / z; for (let i = 0; i < z; i++) { const c = o + i * st; [[-.35, -.58], [-.235, 0], [-.12, .47], [.12, .47], [.235, 0], [.35, -.58]].forEach(([k, h], j) => s[i + j ? 'lineTo' : 'moveTo'](Math.cos(c + k * st) * (rp + h), Math.sin(c + k * st) * (rp + h))); } s.closePath(); if (bore) s.holes.push(hole(0, 0, bore)); return s;
}
const flat = (s, h, b = .1, n = 16) => { const g = ext(s, h, b, n); g.rotateX(-PI / 2); return g; };      // контур на плане → плита высотой h; y контура смотрит в −z
const slotArc = (cx, cy, R, a0, a1, w, Q = T.Path) => { const p = new Q(), n = 10, e = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r], c0 = e(a0, R), c1 = e(a1, R); const pts = []; for (let i = 0; i <= n; i++) pts.push(e(mix(a0, a1, i / n), R + w)); for (let i = 1; i < 8; i++) { const t = a1 + i / 8 * PI; pts.push([c1[0] + Math.cos(t) * w, c1[1] + Math.sin(t) * w]); } for (let i = n; i >= 0; i--) pts.push(e(mix(a0, a1, i / n), R - w)); for (let i = 1; i < 8; i++) { const t = a0 + PI + i / 8 * PI; pts.push([c0[0] + Math.cos(t) * w, c0[1] + Math.sin(t) * w]); } pts.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](...q)); p.closePath(); return p; };
const slotA = (w, Q) => slotArc(...C, RA, -A0 - .012, -A1 + .012, w, Q), slotB = (w, Q) => slotArc(...S, RB, PI + B1 - .012, PI + B0 + .012, w, Q);

/* ---------- размеры моторчика ---------- */
const X0 = -31, X1 = 3.4, HZ = 11.4, WALL = .9, PINS = [[-29.1, 9.1], [1.3, 9.1], [1.3, -9.1], [-29.1, -9.1], [-16.6, -9.4]], EAR = [5, 0], TAIL = [-27.6, 0], CH = 9.1, NOTCH = 8;
const plan = (d = 0, r = 4) => rounded(X0 + d, -HZ + d, X1 - d, HZ - d, r - d), holed = (s, ...h) => { s.holes.push(...h); return s; }, pinHoles = r => PINS.map(([x, z]) => hole(x, -z, r));
// стенка по контуру с разрывом от a до b: две скобы
function band(a, b) { const c = (o, r, s) => { const X = s > 0 ? X1 - o : X0 + o, q = [], R = r - o, H = HZ - o; for (let i = 0; i <= 8; i++) { const t = i / 8 * PI / 2; q.push([X - s * (R - Math.sin(t) * R), H - R + Math.cos(t) * R]); } for (let i = 0; i <= 8; i++) { const t = i / 8 * PI / 2; q.push([X - s * (R - Math.cos(t) * R), -H + R - Math.sin(t) * R]); } return q; }; return [[1, b], [-1, a]].map(([s, x]) => poly([[x, HZ], ...c(0, 4, s), [x, -HZ], [x, -HZ + WALL], ...c(WALL, 4, s).reverse(), [x, HZ - WALL]])); }
const groove = i => i / NOTCH * TAU - .2 * TAU;
// стенка камеры: круг с полукруглыми выемками, в одной сидит загнутый конец пружины
const chamber = () => { const s = new T.Shape().absarc(0, 0, 10.35, 0, TAU, false), p = new T.Path(), n = 240; for (let i = 0; i < n; i++) { const a = -i / n * TAU; let r = CH; for (let j = 0; j < NOTCH; j++) { const x = CH * Math.atan2(Math.sin(a - groove(j)), Math.cos(a - groove(j))); if (Math.abs(x) < .8) r = Math.max(r, CH + Math.sqrt(.64 - x * x) - .06); } p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); s.holes.push(p); return s; };

/* ---------- пружина: стальная лента с толщиной ----------
   t = 0 — внутренний конец в захвате вала, t = 1 — наружный, загнут в выемку камеры */
const LEAF = 300, TH = .16, TALL = 4;
class Leaf {
  constructor(mat) { const g = this.g = new T.BufferGeometry(), n = LEAF, ix = []; this.p = new Float32Array(n * 24); this.q = new Float32Array(n * 24); for (let i = 0; i < n - 1; i++) for (let j = 0; j < 4; j++) { const a = i * 8 + j * 2, b = a + 8; ix.push(a, a + 1, b, b, a + 1, b + 1); } g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.BufferAttribute(this.q, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 16), 2)); g.setAttribute('grain', new T.BufferAttribute(new Float32Array(n * 32), 4)); g.setIndex(ix); this.mesh = new T.Mesh(g, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; }
  set(r0, r1, turns, inner, pow) {      // inner — угол внутреннего конца; наружный получается сам: inner − turns·2π
    const key = [r0, r1, turns, inner, pow].map(v => v.toFixed(4)).join(); if (key === this.key) return; this.key = key; const { p, q } = this, n = LEAF, h = TALL / 2;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), tail = clamp((t - .985) / .015, 0, 1), head = clamp((.012 - t) / .012, 0, 1), a = inner - t * turns * TAU, r = r0 + (r1 - r0) * t ** pow + tail * .75 - head * .5, c = Math.cos(a), s = Math.sin(a), j = i * 24, put = (k, rr, y, nx, ny) => { p[j + k * 3] = c * rr * K; p[j + k * 3 + 1] = y * K; p[j + k * 3 + 2] = -s * rr * K; q[j + k * 3] = c * nx; q[j + k * 3 + 1] = ny; q[j + k * 3 + 2] = -s * nx; };
      put(0, r + TH, h, 1, 0); put(1, r + TH, -h, 1, 0); put(2, r + TH, -h, 0, -1); put(3, r - TH, -h, 0, -1); put(4, r - TH, -h, -1, 0); put(5, r - TH, h, -1, 0); put(6, r - TH, h, 0, 1); put(7, r + TH, h, 0, 1);
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; this.g.boundingSphere = new T.Sphere(V(0, 0, 0), 1.5 * r1 * K); this.g.boundingBox = null;
  }
}
const LOOSE = { r: 12.6, n: 3.1 }, REST = 4.2;      // распущенная шире камеры; в камере при спущенном заводе витков REST

/* ---------- краски ---------- */
function looks(M) {
  if (M.bodyP) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .57, .6], ...o }), plastic = (tint, o) => matcap('porcelain', { tint, shade: [.6, .6, .66], ...o });
  Object.assign(M, {
    bodyP: paint(0xc9150e, { shade: [.55, .5, .52] }), boxP: plastic([.8, .84, .88]), boxC: plastic([.88, .92, .96]), midP: plastic([.66, .71, .78]), tubP: matcap('rubber', { tint: [2.1, 2.1, 2.2], shade: [.6, .6, .62] }),
    crownP: plastic([1.04, 1.02, .94]), mainP: plastic([1.08, .8, .2]), floatA: plastic([.22, .52, .95]), floatB: plastic([1.05, .36, .12]), drivP: met('gilt', [.05, .03, 30], { tint: [1.2, 1.06, .8] }),
    steelP: met('ground', [.05, .025, 40]), leafP: met('satin', 0, { tint: [.82, .86, .95], side: T.DoubleSide }), rimP: met('rhodium', 0, { tint: [1.08, 1.08, 1.1] }), tyreP: matcap('rubber', { shade: [.6, .6, .6] }), whiteP: plastic([1.02, 1, .95]), polish: M.polish || met('polish', [.08, .03, 30]),
    clearP: matcap('ground', { glass: true, color: 0xcfe2ea, transparent: true, opacity: .5, depthWrite: false, side: T.DoubleSide }), lampP: met('rhodium', 0, { tint: [1.1, 1.1, 1.06] }), tailP: matcap('ruby', { tint: [1.5, 1.2, 1.2] }), seamP: paint(0x4a0805), grilP: matcap('rubber', { tint: [.8, .8, .85] }), shirtP: paint(0x1d5fae), helmP: paint(0xf4efe2, { shade: [.66, .66, .7] }), faceP: matcap('porcelain', { map: face(), shade: [.7, .66, .66] }), woodP: matcap('wood', { map: M.maple.map, lacquer: true, shade: [.56, .5, .46] }),
    numP: matcap('porcelain', { map: roundel(), shade: [.68, .68, .72], side: T.DoubleSide }), scarfP: paint(0xf2c230),
    inkP: inked(900, 300, (g, w, h) => { g.font = `800 92px ${FACE}`; g.fillText('PULL BACK, LET GO', w / 2, 92, w - 60); g.font = `600 46px ${FACE}`; g.fillText('Not for use near sleeping cats', w / 2, 206, w - 90); }, [.62, .63, .66]),
  });
}
const roundel = () => texture(512, 512, (g, w) => { const c = w / 2; g.fillStyle = '#17181b'; g.fillRect(0, 0, w, w); g.fillStyle = '#f6f2e8'; g.beginPath(); g.arc(c, c, w * .455, 0, TAU); g.fill(); g.fillStyle = '#17181b'; g.beginPath(); g.moveTo(138, 118); g.lineTo(378, 118); g.lineTo(378, 178); g.lineTo(258, 404); g.lineTo(176, 404); g.lineTo(294, 190); g.lineTo(138, 190); g.closePath(); g.fill(); }, { repeat: false });
// лицо водителя-кегельки: очки подняты на шлем, усы, румянец
const face = () => texture(1024, 512, (g, w, h) => {
  g.fillStyle = '#f0c49c'; g.fillRect(0, 0, w, h); const c = w / 2; for (const s of [-1, 1]) { const q = g.createRadialGradient(c + s * 96, 306, 4, c + s * 96, 306, 44); q.addColorStop(0, 'rgba(226,96,76,.62)'); q.addColorStop(1, 'rgba(226,96,76,0)'); g.fillStyle = q; g.fillRect(c + s * 96 - 50, 250, 100, 110); g.fillStyle = '#1b1614'; g.beginPath(); g.ellipse(c + s * 50, 252, 13, 19, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(c + s * 50 - 4, 245, 5, 0, TAU); g.fill(); g.strokeStyle = '#5b3218'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(c + s * 32, 216 - 4); g.quadraticCurveTo(c + s * 52, 204, c + s * 74, 216); g.stroke(); }
  g.fillStyle = '#5b3218'; g.beginPath(); g.moveTo(c, 300); g.bezierCurveTo(c - 26, 288, c - 64, 304, c - 92, 288); g.bezierCurveTo(c - 80, 330, c - 28, 334, c, 316); g.bezierCurveTo(c + 28, 334, c + 80, 330, c + 92, 288); g.bezierCurveTo(c + 64, 304, c + 26, 288, c, 300); g.fill(); g.strokeStyle = '#8f3a2a'; g.lineWidth = 7; g.beginPath(); g.arc(c, 316, 34, .5, PI - .5); g.stroke();
}, { repeat: false });
const noGrain = g => { g.setAttribute('grain', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); return g; }, skin = (g, mat) => { const o = new T.Mesh(noGrain(g), mat); o.castShadow = o.receiveShadow = true; return o; }, group = (...a) => { const g = new T.Group(); g.add(...a); return g; };
const shift = (o, h) => { const g = new T.Group(); o.position.set(-h[0], -h[1], -h[2]); g.add(o); return g; };      // деталь начерчена в координатах машинки, а начало у неё своё

/* ---------- детали ---------- */
const HOME = {
  lower: at(-14, 6.6), spring: at(S[0], 7.1), axle: at(...REAR), middle: at(-14, 10.4), crown: at(C[0], 12.8), pinA: at(spotA(.5).x, 12.8, spotA(.5).z), main: at(S[0], 12.8), pinB: at(spotB(0).x, 14.55, spotB(0).z), lid: at(-14, 14),
  chassis: at(0, 4), faxle: at(...FRONT), wheelR: at(...REAR, 16.5), wheelL: at(...REAR, -16.5), fwheels: at(...FRONT), tyres: at(0, 8), driver: at(SEAT[0], 7), body: at(0, 11), screen: at(17, 17), sticker: at(10, 13),
};
const wheel = (M, R, w, s) => {      // обод наружу в сторону s
  const q = B(), h = w / 2, r = R - .1; q.add(lathe([[r - .75, -h], [r - .1, -h], [r, -h + .15], [r - .12, -h + .6], [r - .12, h - .6], [r + .25, h - .3], [r + .25, h - .05], [r, h + .1], [r - .5, h], [r - .9, h - .5], [r - .9, h - 1.6], [r - .75, -h]], 'z', 56), 'rimP');
  const p = new T.Shape(), n = 5; for (let i = 0; i < n; i++) { const a = i / n * TAU, e = [[-.36, 1.9], [-.2, 2.7], [-.17, r - .6], [.17, r - .6], [.2, 2.7], [.36, 1.9]]; e.forEach(([k, l], j) => { const w = j === 2 || j === 3 ? k * 1.25 : k; p[i + j ? 'lineTo' : 'moveTo'](Math.cos(a + w) * l, Math.sin(a + w) * l); }); } p.closePath(); p.holes.push(hole(0, 0, 1.03));
  q.add(ext(p, 1.3, .28, 10), 'rimP', [0, 0, h - 1.9]).add(tube(1.03, 2.2, -h, h - 1.2, 'z', 32, .2), 'rimP').add(lathe([[1.03, h - 1.3], [2, h - 1.3], [2, h - .7], [1.7, h - .35], [1.03, h - .3]], 'z', 6), 'rimP').add(tube(r - 1.3, r - .8, -h + .2, h - 2.6, 'z', 40, .05), 'grilP'); for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * TAU; q.add(cyl(.3, .3, .5, 'z', 10), 'dark', [Math.cos(a) * 1.55, Math.sin(a) * 1.55, h - 1.05]); }
  const o = q.done(M); if (s < 0) o.rotation.y = PI; return group(o);
};
const tyre = (M, R, ri, w) => { const h = w / 2, t = R - ri, p = [[ri, -h + .5], [ri + .5, -h], [ri + t * .55, -h - .02], [R - .7, -h + .35], [R - .15, -h + .9], [R, -h + 1.5]]; for (const x of [-h * .36, 0, h * .36]) p.push([R, x - .24], [R - .4, x - .16], [R - .4, x + .16], [R, x + .24]); p.push([R, h - 1.5], [R - .15, h - .9], [R - .7, h - .35], [ri + t * .55, h + .02], [ri + .5, h], [ri, h - .5], [ri, -h + .5]); return B().add(lathe(p, 'z', 56), 'tyreP').add(tube(ri + t * .3, ri + t * .52, h - .1, h + .06, 'z', 56, .03), 'whiteP').add(tube(ri + t * .3, ri + t * .52, -h - .06, -h + .1, 'z', 56, .03), 'whiteP').done(M); };
const TY = [[REAR, 8.5, 6.1, 7.6, 16.5], [FRONT, 7.5, 5.3, 6.4, 16.1], [FRONT, 7.5, 5.3, 6.4, -16.1], [REAR, 8.5, 6.1, 7.6, -16.5]];
const rollOn = (o, k) => o.userData.list.forEach((t, i) => { const [a, , , , z] = TY[i], u = k[i], w = Math.sin(clamp(u, 0, 1) * PI); t.position.set(a[0] * K, a[1] * K - HOME.tyres[1], (z + Math.sign(z) * (1 - ease(u)) * 8.6) * K); t.scale.set(1 + w * .06, 1 + w * .09, 1 - w * .05); t.rotation.set(w * .22 * Math.sign(z), 0, 0); });
const pushOn = (o, k) => o.userData.list.forEach((t, i) => { t.position.z = (i ? -1 : 1) * (16.1 + (1 - ease(k[i])) * 6.2) * K; });
const MAKE = {
  lower: M => {
    const q = B(), [ax, ay] = REAR; q.add(flat(holed(plan(), hole(S[0], 0, .9), hole(TAIL[0], 0, .75)), 1), 'boxP', [0, 4.1, 0]).add(flat(holed(plan(), plan(WALL)), 2.9, .08), 'boxP', [0, 5.95, 0]); for (const s of band(ax - 2.4, ax + 2.4)) q.add(flat(s, 2.4, .08), 'boxP', [0, 8.5, 0]);
    const u = new T.Shape(); u.moveTo(-2.5, -1.3); u.lineTo(2.5, -1.3); u.lineTo(2.5, 1.2); u.lineTo(1.08, 1.2); u.lineTo(1.08, 0); u.absarc(0, 0, 1.08, 0, -PI, true); u.lineTo(-1.08, 1.2); u.lineTo(-2.5, 1.2); u.closePath(); for (const s of [1, -1]) q.add(ext(u, 1.5, .1, 14), 'boxP', [ax, ay, s * (HZ - .75)]);
    q.add(flat(chamber(), 5.1, .06, 60), 'boxP', [S[0], 7.15, 0]).add(tube(.9, 2.3, 4.5, 5.1, 'y', 32, .1), 'boxP', [S[0], 0, 0]).add(tube(.75, 2, 4.5, 7.2, 'y', 28, .1), 'boxP', [TAIL[0], 0, 0]); for (const [x, z] of PINS) q.add(tube(.7, 1.35, 4.5, 9.65, 'y', 24, .1), 'boxP', [x, 0, z]);
    q.add(flat(holed(rounded(X1 - 1.4, -3, EAR[0] + 2.2, 3, 1.9), hole(EAR[0], 0, .75)), 1.6), 'boxP', [0, 4.4, 0]).add(cyl(1.7, 1.7, 2.2, 'y', 28), 'boxP', [EAR[0], 6.3, 0]).add(cyl(1.4, 1.4, 1.8, 'y', 24), 'boxP', [TAIL[0], 6.3, 0]); for (const z of [-4.5, 4.5]) q.add(brick(6, 2.6, .7), 'boxP', [-27, 5.8, z]); return shift(q.done(M), HOME.lower);
  },
  spring: M => { const l = new Leaf(M.leafP), o = group(l.mesh); o.userData.leaf = l; coil(o, 0, 0, 0); return o; },
  axle: M => { const q = B().add(cyl(.98, .98, 28, 'z', 28), 'steelP').add(ext(gear(Z.ax, .9), 2.6, .12, 10), 'drivP', [0, 0, -6]).add(tube(.9, 2, -9.4, -7.4, 'z', 28, .15), 'drivP').add(tube(.9, 1.9, 9, 9.8, 'z', 28, .12), 'drivP'); for (const s of [1, -1]) q.add(knurl(1.05, -2.6, 2.6, 16, 6, .16), 'steelP', [0, 0, s * 16.4]).add(cyl(.98, .7, .5, 'z', 24), 'steelP', [0, 0, s * 19.2], [s > 0 ? 0 : PI, 0, 0]).add(cyl(.98, .98, .4, 'z', 24), 'steelP', [0, 0, s * 13.9]); return q.done(M); },
  middle: M => { const q = B().add(flat(holed(plan(), hole(S[0], 0, 3.1), rounded(C[0] - 4, 3.9, C[0] + 4, 8.4, .8, T.Path), slotA(.8), ...pinHoles(.72)), 1, .1, 24), 'midP', [0, 10.2, 0]).add(flat(holed(slotA(1.75, T.Shape), slotA(.8)), 1.3, .12), 'midP', [0, 11.25, 0]).add(cyl(1, 1, 5.6, 'y', 28), 'midP', [C[0], 13.2, 0]).add(tube(.95, 2, 10.6, 11.1, 'y', 32, .15), 'midP', [C[0], 0, 0]).add(tube(3.1, 4, 10.6, 11.3, 'y', 48, .15), 'midP', [S[0], 0, 0]); q.add(cyl(.8, .9, .2, 'y', 24), 'midP', [S[0], 10.75, 10.2]).add(cyl(.48, .48, .1, 'y', 18), 'mark', [S[0], 10.86, 10.2]); return shift(q.done(M), HOME.middle); },
  crown: M => { const q = B().add(flat(gear(Z.w, 1.06), 1.4, .1), 'crownP', [0, .02, 0]).add(flat(gear(Z.p, 1.06), 1.35, .1), 'crownP', [0, 1.75, 0]).add(tube(1.06, 1.85, .6, 1.2, 'y', 28, .08), 'crownP').add(tube(1.06, 2.2, -1.6, -.6, 'y', 28, .12), 'crownP').add(tube(7.05, 7.35, -.98, -.6, 'y', 64, .05), 'crownP').add(cyl(.42, .42, .1, 'y', 14), 'dark', [4.6, .72, 0]); const t = ext(poly([[-.56, .1], [.56, .1], [.36, -.57], [.18, -1.06], [-.18, -1.06], [-.36, -.57]]), 2.15, .08); for (let i = 0; i < Z.cr; i++) { const a = i / Z.cr * TAU; q.add(t, 'crownP', [Math.cos(a) * 6, -.72, -Math.sin(a) * 6], [0, a + PI / 2, 0]); } return q.done(M); },
  pinA: M => B().add(flat(gear(Z.f), 1.35, .1), 'floatA').add(cyl(.74, .74, 4.1, 'y', 22), 'floatA', [0, -1.05, 0]).add(cyl(1.35, 1.35, .3, 'y', 22), 'floatA', [0, -.75, 0]).add(cyl(.9, .9, .12, 'y', 20), 'dark', [0, .66, 0]).done(M),
  pinB: M => B().add(flat(gear(Z.f), 1.25, .1), 'floatB').add(cyl(.74, .74, 2.7, 'y', 22), 'floatB', [0, 1.1, 0]).add(cyl(1.4, 1.4, .4, 'y', 22), 'floatB', [0, -.75, 0]).done(M),
  main: M => {
    const q = B(), w = gear(Z.d); for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * TAU; w.holes.push(slotArc(0, 0, 5.9, a - .36, a + .36, 1.15)); } q.add(flat(w, 1.25, .1), 'mainP', [0, 1.75, 0]).add(flat(gear(Z.s), 1.4, .1), 'mainP', [0, 0, 0]).add(cyl(3.6, 3.6, .6, 'y', 32), 'mainP', [0, .9, 0]).add(cyl(2.3, 2.3, 2.6, 'y', 32), 'mainP', [0, -2, 0]);
    const c = new T.Shape(), n = 26, a0 = .34; for (let i = 0; i <= n; i++) { const a = a0 + (TAU - 2 * a0) * i / n; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 2.3, Math.sin(a) * 2.3); } for (let i = n; i >= 0; i--) { const a = a0 + (TAU - 2 * a0) * i / n; c.lineTo(Math.cos(a) * 1.35, Math.sin(a) * 1.35); } c.closePath();      // захват: кольцо с прорезью, в неё входит внутренний конец пружины
    q.add(flat(c, 4.3, .08), 'mainP', [0, -5.35, 0]).add(cyl(.85, .85, 9, 'y', 22), 'mainP', [0, -4.6, 0]).add(cyl(.82, .82, 1.6, 'y', 22), 'mainP', [0, 3, 0]).add(cyl(1.6, 1.6, .3, 'y', 24), 'mainP', [0, 2.5, 0]).add(cyl(.5, .5, .1, 'y', 16), 'mark', [0, 2.4, 8]); return q.done(M);
  },
  lid: M => {
    const q = B().add(flat(holed(plan(), hole(S[0], 0, .88), hole(C[0], 0, 1.06), slotB(.8)), .9, .42, 24), 'boxC', [0, 16.05, 0]).add(flat(holed(plan(), plan(WALL)), 4.95, .1), 'boxC', [0, 13.2, 0]).add(tube(.88, 1.9, 16.4, 16.8, 'y', 32, .12), 'boxC', [S[0], 0, 0]).add(tube(1.06, 2, 16.4, 16.8, 'y', 32, .12), 'boxC', [C[0], 0, 0]).add(flat(holed(slotB(1.6, T.Shape), slotB(.8)), .4, .08), 'boxC', [0, 16.6, 0]);
    for (const [x, z] of PINS) q.add(cyl(1.35, 1.35, 5, 'y', 24), 'boxC', [x, 13.2, z]).add(lathe([[0, 5], [.4, 5], [.64, 5.4], [.64, 11], [0, 11]], 'y', 20), 'boxC', [x, 0, z]).add(cyl(.62, .62, .06, 'y', 20), 'dark', [x, 16.5, z]); return inside(shift(q.done(M), HOME.lid));
  },
  chassis: M => {
    const q = B(), h = 1, y = 3.05, sh = a => poly(a.flatMap(([x, z]) => [[x, z]]).concat(a.slice().reverse().map(([x, z]) => [x, -z]))); q.add(flat(holed(sh([[-36, 9.5], [-34, 12.2], [-13, 12.2], [-11.6, 13.2], [13.6, 13.2], [15, 12.2], [22.85, 12.2]]), hole(TAIL[0], 0, .8), hole(EAR[0], 0, .8)), h), 'tubP', [0, y, 0]).add(flat(sh([[25.15, 12.2], [33, 12.2], [36.4, 9]]), h), 'tubP', [0, y, 0]);
    for (const p of [TAIL, EAR]) q.add(tube(.8, 1.7, 2.3, 2.6, 'y', 28, .1), 'tubP', [p[0], 0, 0]);
    const c = new T.Shape(); c.moveTo(-5, -5); c.lineTo(-1.15, -5); c.lineTo(-.86, -1.5); c.lineTo(-1.02, -.5); c.absarc(0, 0, 1.02, PI + .5, -.5, true); c.lineTo(.86, -1.5); c.lineTo(1.15, -5); c.lineTo(5, -5); c.lineTo(5, -3.6); c.lineTo(3.2, 1.4); c.quadraticCurveTo(2.7, 2.3, 1.6, 2.3); c.lineTo(-1.6, 2.3); c.quadraticCurveTo(-2.7, 2.3, -3.2, 1.4); c.lineTo(-5, -3.6); c.closePath(); for (const [z, t] of [[11.5, 1.3], [-11.5, 1.3], [4.2, 1.6], [-4.2, 1.6]]) q.add(ext(c, t, .12, 16), 'tubP', [FRONT[0], FRONT[1], z]);      // щёки: ось защёлкивается снизу
    const w = new T.Shape(); w.moveTo(X0 - .2, 3.3); w.lineTo(X1 + .4, 3.3); w.lineTo(X1 + .4, 6.6); w.lineTo(REAR[0] + 3.4, 8.5); w.lineTo(REAR[0] + 1.2, 8.5); w.absarc(...REAR, 1.2, 0, -PI, true); w.lineTo(REAR[0] - 3.4, 8.5); w.lineTo(X0 - .2, 6.6); w.closePath(); for (const s of [1, -1]) q.add(ext(w, .75, .1, 14), 'tubP', [0, 0, s * (HZ + .47)]);
    q.add(brick(.8, 2.4, 20), 'tubP', [X0 - .7, 4.6, 0]).add(tube(1.75, 3.1, 3.4, 7, 'y', 36, .2), 'tubP', [SEAT[0], 0, 0]).add(box(1.2, 2.2, 22, .3), 'tubP', [32.6, 4.4, 0]); for (const z of [8, -8]) q.add(brick(11, 1.6, .8), 'tubP', [13, 4.2, z]); for (const z of [5, -5]) q.add(tube(.75, 1.15, -40.6, -33, 'x', 24, .12), 'rimP', [0, 2.75, z]).add(cyl(.74, .74, .2, 'x', 18), 'dark', [-40, 2.75, z]);
    const ink = new T.Mesh(new T.PlaneGeometry(22 * K, 7.4 * K), M.inkP); noGrain(ink.geometry); ink.rotation.set(PI / 2, 0, 0); ink.position.set(...at(-10, 2.52, 5.6)); ink.userData.noGhost = ink.userData.ink = true; return shift(group(q.done(M), ink), HOME.chassis);
  },
  faxle: M => { const q = B().add(cyl(.95, .95, 27.4, 'z', 28), 'steelP'); for (const s of [1, -1]) q.add(knurl(1.03, -2.2, 2.2, 16, 5, .16), 'steelP', [0, 0, s * 15.9]).add(cyl(.95, .7, .4, 'z', 24), 'steelP', [0, 0, s * 18.3], [s > 0 ? 0 : PI, 0, 0]).add(tube(.9, 1.7, s > 0 ? 5.15 : -6.15, s > 0 ? 6.15 : -5.15, 'z', 28, .12), 'drivP'); return inside(q.done(M)); },
  wheelR: M => wheel(M, 6.1, 7.6, 1), wheelL: M => wheel(M, 6.1, 7.6, -1),
  fwheels: M => { const l = [1, -1].map(s => wheel(M, 5.3, 6.4, s)), o = group(...l); o.userData.list = l; pushOn(o, [1, 1]); return o; },
  tyres: M => { const l = TY.map(([, R, r, w]) => tyre(M, R, r, w)), o = group(...l); o.userData.list = l; rollOn(o, [1, 1, 1, 1]); return o; },
  driver: M => {
    const q = B().add(lathe([[0, -3.4], [1.5, -3.4], [1.7, -3], [1.7, .1], [4.1, .1], [4.5, .6], [4.5, 3.4], [4.1, 5.6], [3, 7.2], [2.2, 7.7], [0, 7.7]], 'y', 48), 'shirtP').add(new T.TorusGeometry(2.5, .85, 12, 36).rotateX(PI / 2), 'scarfP', [0, 7.4, 0]).add(tubePath([[-2.4, 7.4, .8], [-4, 7.2, 1.4], [-5.6, 7.9, 1.1], [-7.2, 7.5, 1.7]], .62, 20, 8), 'scarfP').add(cyl(1.72, 1.72, .5, 'y', 6), 'woodP', [0, -3.2, 0]);
    q.add(lathe([[3.98, .5], [4.3, .3], [4.42, .7], [4.4, 1.6], [3.9, 2.8], [2.8, 3.7], [1.4, 4.35], [0, 4.5]], 'y', 48), 'helmP', [0, 11, 0]).add(new T.TorusGeometry(4.36, .24, 8, 48).rotateX(PI / 2), 'grilP', [0, 12, 0], [0, 0, .12]); q.add(ext(link(0, 0, 3.6, 1.3, 0, 2.9), .5, .15, 24).rotateX(PI / 2), 'grilP', [2.2, 12.3, 0], [0, 0, -.02]).add(tubePath([[4.35, 11.6, 0], [3.75, 13.4, 0], [2.4, 14.95, 0], [0, 15.6, 0], [-2.4, 14.95, 0], [-3.95, 13.4, 0], [-4.45, 11.6, 0]], .42, 40, 8), 'shirtP');
    const h = skin(new T.SphereGeometry(3.95 * K, 40, 28), M.faceP); h.position.y = 10.9 * K; return group(q.done(M), h);
  },
  body: M => {
    const q = B(), o = skin(shellGeo().clone().scale(K, K, K), M.bodyP); for (const s of [1, -1]) { const z = s * 15.2, y = 12.2, n = normal(noseAt(y, z), y, z), x = noseAt(y, z) + 1.15, a = Math.atan2(-n.z, n.x), b = Math.asin(n.y); q.add(lathe([[0, -1.6], [2.1, -1.6], [2.75, -.3], [2.75, .25], [2.45, .4], [2.3, .1], [0, -.9]], 'x', 36), 'lampP', [x, y, z], [0, a, b]).add(lathe([[0, .75], [1.2, .62], [2.3, .1], [2.3, 0], [0, 0]].reverse(), 'x', 32), 'clearP', [x, y, z], [0, a, b]); }
    for (let i = -3; i <= 3; i++) q.add(cyl(.28, .28, 4.4, 'y', 10), 'rimP', [36.2 - Math.abs(i) * .34, 8, i * 1.7]); q.add(brick(.5, 5.8, 18.6), 'grilP', [34.3, 8, 0]);
    for (const s of [1, -1]) { const y = 13.4, z = s * 14.6, x = tailAt(y, z), n = normal(x, y, z), a = Math.atan2(-n.z, n.x); q.add(lathe([[0, 1.5], [.9, 1.3], [1.5, .8], [1.7, 0], [0, 0]].reverse(), 'x', 28), 'tailP', [x, y, z], [0, a, 0]).add(tube(1.6, 2.15, -.4, .7, 'x', 32, .15), 'rimP', [x, y, z], [0, a, 0]); }
    const line = (pts, r = .13) => q.add(tubePath(pts, r, pts.length * 3, 5), 'seamP'), ring = (x0, x1, y0, y1, r) => { const p = rounded(x0, y0, x1, y1, r).getSpacedPoints(48).map(c => [c.x, c.y]); return p; };      // швы дверей, капота и крышки мотора лежат по кузову
    for (const s of [1, -1]) line(ring(-5.2, 8.2, 5.4, 16.2, 2).map(([x, y]) => [x, y, sideAt(x, y, s)])); line(ring(20.6, 35, -7, 7, 2.4).map(([x, z]) => [x, topAt(x, z), z])); line(ring(-34.6, -6, -9.6, 9.6, 2.4).map(([x, z]) => [x, topAt(x, z), z]));
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const x = -31 + i * 2.5, l = [4.6, 6.4, 8.2].map(z => [x, topAt(x, z * s) + .1, z * s]); q.add(tubePath(l, .42, 10, 8), 'bodyP').add(tubePath(l.map(([x, y, z]) => [x - .5, y + .02, z]), .3, 10, 6), 'seamP'); }
    { const x = -8.4, z = -13.6, y = topAt(x, z), n = normal(x, y, z); q.add(lathe([[0, .9], [1.3, .9], [1.5, .7], [1.5, .3], [1.9, .2], [2, -.4], [0, -.4]].reverse(), 'y', 32), 'rimP', [x, y, z], [Math.atan2(n.z, n.y), 0, -Math.asin(n.x)]); }
    q.add(new T.TorusGeometry(2.7, .32, 10, 36).rotateY(PI / 2), 'grilP', [16.4, 14.8, 0], [0, 0, .5]).add(cyl(.4, .4, 5, 'x', 12), 'rimP', [18.4, 13.8, 0], [0, 0, -.5]).add(cyl(.8, .8, .3, 'x', 20), 'rimP', [16.3, 14.85, 0], [0, 0, -.5]);
    return inside(shift(group(o, q.done(M)), HOME.body));
  },
  screen: M => {
    const n = 40, P = [], ix = [], q = B(), e = []; for (let i = 0; i <= n; i++) { const f = mix(-1.32, 1.32, i / n), c = Math.cos(f), s = Math.sin(f), x = 10.6 + 9.2 * c, z = 8.6 * s, y = topAt(x, z) - .35, h = 4.9 * Math.cos(f * .92) ** .55, lean = h * .5; e.push([x, y + .4, z]); for (const [t, d] of [[0, 0], [.5, 0], [1, 0], [1, .5], [.5, .5], [0, .5]]) P.push((x - (lean * t + d) * c), y + h * t, z - (lean * t * .7 + d) * s); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i * 6 + j, b = i * 6 + (j + 1) % 6; ix.push(a, b, a + 6, b, b + 6, a + 6); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); q.add(T.toCreasedNormals(g, .7), 'clearP').add(tubePath(e, .34, 80, 8), 'rimP'); for (const i of [6, 20, 34]) q.add(cyl(.34, .34, .3, 'y', 12), 'rimP', [e[i][0] + .1, e[i][1] + .2, e[i][2]]); return inside(shift(q.done(M), HOME.screen));
  },
  sticker: M => { const l = PUT.map(([r, f]) => decal(K, r, f)), o = group(...l.map(d => { const w = new T.Mesh(d.g, M.numP); w.receiveShadow = true; return w; })); o.userData.list = l; o.children.forEach(w => { w.userData.noGhost = true; }); const see = group(...l.map(d => { const w = new T.Mesh(d.g.clone(), M.numP); w.visible = false; return w; })); see.userData.noBox = true;      // синяя подсказка сразу на своих местах, а лист висит выше
    return group(shift(o, HOME.sticker), shift(see, HOME.sticker)); },
};
const NUM = [[27.6, 0], [1.6, 10.8]], PUT = [[5, (u, v) => [NUM[0][0] - v, topAt(NUM[0][0] - v, -u), -u]], [4.7, (u, v) => [NUM[1][0] + u, NUM[1][1] + v, sideAt(NUM[1][0] + u, NUM[1][1] + v, 1)]], [4.7, (u, v) => [NUM[1][0] - u, NUM[1][1] + v, sideAt(NUM[1][0] - u, NUM[1][1] + v, -1)]]];
// пока лист в руке, три наклейки лежат рядом лицом вверх; k = 1 — каждая у своего места
const SHEET = [[0, -PI / 2, 0], [-PI / 2, 0, 0], [-PI / 2, 0, PI]].map(e => new T.Quaternion().setFromEuler(new T.Euler(...e))), sheet = (o, k) => o.children[0].children[0].children.forEach((w, i) => { const c = V(...PUT[i][1](0, 0)).multiplyScalar(K), q = SHEET[i].clone().slerp(new T.Quaternion(), k); w.quaternion.copy(q); w.position.lerpVectors(V(...at(10 + (i - 1) * 11.4, 26)), c, k).sub(c.applyQuaternion(q)); });
const rub = (o, k) => o.children[0].children[0].userData.list.forEach((d, i) => d.lay(k[i]));
// пружина: load 0 — распущена над камерой, 1 — сидит в камере; wind — сколько оборотов заведено, turn — куда смотрит внутренний конец
function coil(o, load, wind, slip) {
  const l = o.userData.leaf, k = ease(load), out = groove(slip), n = mix(LOOSE.n, REST, k) + wind, w = clamp(wind / FULL, 0, 1); l.mesh.position.y = (1 - k) * 6.4 * K; l.set(mix(4.2, 1.75, k), mix(LOOSE.r, CH - .3, k), n, out + n * TAU, mix(1, mix(.42, 2.1, w ** .8), k));
}

/* ---------- уровень ---------- */
const U = [0, 1, 0], DN = [0, -1, 0], ZP = [0, 0, 1], ZN = [0, 0, -1], v = (az, el, r, x, y, z, h) => ({ az, el, r, t: at(x, y, z), ...(h && { h }) });
const MOTOR = v(-14, 52, 2.3, -13.4, 11, 0, 1.05), BELOW = v(-24, -48, 3.4, -10, 4, 0, 1), RSIDE = v(-18, 14, 2.6, -20, 9, 14, 1), LSIDE = v(-162, 14, 2.6, -20, 9, -14, 1);
const LEVEL = {
  overview: v(-38, 20, 5.1, 0, 11, 0, .9), play: v(85, 14, 9.2, 60, 34, 0, 1.18), idle: 'Wound up and ready to go', wonWait: 3, driver: 'driver',
  trays: [['lower', 'spring', 'axle'], ['middle', 'crown', 'pinA'], ['main', 'pinB', 'lid'], ['chassis', 'faxle', 'wheelR'], ['wheelL', 'fwheels', 'tyres'], ['driver', 'body'], ['screen', 'sticker']],
  parts: {
    lower: { name: 'Motor box, bottom', task: 'Place the bottom of the motor', tip: 'Drag it onto the blue outline', first: 'motor box', snd: 'cshell', take: 'thin', needs: [], ins: [0, 1.8, 0], show: [.7, .35, 0], view: MOTOR },
    spring: { name: 'Flat spring', task: 'Lay the spring over its nest', tip: 'It is too big, that comes next', first: 'spring', snd: 'thin', take: 'steel', needs: ['lower'], ins: [0, 1.6, 0], show: [.8, .2, 0], view: MOTOR, pre: s => { s.load = 0; }, turn: { task: 'Wind the spring into its nest', tip: 'It wants to jump out', hub: at(...[S[0], 13.4]), axis: U, dial: at(S[0], 13.4), r: 1.05, reach: 1.7, turns: 2, dir: 1, hum: 'wwind', tick: 'tooth', clicks: 9, end: 'pcspring', id: 'spring', free: true, view: MOTOR } },
    axle: { name: 'Rear axle', task: 'Drop the rear axle in', tip: 'Brass gear on the far side', first: 'rear axle', snd: 'shaft', take: 'steel', needs: ['lower'], ins: [0, 1.6, 0], show: [.3, .6, 0], view: v(-20, 44, 2.5, -15, 9, 0, 1.05) },
    middle: { name: 'Middle deck', task: 'Close the nest with the deck', tip: 'Now the spring stays put', first: 'middle deck', snd: 'cdoor', take: 'thin', needs: ['spring', 'axle'], ins: [0, 1.6, 0], show: [.7, .35, 0], view: MOTOR },
    crown: { name: 'Crown gear', task: 'Set the crown gear on its post', tip: 'Its teeth point down, at the axle', first: 'crown gear', snd: 'pgear', take: 'thin', needs: ['middle'], ins: [0, 1.6, 0], show: [-.5, .3, 0], view: v(-20, 38, 2.2, -20, 12, 0, 1), rock: { axis: U, d: U, travel: .12, a: .16, n: 5, tick: 'tooth', snd: 'mesh', task: 'Wiggle until the teeth meet', hub: at(C[0], 13, 0) } },
    pinA: { name: 'Blue floating gear', task: 'Put the blue gear in its slot', tip: 'It winds the spring', first: 'blue gear', snd: 'pgear', take: 'thin', needs: ['crown'], ins: [0, 1.4, 0], show: [.6, .3, 0], view: v(-10, 50, 1.9, -15, 12, 3, 1), rock: { axis: U, d: U, travel: .02, a: .062, n: 4, tick: 'tooth', snd: 'pgear', task: 'Slide it along the slot', hub: at(C[0], 13, 0) } },
    main: { name: 'Spring shaft, 36 teeth', task: 'Lower the big yellow gear', tip: 'The fork below grabs the spring', first: 'yellow gear', snd: 'pgear', take: 'thin', needs: ['pinA'], ins: [0, 1.8, 0], show: [-.6, .3, 0], view: MOTOR, align: { axis: U, off: -2.2, key: 'camOff', hub: at(S[0], 15, 0), reach: 1.4, guide: [0, 0, .7], teeth: 36, tick: 'tooth', snd: 'mesh', lift: .28, dir: U, task: 'Turn it until the dots meet', view: v(-10, 48, 2.2, -8, 13, 2, 1), marks: [['main', at(0, 2.5, 8)], ['middle', at(S[0] - HOME.middle[0] / K, .5, 10.2)]] } },
    pinB: { name: 'Red floating gear', task: 'Set the red gear beside it', tip: 'It drives the wheels, and fast', first: 'red gear', snd: 'pgear', take: 'thin', needs: ['main'], ins: [0, 1.4, 0], show: [.6, .3, 0], view: v(-10, 50, 1.9, -17, 14, 3, 1) },
    lid: { name: 'Motor lid', task: 'Put the lid on', tip: 'The red gear pokes through the slot', first: 'lid', snd: 'cdoor', take: 'thin', needs: ['pinB'], ins: [0, 1.6, 0], show: [.7, .35, 0], view: MOTOR, ...click([0, .24, 0], { points: [PINS[0], PINS[1], PINS[2], PINS[3]].map(([x, z]) => ({ p: at(x, 16.6, z), d: U })), task: 'Press all four corners down', time: .24, snd: 'pcsnap' }) },
    chassis: { name: 'Chassis', task: 'Bring the chassis up from below', tip: 'The axle drops into the two notches', first: 'chassis', snd: 'cshell', take: 'case', heavy: true, needs: ['lid'], ins: [0, -1.8, 0], show: [.6, .5, 0], view: v(-30, 16, 4.6, 0, 7, 0, 1), bolts: [TAIL, EAR].map(p => ({ p: at(p[0], 2.3, 0), d: DN, look: 'cross', s: .42, len: 1.1, view: BELOW })) },
    faxle: { name: 'Front axle', task: 'Hold the front axle under it', tip: 'Below the two pairs of cheeks', first: 'front axle', snd: 'shaft', take: 'steel', needs: ['chassis'], ins: [0, -1.6, 0], show: [.3, .6, 0], view: v(-30, -40, 3, 20, 5, 0, 1), ...click([0, -.2, 0], { points: [7.8, -7.8].map(z => ({ p: at(FRONT[0], FRONT[1] - .9, z), d: DN })), task: 'Push it up until it clicks', time: .35, snd: 'pcsnap' }) },
    wheelR: { name: 'Rear wheel', task: 'Offer up a rear wheel', tip: 'Shiny side out', first: 'rear wheel', snd: 'wood', take: 'thin', needs: ['faxle'], ins: [0, 0, 1.5], show: [0, .5, 0], view: RSIDE, tap: { d: ZP, travel: .3, points: [at(...REAR, 20)], size: .34, task: 'Tap the wheel on', snd: 'tap', end: 'pcwheel' } },
    wheelL: { name: 'Other rear wheel', task: 'Now the other side', tip: 'The rough axle end holds it tight', first: 'other rear wheel', snd: 'wood', take: 'thin', needs: ['wheelR'], ins: [0, 0, -1.5], show: [0, 2.6, 0], view: LSIDE, tap: { d: ZN, travel: .3, points: [at(...REAR, -20)], size: .34, task: 'Tap the wheel on', snd: 'tap', end: 'pcwheel' } },
    fwheels: { name: 'Front wheels', task: 'Fit both front wheels', tip: 'Smaller than the rear pair', first: 'front wheels', snd: 'wheel', take: 'thin', needs: ['faxle'], ins: [0, 1.4, 0], show: [.2, .6, 0], view: v(-30, 18, 3.6, 22, 8, 0, 1), fit: o => pushOn(o, [0, 0]), fitted: o => pushOn(o, [1, 1]), press: { points: [{ p: at(...FRONT, 19.4), d: ZP, view: v(-22, 14, 2.6, 22, 8, 12, 1) }, { p: at(...FRONT, -19.4), d: ZN, view: v(-158, 14, 2.6, 22, 8, -12, 1) }], task: 'Push both wheels on', tip: 'With your thumb', time: .4, snd: 'pcwheel', move: pushOn } },
    tyres: { name: 'Four rubber tires', task: 'Bring the rubber tires', tip: 'The fat pair goes to the back', first: 'tires', snd: 'pulley', take: 'thin', needs: ['wheelR', 'wheelL', 'fwheels'], ins: [0, 1.6, 0], show: [.3, .7, 0], view: v(-36, 22, 4.6, 0, 8, 0, 1), press: { points: [[REAR, 21.5, ZP], [FRONT, 20.8, ZP], [FRONT, -20.8, ZN], [REAR, -21.5, ZN]].map(([a, z, d], i) => ({ p: at(...a, z), d, view: i < 2 ? v(-20, 12, 4, 1, 8, 12, 1) : v(-160, 12, 4, 1, 8, -12, 1) })), task: 'Stretch the tires over the rims', tip: 'They snap into place', time: .55, snd: 'pulley', move: rollOn } },
    driver: { name: 'Driver', task: 'Give the car its driver', tip: 'Turned from one piece of maple', first: 'driver', snd: 'wood', take: 'wood', needs: ['chassis'], ins: [0, 1.8, 0], show: [.15, -.6, 0], view: v(-44, 20, 2.9, 10, 13, 0, 1), twist: { d: U, travel: .3, turns: 2, time: 1.5, task: 'Screw the driver into the seat' } },
    body: { name: 'Car body', task: 'Lower the body over it all', tip: 'Mind the driver’s head', first: 'body', snd: 'cshell', take: 'case', heavy: true, needs: ['driver', 'tyres'], ins: [0, 2.6, 0], rail: 2.6, slow: 1, show: [.35, .6, 0], view: v(-38, 24, 5, 0, 13, 0, 1), ...click([0, .3, 0], { points: [[29, 0], [-22, 0]].map(([x, z]) => ({ p: at(x, topAt(x, z), z), d: U })), task: 'Press the nose and the tail', time: .4, snd: 'pcbody' }) },
    screen: { name: 'Windscreen', task: 'Fit the clear windscreen', tip: 'Flies stay outside from now on', first: 'windscreen', snd: 'glasstick', take: 'glass', needs: ['body'], ins: [.6, 1.4, 0], show: [.2, -.7, 0], view: v(-46, 26, 2.8, 14, 17, 0, 1), ...click([.02, .2, 0], { points: [{ p: at(18, 20.5, 0), d: U }], task: 'Press it into its groove', time: .45, snd: 'glasstick' }) },
    sticker: { name: 'Three number stickers', task: 'Place the number seven', tip: 'One on the hood, one on each door', first: 'stickers', snd: 'spaper', take: 'spaper', needs: ['body', 'screen'], ins: [.5, 1.4, 0], show: [1.1, 0, 0], view: v(-42, 26, 4.6, 6, 12, 0, 1), fit: o => { rub(o, [0, 0, 0]); sheet(o, 0); }, pre: (s, tween) => { const o = s.p.sticker.obj; tween(.4, k => sheet(o, ease(k))); }, fitted: o => { rub(o, [1, 1, 1]); sheet(o, 1); }, press: { points: [{ p: at(NUM[0][0], topAt(...NUM[0]) + .3, 0), d: U, view: v(-52, 34, 3, 24, 13, 0, 1) }, { p: at(NUM[1][0], NUM[1][1], sideAt(...NUM[1], 1) + .3), d: ZP, view: v(-14, 12, 3, 2, 11, 12, 1) }, { p: at(NUM[1][0], NUM[1][1], sideAt(...NUM[1], -1) - .3), d: ZN, view: v(-166, 12, 3, 2, 11, -12, 1) }], task: 'Rub all three down', tip: 'No bubbles', time: .75, snd: 'pcrub', move: rub } },
  },
};
LEVEL.order = LEVEL.trays.flat(); LEVEL.start = { touch: true, task: 'Pull the car back and let go', tip: 'Drag it toward you, then lift your finger', hub: at(0, 11, 0), r: 2.4, view: LEVEL.play }; LEVEL.won = ['It runs!', 'A short pull, a long run'];

/* ---------- работа ----------
   s — где машинка на столе, см; pull — на сколько оттянута; turn, wind — вал пружины и сколько на нём завода; qr — задняя ось; eA, eB — в зацеплении ли плавающие шестерни */
const PMAX = 21, PX = 8.6, YAW = .085, WR = .85, WF = .75, AX = [-2.2, 2.4], G = 330, PUSH = 215, DRAG = 41, AIR = .0011, SAVE = 'pullcar';
const PLAY = LEVEL.play, SHOTS = { play: PLAY, loop: v(30, 13, 14.5, 0, 92, 20, 1), jump: v(44, 16, 11.5, 40, 20, 0, 1), inside: v(28, 58, 2.75, -11, 10, 0, 1), cat: v(80, 13, 12.5, 40, 56, 0, 1) }, STEER = [1, 1, .35, .35, .4, 1];
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.best = host.get(SAVE)?.best || 0; this.course = 0; this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, idle: 0, demo: false, camOff: 0, load: 1, slip: 0, qr: 0, qf: 0, turn: groove(0) + REST * TAU, eA: 0, eB: 0, slow: false, runs: 0, over: 0, far: 0, nexted: 0, peeked: false, clock: 0, msg: null, kicks: 0, shot: 'play', auto: 0, last: 0, sv: null, seen: false, bump: 0, bv: 0 }); this.home(); this.b.loop('pcwind', 0); }
  home() { Object.assign(this, { mode: 'ready', s: 0, z: 0, y: 0, v: 0, vy: 0, pitch: 0, roll: 0, pull: 0, want: 0, yaw: 0, c: 0, cz: 0, grab: null, t: 0, wait: 0, u: 0, card: 0 }); }
  stop() { this.running = this.demo = false; }
  run() { this.running = this.demo = true; this.wait = 2; }      // витрина: машинка стоит, иногда приседает назад и дёргается вперёд
  enter() { this.running = true; this.demo = false; this.home(); this.turn = groove(this.slip) + REST * TAU; this.track?.pick(this.course); this.view('play', true); }
  say(t, left = 4) { this.msg = { t, left }; }
  get wind() { return (this.turn - groove(this.slip)) / TAU - REST; }
  progress() { return this.mode === 'go' || this.mode === 'air' || this.mode === 'stop' ? .5 + .5 * clamp(this.s / 90, 0, 1) : clamp(this.pull / 18, 0, 1) * .5; }
  aim() { return [this.s - this.c - .4, 1.5 + this.y, this.z - this.cz]; }
  kick() { if (this.mode === 'stop') return this.again(); if (this.mode !== 'ready' && this.mode !== 'hold') return; this.mode = 'hold'; this.auto = Math.min(18.5, (this.auto || 0) + 7); this.want = this.auto; if (++this.kicks % 3 === 0) this.free = .35; }
  view(n, now) { if (this.shot === n && !now) return; const a = SHOTS[this.shot], own = this.sv && Math.abs(Math.atan2(Math.sin(this.sv.az - a.az * PI / 180), Math.cos(this.sv.az - a.az * PI / 180))) > .4; this.shot = n; const q = SHOTS[n]; this.b.look(own && !now ? { r: q.r, t: q.t, h: q.h } : q); }
  next() { if (this.mode === 'go' || this.mode === 'air' || this.mode === 'loop') return this.say('Let it finish the run', 2.5); this.nexted++; this.course = (this.course + 1) % NAMES.length; this.run0 = 0; if (this.mode === 'stop') this.again(); this.swap = true; this.say(HINT[this.course], 5); }
  again() { if (this.mode !== 'stop') return; this.mode = 'home'; this.t = 0; this.from = [this.s, this.z, this.y, this.c, this.yaw, this.pitch, this.roll]; this.len = clamp(this.s / 230, .55, .95); this.b.sound('carb', .25, 1.3); }

  // колёса прокатились на ds сантиметров: что при этом делает моторчик
  spin(ds, dt) {
    const dq = -ds / WR; this.qr += dq; this.qf -= ds / WF; const go = (e, to, sp) => e + clamp(to - e, -sp, sp), step = Math.abs(dq) * 3.2 + dt * 2; let k = 0;
    if (ds < -1e-6) { this.eB = go(this.eB, 0, step); this.eA = go(this.eA, 1, step); if (this.eA > .7) { this.turn += dq * WOUND; k = 1; } if (this.wind > FULL + 1 / NOTCH) { this.slip++; this.over++; this.bv = 9; this.b.sound('pcover', .8, .96 + Math.random() * .08); this.b.buzz(18); this.b.shake(.12); } }
    else if (ds > 1e-6) { this.eA = go(this.eA, 0, step); const on = this.wind > .004; this.eB = go(this.eB, on ? 1 : 0, step); if (on && this.eB > .5) this.turn = Math.max(groove(this.slip) + REST * TAU, this.turn + dq / DRIVE); }
    return k;
  }
  touch(x, y, h) {
    if (this.demo) return null; this.sv = h.view; const C = h.px(V(...this.aim())), d = Math.hypot(C.x - x, C.y - y), a = h.px(V(this.aim()[0] - 1, 1.5, this.z - this.cz)); if (d > Math.max(70, 3.4 * h.ppu)) return null;
    if (this.mode === 'go' || this.mode === 'air' || this.mode === 'loop') return { move() {}, up() {} }; if (this.mode === 'stop') this.again();
    const dir = [a.x - C.x, a.y - C.y], l = Math.hypot(...dir), D = l < h.ppu * .18 ? [0, 1] : dir.map(q => q / l), me = this, k = Math.min(PX, innerHeight * .0118), g = this.grab = { p0: this.mode === 'ready' ? this.pull : 0, move: false, t: 0, dx: 0, dy: 0 }; this.kicks = 0; h.buzz(8);
    return { tap: false, move(X, Y, moved) { if (moved || Math.hypot(X - x, Y - y) > 5) g.move = true; if (!g.move) return; g.dx = X - x; g.dy = Y - y; g.want = clamp(g.p0 + (g.dx * D[0] + g.dy * D[1]) / k, 0, PMAX); const f = D[1] < 0 ? -1 : 1, A = Math.atan2(g.dx * f, g.dy * f), d = Math.atan2(D[0] * f, D[1] * f), z = Math.abs(d) < .7 ? 0 : d, lo = Math.min(d, z) - .16, hi = Math.max(d, z) + .16, q = Math.hypot(g.dx, g.dy) < 30 ? 0 : A > hi ? A - hi : A < lo ? A - lo : 0; g.yaw = -clamp(q / .5, -1, 1) * YAW * STEER[me.course]; }, up() { me.let(); } };
  }
  let() { const g = this.grab; this.grab = null; if (this.mode !== 'hold') return; this.go(); }
  go() {
    this.auto = this.free = 0; this.b.loop('pcwind', 0); if (this.pull < 1.2 || this.wind < .04) { this.mode = 'ready'; this.want = 0; if (!this.demo) this.say('Further back. It should tick', 3); return; }
    this.mode = 'go'; this.msg = null; this.v = 4; this.pulled = this.pull; this.b.sound('pcgo', clamp(.4 + this.wind / FULL * .6, 0, 1), 1.12 - .16 * this.wind / FULL); this.b.buzz(20); this.b.shake(.25); this.t = 0;
  }
  key(k, down, rep) { if (k === 'ArrowLeft' || k === 'ArrowRight') { if (down && (this.mode === 'ready' || this.mode === 'hold')) this.ky = clamp((this.ky || 0) + (k === 'ArrowRight' ? .012 : -.012), -YAW, YAW); return true; } if (k === 'n') { if (down && !rep) this.next(); return true; } if (k !== ' ' && k !== 'ArrowDown') return false; if (down && !rep) { if (this.mode === 'stop') this.again(); this.grab = { p0: 0, move: false, t: 0, yaw: this.ky || 0, keys: true }; } if (!down) this.let(); return true; }
  end(note) {
    this.mode = 'stop'; this.v = 0; this.t = 0; this.last = Math.max(0, Math.round(this.s)); this.runs++; const first = this.last > this.best; if (first) { this.best = this.last; host.set(SAVE, { best: this.best }); } this.far = Math.max(this.far, this.pulled);
    const n = note || this.track?.now.note(); this.told = this.track?.now.note(); this.say(n || (this.last < 40 ? `Only ${this.last} cm. Pull further back` : `${this.last} cm${first && this.runs > 1 ? ', your best so far' : ''}`), 5); if (n) this.tried = (this.tried || new Set()).add(this.course);
    if (this.ready && !this.running && this.last > 36) { this.running = true; this.b.started(); }
  }
  hand(d, t) { const k = TAU * t.turns, r = Math.max(d, -this.load * k); this.load = clamp(this.load + r / k, 0, 1); return r; }
  step(dt) {
    this.clock += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; if (this.demo) return this.show(dt); if (!this.ready && !this.running) return; const real = dt; if (this.slow && (this.mode === 'go' || this.mode === 'air' || this.mode === 'loop' || this.mode === 'stop' && this.t < 1.5)) dt *= .3;
    const tr = this.track ||= new Track(MAT, this.p.lower.obj.parent, this.b), clear = MAT.bodyP.transparent; if (clear !== this.clear) { this.clear = clear; if (clear) this.peeked = true; this.view(clear ? 'inside' : 'play'); }
    const car = this.car ||= {}, s0 = this.s; this.t += dt; this.bv += (-this.bump * 700 - this.bv * 16) * dt; this.bump += this.bv * dt;
    if (this.mode === 'ready' && this.swap) { this.swap = false; tr.pick(this.course); this.b.sound('pcrub', .5); }
    if (this.grab && this.mode === 'ready') { this.mode = 'hold'; }
    if (this.mode === 'hold') {
      const g = this.grab; if (g) { g.t += dt; if (!g.move && g.t > .2) g.want = clamp((g.want ?? g.p0) + dt * 46, 0, 19.4); this.want = g.want ?? this.pull; this.yaw += ((g.keys ? (this.ky || 0) * STEER[this.course] : g.yaw || 0) - this.yaw) * (1 - Math.exp(-dt * 12)); } else if (this.free > 0 && (this.free -= dt) <= 0) return this.go();
      const d = clamp(this.want - this.pull, -90 * dt, 90 * dt) * (1 - Math.exp(-dt * 26)), k = this.spin(-d, dt); this.pull += d; this.s = -this.pull * Math.cos(this.yaw); this.z = -this.pull * Math.sin(this.yaw); const sp = Math.abs(d) / dt; this.sp = mix(this.sp || 0, sp, 1 - Math.exp(-dt * 14)); this.b.loop('pcwind', this.sp > 1.5 ? clamp(.25 + this.sp * .012, 0, .8) * (d > 0 ? 1 : .35) : 0, clamp(.82 + this.sp * .009 - this.wind * .05, .78, 1.25)); const tk = Math.floor(this.pull / 1.2); if (tk !== this.tk) { this.tk = tk; this.b.buzz(3); }
    } else this.sp = 0;
    // едет мелкими шагами: машинка и всё, во что она врезается
    const live = this.mode !== 'home', n = Math.max(1, Math.min(8, Math.ceil(this.v * dt / .9))); if (live) for (let i = 0; i < n; i++) { if (this.mode === 'go') this.drive(dt / n, tr); else if (this.mode === 'air') this.fly(dt / n, tr); else if (this.mode === 'loop') this.loop(dt / n, tr); const on = this.mode === 'go' || this.mode === 'air'; Object.assign(car, { x: this.s, z: this.z, y: this.y, v: on ? this.v : 0 }); tr.step(dt / n, car); if (on) { this.v = car.v; this.s = car.x; if (this.mode === 'go' && this.v <= 0) this.end(); } }
    if (this.mode === 'stop' && this.told !== tr.now.note()) { this.told = tr.now.note(); if (this.told) this.say(this.told, 5); }
    if (this.mode === 'stop' && this.wind > .01) { const w = this.wind; this.turn = Math.max(groove(this.slip) + REST * TAU, this.turn - dt * 9 * clamp(w * 3, .15, 1)); this.eB = 0; }      // упёрлась, а завод ещё есть: колёса подняли, пружина тихо раскрутилась
    if (this.mode === 'stop') { this.t += real - dt; if (this.t > 2.6 && !tr.now.busy && this.running) this.again(); this.pitch *= Math.exp(-dt * 9); }
    if (this.mode === 'home') { const k = clamp(this.t / this.len, 0, 1), e = ease(k), f = this.from; this.s = mix(f[0], 0, e); this.z = mix(f[1], 0, e); this.y = mix(f[2], 0, e) + Math.sin(k * PI) * 4.5; this.yaw = mix(f[4], 0, e); this.pitch = mix(f[5], 0, e) + Math.sin(k * PI) * .12; this.roll = mix(f[6], 0, e); tr.now.reset(Math.min(.999, k)); if (k >= 1) { const g = this.grab; this.home(); this.grab = g; tr.now.reset(1); this.b.sound('ktac', .35, .8); this.turn = groove(this.slip) + REST * TAU; } }
    // стол едет за машинкой: при рывке она уходит вперёд, потом камера догоняет
    const eye = this.mode === 'home' ? null : tr.now.stare || this.mode === 'stop' && tr.now.follow, lead = this.mode === 'hold' ? this.s * (clear ? 1 : clamp(.25 + .3 * (innerWidth / innerHeight - .46), .25, .8)) : this.mode === 'loop' ? LOOP.x : eye ? eye[0] : this.s, side = this.mode === 'hold' ? 0 : eye ? eye[1] : this.z;
    this.cz += (side - this.cz) * (1 - Math.exp(-real * 6)); this.c += (lead - this.c) * (1 - Math.exp(-real * (this.mode === 'home' ? 12 : clear ? 30 : this.shot === 'play' ? 6.5 : this.shot === 'cat' ? 5 : 15)));
    this.card += ((this.mode === 'hold' ? 1 : 0) - this.card) * (1 - Math.exp(-real * 10)); tr.aim(this.card, this.yaw);
    if (!clear) this.view(this.mode === 'loop' ? 'loop' : tr.now.stare ? 'cat' : tr.i === 2 && this.mode !== 'home' && this.mode !== 'ready' && this.mode !== 'hold' && this.s > 22 && this.s < 105 && this.t < 9 ? 'jump' : tr.i === 3 && this.mode === 'go' && this.s > 12 && this.s < LOOP.x + 8 ? 'loop' : 'play');
  }
  force() { const w = this.wind; return w > .004 && this.eB > .5 ? PUSH * (.35 + .65 * w / FULL) : 0; }
  drive(dt, tr) {
    const f = this.force(), up = Math.sin(this.pitch) * 160; this.v += (f - DRAG - this.v * this.v * AIR - up) * dt; if (this.v < 1.2 && this.wind < .01) return this.end(); this.v = Math.max(this.v, this.wind > .004 ? 5 : 0); const ds = this.v * dt; this.s += ds * Math.cos(this.yaw); this.z += ds * Math.sin(this.yaw); this.spin(ds, dt); const n = tr.now;
    if (n.name === 'Loop' && this.s > n.from - 5 && this.s < LOOP.x) { if (!this.rail) { this.rail = Math.abs(this.z) < 2.3 ? 1 : -1; if (this.rail < 0) { this.b.sound('pchit', .8); this.b.shake(.4); this.rail = 0; this.s = n.from - 5 + 1; return this.end('Missed the track. Aim straight'); } } const q = 1 - Math.exp(-dt * 16); this.z -= this.z * q; this.yaw -= this.yaw * q; }
    if (n.name === 'Loop' && this.s >= LOOP.x && this.s < LOOP.x + 3 && !this.u) { this.mode = 'loop'; this.u = this.s - LOOP.x; this.rail = 0; return; }
    let r = n.lip && this.was > 1 && this.s + AX[0] > n.lip - .1 && this.s + AX[0] < n.lip + 3 ? n.top : tr.height(this.s + AX[0], this.z), h = tr.height(this.s + AX[1], this.z); if (n.lip && this.s + AX[1] > n.lip && this.s + AX[0] < n.lip + 3 && r > 1) h = r + (AX[1] - AX[0]) * Math.sin(n.A);
    this.pitch = Math.atan2(h - r, AX[1] - AX[0]); this.y = mix(r, h, -AX[0] / (AX[1] - AX[0]));
    if (n.lip && this.s + AX[0] >= n.lip - .1 && this.s + AX[0] < n.lip + 3 && this.was > 1) { this.mode = 'air'; this.t = 0; this.vy = this.v * Math.sin(n.A); this.v *= Math.cos(n.A); this.x0 = n.lip; this.b.sound('pcsnap', .35, 1.3); } this.was = r;
    if (this.s + NOSE > SLIPPER + 14.5 && Math.abs(this.z) < 4.4) { this.v = 0; this.b.sound('zpuff', .8, .7); this.b.shake(.3); return this.end(`${Math.round(this.s)} cm. Caught by a slipper`); } if (this.s > 212) { this.v *= Math.exp(-dt * 9); if (this.v < 2) return this.end(`${Math.round(this.s)} cm. The very edge of the table`); }
  }
  fly(dt, tr) {
    this.vy -= G * dt; this.y += this.vy * dt; this.s += this.v * Math.cos(this.yaw) * dt; this.z += this.v * Math.sin(this.yaw) * dt; this.pitch -= dt * .62; const f = this.force(); if (f) { this.turn = Math.max(groove(this.slip) + REST * TAU, this.turn - dt * 14); this.qr -= dt * 60; } this.qf -= this.v / WF * dt;
    if (this.y <= 0 && this.vy < 0) { this.y = 0; this.was = 0; this.mode = 'go'; const hard = -this.vy; this.pitch = 0; this.bv = -hard * .02; this.b.sound('pcland', clamp(hard / 50, .4, 1)); this.b.shake(.7); this.b.buzz(30); this.b.smoke(4, [this.s - this.c - 2, .3, this.z - this.cz], .5, .5); tr.now.land?.(this.s + AX[0] - this.x0); }
  }
  loop(dt, tr) {
    const R = LOOP.R, a = this.u / R, f = this.force(); this.v += (f * .6 - 14 * Math.sign(this.v) - (this.u > 0 ? 235 * Math.sin(a) : 0)) * dt; if (this.u < 0) this.v *= Math.exp(-dt * 2.4); if (a > PI * .96) this.v = Math.max(this.v, 16); const ds = this.v * dt; this.u += ds; this.spin(ds, dt); const w = tr.now.path(this.u), sag = .24; this.pitch = w.f; this.s = w.p.x - Math.sin(w.f) * (sag + .22) * (w.f && w.f < TAU ? 1 : 0); this.y = w.p.y + (w.f && w.f < TAU ? Math.cos(w.f) * (sag + .22) : .2); this.z = w.p.z;
    if (this.u < 0 && (this.v > -7 || this.u < -9)) { this.s = LOOP.x + this.u; this.u = this.y = this.pitch = 0; return this.end('Rolled back. Pull until it clicks'); } if (this.u >= tr.now.len) { this.mode = 'go'; this.pitch = 0; this.s = LOOP.x + 3.1; this.z = LOOP.dz; this.yaw = 0; tr.now.looped(); this.b.sound('pcland', .4, 1.2); }
  }
  show(dt) { this.t += dt; const T0 = 7, k = this.t % T0, a = k < 1.1 ? ease(k / 1.1) * .45 : k < 1.42 ? .45 - ease((k - 1.1) / .32) * .65 : k < 2.4 ? -.2 * (1 - ease((k - 1.42) / .98)) : 0, d = a - (this.a0 || 0); this.a0 = a; this.s = -a; this.pitch = k > 1.1 && k < 1.5 ? Math.sin((k - 1.1) / .4 * PI) * .05 : 0; if (d) this.spin(-d, dt); this.c = 0; }
  read() {
    const w = clamp(this.wind / FULL, 0, 1), a = this.mode === 'hold' ? ['Spring', w > .985 ? 'Full' : `${Math.round(w * 100)}%`] : ['Distance', `${Math.max(0, Math.round(this.mode === 'ready' || this.mode === 'home' ? this.last : this.s))} cm`]; const n = this.track?.now; return [a, ['Best', `${this.best} cm`], ...(n ? [n.read()] : [])];
  }
  lesson() {
    if (this.msg && this.mode !== 'hold') return this.msg.t; if (this.mode === 'hold') return this.wind > FULL * .985 ? this.clear ? 'The end of the spring skips along the wall' : 'Click, click. That is all it takes' : this.clear ? 'Blue gear in, red gear out: winding' : this.pull < 10 ? 'Further back, listen to it tick' : 'Let go, or pull until it clicks';
    if (this.mode === 'go' || this.mode === 'air' || this.mode === 'loop') return this.wind > .02 ? this.clear ? 'Red gear in: one turn becomes seven' : 'One turn of the spring, seven of the wheels' : 'Spring is empty, now it just rolls';
    if (!this.runs) return 'Drag the car back, then let go'; if (!this.over) return 'Now pull back until it clicks'; if (!this.nexted) return 'Press Next, something else is in the way'; if (!this.peeked) return 'Look inside and pull back slowly'; return (this.tried?.size || 0) < NAMES.length ? this.tried?.has(this.course) ? 'Again, or press Next' : HINT[this.course] : 'Drag left or right to aim';
  }
  pose(dt) {
    const p = this.p, live = id => p[id].placed && !p[id].loose, still = dt === 0, run = !still && (this.running || this.ready), full = p.axle.placed; if (live('spring')) coil(p.spring.obj, still ? 1 : this.load, still ? 0 : Math.max(0, this.wind), this.slip);
    // вся кинематика от задней оси и вала пружины: зубья встают в зацепление по числу зубьев
    const qr = still ? 0 : this.qr, c = PI / 4 - PI / 24 + qr / 2, ea = still ? 0 : live('main') ? this.eA : .5, A = spotA(ease(ea)), Q = spotB(still ? 0 : ease(this.eB)), turnA = mesh(Z.w, c, A.a, Z.f);
    let s = still ? groove(0) + REST * TAU : this.turn + this.camOff; if (!still && run) { let to = null; if (this.eA > .97) { const b = Math.atan2(-(S[1] - A.z), S[0] - A.x); to = near(mesh(Z.f, turnA, b, Z.s), s, TAU / Z.s); } else if (this.eB > .97) { const b0 = Math.atan2(-(Q.z - C[1]), Q.x - C[0]), f = mesh(Z.p, c, b0, Z.f), b = Math.atan2(-(S[1] - Q.z), S[0] - Q.x); to = near(mesh(Z.f, f, b, Z.d), s, TAU / Z.d); } if (to != null) { this.fix = mix(this.fix || 0, to - s, 1 - Math.exp(-dt * 40)); if (Math.abs(to - s - this.fix) < .004) this.fix = to - s; } s += this.fix || 0; }
    const M4 = new T.Matrix4(), car = new T.Matrix4(), q = new T.Quaternion(), put = (id, quat) => { if (!live(id)) return; const o = p[id].obj; o.quaternion.copy(quat || q.identity()); };
    const spin = (id, ax, a) => { if (live(id)) p[id].obj.quaternion.setFromAxisAngle(ax, a); };
    spin('axle', ZZ, qr); spin('crown', YY, c); spin('main', YY, s); spin('pinA', YY, turnA); spin('pinB', YY, mesh(Z.d, s, Q.a, Z.f)); spin('wheelR', ZZ, qr); spin('wheelL', ZZ, qr); spin('faxle', ZZ, still ? 0 : this.qf);
    if (live('fwheels')) p.fwheels.obj.userData.list.forEach(w => { w.rotation.z = still ? 0 : this.qf; }); if (live('tyres') && (run || still)) p.tyres.obj.userData.list.forEach((w, i) => { w.rotation.z = still ? 0 : i === 0 || i === 3 ? qr : this.qf; });
    const pos = id => id === 'pinA' ? [A.x * K, HOME.pinA[1], A.z * K] : id === 'pinB' ? [Q.x * K, HOME.pinB[1], Q.z * K] : HOME[id]; for (const id of ['pinA', 'pinB']) if (live(id)) p[id].obj.position.set(...pos(id));
    if (run && full) { car.makeRotationFromEuler(new T.Euler(this.roll + this.bump * .25, -this.yaw, this.pitch, 'YZX')).setPosition(this.s - this.c, this.y + Math.max(0, this.bump) * .3, this.z - this.cz); q.setFromRotationMatrix(car); for (const id in p) if (live(id)) { const o = p[id].obj; if (FIXED.has(id)) o.quaternion.identity(); o.position.set(...pos(id)).applyMatrix4(car); o.quaternion.premultiply(q); } this.moved = true; } else if (this.moved && !still) { this.moved = false; for (const id in p) if (live(id)) { p[id].obj.position.set(...pos(id)); if (FIXED.has(id)) p[id].obj.quaternion.identity(); } }
    const shut = run && full && p.sticker.placed && !MAT.bodyP.transparent; for (const id of ['spring', 'middle', 'crown', 'pinA', 'main', 'pinB', 'lid']) if (p[id].placed) p[id].obj.visible = !shut;      // что закрыто кузовом, не рисуется
    this.track?.pose(this.c, this.cz, (this.ready || this.running) && !this.demo && !still, dt || 0);
  }
}
// в режиме «заглянуть внутрь» кузов и крышка почти невидимы: иначе красная эмаль красит шестерни
const thin = (o, M, k) => { o.traverse(c => { if (!c.isMesh) return; const m = c.material; if (m === M.bodyP || m === M.boxC || m === M.seamP) c.onBeforeRender = () => { if (m.transparent) m.opacity = Math.min(m.opacity, k + Math.max(0, m.opacity - .2) / .8 * (1 - k)); }; }); return o; };
const FIXED = new Set(['lower', 'spring', 'middle', 'lid', 'chassis', 'fwheels', 'tyres', 'driver', 'body', 'screen', 'sticker']);
const HINT = ['Knock the cups off the table', 'Tip the first domino', 'Jump over the three blocks', 'The loop needs a full spring', 'Do not wake the cat', 'Dive into the jelly'];
let MAT;

export const pullcar = {
  id: 'pullcar', short: 'Pull-back', still: true, words: { apart: 'The car will come apart into pieces.', go: 'Race', take: 'thin', heavy: 'case' }, name: 'Pull-Back Car', about: 'Pull it back and let it go', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => id === 'body' || id === 'lid' ? thin(MAKE[id](MAT = M), M, id === 'lid' ? .13 : .09) : MAKE[id](MAT = M), home: HOME, Sim, xray: ['bodyP', 'boxC', 'seamP'], body: { c: at(0, 8, 0), w: 8, d: 4.4, low: 1.2 },
  sounds: 'cshell thin case steel xcoil shaft cdoor pgear mesh tooth wood wheel tap pulley glasstick glass spaper rail wwind tight twist creak screw wtight wscrew wrong bell carb ktac zpuff zcotton jclear jding gpad pcwind pcover pcgo pcsnap pcwheel pcspring pcbody pccups pcdomino pchit pcland pcrub'.split(' '), note: 'Short pull, long run: two gear trains share one spring',
  controls: [{ label: 'Next', act: s => s.next() }, { label: 'Look inside' }, { label: 'Slow motion', flip: (s, on) => { s.slow = on; }, get: s => s.slow }],
};
