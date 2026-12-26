// Задний мост с открытым дифференциалом на испытательном стенде: мотор, дорожки под колёсами, счётчики оборотов и утка.
// Вращение вперёд — отрицательный угол вокруг X: верх колеса уходит от зрителя, к мотору. Всё считается от двух углов — левой и правой полуоси:
// кольцо и коробка — их среднее, хвостовик быстрее кольца в 41/11 раза, сателлиты крутит разница.
import * as T from '../../vendor/three.js';
import { looks as paintAll, counts } from './diff-looks.js';
import { MAKE, K, PI, TAU, V, WX, TR, CB, PLUG, STUD, DUCK, LUGS, LOCKP, along, LOOP, gauge, pool } from './diff-parts.js';
import { RATIO, SPIN, Z } from './diff-gears.js';

const at = (x, y, z) => [x * K, y * K, z * K], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ease = x => x * x * (3 - 2 * x), near = (a, p) => a - Math.round(a / p) * p;
const BENCH = [0, -900, 0], DECK = ['cage', 'sideA', 'sideB', 'spiders', 'cross', 'ring', 'cones', 'cups'], HOME = Object.fromEntries(Object.keys(MAKE).map(k => [k, DECK.includes(k) ? at(...BENCH) : k === 'duck' ? at(...DUCK) : [0, 0, 0]]));      // коробку собирают на столе, под стендом
const PX = [1, 0, 0], NX = [-1, 0, 0], UP = [0, 1, 0], PZ = [0, 0, 1], NZ = [0, 0, -1], AX = V(1, 0, 0), AY = V(0, 1, 0), AZ = V(0, 0, 1), QY = new T.Quaternion();
const W = 2.3, GAP = [.462, .538], TURNS = 1, STEP = TAU / Z.ring;      // W — ход кольца, рад/с; GAP — зазор 0,15–0,20 мм; TURNS — сколько крутить колесо на пуске; STEP — один зуб кольца
const v = (az, el, w, x = 0, y = 0, z = 0, h = 1.05) => ({ az, el, r: w * K * .5, h, t: at(x, y, z) }), desk = (az, el, w, x = 0, y = 0, z = 0, h) => ({ ...v(az, el, w, x, y + BENCH[1], z, h), body: { c: at(0, BENCH[1], 0), w: 3.4, d: 3, low: 1.9 } }), bench = (x, y, z) => at(x, y + BENCH[1], z);
let LOOK; const looks = M => { LOOK = M; paintAll(M); };

const pairs = (o, d, len) => o.userData.list.map((g, i) => ({ o: g, d: Array.isArray(d[0]) ? d[i] : d, len: len[i] })), put = (o, k, off) => o.userData.list.forEach((g, i) => { g.userData.in.position.x = (i ? -1 : 1) * off * k[i]; });      // пара деталей: правая, левая
const star8 = [0, 4, 2, 6, 1, 5, 3, 7], RB = [...Array(8)].map((_, i) => { const a = PI / 8 + i * PI / 4; return [Math.cos(a) * 69, Math.sin(a) * 69]; }), lugs = (s, view) => [0, 2, 1, 3].map(i => ({ p: at(s * 172.3, ...STUD[i]), d: [s, 0, 0], s: .6, view }));
const LEVEL = {
  overview: v(-30, 20, 590, 0, -10, -40, 1), title: v(-32, 19, 610, 0, -8, -40, 1), play: { ...v(-27, 21, 556, 0, -6, 0), h: .84 }, idle: 'Up on its stand, wheels free', wonTitle: 'Both wheels turn', wonWait: 3.8, won: ['It pulls', 'A watchmaker worked this out in 1827'],
  trays: [['stand', 'housing'], ['pinion', 'front', 'seal'], ['flange', 'nut'], ['cage', 'sideA', 'sideB'], ['spiders', 'cross', 'ring'], ['cones', 'cups'], ['adjusters', 'caps', 'locker'], ['axleR', 'axleL'], ['gasket', 'cover', 'motor'], ['wheelR', 'wheelL', 'duck']],
  start: { task: 'Turn the right wheel by hand', tip: 'Watch the left one go backward', hub: at(238, 0, 0), dial: at(238, 0, 0), r: 1.6, dialR: 1.35, dir: -1, oneway: true, axis: PX, view: v(-54, 14, 500, 40, 10, 0) },
  service: [{ tool: 'oil', time: 1.7, task: 'Fill the housing with gear oil', tip: 'The ring gear will carry it around', view: v(-14, 26, 260, 22, -14, 60), points: [{ p: at(...PLUG.p), d: PLUG.d }], on: (s, P, k) => s.pour(k), then: (s, tw) => { s.pour(1); return tw(.7, k => { s.plug = 1 - k; }); } }],
  // продолжили с середины: всё, что уже сделано, стоит на месте
  unpack(s, P, kept) { const has = id => kept > LEVEL.order.indexOf(id); Object.assign(s, { roll: has('spiders') ? -PI / 2 : 0, load: has('cups') ? 1 : 0, slide: 1, lash: has('caps') || !has('cups') ? .5 : .13, tuned: has('caps') ? 2 : 0 }); },
  parts: {
    stand: { name: 'Test stand', task: 'Set up the test stand', tip: 'A strip of road for each wheel', first: 'test stand', snd: 'iron', take: 'iron', heavy: true, needs: [], ins: [0, 1.5, 0], show: [.5, .5, 0], view: v(-32, 24, 600, 0, -60, -40) },
    housing: { name: 'Axle housing', task: 'Lower the housing onto the stand', tip: 'One casting, open at the back', first: 'axle housing', snd: 'iron', take: 'iron', heavy: true, needs: ['stand'], ins: [0, 1.9, 0], show: [.3, .5, 0], view: v(-30, 22, 430, 0, -20, 0), each: o => [{ o: o.userData.straps, d: UP, len: 2.3 }], bolts: [1, -1].map(x => ({ p: at(x * 130, 8, 39.4), d: UP, s: .52 })) },
    pinion: { name: 'Drive pinion', task: 'Feed the pinion in from the back', tip: 'Eleven teeth, cut on a spiral', first: 'drive pinion', snd: 'dfbear', take: 'steel', slow: true, needs: ['housing'], ins: [0, 0, 2.2], show: [.3, 2.5, 0], view: v(-24, 18, 260, 0, 0, 20)},
    front: { name: 'Spacer and front bearing', task: 'Slip the front bearing on', tip: 'Tapered rollers take the push too', first: 'front bearing', snd: 'steel', take: 'steel', needs: ['pinion'], ins: [0, 0, -1.8], show: [.4, -.6, 0], view: v(208, 16, 190, 0, 8, -130), tap: { d: NZ, travel: .2, points: [at(0, 0, -146)], s: .8, size: .62, hits: 3, snd: 'hit', end: 'dfbear', task: 'Tap the bearing home' } },
    seal: { name: 'Oil seal', task: 'Close the nose with the oil seal', tip: 'A rubber lip keeps the oil in', first: 'oil seal', snd: 'grub', take: 'thin', needs: ['front'], ins: [0, 0, -1.6], show: [.4, -.6, 0], view: v(152, 16, 178, 0, 16, -135) },
    flange: { name: 'Drive flange', task: 'Slide on the drive flange', tip: 'The engine bolts on here', first: 'drive flange', snd: 'steel', take: 'steel', needs: ['seal'], ins: [0, 0, -1.7], show: [.4, -.6, 0], view: v(206, 18, 190, 0, 10, -145), rock: { axis: PZ, d: NZ, a: .16, travel: .24, n: 2, hub: at(0, 0, -160), tick: 'wtick', snd: 'dfshaft', task: 'Wiggle it onto the splines' } },
    nut: { name: 'Pinion nut', task: 'Start the pinion nut', tip: 'It squeezes both bearings together', first: 'pinion nut', snd: 'ring', needs: ['flange'], ins: [0, 0, -1.5], show: [.4, -.6, 0], view: v(200, 16, 172, 0, 18, -155), twist: { d: NZ, travel: .22, turns: 4, time: 1.1, task: 'Run the nut down' }, turn: { turns: .5, var: 'torque', free: true, axis: NZ, dir: 1, hub: at(0, 0, -170), dial: at(0, 0, -176), r: .62, reach: 2.2, clicks: 20, tick: 'dfbolt', end: 'tight', task: 'Now half a turn with full force', tip: 'A long wrench and both arms' } },
    cage: { name: 'Differential case', task: 'On the bench: the gear case', tip: 'It will ride on the ring gear', first: 'gear case', snd: 'iron', take: 'iron', heavy: true, needs: ['nut'], ins: [0, 1.6, 0], show: [.3, .6, 0], view: desk(-32, 18, 220) },
    sideA: { name: 'Right side gear', task: 'Bring a side gear in by the window', tip: 'This one turns the right wheel', first: 'side gear', snd: 'mesh', take: 'steel', needs: ['cage'], ins: [0, 0, 2], show: [.3, -.8, 0], via: [[0, 0, 2.1], [0, 0, 0]], view: desk(-14, 16, 190), rock: { axis: PX, d: NX, a: .3, travel: 13.5 * K, n: 2, hub: bench(20, 0, 0), tick: 'wtick', snd: 'mesh', task: 'Twist its hub into the bore', view: desk(28, 16, 190) } },
    sideB: { name: 'Left side gear', task: 'The left side gear goes opposite', tip: 'Same teeth, other wheel', first: 'left side gear', snd: 'mesh', take: 'steel', needs: ['sideA'], ins: [0, 0, 2], show: [.3, .8, 0], via: [[13.5 * K, 0, 2.1], [13.5 * K, 0, 0]], view: desk(-22, 16, 190), detents: { at: [.55], snd: 'wtick' } },
    spiders: { name: 'Two small pinions', task: 'Hold a pinion in each window', tip: 'Both must go in together', first: 'small pinions', snd: 'mesh', take: 'steel', needs: ['sideB'], ins: [0, 0, 1.7], show: [.4, .7, 0], view: desk(-52, 20, 220), fit: o => { o.userData.roll.rotation.x = PI / 2; }, each: o => o.userData.list.map((g, i) => ({ o: g, d: i ? NZ : PZ, len: 1.5 })),
      turn: { var: 'roll', free: true, turns: .25, axis: PX, dir: -1, hub: bench(0, 0, 0), dial: bench(64, 0, 0), r: .72, reach: 2.4, clicks: 32, tick: 'tooth', end: 'mesh', task: 'Roll them in with the side gears', tip: 'A quarter turn, up to the pin holes', view: desk(-46, 16, 200) } },
    cross: { name: 'Cross pin', task: 'Drop the cross pin through both', tip: 'The small gears spin on this pin', first: 'cross pin', snd: 'pushrod', take: 'steel', needs: ['spiders'], ins: [0, 1.9, 0], show: [.4, .3, .5], view: desk(-34, 24, 210, 0, 18), tap: { d: UP, travel: .3, points: [bench(0, 57.4, 0)], size: .5, s: .8, hits: 3, snd: 'hit', end: 'dfbear', task: 'Tap the pin flush' },
      align: { axis: UP, d: UP, hub: bench(0, 57, 0), key: 'pinA', off: 1.25, win: .08, teeth: 32, reach: 1.7, tick: 'wtick', snd: 'mesh', marks: [['cross', at(5, 57.7, 0)], ['cage', at(12.2, 57.3, 0)]], task: 'Turn the pin, line up the dots', tip: 'Its hole must face the lock screw', view: desk(-24, 52, 120, 0, 50) }, bolts: [{ p: bench(...LOCKP), d: PX, s: .42, len: 1.75, view: desk(-52, 24, 190, 20, 20) }] },
    ring: { name: 'Ring gear', task: 'Pull the ring gear over the case', tip: 'Forty-one teeth for the pinion', first: 'ring gear', snd: 'dfring', take: 'iron', heavy: true, needs: ['cross'], ins: [2.1, 0, 0], show: [.3, -.7, 0], view: desk(-40, 18, 280), late: true, bolts: star8.map(i => ({ p: bench(-53.4, ...RB[i]), d: NX, s: .55, view: desk(56, 16, 270) })) },
    cones: { name: 'Two side bearings', task: 'Fit a bearing on each end', tip: 'They carry the whole case', first: 'side bearings', snd: 'steel', take: 'steel', needs: ['ring'], ins: [0, 1.4, 0], show: [.4, .6, 0], view: desk(-34, 18, 260), each: o => pairs(o, [PX, NX], [1.6, 1.6]), fit: o => put(o, [1, 1], .2), fitted: o => put(o, [0, 0], .2), press: { points: [{ p: bench(77, 0, 0), d: PX, view: desk(-46, 18, 240, 6) }], task: 'Press both bearings on', tip: 'The press squeezes from both ends', time: .6, snd: 'dfbear', move: (o, k) => put(o, [1 - k[0], 1 - k[0]], .2) } },
    cups: { name: 'Two outer rings', task: 'Cover the rollers with the rings', tip: 'Now the case can go in', first: 'outer rings', snd: 'ring', take: 'steel', needs: ['cones'], ins: [0, 1.4, 0], show: [.4, .6, 0], view: desk(-34, 18, 260), each: o => pairs(o, [PX, NX], [1.5, 1.5]), carry: DECK, post: (s, tw) => { s.load = s.slide = 0; tw(1.3, k => { s.load = k; }); return tw(.35, () => {}); }, press: { points: [{ p: at(0, 0, 57), d: PZ }], task: 'Push the case in until it meshes', tip: 'The teeth pull it around', time: 1.1, snd: 'dfring', view: v(-32, 22, 330, 0, 0, 40), move: (o, k, s) => { s.slide = k[0]; } } },
    adjusters: { name: 'Two screw rings', task: 'Lay a screw ring in each side', tip: 'They push the bearings sideways', first: 'screw rings', snd: 'ring', take: 'steel', needs: ['cups'], ins: [0, 0, 1.6], show: [.4, .7, 0], view: v(-22, 20, 260, 0, 0, 20), each: o => pairs(o, PZ, [1.5, 1.8]) },
    caps: { name: 'Bearing caps', task: 'Close both bearings with caps', tip: 'Each one fits only its own side', first: 'bearing caps', snd: 'iron', take: 'iron', needs: ['adjusters'], ins: [0, 0, 1.6], show: [.4, .7, 0], view: v(-20, 20, 260, 0, 0, 20), each: o => pairs(o, PZ, [1.5, 1.8]), bolts: [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, y]) => ({ p: at(x * 71, y * 47, 14.3), d: PZ, s: .62 })),
      turn: { key: 'lash', pitch: .3, win: GAP, axis: PX, hub: at(87, 0, 0), dial: at(87, 0, 0), r: .6, reach: 2.2, tick: 'wtick', end: 'dfbolt', good: 'Right in the green', task: 'Turn the ring, set the tooth gap', tip: 'Bring the needle into the green', view: v(-44, 18, 260, 14, 20, 30) } },
    locker: { name: 'Axle lock', task: 'Fit the lock: collar, fork, coil', tip: 'It ties the right axle to the case', first: 'axle lock', snd: 'steel', take: 'brass', needs: ['caps'], ins: [1.6, 0, 0], show: [.4, -.7, 0], view: v(-48, 22, 280, 70, 14, 0), each: o => { const [c, f, a] = o.userData.list; return [{ o: c, d: PX, len: 2.1 }, { o: f, d: PZ, len: 1.5 }, { o: a, d: PX, len: 1.3 }]; }, press: { points: [{ p: at(139, 44, 0), d: PX }], task: 'Push it in to test the lock', tip: 'Six dogs drop into six slots', time: .6, snd: 'dflock', view: v(-34, 24, 200, 80, 14, 0), move: (o, k, s) => { s.clutch = k[0]; } }, then: (s, tw) => tw(.35, k => { s.clutch = 1 - k; }) },
    axleR: { name: 'Right half axle', task: 'Slide in the right half axle', tip: 'It passes the lock, then the gear', first: 'right half axle', snd: 'steel', take: 'steel', needs: ['locker'], ins: [2.3, 0, 0], show: [.3, -.8, 0], view: v(-46, 16, 400, 90, 0, 0), rock: { axis: PX, d: PX, a: .24, travel: .3, n: 2, hub: at(168, 0, 0), tick: 'wtick', snd: 'dfshaft', task: 'Twist it until the splines meet' } },
    axleL: { name: 'Left half axle', task: 'And the left half axle', tip: 'It ends inside the left side gear', first: 'left half axle', snd: 'dfshaft', take: 'steel', needs: ['axleR'], ins: [-2.3, 0, 0], show: [.3, .8, 0], view: v(44, 16, 400, -90, 0, 0) },
    gasket: { name: 'Gasket', task: 'Lay the gasket on the rim', tip: 'Paper soaked in oil', first: 'gasket', snd: 'lgasket', take: 'thin', needs: ['axleL'], ins: [0, 0, 1.5], show: [.3, .5, 0], view: v(-24, 18, 330, 0, 0, 20) },
    cover: { name: 'Rear cover', task: 'Close it with the rear cover', tip: 'Steel now, clear at the end', first: 'rear cover', snd: 'dfcover', take: 'thin', needs: ['gasket'], ins: [0, 0, 1.8], show: [.3, .5, 0], view: v(-22, 18, 330, 0, 0, 20), late: true, bolts: [0, 3, 1, 4, 2, 5].map(i => ({ p: at(CB[i][0], CB[i][1], 41.2), d: PZ, s: .52 })) },
    motor: { name: 'Engine', task: 'Roll the engine up to the flange', tip: 'Electric here, the axle cannot tell', first: 'engine', snd: 'iron', take: 'iron', heavy: true, needs: ['cover'], ins: [0, 0, -2], show: [.3, -.9, 0], view: v(148, 22, 440, 0, -50, -200), bolts: [1, -1].map(x => ({ p: at(x * 68, -152.9, -261), d: UP, s: .56, view: v(x > 0 ? 150 : 208, 30, 340, 0, -36, -240) })) },
    wheelR: { name: 'Right wheel', task: 'Hang the right wheel on its hub', tip: 'Bolts go in crosswise, never in a row', first: 'right wheel', snd: 'barrel', take: 'barrel', heavy: true, needs: ['motor'], ins: [2, 0, 0], show: [.3, -.7, 0], view: v(-52, 14, 430, 130, 0, 0), late: true, bolts: lugs(1, v(-58, 12, 240, 190, 0, 0)) },
    wheelL: { name: 'Left wheel', task: 'And the left wheel', tip: 'A wheel for the other side gear', first: 'left wheel', snd: 'barrel', take: 'barrel', heavy: true, needs: ['wheelR'], ins: [-2, 0, 0], show: [.3, .7, 0], view: v(52, 14, 430, -130, 0, 0), late: true, bolts: lugs(-1, v(58, 12, 240, -190, 0, 0)) },
    duck: { name: 'The cargo', task: 'Load the cargo on top', tip: 'It will feel every turn', first: 'cargo', snd: 'dfduck', take: 'twist', needs: ['wheelL'], ins: [0, 1.4, 0], show: [.2, .4, 0], view: v(-24, 18, 260, 0, 120, -10), fit: o => o.userData.tie(0), fitted: o => o.userData.tie(1), press: { points: [{ p: at(0, DUCK[1] + 47, DUCK[2] - 5), d: UP }], task: 'Tie it down with the string', tip: 'Tight, but not too tight', time: .7, snd: 'dfduck', move: (o, k) => o.userData.tie(k[0]) } },
  },
};
LEVEL.order = LEVEL.trays.flat();

/* ---------- жизнь ---------- */
const HINT = ['Press a wheel to hold it', 'Tap one wheel to clamp it, hold the other', 'Move Steer and watch the counters', 'Press Ice, the left wheel loses its grip', 'Press Lock to tie the wheels together', 'Switch the engine off, turn a wheel by hand'];
const TALK = ['Going straight, the small gears stand still', 'Left plus right is always twice the ring gear', 'Tap the duck', 'Tap the counters to set them to zero', 'Engine off: turn one, the other goes back', 'Switch the engine on, there is more road'];
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.reset(); }
  reset() {
    this.pack(false);
    Object.assign(this, { aL: 0, aR: 0, wL: 0, wR: 0, zero: [0, 0], coast: 0, grip: -1, on: false, ready: false, running: false, play: false, demo: false, clock: 0, push: 0, roll: 0, torque: 0, pinA: 0, load: 1, slide: 1, lash: .5, tuned: 0, clutch: 0, gaugeK: 0, oil: 0, plug: 0, clear: 0, gulp: 0, show: false });      // углы и сборка
    Object.assign(this, { lock: false, want: false, rel: 0, hold: [0, 0], clamp: [false, false], arm: [0, 0], auto: null, steer: 0, steerA: 0, ice: 0, iceS: 0, iceT: 0, road: 0, vb: [0, 0], belt: [0, 0], dizzy: 0, moan: false, hop: 0, lean: 0, look: 0, groan: 0, puff: 0, spray: 0, msg: '', msgT: 0, stage: 0, held: 0, both: 0, steered: 0, free: 0, tip: 0, tipT: 0, saved: false, quiet: {} });      // игра
  }
  stop() { this.pack(false); Object.assign(this, { on: false, running: false, play: false, demo: false, steer: 0, ice: 0, want: false, lock: false, clamp: [false, false], hold: [0, 0], push: 0 }); for (const n of ['dfroll', 'dfroad', 'dfice']) this.b.loop(n, 0); }
  run() { Object.assign(this, { running: true, on: true, demo: true, ready: true, wL: -W, wR: -W, oil: 1, plug: 0, clear: 1, roll: -PI / 2, lash: .5, load: 1, slide: 1, road: 1 }); }
  enter() { Object.assign(this, { play: true, demo: false, on: true, steer: 0, want: false, ice: 0, clamp: [false, false], hold: [0, 0], stage: 0, held: 0, both: 0, steered: 0, free: 0, tip: 0, tipT: 0, msgT: 0 }); this.nil(); }
  nil() { this.zero = [this.aL, this.aR]; }
  hand(d, t) { this[t.var] += d; return d; }
  say(t, s = 3) { this.msg = t; this.msgT = s; }
  once(n, vol, rate, gap = .09) { if ((this.quiet[n] ?? -9) > this.clock - gap) return; this.quiet[n] = this.clock; this.b.sound(n, vol, rate); }

  /* пуск: мотор стоит и держит кольцо — одно колесо вперёд, другое назад */
  progress() { return clamp(this.push / (TAU * TURNS), 0, 1); }
  kick(d) { if (this.running || !this.ready) return; d = Math.min(Math.abs(d), .3); const n = Math.floor(this.push / .3927); this.push += d; this.aR -= d; this.aL += d; if (Math.floor(this.push / .3927) !== n) this.b.sound('tooth', .4); if (this.push >= TAU * TURNS) { Object.assign(this, { running: true, on: true }); this.b.started(); } }
  pour(k) { if (this.gulp < 3 && k > this.gulp * .33 + .01) { if (!this.gulp) this.b.sound('dfoil', .7); if (this.gulp === 2) this.b.sound('dfoil', .6, .94); this.gulp++; } this.oil = Math.max(k, this.oil); this.plug = 1; }

  /* под пальцем: колёса, утка, счётчики */
  over(h, x, y) {      // какое колесо под лучом; картер закрывает дальнее
    const r = h.ray(x, y), o = r.origin, d = r.direction, R = (TR + 5) * K, hw = 40 * K, A = d.y * d.y + d.z * d.z, B = o.y * d.y + o.z * d.z, D = B * B - A * (o.y * o.y + o.z * o.z - R * R); let hit = -1, best = 1e9; if (D < 0) return -1;
    const q = Math.sqrt(D), a = (-B - q) / A, b = (-B + q) / A; for (const i of [0, 1]) { const c = (i ? 1 : -1) * WX * K, s = [(c - hw - o.x) / d.x, (c + hw - o.x) / d.x].sort((m, n) => m - n), t = Math.max(a, s[0]); if (t < Math.min(b, s[1]) && t < best) { best = t; hit = i; } }
    const bb = o.dot(d), dd = bb * bb - (o.lengthSq() - (112 * K) ** 2); return dd > 0 && -bb - Math.sqrt(dd) < best ? -1 : hit;
  }
  touch(x, y, h) {
    const none = { move() {}, up() {} }, dk = h.px(V(DUCK[0] * K, (DUCK[1] + 34) * K, DUCK[2] * K)); if (Math.hypot(x - dk.x, y - dk.y) < Math.max(26, 42 * K * h.ppu)) { h.buzz(8); this.squeak(); return none; }
    const c = h.px(V(0, -151 * K, 124 * K)), e = h.px(V(111 * K, -151 * K, 124 * K)); if (Math.abs(x - c.x) < Math.abs(e.x - c.x) + 4 && Math.abs(y - c.y) < 24) { h.buzz(8); this.nil(); this.b.sound('wtick', .6); this.say('Counters back to zero', 1.6); return none; }
    const me = this, i = this.over(h, x, y); if (i < 0) return null; h.buzz(12);
    if (this.on) { const t0 = this.clock, was = this.clamp[i]; this.hold[i]++; this.once('grub', .5, .8); return { many: true, move() {}, up() { me.hold[i] = Math.max(0, me.hold[i] - 1); me.clamp[i] = me.on && me.clock - t0 < .3 ? !was : false; } }; }      // короткое касание оставляет колодку прижатой
    // мотор выключен: колесо крутят рукой — сбоку по кругу, спереди вверх-вниз
    const C = V((i ? 1 : -1) * WX * K, 0, 0), p = h.px(C), q = h.px(C.clone().add(V((i ? 1 : -1) * TR * K, 0, 0))), side = Math.hypot(p.x - q.x, p.y - q.y) / (TR * K * h.ppu) < .62, s = Math.cos(h.view.az) < 0 ? -1 : 1; let ly = y, la = side ? h.angle(x, y, C, AX) : 0; this.grip = i; this.coast = 0;
    return { move(x, y) { let d; if (side) { const a = h.angle(x, y, C, AX); d = near(a - la, TAU); la = a; } else { d = s * (y - ly) / (TR * K * h.ppu); ly = y; } me.turn(i, clamp(d, -.4, .4)); }, up() { me.grip = -1; } };
  }
  // рукой: кольцо стоит, второе колесо уходит назад
  turn(i, d) { if (this.want) { if (Math.abs(d) > .01) this.say('Locked and in gear, nothing turns', 2); return; } const s = i ? 1 : -1; this.aR += d * s; this.aL -= d * s; this.free += Math.abs(d); this.coast = lerp(this.coast, d * s * 60, .4); }
  squeak() { this.hop = 1; this.once('dfduck', .45, .94 + Math.random() * .14, .12); }
  key(k, on, rep) {
    const i = { a: 0, A: 0, d: 1, D: 1 }[k]; if (i != null) { if (rep) return true; if (this.on) this.hold[i] = on ? 1 : 0; else { this.hold = [0, 0]; if (on && !this.want) this.coast = i ? -4 : 4; } return true; }
    const f = { ArrowLeft: () => this.setSteer(clamp(this.steer - .1, -1, 1)), ArrowRight: () => this.setSteer(clamp(this.steer + .1, -1, 1)), i: () => rep || this.freeze(), l: () => rep || this.setLock(!this.want), e: () => rep || this.setOn(!this.on), ' ': () => rep || this.squeak() }[k]; if (f && on) f(); return !!f;
  }

  /* ручки */
  setSteer(x) { if (Math.abs(x) < .04) x = 0; if (x && !this.steer && this.play) this.nil(); if (x) { this.clamp = [false, false]; if (this.play && !this.on) this.setOn(true); } this.steer = x; }
  setOn(on) { if (this.on === on) return; Object.assign(this, { on, clamp: [false, false], coast: 0, grip: -1 }); this.b.sound('kswitch', .7, on ? 1.05 : .9); if (!on) { this.ice = 0; this.steer = 0; } }
  freeze() { if (this.ice === 1 || this.ice === 2) { this.ice = 3; this.say('The road is dry again', 2); return; } if (!this.on) this.setOn(true); if (this.steer) this.steer = 0; Object.assign(this, { ice: 1, iceS: -LOOP * .36, iceT: 0, clamp: [false, false] }); }
  setLock(on) { this.want = on; if (!on && this.lock) { this.lock = false; this.b.sound('dflock', .5, .9); } }
  hands() { return [0, 1].map(i => this.on && (this.hold[i] > 0 || this.clamp[i] || this.auto?.[0] === i)); }

  read() { const w = x => { const k = Math.round(Math.abs(x) / W * 10) / 10; return k < .05 ? '0' : `${x > 0 ? '−' : ''}${k}×`; }; return [['Left', w(this.wL)], ['Ring gear', w((this.wL + this.wR) / 2)], ['Right', w(this.wR)]]; }
  lesson() {
    if (this.msgT > 0) return this.msg; const g = this.hands();
    if (g[0] && g[1]) return 'Both held, the engine can only groan'; if (g[0] || g[1]) return this.lock ? 'Locked: hold one and you hold both' : this.stage === 1 && (this.clamp[0] || this.clamp[1]) ? 'Clamped, now hold the other one too' : this.held > 1.2 ? 'It stands, the other turns twice as fast' : 'Hold it and look at the other wheel';
    if (this.lock && Math.abs(this.steer) > .15) return 'Locked wheels scrub in a turn, unlock them'; if (this.ice === 2) return this.want ? 'The dogs are looking for their slots' : 'No grip, so it takes all the turns. Lock it'; if (this.ice === 1) return 'Here comes the ice';
    if (!this.on) return this.want ? 'In gear and locked, nothing turns' : this.stage > 5 ? TALK[4 + this.tip % 2] : this.stage === 5 ? 'Now turn a wheel by hand' : 'Switch the engine on'; return this.stage < HINT.length ? HINT[this.stage] : this.lock ? 'Locked: both axles turn with the case' : TALK[this.tip % 4];
  }
  teach() { const f = [() => { this.auto = [0, 2.6]; }, () => { this.clamp[0] = true; this.auto = [1, 2.4]; }, () => this.setSteer(.8), () => this.freeze(), () => this.setLock(true), () => { this.setLock(false); this.setOn(false); this.coast = -5; }][this.stage]; f ? f() : this.squeak(); }

  step(dt) {
    const o = this.p, b = this.b, t = this.clock += dt, ex = k => 1 - Math.exp(-dt * k), done = id => o[id].placed && !o[id].loose; if (this.msgT > 0) this.msgT -= dt; if (this.auto && (this.auto[1] -= dt) < 0) { this.auto = null; if (this.stage) this.clamp = [false, false]; }
    // на полке вещь показывают сразу целой: сателлиты под осью, масло налито, пробка на месте
    if (!this.running && !this.show && done('duck') && this.roll > -1) Object.assign(this, { show: true, roll: -PI / 2, tuned: 2, lash: .5, oil: 1, plug: 0, clear: 1 });
    // сборка: зазор ждёт регулировки, индикатор приходит и уходит
    if (!this.running) { if (!done('caps')) this.lash = lerp(this.lash, done('cups') ? .13 : .5, ex(6)); if (!o.spiders.placed) this.roll = 0; if (!o.cups.placed) this.load = 0; } this.roll = Math.max(this.roll, -PI / 2);
    const tune = !this.running && done('caps') && this.tuned < 2 && o.caps.bolts.length === 4 && o.caps.bolts.every(q => q.parent === o.caps.obj); if (tune) { this.tuned = this.lash > GAP[0] && this.lash < GAP[1] ? this.tuned + dt : 0; if (o.locker.placed) this.tuned = 2; } else if (this.tuned >= 2) this.lash = lerp(this.lash, .5, ex(5)); this.gaugeK += ((tune ? 1 : 0) - this.gaugeK) * ex(5);
    const oiling = !this.running && done('duck') && o.duck.obj.userData.tied >= 1 && this.oil < 1; this.clear += ((this.running || oiling || this.show || this.ready && this.oil ? 1 : 0) - this.clear) * ex(3); if (oiling && !this.oil) this.plug += (1 - this.plug) * ex(4); if (this.running) this.plug += (0 - this.plug) * ex(4);

    if (this.running) this.drive(dt, t, ex, b); else this.wL = this.wR = 0;
    this.hop *= Math.exp(-dt * 4.5); this.lean += ((this.running ? -this.steerA * .2 : 0) - this.lean) * ex(4); this.look += (this.running ? clamp(this.ice ? -.75 : this.steerA * -.5, -.9, .9) * (1 - this.dizzy) - this.look : -this.look) * ex(4); for (const i of [0, 1]) this.arm[i] += ((this.running && this.hands()[i] ? 1 : 0) - this.arm[i]) * ex(20);
  }
  drive(dt, t, ex, b) {
    if (this.demo) this.steer = Math.sin(t * .45) * .8; const g = this.hands(), ring = this.on ? -W : 0; let L = ring, R = ring, k = 7; if (g[0] || g[1]) { this.steer = 0; if (this.ice) this.ice = 0; } this.steerA += (this.steer - this.steerA) * ex(6);
    const curve = this.steerA * .34, onRoad = this.on && (Math.abs(this.steer) > .03 || this.ice > 0);
    if (this.lock) { if (g[0] || g[1]) L = R = 0; } else if (g[0] && g[1]) L = R = 0; else if (g[0]) { L = 0; R = ring * 2; } else if (g[1]) { R = 0; L = ring * 2; } else if (this.ice === 2) { L = ring * 2; R = 0; k = 5; } else { L = ring * (1 + curve); R = ring * (1 - curve); }
    if (this.on) { this.wL += (L - this.wL) * ex(k); this.wR += (R - this.wR) * ex(k); }
    else {      // мотор стоит: кольцо останавливается, а разница колёс доживает накатом
      const m = (this.wL + this.wR) / 2 * Math.exp(-dt * 6); this.coast *= Math.exp(-dt * (this.grip >= 0 ? 12 : this.want ? 20 : 1.6)); if (this.grip < 0) this.free += Math.abs(this.coast) * dt * .5; this.wR = m + this.coast; this.wL = m - this.coast;
    }
    if (this.on || this.grip < 0) { this.aL += this.wL * dt; this.aR += this.wR * dt; } else { const m = (this.wL + this.wR) / 2 * dt; this.aL += m; this.aR += m; }      // под пальцем угол уже поставила рука
    // кулачки ищут пазы: смыкаются, когда полуось встала против коробки
    const P6 = TAU / LUGS; if (this.want && !this.lock) {
      let r = near((this.aR - this.aL) / 2, P6); const slip = (this.wR - this.wL) / 2; if (Math.abs(slip) < .5) { const d = -r * ex(7); this.aR += d; this.aL -= d; r += d; }
      if (Math.abs(r) < .02 || Math.sign(r) !== Math.sign(this.rel) && Math.abs(r - this.rel) < P6 / 2) { this.aR -= r; this.aL += r; this.lock = true; b.sound('dflock', .7); b.buzz(35); b.shake(.6); this.saved = this.ice === 2; }
    } this.rel = near((this.aR - this.aL) / 2, P6); if (this.lock) this.wL = this.wR = (this.wL + this.wR) / 2; this.clutch += ((this.lock ? 1 : this.want ? .42 : 0) - this.clutch) * ex(this.lock ? 30 : 12);
    // дорога: каждая лента идёт со скоростью своего колеса; на льду мост стоит, стоят и обе ленты
    this.road += ((onRoad ? 1 : 0) - this.road) * ex(7); const v = onRoad && !(this.ice === 2 && !this.lock) ? W * TR : 0; [v * (1 + curve), v * (1 - curve)].forEach((u, i) => { this.vb[i] += (u - this.vb[i]) * ex(8); this.belt[i] += this.vb[i] * dt; });
    if (this.ice) { this.iceS += this.vb[0] * dt; if (this.ice === 1 && this.iceS > -8) { this.ice = this.lock ? 3 : 2; this.iceT = 0; } if (this.ice === 2) { this.iceT += dt; if (this.lock) this.ice = 3; else if ((this.spray -= dt) < 0) { this.spray = .22; b.smoke(1, at(-WX, -128, -40), .3, .5); } if (this.iceT > 1.4 && this.stage === 3 && this.play) this.stage = 4; } if (this.ice === 3) { if (this.vb[0] < 40) this.iceS += 200 * dt; if (this.iceS > LOOP * .36) { this.ice = 0; if (this.saved && this.play) this.say('Both wheels pull, the ice is behind', 3.4); this.saved = false; } } }
    const stall = this.on && Math.abs(this.wL + this.wR) < W * .3 && (g[0] && g[1] || this.lock && (g[0] || g[1])); this.groan += ((stall ? 1 : 0) - this.groan) * ex(5); if (this.groan > .5 && (this.puff -= dt) < 0) { this.puff = .5; b.smoke(1, at(0, 60, -280), .5, .8); b.shake(.12); }
    // урок идёт дальше, когда сделано
    if (this.play) { this.held = g[0] !== g[1] ? this.held + dt : 0; this.both = g[0] && g[1] ? this.both + dt : 0; if (!this.stage && this.held > 1.8) this.stage = 1; if (this.stage < 2 && this.both > 1) this.stage = 2; if (Math.abs(this.steer) > .3) this.steered += dt; if (this.stage === 2 && this.steered > 2.4) { this.stage = 3; this.say('The outer wheel gains what the inner loses', 3.6); } if (this.stage === 4 && this.lock) this.stage = 5; if (this.stage === 5 && !this.on && this.free > 2.2) { this.stage = 6; this.say('One forward, one back, the ring gear stands', 3.6); } if (this.stage > 5 && (this.tipT += dt) > 7) { this.tipT = 0; this.tip++; } }
    const sp = Math.abs(this.wL + this.wR) / 2 / W, dif = Math.abs(this.wL - this.wR) / 2 / W; b.loop('dfroll', stall ? .5 : Math.min(.5, sp * .26 + dif * .2), stall ? .8 + Math.sin(t * 9) * .02 : .84 + sp * .14 + dif * .16); b.loop('dfroad', clamp(this.vb[1] / 320, 0, 1) * this.road * .4, .9 + Math.abs(curve) * .3); b.loop('dfice', this.ice === 2 && !this.lock ? .4 : 0, .95 + dif * .1);
    // у утки на льду кружится голова
    this.dizzy = clamp(this.dizzy + (this.ice === 2 && this.iceT > .5 ? dt / 1.6 : -dt / 2.6), 0, 1); if (this.dizzy > .55 && !this.moan) { this.moan = true; this.once('dfduck', .4, .82); } if (this.dizzy < .1) this.moan = false;
  }

  // затянутые болты одной детали рисуются одним куском, а не каждый тремя: у готовой вещи и на прошлых шагах сборки
  pack(on) {
    const last = LEVEL.order.filter(i => this.p[i].placed).length - 1;
    for (const p of Object.values(this.p)) { const k = p.pack; if (k && (!on || k.of !== p.bolts[0])) { k.removeFromParent(); k.traverse(m => m.geometry?.dispose()); p.bolts.forEach(b => { b.visible = true; }); p.pack = null; } if (!on || p.pack || !p.bolts.length || !this.running && LEVEL.order.indexOf(p.id) >= last || p.bolts.some(b => b.parent !== p.obj)) continue;
      const by = new Map(), g = new T.Group(); p.obj.updateWorldMatrix(true, true); const inv = p.obj.matrixWorld.clone().invert(); p.bolts.forEach(b => { b.traverse(m => { if (!m.isMesh) return; const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); q.applyMatrix4(inv.clone().multiply(m.matrixWorld)); if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(q); }); b.visible = false; });
      for (const [m, l] of by) { const q = new T.Mesh(T.mergeGeometries(l), m); q.castShadow = q.receiveShadow = true; g.add(q); } g.of = p.bolts[0]; p.pack = g; p.obj.add(g); }
  }

  pose() {
    this.pack(true); const o = this.p, live = id => o[id].placed && !o[id].loose, turn = (id, ax, a) => { if (live(id)) o[id].obj.quaternion.setFromAxisAngle(ax, a); }, t = this.clock, inn = o.cups.placed || this.running;
    // коробка: стол → дугой к горловине → внутрь. Кольцо входит в зацепление на последних миллиметрах и довершает один зуб
    const L = ease(this.load), P = V(0, 0, 0), z = 150 * (1 - this.slide), touch = clamp(z / 14, 0, 1); if (inn) P.addScaledVector(V(...BENCH), (1 - L) ** 2).addScaledVector(V(0, -150, 460), 2 * L * (1 - L)).add(V((this.lash - .5) * 3.4, 0, z * L * L)); else P.set(...BENCH);
    const C = (this.aL + this.aR) / 2 - (inn ? STEP * L * touch : 0), rel = (this.aR - this.aL) / 2, q = o.spiders.placed ? this.roll : 0, pin = -((this.aL + this.aR) / 2) * RATIO - (inn ? TAU / Z.pin * (1 - touch) : 0);
    for (const id of DECK) if (live(id)) o[id].obj.position.set(P.x * K, P.y * K, P.z * K); for (const id of ['cage', 'ring', 'cones', 'spiders']) turn(id, AX, C); if (live('cross')) o.cross.obj.quaternion.setFromAxisAngle(AX, C).multiply(QY.setFromAxisAngle(AY, this.pinA));
    turn('sideA', AX, C + rel + q); turn('sideB', AX, C - rel + q); if (live('spiders')) o.spiders.obj.userData.roll.rotation.x = PI / 2 + this.roll; o.spiders.obj.userData.list.forEach(g => { g.userData.spin.rotation.y = -rel * SPIN; });
    for (const id of ['pinion', 'front', 'flange']) turn(id, AZ, pin); turn('nut', AZ, pin - this.torque); if (live('motor')) o.motor.obj.userData.turn.quaternion.setFromAxisAngle(AZ, pin);
    turn('axleR', AX, this.aR); turn('axleL', AX, this.aL); turn('wheelR', AX, this.aR); turn('wheelL', AX, this.aL);
    if (live('adjusters')) o.adjusters.obj.userData.list.forEach(g => { g.userData.turn.rotation.x = (this.lash - .5) / .3 * TAU; });
    if (live('locker')) { const [c, f, a] = o.locker.obj.userData.list, k = this.clutch * -5.6 * K; c.position.x = f.position.x = a.userData.rod.position.x = k; c.quaternion.setFromAxisAngle(AX, live('axleR') ? this.aR : 0); }
    if (o.stand.placed) {      // стенд: колодки, ленты, лёд, счётчики
      const s = o.stand.obj.userData, y = -4 * K * (1 - this.road); s.arms.forEach(g => { g.rotation.x = -.13 * (1 - this.arm[g.userData.s > 0 ? 1 : 0]); }); s.belts.forEach((m, i) => { m.position.y = y; m.material.map.offset.y = -(this.belt[i ? 0 : 1] / LOOP * 2) % 1; });
      s.ice.visible = this.ice > 0; if (this.ice) { s.ice.position.y = y; const g = s.ice.geometry, p = g.attributes.position, n = g.attributes.normal, m = p.count / 2; for (let i = 0; i < m; i++) { const a = along(this.iceS + (i / (m - 1) - .5) * 140, .5); for (let j = 0; j < 2; j++) { p.setY(i * 2 + j, a[0] * K); p.setZ(i * 2 + j, a[1] * K); n.setXYZ(i * 2 + j, 0, a[3], a[4]); } } p.needsUpdate = n.needsUpdate = true; g.boundingSphere = null; }
      const f = x => { const a = Math.abs(Math.round(x * 10) / 10); return a < .05 ? '0.0' : (x < 0 ? '−' : '') + a.toFixed(a < 100 ? 1 : 0); }, l = (this.zero[0] - this.aL) / TAU, r = (this.zero[1] - this.aR) / TAU; counts([f(l), f((l + r) / 2), f(r)]);
    }
    const H = o.housing.obj; if (LOOK) {      // крышка светлеет, видно масло; индикатор зазора
      this.oilO ||= H.add(pool(LOOK)).children.at(-1); this.gaugeO ||= H.add(gauge(LOOK)).children.at(-1); const n = this.oil > .01 && o.cover.placed ? Math.min(7, Math.floor(this.oil * 7.99)) : -1; this.oilO.children.forEach((m, i) => { m.visible = i === n; }); this.gaugeO.visible = this.gaugeK > .02; this.gaugeO.position.z = (1 - this.gaugeK) * 2.2; this.gaugeO.userData.needle.rotation.z = -clamp(-2.5 + (.5 - this.lash) * 60, -20, 20) / 20 * 2.3;
      const m = LOOK.redLid, a = 1 - .82 * ease(clamp(this.clear, 0, 1)), tr = a < .995; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = a; m.depthWrite = !tr;
    }
    { const g = o.cover.obj.userData.plug, k = ease(clamp(this.plug, 0, 1)), d = Math.sin(k * PI), n = V(...PLUG.d).normalize(); g.position.set(lerp(PLUG.p[0], 78, k) + n.x * d * 40, lerp(PLUG.p[1], -153, k) + n.y * d * 40, lerp(PLUG.p[2], 82, k) + n.z * d * 40).multiplyScalar(K); g.quaternion.setFromUnitVectors(AY, n.lerp(AY, k).normalize()); }      // пробка ждёт на плите стенда
    if (live('motor')) o.motor.obj.position.set(Math.sin(t * 61) * this.groan * .012, Math.sin(t * 47) * this.groan * .012, 0);
    const u = o.duck.obj.userData; if (live('duck')) { const d = ease(this.dizzy), s = Math.sin(this.hop * PI), b = this.running ? this.road * Math.min(1, this.vb[1] / 300) : 0; u.sit.rotation.set(Math.sin(t * 7.3) * .02 * b, 0, this.lean + Math.sin(t * 2.1) * .13 * d); u.sit.position.y = Math.abs(Math.sin(t * 9)) * .025 * b; u.sit.scale.set(1 + s * .1, 1 - s * .2, 1 + s * .1); u.head.rotation.set(Math.sin(t * 5) * .3 * d, this.look + Math.sin(t * 2.6) * .3 * d, Math.cos(t * 5) * .34 * d); u.eyes.forEach((e, i) => { const on = this.dizzy > .4; e.userData.a.visible = !on; e.userData.sp.visible = on; e.userData.sp.rotation.z = t * (i ? 5 : -5); }); }
  }
}

export const diff = {
  id: 'diff', short: 'Differential', name: 'Differential', about: 'Lets one wheel outrun the other', price: 0, rate: 0, still: true, looks, level: LEVEL, make: (id, M) => MAKE[id](M), home: HOME, Sim, xray: ['redHous'], words: { apart: 'The axle will come apart into pieces.', go: 'Drive It', take: 'steel', heavy: 'iron' }, body: { c: at(0, -60, -60), w: 7.6, d: 6, low: 1.75 },
  sounds: 'iron steel ring thin brass barrel mesh tooth pushrod wtick grub lgasket hit tap screw tight twist creak rail drop kswitch dfring dfbolt dfbear dfshaft dfcover dfroll dfice dflock dfoil dfroad dfduck'.split(' '), note: 'Both wheels, one engine',
  controls: [{ label: 'Steer', min: -1, max: 1, step: .05, value: 0, set: (s, x) => s.setSteer(x), get: s => Math.round(s.steer * 20) / 20 }, { label: 'Engine', flip: (s, on) => s.setOn(on), get: s => s.on }, { label: 'Ice', act: s => s.freeze() }, { label: 'Lock', flip: (s, on) => s.setLock(on), get: s => s.want }, { label: 'See inside' }],
};
