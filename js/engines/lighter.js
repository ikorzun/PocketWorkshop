// Бензиновая зажигалка с откидной крышкой. Миллиметры: X вправо, Y вверх, Z к зрителю, начало в середине дна корпуса.
// Вкладыш собирают отдельно: трубой вверх, потом переворачивают и набивают снизу. Корпус надевается на него в конце.
import * as T from '../../vendor/three.js';
import { cyl, lathe, brick, ext, tube, hole, rounded, spring, tubePath, inside, click, Build } from '../kit.js';
import { caps, loadCaps, matcap, paint, inked, texture } from '../materials.js';

const PI = Math.PI, TAU = PI * 2, K = .12, V = (x, y, z) => new T.Vector3(x, y, z), ZZ = V(0, 0, 1), Q = a => new T.Quaternion().setFromAxisAngle(ZZ, a);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, at = (x, y, z = 0) => [x * K, y * K, z * K];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

/* ---------- размеры: корпус 38 × 13 × 56, вкладыш 35,6 × 11,4 ---------- */
const W = 38, D = 13, RIM = 36, TOP = 56.4, IW = 35.6, ID = 11.4, TT = 37, CH = TT + 14.6, CY = 26.5;      // TT — крышка бачка, CH — верх трубы, CY — вокруг чего вкладыш переворачивают
const WX = 11.2, WY = TT + 4.7, WR = 4.5, CX = -11.4, CAMY = TT + 3.1, WICK = -.4, TIP = TT + 12.4, PX = -20.3, OPEN = 2.02, MID = OPEN * .5, MOUTH = 3.4;
const over = (x, y, z = 0) => at(-x, 2 * CY - y, z);      // то же место на перевёрнутом вкладыше

/* ---------- краски ---------- */
const FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif', fire = { p: { value: V(0, 0, 0) }, k: { value: 0 } };
// металл рядом с пламенем подсвечен тёплым: цвет добавляется по расстоянию до огня и повороту грани
const warm = m => { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.uniforms.fireP = fire.p; s.uniforms.fireK = fire.k; s.fragmentShader = 'uniform vec3 fireP;uniform float fireK;\n' + s.fragmentShader.replace(/vec3 outgoingLight=([^;]*);/, 'vec3 outgoingLight=$1;{vec3 fl=fireP+vViewPosition;float fq=length(fl);outgoingLight+=vec3(1.,.47,.12)*fireK*(.2+.8*max(0.,dot(normal,fl/fq)))/(1.+fq*fq*.8);if(opacity<.999){float fx=1.-abs(dot(normal,normalize(vViewPosition)));diffuseColor.a*=mix(1.,.3+2.4*fx*fx,(1.-opacity)/.8);}}'); }; return m; };      // в «See inside» стенка прозрачна в лоб и ярче по краям, как стекло
const noise = (w, h, base, k, len, ink = .05) => texture(w, h, g => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < k; i++) { const v = rnd() < .5 ? 0 : 255; g.strokeStyle = `rgba(${v},${v},${v},${ink * (1 + rnd() * 2)})`; g.lineWidth = .6 + rnd() * 1.6; const x = rnd() * w, y = rnd() * h, a = rnd() * 6.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * len, y + Math.sin(a) * len, x + Math.cos(a + 1) * len * 1.6, y + Math.sin(a + 1) * len * 1.6); g.stroke(); } });
const braid = () => texture(256, 512, (g, w, h) => { g.scale(.5, .5); w *= 2; h *= 2; g.fillStyle = '#d9cbae'; g.fillRect(0, 0, w, h); for (let j = -2; j < 66; j++) for (let i = 0; i < 32; i++) { const up = (i + j) % 2; g.save(); g.translate(i * 16 + 8, j * 16 + 8); g.rotate(up ? .7 : -.7); g.fillStyle = (i * 5 + j) % 19 === 0 ? '#c79868' : up ? '#efe6d0' : '#e3d6ba'; g.beginPath(); g.ellipse(0, 0, 11, 5.4, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(90,70,40,.35)'; g.lineWidth = 1.2; g.stroke(); g.restore(); } });
// гравировка: наковальня в шестерне, от неё лучи до рамки. Рисунок один на корпус и крышку, режется по шву
const engraving = (y0, h) => texture(36 * 24, h * 24, g => {
  const S = 24, X = 0, Y = 17.6, path = f => { g.beginPath(); f(); }, one = dark => {
    g.save(); g.scale(S, -S); g.translate(18 + (dark ? 0 : .09), -(y0 + h) - (dark ? 0 : .09)); g.strokeStyle = g.fillStyle = dark ? 'rgba(34,38,46,.86)' : 'rgba(255,255,255,.95)'; g.lineCap = g.lineJoin = 'round';
    g.lineWidth = .34; path(() => g.roundRect(-15.4, 3.6, 30.8, 48.8, 2.2)); g.stroke(); g.lineWidth = .15; path(() => g.roundRect(-14.5, 4.5, 29, 47, 1.5)); g.stroke();
    g.save(); path(() => { g.rect(-13.8, 5.2, 27.6, 45.6); g.arc(X, Y, 11.6, 0, TAU, true); }); g.clip(); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU + TAU / 144; g.lineWidth = i % 3 === 1 ? .3 : .12; path(() => { g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * 50, Y + Math.sin(a) * 50); }); g.stroke(); } g.restore();
    const n = 18, r0 = 9.1, r1 = 10.7; g.lineWidth = .32; path(() => { for (let i = 0; i < n; i++) { const c = i / n * TAU + PI / 2, st = TAU / n; [[-.3, r0], [-.17, r1], [.17, r1], [.3, r0]].forEach(([k, r], j) => g[i + j ? 'lineTo' : 'moveTo'](X + Math.cos(c + k * st) * r, Y + Math.sin(c + k * st) * r)); } g.closePath(); }); g.stroke(); g.lineWidth = .16; path(() => g.arc(X, Y, 7.9, 0, TAU)); g.stroke();
    const anvil = () => { g.moveTo(-6.2, 18.7); g.quadraticCurveTo(-4.2, 18.9, -2.6, 19.4); g.lineTo(4.9, 19.4); g.lineTo(4.9, 17.9); g.quadraticCurveTo(2.6, 17.5, 1.9, 15.9); g.quadraticCurveTo(1.9, 14.7, 3.6, 13.9); g.lineTo(3.9, 12.7); g.lineTo(-3.9, 12.7); g.lineTo(-3.6, 13.9); g.quadraticCurveTo(-1.9, 14.7, -1.9, 15.9); g.quadraticCurveTo(-2.7, 17.3, -6.2, 18.7); g.closePath(); };
    g.lineWidth = .3; path(anvil); g.stroke(); g.save(); path(anvil); g.clip(); g.lineWidth = .13; for (let i = -30; i < 30; i++) { path(() => { g.moveTo(i * .42, 10); g.lineTo(i * .42 + 9, 21); }); g.stroke(); } g.restore();
    for (const [x, y, r] of [[.9, 22.4, 1.9], [-2.4, 21.5, .9], [3.7, 21.3, .8]]) { path(() => { for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 2, q = i % 2 ? r * .24 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }); g.fill(); }
    g.restore();
  }; one(false); one(true);
}, { repeat: false });
const tin = () => texture(512, 640, (g, w, h) => {
  g.fillStyle = '#f2e6c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3261e'; g.fillRect(0, 0, w, 128); g.fillRect(0, h - 96, w, 96); g.fillStyle = '#f2e6c8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 76px ${FACE}`; g.fillText('PETROL', w / 2, 70, w - 60); g.fillStyle = '#b3261e'; g.font = `700 40px ${FACE}`; g.fillText('for lighters', w / 2, 186);
  g.save(); g.translate(w / 2, 352); g.fillStyle = '#e5862a'; g.beginPath(); g.moveTo(0, -128); g.bezierCurveTo(24, -60, 84, -20, 84, 44); g.bezierCurveTo(84, 98, 40, 116, 0, 116); g.bezierCurveTo(-40, 116, -84, 98, -84, 44); g.bezierCurveTo(-84, -4, -34, -30, 0, -128); g.fill(); g.fillStyle = '#f7d77a'; g.beginPath(); g.moveTo(4, -40); g.bezierCurveTo(14, 0, 44, 20, 44, 58); g.bezierCurveTo(44, 90, 20, 104, 0, 104); g.bezierCurveTo(-24, 104, -44, 88, -44, 58); g.bezierCurveTo(-44, 24, -10, 8, 4, -40); g.fill(); g.restore(); g.fillStyle = '#f2e6c8'; g.font = `600 34px ${FACE}`; g.fillText('125 ml', w / 2, h - 48);
}, { repeat: false });
function looks(M) {
  if (M.chromeL) return; const met = (n, grain, o) => warm(matcap(n, { grain, shade: [.56, .57, .6], ...o })), ply = { transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }, cut = (y, h) => warm(matcap('porcelain', { map: engraving(y, h), shade: [.75, .75, .78], ...ply }));
  Object.assign(M, {
    chromeL: met('steel', [.3, .15, 22], { tint: [1.9, 1.92, 1.97] }), insertL: met('satin', [.16, .08, 30], { tint: [1.24, 1.24, 1.27] }), innerL: met('satin', [.16, .08, 30], { tint: [.6, .6, .63] }), stripL: met('ground', [.06, .03, 34]), camL: met('steel', [.12, .06, 30], { tint: [1.3, 1.3, 1.34] }), fileL: met('steel', 0, { tint: [.62, .62, .66] }), rivetL: met('polish', 0), brassL: met('gilt', [.05, .03, 30], { tint: [1.22, 1.08, .82] }), tubeL: met('gilt', [.05, .03, 30], { tint: [1.22, 1.08, .82] }), hingeL: met('polish', [.05, .02, 30]),
    cutBody: cut(1.5, 34), cutLid: cut(RIM + .6, 18.4), cottonL: matcap('porcelain', { map: noise(256, 256, '#fbfaf6', 1100, 13, .016), tint: [1.12, 1.11, 1.08], shade: [.72, .74, .8] }), feltL: matcap('porcelain', { map: noise(256, 256, '#e4dcc6', 2600, 9), shade: [.68, .67, .68] }), wickL: warm(matcap('porcelain', { map: braid(), shade: [.62, .6, .58] })), charL: warm(matcap('rubber', { tint: [.7, .66, .62] })), flintL: matcap('oxide', { tint: [1.5, 1.32, 1.3] }),
    feltInk: inked(660, 200, (g, w, h) => { g.font = `700 62px ${FACE}`; g.fillText('LIFT TO FILL', w * .47, h / 2, w * .72); g.lineWidth = 9; g.beginPath(); g.moveTo(w - 92, h / 2 + 34); g.lineTo(w - 40, h / 2); g.lineTo(w - 92, h / 2 - 34); g.stroke(); }, [.3, .28, .3]), baseInk: inked(1200, 360, (g, w, h) => { g.font = `700 104px ${FACE}`; g.fillText('WINDPROOF', w / 2, 112, w - 120); g.font = `600 62px ${FACE}`; g.fillText('PETROL ONLY  ·  ASSEMBLED BY YOU', w / 2, 262, w - 60); }, [.13, .14, .16]),
    tinL: matcap('porcelain', { map: tin(), tint: [1.08, 1.06, 1.04], shade: [.66, .64, .64] }), tinTop: matcap('alu', { tint: [1.1, 1.1, 1.12] }), spoutL: paint(0xc22a20), dropL: matcap('ground', { glass: true, color: 0xe9d9a0, transparent: true, opacity: .8, depthWrite: false }),
  });
}

/* ---------- кирпичики ---------- */
// Обечайка: скруглённый прямоугольник w × d, протянутый по профилю [отступ внутрь, высота]. Снаружи профиль идёт вверх, внутри вниз; отступ d/2 затягивает торец
const loft = (w, d, r, prof, along = 'y') => {
  const n = 8, ring = o => { const a = w / 2 - o, b = Math.max(0, d / 2 - o), q = Math.min(b, Math.max(.02, r - o)), p = []; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sz, k]) => { for (let i = 0; i <= n; i++) { const t = (k + i / n) * PI / 2; p.push([sx * (a - q) + Math.cos(t) * q, sz * (b - q) + Math.sin(t) * q]); } }); return p; };
  const P = [], ix = [], rows = prof.map(([o, y]) => ring(o).map(([x, z]) => [x, y, z])), m = rows[0].length; rows.forEach(l => l.forEach(q => P.push(...q))); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m; ix.push(a, a + m, b, b, a + m, b + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); const c = T.toCreasedNormals(g, .55), q = c.attributes.position, u = c.attributes.normal, y0 = Math.min(...prof.map(p => p[1])), y1 = Math.max(...prof.map(p => p[1]));
  for (let i = 0; i < q.count; i++) if (Math.abs(u.getZ(i)) > .9 || Math.abs(u.getX(i)) > .9) { const s = Math.sign(u.getZ(i)), z = Math.abs(u.getZ(i)) > .9, v = V(u.getX(i) + (z ? q.getX(i) / w * .5 : 0), u.getY(i) + ((q.getY(i) - y0) / (y1 - y0) - .5) * .5, u.getZ(i) + (z ? 0 : q.getZ(i) / d * .5)).normalize(); u.setXYZ(i, v.x, v.y, v.z); }      // плоские стенки чуть «дышат»: на хроме должен быть перелив, а не ровная заливка
  c.userData.along = along; return c;
};
const arc = (cx, cy, r, a, b, n = 7) => [...Array(n + 1)].map((_, i) => { const t = (a + (b - a) * i / n) * PI / 180; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });
const ribbon = (pts, h) => { const n = pts.length, up = [], dn = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * h / 2, y = (b[0] - a[0]) / l * h / 2; up.push([p[0] + x, p[1] + y]); dn.unshift([p[0] - x, p[1] - y]); }); return new T.Shape([...up, ...dn].map(p => new T.Vector2(...p))); };
const smooth = (pts, n) => new T.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), false, 'centripetal').getPoints(n).map(p => [p.x, p.y]);
// насечка кремнёвого колеса: пирамидки ёлочкой, две половины в разные стороны
const rasp = (r, hw, n, rows, dep) => { const p = [], st = TAU / n, q = (R, i, z) => { const a = i * st + Math.abs(z) * .1; return [Math.cos(a) * R, Math.sin(a) * R, z]; }; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = -hw + j * hw * 2 / rows, b = a + hw * 2 / rows, c = [q(r - dep, i, a), q(r - dep, i + 1, a), q(r - dep, i + 1, b), q(r - dep, i, b)], t = q(r, i + .3, (a + b) / 2); for (let k = 0; k < 4; k++) p.push(...c[k], ...c[(k + 1) % 4], ...t); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
const stick = (M, w, h, mat, x, y, z, rx = 0) => { const o = new T.Mesh(new T.PlaneGeometry(w * K, h * K), M[mat]); o.position.set(x * K, y * K, z * K); o.rotation.x = rx; o.userData.noGhost = o.userData.ink = true; o.receiveShadow = true; return o; };
// заклёпка: шляпка спереди, а сзади хвост расплющивается, только когда её забили
const rivet = (M, rod, r) => { const p = [[0, 0], [r, 0], [r, .25], [r * .8, .62], [r * .4, .85], [0, .9]], o = B().add(cyl(rod, rod, 10.6, 'z', 24), 'rivetL').add(lathe(p, 'z', 28), 'rivetL', [0, 0, 5.2]).done(M), t = o.userData.tail = B().add(lathe(p.map(([a, h]) => [a, -h]).reverse(), 'z', 28), 'rivetL', [0, 0, -5.2]).done(M); t.userData.noBox = true; o.add(t); return o; };
// клок ваты: приплюснутый шар с буграми и торчащими волокнами
const wool = (w, h, d) => M => {
  const g = new T.SphereGeometry(1, 56, 40), p = g.attributes.position, v = V(0, 0, 0), ph = [...Array(12)].map(() => rnd() * 6.3), sq = (x, e) => Math.sign(x) * Math.abs(x) ** e;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const [x, y, z] = [v.x, v.y, v.z], f = 1 - .07 * (1 + Math.sin(x * 7 + ph[0] + Math.sin(y * 5 + ph[1])) * Math.sin(y * 8 + ph[2] + z * 3)) - .035 * (1 + Math.sin(x * 19 + ph[3] + z * 9) * Math.sin(y * 17 + ph[4]) * Math.cos(z * 15 + ph[5])) - .016 * (1 + Math.sin(x * 47 + ph[6]) * Math.sin(y * 43 + ph[7] + x * 21)); p.setXYZ(i, sq(x, .72) * w / 2 * f, sq(y, .8) * h / 2 * f, sq(z, .72) * d / 2 * f); }
  g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 3, u.getY(i) * 2); const b = B().add(g, 'cottonL');
  for (let i = 0; i < 46; i++) { const a = rnd() * TAU, y = (rnd() - .5) * 1.5, r = Math.sqrt(1 - y * y * .4), x0 = sq(Math.cos(a) * r, .72) * w * .44, z0 = sq(Math.sin(a) * r, .72) * d * .41, y0 = y * h * .42, k = 1 + rnd() * 1.4; b.add(tubePath([[x0, y0, z0], [x0 + Math.cos(a) * .5 * k + rnd() - .5, y0 + rnd() * 1.4 - .5, clamp(z0 + Math.sin(a) * .45, -d / 2, d / 2)], [x0 + Math.cos(a) * .4 * k + (rnd() - .5) * 3, y0 + (rnd() - .3) * 2, clamp(z0 + Math.sin(a) * .5, -d / 2, d / 2)]], .06, 8, 3), 'cottonL'); }
  const o = new T.Group(), body = b.done(M); o.add(body); Object.assign(o.userData, { body, h: h * K }); squash(o, 1); return o;
};
const squash = (o, k) => { const u = o.userData; u.k = k; u.body.scale.set(mix(.93, 1, k), mix(1.5, 1, k), 1); u.body.position.y = (k - 1) * .25 * u.h; };      // набивают со стороны дна: на месте только дальний край клока

/* ---------- детали ---------- */
const chimney = () => {      // боковина трубы с ушами: слева под кулачок, справа под колесо
  const s = new T.Shape(), y = TT; s.moveTo(-14, y); s.lineTo(-14, y + 3.1); s.absarc(CX, CAMY, 2.6, PI, PI / 2, true); s.lineTo(-8.3, y + 5.7); s.quadraticCurveTo(-6.1, y + 5.8, -6.1, y + 8); s.lineTo(-6.1, CH); s.lineTo(5.5, CH); s.lineTo(5.5, y + 10.7); s.quadraticCurveTo(5.6, y + 8.3, 8.8, y + 7.3); s.absarc(WX, WY, 2.9, PI * .66, -PI * .1, true); s.lineTo(13.6, y); s.closePath();
  for (const [x, h] of [[-4.2, 11.7], [-.3, 11.7], [3.6, 11.7], [-2.25, 8.1], [1.65, 8.1], [-4.2, 4.5], [-.3, 4.5], [3.6, 4.5]]) s.holes.push(hole(x, y + h, 1.42)); s.holes.push(hole(WX, WY, 1.12), hole(CX, CAMY, .97)); return s;
};
const TAIL = [      // хвост фитиля: свисает из бачка, потом складывается между клочьями ваты
  [[0, 36], [0, 30], [.3, 22], [-.4, 14], [.5, 6], [0, 0], [-1.4, -5], [-1, -10]], [[0, 36], [0, 30], [-1, 25.4], [-9, 24.4], [-12.4, 19], [-7, 10], [-4, 2], [-3.4, -4]],
  [[0, 36], [0, 30], [-3, 25.2], [-14.6, 24.8], [-15, 16], [-6, 14.8], [2, 9], [3.4, 1]], [[0, 36], [0, 30], [-3, 25.2], [-14.6, 24.8], [-14.8, 15.6], [-2, 15.4], [7, 14.6], [7.6, 7.4]]];
const tailAt = t => { const i = Math.min(2, Math.floor(t)), f = t - i; return new T.CatmullRomCurve3(TAIL[i].map((p, j) => V(WICK + mix(p[0], TAIL[i + 1][j][0], f), mix(p[1], TAIL[i + 1][j][1], f), Math.sin(j * 2.1) * .6 * Math.min(1, t + .3)).multiplyScalar(K)), false, 'centripetal'); };
const noGrain = g => { g.setAttribute('grain', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); return g; };
const lift = (o, k) => { o.userData.flap.rotation.z = k * 1.36; }, rivetIn = (o, k) => { const p = o.userData.pin; p.position.z = (1 - k) * 12.6 * K; p.userData.tail.visible = k > .97; };
const MAKE = {
  tank: M => {
    const o = new T.Group(), top = rounded(-IW / 2 + 1.1, -ID / 2 + 1.1, IW / 2 - 1.1, ID / 2 - 1.1, 2.7); top.holes.push(hole(WICK, 0, 1.75), hole(WX, 0, 1.62)); const q = B();
    q.add(loft(IW, ID, 3.8, [[.45, 1.5], [.35, 1.4], [.1, 1.4], [0, 1.5], [0, TT - 1.2], ...arc(1.2, TT - 1.2, 1.2, 172, 90), [1.6, TT], [1.6, TT - .45], [.9, TT - .7], [.45, TT - 1.3], [.45, 1.5]]), 'insertL').add(ext(top, .45, .02, 12), 'insertL', [0, TT - .24, 0], [-PI / 2, 0, 0]);
    for (const s of [1, -1]) q.add(ext(chimney(), .5, .06, 18), 'insertL', [0, 0, s * 4.95]).add(ext(chimney(), .03, 0, 18), 'innerL', [0, 0, s * 4.68]);      // изнутри труба темнее: сквозь отверстия видно, что они сквозные
    q.add(ext(ribbon([[-5.6, 4.95], ...arc(-6.1, 2.55, 2.4, 90, 180), ...arc(-6.1, -2.55, 2.4, 180, 270), [-5.6, -4.95]], .34), CH - TT - .04, .04, 4), 'insertL', [0, (CH + TT) / 2, 0], [PI / 2, 0, 0]); for (const s of [1, -1]) q.add(ext(ribbon(arc(5.5, 2.55, 2.4, 90, -20).map(([x, z]) => [x, z * s]), .5), CH - TT - 9.9, .04, 4), 'insertL', [0, (CH + TT + 9.9) / 2, 0], [PI / 2, 0, 0]);      // торцы трубы: слева глухой, справа щель под искру
    q.add(tube(1.5, 2.3, MOUTH, TT - .4, 'y', 32, .1), 'tubeL', [WX, 0, 0]).add(tube(1.75, 2.35, TT - .1, TT + .5, 'y', 28, .15), 'insertL', [WICK, 0, 0]); o.add(q.done(M));
    o.add(o.userData.sparks = sparks(), o.userData.halo = halo()); o.children[0].traverse(m => { if (m.isMesh) m.onBeforeRender = (r, s, c) => { fire.p.value.set(WICK * K, (TIP + 9) * K, 0).applyMatrix4(o.matrixWorld).applyMatrix4(c.matrixWorldInverse); }; }); return o;
  },
  leaf: M => inside(B().add(ext(ribbon(smooth([[-5.2, .25], [-4, .25], [-2.2, 1], [.4, 1.15], [2.4, .62], [3.4, .95]], 24), .3), 3.2, .05, 4), 'stripL').add(cyl(.7, .7, .3, 'y', 18), 'stripL', [-4.4, .5, 0]).done(M)),
  cam: M => {
    const o = new T.Group(), s = new T.Shape(smooth([[-1.9, -.9], [-.2, -1.65], [1.7, -.9], [2.1, .9], [1.3, 3.2], [-.6, 5.8], [-2.6, 7.6], [-3.7, 7.9], [-3.6, 6.9], [-2.7, 4.6], [-2.3, 2], [-1.9, -.9]], 60).map(p => new T.Vector2(...p)));
    o.add(o.userData.lever = B().add(ext(s, 3.6, .35, 4), 'camL').add(tube(.9, 1.6, -4.6, 4.6, 'z', 24), 'camL').done(M), o.userData.pin = rivet(M, .85, 1.5)); return o;
  },
  wheel: M => B().add(rasp(WR, 2.9, 46, 8, .5), 'fileL').add(tube(1.05, WR - .45, -2.9, 2.9, 'z', 46, .3), 'fileL').add(tube(1.05, 2.1, -4.55, 4.55, 'z', 28, .2), 'camL').done(M),
  axle: M => rivet(M, 1, 1.75),
  wick: M => {
    const o = new T.Group(), b = B().add(cyl(1.5, 1.5, TIP - 34.6, 'y', 24), 'wickL', [WICK, (TIP + 34.6) / 2 - .4, 0]).add(cyl(1.12, 1.5, .9, 'y', 20), 'charL', [WICK, TIP, 0]); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .3 + (i % 4) * .3; b.add(cyl(.09, .13, 1 + (i % 3) * .3, 'y', 5), i % 4 ? 'charL' : 'brassL', [WICK + Math.cos(a) * r, TIP + .7, Math.sin(a) * r], [Math.sin(a) * .3, 0, -Math.cos(a) * .3]); }
    o.add(b.done(M)); const t = o.userData.tail = new T.Mesh(noGrain(new T.TubeGeometry(tailAt(0), 60, 1.4 * K, 10)), M.wickL); t.castShadow = t.receiveShadow = true; t.geometry.attributes.uv.array.forEach((x, i, a) => { if (!(i % 2)) a[i] = x * 5; }); o.add(t); o.add(o.userData.fire = blaze()); return o;
  },
  c1: wool(24.6, 9.8, 10.3), c2: wool(24.8, 9.8, 10.3), c3: wool(24.6, 9.8, 10.3),
  felt: M => {      // войлок с клапаном: левая половина отгибается, под неё капают бензин
    const o = new T.Group(), half = (x0, x1, s) => { const q = new T.Shape(), r = 3.3, h = 5; if (s > 0) { q.moveTo(x0, -h); q.lineTo(x1 - r, -h); q.absarc(x1 - r, -h + r, r, -PI / 2, 0); q.absarc(x1 - r, h - r, r, 0, PI / 2); q.lineTo(x0, h); } else { q.moveTo(x1, h); q.lineTo(x0 + r, h); q.absarc(x0 + r, h - r, r, PI / 2, PI); q.absarc(x0 + r, -h + r, r, PI, PI * 1.5); q.lineTo(x1, -h); } q.closePath(); return q; }, a = half(4.4, 17.1, 1), b = half(-21.5, 0, -1); a.holes.push(hole(WX, 0, 2.5));
    o.add(B().add(ext(a, 2, .35, 16), 'feltL', [0, 0, 0], [PI / 2, 0, 0]).done(M)); const f = o.userData.flap = B().add(ext(b, 2, .35, 16), 'feltL', [0, 0, 0], [PI / 2, 0, 0]).done(M); f.position.x = 4.4 * K; const ink = stick(M, 18, 5.4, 'feltInk', -10.4, -1.03, 0, PI / 2); ink.rotation.z = PI; f.add(ink); o.add(f);
    const c = new T.Group(), body = loft(28, 13, 6.4, [[6.5, 0], [1, 0], [0, .8], [0, 41], [.6, 42.4], [2.4, 43.6], [6.5, 44.4]]), p = body.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getZ(i) >= 0 ? p.getX(i) + 14 : 14 - p.getX(i)) / 28; uv[i * 2 + 1] = clamp(p.getY(i) / 42, 0, 1); } body.setAttribute('uv', new T.BufferAttribute(uv, 2)); c.scale.setScalar(CAN);
    c.add(B().add(body, 'tinL').add(lathe([[0, 43], [4, 43.4], [4, 45], [3.2, 45.8], [2.2, 46.4], [1.4, 51], [.9, 53.6], [0, 53.6]], 'y', 32), 'spoutL').add(tube(6, 6.5, 43, 43.8, 'y', 40, .2), 'tinTop').done(M)); const w = o.userData.hand = new T.Group(); w.rotation.z = PI; w.add(c); w.visible = false; o.userData.drops = [0, 1, 2].map(() => { const d = new T.Mesh(noGrain(new T.SphereGeometry(.75 * K, 14, 12)), M.dropL); w.add(d); return d; });
    w.traverse(m => { m.userData.noGhost = m.userData.noBox = true; }); o.add(w); return o;
  },
  flint: M => B().add(lathe([[0, -2.6], [1.2, -2.6], [1.4, -2.4], [1.4, 2.4], [1.2, 2.6], [0, 2.6]], 'y', 28), 'flintL').done(M),
  spring: M => { const o = new T.Group(), c = o.userData.coil = B().add(spring(1.1, 24, 26, .2), 'stripL', [0, -1.6, 0], [0, 0, -PI / 2]).done(M); o.add(c, B().add(lathe([[0, -1.6], [.8, -1.6], [.8, -.1], [1.3, .1], [1.3, 1.6], [.9, 2], [0, 2]], 'y', 24), 'brassL').done(M)); return o; },
  case: M => {
    const o = new T.Group(), q = B().add(loft(W, D, 3.2, [[D / 2, .4], [2.6, .4], [2.2, .06], [1.7, 0], ...arc(1.7, 1.7, 1.7, 270, 180).slice(1), [0, RIM - .25], [.16, RIM - .05], [.55, RIM - .05], [.7, RIM - .25], [.7, 2.6], [1.2, 1.5], [2.4, 1.05], [D / 2, 1.05]]), 'chromeL');
    for (const z of [-3.9, 0, 3.9]) q.add(tube(.72, 1.35, z - .95, z + .95, 'z', 28, .12), 'hingeL', [PX, RIM, 0]).add(brick(1.2, .5, 1.8), 'hingeL', [PX + .9, RIM - 1, z]); q.add(brick(.36, 5.6, 9.6), 'brassL', [-18.12, RIM - 3.6, 0]); o.add(q.done(M), stick(M, 36, 34, 'cutBody', 0, 18.5, D / 2 + .012), stick(M, 25, 7.5, 'baseInk', 0, .385, 0, PI / 2)); return o;
  },
  lid: M => {
    const o = new T.Group(), X = -PX, Y = -RIM, q = B().add(loft(W, D, 3.2, [[D / 2, TOP - .75], [2.4, TOP - .75], [1.2, TOP - 1.3], [.7, TOP - 2.5], [.7, RIM + .4], [.55, RIM + .2], [.16, RIM + .2], [0, RIM + .4], [0, TOP - 2], ...arc(2, TOP - 2, 2, 180, 90).slice(1), [4, TOP + .08], [D / 2, TOP + .12]]), 'chromeL', [X, Y, 0]);
    for (const z of [-1.95, 1.95]) q.add(tube(.72, 1.35, z - .95, z + .95, 'z', 28, .12), 'hingeL').add(brick(1.2, .5, 1.8), 'hingeL', [.9, 1, z]); q.add(brick(.36, 5.6, 9.6), 'brassL', [X - 18.12, 3.7, 0]); o.add(q.done(M), stick(M, 36, 18.4, 'cutLid', X, RIM + .6 + 9.2 + Y, D / 2 + .012)); return o;
  },
  pin: M => B().add(cyl(.68, .68, 10.8, 'z', 20), 'brassL', [0, 0, -.1]).add(lathe([[0, 5.3], [1.05, 5.3], [1.05, 5.5], [.8, 5.85], [0, 6]], 'z', 24), 'brassL').done(M),
};

/* ---------- огонь, искры, отсвет ---------- */
const VS = 'uniform float H,W;uniform vec3 lean;varying vec2 u;void main(){u=vec2(position.x*2.,position.y+.5);vec3 b=(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz,up=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz),vd=normalize(-b),fl=up-dot(up,vd)*vd;float q=length(fl);up=mix(up,normalize(fl+vec3(0.,.02,0.))*.42+vd*.3,smoothstep(.5,.12,q));float y=u.y,l=min(1.,length(lean));vec3 c=b+up*y*H*(1.-.45*l)+lean*y*y*H,t=normalize(up+2.*y*lean),s=normalize(cross(t,vd));gl_Position=projectionMatrix*vec4(c+s*u.x*W*(1.+.25*l),1.);}';
const FS = `uniform float t,k;varying vec2 u;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){float y=u.y/.97,x=u.x;float s=n(vec2(x*1.3+3.,y*2.1-t*2.6))-.5,q=n(vec2(x*3.+9.,y*5.-t*5.2))-.5;x+=(s*.55+q*.2)*smoothstep(.12,1.,y);y+=q*.05;
if(y<=0.||y>=1.)discard;float w=pow(max(0.,sin(3.1416*pow(y,.56))),.85)*(1.-y*.42)*.86+.001,e=abs(x)/w;
float core=1.-smoothstep(.12,.86,e+max(0.,y-.55)*1.5),blue=(1.-smoothstep(.02,.24,y))*.9,hollow=(1.-smoothstep(0.,.5,e))*(1.-smoothstep(.05,.36,y));
vec3 c=mix(vec3(1.,.42,.02),vec3(1.,.93,.62),core);c=mix(c,vec3(1.,.72,.2),smoothstep(.25,.7,e)*(1.-smoothstep(.7,1.,e))*.35);c=mix(c,vec3(.3,.5,1.),blue);
float a=(1.-smoothstep(.62,1.02,e))*mix(.96,.5,blue)*(1.-.4*hollow)*(1.-smoothstep(.86,1.,y)*.5);gl_FragColor=vec4(c,a*k);}`;
function blaze() { const m = new T.Mesh(new T.PlaneGeometry(1, 1, 4, 18), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, vertexShader: VS, fragmentShader: FS, uniforms: { t: { value: 0 }, k: { value: 0 }, H: { value: 4 }, W: { value: .7 }, lean: { value: V(0, 0, 0) } } })); m.position.set(WICK * K, (TIP - .4) * K, 0); m.frustumCulled = false; m.visible = false; m.renderOrder = 8; m.userData.noGhost = m.userData.noBox = true; return m; }
const soft = () => texture(128, 128, g => { const c = g.createRadialGradient(64, 64, 2, 64, 64, 63); c.addColorStop(0, 'rgba(255,255,255,.8)'); c.addColorStop(.3, 'rgba(255,255,255,.34)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); }, { repeat: false });
function halo() { const s = new T.Sprite(new T.SpriteMaterial({ map: soft(), color: 0xffa040, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, opacity: 0 })); s.position.set(WICK * K, (TIP + 12) * K, 0); s.scale.setScalar(6.4); s.renderOrder = 7; s.visible = false; s.userData.noGhost = s.userData.noBox = true; return s; }
const N = 44;
function sparks() { const g = new T.BufferGeometry(), ix = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 12), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(N * 16), 4)); for (let i = 0; i < N; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide })); m.frustumCulled = false; m.visible = false; m.renderOrder = 9; m.userData.noGhost = m.userData.noBox = true; return m; }

/* ---------- места: у того, что вставляют снизу, дом тоже перевёрнут ---------- */
const CAN = .62, UP = { tank: [0, 0], leaf: [CX, TT], cam: [CX, CAMY], wheel: [WX, WY], axle: [WX, WY], wick: [0, 0] }, DOWN = { c1: [-4.2, 30.4], c2: [-4.2, 20.6], c3: [-4.2, 10.8], felt: [0, 4.1], flint: [WX, MOUTH + .4], spring: [WX, 29.4] }, SEAT = TT - 2.7;
const HOME = { ...Object.fromEntries(Object.entries(UP).map(([k, p]) => [k, at(...p)])), ...Object.fromEntries(Object.entries(DOWN).map(([k, p]) => [k, over(...p)])), case: [0, 0, 0], lid: at(PX, RIM), pin: at(PX, RIM) };

/* ---------- порядок сборки ---------- */
const v = (az, el, r, x = 0, y = 0, z = 0, h = 1.1) => ({ az, el, r, h, t: at(x, y, z) }), F = [0, 0, 1], U = [0, 1, 0], flip = { rot: [0, 0, PI] }, BELOW = v(-20, 30, 2.9, 0, 48, 0, 1.2), TUBE = v(-20, 34, 1.55, -10, 53, 0, 1.05), LEFT = v(-30, 34, 1.75, -9, 43, 0, 1.05), RIGHT = v(28, 34, 1.75, 8, 43, 0, 1.05);
const stuff = { first: 'cotton', snd: 'zcotton', take: 'zcotton', ...flip, ins: [0, 2.4, 0], show: [.3, .4, 0], view: BELOW, fit: o => squash(o, 0), fitted: o => squash(o, 1) }, push = (o, k) => squash(o, k.reduce((a, b) => a + b, 0) / k.length);
const half = (id, task, tip) => ({ id, var: 'idle', free: true, axis: F, dir: 1, hub: at(0, CY), dial: at(0, CY, 9), r: 2.5, reach: 5, turns: .5, clicks: 12, tick: 'lpick', end: 'thin', task, tip, view: v(0, 6, 4.2, 0, CY, 0, 1.1) });
const LEVEL = {
  overview: v(-20, 10, 5.1, -17, 43, 0, 1.1), title: v(-20, 10, 5.1, -17, 43, 0, 1.25), play: v(-14, 9, 4.9, -17, 44, 0, 1.1), idle: 'Click, spark, flame', wonTitle: 'It lights!', wonWait: 3.4, won: ['It lights!', 'Now try to blow it out'], service: [],
  trays: [['tank', 'leaf', 'cam'], ['wheel', 'axle', 'wick'], ['c1', 'c2', 'c3'], ['felt', 'flint', 'spring'], ['case', 'lid', 'pin']],
  start: { touch: true, task: 'Flick it open and light it', tip: 'Tap the lid, then the flint wheel', view: v(-14, 9, 4.8, -14, 42, 0, 1.12), hub: at(WX, WY, 6), axis: F, dial: at(WX, WY, 6), r: 2 },
  parts: {
    tank: { name: 'Tank with chimney', task: 'Start with the tank and chimney', tip: 'Drag it to its outline', first: 'tank', snd: 'thin', take: 'thin', heavy: true, needs: [], ins: [0, 1.7, 0], show: [.1, .5, 0], view: v(-24, 18, 3.1, 0, 29, 0, 1.25) },
    leaf: { name: 'Leaf spring', task: 'Lay in the little flat spring', tip: 'The lid gets its snap from it', first: 'leaf spring', snd: 'wbezel', take: 'lpick', needs: ['tank'], ins: [0, 1.3, 0], show: [.5, .5, 0], view: LEFT, ...click([0, .1, 0], { points: [{ p: at(CX - 4.4, TT + .8), d: U }], task: 'Press its foot into the slot', time: .35, snd: 'lpick' }) },
    cam: { name: 'Cam', task: 'Stand the cam on the spring', tip: 'This pointed lever holds the lid', first: 'cam', snd: 'lpick', take: 'lpick', needs: ['leaf'], ins: [0, 1.5, 0], show: [.3, .6, 0], view: LEFT, fit: o => rivetIn(o, 0), fitted: o => rivetIn(o, 1), press: { points: [{ p: at(CX, CAMY, 6), d: F }], task: 'Push the rivet through', time: .6, snd: 'wbezel', move: (o, k) => rivetIn(o, k[0]) } },
    wheel: { name: 'Flint wheel', task: 'Drop in the flint wheel', tip: 'Hard steel, cut like a file', first: 'flint wheel', snd: 'mesh', take: 'steel', needs: ['tank'], ins: [.5, 1.6, 0], show: [.3, .7, 0], view: RIGHT },
    axle: { name: 'Wheel rivet', task: 'Slide in its rivet', first: 'rivet', snd: 'lpick', take: 'lpick', needs: ['wheel'], ins: [0, 0, 1.7], show: [.3, 1, 0], view: v(34, 16, 1.6, 9, 43, 3, 1.05), tap: { d: F, travel: .42, points: [at(WX, WY, 6.1)], size: .42, task: 'Tap the rivet home', snd: 'tap' }, turn: { id: 'spin', var: 'idle', free: true, axis: F, dir: -1, hub: at(WX, WY), dial: at(WX, WY, 6.4), r: .86, reach: 2.4, turns: 1, clicks: 22, tick: 'wtick', end: 'lpick', task: 'Give the wheel a spin', tip: 'It rolls free, there is no flint yet', view: v(8, 10, 1.5, 9, 42, 0, 1.05) } },
    wick: { name: 'Wick', task: 'Thread the wick up the chimney', tip: 'Cotton with a few copper wires in it', first: 'wick', snd: 'zcotton', take: 'zcotton', needs: ['tank'], ins: [0, -5.1, 0], rail: 5.1, slow: 1, detents: { at: [.42, .8], snd: 'zcotton' }, show: [.2, .3, 1.15], view: v(-20, 8, 3.7, 0, 16, 0, 1.25), turn: half('over', 'Turn it over', 'The rest goes in from below') },
    c1: { ...stuff, name: 'Cotton', task: 'Stuff in the first cotton ball', tip: 'Petrol will soak into it', needs: ['wick'], press: { points: [{ p: over(-4.2, 25), d: U }], task: 'Push it right down', tip: 'Press and hold', time: .8, snd: 'zcotton', move: push } },
    c2: { ...stuff, name: 'Cotton', task: 'Now the second one', needs: ['c1'], rock: { axis: F, d: U, a: .07, travel: .42, n: 5, tick: 'zcotton', snd: 'zcotton', task: 'Wiggle it down' } },
    c3: { ...stuff, name: 'Cotton', task: 'And the last one', needs: ['c2'], press: { points: [{ p: over(-12, 5), d: U }, { p: over(3.6, 5), d: U }], task: 'Tuck it in on both sides', time: .5, snd: 'zcotton', move: (o, k) => { push(o, k); o.userData.body.rotation.z = (k[1] - k[0]) * .07; } } },
    felt: { name: 'Felt pad', task: 'Cover it with the felt pad', tip: 'It tells you what to do next', first: 'felt pad', snd: 'zcotton', take: 'zcotton', needs: ['c3'], ...flip, ins: [0, 1.9, 0], show: [.7, .3, 0], view: v(-18, 38, 2.6, 0, 53, 0, 1), press: { points: [{ p: over(-7, 6), d: U }], task: 'Lift it and drip in the petrol', tip: 'Press and hold', time: 2.6, snd: 'zcotton', view: v(-14, 30, 3.5, 9, 64, 0, 1.05), move: (o, k, s) => { s.pour = k[0]; } } },
    flint: { name: 'Flint', task: 'Drop the flint into the tube', tip: 'Five millimetres, thousands of sparks', first: 'flint', snd: 'lpick', take: 'lpick', needs: ['felt', 'axle'], ...flip, ins: [0, 1.4, 0], show: [.4, .3, .5], view: TUBE, pre: s => { s.fall = 0; s.fell = false; }, then: (s, tween) => tween(.62, k => { s.fall = k; if (k > .96 && !s.fell) { s.fell = true; s.b.sound('lpick', .8, .8); } }) },
    spring: { name: 'Flint spring', task: 'Send the spring down after it', tip: 'It keeps the flint against the wheel', first: 'spring', snd: 'glasstick', take: 'lpick', needs: ['flint'], ...flip, ins: [0, 3.5, 0], rail: 3.5, slow: 1, show: [.2, .3, 1.1], view: v(-22, 22, 2.5, -7, 62, 0, 1.15), bolts: [{ p: over(WX, MOUTH), d: U, look: 'slot', s: 1.15, view: TUBE }], turn: half('back', 'Turn it right side up', 'The inside is ready') },
    case: { name: 'Case', task: 'Slide the case over it', tip: 'A tight fit keeps the petrol in', first: 'case', snd: 'case', take: 'thin', heavy: true, needs: ['spring'], ins: [0, -4.3, 0], rail: 4.3, slow: 1, detents: { at: [.45, .72], snd: 'rail' }, show: [.1, .5, 0], view: v(-22, 12, 4.3, 0, 10, 0, 1.25), rock: { axis: F, d: [0, -1, 0], a: .022, travel: .46, n: 5, tick: 'rail', snd: 'case', task: 'Work it up until it stops' } },
    lid: { name: 'Lid', task: 'Hang the lid on the hinge', tip: 'Its two barrels go between the three', first: 'lid', snd: 'thin', take: 'thin', needs: ['case'], rot: [0, 0, OPEN], ins: [-2.2, .2, 0], show: [.1, .5, 0], view: v(-24, 14, 5.4, -22, 40, 0, 1) },
    pin: { name: 'Hinge pin', task: 'Slide the pin into the hinge', first: 'hinge pin', snd: 'lpick', take: 'lpick', needs: ['lid'], ins: [0, 0, 1.9], show: [.3, 1, 0], view: v(-34, 20, 1.7, -19, 37, 3, 1.05), tap: { d: F, travel: .5, points: [at(PX, RIM, 6)], size: .42, task: 'Tap the pin home', snd: 'tap' }, turn: { id: 'lid', var: 'idle', free: true, axis: F, dir: -1, hub: at(PX, RIM), dial: at(PX, RIM, 8), r: 2.4, reach: 6, turns: OPEN / TAU, clicks: 20, tick: 'wtick', end: 'lpick', task: 'Swing the lid shut', tip: 'Past the middle the cam takes over', view: v(-10, 8, 4.8, -17, 36, 0, 1.05) } },
  },
};
LEVEL.order = LEVEL.trays.flat();

/* ---------- работа ---------- */
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.size = .7; this.bits = Array.from({ length: N }, () => ({ l: 0 })); this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, idle: 0, turnA: 0, lid: OPEN, lv: 0, free: false, spin: 0, sv: 0, lit: false, fl: 0, soon: 0, strikes: 0, miss: 0, gust: 0, blown: 0, pour: 0, was: 0, soak: 0, fall: 1, fell: false, grab: null, msg: null, clock: 0, shut: 0, lean: 0, leanV: 0, yaw: null, glint: 0, seen: false }); for (const s of this.bits) s.l = 0; this.b.loop('zburn', 0); this.b.loop('petrol', 0); }
  unpack() { this.soak = this.p.felt.placed && !this.p.felt.loose ? 1 : 0; this.turnA = this.p.wick.placed && !this.p.spring.placed ? PI : 0; }
  stop() { this.running = false; this.lit = false; this.b.loop('zburn', 0); }
  run() { Object.assign(this, { running: true, free: true, soak: 1, lid: OPEN, lit: true, fl: 1, strikes: 3 }); }
  enter() { this.running = this.free = true; }
  hand(d, t) {
    if (t.id === 'over' || t.id === 'back') this.turnA = clamp(this.turnA + d, 0, t.id === 'over' ? PI : TAU); if (t.id === 'spin') this.spin += d;
    if (t.id === 'lid') { this.lid = clamp(this.lid + d, 0, OPEN); if (this.lid < MID) { this.lv = -6; this.free = true; return -OPEN; } } return d;
  }
  get open() { return this.lid > MID; }
  progress() { return this.lit ? 1 : this.open ? .5 : 0; }
  aim() { return this.open ? at(WX + .5, WY + 1, 5.5) : at(10.5, 45.5, 7); }
  kick() { if (!this.ready || this.running) return; if (!this.open) this.flick(1); else { this.sv = -24; this.strike(); } }

  flick(s) { this.free = true; this.lv = s * 17; if (s > 0 && this.lid < .3) this.b.sound('zopen', .9); this.b.buzz(12); }
  strike() {      // первая искра всегда вхолостую, дальше почти наверняка
    this.strikes++; this.b.sound('zstrike', .9, .94 + Math.random() * .12); this.b.buzz(16); this.burst(this.lit ? 14 : 34); this.glint = 1; if (this.lit || !this.open) return;
    if (this.strikes > 1 && (Math.random() < .74 || this.miss > 0)) { this.soon = .1; this.miss = 0; } else { this.miss++; this.say('Only sparks. Roll it again', 5); }
  }
  burst(n) { for (const s of this.bits) { if (s.l > 0 || n-- < 1) continue; const out = Math.random() < .55, a = PI * (out ? .3 + Math.random() * .5 : .4 + Math.random() * .34), v = 6 + Math.random() ** 2 * 17; Object.assign(s, { x: (out ? WX - 3.6 : 4 - Math.random() * 7) * K, y: (TT + (out ? 6 : 8) + Math.random() * 2) * K, z: (Math.random() - .5) * 4 * K, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: (Math.random() - .5) * 5, l: 1, d: 1.9 + Math.random() * 2.8 }); } }
  say(t, left) { this.msg = { t, left }; }
  blow() { this.b.sound('zpuff', .9); if (!this.open) return this.say('Open the lid first', 3); if (!this.lit) return this.say('Nothing to blow out. Strike the wheel', 3); this.gust = 1; this.blown++; this.say(this.blown % 2 ? 'Still burning. The chimney breaks the wind' : 'Those holes let in air, but not a gale', 7); }
  snuff() { if (!this.lit) return; this.lit = false; this.fl = 0; this.shut++; this.b.smoke(3, at(-14, RIM + 1, 6), .5, .8); this.b.smoke(2, at(17, RIM + 1, 5), .42, .7); this.say('No air, no flame. Flick it open again', 8); }
  read() { return [['Lid', this.open ? 'Open' : 'Shut'], ['Flame', this.lit ? `${Math.round(20 + this.size * 24)} mm` : 'Out'], ['Strikes', String(this.strikes)]]; }
  lesson() { return this.msg ? this.msg.t : !this.open ? 'Tap the lid or flick it up' : !this.lit ? 'Swipe down on the flint wheel' : !this.blown ? 'Press Blow and see if it goes out' : !this.shut ? 'Shut the lid to put it out' : 'Spin it around, the flame leans over'; }

  touch(x, y, h) {
    const d = p => { const q = h.px(V(...p)); return Math.hypot(q.x - x, q.y - y); }, mm = h.ppu * K, me = this, c = V(...at(PX, RIM)), L = (a, b) => { const s = Math.sin(this.lid), k = Math.cos(this.lid); return at(PX + a * k - b * s, RIM + a * s + b * k, 0); };
    const lid = Math.min(...[[8, 5], [8, 15], [20, 10], [32, 5], [32, 15]].map(q => d(L(...q)))) < Math.max(34, 11 * mm), wheel = this.open && Math.min(d(at(WX, WY)), d(at(WX + 3, WY + 3))) < Math.max(46, 11 * mm), stack = this.open && !this.lit && d(at(0, TT + 8)) < 13 * mm;
    if (wheel || stack) {      // колесо: палец крутит его вниз, на скорости летят искры; просто касание — готовый удар
      let last = y, t = performance.now(), sum = 0, hit = false; h.buzz(6); return { tap: true, move(x, y) { const n = performance.now(), a = (y - last) / (WR * mm), w = Math.abs(a) / Math.max(.008, (n - t) / 1000); last = y; t = n; me.spin -= a; me.sv = 0; sum = a > 0 ? sum + a : 0; if (sum > .8 && (w > 3 || sum > 2.4)) { sum = -.6; hit = true; me.strike(); } }, up(moved) { if (!hit && !moved) { me.sv = -24; me.strike(); } } };
    }
    if (!lid) return null; let last = h.angle(x, y, c, ZZ), t = performance.now(), vel = 0; const from = this.open; h.buzz(6);
    return { move(x, y, moved) { const a = h.angle(x, y, c, ZZ), n = performance.now(), da = Math.atan2(Math.sin(a - last), Math.cos(a - last)); last = a; vel += (da / Math.max(.008, (n - t) / 1000) - vel) * .5; t = n; if (!moved) return; me.free = false; me.grab = 1; me.lv = 0; const was = me.lid; me.lid = clamp(me.lid + da, 0, OPEN); if (was < .25 && me.lid >= .25) me.b.sound('zopen', .9); }, up(moved) { me.free = true; me.grab = null; if (!moved) return me.flick(from ? -1 : 1); if (performance.now() - t > 90) vel = 0; me.lv = clamp(vel, -22, 22); if (me.open === from && Math.abs(vel) < 2 && Math.abs(me.lid - (from ? OPEN : 0)) > .3) me.lv = from ? -9 : 9; } };
  }
  step(dt) {
    const b = this.b; this.clock += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; if (this.ready && !this.running && !this.seen) { this.seen = true; if (this.lid > 0) { this.free = true; this.lv = -9; } }
    // крышку держит кулачок: до середины тянет закрыть, после середины — распахнуть
    if (this.free && !this.grab) { const was = this.lid; this.lv = (this.lv + (this.open ? 1 : -1) * 70 * dt) * Math.exp(-dt * 2); this.lid += this.lv * dt; if (this.lid >= OPEN) { this.lid = OPEN; this.lv *= Math.abs(this.lv) > 3 ? -.24 : 0; } if (this.lid <= 0) { this.lid = 0; if (was > 0 && this.lv < -2) { b.sound('zclose', .95); b.buzz(18); b.shake(.35); } this.lv = 0; } }
    if (this.lid < .5) this.snuff(); this.spin += this.sv * dt; this.sv *= Math.exp(-dt * 7); if (this.soon > 0 && (this.soon -= dt) <= 0 && this.open) { this.lit = true; this.fl = .25; this.msg = null; b.sound('zlight', .85); if (this.ready && !this.running) { this.running = true; b.started(); } }
    this.glint = Math.max(0, this.glint - dt * 5); this.gust = Math.max(0, this.gust - dt / 1.5); const g = this.wind = this.gust ? Math.sin(PI * (1 - this.gust) ** .55) : 0, want = this.lit ? 1 - g * .3 : 0; this.fl += (want - this.fl) * (1 - Math.exp(-dt * (this.lit ? 7 : 22))); if (this.fl < .01) this.fl = 0;
    b.loop('zburn', this.lit ? .42 * this.fl * (1 + g * .8) : 0, .92 + this.size * .14 + g * .25); this.wet = this.pour > .22 && this.pour < .86 && this.pour !== this.was; this.was = this.pour; if (this.wet) this.soak = Math.max(this.soak, (this.pour - .22) / .6); b.loop('petrol', this.wet ? .6 : 0, 1.15);
    for (const s of this.bits) if (s.l > 0) { s.l -= dt * s.d; s.vy -= 22 * dt; const f = Math.exp(-dt * 2.4); s.vx *= f; s.vy *= f; s.vz *= f; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; }
    this.leanV += (-this.lean * 60 - this.leanV * 7) * dt; this.lean += this.leanV * dt;
  }
  pose(dt) {
    const o = this.p, live = id => o[id].placed && !o[id].loose, A = dt === 0 ? live('wick') && !o.spring.placed ? PI : 0 : this.turnA, F = Q(A), C = V(0, CY * K, 0), cam = Math.sin(clamp(this.lid / OPEN, 0, 1) * PI) * -.34 + this.lid / OPEN * .3;      // dt = 0 только у проверки геометрии
    const extra = { cam: o.pin.placed ? cam : 0, wheel: this.spin, axle: this.spin }; for (const [id, p] of [...Object.entries(UP), ...Object.entries(DOWN)]) if (live(id)) { const y = id === 'flint' ? dt === 0 ? SEAT : mix(p[1], SEAT, this.fall ** 2) : p[1]; o[id].obj.position.set(p[0] * K, y * K, 0).sub(C).applyQuaternion(F).add(C); o[id].obj.quaternion.copy(F).multiply(Q(extra[id] || 0)); }
    o.axle.obj.userData.tail.visible = live('axle'); if (live('lid')) o.lid.obj.rotation.z = this.lid;
    // вата: второй клок оседает, пока его качают; хвост фитиля складывается вместе с ней
    const c2 = o.c2; if (c2.placed && c2.loose) squash(c2.obj, clamp(1 - (c2.obj.position.y - c2.home.y) / .42, 0, 1)); const tuck = ['c1', 'c2', 'c3'].reduce((n, id) => n + (o[id].placed ? o[id].obj.userData.k : 0), 0), tail = o.wick.obj.userData.tail; if (Math.abs((tail.userData.at ?? 0) - tuck) > .004) { tail.userData.at = tuck; const g = new T.TubeGeometry(tailAt(tuck), 60, 1.4 * K, 10); for (const k of ['position', 'normal']) { tail.geometry.attributes[k].array.set(g.attributes[k].array); tail.geometry.attributes[k].needsUpdate = true; } tail.geometry.computeBoundingSphere(); g.dispose(); }
    // пружина под винтом: торчит из трубки, пока он не завёрнут
    const bolt = o.spring.bolts[0], out = !bolt ? 3.4 : bolt.parent === o.spring.obj.parent ? clamp(Math.abs(bolt.position.y - (2 * CY - MOUTH) * K) / K, 0, 3.4) : 0; o.spring.obj.userData.coil.scale.y = 1 + out / 24;
    const f = o.felt.obj.userData, p = this.pour, on = o.felt.placed && p > 0 && p < 1; lift(o.felt.obj, on ? ease(p / .16) * (1 - ease((p - .9) / .1)) : 0); f.hand.visible = on;
    if (on) { const k = ease((p - .06) / .18) * (1 - ease((p - .82) / .14)), can = f.hand.children[0], a = mix(.35, 2.4, k), q = V(mix(24, 8.5, k) * K, mix(44, 5.8, k) * K, 0); can.rotation.z = a; can.position.copy(q).sub(V(0, 53.6 * K * CAN, 0).applyQuaternion(Q(a)));      // банку ведём за носик: он должен попасть под отогнутый клапан
      f.drops.forEach((d, i) => { const t = (this.clock * 2.6 + i / 3) % 1; d.visible = this.wet && k > .95; d.position.set(q.x, mix(q.y, -4 * K, t * t), 0); d.scale.set(1, 1 + t * .5, 1); }); }
    for (const c of ['c1', 'c2', 'c3']) o[c].obj.userData.body.children[0].material.color.setRGB(mix(1, .97, this.soak), mix(1, .87, this.soak), mix(1, .66, this.soak));
    this.burn(dt);
  }
  burn(dt) {
    const o = this.p, u = o.wick.obj.userData, t = o.tank.obj.userData, m = o.tank.obj.matrixWorld.elements, yaw = Math.atan2(m[8], m[0]), see = this.fl > 0 && o.wick.placed;
    if (this.yaw != null && dt > 0) this.leanV += clamp(Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)), -.3, .3) * -5.5; this.yaw = yaw; this.lean = clamp(this.lean, -.8, .8);
    u.fire.visible = see; t.halo.visible = see || this.glint > 0; t.halo.position.x = (see ? WICK : WX - 3) * K; t.halo.scale.setScalar(see ? 6.4 : 3); if (!see) { t.halo.position.y = (TT + 3) * K; t.halo.material.opacity = this.glint * .8; } const j = 1 + .05 * Math.sin(this.clock * 11) + .035 * Math.sin(this.clock * 27); fire.k.value = see ? this.fl * j * 1.15 : 0;
    if (see) { const n = u.fire.material.uniforms, g = this.wind || 0, cover = ease((this.lid - .3) / 1.05), H = (20 + this.size * 24) * K * mix(.3, 1, cover); n.t.value = this.clock; n.k.value = Math.min(1, this.fl * 1.4); n.H.value = H * mix(.4, 1, this.fl) * j; n.W.value = H * .2 * mix(.7, 1, this.fl); n.lean.value.set(-.6 * g + this.lean, -.34 * g - Math.abs(this.lean) * .1 + .03 * Math.sin(this.clock * 40) * g, -.72 * g); t.halo.material.opacity = .34 * this.fl * j * (1 - g * .55) * cover; t.halo.position.y = TIP * K + H * mix(.4, .15, g); }
    const alive = this.bits.some(s => s.l > 0); t.sparks.visible = alive; if (alive) { const P = t.sparks.geometry.attributes.position, C = t.sparks.geometry.attributes.color, eye = V(m[2], m[6], m[10]).normalize(), d = V(0, 0, 0), s = V(0, 0, 0); this.bits.forEach((b, i) => { const on = b.l > 0 ? 1 : 0; if (on) d.set(b.vx, b.vy, b.vz); else d.set(0, 1, 0); s.crossVectors(d, eye).normalize().multiplyScalar(.052 * on); const len = .05 * on, q = i * 4; [[0, 1], [0, -1], [1, 1], [1, -1]].forEach(([e, w], j) => { const r = w * (e ? .3 : 1); P.setXYZ(q + j, (b.x || 0) - d.x * len * e + s.x * r, (b.y || 0) - d.y * len * e + s.y * r, (b.z || 0) - d.z * len * e + s.z * r); C.setXYZW(q + j, 1, e ? .16 : .2 + .5 * clamp(b.l, 0, 1) ** 2, e ? 0 : .02 + .24 * clamp(b.l, 0, 1) ** 2, on * (e ? .1 : 1) * Math.min(1, b.l * 2.6)); }); }); P.needsUpdate = C.needsUpdate = true; }
    const shell = o.case.obj.children[0].children[0].material, a = shell.transparent ? shell.opacity : 1; for (const id of ['case', 'lid']) for (const c of o[id].obj.children) if (c.userData.ink) c.material.opacity = a;      // «See inside»: гравировка тает вместе с хромом
  }
}

export const lighter = {
  id: 'lighter', short: 'Lighter', still: true, words: { apart: 'The lighter will come apart into pieces.', go: 'Light it', take: 'steel', heavy: 'thin' }, name: 'Petrol Lighter', about: 'Click, spark, flame', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['chromeL', 'insertL', 'innerL', 'tubeL'], body: { c: at(0, 28, 0), w: 5.2, d: 2, low: 4.4 },
  sounds: 'thin wbezel lpick mesh steel tap wtick zcotton petrol glasstick screw tight case rail zopen zclose zstrike zlight zburn zpuff wrong bell'.split(' '), note: 'Shut the lid and the flame has no air left',
  controls: [{ label: 'Flame', min: .3, max: 1, step: .01, value: .7, set: (s, x) => { s.size = x; } }, { label: 'Blow', act: s => s.blow() }, { label: 'See inside' }],
};
