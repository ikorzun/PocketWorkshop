// Улов: десять видов. Каждый висит на крючке: начало — точка подвеса, вниз −Y, лицом к +Z, единицы сцены.
import * as T from '../../vendor/three.js';
import { cyl, lathe, ext, box, tube, tubePath, hole, Build } from '../kit.js';
import { matcap, paint, texture } from '../materials.js';
import { fish } from './fish.js';

const PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, B = () => new Build();
const curve = p => t => { let i = 1; while (i < p.length - 1 && p[i][0] < t) i++; const a = p[Math.max(0, i - 2)], b = p[i - 1], c = p[i], d = p[Math.min(p.length - 1, i + 1)], k = clamp((t - b[0]) / (c[0] - b[0]), 0, 1), h = c[0] - b[0], m0 = (c[1] - a[1]) / (c[0] - a[0] || 1) * h, m1 = (d[1] - b[1]) / (d[0] - b[0] || 1) * h; return (2 * k ** 3 - 3 * k * k + 1) * b[1] + (k ** 3 - 2 * k * k + k) * m0 + (3 * k * k - 2 * k ** 3) * c[1] + (k ** 3 - k * k) * m1; };
function sheet(nu, nv, f, seam) {      // сетка по функции; seam — сшить нормали на стыке v = 0 и v = 1
  const p = [], q = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, j / nv)); q.push(i / nu, j / nv); if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(q, 2)); g.setIndex(ix); g.computeVertexNormals();
  if (seam) { const N = g.attributes.normal; for (let i = 0; i <= nu; i++) { const a = i * (nv + 1), b = a + nv, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } } return g;
}

/* ---------- краски ---------- */
const wet = o => matcap('wood', { lacquer: true, shade: [.58, .58, .56], ...o });
// шкура: по ширине вдоль рыбы, по высоте вокруг неё: 0 и 1 — спина, .5 — брюхо
function hide({ back, side, belly, mark, scale = 13, seed = 5 }) {
  return texture(1024, 512, (g, w, h) => {
    const r = seeded(seed), c = g.createLinearGradient(0, 0, 0, h); [[0, back], [.13, back], [.27, side], [.38, side], [.47, belly], [.53, belly], [.62, side], [.73, side], [.87, back], [1, back]].forEach(([k, v]) => c.addColorStop(k, v)); g.fillStyle = c; g.fillRect(0, 0, w, h); mark(g, w, h, r);
    g.lineWidth = 1.1; for (let y = 0, j = 0; y < h; y += scale * .62, j++) for (let x = w * .2 + (j % 2) * scale / 2; x < w * .97; x += scale) { g.globalAlpha = .28; g.strokeStyle = '#1b2208'; g.beginPath(); g.arc(x, y, scale * .5, -1.35, 1.35); g.stroke(); g.globalAlpha = .2; g.strokeStyle = '#fffbd8'; g.beginPath(); g.arc(x - 1.6, y, scale * .42, -1.1, 1.1); g.stroke(); }
    g.globalAlpha = .55; g.strokeStyle = '#20260f'; g.lineWidth = 4; for (const s of [0, 1]) { g.beginPath(); for (let i = 0; i <= 20; i++) { const k = i / 20, y = lerp(.12, .46, k), x = .205 + .035 * Math.sin(k * PI) - .03 * k; g.lineTo(x * w, (s ? 1 - y : y) * h); } g.stroke(); }      // жаберная крышка
    g.lineWidth = 5; g.globalAlpha = .8; for (const s of [0, 1]) { g.beginPath(); g.moveTo(0, (s ? .69 : .31) * h); g.quadraticCurveTo(.05 * w, (s ? .69 : .31) * h, .082 * w, (s ? .62 : .38) * h); g.stroke(); }      // разрез рта
    g.globalAlpha = 1;
  }, { repeat: false });
}
const rays = (a, b, n = 15, spot) => texture(256, 128, (g, w, h) => { const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, b); c.addColorStop(1, a); g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i <= n; i++) { g.globalAlpha = .4; g.fillStyle = '#2a1c08'; g.fillRect(i / n * w - 2, 0, 3, h); g.globalAlpha = .3; g.fillStyle = '#fff6dc'; g.fillRect(i / n * w + 2, 0, 2, h); } g.globalAlpha = 1; if (spot) { g.fillStyle = spot; g.beginPath(); g.ellipse(w * .86, h * .5, 20, 34, 0, 0, 7); g.fill(); } }, { repeat: false });
const label = () => texture(512, 256, (g, w, h) => { g.fillStyle = '#c8362a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3e3bd'; g.fillRect(0, 34, w, 14); g.fillRect(0, h - 48, w, 14); g.beginPath(); g.ellipse(w / 2, h / 2, 132, 62, 0, 0, 7); g.fill(); g.fillStyle = '#7b1d16'; g.font = '800 64px Georgia,"DejaVu Serif",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BEANS', w / 2, h / 2 + 3); const r = seeded(4); for (let i = 0; i < 60; i++) { g.globalAlpha = .25; g.fillStyle = r() < .5 ? '#5b3a1c' : '#d8c9a5'; g.beginPath(); g.ellipse(r() * w, r() * h, 4 + r() * 16, 2 + r() * 8, r() * 3, 0, 7); g.fill(); } }, { repeat: false });
let MM;
const mats = () => MM ||= {
  dark: matcap('rubber', { shade: [.6, .6, .6] }), eye: wet({ color: 0x0c0c0e }), iris: wet({ color: 0xe9b43a }), weed: wet({ color: 0x3d6b26, side: T.DoubleSide }), string: matcap('porcelain', { color: 0xff5a20 }),
  boot: wet({ color: 0x5a3520, side: T.DoubleSide }), sole: matcap('rubber', { tint: [1.7, 1.45, 1.2] }), inside: matcap('rubber', { tint: [1.5, 1.1, .8], side: T.DoubleSide }), lace: matcap('porcelain', { color: 0xcbb58a, shade: [.65, .62, .6] }),
  can: matcap('steel', { tint: [1.35, 1.3, 1.24], shade: [.56, .55, .54], side: T.DoubleSide }), paper: matcap('porcelain', { map: label(), side: T.DoubleSide, shade: [.66, .62, .6] }), duck: paint(0xffcb1f), beak: paint(0xf2701d), white: paint(0xffffff),
  gold: matcap('gilt', { shade: [.56, .5, .42] }), tyre: matcap('rubber', { tint: [1.35, 1.35, 1.4], shade: [.6, .6, .6] }), bottle: matcap('ground', { glass: true, color: 0x5fae86, transparent: true, opacity: .62, depthWrite: false }), scroll: matcap('porcelain', { color: 0xf0dfb4, shade: [.7, .66, .6], side: T.DoubleSide }), cork: matcap('porcelain', { color: 0xc89a62, shade: [.66, .62, .6] }), red: paint(0xc3261c), shine: matcap('zinc', { tint: [1.2, 1.12, 1.05], shade: [.55, .56, .6] }),
};
const weed = (b, list, seed = 6) => { const r = seeded(seed); for (const [x, y, z, l, a] of list) { const p = r() * 6, w = .16 + r() * .1; b.add(sheet(14, 2, (k, v) => [Math.sin(k * 5 + p) * .28 * k + (v - .5) * w * 2 * Math.sin(PI * Math.min(1, k * .9 + .1)) * Math.cos(k * 3 + p), -k * l, (v - .5) * w * 1.6 * Math.sin(k * 3 + p) + Math.cos(k * 4 + p) * .16 * k]), 'weed', [x, y, z], [0, a, 0]); } return b; };

/* ---------- рыбы ---------- */
const torso = (L, top, low, wide, k1 = .95) => sheet(46, 28, (u, v) => { const t = u * k1, a = v * TAU, T1 = top(t), B1 = low(t), m = (T1 - B1) / 2, h = (T1 + B1) / 2, c = Math.cos(a), s = Math.sin(a); return [(m + h * Math.sign(c) * Math.abs(c) ** 1.08) * L, -t * L, wide(t) * L * Math.sign(s) * Math.abs(s) ** .92]; }, true);
// плавник: от линии основания к линии края, лучи слегка волной
const fin = (base, tip, n = 15, wave = .035, nu = 40) => { const b = [0, 1].map(i => curve(base.map((p, j) => [j / (base.length - 1), p[i]]))), e = [0, 1].map(i => curve(tip.map((p, j) => [j / (tip.length - 1), p[i]]))); return sheet(nu, 5, (u, v) => { const j = Math.abs(Math.sin(u * n * PI)); return [lerp(b[0](u), e[0](u) - (e[0](u) - b[0](u)) * .07 * (1 - j), v), lerp(b[1](u), e[1](u), v), wave * (j - .5) * (.4 + v)]; }); };
function swimmer({ L, top, low, wide, skin, eye, fins, mouth, jaw }) {
  const o = new T.Group(), M = mats(), add = (g, m) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; o.add(q); return q; }; add(torso(L, top, low, wide), skin);
  for (const [m, list] of fins) for (const [b, t, n, pos, rot] of list) { const q = add(fin(b, t, n), m); if (pos) q.position.set(...pos); if (rot) q.rotation.set(...rot); }
  const b = B(); for (const s of [1, -1]) { const [t, x, r] = eye, z = wide(t) * L * .84; b.add(new T.SphereGeometry(r, 20, 14), 'iris', [x * L, -t * L, s * z], [0, 0, 0], [1, 1, .5]).add(new T.SphereGeometry(r * .62, 18, 12), 'eye', [x * L, -t * L, s * (z + r * .27)], [0, 0, 0], [1, 1, .5]); }
  if (jaw) {      // нижняя челюсть длиннее верхней и приоткрыта, шарнир под глазом
    const [t1, c] = jaw, w = curve([[0, .003], [.1, .018], [.35, .027], [.7, .033], [1, .036]]), h = curve([[0, .002], [.1, .008], [.4, .012], [1, .024]]), g = f => sheet(22, 18, f, true), q = new T.Group();
    const half = (k, e) => g((u, v) => { const a = v * TAU, cs = Math.cos(a); return [(cs > 0 ? .22 : 1) * h(u) * L * cs * k + e, (1 - u) * (t1 + .016) * L * (.985 + .015 * k), w(u) * L * Math.sin(a) * k]; });
    const o1 = new T.Mesh(half(1, 0), wet({ color: c })), o2 = new T.Mesh(half(.84, .035), wet({ color: 0x8c3a34 })); q.add(o1, o2); q.position.set(-.016 * L, -t1 * L, 0); q.rotation.z = .17; o.add(q);
    const v0 = new T.Mesh(sheet(16, 12, (u, v) => { const t = lerp(.016, t1, u), z = lerp(-.86, .86, v); return [-low(t) * L * .9 * Math.sqrt(1 - z * z * .9) - .012, -t * L, wide(t) * L * z]; }), wet({ color: 0x8c3a34, side: T.DoubleSide })); o.add(v0);
  }
  if (mouth) b.add(sheet(6, 20, (u, v) => { const a = v * TAU, h = (top(0) + low(0)) / 2 * L, m = (top(0) - low(0)) / 2 * L; return [m + h * Math.cos(a) * (1 - u), -.05 * L * Math.sqrt(u), wide(0) * L * Math.sin(a) * (1 - u)]; }), 'inside').add(tubePath(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * TAU, h = (top(0) + low(0)) / 2 * L, m = (top(0) - low(0)) / 2 * L; return [m + h * Math.cos(a), 0, wide(0) * L * Math.sin(a)]; }), mouth, 40, 8), 'lip');
  o.add(b.done({ ...M, lip: skin === null ? M.dark : wet({ color: eye[3] }) })); return o;
}
function perch() {
  const bars = (g, w, h, r) => { g.fillStyle = '#1f2a0e'; for (const x of [.27, .37, .47, .57, .67, .77, .87]) for (const s of [0, 1]) { g.globalAlpha = .72; g.beginPath(); const y = k => (s ? 1 - k : k) * h, d = .026 + r() * .012, e = .32 + r() * .07; g.moveTo((x - d) * w, y(0)); g.quadraticCurveTo((x - d * .8) * w, y(e * .6), (x + .008) * w, y(e)); g.quadraticCurveTo((x + d) * w, y(e * .6), (x + d) * w, y(0)); g.fill(); } g.globalAlpha = 1; };
  const top = curve([[0, .018], [.05, .04], [.13, .082], [.25, .135], [.36, .146], [.5, .13], [.65, .094], [.78, .054], [.87, .036], [.95, .042]]), low = curve([[0, .02], [.05, .04], [.13, .072], [.25, .106], [.4, .122], [.55, .112], [.7, .074], [.8, .045], [.87, .035], [.95, .04]]), wide = curve([[0, .016], [.05, .036], [.13, .06], [.25, .076], [.4, .076], [.55, .06], [.7, .04], [.85, .021], [.95, .009]]);
  const L = 8.8, P = (t, x) => [x * L, -t * L], red = wet({ map: rays('#f0642a', '#d8351c'), side: T.DoubleSide }), grey = wet({ map: rays('#8b8a4c', '#59603a', 13, '#14160c'), side: T.DoubleSide });
  return swimmer({ L, top, low, wide, skin: wet({ map: hide({ back: '#46561f', side: '#b5a83c', belly: '#f6eed8', mark: bars }) }), eye: [.095, .02, .2, 0x7e8a35], mouth: .045, fins: [
    [grey, [[[P(.25, .125), P(.37, .135), P(.52, .118)], [P(.25, .2), P(.3, .27), P(.42, .245), P(.55, .14)], 13], [[P(.55, .108), P(.63, .09), P(.71, .068)], [P(.57, .2), P(.66, .175), P(.75, .1)], 11]]],
    [red, [[[P(.6, -.09), P(.65, -.078), P(.7, -.062)], [P(.63, -.185), P(.69, -.165), P(.745, -.095)], 9], ...[1, -1].map(k => [[[.12, 0], [.1, -.34]], [[-.62, -1.05], [-.3, -1.4]], 7, [-.098 * L, -.3 * L, k * .2], [-k * .4, 0, 0]]), [[P(.93, .036), P(.94, 0), P(.93, -.034)], [P(1.09, .135), P(1.045, .06), P(1.02, 0), P(1.045, -.06), P(1.09, -.13)], 17], [[[0, 0], [0, -.42]], [[-.95, -1.25], [-.35, -1.5]], 7, [-.12 * 1, -.245 * L, .072 * L], [0, -.75, 0]], [[[0, 0], [0, -.42]], [[-.95, -1.25], [-.35, -1.5]], 7, [-.12, -.245 * L, -.072 * L], [0, .75, 0]]]] ] });
}
function pike() {
  const spots = (g, w, h, r) => { g.fillStyle = '#dfe0a0'; for (let i = 0; i < 170; i++) { const y = .07 + r() * .33, x = .2 + r() * .72; for (const s of [0, 1]) { g.globalAlpha = .85; g.beginPath(); g.ellipse((x + s * .013) * w, (s ? 1 - y : y) * h, 6 + r() * 9, 4 + r() * 4, 0, 0, 7); g.fill(); } } g.globalAlpha = 1; };
  const top = curve([[0, .003], [.014, .012], [.05, .018], [.11, .03], [.18, .055], [.28, .07], [.5, .074], [.68, .064], [.8, .042], [.88, .026], [.95, .03]]), low = curve([[0, .001], [.014, .004], [.05, .009], [.11, .034], [.18, .055], [.28, .07], [.5, .076], [.68, .062], [.8, .04], [.88, .026], [.95, .03]]), wide = curve([[0, .004], [.014, .025], [.05, .031], [.11, .036], [.18, .046], [.3, .055], [.5, .055], [.7, .042], [.85, .019], [.95, .007]]);
  const L = 11.4, P = (t, x) => [x * L, -t * L], f = wet({ map: rays('#c9793a', '#6b6a30', 13), side: T.DoubleSide });
  return swimmer({ L, top, low, wide, skin: wet({ map: hide({ back: '#39481f', side: '#74843a', belly: '#f2ecd2', mark: spots, scale: 10, seed: 11 }) }), eye: [.1, .019, .155, 0x59672e], jaw: [.118, 0x9aa25c], fins: [[f, [
    [[P(.72, .058), P(.78, .046), P(.84, .034)], [P(.75, .15), P(.81, .145), P(.885, .075)], 13], [[P(.74, -.05), P(.79, -.043), P(.84, -.033)], [P(.77, -.135), P(.83, -.13), P(.885, -.07)], 11], [[P(.93, .027), P(.94, 0), P(.93, -.026)], [P(1.07, .115), P(1.035, .05), P(1.0, 0), P(1.035, -.05), P(1.07, -.115)], 17],
    ...[1, -1].map(k => [[[.12, 0], [.1, -.4]], [[-.6, -1.1], [-.3, -1.45]], 7, [-.066 * L, -.46 * L, k * .22], [-k * .4, 0, 0]]), [[[0, 0], [0, -.42]], [[-.8, -1.15], [-.25, -1.35]], 7, [-.3, -.2 * L, .044 * L], [0, -.7, 0]], [[[0, 0], [0, -.42]], [[-.8, -1.15], [-.25, -1.35]], 7, [-.3, -.2 * L, -.044 * L], [0, .7, 0]]]]] });
}

/* ---------- вещи ---------- */
function boot() {
  const b = B(), S = [[0, 0, 0, 1.62, 1.36], [0, -1.5, 0, 1.56, 1.3], [.02, -3, .06, 1.46, 1.2], [-.08, -4.2, .28, 1.5, 1.2], [-.5, -5.15, .7, 1.62, 1.22], [-1.5, -5.85, 1.18, 1.42, 1.3], [-2.75, -6.25, 1.36, 1.14, 1.42], [-3.9, -6.42, 1.46, .98, 1.42], [-4.75, -6.5, 1.54, .84, 1.2], [-5.3, -6.55, 1.57, .5, .72], [-5.42, -6.56, 1.57, .06, .1]], C = [0, 1, 2, 3, 4].map(i => curve(S.map((s, j) => [j / (S.length - 1), s[i]])));
  const at = (k, a, d = 0) => { const [x, y, t, p, q] = C.map(f => f(k)), n = [Math.cos(t), -Math.sin(t)], c = Math.cos(a) * (p + d), w = (k > .05 ? .045 * Math.sin(k * 60) * smooth(.28, .36, k) * (1 - smooth(.5, .62, k)) : 0) * Math.max(0, -Math.cos(a)); return [x - n[0] * -c - n[0] * w, y + n[1] * -c * -1 + n[1] * -w, Math.sin(a) * (q + d)]; };
  b.add(sheet(60, 36, (u, v) => at(u, v * TAU), true), 'boot').add(sheet(10, 36, (u, v) => at(u * .3, v * TAU, -.13), true), 'inside').add(tubePath(Array.from({ length: 33 }, (_, i) => at(0, i / 32 * TAU, -.05)), .13, 64, 8), 'boot');
  b.add(new T.SphereGeometry(1, 28, 18), 'boot', [.45, -5.75, 0], [0, 0, 0], [1.28, 1.35, 1.16]);
  const s = new T.Shape(); s.moveTo(1.75, 0); s.bezierCurveTo(1.75, .95, 1.1, 1.22, .2, 1.18); s.bezierCurveTo(-1.2, 1.1, -2.2, 1.5, -3.6, 1.5); s.bezierCurveTo(-4.9, 1.5, -5.65, .8, -5.65, 0); s.bezierCurveTo(-5.65, -.85, -4.9, -1.42, -3.6, -1.42); s.bezierCurveTo(-2.2, -1.42, -1.2, -1.1, .2, -1.18); s.bezierCurveTo(1.1, -1.22, 1.75, -.95, 1.75, 0); b.add(ext(s, .42, .1).rotateX(PI / 2), 'sole', [0, -7.25, 0]);
  const h = new T.Shape(); h.absarc(.55, 0, 1.18, -PI / 2, PI / 2); h.lineTo(-.75, 1.1); h.lineTo(-.75, -1.1); h.closePath(); b.add(ext(h, .75, .1).rotateX(PI / 2), 'sole', [0, -7.8, 0]);
  for (let i = 0; i < 7; i++) { const k = .07 + i * .062, l = at(k, PI - .5, .05), r = at(k, PI + .5, .05), m = at(k + .03, PI, .13); b.add(tubePath([l, m, r], .075, 12, 6), 'lace').add(tube(.05, .15, -.03, .05, 'x', 14), 'gold', l, [0, .5, 0]).add(tube(.05, .15, -.03, .05, 'x', 14), 'gold', r, [0, -.5, 0]); }
  b.add(tubePath([at(.06, PI - .4, .1), [-2.1, -.7, .9], [-2.35, -2.2, .7], [-2.05, -3.3, .95]], .07, 24, 6), 'lace').add(tubePath([at(.06, PI + .4, .1), [-2.2, -.9, -.5], [-2.5, -1.9, -.2], [-2.2, -2.7, -.4]], .07, 24, 6), 'lace');
  weed(b, [[1.5, -.2, .4, 4.6, .3], [1.2, -.1, -.6, 3, 1.4], [-3.9, -5.45, .8, 3.4, .2], [-3.2, -5.2, 1.1, 2.3, 2]]); const o = b.done(mats()); o.children.forEach(m => { m.position.set(1.3, -.1, 0); }); return o;
}
function can() {
  const b = B(), p = [[0, -5.2], [1.7, -5.2], [1.78, -5.28], [1.9, -5.28], [1.9, -5.05], [1.82, -5]]; for (let i = 0; i <= 5; i++) p.push([1.8, -4.4 + i * .62], [1.87, -4.24 + i * .62], [1.8, -4.08 + i * .62]); p.push([1.82, -.55], [1.9, -.5], [1.9, -.28], [1.78, -.28], [1.74, -.5], [1.74, -5.05], [0, -5.05]);
  b.add(lathe(p, 'y', 56), 'can').add(new T.CylinderGeometry(1.885, 1.885, 3.1, 48, 1, true, -2.35, 4.7).translate(0, -2.9, 0), 'paper');
  const s = new T.Shape(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = 1.68 + .05 * Math.sin(i * 2.6); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.holes.push(hole(1.25, 0, .16)); b.add(ext(s, .06, .01).rotateX(PI / 2), 'can', [-1.05, .95, 0], [0, 0, 1.02]).add(new T.TorusGeometry(1.2, .05, 8, 40).rotateX(PI / 2), 'can', [-1.02, .98, 0], [0, 0, 1.02]);
  weed(b, [[1.75, -.3, .5, 3.4, .2], [-1.5, -.3, 1.1, 4.4, 1], [.4, -.3, 1.85, 2.4, 2]], 9); const o = b.done(mats()); o.children.forEach(m => m.position.set(.4, -2, 0)); return o;
}
function duck() {
  const b = B(), body = new T.SphereGeometry(1, 48, 32), p = body.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = smooth(.25, 1, x); y = y * (y > 0 ? .86 : .92) + t * t * .78; z *= 1 - .3 * t; if (y < -.62) y = -.62 + (y + .62) * .3; p.setXYZ(i, x * 2.35, y * 1.75, z * 1.75); } body.computeVertexNormals();
  b.add(body, 'duck', [0, -4.15, 0]).add(new T.SphereGeometry(1, 32, 20), 'duck', [-1.2, -3.05, 0], [0, 0, 0], [1.12, .85, 1.02]).add(new T.SphereGeometry(1.34, 40, 28), 'duck', [-1.35, -2, 0]);
  for (const s of [1, -1]) { b.add(new T.SphereGeometry(1, 28, 18), 'duck', [.45, -3.85, s * 1.42], [s * .12, s * .16, .3], [1.25, .72, .42]).add(new T.SphereGeometry(.3, 18, 14), 'white', [-2.22, -1.62, s * .72], [0, 0, 0], [.7, 1.1, .8]).add(new T.SphereGeometry(.18, 16, 12), 'eye', [-2.42, -1.62, s * .77], [0, 0, 0], [.6, 1.1, .9]); }
  b.add(new T.SphereGeometry(1, 28, 16), 'beak', [-2.75, -2.18, 0], [0, 0, -.16], [.85, .2, .66]).add(new T.SphereGeometry(1, 28, 16), 'beak', [-2.55, -2.46, 0], [0, 0, .12], [.62, .15, .5]).add(tubePath([[-1.35, .15, 0], [-1.35, -.4, 0], [-1.35, -.68, 0]], .05, 8, 6), 'string');
  const o = b.done(mats()); o.children.forEach(m => m.position.set(1.35, -.1, 0)); return o;
}
function key() {
  const b = B(), R = (x, y, r, w) => b.add(new T.TorusGeometry(r, w, 18, 56), 'gold', [x, y, 0], [0, 0, 0], [1, 1, .8]); R(0, -1.05, .82, .2); R(-1.05, -2.35, .82, .2); R(1.05, -2.35, .82, .2); b.add(new T.SphereGeometry(.5, 28, 20), 'gold', [0, -1.95, 0], [0, 0, 0], [1, 1, .7]).add(new T.SphereGeometry(.26, 24, 16), 'red', [0, -1.95, .28]).add(new T.SphereGeometry(.26, 24, 16), 'red', [0, -1.95, -.28]);
  b.add(lathe([[0, -8.6], [.2, -8.6], [.3, -8.5], [.3, -5.8], [.44, -5.7], [.44, -5.5], [.3, -5.4], [.3, -3.9], [.36, -3.8], [.56, -3.65], [.6, -3.5], [.56, -3.35], [.4, -3.25], [.5, -3.05], [.5, -2.9], [.3, -2.7], [0, -2.6]], 'y', 36), 'gold');
  const s = new T.Shape(); [[.1, -8.3], [1.75, -8.3], [1.75, -7.65], [1.25, -7.65], [1.25, -7.4], [1.75, -7.4], [1.75, -6.95], [.95, -6.95], [.95, -6.7], [1.75, -6.7], [1.75, -6.15], [.1, -6.15]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); s.holes.push(hole(.62, -7.55, .16)); b.add(ext(s, .34, .06), 'gold');
  weed(b, [[-1.2, -3.1, 0, 3.6, .3], [-.9, -3.1, .1, 2.2, 1.5]], 4); const o = b.done(mats()); o.children.forEach(m => m.position.set(0, .15, 0)); return o;
}
function tyre() {
  const b = B(), p = [[2.35, -.62], [2.5, -.78], [2.95, -.98], [3.6, -1.06], [4.05, -.98], [4.3, -.8], [4.42, -.4], [4.44, 0], [4.42, .4], [4.3, .8], [4.05, .98], [3.6, 1.06], [2.95, .98], [2.5, .78], [2.35, .62], [2.42, .55], [2.8, .7], [3.7, .78], [4.1, .4], [4.14, 0], [4.1, -.4], [3.7, -.78], [2.8, -.7], [2.42, -.55], [2.35, -.62]];
  b.add(lathe(p, 'z', 88), 'tyre'); for (const s of [1, -1]) for (const r of [2.75, 3.75]) b.add(new T.TorusGeometry(r, .05, 6, 72), 'tyre', [0, 0, s * (r < 3 ? .92 : 1.05)]); const k = new T.BoxGeometry(.34, .34, .62), m = 40; for (let i = 0; i < m; i++) { const a = i / m * TAU; for (const [z, d, t] of [[.62, 0, .45], [-.62, .5, -.45], [0, .25, 0]]) { const q = a + d / m * TAU, r = 4.43; b.add(k, 'tyre', [Math.cos(q) * r, Math.sin(q) * r, z], [0, 0, q]); } }
  weed(b, [[-3, -2.9, .9, 3.2, .4], [-2.2, 3.6, .9, 5.2, .2], [1.2, 4.1, 1, 4.4, 1.2], [2.6, -3.4, .8, 2.5, 2], [.3, -4.2, .5, 2.1, 1]], 8); const o = b.done(mats()); o.children.forEach(m => m.position.set(0, -4.45, 0)); return o;
}
function bottle() {
  const b = B(); b.add(lathe([[0, -8.3], [.5, -8.5], [1.35, -8.7], [1.6, -8.55], [1.66, -8.3], [1.66, -4.2], [1.5, -3.4], [.85, -2.5], [.62, -1.9], [.58, -.8], [.72, -.75], [.74, -.45], [.62, -.4], [.42, -.4], [.42, -1.9], [.65, -2.6], [1.3, -3.5], [1.5, -4.3], [1.5, -8.2], [0, -8.1]], 'y', 56), 'bottle').add(cyl(.47, .4, .95, 'y', 28), 'cork', [0, -.55, 0]);
  const g = sheet(4, 70, (u, v) => { const a = v * TAU * 2.4, r = .5 - .1 * v; return [Math.cos(a) * r, -3.6 - u * 3.9, Math.sin(a) * r]; }); b.add(g, 'scroll', [-.35, -.15, 0], [0, 0, .1]).add(new T.TorusGeometry(.53, .07, 10, 36).rotateX(PI / 2), 'red', [.24, -5.6, 0], [0, 0, .1]);
  b.add(tubePath([[0, .1, 0], [0, -.3, 0]], .05, 6, 6), 'string'); weed(b, [[.6, -1.2, .4, 5.4, .3], [-.6, -1.4, .3, 3.8, 1.2], [-1.6, -4.6, .3, 3, 2]], 12); return b.done(mats());
}
function screw() {      // та самая лишняя деталь
  const b = B(), p = [[0, -8.2], [.18, -8.1]]; for (let i = 0; i <= 15; i++) p.push([.5, -7.9 + i * .34], [.74, -7.73 + i * .34]); p.push([.5, -2.45], [.62, -2.35], [.62, -1.55], [0, -1.55]); b.add(lathe(p, 'y', 40), 'shine');
  const s = new T.Shape(); s.absarc(0, 0, 1.6, 0, TAU, false); b.add(ext(s, .75, .2, 48).rotateX(PI / 2), 'shine', [0, -1.25, 0]); for (const k of [1, -1]) { const h = new T.Shape(); h.absarc(0, 0, 1.6, .2, PI - .2, false); h.closePath(); b.add(ext(h, .42, .13, 40).rotateX(-PI / 2 * k), 'shine', [0, -.72, 0]); } b.add(box(3.1, .1, .5, .02), 'eye', [0, -.86, 0]).add(tubePath([[0, .1, 0], [0, -.5, 0], [0, -.88, 0]], .05, 8, 6), 'string'); return b.done(mats());
}
// Поющая рыба из этой же игры: на дощечке, живая. Берём её детали и её же песню
function singer(M) {
  const S = Object.create(M); fish.looks(S); const o = new T.Group(), g = new T.Group(), P = {}; for (const id of fish.level.order) { const seen = ['skin', 'eyes', 'tail', 'button', 'name', 'jaw', 'mjaw', 'mturn', 'mtail', 'tlever', 'skull'].includes(id); const q = seen ? fish.make(id, S) : new T.Group(), h = fish.home[id]; q.position.set(...h); q.visible = ['skin', 'eyes', 'tail', 'button', 'name', 'jaw'].includes(id); P[id] = { obj: q, home: V(...h), placed: true, loose: false, def: {} }; if (q.visible) g.add(q); }
  // дощечка своя, полегче: у настоящей пятьдесят тысяч граней
  const s = new T.Shape(), w = 4.2, h = 2.3, c = .42; s.moveTo(-w + c, -h); s.lineTo(w - c, -h); s.absarc(w, -h, c, PI, PI / 2, true); s.lineTo(w, h - c); s.absarc(w, h, c, -PI / 2, -PI, true); s.lineTo(-w + c, h); s.absarc(-w, h, c, 0, -PI / 2, true); s.lineTo(-w, -h + c); s.absarc(-w, -h, c, PI / 2, 0, true);
  const b = new Build().add(ext(s, .34, .07), 'walnut', [0, -.2, -.15]).add(tube(.56, .7, 0, .1, 'z', 40, .03), 'gold', [-2.6, -1.55, 0]).add(cyl(.57, .57, .05, 'z', 36), 'dark', [-2.6, -1.55, .03]); for (let i = 0; i < 19; i++) { const q = i ? (i < 7 ? i : i - 7) / (i < 7 ? 6 : 12) * TAU : 0, d = i ? i < 7 ? .2 : .4 : 0; b.add(cyl(.05, .05, .02, 'z', 10), 'eye', [-2.6 + Math.cos(q) * d, -1.55 + Math.sin(q) * d, .065]); }
  for (const k of [1, -1]) b.add(tubePath([[0, 3.6, 0], [k * 1.6, 2.8, -.1], [k * 3.2, 1.95, -.15]], .045, 14, 6), 'string').add(cyl(.09, .09, .5, 'z', 14), 'gold', [k * 3.2, 1.9, -.1]); g.add(b.done({ ...mats(), walnut: M.walnut }));
  g.position.set(.1, -3.6, 0); o.add(g); o.userData.parts = P; o.traverse(m => { m.castShadow = false; }); return o;
}

export const KINDS = [
  { id: 'perch', name: 'Perch', a: 'a perch', kg: [.18, 1.4], pull: .62, odds: 5, make: perch, tail: 1, len: 8.8 }, { id: 'pike', name: 'Pike', a: 'a pike', kg: [1.2, 8.5], pull: 1, odds: 3, make: pike, tail: 1, len: 11.4 },
  { id: 'boot', name: 'Old boot', a: 'an old boot', kg: [.9, 1.3], odds: 2, make: boot, len: 8 }, { id: 'can', name: 'Tin can', a: 'a tin can', kg: [.06, .09], odds: 2, make: can, len: 7.5 }, { id: 'duck', name: 'Rubber duck', a: 'a rubber duck', kg: [.07, .1], odds: 2, make: duck, len: 6.2 },
  { id: 'key', name: 'Treasure key', a: 'a treasure key', kg: [.14, .2], odds: 1.3, make: key, len: 8.6 }, { id: 'tyre', name: 'Old tire', a: 'an old tire', kg: [6.2, 8.4], odds: 1.6, make: tyre, len: 9 }, { id: 'bottle', name: 'Message in a bottle', a: 'a message in a bottle', kg: [.5, .7], odds: 1.4, make: bottle, len: 8.7 },
  { id: 'screw', name: 'Spare screw', a: 'the spare screw', kg: [.003, .004], odds: 1.2, make: screw, len: 8.2 }, { id: 'singer', name: 'Singing fish', a: 'the singing fish', kg: [.9, 1], odds: .7, make: singer, sings: true, len: 7 },
];
export const weigh = kg => kg < .95 ? `${kg < .1 ? Math.max(1, Math.round(kg * 1000)) : Math.round(kg * 100) * 10} g` : `${kg.toFixed(1)} kg`;
