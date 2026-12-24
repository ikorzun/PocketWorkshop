// Мотор 1: бензиновый одноцилиндровый «hit & miss». Геометрия, уровень и кинематика.
// X — вдоль цилиндра (коленвал слева, головка справа), Y — вверх, Z — ось коленвала.
import * as T from '../../vendor/three.js';
import { plateMaterial, plateTexture } from '../materials.js';
import { cyl, lathe, box, ext, poly, hole, turned, spring, gearShape, Build, wire } from '../kit.js';

const G = { CX: -2.6, CY: 3.1, CR: .75, ROD: 3.9, ZB: 1.35, ZG: -2.05, ZF: 3.2, HX: 3.6, VY: .5 };
const PSI = Math.asin(.5 / 1.8);                               // направление на распредшестерню
G.CAMX = G.CX + 1.8 * Math.cos(PSI); G.CAMY = G.CY + .5;

const PI = Math.PI;

/* ---------- детали ---------- */
function frame(M) {
  const b = new Build();
  for (const z of [-1.45, 1.45]) b.add(box(17.8, .9, .85), 'wood', [-.45, .45, z]);
  for (const x of [-8.8, -4.75, .2, 3.6, 7.35]) {
    b.add(box(.9, .72, 2.1), 'wood', [x, .42, 0]);
    for (const z of [-1, 1]) b.add(cyl(.13, .15, .1, 'z', 6), 'brass', [x, .45, z * 1.9]).add(cyl(.07, .08, .12, 'z', 20), 'brass', [x, .45, z * 1.96]);
  }
  return b.done(M);
}

function base(M) {
  const b = new Build(), R = 'redCast', { CX, CY, ZB, CAMX, CAMY } = G;
  b.add(box(7.9, .36, 3.8, .09), R, [-.45, 1.08, 0]).add(box(7.1, .34, 2.4, .1), R, [-.45, 1.4, 0]);
  // стойки подшипников с полукруглым ложем
  const sh = poly([[-1.12, -1.65], [1.15, -1.65], [.84, -.5], [.84, 0]]);
  sh.lineTo(.43, 0); sh.absarc(0, 0, .43, 0, PI, true); sh.lineTo(-.84, 0); sh.lineTo(-.84, -.5);
  for (const z of [-ZB, ZB]) b.add(ext(sh, .8, .05), R, [CX, CY, z]);
  // щёки от стоек к цилиндру
  const web = poly([[-1.7, 1.45], [.6, 1.45], [.6, 3.0], [-.2, 2.95], [-1.72, 2.1]]);
  for (const z of [-1.12, 1.12]) b.add(ext(web, .3, .05), R, [0, 0, z]);
  // цилиндр: рубашка и зеркало
  b.add(lathe([[.79, -.42], [1.32, -.42], [1.42, -.34], [1.42, -.1], [1.3, 0], [1.3, 3.2], [1.42, 3.28], [1.42, 3.58], [.79, 3.58]], 'x'), R, [0, CY, 0]);
  const bore = lathe([[.79, 3.59], [.79, -.43]], 'x'); b.add(bore, 'ground', [0, CY, 0]);
  b.add(lathe([[.79, -.425], [.9, -.425]], 'x'), 'steel', [0, CY, 0]);
  b.add(box(3.1, 1.5, 2, .1), R, [1.8, 2.2, 0]);
  // водяной бачок и воронка
  b.add(box(3, 3.75, 2.72, .14), R, [1.8, 4.05, 0]);
  b.add(lathe([[.8, -.05], [.76, 0], [1.13, .62], [1.1, .68], [1.0, .68], [.62, .1], [0, .1]], 'y'), R, [1.8, 5.95, 0]);
  b.add(cyl(.6, .6, .02), 'dark', [1.8, 6.06, 0]);
  b.add(cyl(.22, .27, .2), R, [0, 4.42, 0]).add(cyl(.1, .1, .02), 'dark', [0, 4.53, 0]);
  // кронштейн распредшестерни и ось
  b.add(box(.72, 1.9, .34, .08), R, [CAMX, 2.85, -1.36]).add(cyl(.36, .36, .5, 'z'), R, [CAMX, CAMY, -1.5]).add(cyl(.13, .13, 1.17, 'z'), 'ground', [CAMX, CAMY, -1.885]);
  // направляющая толкателя: вилка, открытая вверх
  const fork = poly([[.095, -.2], [.21, -.2], [.21, .21], [-.21, .21], [-.21, -.2], [-.095, -.2]]); fork.lineTo(-.095, 0); fork.absarc(0, 0, .095, PI, 0, true); fork.closePath();
  b.add(box(.36, .42, .95, .07), R, [2.75, CAMY, -1.75]).add(ext(fork, .48, .02), 'ground', [2.75, CAMY, -2.35], [PI, PI / 2, 0]);
  // рычажок с шариком
  b.add(cyl(.09, .13, 1.55), R, [.66, 2.75, -1.62], [0, 0, .1]).add(new T.SphereGeometry(.2, 24, 16), R, [.57, 3.6, -1.62]).add(cyl(.16, .16, .3, 'z'), R, [.72, 2.05, -1.5]);
  const o = b.done(M);
  const tex = plateTexture(), pm = plateMaterial(tex);
  for (const s of [1, -1]) {
    const p = new T.Mesh(new T.PlaneGeometry(2.5, 1.875), pm);
    p.position.set(1.8, 4.5, s * 1.366); if (s < 0) p.rotation.y = PI; p.receiveShadow = true; o.add(p);
  }
  return o;
}

function piston(M) {
  const b = new Build();
  b.add(lathe([[0, .9], [.7, .9], [.76, .84], [.76, .68], [.72, .68], [.72, .6], [.76, .6], [.76, .5], [.72, .5], [.72, .42], [.76, .42], [.76, .32], [.72, .32], [.72, .24], [.76, .24], [.76, -.7], [.62, -.7], [.62, .1], [0, .1]].reverse(), 'x'), 'alu');
  for (const x of [.64, .46, .28]) b.add(lathe([[.7, .035], [.752, .03], [.752, -.03], [.7, -.035]].reverse(), 'x'), 'spring', [x, 0, 0]);      // поршневые кольца
  b.add(cyl(.16, .16, 1.44, 'z'), 'ground');
  const o = b.done(M);
  const r = new Build(), L = G.ROD;
  const s = poly([[-.1, -.24], [-L + .3, -.3], [-L + .3, .3], [-.1, .24]]);
  r.add(ext(s, .22, .03), 'milled').add(cyl(.3, .3, .42, 'z'), 'milled');
  for (const y of [-1, 1]) r.add(ext(poly([[-.4, y * .24], [-L + .42, y * .3], [-L + .42, y * .2], [-.4, y * .14]]), .36, .02), 'milled');
  const half = new T.Shape(); half.moveTo(0, .47); half.absarc(0, 0, .47, PI / 2, -PI / 2, true); half.lineTo(0, -.275); half.absarc(0, 0, .275, -PI / 2, PI / 2, false);
  r.add(ext(half, .56, .02), 'milled', [-L, 0, 0]);
  for (const y of [-.52, .52]) r.add(box(.24, .3, .5, .04), 'milled', [-L + .13, y, 0]);
  const rod = r.done(M); o.add(rod); o.userData.rod = rod;
  return o;
}

function crank(M) {
  const b = new Build(), { CR, ZB, ZG } = G;
  for (const s of [-1, 1]) {
    b.add(lathe([[0, 0], [.26, 0], [.26, 3.5], [.21, 3.56], [0, 3.56]], 'z'), 'ground', [0, 0, s > 0 ? .7 : -4.26]);
    b.add(ext(poly([[-1.25, -.52], [.78, -.52], [1.14, -.2], [1.14, .2], [.78, .52], [-1.25, .52]]), .34, .025), 'milled', [0, 0, s * .55]);
    b.add(lathe([[.26, -.42], [.42, -.42], [.42, .42], [.26, .42]], 'z', 40), 'bronze', [0, 0, s * ZB]);
    b.add(cyl(.45, .45, .05, 'z'), 'bronze', [0, 0, s * (ZB - .4)]);
  }
  b.add(cyl(.27, .27, .8, 'z'), 'ground', [CR, 0, 0]);
  const gs = gearShape(20, .06, PSI); gs.holes.push(hole(0, 0, .25));
  b.add(turned(ext(gs, .3, .015, 24), 'z'), 'brassSatin', [0, 0, ZG]).add(cyl(.36, .36, .12, 'z'), 'brassSatin', [0, 0, ZG - .18]);
  const at = [Math.cos(PSI) * .455, Math.sin(PSI) * .455, ZG - .155], o = b.add(cyl(.085, .085, .03, 'z', 20), 'mark', at).done(M); o.userData.mark = at;
  return o;
}

function rodcap(M) {
  const b = new Build();
  const half = new T.Shape(); half.moveTo(0, -.47); half.absarc(0, 0, .47, -PI / 2, -PI * 1.5, true); half.lineTo(0, .275); half.absarc(0, 0, .275, PI / 2, PI * 1.5, false);
  b.add(ext(half, .56, .02), 'milled');
  for (const y of [-.52, .52]) b.add(box(.22, .3, .5, .04), 'milled', [-.12, y, 0]);
  return b.done(M);
}

function cap(M) {
  const b = new Build(), s = new T.Shape();
  s.moveTo(-.84, .02); s.lineTo(-.84, .34); s.lineTo(-.56, .34); s.absarc(0, 0, .655, PI - .546, .546, true); s.lineTo(.84, .34); s.lineTo(.84, .02);
  s.lineTo(.43, .02); s.absarc(0, 0, .43, 0, PI, false);
  b.add(ext(s, .8, .045), 'red');
  b.add(lathe([[.1, .1], [.1, .6], [.17, .6], [.17, 0], [.2, 0], [.2, -.06]].reverse(), 'y', 28), 'brass', [0, .7, 0]).add(cyl(.1, .1, .02), 'dark', [0, .82, 0]);
  return b.done(M);
}

function camgear(M) {
  const b = new Build(), a = PSI + PI, st = PI * 2 / 40;
  const s = gearShape(40, .06, a + st / 2);
  for (let i = 0; i < 5; i++) s.holes.push(hole(Math.cos(a + .63 + i * PI * .4) * .7, Math.sin(a + .63 + i * PI * .4) * .7, .22));
  s.holes.push(hole(0, 0, .13));
  b.add(turned(ext(s, .28, .015, 24), 'z'), 'brassSatin');
  // кулачок: выступ повёрнут на 135°, чтобы открыть клапан на такте выпуска
  const c = new T.Shape(), n = 60, lobe = PI * .75;
  for (let i = 0; i <= n; i++) {
    const t = i / n * PI * 2, d = Math.atan2(Math.sin(t - lobe), Math.cos(t - lobe)), r = .34 + .22 * camLift(d);
    i ? c.lineTo(Math.cos(t) * r, Math.sin(t) * r) : c.moveTo(r, 0);
  }
  c.holes.push(hole(0, 0, .13));
  b.add(turned(ext(c, .26, .015), 'z'), 'ground', [0, 0, -.3]);
  const at = [Math.cos(a) * 1.045, Math.sin(a) * 1.045, -.145], o = b.add(cyl(.085, .085, .03, 'z', 20), 'mark', at).done(M); o.userData.mark = at;
  return o;
}
const camLift = d => Math.abs(d) < PI / 4 ? Math.cos(d * 2) ** 2 : 0;

function flywheel(M, side) {
  const b = new Build();
  b.add(lathe([[2.32, -.46], [2.36, -.5], [2.69, -.5], [2.75, -.44], [2.75, .44], [2.69, .5], [2.36, .5], [2.32, .46]], 'z', 96), 'steel');
  b.add(lathe([[2.32, .46], [2.24, .3], [2.24, -.3], [2.32, -.46]], 'z', 96), 'red');
  b.add(lathe([[.27, -.52], [.56, -.52], [.62, -.46], [.62, .46], [.56, .52], [.27, .52], [.27, -.52]], 'z', 48), 'red').add(lathe([[.262, -.53], [.36, -.53], [.36, .53], [.262, .53], [.262, -.53]], 'z', 32), 'steel');
  for (let i = 0; i < 6; i++) {
    const a = i * PI / 3 + PI / 6;
    b.add(cyl(.17, .26, 1.78, 'x', 20), 'red', [Math.cos(a) * 1.42, Math.sin(a) * 1.42, 0], [0, 0, a], [1, 1, .72]);
  }
  b.add(cyl(.1, .1, .2, 'y', 20), 'oxide', [0, .6, side * .3]);
  return b.done(M);
}

function pulley(M) {
  const b = new Build();
  b.add(lathe([[.27, 0], [1.02, 0], [1.06, .04], [1.06, .1], [.96, .16], [.96, .66], [1.06, .72], [1.06, .88], [1.02, .92], [.86, .92], [.82, .88], [.82, .12], [.27, .12]], 'z', 72), 'alu');
  b.add(lathe([[.27, .12], [.38, .12], [.38, .2], [.27, .2]], 'z', 40), 'bronze');
  return b.done(M);
}

function governor(M) {
  const b = new Build();
  b.add(lathe([[.265, .1], [.56, .1], [.56, -.06], [.265, -.06], [.265, .1]].reverse(), 'z', 40), 'brass');
  const o = b.done(M);
  const sp = new Build().add(lathe([[.265, 0], [.4, 0], [.4, -.1], [.31, -.12], [.31, -.24], [.4, -.26], [.4, -.36], [.265, -.36], [.265, 0]].reverse(), 'z', 40), 'brass').done(M);
  sp.position.z = -.08; o.add(sp); o.userData.spool = sp; o.userData.arms = [];
  for (let i = 0; i < 2; i++) {
    const h = new T.Group(); h.rotation.z = i * PI + .2;
    const st = new Build().add(box(1.07, .2, .12, .04), 'spring', [.835, 0, 0]).add(cyl(.12, .12, .34, 'z', 24), 'brass', [1.28, 0, -.08]).done(M);
    const a = new Build().add(box(.13, 1.05, .1, .04), 'spring', [0, .45, -.12]).add(box(.5, .12, .1, .04), 'spring', [-.24, -.02, -.12])
      .add(lathe([[0, -.32], [.16, -.29], [.27, -.14], [.3, .02], [.24, .2], [.12, .36], [.07, .44], [0, .46]], 'y', 32), 'brass', [0, 1.0, -.12], [0, 0, PI]).done(M);
    a.position.x = 1.28; h.add(st, a); o.add(h); o.userData.arms.push(a);
  }
  return o;
}

function head(M) {
  const b = new Build(), R = 'redCast';
  b.add(lathe([[0, .5], [1.3, .5], [1.42, .4], [1.42, .02], [1.36, 0], [0, 0]].reverse(), 'x'), R);
  b.add(box(.5, 1.95, .98, .1), R, [.62, 0, 0]);
  b.add(box(1.35, .42, .36, .1), R, [1.0, .5, -1.2]).add(cyl(.1, .1, .5), 'ground', [1.62, .445, -1.2]);
  b.add(cyl(.34, .36, .3), R, [.27, 1.38, 0]).add(cyl(.34, .36, .3, 'z'), R, [.27, -.5, 1.36]);
  b.add(cyl(.24, .24, .1, 'x', 6), 'zinc', [.54, 0, .95]);
  for (const y of [-.5, .5]) b.add(cyl(.18, .2, .2, 'x'), 'bronze', [.94, y, 0]);
  const o = b.done(M); o.userData.valves = [];
  for (const y of [.5, -.5]) {
    const v = new Build().add(cyl(.065, .065, 1.6, 'x', 16), 'ground', [.72, 0, 0]).add(cyl(.2, .24, .1, 'x', 28), 'steel', [1.4, 0, 0]).add(cyl(.42, .3, .1, 'x'), 'steel', [-.04, 0, 0]).done(M);
    v.position.y = y; const s = new Build().add(spring(.19, 1, 6), 'spring').done(M); s.position.set(1.02, y, 0); s.scale.x = .34;
    v.userData.spring = s; o.add(v, s); o.userData.valves.push(v);
  }
  return o;
}

function pushrod(M) {
  const o = new T.Group();
  const rod = new Build().add(cyl(.085, .085, 5.4, 'x', 20), 'ground', [2.42, 0, 0]).add(cyl(.15, .15, .2, 'z', 28), 'ground', [-.391, 0, 0])
    .add(box(.42, .1, .28, .03), 'milled', [-.2, .13, 0]).add(box(.42, .1, .28, .03), 'milled', [-.2, -.13, 0]).add(cyl(.16, .16, .12, 'x', 28), 'brass', [1.55, 0, 0])
    .add(spring(.15, .85, 6), 'spring', [1.62, 0, 0]).add(cyl(.13, .1, .16, 'x', 20), 'brass', [5.08, 0, 0]).done(M);
  const lever = new Build().add(box(.2, .3, 2.7, .08), 'red', [.21, 0, .03]).add(lathe([[.105, -.21], [.22, -.21], [.22, .21], [.105, .21], [.105, -.21]], 'y', 32), 'red', [.02, 0, 0])
    .add(cyl(.1, .1, .22, 'x', 20), 'zinc', [-.02, 0, 1.2]).add(cyl(.12, .12, .1, 'x', 20), 'zinc', [0, 0, -1.15]).done(M);
  lever.position.set(5.2, 0, 1.15); o.add(rod, lever); Object.assign(o.userData, { rod, lever });
  return o;
}

function muffler(M) {
  return new Build().add(cyl(.42, .42, .12, 'y', 6), 'stove', [0, .06, 0])
    .add(lathe([[.24, 0], [.22, .2], [.22, 1.85], [.3, 1.95], [.66, 2.45], [.68, 2.52], [.64, 2.6], [.3, 3.15], [.25, 3.3], [.25, 3.6]], 'y', 48), 'stove')
    .add(lathe([[.17, 3.4], [.17, 3.84], [.27, 3.84], [.28, 3.8], [.28, 3.56], [.24, 3.54]].reverse(), 'y', 40), 'brass').add(cyl(.17, .17, .02), 'dark', [0, 3.6, 0]).done(M);
}

function carb(M) {
  return new Build().add(cyl(.4, .4, .1, 'z', 6), 'brassSatin', [0, 0, .05]).add(cyl(.2, .2, .4, 'z', 28), 'brassSatin', [0, 0, .25])
    .add(cyl(.34, .34, .72, 'y'), 'brassSatin', [0, -.05, .62]).add(cyl(.27, .34, .14, 'y'), 'brassSatin', [0, .37, .62]).add(cyl(.12, .12, .42, 'y', 20), 'brassSatin', [0, .6, .62])
    .add(cyl(.21, .21, .2, 'y', 12), 'brass', [0, .85, .62])
    .add(lathe([[.15, 0], [.2, 0], [.3, .42], [.34, .45], [.3, .48], [.24, .46], [.13, .1]], 'z', 36), 'brassSatin', [0, -.02, .9])
    .add(cyl(.14, .18, .24, 'y', 24), 'brassSatin', [0, -.52, .62]).add(box(.62, .1, .16, .04), 'spring', [-.35, .12, .62]).add(new T.SphereGeometry(.1, 16, 12), 'brass', [-.68, .12, .62]).done(M);
}

function tank(M) {
  const b = new Build();
  b.add(lathe([[.7, 1.78], [.7, 1.85], [.8, 1.85], [.84, 1.8], [.84, 1.68], [.79, 1.62], [.79, -1.62], [.84, -1.68], [.84, -1.8], [.8, -1.85], [0, -1.85]].reverse(), 'z', 64), 'brass', [0, 1.0, 0]);
  b.add(lathe([[.7, 1.8], [.7, -1.7], [0, -1.7]], 'z', 48), 'brassSatin', [0, 1, 0]);
  for (const x of [-1, 1]) for (const z of [-1.45, 1.45]) b.add(box(.75, .1, .42, .03), 'brass', [x * 1.1, .05, z]);      // лапы под винты
  const foot = poly([[-.75, -.03], [.75, -.03], [.75, .47], [.6, .47]]); foot.absarc(0, 1, .8, -.7235, .7235 - PI, true); foot.lineTo(-.75, .47);      // ложемент по форме бака
  for (const z of [-1.45, 1.45]) b.add(ext(foot, .42, .02), 'rubber', [0, 0, z]);
  b.add(cyl(.2, .24, .22), 'brass', [0, 1.86, .7]).add(cyl(.27, .27, .12, 'y', 14), 'brass', [0, 2.0, .7]).add(cyl(.09, .09, .2), 'brass', [0, 2.14, .7]);
  b.add(cyl(.1, .1, .24, 'x', 20), 'brass', [-.84, .62, .9]).add(cyl(.7, .7, .02, 'z'), 'glass', [0, 1, 1.8]);
  const o = b.done(M);
  const fuel = new T.Mesh(new T.BufferGeometry(), M.fuel); fuel.position.set(0, 1, 1.7); o.add(fuel);
  o.userData.setFuel = k => {
    fuel.visible = k > .01; if (!fuel.visible) return;
    const r = .69, h = -r + 1.25 * r * k, a = Math.asin(h / r), s = new T.Shape(); s.absarc(0, 0, r, a, -PI - a, true);
    fuel.geometry.dispose(); fuel.geometry = new T.ExtrudeGeometry(s, { depth: 3.3, bevelEnabled: false, curveSegments: 40 }); fuel.position.z = -1.6;
  };
  o.userData.setFuel(0);
  const hx = G.HX + .27 - 6.75, hy = G.CY - .5 - .9 - .62;
  const h = wire(M, 'hose', [[-.95, .62, .9], [-1.5, .55, 1.05], [-2.2, .4, 1.7], [hx + .1, hy - .55, 2.1], [hx, hy - .1, 2.13], [hx, hy, 2.13]], .085);
  o.add(h); o.userData.wires = [h];
  return o;
}

function battery(M) {
  const b = new Build(), W = 3.3, D = 3.6, H = 2.5, n = 9, f = H / n;
  b.add(box(W - .02, H, D - .02, .03), 'wood', [0, H / 2, 0]);
  for (let i = 0; i < n; i++) for (const x of [-1, 1]) for (const z of [-1, 1])
    b.add(new T.BoxGeometry(.24, f * .96, .24), i % 2 ? 'woodEnd' : 'wood', [x * (W / 2 - .115), f * (i + .5), z * (D / 2 - .115)]);
  b.add(box(W + .12, .3, D + .12, .07), 'wood', [0, H + .17, 0]).add(cyl(.16, .2, .16), 'brass', [0, H + .4, 0]).add(new T.SphereGeometry(.17, 24, 16), 'brass', [0, H + .52, 0]);
  b.add(box(.5, .5, .06, .02), 'brass', [0, H - .06, D / 2 + .03]).add(cyl(.05, .05, .1, 'z', 12), 'rubber', [0, H - .16, D / 2 + .06]);
  b.add(cyl(.12, .12, .1, 'x', 20), 'rubber', [W / 2, .62, 1.35]); for (const z of [-1.4, 1.4]) b.add(box(.62, .07, .5, .02), 'brass', [W / 2 + .3, .035, z]).add(box(.07, .5, .5, .02), 'brass', [W / 2 + .03, .25, z]);
  return b.done(M);
}

function plug(M) {
  const o = new Build().add(cyl(.2, .22, .24, 'x', 6), 'zinc', [.2, 0, 0]).add(cyl(.12, .12, .3, 'x', 20), 'spring', [-.05, 0, 0])
    .add(lathe([[0, 1.0], [.09, 1.0], [.1, .8], [.12, .78], [.12, .7], [.14, .68], [.14, .6], [.17, .56], [.17, .3], [0, .3]].reverse(), 'x', 28), 'porcelain')
    .add(lathe([[0, 1.5], [.13, 1.48], [.19, 1.38], [.19, .86], [.15, .84]].reverse(), 'x', 28), 'silicone').done(M);
  const [x, y, z] = HOME.plug;
  const p = [[1.45, 0, 0], [1.75, -.05, .1], [1.9, -.6, .7], [1.2, -1.75, 1.18], [0, -2.06, 1.24]];
  for (const q of [[1, 1.02, 2.2], [-2.6, .98, 2.22], [-4.9, 1.05, 2.1], [-5.55, 1.45, 1.55], [-5.8, 1.52, 1.35]]) p.push([q[0] - x, q[1] - y, q[2] - z]);
  const w = wire(M, 'silicone', p, .075); o.add(w); o.userData.wires = [w];
  return o;
}

function oiler(M) {
  return new Build().add(cyl(.12, .12, .3, 'y', 20), 'brass', [0, .05, 0]).add(cyl(.26, .26, .14, 'y', 6), 'brass', [0, .22, 0])
    .add(lathe([[.0, .3], [.27, .3], [.28, .36], [.25, .4]], 'y', 36), 'brass').add(lathe([[.24, .38], [.24, .88]], 'y', 36), 'glass').add(cyl(.2, .2, .3, 'y'), 'fuel', [0, .55, 0])
    .add(cyl(.04, .04, .5, 'y', 12), 'ground', [0, .62, 0]).add(lathe([[.0, 1.02], [.12, 1.02], [.2, .96], [.28, .92], [.28, .86], [0, .86]].reverse(), 'y', 36), 'brass')
    .add(cyl(.09, .09, .24, 'y', 20), 'brass', [0, 1.12, 0]).add(cyl(.15, .15, .1, 'y', 12), 'brass', [0, 1.28, 0]).done(M);
}

const HOME = {
  base: [0, 0, 0], piston: [G.CX + G.CR + G.ROD + .45, G.CY, 0], crank: [G.CX, G.CY, 0], rodcap: [G.CX + G.CR, G.CY, 0],
  capA: [G.CX, G.CY, G.ZB], capB: [G.CX, G.CY, -G.ZB], camgear: [G.CAMX, G.CAMY, G.ZG],
  flyR: [G.CX, G.CY, G.ZF], flyL: [G.CX, G.CY, -G.ZF], pulley: [G.CX, G.CY, G.ZF + .53], governor: [G.CX, G.CY, -G.ZF - .63],
  head: [G.HX, G.CY, 0], pushrod: [0, G.CAMY, -2.35], muffler: [G.HX + .27, G.CY + 1.52, 0], carb: [G.HX + .27, G.CY - .5, 1.5],
  tank: [6.75, .9, 0], battery: [-7.45, .9, 0], plug: [G.HX + .56, G.CY, .95], oiler: [0, 4.52, 0],
};
const MAKE = { base, piston, crank, rodcap, capA: cap, capB: cap, camgear, flyR: M => flywheel(M, 1), flyL: M => flywheel(M, -1), pulley, governor, head, pushrod, muffler, carb, tank, battery, plug, oiler };

/* ---------- уровень ----------
   az/el — поворот мотора в градусах, r — половина ширины кадра, t — точка в центре экрана */
const { CX, CY, ZB, HX } = G, X0 = CX + G.CR;

const LEVEL = {
  overview: { az: 32, el: 20, r: 8.8, t: [-.8, 3.3, 0] },
  // что лежит под рукой на каждом этапе
  trays: [
    ['crank', 'base', 'rodcap', 'piston'],
    ['capA', 'camgear', 'capB'],
    ['muffler', 'pushrod', 'head', 'carb'],
    ['governor', 'flyR', 'pulley', 'flyL'],
    ['plug', 'tank', 'oiler', 'battery'],
  ],
  order: ['base', 'piston', 'crank', 'rodcap', 'capA', 'capB', 'camgear', 'head', 'pushrod', 'muffler', 'carb', 'flyR', 'pulley', 'flyL', 'governor', 'tank', 'battery', 'plug', 'oiler'],
  parts: {
    base: { name: 'Frame', task: 'Place the frame', snd: 'base', tip: 'Drag it onto the blue outline', first: 'frame', needs: [], ins: [0, 3.4, 0], show: [-.1, .55, 0],
      view: { az: 34, el: 26, r: 7.2, t: [-.6, 2.7, 0] }, heavy: 1,
      bolts: [[3.3, 1.26, 1.72], [-4.05, 1.26, 1.72], [-4.05, 1.26, -1.72], [3.3, 1.26, -1.72]].map((p, i) => ({ p, d: [0, 1, 0], view: i < 2 ? { az: 24, el: 38, r: 6.3, t: [-.45, 2, 0] } : { az: 204, el: 38, r: 6.3, t: [-.45, 2, 0] } })) },
    piston: { name: 'Piston and rod', task: 'Insert the piston', snd: 'piston', slow: 1, rail: 3.2, detents: { at: [.12, .26, .4], snd: 'ring' }, tip: 'The rings are tight, push it through', first: 'piston', needs: ['base'], ins: [-4.6, 0, 0], show: [.2, -.5, .1],
      view: { az: 52, el: 36, r: 5, t: [-1.6, 3, 0] } },
    crank: { name: 'Crankshaft', task: 'Lower the crankshaft in', snd: 'crank', first: 'crankshaft', needs: ['piston'], ins: [0, 3.2, 0], show: [.35, .55, 0],
      view: { az: 52, el: 32, r: 4.8, t: [-2.2, 3.4, 0] }, heavy: 1,
      pre: s => { s.push = .45; }, post: (s, tween) => tween(.25, k => { s.push = .45 * (1 - k); }) },
    rodcap: { name: 'Rod cap', task: 'Close the connecting rod', snd: 'rodcap', first: 'rod cap', needs: ['crank'], ins: [-1.9, 0, 0], show: [.2, 1.1, 0],
      view: { az: 62, el: 42, r: 2.9, t: [-2.2, 3.1, 0] }, bolts: [.52, -.52].map(y => ({ p: [X0 - .23, CY + y, 0], d: [-1, 0, 0], s: .8, len: 1 })) },
    capA: { name: 'Bearing cap', task: 'Cap the bearing', snd: 'cap', first: 'bearing caps', needs: ['crank'], twin: 'cap', ins: [0, 2.2, 0], show: [.35, .6, 0],
      view: { az: 58, el: 40, r: 3.4, t: [-2.4, 3.4, 0] }, bolts: [-.7, .7].map(x => ({ p: [CX + x, CY + .35, ZB], d: [0, 1, 0] })) },
    capB: { name: 'Bearing cap', task: 'Cap the other one', snd: 'cap', first: 'bearing caps', needs: ['crank'], twin: 'cap', ins: [0, 2.2, 0], show: [.35, .6, 0],
      view: { az: 58, el: 40, r: 3.4, t: [-2.4, 3.4, 0] }, bolts: [-.7, .7].map(x => ({ p: [CX + x, CY + .35, -ZB], d: [0, 1, 0] })) },
    camgear: { name: 'Cam gear', task: 'Put on the gear', snd: 'camgear', first: 'big gear', needs: ['crank'], ins: [0, 0, -2.6], show: [0, 2.75, 0],
      view: { az: 150, el: 22, r: 3.6, t: [-1.5, 3.4, -1.6] }, align: { off: 1.05, lift: .55, marks: [['crank'], ['camgear']], view: { az: 172, el: 10, r: 2.45, t: [-1.45, 3.35, -2] } }, bolts: [{ p: [G.CAMX, G.CAMY, G.ZG - .43], d: [0, 0, -1], s: .7 }] },
    flyR: { name: 'Flywheel', task: 'Put on the flywheel', snd: 'fly', first: 'flywheel', needs: ['capA', 'capB'], ins: [0, 0, 4], show: [.1, .5, 0],
      view: { az: 38, el: 18, r: 5.2, t: [-2, 3, 1.4] }, heavy: 1, tap: { points: [-1, 1].map(s => [G.CX + s * .47, G.CY, G.ZF + .53]), d: [0, 0, 1], travel: .4, hits: 2, end: 'fly', task: 'Drive the hub onto the shaft', view: { az: 26, el: 16, r: 4.4, t: [-2.2, 3.1, 2.6] } } },
    pulley: { name: 'Starter pulley', task: 'Fit the pulley', snd: 'pulley', first: 'starter pulley', needs: ['flyR'], ins: [0, 0, 3], show: [.4, .5, 0],
      view: { az: 24, el: 16, r: 3.6, t: [-2.5, 3.1, 2.8] }, bolts: [90, 210, 330].map(a => a * Math.PI / 180).map(a => ({ p: [CX + Math.cos(a) * .53, CY + Math.sin(a) * .53, G.ZF + .53 + .12], d: [0, 0, 1], s: .6 })) },
    flyL: { name: 'Flywheel', task: 'Put on the second flywheel', snd: 'fly', first: 'second flywheel', needs: ['capA', 'capB', 'camgear', 'pushrod'], ins: [0, 0, -4], show: [.1, 2.7, 0],
      view: { az: 146, el: 18, r: 5.2, t: [-2, 3, -1.4] }, heavy: 1, tap: { points: [-1, 1].map(s => [G.CX + s * .47, G.CY, -G.ZF - .53]), d: [0, 0, -1], travel: .4, hits: 2, end: 'fly', task: 'Drive the hub onto the shaft', view: { az: 156, el: 16, r: 4.4, t: [-2.2, 3.1, -2.6] } } },
    governor: { name: 'Governor', task: 'Fit the governor', snd: 'governor', take: 'brass', first: 'governor', needs: ['flyL'], ins: [0, 0, -2.6], show: [.3, 2.7, 0],
      view: { az: 152, el: 14, r: 3.7, t: [-2.5, 3.1, -2.8] }, twist: { d: [0, 0, -1], travel: .3, turns: 2, time: 1.6, task: 'Screw it onto the shaft' },
      turn: { task: 'Turn the flywheel over', tip: 'Two smooth turns', hub: [CX, CY, G.ZF], dial: [CX, CY, G.ZF + .5], r: 3.12, turns: 2, hum: 'shaft', clicks: 12, view: { az: 14, el: 10, r: 4.3, t: [CX, CY, G.ZF] } } },
    head: { name: 'Head with valves', task: 'Close the cylinder', snd: 'head', first: 'cylinder head', needs: ['base', 'piston'], ins: [3.4, 0, 0], show: [.3, -.75, 0],
      view: { az: -48, el: 22, r: 4.3, t: [3.4, 3.2, 0] }, bolts: [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([y, z]) => ({ p: [HX + .49, CY + y * .82, z * .82], d: [1, 0, 0], len: .95 })) },
    pushrod: { name: 'Pushrod', task: 'Fit the pushrod', snd: 'pushrod', first: 'pushrod', needs: ['head', 'camgear'], tip: 'Lower it into the fork, lever on the pin', ins: [0, 2.2, 0], show: [.55, 2.6, 0], bolts: [{ p: [5.22, G.CAMY + .21, -1.2], d: [0, 1, 0], s: .75, look: 'zinc' }],
      view: { az: 214, el: 24, r: 5.2, t: [1.4, 3.3, -1] } },
    muffler: { name: 'Muffler', task: 'Fit the muffler', snd: 'muffler', first: 'muffler', needs: ['head'], ins: [0, 2.4, 0], show: [0, 0, .35], twist: { d: [0, 1, 0], travel: .3, turns: 3, time: 1.6, task: 'Screw in the muffler' },
      view: { az: -26, el: 14, r: 4.8, t: [3, 5.4, 0] } },
    carb: { name: 'Carburetor', task: 'Fit the carburetor', snd: 'carb', take: 'brass', first: 'carburetor', needs: ['head'], ins: [0, 0, 2.6], show: [.25, -.6, 0], twist: { d: [0, 0, 1], travel: .26, turns: 2, time: 1.5, task: 'Screw on the carburetor' },
      view: { az: -38, el: 18, r: 3.6, t: [3.8, 2.8, 1.2] } },
    tank: { name: 'Fuel tank', task: 'Place the tank', snd: 'tank', take: 'brass', first: 'tank', needs: ['carb'], ins: [0, 2.8, 0], show: [.25, -.6, 0], bolts: [[1.24, -1.45], [-1.24, 1.45]].map(([x, z]) => ({ p: [6.75 + x, 1, z], d: [0, 1, 0], s: .7, look: 'slot' })),
      view: { az: -36, el: 24, r: 4.6, t: [5.4, 2.4, .6] } },
    battery: { name: 'Battery box', task: 'Place the battery', snd: 'battery', take: 'wood', first: 'battery', needs: ['base'], ins: [0, 3, 0], show: [.3, -.5, 0], bolts: [1.4, -1.4].map(z => ({ p: [-7.45 + 1.65 + .36, .97, z], d: [0, 1, 0], s: .65, look: 'slot' })),
      view: { az: 40, el: 26, r: 5.6, t: [-5.4, 2.6, 0] }, heavy: 1 },
    plug: { name: 'Spark plug and wire', task: 'Insert the spark plug', snd: 'plug', first: 'spark plug', needs: ['head', 'battery'], ins: [2.2, 0, .5], twist: { d: [1, 0, 0], travel: .24, turns: 4, task: 'Screw in the spark plug' }, show: [.3, -.7, 0],
      view: { az: -34, el: 20, r: 3.6, t: [4.1, 3, .8] }, after: { az: 14, el: 22, r: 8.2, t: [-1, 2.9, 0] } },
    oiler: { name: 'Oiler', task: 'Fit the oiler', snd: 'oiler', take: 'brass', first: 'oiler', needs: ['base'], ins: [0, 2, 0], show: [.2, 0, .1], twist: { d: [0, 1, 0], travel: .24, turns: 3, time: 1.7, task: 'Screw in the oiler' },
      view: { az: 44, el: 28, r: 3.6, t: [-.4, 4.4, 0] } },
  },
  // после сборки: масло, бензин, пуск
  service: [
    { id: 'oil', tool: 'oil', time: .75, task: 'Add a drop of oil', tip: 'Press on the oil tube', view: { az: 52, el: 36, r: 3.9, t: [-1.9, 4.1, 0] }, points: [{ p: [CX, CY + 1.3, ZB], d: [0, 1, 0] }, { p: [CX, CY + 1.3, -ZB], d: [0, 1, 0] }, { p: [0, 5.9, 0], d: [0, 1, 0] }] },
    { id: 'fuel', tool: 'fuel', time: 2.4, task: 'Pour in the gas', tip: 'Press on the filler neck', on: (s, P, k) => P.tank.obj.userData.setFuel(k), view: { az: -26, el: 18, r: 4.2, t: [6, 3, .8] }, points: [{ p: [6.75, 3.12, .7], d: [0, 1, 0] }] },
  ],
  won: ['It runs!', 'One spark, then it coasts on its own'],
  start: { task: 'Spin the flywheel', tip: 'Move your finger in a circle, faster', more: 'It’s catching, faster', hub: [CX, CY, G.ZF], dial: [CX, CY, G.ZF + .3], r: 3.12, dir: 1, view: { az: 14, el: 10, r: 4.3, t: [CX, CY, G.ZF] } },
};

/* ---------- кинематика и работа ---------- */
// Четыре такта за 720°. Регулятор: если обороты выше заданных, толкатель запирается, клапан остаётся открытым и вспышка пропускается
const CYC = PI * 4;

class Sim {
  constructor(parts, bus) {
    this.p = parts; this.bus = bus;
    this.th = 0; this.w = 0; this.running = false; this.ready = false;
    this.setRpm = 20; this.load = 0; this.held = false; this.lift = 0; this.camOff = 0; this.push = 0; this.fires = 0; this.flash = 0; this.gov = 0;
  }
  // один шаг времени
  step(dt) {
    const n = Math.max(1, Math.ceil(Math.abs(this.w) * dt / .12)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const c0 = ((this.th % CYC) + CYC) % CYC; this.th += this.w * h; const c1 = ((this.th % CYC) + CYC) % CYC;
      const drag = this.running ? .55 + this.load * 5 : 1.1;
      this.w -= Math.sign(this.w) * Math.min(Math.abs(this.w), (drag + Math.abs(this.w) * .035) * h);
      if (this.w > 0 && c1 < c0) this.tdc();
      // решение регулятора принимается в начале выпуска
      if (this.w > 0 && c0 < PI * 1.5 && c1 >= PI * 1.5 && this.running) this.held = this.w > this.setRpm;
      if (this.w > 0 && this.held && ((c0 < PI && c1 >= PI) || (c0 < PI * 3 && c1 >= PI * 3))) this.bus.sound('chuff', .3, (this.alt = !this.alt) ? 1 : .86);
    }
    this.flash *= Math.exp(-dt * 16);
    this.gov += (Math.min(1, Math.abs(this.w) / 34) - this.gov) * Math.min(1, dt * 6);
  }
  tdc() {
    if (!this.ready || this.held) return;
    if (!this.running) {                      // запуск вручную: сначала пара «чихов»
      if (this.w < 7.5) return;
      this.fires++; this.w += this.fires < 3 ? 1.4 : 5; this.bang(this.fires >= 3);
      if (this.fires >= 3) { this.running = true; this.bus.started(); }
      this.flash = 1; return;
    }
    this.w += 3.1 + this.load * 1.3; this.flash = 1; this.bang(true);
  }
  bang(full) { const b = this.bus; b.sound('hit', full ? .95 : .5, full ? 1 : 1.35); b.buzz(18); b.shake(full ? 1 : .5); b.smoke(full ? 3 : 2, [G.HX + .27, 8.6, 0], full ? 1 : .6, 2.4); }
  stop() { this.running = false; this.held = false; this.fires = 0; }
  reset() { this.stop(); Object.assign(this, { th: 0, w: 0, ready: false, camOff: 0, push: 0, load: 0, flash: 0 }); this.p.tank.obj.userData.setFuel(0); }
  run() { Object.assign(this, { ready: true, running: true, w: 19, setRpm: 20 }); this.p.tank.obj.userData.setFuel(1); }
  kick(d) { if (this.w < 15) this.w = Math.min(15, this.w + d * 1.9); }
  // рукой: на такте сжатия маховик упирается, потом воздух уходит с шипением
  hand(d) { const c = ((this.th % CYC) + CYC) % CYC, near = c > PI * 3.4 && c < PI * 3.97; if (near) d *= .45; this.th += d; if (near && !this.tight) this.bus.sound('compress', .9); this.tight = near; return d; }
  progress() { return this.w / 15; }

  // расставить детали по углу коленвала
  pose() {
    const { CX, CY, CR, ROD } = G, o = this.p, th = this.th, s = Math.sin(th), c = Math.cos(th);
    const px = CX + CR * c + Math.sqrt(ROD * ROD - CR * CR * s * s), ra = -Math.asin(CR * s / ROD);
    if (o.piston.placed) { o.piston.obj.position.x = px + (o.crank.placed ? this.push : .45); o.piston.obj.userData.rod.rotation.z = ra; }
    if (o.crank.placed) o.crank.obj.rotation.z = th;
    if (o.rodcap.placed) { o.rodcap.obj.position.set(CX + CR * c, CY + CR * s, 0); o.rodcap.obj.rotation.z = ra; }
    for (const k of ['flyR', 'flyL', 'pulley', 'governor']) if (o[k].placed) o[k].obj.rotation.z = th;
    if (o.camgear.placed) o.camgear.obj.rotation.z = -th / 2 + this.camOff;
    if (o.governor.placed) {
      const u = o.governor.obj.userData; for (const a of u.arms) a.rotation.z = .42 - this.gov * .95; u.spool.position.z = -.08 + this.gov * .12;
    }
    // клапаны: выпускной от кулачка (или заперт регулятором), впускной — сам, от разрежения
    const cy = ((th % CYC) + CYC) % CYC, cam = cy > PI && cy < PI * 2 ? Math.sin(cy - PI) ** 2 : 0;
    this.lift = this.held ? Math.max(cam, this.lift > .7 || cam > .7 ? .82 : cam) : cam;
    if (o.pushrod.placed && o.camgear.placed) {
      const L = this.lift * .22, u = o.pushrod.obj.userData; u.rod.position.x = L; u.lever.rotation.y = L / 1.15;
    }
    if (o.head.placed) {
      const [ex, inn] = o.head.obj.userData.valves, el = o.pushrod.placed ? this.lift * .22 : 0;
      const il = !this.held && this.w > 2 && o.crank.placed && cy > PI * 2 && cy < PI * 3 ? Math.sin(cy) ** 2 * .16 : 0;
      ex.position.x = -el; inn.position.x = -il; ex.userData.spring.scale.x = .34 - el; inn.userData.spring.scale.x = .34 - il;
    }
  }
}

export const red = {
  id: 'red', short: 'Gasoline', name: 'Gasoline Engine', about: 'One cylinder, two flywheels', price: 0, rate: 1,
  level: LEVEL, frame, make: (id, M) => MAKE[id](M), home: HOME, Sim, glow: [3.2, G.CY, 0], xray: 'redCast', body: { c: [-.7, 3, 0], w: 9, d: 4.2, low: 5.6 },
  sounds: 'tap base piston crank rodcap cap camgear fly pulley governor head pushrod muffler carb tank battery plug oiler screw twist shaft compress drop petrol hit chuff'.split(' '),
  controls: [{ label: 'Speed', min: 12, max: 34, step: .5, value: 20, set: (s, v) => { s.setRpm = v; } }, { label: 'Load', min: 0, max: 1, step: .02, value: 0, set: (s, v) => { s.load = v; } }, { label: 'See-through body' }],
};
