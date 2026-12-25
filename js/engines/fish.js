// Поющая рыба на дощечке: резиновая шкура на пластмассовом скелете, три моторчика, четыре батарейки и песня.
// Миллиметры: X от головы к хвосту, Y вверх, Z к зрителю; z = 0 — лицо дощечки, середина рыбы на y = 0.
import * as T from '../../vendor/three.js';
import { cyl, lathe, ext, tube, box, brick, rounded, hole, link, poly, tubePath, spring, gearShape, wire, inside, click, Build } from '../kit.js';
import { caps, loadCaps, matcap, paint, inked, texture } from '../materials.js';
import { Rubber, net, outer, lip, gum, floorJaw, tongue, cheek, fin, tailFin, coat, bumps, rays, throat, skinAt, wide, smooth, hang, YT, YB, YM, ZC, HZ, NECK, JAW, TAIL } from './fish-skin.js';
import { SONGS } from './songs.js';

const PI = Math.PI, TAU = PI * 2, K = .025, V = (x, y, z) => new T.Vector3(x, y, z), YY = V(0, 1, 0), ZZ = V(0, 0, 1);
const B = () => new Build(K), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), at = (x, y, z) => [x * K, y * K, z * K];
if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);
const OUT = 1.32, WIDE = .62, DOWN = -.36, ZY = [0, -PI / 2, 0], XZ = [PI / 2, 0, 0], FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif';      // угол головы наружу, рта, хвоста до дощечки; ZY — фигура в плоскости (z, y), XZ — (x, z)
const BTN = [120, -64], EYE = [-100, 15, 14], PW = 168, PH = 92, PY = -8, FIX = [[32, 14], [32, -14], [64, 0]], RIBS = [[30, 22, 40], [30, -20, 40], [65, 10, 32]], SPK = [-104, -62], CELLS = [[-103, 21], [-51, 21], [-103, 49], [-51, 49]], POSTS = [[-145, 52], [145, 52], [-145, -52], [145, -52]], PCB = [[46, -46], [102, -86]];
const CR = [-58, -12], CRANK = 3.3, ROD = 19.8, PIN = [-79, -19.6], HOOK = [-68, -27], COIL = 13.4;      // кривошип рта: ось, радиус, тяга; палец на челюсти и крючок пружины

/* ---------- краски ---------- */
function looks(M) {
  if (M.skinF) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .56, .58], ...o }), matte = (color, o) => matcap('porcelain', { color, shade: [.7, .7, .72], ...o }), wet = o => matcap('wood', { lacquer: true, shade: [.56, .56, .54], ...o });
  Object.assign(M, {
    skinF: wet({ map: coat(), bumpMap: bumps(), bumpScale: 1.05, side: T.DoubleSide }), finF: matcap('porcelain', { map: rays(), shade: [.86, .86, .8] }), lipF: wet({ color: 0xa79a52 }), gumF: matcap('porcelain', { map: throat(), side: T.DoubleSide, shade: [.7, .66, .66] }), tongF: wet({ color: 0xe07a78 }), eyeW: wet({ color: 0xf3e6a8 }), eyeG: wet({ color: 0xd9a21e }), eyeB: paint(0x0c0c0e), rimF: matcap('rubber', { shade: [.6, .6, .6] }),
    boneF: matte(0xb9c3cb), boneD: matte(0x97a2ad), gearF: matte(0xf4ead0), pinF: paint(0xf2a71b), canF: met('rhodium', [.06, .03, 30], { tint: [1.02, 1.02, 1.03] }), capF: paint(0x1b1b1e), nickF: met('rhodium', [.05, .02, 30], { tint: [1.08, 1.07, 1.05] }), steelF: met('ground', [.08, .04, 34]), brassF: met('gilt', [.05, .03, 30], { tint: [1.25, 1.08, .8] }), plateF: met('brass', [.1, .05, 34], { shade: [.6, .54, .44] }),
    woodF: matcap('wood', { map: M.walnut.map, lacquer: true, shade: [.5, .46, .44] }), backF: matte(0x48464a), lidF: matte(0x6e675f), redF: paint(0xe0201a), pcbF: paint(0x1f7a4c), blobF: paint(0x0d0d10), coneF: matte(0x3a3a3e), cellF: paint(0x20242c), goldF: paint(0xd98a1c), cordR: matte(0xc6362c), cordB: matte(0x23262c), cordY: matte(0xe0b02e), cordW: matte(0xe9e6dc),
    inkF: inked(1100, 260, (g, W, H) => { g.lineWidth = 5; g.beginPath(); g.roundRect(26, 26, W - 52, H - 52, 18); g.stroke(); g.font = '700 66px Georgia,"DejaVu Serif",serif'; g.fillText('THE ONE THAT DIDN’T GET AWAY', W / 2, 108, W - 250); g.font = 'italic 400 46px Georgia,"DejaVu Serif",serif'; g.fillText('caught humming, 14 lb 6 oz', W / 2, 184); }, [.2, .13, .06]),
    pushF: inked(400, 400, (g, W) => { g.font = `700 40px ${FACE}`; const s = 'PRESS TO SING'; [...s].forEach((c, i) => { const a = -PI / 2 + (i - (s.length - 1) / 2) * .19; g.save(); g.translate(W / 2 + Math.cos(a) * 168, W / 2 + Math.sin(a) * 168); g.rotate(a + PI / 2); g.fillText(c, 0, 0); g.restore(); }); }, [1.12, 1.02, .8]),
    labF: inked(900, 420, (g, W, H) => { g.lineWidth = 4; g.strokeRect(10, 10, W - 20, H - 20); g.font = `700 62px ${FACE}`; g.fillText('4 × C  1.5 V', W / 2, 96); g.font = `500 38px ${FACE}`; g.fillText('This side to the wall.', W / 2, 196); g.fillText('Do not put the fish in water.', W / 2, 256); g.fillText('It has had enough.', W / 2, 316); }, [1, 1, .98]),
  });
}
const flat = (M, w, h, mat, x, y, z, back) => { const o = new T.Mesh(new T.PlaneGeometry(w * K, h * K), M[mat]); o.position.set(x * K, y * K, z * K); if (back) o.rotation.y = PI; o.userData.noGhost = true; o.receiveShadow = true; return o; };

/* ---------- скелет ---------- */
// ребро: кольцо по сечению рыбы; half 1 — передняя половина, −1 — задняя, 0 — целиком
const sect = (x, i, s0, s1, n = 24) => { const p = []; for (const s of [s0, s1]) for (let k = 0; k <= n; k++) { const a = s === s0 ? k / n : 1 - k / n; if (s0 === s1 && s === s1 && p.length > n) break; const q = skinAt(x, a, s, i); p.push([q[2], q[1]]); } return p; };
const rib = (x, half = 0, i = 3.5, w = 3) => { let s; if (half) s = poly([...sect(x, i, half, half), ...sect(x, i + w, half, half).reverse()]); else { s = poly(sect(x, i, 1, -1)); s.holes.push(new T.Path(sect(x, i + w, 1, -1).map(q => new T.Vector2(...q)))); } return ext(s, 2.8, .4, 4); };
// кусок ребра от доли a0 до a1
const arc = (x, half, a0, a1, i = 3.5, w = 3) => { const L = d => Array.from({ length: 13 }, (_, k) => { const q = skinAt(x, a0 + (a1 - a0) * k / 12, half, i + d); return [q[2], q[1]]; }); return ext(poly([...L(0), ...L(w).reverse()]), 2.8, .4, 4); };
const rail = (x0, x1, a, s, i = 5.2, r = 1.5) => tubePath(Array.from({ length: 7 }, (_, k) => skinAt(x0 + (x1 - x0) * k / 6, a, s, i)), r, 28, 8);
// зубчатый венец на лежачем колесе: зубья смотрят вверх или вниз
const crown = (b, x, z, r0, r1, y, h, n, mat) => { const r = (r0 + r1) / 2 + .4; for (let i = 0; i < n; i++) { const a = i / n * TAU; b.add(brick(r1 - r0 - .6, h, r * TAU / n * .5), mat, [x + Math.cos(a) * r, y, z - Math.sin(a) * r], [0, a, 0]); } return b; };
const dome = (x0, x1, a1, i, t) => net(26, 47, (u, q) => { const j = Math.round(q * 47), inn = j > 23, b = (inn ? 47 - j : j) / 23 * 2 - 1, x = x0 + (x1 - x0) * u, a = Math.abs(b) * a1(x), k = u === 0 || u === 1 ? i + t / 2 : inn ? i + t : i; return skinAt(x, a, b < 0 ? -1 : 1, k); }, undefined, true);
function motor(M, { dir, pin, box: bx, can, y, z, n, h = 14, w = 18 }) {      // банка со скошенными боками, редуктор, шестерёнка на валу
  const o = new T.Group(), s = new T.Shape(), a = Math.asin(h / w); s.absarc(0, 0, w / 2, -a, a, false); s.absarc(0, 0, w / 2, PI - a, PI + a, false); s.closePath(); const q = B(), mid = p => (p[0] + p[1]) / 2, len = p => Math.abs(p[1] - p[0]);
  q.add(ext(s, len(can), .8, 24), 'canF', [mid(can), y, z], ZY).add(box(len(bx), h, w - 1, 1.2), 'gearF', [mid(bx), y, z]).add(cyl(5, 5, 2.4, 'x', 28), 'capF', [can[1] + dir * -1, y, z]).add(cyl(2, 2, 3, 'x', 16), 'nickF', [can[1] - dir * 2.4, y, z]);
  for (const k of [1, -1]) q.add(brick(3.4, 1.6, .5), 'brassF', [can[1] - dir * 2, y + 2, z + k * 5.4]).add(cyl(1.3, 1.3, .6, 'z', 14), 'nickF', [mid(bx) + k * 2.6, y + k * (h / 2 - 2.6), z + w / 2 - .6]);
  const p = o.userData.pin = B().add(ext(gearShape(n, 1, .13), len(pin), .25, 2), 'pinF', [mid(pin), 0, 0], ZY).add(cyl(1.6, 1.6, len(pin) + 9, 'x', 16), 'nickF', [mid(pin) + dir * -3.4, 0, 0]).done(M); p.position.set(0, y * K, z * K); o.add(q.done(M), p); return o;
}
const NM = { dir: -1, pin: [15.4, 20.8], box: [27, 36], can: [36, 56], y: 9, z: 35, n: 12 }, TM = { dir: 1, pin: [74.6, 78.6], box: [71, 62], can: [62, 42], y: -9, z: 25, n: 10, w: 16 };
const MAKE = {
  frame: M => {
    const q = B(), pl = poly([[22, 21], [22, -21], [74, -9], [74, 9]]); pl.holes.push(hole(48, 0, 4.4), hole(30, 0, 5)); q.add(ext(pl, 2.4, .3, 16), 'boneF', [0, 0, 14]); for (const x of [40, 60]) q.add(rib(x, -1), 'boneF', [x, 0, 0], ZY); for (const a of [.27, .73]) q.add(rail(24, 72, a, -1), 'boneF');
    const w = poly([[13, -21.5], [44, -21.5], [44, 5.6], [33, 5.6], [33, 12.4], [44, 12.4], [44, 21.5], [13, 21.5]]); q.add(ext(w, 2.8, .4, 4), 'boneF', [23.6, 0, 0], ZY).add(rib(24, -1), 'boneF', [24, 0, 0], ZY); for (const y of [19.6, -19.6]) q.add(ext(link(NECK[0], NECK[1], 6, 23, 31, 7, [[NECK[0], NECK[1], 1.75]]), 3.4, .5, 20), 'boneF', [0, y, 0], XZ);
    for (const [x, y] of FIX) q.add(tube(1.15, 4.6, .1, 13.4, 'z', 28, .4), 'boneD', [x, y, 0]); for (const [x, y, z] of RIBS) q.add(tube(1.05, 3.4, 14, z, 'z', 24, .3), 'boneD', [x, y, 0]);
    for (const x of [40, 52]) q.add(box(3, 11, 11.4, .8), 'boneD', [x, 9, 20.4]); for (const x of [46, 58]) q.add(brick(3, 10, 2.4), 'boneD', [x, -9, 16]); q.add(box(4, 13, 8, .8), 'boneF', [70, 6, 17.6]).add(ext(link(TAIL[0], TAIL[1], 5, 70, 18.5, 5, [[TAIL[0], TAIL[1], 1.2]]), 2.6, .4, 18), 'boneF', [0, 11, 0], XZ); return q.done(M);
  },
  skull: M => {
    const q = B(), n = NECK, pl = poly([[-74, -20], [-74, 18], [-60, 27], [-34, 27], [-32, 10], [-32, -10], [-34, -26], [-60, -27.5], [-70, -29]]); pl.holes.push(hole(-46, 14, 6), hole(-61, 14, 5), hole(-42, -8, 5)); q.add(dome(-130, -64, x => .2 + .06 * smooth(-134, -112, x) + .11 * smooth(-96, -78, x), 3.6, 2.4), 'boneF').add(ext(pl, 2.2, .3, 16), 'boneF', [0, 0, 12]); q.add(rib(-34), 'boneF', [-34, 0, 0], ZY).add(rib(-62, -1), 'boneF', [-62, 0, 0], ZY).add(arc(-62, 1, 0, .43), 'boneF', [-62, 0, 0], ZY).add(arc(-62, 1, .79, 1), 'boneF', [-62, 0, 0], ZY);
    for (const s of [1, -1]) { for (const a of s > 0 ? [.2, .41, .81] : [.2, .5, .8]) q.add(rail(-66, -33, a, s), 'boneF'); for (const y of [1, -1]) q.add(tubePath([skinAt(-34, .5 - y * .2, s, 5), [-22, y * 17, 33 + s * 13], [-6, y * 9, 35 + s * 3]], 1.7, 20, 8), 'boneF'); q.add(ext(link(JAW[0], JAW[1], 4, -78, 8, 5, [[JAW[0], JAW[1], 1.9]]), 2.4, .4, 18), 'boneF', [0, 0, 30 + s * 20.6]).add(tube(7, 9, -3, 3, 'z', 32, .4), 'boneD', [EYE[0] + 1, EYE[1] - .6, 30 + s * 10]); }
    q.add(box(33, 11, 7, 1.6), 'boneF', [-18.5, 0, 34]).add(box(2.8, 74, 7, 1), 'boneF', [-34, 0, 34]).add(tube(1.9, 6.4, -17.4, 17.4, 'y', 32, .5), 'boneF', [n[0], 0, n[1]]).add(tube(6, 16.4, -4.4, 1.6, 'y', 56, .4), 'gearF', [n[0], 0, n[1]]); crown(q, n[0], n[1], 10, 16.4, 2.8, 2.8, 26, 'gearF').add(cyl(2.2, 2.2, 32, 'z', 18), 'boneD', [HOOK[0], HOOK[1], 27]).add(cyl(1, 1, 4, 'z', 14), 'nickF', [HOOK[0], HOOK[1], 44.4]); return q.done(M);
  },
  pin: M => B().add(cyl(1.7, 1.7, 46, 'y', 20), 'steelF', [0, 1, 0]).add(lathe([[0, 21.4], [3.4, 21.4], [3.7, 22], [3.2, 24], [0, 24.8]], 'y', 28), 'steelF').done(M),
  mturn: M => motor(M, NM), mtail: M => motor(M, TM),
  tlever: M => { const [x, z] = TAIL, q = B().add(tube(1.05, 4.7, .2, 9.4, 'y', 28, .4), 'gearF', [x, 0, z]).add(tube(0, 9.8, -2.2, .4, 'y', 44, .3), 'gearF', [x, 0, z]), s = poly([[86, 1], [92, 1.4], [97, 6], [111, 6.6], [111, -6.6], [97, -6], [92, .2], [86, .2]]); crown(q, x, z, 5.2, 9.8, -3.3, 2.4, 16, 'gearF'); s.holes.push(hole(101, 0, 2.2), hole(107, 0, 1.4)); return q.add(ext(s, 2.6, .4, 16), 'gearF', [0, 0, z]).add(box(10, 7.6, 4.4, 1), 'gearF', [90, 4.8, z]).done(M); },
  jaw: M => {
    const g = new T.Group(), Y = x => YM(x) - 1.5 - 8.6 * smooth(-138, -112, x), q = B(); q.add(net(20, 25, (u, v) => { const x = -131 + 43 * u, j = Math.round(v * 25), low = j > 12, t = (low ? 25 - j : j) / 6 - 1; return [x, Y(x) + (low ? -1 : 1) * (Math.abs(t) > .99 || u === 0 || u === 1 ? 0 : 1) - Math.abs(t) ** 3 * -2.4, 30 + clamp(t, -1, 1) * Math.max(1, wide(x, Y(x) - 1) - 3.6)]; }, undefined, true), 'boneD');
    for (const s of [1, -1]) q.add(ext(link(JAW[0], JAW[1], 3.8, -91, -21, 3, []), 2.4, .4, 18), 'boneD', [0, 0, 30 + s * 16.2]).add(cyl(1.7, 1.7, 8.2, 'z', 18), 'boneD', [JAW[0], JAW[1], 30 + s * 19.1]); q.add(ext(link(JAW[0], JAW[1], 3.8, PIN[0], PIN[1], 3), 2.4, .4, 18), 'boneD', [0, 0, 47.6]).add(cyl(1.5, 1.5, 4.6, 'z', 16), 'nickF', [PIN[0], PIN[1], 50]);
    const s = g.userData.coil = B().add(spring(2, COIL - 6, 6, .42), 'nickF', [3, 0, 0]).add(tubePath([[0, 0, 0], [1.4, 1.2, 0], [3, 1.9, 0]], .42, 8, 6), 'nickF').add(tubePath([[COIL - 3, 1.9, 0], [COIL - 1.4, 1.2, 0], [COIL, 0, 0]], .42, 8, 6), 'nickF').done(M); g.add(q.done(M), s); coil(s, 0); return inside(g);
  },
  mjaw: M => {
    const g = new T.Group(), s = new T.Shape(), a = Math.asin(14 / 18); s.absarc(0, 0, 9, -a, a, false); s.absarc(0, 0, 9, PI - a, PI + a, false); s.closePath(); g.add(B().add(ext(s, 21, .8, 24), 'canF', [...CR, 23.7]).add(box(17, 14, 7.6, 1.2), 'gearF', [...CR, 38]).add(cyl(1.6, 1.6, 6, 'z', 16), 'nickF', [...CR, 43]).add(cyl(1.2, 1.2, .6, 'z', 14), 'nickF', [CR[0] + 6, CR[1] + 4.4, 41.8]).add(cyl(1.2, 1.2, .6, 'z', 14), 'nickF', [CR[0] - 6, CR[1] - 4.4, 41.8]).done(M));
    const d = g.userData.disc = B().add(cyl(6.6, 6.6, 2.2, 'z', 36), 'pinF', [0, 0, 45.4]).add(cyl(1.4, 1.4, 6, 'z', 16), 'nickF', [CRANK, 0, 48.6]).add(cyl(2.4, 2.4, .7, 'z', 18), 'nickF', [0, 0, 46.8]).done(M); d.position.set(CR[0] * K, CR[1] * K, 0); const r = g.userData.rod = B().add(ext(link(0, 0, 3, ROD, 0, 3, [[0, 0, 1.6], [ROD, 0, 1.5]]), 1.8, .3, 18), 'gearF', [0, 0, 50.4]).done(M); g.add(d, r); tie(g, 0); return inside(g);
  },
  cover: M => { const q = B(); for (const x of [24, 40, 60]) q.add(rib(x, 1), 'boneF', [x, 0, 0], ZY); for (const a of [.24, .5, .76]) q.add(rail(23, 74, a, 1), 'boneF'); for (const [x, y, z] of RIBS) { const u = x > 60 ? [60, 68] : [24, 40]; q.add(ext(link(u[0], y, 2.6, u[1], y, 2.6, [[x, y, 1.1]]), 2.2, .3, 14), 'boneF', [0, 0, z + 1.1]).add(tube(1.05, 3.8, z, z + 2.2, 'z', 24, .3), 'boneD', [x, y, 0]); } return q.done(M); },
  skin: M => {
    const o = new T.Group(), R = o.userData.rubber = new Rubber(K), q = outer(), top = () => 0, low = x => hang(x, 0), up = x => -.14 * smooth(-88, -120, x); R.add(o, q.g, M.skinF, q.jaw, q.grid); for (const l of [0, 1]) { R.add(o, lip(l), M.lipF, l ? low : up, null, true); R.add(o, gum(l), M.gumF, l ? floorJaw : up, null, true); } R.add(o, tongue(), M.tongF, () => 1, null, true); for (const k of [1, -1]) R.add(o, cheek(k), M.gumF, (x, y, z, i) => i % 13 / 12, null, true);
    const S = (x, t) => [x, (t ? YT(x) : YB(x)) + (t ? -1.5 : 1.5), ZC(x)], F = [];      // плавники: два спинных, анальный, пара брюшных и пара грудных
    F.push(fin(30, 6, u => S(-30 + u * 50, 1), u => { const h = 26 * Math.sin((.12 + .8 * u) * PI) ** .6; return [6 + h * .34, h, 0]; }, [0, 0, 1], 8), fin(26, 6, u => S(24 + u * 38, 1), u => { const h = 27 * Math.sin((.2 + .7 * u) * PI) ** .7; return [7 + h * .45, h, 0]; }, [0, 0, 1], 9), fin(20, 6, u => S(36 + u * 26, 0), u => { const h = 21 * Math.sin((.24 + .68 * u) * PI) ** .7; return [7 + h * .4, -h, 0]; }, [0, 0, 1], 7));
    for (const s of [1, -1]) F.push(fin(14, 6, u => { const p = skinAt(-30 + u * 10, .9 - u * .03, s, 1.5); return p; }, u => [15 + u * 9, -15 + u * 3, s * 5], [.1, .3, s * .95], 5, 1.5), fin(18, 7, u => skinAt(-40 + u * 1.5, .6 + u * .12, s, 1.2), u => [30 - 5 * Math.abs(u - .3), 4 - u * 15, s * (9 - u * 2)], [-.25, .1, s * .96], 7, 1.4)); for (const g of F) R.add(o, g, M.finF, top); R.bend(0, 0, 0, 0, 0); return o;
  },
  eyes: M => {
    const o = new T.Group(), list = o.userData.list = []; for (const s of [1, -1]) { const d = V(-.58, .22, s * .78).normalize(), g = B(), cap = (r, a) => new T.SphereGeometry(r, 36, 14, 0, TAU, 0, a); g.add(cap(10.4, 1.9), 'eyeW').add(cap(10.55, .86), 'eyeG').add(cap(10.7, .52), 'eyeB').add(new T.TorusGeometry(10.3, 1.1, 10, 40).rotateX(PI / 2), 'rimF', [0, 1.6, 0]).add(cyl(3, 3, 12, 'y', 20), 'eyeW', [0, -6, 0]); const e = g.done(M); e.quaternion.setFromUnitVectors(YY, d); e.position.set(EYE[0] * K, EYE[1] * K, (30 + s * EYE[2]) * K); e.userData.d = d; e.userData.p0 = e.position.clone(); list.push(e); o.add(e); } return o;
  },
  tail: M => { const o = new T.Group(), R = o.userData.rubber = new Rubber(K); R.add(o, tailFin(), M.finF); R.bend(0, 0, 0, 0, 0); return inside(o); },
  plaque: M => {
    const q = B(), s = plaq(7), hexes = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = (i + (j & 1) / 2) * 6.2, y = j * 5.37; if (Math.hypot(x, y) < 20.6) hexes.push(hole(x, y, 2.5)); } const net = new T.Shape(); net.absarc(0, 0, 24.4, 0, TAU, false); net.holes.push(...hexes); s.holes.push(hole(...SPK, 24), hole(...BTN, 9.8), hole(78, -68, 4.9), hole(48, 0, 6), ...FIX.map(p => hole(...p, 1.9)));
    q.add(ext(net, 2.2, .3, 40), 'brassF', [SPK[0], SPK[1], -.3]).add(lathe([[23.4, -.4], [27, -.4], [27.4, .3], [26.6, 1.5], [25, 1.9], [23.8, 1.4], [23.4, .6]], 'z', 72), 'capF', [...SPK, 0]); const rim = plaq(0), rim2 = plaq(3.4); rim.holes.push(path(plaq(8.4))); rim2.holes.push(path(plaq(8.4))); q.add(ext(s, 4, .5, 14), 'woodF', [0, 0, -2]).add(ext(rim2, 7, 1.4, 12), 'woodF', [0, 0, -7]).add(ext(rim, 28, 2.2, 12), 'woodF', [0, 0, -23.4]);
    for (const [x, y] of POSTS) q.add(tube(1.05, 4.4, -34, -3.6, 'z', 24, .3), 'backF', [x, y, 0]); for (const [x, y] of [[50, -50], [98, -82]]) q.add(tube(.9, 3.2, -10.4, -3.6, 'z', 20, .2), 'backF', [x, y, 0]);
    for (const y of [6, 35, 64]) q.add(brick(110, 1.6, 17), 'backF', [-77, y, -12]); for (const x of [-132.4, -21.6]) q.add(brick(1.6, 59.6, 24), 'backF', [x, 35, -15.6]); for (const y of [21, 49]) { const f = y > 30 ? 1 : -1; q.add(brick(.5, 15, 14), 'nickF', [-131.3, y, -17]).add(brick(.5, 15, 14), 'nickF', [-22.7, y, -17]).add(spring(5, 3.4, 3, .55), 'nickF', [f > 0 ? -131 : -26.2, y, -17]); }
    for (const a of [PI / 2, -PI / 2]) q.add(box(9, 5, 12, .8), 'backF', [SPK[0] + Math.cos(a + .5) * 30.4, SPK[1] + Math.sin(a + .5) * 30.4, -9.6], [0, 0, a + .5]); return q.done(M);
  },
  button: M => {
    const o = new T.Group(), q = B().add(lathe([[9, 0], [16, 0], [16.6, .8], [16, 3.4], [13.4, 5.4], [12.4, 5.4], [12.2, 2.6], [9, 2.4]], 'z', 64), 'capF').add(lathe([[0, -18], [7.4, -18], [8, -17.4], ...Array.from({ length: 12 }, (_, i) => [i % 2 ? 8.9 : 8.2, -16.6 + i * 1.3]), [8.2, 2.4], [0, 2.4]], 'z', 44), 'capF').add(box(13, 12, 7, 1), 'backF', [0, 0, -21.4]); for (const k of [1, -1]) q.add(brick(1, 4, 6), 'brassF', [k * 3.6, 0, -27.4]); o.add(q.done(M), o.userData.cap = B().add(lathe([[0, 2.2], [11.6, 2.2], [11.9, 3], [11.7, 6.6], [10.6, 8.6], [8, 10.4], [4, 11.4], [0, 11.7]], 'z', 60), 'redF').done(M)); return o;
  },
  nut: M => { const s = new T.Shape(Array.from({ length: 6 }, (_, i) => new T.Vector2(Math.cos(i * PI / 3) * 14, Math.sin(i * PI / 3) * 14))); s.holes.push(hole(0, 0, 8.95)); return B().add(ext(s, 5, .7, 30), 'nickF', [0, 0, -6.6]).add(tube(8.95, 14.6, -4.4, -4, 'z', 44, .1), 'nickF').done(M); },
  speaker: M => {      // рама с окнами, диффузор, магнит
    const q = B().add(lathe([[13, -18], [13, -17], [25.4, -6.4], [28.4, -6], [28.8, -5], [28.4, -4.3], [25, -4.3]], 'z', 64), 'nickF').add(lathe([[25.4, -4.4], [24, -5.6], [21.6, -4.8], [9, -13.4], [7.6, -11.6], [4, -9.8], [0, -9.2]], 'z', 64), 'coneF').add(lathe([[0, -27.4], [13.4, -27.4], [14, -26.8], [14, -18.2], [13.4, -17.6], [0, -17.6]], 'z', 56), 'capF').add(lathe([[0, -28.6], [9, -28.6], [9.6, -28], [9.6, -27.2], [0, -27.2]], 'z', 40), 'nickF').add(box(12, 5, 1.2, .3), 'pcbF', [0, 19, -14.2], [.75, 0, 0]);
    for (let i = 0; i < 4; i++) q.add(net(2, 10, (u, v) => { const a = (i + .5) * PI / 2 + (v - .5) * 1.08, t = 15.4 + u * 7.4, z = -17 + (t - 13) * .855 - .15; return [Math.cos(a) * t, Math.sin(a) * t, z]; }, undefined, true), 'coneF'); return inside(q.done(M));
  },
  board: M => {
    const o = new T.Group(), [[x0, y0], [x1, y1]] = PCB, s = rounded(x0, y1, x1, y0, 2); s.holes.push(hole(50, -50, 1.1), hole(98, -82, 1.1)); const q = B().add(ext(s, 1.6, .1, 10), 'pcbF', [0, 0, -11.3]).add(lathe([[0, 4.2], [3, 3.7], [6, 2.2], [8, .4], [8.4, 0], [0, 0]].reverse(), 'z', 40), 'blobF', [69, -67, -12.1], [PI, 0, 0]).add(cyl(3.6, 3.6, 7, 'z', 28), 'capF', [78, -68, -7]).add(lathe([[0, 1.4], [2, 1], [3.4, 0], [3.6, -1.6], [0, -1.6]].reverse(), 'z', 28), 'eyeB', [78, -68, -2.4]);
    for (const [x, y, r, h, m] of [[90, -56, 4, 11, 'cellF'], [54, -76, 4, 11, 'cellF'], [63, -78, 2.6, 7, 'goldF']]) q.add(cyl(r, r, h, 'z', 26), m, [x, y, -12 - h / 2]).add(cyl(r * .84, r * .84, .3, 'z', 24), 'nickF', [x, y, -12.1 - h]); for (const [x, y] of [[84, -70], [86, -77], [92, -70]]) q.add(box(4, 3.4, 4.6, .8), 'blobF', [x, y, -14.4]); for (let i = 0; i < 6; i++) q.add(cyl(1, 1, 5, 'x', 12), i % 2 ? 'goldF' : 'cordW', [56 + (i % 3) * 8, -51 - Math.floor(i / 3) * 4, -13]).add(brick(9, .5, .5), 'nickF', [56 + (i % 3) * 8, -51 - Math.floor(i / 3) * 4, -12.6]); for (let i = 0; i < 9; i++) q.add(cyl(1, 1, .8, 'z', 12), 'nickF', [52 + i * 5, -47.8 - (i > 7 ? 2 : 0), -12.3]);
    o.add(q.done(M)); const W = (m, ...p) => { const w = wire(M, m, p.map(q => at(...q)), 1 * K); o.add(w); return w; };
    o.userData.wires = [W('cordR', [62, -48, -13], [60, -38, -20], [50, -16, -18], [47, -2, -8], [47, 1, 2]), W('cordY', [67, -48, -13], [66, -36, -21], [54, -14, -20], [50, 0, -8], [50, 1, 2]), W('cordB', [57, -48, -13], [50, -34, -20], [44, -14, -17], [46, -1, -8], [45.6, 0, 2]), W('cordW', [52, -60, -13], [30, -62, -20], [-20, -56, -17], [-70, -50, -22], [-102, -45, -14.6]), W('cordY', [52, -66, -13], [28, -68, -20], [-20, -62, -17], [-74, -58, -23], [-106, -45, -14.6]), W('cordR', [98, -60, -13], [106, -56, -24], [114, -58, -33], [123.6, -64, -29]), W('cordB', [98, -64, -13], [104, -70, -24], [110, -72, -33], [116.4, -64, -29]), W('cordR', [52, -54, -13], [30, -40, -22], [0, -8, -20], [-18, 14, -16], [-22, 20, -14]), W('cordB', [54, -50, -13], [36, -30, -22], [8, 20, -20], [-12, 46, -16], [-22, 50, -14])]; return o;
  },
  cells: M => { const o = new T.Group(), list = o.userData.list = []; CELLS.forEach(([x, y], i) => { const f = i > 1 ? 1 : -1, c = B().add(cyl(12.9, 12.9, 45, 'x', 48), 'cellF').add(cyl(12.95, 12.95, 13, 'x', 48), 'goldF', [f * 15, 0, 0]).add(cyl(11.8, 11.8, 47, 'x', 40), 'nickF').add(cyl(4, 4, 49.4, 'x', 28), 'nickF', [f * .9, 0, 0]).done(M); c.position.set(x * K, y * K, -17.4 * K); c.userData.p0 = c.position.clone(); list.push(c); o.add(c); }); return o; },
  back: M => {
    const s = plaq(9.2); s.holes.push(...POSTS.map(p => hole(...p, 1.4))); for (const x of [-86, 86]) { const h = new T.Path(); h.absarc(x, 66, 2.2, PI, 0, true); h.lineTo(x + 2.2, 60); h.absarc(x, 57, 4.4, .9, PI - .9, true); h.lineTo(x - 2.2, 60); h.closePath(); s.holes.push(h); } const q = B().add(ext(s, 2.4, .5, 12), 'lidF', [0, 0, -35.4]).add(ext(rounded(-134, 4, -20, 66, 4), 1.4, .4, 10), 'lidF', [0, 0, -37]); for (let i = 0; i < 6; i++) q.add(box(40, 1.6, 1.2, .5), 'lidF', [-77, 44 + i * 3, -38]); for (let i = 0; i < 7; i++) q.add(box(1.8, 26, 1.2, .5), 'lidF', [SPK[0] - 15 + i * 5, SPK[1], -36.9]);
    const o = q.done(M); o.add(flat(M, 76, 35, 'labF', 34, 24, -36.75, true)); return o;
  },
  name: M => { const o = B().add(ext(rounded(-56, -13.2, 56, 13.2, 3), 1.8, .5, 14), 'plateF', [0, 0, .95]).done(M), t = o.userData.tacks = [-1, 1].map(s => { const k = B().add(lathe([[0, 1.9], [3.1, 1.9], [3.2, 2.2], [2.4, 3.4], [0, 4]], 'z', 26), 'brassF').add(cyl(.8, .3, 5, 'z', 10), 'brassF', [0, 0, -.4]).done(M); k.position.x = s * 51.4 * K; return k; }); o.add(flat(M, 110, 26, 'inkF', 0, 0, 1.92), ...t); return o; },
};
// форма дощечки: прямоугольник с вогнутыми углами, d — отступ внутрь
function plaq(d) { const s = new T.Shape(), w = PW - d, h = PH - d, r = 22 + d; s.moveTo(-w + r - d, PY - h); s.lineTo(w - r + d, PY - h); s.absarc(PW, PY - PH, r, PI - Math.asin(d / r), PI / 2 + Math.asin(d / r), true); s.lineTo(w, PY + h - r + d); s.absarc(PW, PY + PH, r, -PI / 2 - Math.asin(d / r), -PI + Math.asin(d / r), true); s.lineTo(-w + r - d, PY + h); s.absarc(-PW, PY + PH, r, -Math.asin(d / r), -PI / 2 + Math.asin(d / r), true); s.lineTo(-w, PY - h + r - d); s.absarc(-PW, PY - PH, r, PI / 2 - Math.asin(d / r), Math.asin(d / r), true); s.closePath(); return s; }
const path = s => new T.Path(s.getPoints(12));
// пружина рта: от рычага челюсти к крючку на черепе, в осях челюсти
function coil(o, a) { const c = Math.cos(-a), s = Math.sin(-a), X = HOOK[0] - JAW[0], Y = HOOK[1] - JAW[1], x = JAW[0] + X * c - Y * s, y = JAW[1] + X * s + Y * c, dx = x - PIN[0], dy = y - PIN[1]; o.position.set(PIN[0] * K, PIN[1] * K, 44.4 * K); o.rotation.z = Math.atan2(dy, dx); o.scale.x = Math.hypot(dx, dy) / COIL; }
// кривошип и тяга: где палец диска, когда челюсть открыта на a
function tie(g, a) { const c = Math.cos(a), s = Math.sin(a), X = PIN[0] - JAW[0], Y = PIN[1] - JAW[1], x = JAW[0] + X * c - Y * s, y = JAW[1] + X * s + Y * c, dx = x - CR[0], dy = y - CR[1], d = Math.hypot(dx, dy), t = Math.atan2(dy, dx) - Math.acos(clamp((CRANK ** 2 + d * d - ROD ** 2) / (2 * CRANK * d), -1, 1)), { disc, rod } = g.userData; disc.rotation.z = t; rod.position.x = x * K; rod.position.y = y * K; rod.rotation.z = Math.atan2(CR[1] + Math.sin(t) * CRANK - y, CR[0] + Math.cos(t) * CRANK - x); }
const HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, [0, 0, 0]])); Object.assign(HOME, { pin: at(NECK[0], 0, NECK[1]), button: at(...BTN, 0), nut: at(...BTN, 0), speaker: at(...SPK, 0), name: at(0, -80, 0) });

/* ---------- порядок сборки ---------- */
const v = (az, el, r, x = 0, y = 0, z = 0, h = 1) => ({ az, el, r, h, t: at(x, y, z) }), F = [0, 0, 1], BK = [0, 0, -1], UPP = [0, 1, 0];
const BONES = v(34, 16, 3.05, -14, 0, 30, .9), BODY = v(-18, 18, 2.1, 44, 0, 26, 1), HEAD = v(34, 12, 2.1, -78, -2, 34, 1), REAR = (r = 4.2, x = 0, y = -8, az = 150, el = 14) => v(az, el, r, x, y, -20, .9);
const PLAY = v(25, 7, 4.35, -12, -8, 14, .72);
const slot = (o, k) => o.userData.list.forEach((g, i) => { const d = g.userData.d ? g.userData.d.clone().multiplyScalar(.1) : V(0, 0, -.13); g.position.copy(g.userData.p0).addScaledVector(d, 1 - k[i]); });
const LEVEL = {
  overview: v(27, 8, 4.4, -12, -6, 14, .72), title: v(27, 8, 4.4, -12, -6, 14, .72), play: PLAY, idle: 'It has been waiting for you', driver: 'driver', flips: [5], wonTitle: 'It sings!', wonWait: 5.2, won: ['It’s alive!', 'And it knows all the words'],
  trays: [['frame', 'skull', 'pin'], ['mturn', 'tlever', 'mtail'], ['jaw', 'mjaw', 'cover'], ['skin', 'eyes', 'tail'], ['plaque', 'button', 'nut'], ['speaker', 'board', 'cells'], ['back', 'name']], service: [],
  start: { touch: true, task: 'Press the red button', tip: 'Go on, it wants you to', view: v(25, 8, 4.35, -12, -8, 14, .72), hub: at(...BTN, 12), axis: F, dial: at(...BTN, 12), r: 1 },
  parts: {
    frame: { name: 'Body frame', task: 'Start with the body frame', tip: 'Drag the part to its outline', first: 'body frame', snd: 'cshell', take: 'wood', heavy: true, needs: [], ins: [0, 0, 2], show: [.1, -.5, 0], view: v(30, 16, 2.3, 34, 0, 20, .9) },
    skull: { name: 'Skull', task: 'Join the skull to the body', tip: 'Every singer needs a neck', first: 'skull', snd: 'cshell', take: 'wood', heavy: true, needs: ['frame'], ins: [-2, 0, 0], show: [.1, .5, 0], view: BONES },
    pin: { name: 'Neck pin', task: 'Drop in the neck pin', first: 'neck pin', snd: 'rail', needs: ['skull'], ins: [0, 1.7, 0], show: [0, 0, .5], view: v(22, 26, 2, 0, 14, 34, 1), tap: { points: [at(NECK[0], 24.8, NECK[1])], d: UPP, travel: .5, hits: 3, s: .8, snd: 'hit', end: 'wtight', task: 'Tap the pin down' } },
    mturn: { name: 'Neck motor', task: 'Lay in the neck motor', first: 'neck motor', snd: 'thin', needs: ['pin'], ins: [0, 0, 1.6], show: [.3, -.5, 0], view: v(-22, 24, 2, 26, 4, 30, 1), rock: { axis: [1, 0, 0], d: F, a: .16, travel: .16, n: 6, tick: 'tooth', snd: 'mesh', task: 'Wiggle it until the gears mesh' },
      turn: { axis: UPP, dir: 1, hub: at(NECK[0], 0, NECK[1]), dial: at(NECK[0], 0, NECK[1]), r: 2.5, reach: 5, turns: .2, clicks: 90, tick: 'camgear', hum: 'fservo', end: 'cdoor', task: 'Swing the head out by hand', tip: 'The motor will do this part for a living', view: v(10, 48, 3.7, -8, 0, 56, .9) } },
    tlever: { name: 'Tail lever', task: 'Hang the tail lever', tip: 'Small gear, big attitude', first: 'tail lever', snd: 'steel', needs: ['frame'], ins: [1.5, 0, 0], show: [.3, -.5, 0], view: v(-26, 28, 2, 76, 0, 24, 1), bolts: [{ p: at(TAIL[0], 12.3, TAIL[1]), d: UPP, s: .34, look: 'slim', len: 1.15 }] },
    mtail: { name: 'Tail motor', task: 'Lay in the tail motor', first: 'tail motor', snd: 'thin', needs: ['tlever', 'mturn'], ins: [0, 0, 1.6], show: [.3, -.5, 0], view: v(-22, 6, 2, 58, -4, 30, 1), rock: { axis: [1, 0, 0], d: F, a: .16, travel: .16, n: 4, tick: 'tooth', snd: 'mesh', task: 'Same trick: wiggle it in' } },
    jaw: { name: 'Lower jaw', task: 'Give it a lower jaw', tip: 'It comes with its own spring', first: 'lower jaw', snd: 'thin', take: 'wood', needs: ['skull'], ins: [-1.5, 0, 0], show: [.3, .5, 0], view: HEAD, ...click([-.09, 0, 0], { points: [{ p: at(-128, -13, 30), d: [-1, 0, 0] }], task: 'Push the chin until it snaps', time: .5, snd: 'estep' }) },
    mjaw: { name: 'Mouth motor', task: 'Fit the mouth motor', tip: 'Its little crank does the talking', first: 'mouth motor', snd: 'thin', needs: ['jaw'], ins: [0, 0, 1.5], show: [.2, .5, 0], view: v(20, 14, 2, -72, -6, 36, 1), ...click([0, 0, .16], { points: [{ p: at(...CR, 47), d: F }, { p: at(...PIN, 51), d: F }], task: 'Press the motor, then the rod', time: .3, snd: 'estep' }) },
    cover: { name: 'Rib cage', task: 'Close the rib cage', first: 'rib cage', snd: 'cshell', take: 'wood', needs: ['mtail'], ins: [0, 0, 1.8], show: [.2, -.5, 0], view: BODY, bolts: RIBS.map(([x, y, z]) => ({ p: at(x, y, z + 2.2), d: F, s: .3, look: 'slim', len: 1.1 })) },
    skin: { name: 'Rubber skin', task: 'Pull the skin on like a sock', tip: 'Tail end first, it stretches', first: 'rubber skin', snd: 'fskin', take: 'pulley', heavy: true, slow: true, needs: ['cover', 'mjaw'], ins: [-5.6, 0, 0], rail: 5.6, show: [.1, .5, 0], view: v(40, 14, 3.3, -44, 0, 30, .9), detents: { at: [.42, .6, .78], snd: 'fskin' }, rock: { axis: [1, 0, 0], d: [-1, 0, 0], a: .13, travel: .3, n: 6, tick: 'pulley', snd: 'fskin', task: 'Work it on, left and right' } },
    eyes: { name: 'Eyes', task: 'Give it eyes', tip: 'Now it is looking at you', first: 'eyes', snd: 'estep', take: 'glass', needs: ['skin'], ins: [0, 0, 1.4], show: [.1, .6, 0], view: v(52, 10, 2.1, -104, 4, 32, 1), each: o => o.userData.list.map(g => ({ o: g, d: g.userData.d.toArray(), len: 1.2 })), fit: o => slot(o, [0, 0]), fitted: o => slot(o, [1, 1]), press: { points: [1, -1].map(s => ({ p: at(EYE[0] - 5, EYE[1] + 2.4, 30 + s * (EYE[2] + 8)), d: V(-.58, .22, s * .78).normalize().toArray(), view: v(s > 0 ? 40 : 118, 10, 2, -104, 4, 32, 1) })), task: 'Press each eye into its socket', time: .3, snd: 'estep', move: slot } },
    tail: { name: 'Tail fin', task: 'Push on the tail fin', first: 'tail fin', snd: 'fflap', take: 'pulley', needs: ['skin'], ins: [2, 0, 0], show: [.1, -.5, 0], view: v(-24, 14, 2.6, 96, 0, 24, 1), detents: { at: [.55, .8], snd: 'fskin' }, ...click([.2, 0, 0], { points: [{ p: at(141, 0, 23), d: [1, 0, 0] }], task: 'Push it on to the very end', time: .8, snd: 'fskin' }) },
    plaque: { name: 'Plaque', task: 'Hang the fish on its plaque', tip: 'Genuine imitation walnut', first: 'plaque', snd: 'woodbase', take: 'wood', heavy: true, needs: ['eyes', 'tail'], ins: [0, 0, -2.6], show: [.1, .4, 0], view: v(32, 14, 4.05, 0, -8, 10, 1), bolts: FIX.map(([x, y]) => ({ p: at(x, y, -4), d: BK, s: .36, look: 'slim', len: .95, view: REAR(2.4, 40, 0, 160) })) },
    button: { name: 'Red button', task: 'Push the button through', tip: 'Do not press it yet', first: 'red button', snd: 'ckey', take: 'wood', needs: ['plaque'], ins: [0, 0, 1.5], show: [.2, .4, 0], view: v(-14, 12, 2.2, 104, -50, 0, 1) },
    nut: { name: 'Button nut', task: 'Turn it over. Add the nut', first: 'nut', snd: 'steel', needs: ['button'], ins: [0, 0, -1.5], show: [.4, .3, 0], view: REAR(2.35, 84, -30, 160), twist: { d: BK, travel: .24, turns: 4, time: 2.3, task: 'Screw the nut on' } },
    speaker: { name: 'Speaker', task: 'Lay in the speaker', tip: 'All that voice, 5 cm across', first: 'speaker', snd: 'cshell', take: 'steel', needs: ['plaque'], ins: [0, 0, -1.5], show: [.2, 2.7, 0], view: REAR(2.2, -92, -54, 160), ...click([0, 0, -.12], { points: [.5, PI + .5].map(a => ({ p: at(SPK[0] - Math.sin(a) * 27, SPK[1] + Math.cos(a) * 27, -6), d: BK })), task: 'Press the rim under both clips', time: .3, snd: 'estep' }) },
    board: { name: 'Circuit board', task: 'Fit the circuit board', tip: 'Both songs live under the black blob', first: 'circuit board', snd: 'thin', take: 'wood', needs: ['speaker', 'nut'], ins: [0, 0, -1.6], show: [.2, 2.7, 0], view: REAR(2.2, 60, -34, 162), bolts: [[50, -50], [98, -82]].map(([x, y]) => ({ p: at(x, y, -12.1), d: BK, s: .28, look: 'slim', len: .9 })) },
    cells: { name: 'Four batteries', task: 'Load four batteries', tip: 'Mind the plus and the minus', first: 'batteries', snd: 'battery', take: 'steel', heavy: true, needs: ['board'], ins: [0, 0, -1.6], show: [.2, 2.7, 0], view: REAR(2.5, -76, 26, 164), each: o => o.userData.list.map((g, i) => ({ o: g, d: BK, len: 1.3 + i * .35 })), fit: o => slot(o, [0, 0, 0, 0]), fitted: o => slot(o, [1, 1, 1, 1]), press: { points: CELLS.map(([x, y]) => ({ p: at(x, y, -30), d: BK })), task: 'Press each battery home', time: .22, snd: 'cdoor', move: slot }, then: async s => { s.twitch = 1.95; }, after: PLAY },
    back: { name: 'Back cover', task: 'It twitched. Close the back', tip: 'Before it changes its mind', first: 'back cover', snd: 'lid', take: 'wood', heavy: true, needs: ['cells'], ins: [0, 0, -2], show: [.15, 2.7, 0], view: REAR(), bolts: POSTS.map(([x, y]) => ({ p: at(x, y, -36.6), d: BK, s: .34, look: 'slim', len: .95 })) },
    name: { name: 'Name plate', task: 'Nail on the name plate', first: 'name plate', snd: 'thin', take: 'brass', needs: ['back'], ins: [0, 0, 1.5], show: [.2, .3, 0], view: v(6, 10, 2.4, 0, -66, 10, 1), tap: { points: [-51.4, 51.4].map(x => at(x, -80, 4)), d: F, travel: .1, hits: 2, s: .5, size: .3, snd: 'tap', end: 'wtight', task: 'Tap in the two brass tacks' } },
  },
};
LEVEL.order = LEVEL.trays.flat();

/* ---------- песня и движения ---------- */
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, Q = new T.Quaternion(), H = new T.Vector3(NECK[0] * K, 0, NECK[1] * K), HEADS = ['skull', 'jaw', 'mjaw', 'eyes'];
// удары хвостом: по слабым долям, а когда рыба молчит — по всем
for (const s of SONGS) { const quiet = t => !+(s.mouth[Math.round(t * 20)] || 0) && !+(s.mouth[Math.round(t * 20) + 3] || 0); s.slaps = s.beat.filter((t, i) => t > .5 && (i % 2 || quiet(t))); s.slaps.push(Math.min(s.len - .4, 15.62)); }
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, flash: 0, ready: false, running: false, show: false, clock: 0, yaw: 0, yv: 0, out: 0, jaw: 0, mouth: 0, tail: 0, tv: 0, flop: 0, fv: 0, song: 0, sing: null, dip: 0, down: 0, held: false, back: 0, twitch: 0, flap: null, msg: null, poked: 0, heard: 0, wait: 0 }); }
  stop() { this.running = this.show = false; this.quit(); }
  run() { Object.assign(this, { running: true, show: true, yaw: 1.2, out: 1.2, jaw: .3, clock: 0 }); }
  enter() { if (this.show) { this.show = false; this.out = 0; this.mouth = 0; } this.running = true; }
  hand(d) { this.held = true; const y = clamp(this.yaw + d, 0, OUT); d = y - this.yaw; this.yaw = y; this.yv = 0; if (y > 1.24) this.back = .45; return d; }
  kick() { if (this.ready && !this.running && !this.sing) this.push(); }
  progress() { return this.sing ? 1 : 0; }
  aim() { return at(...BTN, 11); }

  // красная кнопка: запела или замолчала
  push() { if (this.sing && !this.running) return; this.down = .18; this.b.sound('fbtn', 1); this.b.buzz(20); if (this.sing) { this.quit(); this.say('Fine. It was only getting started', 4); } else this.play(this.song); }
  play(i) { this.quit(); this.song = i; this.out = OUT; this.flap = null; this.msg = null; this.sing = { s: SONGS[i], t: this.running ? -.55 : -1.3, on: false, k: 0 }; }
  quit() { if (this.sing) this.b.loop(this.sing.s.n, 0); this.sing = null; this.out = 0; this.mouth = 0; this.b.loop('fservo', 0); }
  next() { const i = (this.song + 1) % SONGS.length; this.down = .18; this.b.sound('fbtn', .9, 1.05); this.play(i); }
  say(t, left = 5) { this.msg = { t, left }; }
  // тронули рыбу: дёргается и смотрит, кто это
  poke(k) { this.poked++; this.b.buzz(14); if (this.sing) { this.flap = this.flap || { t: 0, n: 1 }; return; } if (k === 'tail') { this.flap = { t: 0, n: 2 }; this.say('Two slaps. That means no', 4); } else if (k === 'head') { this.out = .9; this.wait = 1.5; this.bite = .55; this.say('Careful, it bites', 4); } else { this.out = .75; this.wait = 1.1; this.flap = { t: 0, n: 1 }; this.say(this.poked % 2 ? 'It hates that' : 'It is thinking of a song about you', 4); } }
  key(k, down, rep) { if (k !== ' ' && k !== 'Enter') return false; if (down && !rep) this.push(); return true; }
  teach() { this.say(this.sing ? 'Red button: quiet. Next song: more' : 'Red button. You know you want to', 5); }
  read() { const s = SONGS[this.song]; return [['Song', s.title], ['Time', `${clock(this.sing ? Math.max(0, this.sing.t) : 0)} / ${clock(s.len)}`]]; }
  lesson() { return this.msg ? this.msg.t : this.sing ? this.sing.t < 12 ? 'The button makes it stop. In theory' : 'Here comes the big finish' : !this.heard ? 'Press the red button' : this.heard < 2 ? 'It knows one more song' : this.poked ? 'Show the works to see it sing inside' : 'Give the fish a poke'; }

  touch(x, y, h) {
    const near = (p, r) => { const q = h.px(V(...p)); return Math.hypot(q.x - x, q.y - y) < Math.max(r * K * h.ppu, 26); }, me = this; if (near(at(...BTN, 8), 19)) { this.push(); h.buzz(16); return { tap: true, move() {}, up() {} }; } if (!this.running) return null;
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), hd = (X, y, Z) => at(NECK[0] + (X - NECK[0]) * c + (Z - NECK[1]) * s, y, NECK[1] - (X - NECK[0]) * s + (Z - NECK[1]) * c), k = near(hd(-105, 0, 30), 34) || near(hd(-70, 0, 32), 36) ? 'head' : near(at(118, 0, 30), 30) ? 'tail' : near(at(0, 0, 40), 40) || near(at(40, 0, 36), 36) || near(at(76, 0, 30), 26) ? 'body' : null; return k ? { orbit: true, move() {}, up(m) { if (!m) me.poke(k); } } : null;
  }
  step(dt) {
    const b = this.b, S = this.sing, was = this.yv; this.clock += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null; this.down = Math.max(0, this.down - dt); this.dip += ((this.down ? 1 : 0) - this.dip) * (1 - Math.exp(-dt * 34));
    if (this.back && (this.back -= dt) <= 0) { this.back = 0; this.held = false; } if (this.wait && (this.wait -= dt) <= 0) { this.wait = 0; if (!this.sing) this.out = 0; }
    if (this.twitch) { const p = this.twitch, t = this.twitch = Math.max(0, p - dt); if (p > 1.3 && t <= 1.3) { this.out = .62; this.flap = { t: 0, n: 2 }; this.bite = .4; } if (p > .7 && t <= .7) this.out = 0; }
    let mouth = 0, tail = 0;
    if (S) {
      const p = S.t, now = performance.now(), real = (now - (S.now || now)) / 1000; S.now = now; S.t += dt >= .05 && real < .4 && !window.__manual ? Math.max(dt, real) : dt;      // на медленном телефоне шаг кадра обрезан, а песня идёт своим ходом
      if (p < -.3 && S.t >= -.3 && !this.running) { this.running = true; b.started(); }
      if (S.t >= 0) { if (!S.on) { S.on = true; S.t = Math.max(S.t, .02); } const t = S.t + .1, m = i => +(S.s.mouth[i] || 0) / 9, i = Math.floor(t * 20 + .5), f = t * 20 + .5 - i; mouth = m(i) + (m(i + 1) - m(i)) * f; b.loop(S.s.n, .95, 1, { at: S.t, len: S.s.len + 2 });
        for (const q of S.s.slaps) { const d = t - q; if (d > -.3 && d < .24) tail = slap(d); if (p + .1 < q && t >= q) this.hit(q > 15 ? 1 : .55); }
        const n = Math.max(0, S.s.beat.findIndex(q => q > t)); this.out = OUT - .1 + .1 * (n % 2) - (t > 13 && t < 15.3 && n % 4 > 1 ? .55 : 0);      // кивает в такт, в проигрыше оглядывается
        if (t >= S.s.len) { b.loop(S.s.n, 0); this.sing = null; this.out = 0; this.heard |= 0; this.heard++; this.say('Thank you, thank you. It is here all week', 6); } }
    }
    if (this.bite) { this.bite = Math.max(0, this.bite - dt); mouth = Math.max(mouth, Math.abs(Math.sin(this.bite * 17)) * .9); }
    if (this.flap) { const f = this.flap, p = f.t; f.t += dt; const i = Math.floor(f.t / .42), d = f.t - i * .42 - .28; if (i >= f.n) this.flap = null; else { tail = slap(d); if (p - i * .42 - .28 < 0 && d >= 0) this.hit(.7); } }
    if (this.show) { const c = this.clock % 9; this.out = c < 6.6 ? 1.2 + .06 * Math.sin(this.clock * 1.6) : .12; mouth = c < 6.2 ? Math.max(0, .34 + .3 * Math.sin(this.clock * 2.3)) : 0; tail = .1 * Math.sin(this.clock * 1.9); }
    this.mouth = mouth; this.jaw += (mouth - this.jaw) * (1 - Math.exp(-dt * 36)); const t0 = this.tail; this.tail += (tail - this.tail) * (1 - Math.exp(-dt * 60)); const tv = (this.tail - t0) / Math.max(dt, .004); this.fv += ((clamp(-tv * .055, -.5, .5) - this.flop) * 420 - this.fv * 16) * dt; this.flop = clamp(this.flop + this.fv * dt, -.55, .55); if (this.tail < -.05) this.flop = Math.max(this.flop, -.05 - (this.tail - DOWN) * .4);
    if (!this.held) for (let i = 0; i < 2; i++) { this.yv += ((this.out - this.yaw) * 130 - this.yv * 15) * dt / 2; this.yaw += this.yv * dt / 2; if (this.yaw < 0) { this.yaw = 0; this.yv *= -.2; } }
    const run = clamp(Math.abs(this.yv) * .16, 0, .5) + (this.sing && mouth ? .05 : 0) + (tail ? .06 : 0); if (!this.held && !this.show) b.loop('fservo', run > .035 ? run : 0, clamp(.8 + Math.abs(this.yv) * .12, .8, 1.35));
  }
  hit(v) { this.b.sound('fflap', v); this.b.shake(.25 * v); this.b.buzz(8); }
  pose() {
    const o = this.p, live = id => o[id].placed && !o[id].loose; Q.setFromAxisAngle(YY, this.yaw); const j = this.jaw * WIDE, u = o.jaw.obj.userData.in.userData, m = o.mjaw.obj.userData.in;
    for (const id of HEADS) if (live(id)) { const q = o[id].obj; q.position.copy(H).applyQuaternion(Q).negate().add(H); q.quaternion.copy(Q); if (id === 'jaw') { const c = V(JAW[0] * K, JAW[1] * K, 0), r = c.clone().applyAxisAngle(ZZ, j).negate().add(c); q.position.add(r.applyQuaternion(Q)); q.quaternion.multiply(new T.Quaternion().setFromAxisAngle(ZZ, j)); } }
    if (live('jaw')) coil(u.coil, j); if (live('mjaw')) tie(m, j); if (live('mturn')) o.mturn.obj.userData.pin.rotation.x = this.yaw * 13.4 / 6; if (live('mtail')) o.mtail.obj.userData.pin.rotation.x = this.tail * 8.6 / 5;
    if (live('tlever')) { const q = o.tlever.obj, c = V(TAIL[0] * K, 0, TAIL[1] * K); Q.setFromAxisAngle(YY, -this.tail); q.quaternion.copy(Q); q.position.copy(c).applyQuaternion(Q).negate().add(c); }
    // шкура: на месте гнётся со скелетом, по дороге растянута по нему
    const s = o.skin, R = s.obj.userData.rubber; if (live('skin')) R.bend(this.yaw, j, this.tail, this.flop); else { const d = s.home.clone().sub(s.obj.position).divideScalar(K), on = s.obj.parent && s.obj.parent.name !== '' ? false : Math.abs(d.y) < 8 && Math.abs(d.z) < 8 && d.x > 0 && d.x < 235 && Math.abs(s.obj.quaternion.w) > .985; R.bend(0, 0, 0, 0, on ? d.x : 0); }
    o.tail.obj.userData.in.userData.rubber.bend(0, 0, live('tail') ? this.tail : 0, live('tail') ? this.flop : 0); o.button.obj.userData.cap.position.z = -this.dip * 3.4 * K;
  }
}
// взмах хвоста вокруг удара в момент 0: отвёл, шлёпнул по дощечке, отпустил
const slap = d => d < -.07 ? .62 * smooth(-.3, -.12, d) : d < 0 ? .62 + (DOWN - .62) * ((d + .07) / .07) ** 1.6 : DOWN * (1 - smooth(.03, .2, d));

export const fish = {
  id: 'fish', short: 'Singing Fish', words: { apart: 'The fish will come apart into pieces.', go: 'Make It Sing', take: 'wood', heavy: 'wood' }, name: 'Singing Fish', about: 'Press the button, it sings', price: 0, rate: 0, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, still: true, xray: ['skinF', 'finF', 'gumF', 'lipF', 'tongF'], body: { c: at(0, -8, 0), w: 8.6, d: 3, low: 3.2 },
  sounds: 'cshell wood rail hit wtight thin tooth mesh camgear cdoor steel wscrew estep pulley woodbase ckey twist tight battery lid brass tap glass bell wrong fbtn fservo fflap fskin fsong1 fsong2'.split(' '), note: 'Three motors: one for the neck, one for the mouth, one for the tail',
  controls: [{ label: 'Sing', act: s => s.push(), get: s => s.sing ? 'Stop' : 'Sing' }, { label: 'Next song', act: s => s.next() }, { label: 'Show the works' }],
};
