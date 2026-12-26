// Телефон с диском. Набиратель — по US 4,144,413 (фиг. 1–8), храповик и пружина — US 2,217,074, диск и упор — US 1,588,517. Миллиметры, K — в единицы сцены.
// Диск и трубку собирают на столе перед телефоном, готовые они сами едут на место.
import * as T from '../../vendor/three.js';
import { texture, matcap, inked, paint, caps, loadCaps } from '../materials.js';
import { inside, click } from '../kit.js';
import { heard } from '../audio.js';
import * as D from './phone-dial.js';
import * as F from './phone-body.js';
import { SAY, BOOK, find, reached, reach, sheet, draw } from './phone-book.js';
import { host } from '../host.js';

if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);

const { K, PI, TAU, RAD, P, N1, N2, N3, N4 } = D, V = (x, y, z) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ease = t => t * t * (3 - 2 * t), at = (x, y, z) => [x * K, y * K, z * K];
const FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif', UPV = V(0, 1, 0), XX = V(1, 0, 0), ZZ = V(0, 0, 1);
const BENCH = [0, 0, 300], HB = [0, 3, 250], HC = [0, F.SEAT - F.DOWN + 4.3, F.ZF], HO = [6, 172, -8];      // стол для диска, стол для трубки, трубка на рычаге, трубка в воздухе
const LAY = new T.Quaternion().setFromAxisAngle(XX, -PI / 2), LEAN = new T.Quaternion().setFromAxisAngle(XX, -F.TILT), FLIP = new T.Quaternion().setFromAxisAngle(XX, PI), HELD = new T.Quaternion().setFromEuler(new T.Euler(.5, -.12, .2));
const bench = (x, y, z) => at(BENCH[0] + x, BENCH[1] + z, BENCH[2] - y), seat = (x, y, z) => at(x, F.D0[1] + (y + z) * Math.SQRT1_2, F.D0[2] + (z - y) * Math.SQRT1_2);      // точка набирателя на столе и в телефоне
const NF = [0, Math.SQRT1_2, Math.SQRT1_2];

/* ---------- краски ---------- */
const COLORS = [['Red', 0xa81420], ['Green', 0x14553a], ['Ivory', 0xf1e6cc], ['Black', 0x17171a]], CKEY = 'phone-color', INSIDE = 'ringer gongL gongR network cradle mount plate governor middle contacts maingear front loom'.split(' ');      // INSIDE: под закрытым корпусом не видно — и не рисуем
const HEADS = [['front', 'number'], ['wheel', 'card']];      // головки винтов под накладками
let MAT = null;
const hue = () => (host.get(CKEY) || 0) % COLORS.length, coat = P => { const [n, c] = COLORS[hue()], ivory = n === 'Ivory'; if (!ivory) MAT.shellF.color.set(c); for (const id of ['shell', 'handset', 'caps']) P[id].obj.traverse(m => { if (m.material === MAT.shellF || m.material === MAT.shellI) m.material = ivory ? MAT.shellI : MAT.shellF; }); };
function looks(M) {
  MAT = M; if (M.shellF) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .56, .58], ...o }), matte = (color, o) => matcap('porcelain', { color, shade: [.68, .68, .71], ...o }), chrome = o => matcap('polish', { shade: [.6, .6, .62], tint: [1.04, 1.05, 1.08], ...o });
  M.polish ||= matcap('polish', { shade: [.6, .6, .62] });
  Object.assign(M, {
    shellF: paint(0xa81420, { side: T.DoubleSide, forceSinglePass: true }), shellI: matcap('porcelain', { color: 0xf6ecd6, tint: [1.2, 1.18, 1.12], side: T.DoubleSide, shade: [.66, .66, .68], forceSinglePass: true }), bezF: chrome(), rimF: chrome({ side: T.DoubleSide }), capF: paint(0x141416), bakF: paint(0x1b1816), rubF: matcap('rubber', { tint: [1.2, 1.2, 1.25], shade: [.6, .6, .62] }),
    zincF: met('satin', [.1, .04, 26], { tint: [1.08, 1.05, .96] }), steelF: met('rhodium', [.07, .03, 30], { tint: [.98, 1, 1.04] }), pinF: met('rhodium', [.04, .02, 40], { tint: [1.02, 1.03, 1.06] }), brassF: met('gilt', [.06, .03, 30], { tint: [1.2, 1.04, .76] }), gearF: met('gilt', [.12, .05, 34], { tint: [1.16, 1, .7] }), goldF: met('gilt', 0, { tint: [1.3, 1.1, .66] }),
    gongF: met('brass', [.05, .02, 34], { side: T.DoubleSide, tint: [1.02, .98, .9] }), leafF: met('rhodium', [.05, .02, 30], { tint: [1.12, 1.04, .9], side: T.DoubleSide }), leadF: met('zinc', 0, { tint: [.86, .88, .94] }), canF: met('satin', [.12, .05, 28], { tint: [1.06, 1.07, 1.1] }), ribF: met('blueSteel', [.06, .02, 30], { side: T.DoubleSide, tint: [1.25, 1.2, 1.15] }),
    fibF: paint(0x7a2a18), nylF: matte(0xf4efe0), tapeF: matte(0x3d5a48), copF: met('bronze', [.08, .4, 90], { tint: [1.16, .86, .7] }), cordF: matcap('lacquer', { tint: [2.2, 2.2, 2.3], shade: [.6, .6, .62] }),
    frontF: met('rhodium', [.07, .03, 30], { tint: [.98, 1, 1.04] }), enamF: paint(0xf3ecd9), wheelF: matcap('satin', { grain: [.34, .05, 30], field: ['ray', 40], tint: [1.34, 1.35, 1.38], shade: [.62, .62, .65] }), caseF: met('gilt', [.08, .04, 30], { tint: [1.14, 1, .74], side: T.DoubleSide }), cardBackF: matte(0xf6f1e2), paperF: matte(0xf7f1df),
    lensF: matcap('ground', { glass: true, color: 0xdfe9ee, transparent: true, opacity: .3, depthWrite: false }), wireA: matte(0x2b57a8), wireB: matte(0x2f8a54), wireC: matte(0xe0b32c), wireD: matte(0xc23a2e),
    digF: inked(1024, 1024, (g, W) => { const R = W / 2 / 44.8; g.font = `700 ${9.6 * R}px ${FACE}`; for (let n = 1; n <= 10; n++) { const a = D.holeAt(n); g.fillText(n % 10, W / 2 + Math.cos(a) * D.RH * R, W / 2 - Math.sin(a) * D.RH * R + .4 * R); } g.lineWidth = .5 * R; g.beginPath(); g.arc(W / 2, W / 2, 41.6 * R, 0, TAU); g.stroke(); }, [1, 1, 1]),
    cardF: matcap('porcelain', { shade: [.72, .72, .74], map: texture(512, 512, (g, W) => { g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, W, W); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#23262e'; g.font = `600 58px ${FACE}`; g.fillText('THIS IS', W / 2, 128); g.fillStyle = '#b3261e'; g.font = `800 190px ${FACE}`; g.fillText('777', W / 2, 270); g.fillStyle = '#b3261e'; g.fillRect(96, 378, W - 192, 6); g.fillStyle = '#23262e'; g.font = `500 40px ${FACE}`; g.fillText('wait for the tone', W / 2, 416); }, { repeat: false }) }),
    bookF: matcap('porcelain', { shade: [.72, .72, .74], map: sheet() }), netInkF: inked(120, 480, (g, W, H) => { g.font = `600 34px ${FACE}`; [['L1', 'R'], ['L2', 'B'], ['C', 'GN'], ['F', 'RR']].forEach(([a, b], i) => { const y = H * (.105 + i * .264); g.textAlign = 'left'; g.fillText(a, 6, y); g.textAlign = 'right'; g.fillText(b, W - 6, y); }); }, [.95, .92, .84]), netTagF: inked(400, 120, (g, W, H) => { g.font = `700 50px ${FACE}`; g.fillText('NETWORK', W / 2, 36); g.font = `500 34px ${FACE}`; g.fillText('coil and condenser', W / 2, 88); }, [.95, .92, .84]),
  });
}

/* ---------- детали ---------- */
const MAKE = {
  base: F.base, drawer: F.drawer, ringer: F.ringer, gongL: M => F.gong(M, -1), gongR: M => F.gong(M, 1), network: F.network, cradle: F.cradle, plate: D.plate, governor: D.governor, middle: D.middle, contacts: D.contacts, maingear: D.maingear, front: D.front, number: M => inside(D.number(M)), spring: D.spring, wheel: D.wheel, card: M => inside(D.card(M)), stop: D.stop,
  mount: F.mount, loom: F.loom, shell: F.shell, prongs: M => named(F.prongs(M), 'prongs'), handset: F.handset, capsules: M => named(F.capsules(M), 'capsules'), caps: M => named(F.caps(M), 'caps'), cord: M => { const o = F.cord(M); still(o); return o; },
};
function named(o, id) { o.userData.pair = id; return o; }
const CORD0 = 62; function still(o) { const { a, b, c } = o.userData; a.position.set(-CORD0 * K, 0, 0); a.quaternion.identity(); b.position.set(CORD0 * K, 0, 0); b.rotation.set(0, PI, 0); c.set(V(-50 * K, 0, 0), V(20 * K, 0, 0), V(50 * K, 0, 0), V(-20 * K, 0, 0), 0); }
const DECK = { plate: [0, 0], governor: D.G, middle: D.I, contacts: [0, 0], maingear: [0, 0], front: [0, 0], number: [0, 0], spring: [0, 0], wheel: [0, 0], card: [0, 0], stop: [0, 0] }, PHONE = ['handset', 'capsules', 'caps'], PAIRS = ['prongs', 'capsules', 'caps'];
const HOME = {
  base: [0, 0, 0], drawer: at(0, 0, 96.4), ringer: [0, 0, 0], gongL: at(-F.GX - F.ECC, F.RIM, F.GZ), gongR: at(F.GX + F.ECC, F.RIM, F.GZ), network: [0, 0, 0], cradle: [0, 0, 0], mount: [0, 0, 0], loom: [0, 0, 0], shell: [0, 0, 0], prongs: at(0, F.SEAT, F.ZF), cord: at(-132, 7, 118),
  ...Object.fromEntries(Object.entries(DECK).map(([k, [x, y]]) => [k, bench(x, y, 0)])), ...Object.fromEntries(PHONE.map(k => [k, at(...HB)])),
};

/* ---------- уровень ---------- */
const v = (az, el, w, x = 0, y = 0, z = 0, h = 1.1) => ({ az, el, r: w * K / 2, h, t: at(x, y, z) }), desk = { c: at(...BENCH), w: 3.4, d: 2.6, low: .4 }, tbl = { c: at(0, 6, HB[2]), w: 6.8, d: 1.8, low: .6 };
const bd = (az, el, w, x = 0, y = 0, z = 6, h = 1.1) => ({ ...v(az, el, w, BENCH[0] + x, BENCH[1] + z, BENCH[2] - y, h), body: desk }), bh = (az, el, w, x = 0, y = 0, h = .9) => ({ ...v(az, el, w, HB[0] + x, HB[1] + 6 + y, HB[2], h), body: tbl }), U = [0, 1, 0], DN = [0, -1, 0], slim = (p, d, s = .4, len = .5, view) => ({ p, d, s, look: 'slim', len, view });
const BELL = v(-20, 40, 170, 2, 22, -36), UNDER = v(-22, -46, 268, 0, 6, 0), CLOSE = v(0, 52, 127, 0, 29, 73, 1.3), CLOSEW = v(0, 52, 127, -33, 27, 75, 1.38), close = () => innerWidth > innerHeight && innerHeight < 500 ? CLOSEW : CLOSE, bp = (x, y, z, d = U, s, len, view) => slim(bench(x, y, z), d, s, len, view);
const LEVEL = {
  overview: v(-26, 22, 290, -2, 54, -6, .8), title: v(-26, 22, 312, -8, 54, -6, .8), play: v(-22, 26, 276, 2, 50, 10, .82), driver: 'driver', idle: 'It rings, and it is not plugged in',
  trays: [['ringer', 'base', 'drawer'], ['network', 'gongL', 'gongR'], ['mount', 'cradle'], ['governor', 'plate', 'middle'], ['maingear', 'contacts', 'front'], ['wheel', 'number', 'spring'], ['card', 'stop', 'loom'], ['prongs', 'shell'], ['caps', 'handset', 'cord', 'capsules']],
  order: ['base', 'drawer', 'ringer', 'gongL', 'gongR', 'network', 'cradle', 'mount', 'plate', 'governor', 'middle', 'contacts', 'maingear', 'front', 'number', 'spring', 'wheel', 'card', 'stop', 'loom', 'shell', 'prongs', 'handset', 'capsules', 'caps', 'cord'],
  parts: {
    base: { name: 'Base plate', task: 'Put down the base plate', tip: 'Drag it onto the blue outline', first: 'base plate', snd: 'steel', take: 'steel', heavy: 1, needs: [], ins: [0, 2.6, 0], show: [.6, -.4, 0], view: v(-24, 34, 280, 6, 0, -6) },
    drawer: { name: 'Number book', task: 'Slide in the book of numbers', tip: 'Eleven numbers. One is not written down', first: 'number book', snd: 'cslide', take: 'steel', needs: ['base'], ins: [0, 0, 2.4], rail: 2.2, slow: 1, detents: { at: [.35, .7], snd: 'wtick' }, show: [.9, 0, 0], view: v(-18, 30, 230, 0, -4, 90) },
    ringer: { name: 'Ringer', task: 'Fit the ringer', tip: 'Two coils pull the hammer left and right', first: 'ringer', snd: 'iron', take: 'iron', needs: ['base'], ins: [0, 2.2, 0], show: [.5, -.5, 0], view: BELL, bolts: [-1, 1].map(k => slim(at(k * 24.4, 1.6, -4.6), U, .34, .4, v(-14, 48, 120, 0, 12, -12))) },
    gongL: { name: 'First gong', task: 'Hang the first gong', tip: 'Over its post, open side down', first: 'first gong', snd: 'brass', take: 'brass', post: s => s.b.sound('phgong', .6, .84), needs: ['ringer'], twin: 'gong', ins: [0, 1.7, 0], show: [.6, 0, 0], view: BELL, bolts: [slim(at(-F.GX - F.ECC, F.RIM + 15.2, F.GZ), U, .36, .5)] },
    gongR: { name: 'Second gong', task: 'Hang the second gong', tip: 'Its note is a little higher than the first', first: 'second gong', snd: 'phgong', take: 'brass', needs: ['gongL'], ins: [0, 1.7, 0], show: [.6, 0, 0], view: BELL,
      align: { axis: U, off: 2.3, key: 'gap', guide: [0, 0, 1.1], teeth: 36, tick: 'wtick', snd: 'phring', task: 'Turn it until both gongs ring', tip: 'Its hole is off center, that sets the gap', view: v(-8, 50, 130, 12, 26, -38), marks: [['gongR', at(-F.ECC, 4.6, 21.8)], ['base', at(...F.MARKB)]], win: .1 }, bolts: [slim(at(F.GX + F.ECC, F.RIM + 15.2, F.GZ), U, .36, .5)] },
    network: { name: 'Network block', task: 'Fit the network block', tip: 'It turns down your own voice in your ear', first: 'network block', snd: 'case', take: 'case', needs: ['base'], ins: [0, 2, 0], show: [.5, -.6, 0], view: v(30, 42, 196, -34, 10, 6), bolts: [[-79, -11.4], [-79, 49.4]].map(([x, z], i) => slim(at(x, 1.7, z), U, .34, .4, v(i ? -26 : -140, 44, 130, -76, 10, i ? 30 : 4))) },
    cradle: { name: 'Cradle switch', task: 'Stand up the cradle switch', tip: 'The handset’s weight hangs up for you', first: 'cradle switch', snd: 'steel', take: 'steel', needs: ['ringer', 'gongR', 'network'], ins: [0, 2.4, 0], show: [.3, -.5, 0], view: v(-22, 26, 190, 0, 40, -16), bolts: [-1, 1].map(k => slim(at(k * 67.4, 1.8, -20), U, .36, .4, v(k * 34, 40, 130, k * 56, 14, -14))) },
    plate: { name: 'Dial plate', task: 'Lay out the dial plate', tip: 'The dial is built on the table first', first: 'dial plate', snd: 'wbridge', take: 'steel', needs: ['base'], rot: [-PI / 2, 0, 0], ins: [0, 1.7, 0], show: [-.35, .25, 0], view: bd(-14, 52, 128) },
    governor: { name: 'Governor', task: 'Drop the governor in its cup', tip: 'Two weights on a stick: the dial’s brake', first: 'governor', snd: 'wwheel', take: 'brass', needs: ['plate'], rot: [-PI / 2, 0, 0], ins: [0, 1.5, 0], rail: 1.5, slow: 1, show: [-.9, 0, .4], view: bd(-14, 44, 74, -8, 18, 4) },
    middle: { name: 'Middle gear', task: 'Set the middle gear', first: 'middle gear', snd: 'brass', take: 'brass', needs: ['governor'], rot: [-PI / 2, 0, 0], ins: [0, 1.3, 0], show: [-.35, .25, 0], view: bd(-14, 48, 76, -14, 14, 6), rock: { axis: U, d: U, a: .3, travel: .09, n: 4, tick: 'wtick', snd: 'mesh', task: 'Wiggle it until the teeth meet' } },
    contacts: { name: 'Pulse contacts', task: 'Fit the pulse contacts', tip: 'They count: one for 1, ten for 0', first: 'pulse contacts', snd: 'thin', take: 'thin', needs: ['plate'], rot: [-PI / 2, 0, 0], ins: [0, 1.4, 0], show: [-.5, .3, 0], view: bd(-12, 50, 84, -14, -24, 6), bolts: D.CONTACT.map(([x, y]) => bp(x, y, 1.4, U, .26, .4)) },
    maingear: { name: 'Main gear and cam', task: 'Slide on the main gear', tip: 'Ten bumps on the red cam, ten pulses', first: 'main gear', snd: 'camgear', take: 'brass', needs: ['middle', 'contacts'], rot: [-PI / 2, 0, 0], ins: [0, 1.6, 0], rail: 1.5, slow: 1, show: [-.35, .25, 0], view: bd(-12, 54, 104, -4, 2, 8),
      align: { axis: U, off: -2, key: 'cam0', guide: [0, 0, 1], teeth: 50, tick: 'wtick', snd: 'mesh', task: 'Turn it until the dots meet', tip: 'Now a 1 is a 1 and not a 7', view: bd(-8, 60, 92, 2, 4, 8), marks: [['maingear', D.dotCam.map(n => n * K)], ['plate', D.dotPlate.map(n => n * K)]], win: .08 } },
    front: { name: 'Front plate', task: 'Close the gears in', tip: 'Every shaft finds its own hole', first: 'front plate', snd: 'wbridge', take: 'steel', needs: ['maingear'], rot: [-PI / 2, 0, 0], ins: [0, 1.5, 0], show: [-.35, .25, 0], view: bd(-14, 52, 118, 0, 0, 14), bolts: D.PILLARS.map(([x, y]) => bp(x, y, D.Z.front, U, .28, .4)) },
    number: { name: 'Number plate', task: 'Put on the number plate', first: 'number plate', snd: 'lid', take: 'lid', needs: ['front'], rot: [-PI / 2, 0, 0], ins: [0, 1.5, 0], show: [-.35, .25, 0], view: bd(-6, 56, 124, 0, 0, 18), ...click([0, 0, .05], { points: [80, 200, 320].map(a => ({ p: bench(33 * Math.cos(a * RAD), 33 * Math.sin(a * RAD), 22.6), d: U })), task: 'Snap it down all round', tip: 'Three clips. The zero comes last', time: .2, snd: 'wbezel' }) },
    spring: { name: 'Main spring', task: 'Fit the main spring', tip: 'Your finger winds it at every digit', first: 'main spring', snd: 'wbridge', take: 'thin', needs: ['number'], rot: [-PI / 2, 0, 0], ins: [0, 1.4, 0], show: [-.35, .25, 0], view: bd(-10, 54, 84, 0, 0, 20), turn: { hub: bench(0, 0, 25), dial: bench(0, 0, 27), r: .92, axis: U, dir: -1, turns: 1.5, clicks: 14, tick: 'wtick', hum: 'phturn', end: 'phstop', var: 'wind', free: true, task: 'Wind the spring', tip: 'One and a half turns to start with', view: bd(-8, 62, 84, 0, 0, 20) } },
    wheel: { name: 'Finger wheel', task: 'Put on the finger wheel', tip: 'The first dials had no holes, only vanes', first: 'finger wheel', snd: 'wbridge', take: 'steel', needs: ['spring'], rot: [-PI / 2, 0, 0], ins: [0, 1.6, 0], show: [-.35, .25, 0], view: bd(-8, 56, 120, 0, 0, 22), bolts: [bp(0, 0, 26.05, U, .5, .4, bd(-8, 50, 70, 0, 0, 24))] },
    card: { name: 'Number card', task: 'Drop in the number card', tip: 'Your own number. Always engaged', first: 'number card', snd: 'thin', take: 'thin', needs: ['wheel'], rot: [-PI / 2, 0, 0], ins: [0, 1.3, 0], show: [-.35, .25, 0], view: bd(-6, 56, 84, 0, 0, 24), ...click([0, 0, .05], { points: [{ p: bench(0, 0, 30), d: U }], task: 'Press the ring down', time: .3, snd: 'wcrystal' }) },
    stop: { name: 'Finger stop', task: 'Fit the finger stop', tip: 'It catches your finger, not the wheel', first: 'finger stop', snd: 'wbezel', take: 'steel', needs: ['card', 'mount'], rot: [-PI / 2, 0, 0], ins: [0, 1.2, 0], show: [-.5, .4, .6], view: bd(-4, 54, 84, 26, -18, 26), post: s => { s.load = 0; },
      tap: { d: U, travel: .12, s: .55, hits: 3, points: [bench(...D.STOPAT, 32.4)], task: 'Tap its pin home', snd: 'tap', end: 'wbezel' },
      press: { points: [{ p: bench(0, 0, 30), d: U, view: { ...v(-12, 46, 236, 0, 16, 168, 1.5), body: { c: at(0, 0, 150), w: 7, d: 9, low: .6 } } }], task: 'Carry the dial to its bracket', tip: 'Press and hold', time: 1.6, snd: 'steel', move: (o, k, s) => { if (s) s.load = k[0]; } },
      bolts: D.EARS.map(([x, y]) => ({ ...slim(seat(x, y, 0), NF, .3, .45, v(Math.sign(x) * -30, 34, 120, x * .8, 34, 46)), host: Q => Q.base.obj })) },
    mount: { name: 'Dial bracket', task: 'Stand the dial bracket up', tip: 'It will hold the dial at 45 degrees', first: 'dial bracket', snd: 'steel', take: 'steel', needs: ['cradle'], ins: [0, 1.8, 0], show: [.4, -.5, 0], view: v(-18, 38, 190, 0, 16, 36), bolts: [-1, 1].map(k => slim(at(k * 38, 1.8, 43), U, .34, .4, v(k * -34, 44, 120, k * 34, 10, 40))) },
    loom: { name: 'Wires', task: 'Lay in the wires', tip: 'Dial, bell and cradle meet at one block', first: 'wires', snd: 'thin', take: 'thin', needs: ['stop', 'network', 'cradle'], ins: [0, 1.6, 0], show: [.5, -.4, 0], view: v(34, 40, 190, -34, 26, 16), press: { points: F.LUGS.map(([x, z]) => ({ p: at(x, 28.4, z), d: U })), task: 'Push the wires onto the block', tip: 'Press each one', time: .22, snd: 'eplug', view: v(40, 50, 116, -62, 24, 20) } },
    shell: { name: 'Shell', task: 'Lower the shell over it all', tip: 'Straight down, the dial finds its window', first: 'shell', snd: 'cshell', take: 'case', heavy: 1, slow: 1, needs: ['loom', 'gongR', 'drawer'], ins: [0, 0, 3.4], via: [[0, 3.6, 2.6], [0, 2.1, .9], [0, 0, 0]], show: [.3, -.5, 0], view: v(-24, 24, 260, 0, 52, 4), bolts: F.SHELLS.map(([x, z]) => slim(at(x, -1.7, z), DN, .38, .5, UNDER)) },
    prongs: { name: 'Cradle prongs', task: 'Drop the prongs in', first: 'prongs', snd: 'shaft', take: 'steel', needs: ['shell'], ins: [0, 1.9, 0], rail: 1.9, slow: 1, show: [.5, .7, 0], view: v(-30, 30, 196, 0, 74, -14), ...near([16, 16]), each: o => o.userData.list.map(g => ({ o: g, d: U, len: 1.9 })), tap: { d: U, travel: .16, s: .8, hits: 2, points: [1, -1].map(k => at(k * F.FX, F.SEAT + 1, F.ZF)), task: 'Tap them into the switch', snd: 'tap', end: 'cap' } },
    handset: { name: 'Handset', task: 'Lay the handset on its back', first: 'handset', snd: 'case', take: 'case', needs: ['prongs'], rot: [PI, 0, 0], ins: [0, 1.7, 0], show: [.5, -.3, .1], view: bh(-16, 38, 250, 0, 52) },
    capsules: { name: 'Two capsules', task: 'Drop in both capsules', tip: 'The mouth one is full of carbon grains', first: 'capsules', snd: 'case', take: 'steel', needs: ['handset'], rot: [PI, 0, 0], ins: [0, 1.4, 0], show: [.6, -.3, 0], view: bh(-16, 40, 250, 0, 74), ...near([58, 58]), each: o => o.userData.list.map(g => ({ o: g, d: U, len: 1.4 })) },
    caps: { name: 'Two caps', task: 'Set the caps on', tip: 'One to hear with, one to talk into', first: 'caps', snd: 'cap', take: 'case', needs: ['capsules'], rot: [PI, 0, 0], ins: [0, 1.5, 0], show: [.6, -.3, 0], view: bh(-16, 40, 250, 0, 74), ...near([54, 54]), each: o => o.userData.list.map((g, i) => ({ o: g, d: U, len: 1.5, p: capAt(i ? -1 : 1), view: bh(i ? 24 : -16, 58, 124, i ? -78 : 78, -64) })), twist: { each: true, travel: .2, turns: 2.5, time: 1.5, task: 'Screw the caps on' } },
    cord: { name: 'Curly cord', task: 'Bring the curly cord', first: 'curly cord', snd: 'tcord', take: 'tcord', needs: ['caps'], rot: [0, -PI / 2, 0], ins: [-1.6, .8, 0], show: [.3, .3, 0], view: v(40, 36, 350, -26, 40, 120, 1.2), post: s => { s.ca = s.cb = s.hb = 0; }, press: { points: [{ p: at(F.JACK[0] - 12, F.JACK[1], F.JACK[2]), d: [-1, 0, 0], view: v(58, 26, 190, -96, 24, 10, 1.2) }, { p: at(F.PLUG[0] - 6, HB[1] - 2, HB[2]), d: [-1, 0, 0], view: v(46, 34, 230, -90, 14, 160, 1.2) }], task: 'Plug in both ends', tip: 'One in the phone, one in the handset', time: .45, snd: 'phcord', move: (o, k, s) => { if (s) { s.ca = k[0]; s.cb = k[1]; } } } },
  },
  unpack: (s, _, n) => { if (n === LEVEL.order.length) s.hb = 0; },      // продолжили с готовой трубкой на столе
  service: [{ tool: 'press', time: 1.5, task: 'Put the handset on its cradle', tip: 'Press and hold', view: { ...v(-24, 32, 290, 0, 50, 96, 1.3), body: { c: at(0, 45, 0), w: 6.6, d: 5.6, low: 1.9 } }, points: [{ p: at(0, 14, HB[2]), d: U }], on: (s, Q, k) => { s.hb = k; }, then: (s, tween) => { s.hb = 1; s.b.sound('phhang', .9); s.jolt = 1; return tween(1.1, () => {}); } }],
  start: { touch: true, task: 'It is ringing. Pick it up', tip: 'Tap the handset, or drag it up', view: v(-22, 24, 264, 7, 56, 0, .9), hub: at(0, 118, -20), r: 3 },
  won: ['Somebody called!', 'And it is not even plugged in'], wonTitle: 'It rings!', wonWait: 2.8,
};
// в лотке пара лежит рядом, в руке расходится на свои места
function near(dx) { return { fit: o => { if (o.userData.close === undefined) o.userData.close = 0; else spread(o, 1); }, fitted: o => spread(o, 0), pair: dx }; }
function spread(o, k) { o.userData.close = k; o.userData.list.forEach((g, i) => { const x = -Math.sign(g.position.x) * LEVEL.parts[o.userData.pair].pair[i] * k * K; g.children.forEach(c => { c.position.x = x; }); }); }
function capAt(k) { return at(HB[0] + k * (F.HX - 3), HB[1] + 34, HB[2]); }

/* ---------- кинематика и разговор ---------- */
const RET = 10 * P, CALLERS = ['vpcall', 'vpsleep', 'vprobot', 'vpcake', 'vpoper'], [Q1, Q2] = [new T.Quaternion(), new T.Quaternion()];
class Sim {
  constructor(parts, b) { this.p = parts; this.b = b; this.xr = false; this.reset(); }
  reset() { Object.assign(this, { th: 0, w: 0, ready: false, running: false, play: false, clock: 0, gap: 0, was: 0, cam0: 0, wind: 0, load: 1, hb: 1, ca: 1, cb: 1, jolt: 0, a: 0, vb: 0, W0: 0, mid: 0, grab: null, auto: 0, ret: false, n: 0, up: 0, lift: 0, mode: 'idle', t: 0, wait: 5, ring: 0, dig: '', who: null, q: [], v: null, cap: '', calls: 0, turnN: 0, book: 0, bookTo: 0, keys: [], tipT: 0, tip: '', hit: 0, short: 0 }); draw(''); coat(this.p); for (const n of [...INSIDE, 'spring']) this.p[n].obj.visible = true; }
  stop() { this.running = false; this.mode = 'idle'; this.t = 0; this.up = 0; this.quiet(); }
  run() { Object.assign(this, { ready: true, running: true, hb: 1, wait: 5 }); }
  enter() { this.play = true; this.see = this.up ? .05 : 0; if (this.up) this.bookTo = 1; else { this.mode = 'idle'; this.t = 0; this.wait = 24; } }
  hand(d) { this.wind += d; return d; }
  kick() { if (!this.up) this.pick(); }
  progress() { return this.up; }
  aim() { return at(0, HC[1] + 4, HC[2] + 8); }
  quiet() { if (this.v) this.b.loop(this.v.n, 0); this.v = null; this.q = []; this.cap = ''; }
  say(s, t = 5) { this.tip = s; this.tipT = t; }

  /* --- рычаг --- */
  pick() {
    if (this.up) return; const live = this.mode === 'ring' || this.ready && !this.running; this.up = 1; this.b.sound('phlift', .8); this.dig = ''; draw(''); this.t = 0; this.tipT = 0;
    if (live) { this.mode = 'pause'; this.who = { on: 'A stranger' }; this.q = [[CALLERS[this.turnN++ % CALLERS.length]]]; } else { this.mode = 'tone'; this.who = null; }
    if (this.ready && !this.running) { this.running = true; this.b.started(); } if (this.play) { this.bookTo = 1; this.b.look(close()); }
  }
  hang() { if (!this.up) return; this.up = 0; this.quiet(); this.mode = 'idle'; this.t = 0; this.wait = this.calls ? 14 : 24; this.who = null; this.dig = ''; draw(''); this.hung = .28; if (this.play) this.b.look(true); }
  toggle() { this.up ? this.hang() : this.pick(); }

  /* --- звонок --- */
  got(d) {      // диск пришёл в покой: d — цифра
    if (!this.up) return this.say('Nobody hears that. Pick up the handset first'); if (!['tone', 'dial', 'over'].includes(this.mode)) return this.say(this.mode === 'talk' && this.v?.n === 'vprobot' ? 'The robot is pleased' : 'Hang up first, then dial again');
    if (this.mode === 'over') this.dig = ''; this.mode = 'dial'; this.t = 0; this.dig += d; draw(this.dig); this.tipT = 0; if (this.dig === '0' || this.dig.length === 3) this.call();
  }
  call() { this.mode = 'line'; this.t = 0; this.who = find(this.dig) || null; this.b.sound('phline', .7); this.calls++; }
  answer() {
    const w = this.who; if (w) { reach(w.n); draw(this.dig); } if (w?.busy) { this.mode = 'busy'; this.t = 0; this.beeps = 0; return; }
    this.q = w ? w.v.map(x => [...x]) : [['vpnone']]; this.mode = 'talk'; this.next();
  }
  next() {
    if (this.v) this.b.loop(this.v.n, 0); const q = this.q.shift(); if (!q) { this.v = null; this.cap = ''; this.mode = 'over'; this.t = 0; return; }
    const [n, vol = 1, len, cap] = q, words = (SAY[n] || '').split(' ').length; this.v = { n, vol, len: len || (heard.buf[n]?.duration || words * .36 + 1) - .02, t: 0 }; this.cap = SAY[n] || cap || '';
  }
  line(dt) {
    const b = this.b; this.t += dt; b.loop('phtone', this.up && (this.mode === 'tone' || this.mode === 'over' && this.t > 2.4) && this.a < .02 ? .3 : 0);
    if (this.v) { const v = this.v; v.t += dt; if (v.t >= v.len) this.next(); else b.loop(v.n, v.vol, 1, { at: -.1, len: v.len + .4 }); }
    const m = this.mode;
    if (m === 'pause' && this.t > .75) { this.mode = 'talk'; this.next(); }
    else if (m === 'line' && this.t > 1.3) { if (!this.who || this.who.n === '101') this.answer(); else if (this.who.busy) this.answer(); else { this.mode = 'far'; this.t = 0; b.sound('phfar', .4); } }
    else if (m === 'far' && this.t > 2.4) this.answer();
    else if (m === 'busy') { if (this.beeps < 3 && this.t >= this.beeps * 1.92) { b.sound('phbusy', .4); this.beeps++; } if (this.t > 6.4) { this.mode = 'over'; this.t = 0; } }
    else if (m === 'idle' && this.running && this.t > this.wait && !this.grab && this.a === 0) { this.mode = 'ring'; this.t = 0; this.rings = 0; }
    if (this.ready && !this.running && m === 'idle' && this.t > .5) { this.mode = 'ring'; this.t = 0; this.rings = 0; }
    if (m === 'ring') { const N = this.ready && !this.running ? 99 : this.play ? 5 : 1; if (this.t >= this.rings * 3.6) { if (this.rings >= N) { this.mode = 'idle'; this.t = 0; this.wait = this.play ? 40 : 22; } else { this.rings++; this.ring = 1.55; b.sound('phring', .6); b.buzz([40, 40, 40]); } } }
  }

  /* --- диск --- */
  dial(dt) {
    const b = this.b, a0 = this.a, g = this.grab, F0 = n => D.full(n); let v = 0;
    if (!g && !this.auto && !this.ret && this.keys.length && this.a === 0) this.auto = this.keys.shift();
    if (g && !this.ret) { const to = clamp(g.sum, 0, F0(g.n)); this.a += clamp(to - this.a, -18 * dt, 18 * dt); v = Math.abs(this.a - a0) / dt; if (this.a >= F0(g.n) - .02) { if (!g.hit) { g.hit = true; b.sound('phstop', .5, 1.15); this.buzz?.(14); } } else if (this.a < F0(g.n) - .3) g.hit = false; }
    else if (this.auto) { const full = F0(this.auto); this.a = Math.min(full, this.a + 8.4 * dt); v = 8; if (this.a >= full) { b.sound('phstop', .5, 1.15); this.auto = 0; this.let(); } }
    if (this.ret) {
      const a1 = this.a; this.vb = Math.min(RET, this.vb + 90 * dt); this.a = Math.max(0, a1 - this.vb * dt); for (let k = 9; k >= 0; k--) { const at = (2.5 + k) * P; if (a1 > at && this.a <= at) { this.n++; b.sound('phpulse', .5); } }
      if (this.a === 0) { this.ret = false; this.vb = 0; b.sound('phstop', .7); this.jolt = Math.max(this.jolt, .2); const n = this.n; if (n) this.got(String(n % 10)); else this.short = 1; if (n) this.short = 0; }
    }
    b.loop('phturn', v > .4 ? clamp(.15 + v * .05, 0, .5) : 0, clamp(.85 + v * .03, .85, 1.2)); b.loop('phback', this.ret ? .5 : 0, 1);
  }
  let() { this.ret = true; this.vb = 0; this.n = 0; }
  drop() { const g = this.grab; this.grab = null; if (!g) return; if (this.ret) return; const f = D.full(g.n); if (g.hit || this.a >= f - .03) this.let(); else if (this.a > f * .5) this.auto = g.n; else if (this.a > .01) this.let(); }

  step(dt) {
    this.clock += dt; if (this.tipT > 0) this.tipT -= dt; if (this.was && !this.gap) this.ring = 1.55; this.was = this.gap; this.ring = Math.max(0, this.ring - dt); this.jolt *= Math.exp(-dt * 7);
    if (this.see > 0 && (this.see -= dt) <= 0) this.b.look(close()); this.lift += clamp(this.up - this.lift, -dt / .55, dt / .5); this.book += clamp(this.bookTo - this.book, -dt / .5, dt / .5); if (this.bookTo !== this.bookWas) { this.bookWas = this.bookTo; if (this.running) this.b.sound('jslide', .5); }
    if (this.hung > 0 && (this.hung -= dt) <= 0) { this.b.sound('phhang', .9); this.jolt = 1; } if (this.ready) { this.dial(dt); this.line(dt); }
    // шестерни: трибка идёт за диском всегда, колесо и регулятор — только на возврате
    const W = -this.a + this.cam0, d = W - this.W0; this.W0 = W; if (d > 0 || this.cam0) this.mid -= d * N1 / N2; this.w = 0;
  }

  /* --- позы --- */
  pose(dt = 0) {
    const o = this.p, live = id => o[id].placed && !o[id].loose, t = o.stop.placed ? ease(this.load) : 0, B = V(...BENCH), S = V(...F.D0), A = V(0, 190, 150), c = this.clock, W = -this.a + this.cam0;
    const pos = B.multiplyScalar((1 - t) * (1 - t)).addScaledVector(A, 2 * t * (1 - t)).addScaledVector(S, t * t), q = Q1.copy(LAY).slerp(LEAN, ease(clamp(t * 1.4 - .2, 0, 1))), shake = this.ring > .05 ? 1 : 0, tr = Math.sin(c * 97) * .22 * shake;
    const spin = { governor: -this.mid * N3 / N4, maingear: W, wheel: W, card: W, number: 0 };
    for (const id in DECK) if (live(id)) { const [x, y] = DECK[id], g = o[id].obj; g.position.set(x, y, 0).applyQuaternion(q).add(pos).multiplyScalar(K); g.quaternion.copy(q); if (spin[id]) g.quaternion.multiply(Q2.setFromAxisAngle(ZZ, spin[id])); }
    { const u = o.middle.obj.userData; u.p.rotation.z = -W * N1 / N2; u.a.rotation.z = this.mid; }
    { const f = this.ret ? clamp(this.vb / RET, 0, 1) : 0; this.fly = lerp(this.fly || 0, f, .3); o.governor.obj.userData.w.forEach(g => { g.rotation.z = g.userData.z0 - this.fly * .2; }); }
    o.contacts.obj.userData.leaf.rotation.z = -(this.ret || this.cam0 ? D.lobe(this.a - this.cam0) : D.lobe(this.a) * .25) * .125;
    { const w = (o.wheel.placed ? -1.5 * TAU : this.wind) + (live('wheel') ? W : 0); o.spring.obj.userData.coil.set(5, 15, 5.5 - w / TAU, 0, 0, 1 - Math.min(.3, -w * .012)); }
    const bare = MAT.frontF.opacity < .6, shut = o.shell.placed && !o.shell.loose && MAT.shellF.opacity === 1; for (const n of INSIDE) o[n].obj.visible = !shut && !(bare && n === 'front'); for (const [i, by] of HEADS) o[i].bolts.forEach(b => { b.visible = bare || !o[by].placed; }); o.spring.obj.visible = bare || !o.card.placed; for (const n of ['enamF', 'cardF', 'cardBackF', 'caseF', 'lensF']) MAT[n].visible = !bare; MAT.digF.color.setRGB(...(bare ? [1.25, 1.25, 1.2] : [.07, .07, .09]));      // на просвет остаются диск и цифры, под ними — шестерни
    // звонок: молоточек бьёт то в одну чашку, то в другую
    o.ringer.obj.userData.arm.rotation.y = shake ? Math.sin(c * TAU * 11) * .152 : .1 * Math.exp(-5 * Math.min(2, this.hush = shake ? 0 : (this.hush ?? 2) + .016)) * Math.sin(c * 60); if (live('gongR')) o.gongR.obj.rotation.y = this.gap;
    // рычаг и вилки
    const l = ease(this.lift), hb = o.cord.placed ? this.hb : 0, on = o.handset.placed && hb > .97 ? 1 - clamp(l * 6, 0, 1) : 0, h = -F.DOWN * on; { const u = o.cradle.obj.userData; u.bar.position.y = (F.PY + (o.prongs.placed ? h : 0)) * K; u.sp.forEach(s => { s.scale.y = (F.PY + (o.prongs.placed ? h : 0) - 53) / 20; }); }
    if (live('prongs')) o.prongs.obj.position.y = (F.SEAT + h) * K; if (live('shell')) o.shell.obj.position.set(tr * K, 0, 0); if (live('drawer')) o.drawer.obj.position.z = (96.4 + 51 * ease(this.book)) * K;
    // трубка: стол → рычаг → рука
    const s = ease(hb), H = V(...HB).multiplyScalar((1 - s) * (1 - s)).addScaledVector(V(0, 235, 130), 2 * s * (1 - s)).addScaledVector(V(...HC), s * s), qh = Q2.copy(FLIP).slerp(new T.Quaternion(), ease(clamp(s * 1.5 - .25, 0, 1)));
    if (l > 0) { const e = V(...HO); e.y += Math.sin(c * 1.3) * 1.2; H.lerp(e, l); H.y += Math.sin(l * PI) * 8; qh.slerp(HELD, l); } else if (hb === 1) { H.y += (shake ? Math.abs(Math.sin(c * 71)) * .5 : 0) + this.jolt * Math.abs(Math.sin(c * 38)) * 1.6 + (this.pull || 0) * 14; H.x += tr; }
    for (const id of PHONE) if (live(id)) { o[id].obj.position.copy(H).multiplyScalar(K); o[id].obj.quaternion.copy(qh); }
    if (live('cord')) this.wire(H, qh, hb); else if (this.key0) { this.key0 = null; still(o.cord.obj); }
    for (const id of PAIRS) { const g = o[id].obj, lie = !o[id].placed && g.parent && g.parent !== o.base.obj.parent; if (!lie && g.userData.close > 0) spread(g, Math.max(0, g.userData.close - dt * 5)); }
  }
  wire(H, qh, hb) {      // концы шнура: гнездо на корпусе и гнездо трубки
    const o = this.p.cord.obj, { a, b, c } = o.userData, key = `${H.x.toFixed(2)} ${H.y.toFixed(2)} ${H.z.toFixed(2)} ${this.ca} ${this.cb} ${this.lift.toFixed(3)}`; if (key === this.key0) return; this.key0 = key;
    const inv = o.quaternion.clone().invert(), loc = p => p.multiplyScalar(K).sub(o.position).applyQuaternion(inv), J = V(...F.JACK), L = V(-1, 0, 0), M = V(1, 0, 0).applyQuaternion(qh).multiplyScalar(-1), G = V(...F.PLUG).applyQuaternion(qh).add(H), ea = ease(this.ca), eb = ease(this.cb);
    const pa = loc(J.clone().addScaledVector(L, 6)).lerp(V(-CORD0 * K, 0, 0), 1 - ea), pb = loc(G.clone().addScaledVector(M, 4)).lerp(V(CORD0 * K, 0, 0), 1 - eb), da = L.clone().applyQuaternion(inv).lerp(V(1, 0, 0), 1 - ea).normalize(), db = M.clone().applyQuaternion(inv).lerp(V(-1, 0, 0), 1 - eb).normalize();
    a.position.copy(pa); a.quaternion.setFromUnitVectors(V(1, 0, 0), da); b.position.copy(pb); b.quaternion.setFromUnitVectors(V(1, 0, 0), db); const p0 = pa.clone().addScaledVector(da, 11 * K), p1 = pb.clone().addScaledVector(db, 11 * K), dist = p0.distanceTo(p1) / K, sag = clamp(150 - dist * .5, 0, 90) * ea * eb * hb; c.set(p0, da.multiplyScalar(46 * K), p1, db.multiplyScalar(46 * K), 0, clamp(4.4 - Math.max(0, dist - 130) * .008, 2.8, 4.4));
  }

  /* --- палец --- */
  onDial(r) { const o = r.origin.clone().divideScalar(K).sub(V(...F.D0)), d = r.direction, n = V(...NF), k = d.dot(n); if (k > -.15) return null; const p = o.addScaledVector(d, (27 - o.dot(n)) / k); return { x: p.x, y: (p.y - p.z) * Math.SQRT1_2 }; }
  touch(x, y, palm) {
    if (!this.ready) return null; this.buzz = palm.buzz; const me = this, ray = (x, y) => me.onDial(palm.ray(x, y)), h = ray(x, y), r = h && Math.hypot(h.x, h.y);
    if (this.running && h && r > 19 && r < 47) {
      const ang = q => Math.atan2(q.y, q.x), A = ang(h); let best = 0, far = P * .56; for (let n = 1; n <= 10; n++) { const d = Math.abs(Math.atan2(Math.sin(A - D.holeAt(n)), Math.cos(A - D.holeAt(n)))); if (d < far) { far = d; best = n; } }
      if (best) { if (this.auto) return { move() {}, up() {} }; const g = this.grab = { n: best, sum: 0, last: A, hit: false }; palm.buzz(5); return { move(x, y) { const q = ray(x, y); if (!q || me.grab !== g) return; const a = ang(q), d = Math.atan2(Math.sin(a - g.last), Math.cos(a - g.last)); g.last = a; g.sum = clamp(g.sum - d, -.3, D.full(g.n) + .25); }, up(moved) { if (me.grab !== g) return; if (!moved && g.sum < .15) { me.grab = null; me.keys.push(g.n); } else me.drop(); } }; }
    }
    const px = p => palm.px(V(...at(...p))), seg = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(a.x + dx * t - x, a.y + dy * t - y); };
    const c = this.up ? HO : HC, near = seg(px([c[0] - 88, c[1] - 8, c[2]]), px([c[0] + 88, c[1] - 8, c[2]])); if (near < Math.max(34, 26 * K * palm.ppu)) { const y0 = y, dir = this.up ? -1 : 1; let go = false; return { move(x, y) { if (go) return; const k = clamp((y0 - y) * dir / 90, 0, 1); if (!me.up) me.pull = k; if (k > .6) { go = true; me.pull = 0; me.toggle(); } }, up(moved) { me.pull = 0; if (!go && !moved) me.toggle(); } }; }
    if (this.running && this.play) { const q = palm.ray(x, y), t = (-8 * K - q.origin.y) / q.direction.y, p = q.at(t, V(0, 0, 0)).divideScalar(K), z1 = 100 + 51 * this.book; if (t > 0 && Math.abs(p.x) < 60 && p.z > 95 && p.z < z1 + 8) return { orbit: true, move() {}, up(moved) { if (!moved) me.bookTo ^= 1; } }; }
    return null;
  }
  key(k, down, rep) { if (!down || rep) return; if (k === ' ' || k === 'Enter') this.toggle(); else if (/^[0-9]$/.test(k) && this.keys.length < 4) this.keys.push(+k || 10); }
  teach() { this.say(this.up ? 'Finger on a digit, round to the metal stop, let go' : 'Tap the handset to pick it up'); }
  read() {
    const m = this.mode, s = { idle: 'Nobody', ring: 'Somebody', tone: 'Dial tone', dial: 'Dial tone', line: 'Connecting', far: 'Ringing', busy: 'Engaged', over: 'Nobody', pause: 'A stranger' }[m] || this.who?.on || 'Wrong number';
    return [['Dialed', this.dig ? this.dig.padEnd(3, '_').split('').join(' ') : '_ _ _'], ['On the line', s]];
  }
  lesson() {
    if (this.cap) return this.cap; if (this.tipT > 0) return this.tip; const m = this.mode, n = reached().size, d = this.dig;
    if (!this.up) return m === 'ring' ? 'It is ringing. Tap the handset' : !this.calls ? 'Tap the handset to pick it up' : n < BOOK.length ? 'Pick up and dial another number, or wait for a call' : 'You have reached everybody. Now they call you';
    if (m === 'line') return 'Clicking through the exchange'; if (m === 'far') return 'It is ringing at the other end'; if (m === 'busy') return 'That is your own number. Engaged, of course'; if (m === 'over') return !reached().has('246') ? 'Now dial 246 and ask for the time' : 'Dial another number, or hang up'; if (m === 'pause') return 'Somebody is breathing';
    if (this.grab) return this.grab.hit ? 'Let go' : 'Round to the metal stop'; if (this.ret) return ''; if (this.short) return 'Too short. Drag it round to the metal stop'; if (d) return '246'.startsWith(d) && !reached().has('246') ? `Now the ${'246'[d.length]}` : `${3 - d.length} more ${d.length === 2 ? 'digit' : 'digits'}`;
    if (!reached().has('246')) return 'Dial 246: finger on the 2, drag it round to the stop'; if (!reached().has('0')) return 'Zero takes ten times as long as one. Dial 0'; if (n >= BOOK.length - 1 && !reached().has('101')) return 'One number is not in the book. It starts and ends with 1'; return n < BOOK.length ? 'Pick a number from the book' : 'You have reached everybody. Call again';
  }
}

export const phone = {
  id: 'phone', short: 'Phone', name: 'Rotary Phone', about: 'Dial a number, somebody answers', price: 0, rate: 0, still: true, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, looks,
  words: { apart: 'The phone will come apart into pieces.', go: 'Pick It Up', take: 'steel', heavy: 'steel' }, glow: at(0, 60, 60), xray: ['shellF', 'shellI', 'wheelF', 'enamF', 'frontF', 'cardBackF', 'cardF', 'caseF'], body: { c: at(4, 50, 0), w: 7.4, d: 5.8, low: 1.9 },
  sounds: [...new Set('steel cslide iron phgong case wbridge wwheel brass mesh thin camgear lid wbezel wcrystal cshell shaft tap cap tcord phcord eplug wtick twist wscrew wtight jslide phturn phback phpulse phstop phlift phhang phring phtone phfar phbusy phline phstatic vptime vpcake vpcat vpsleep vprobot vpoper vpnone vpcall fsong1 vcrank vrev vidle esong1 bell'.split(' '))],
  controls: [{ label: 'Pick up', act: s => s.toggle(), get: s => s.up ? 'Hang up' : 'Pick up' }, { label: 'Color', act: s => { const i = (hue() + 1) % COLORS.length; host.set(CKEY, i); coat(s.p); s.b.sound('cap', .3); } }, { label: 'See-through' }],
  note: 'Tap the handset to pick it up',
};
