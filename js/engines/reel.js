// Безынерционная катушка, а потом рыбалка. Детали и размеры в reel-parts.js, озеро и улов в reel-lake.js. Чертежи: US 4,676,450; US 4,005,832; US 4,279,387.
import * as T from '../../vendor/three.js';
import { inside, click } from '../kit.js';
import { matcap } from '../materials.js';
import { host } from '../host.js';
import * as D from './reel-parts.js';
import { Lake, Line, RAD } from './reel-lake.js';
import { KINDS, weigh } from './reel-catch.js';
import { fish } from './fish.js';
const { PI, TAU, K, V, at, clamp, lerp, smooth, A, RATIO, SLOW, OX, OY, THROW, HEAD0, PIV, ARM, SHUT, OPEN, ROD, CRANK, REST, PP, PS, SCREWS, SEAT, NOSE, HEEL, pinAt, pushed, STOP } = D;

const XX = V(1), ZZ = V(0, 0, 1), end = (a, r) => [-Math.sin(a) * r, -A + Math.cos(a) * r];      // куда смотрит рычаг ручки
const along = p => { const [u, t] = p; return { q: Math.atan2(t, -(u - SEAT)), l: Math.hypot(u - SEAT, t) }; }, S0 = along(pinAt(SHUT)), tipAt = [-PIV - ARM * Math.cos(SHUT), ARM * Math.sin(SHUT)], G0 = end(REST, CRANK);
const LOCAL = { rotor: [0, 0, 0], nut: [0, 0, 0], snap: [-SEAT, 0, 29], kick: [0, -4.3, 0], lid: [0, 0, 0], arm: [-PIV, 0, 0], roller: [-PIV, 0, 0], bail: [-PIV, 0, 0] };      // что едет вместе с ротором
export const HOME = { ...Object.fromEntries('frame bearing plate pinion ratchet spindle spool washers knob'.split(' ').map(k => [k, [0, 0, 0]])), ...Object.fromEntries(Object.entries(LOCAL).map(([k, p]) => [k, at(...p)])), pawl: at(-39.7, ...PP), osc: at(OX, OY, 0), slider: at(OX, 0, 0), gear: at(0, -A, 0), cover: [0, 0, 0], handle: at(0, -A, 0), cap: at(0, -A, 0), grip: at(...G0, 0), rod: at(0, ROD, 0), lure: at(-D.RING.u, 21.5, 0) };
const MAKE = { ...D.MAKE, spool: M => { const o = inside(D.MAKE.spool(M)); return o; } };

/* ---------- сборка ---------- */
const v = (az, el, r, x, y, z, h) => ({ az, el, r, h, t: at(x, y, z) }), nose = v(66, 14, 3.1, -35, 15, 0), open = v(166, 14, 4.6, 2, -6, 0), side = v(14, 16, 3.6, -52, 10, 26), face = v(62, 12, 4.4, -70, 0, 0);
const slim = (x, y, z, d, s = .9, len = .5, o) => ({ p: at(x, y, z), d, look: 'slim', s, len, ...o }), F = [-1, 0, 0], BACK = [0, 0, -1], OUT = [0, 0, 1];
const show = (o, k, w) => { o.userData[w].visible = k > .01; o.userData[w].position.z = -1.2 * (1 - k); };
const knot = (o, k) => { const n = o.userData.knot; n.scale.set(lerp(2.6, 1, k), lerp(1.35, .8, k), lerp(2.6, 1, k)); };
const seat = click([-.55, 0, 0], { points: [{ p: at(-88, 0, 0), d: F }], task: 'Push it until it clicks', tip: 'The spool never spins with the rotor', snd: 'rlspool', time: .3, view: face });
const PLAY = v(-38, 26, 9.5, -11, 50, 8.5, 1.4);
const LEVEL = {
  overview: v(-30, 13, 9.4, -22, 6, 10, 1), title: v(-30, 13, 10.6, -17, 27, 10, 1), play: PLAY, idle: 'Go fishing', driver: 'driver',
  trays: [['plate', 'frame', 'bearing'], ['ratchet', 'pinion', 'pawl'], ['nut', 'rotor'], ['slider', 'gear', 'osc', 'spindle'], ['lid', 'cover', 'kick', 'snap'], ['bail', 'arm', 'roller'], ['washers', 'spool', 'knob'], ['cap', 'handle', 'grip'], ['lure', 'rod']],
  order: ['frame', 'bearing', 'plate', 'pinion', 'ratchet', 'pawl', 'rotor', 'nut', 'osc', 'slider', 'spindle', 'gear', 'cover', 'kick', 'snap', 'lid', 'arm', 'roller', 'bail', 'spool', 'washers', 'knob', 'handle', 'cap', 'grip', 'rod', 'lure'],
  parts: {
    frame: { name: 'Body', task: 'Place the body', tip: 'Drag it onto the blue outline', first: 'body', snd: 'cshell', take: 'iron', heavy: true, needs: [], ins: [0, -2.6, 0], show: [.15, -.5, 0], view: v(-28, 12, 6.4, 2, 8, 0) },
    bearing: { name: 'Ball bearing', task: 'Fit the ball bearing', tip: 'Everything that spins will ride on it', first: 'ball bearing', snd: 'rail', needs: ['frame'], ins: [-2.4, 0, 0], show: [.1, .6, 0], view: nose, tap: { d: F, travel: .5, points: [[0, 10], [0, -10]].map(([y, z]) => at(-37.9, z, y)), snd: 'tap', size: .34, task: 'Tap it into its seat' } },
    plate: { name: 'Retainer ring', task: 'Cover the bearing', tip: 'It keeps the bearing from walking out', first: 'retainer ring', snd: 'thin', needs: ['bearing'], ins: [-2.4, 0, 0], show: [.1, .6, 0], view: nose, bolts: PS.map(([y, z]) => slim(-39.2, y, z, F)) },
    pinion: { name: 'Pinion', task: 'Slide the pinion through', tip: 'It is hollow: a shaft will run inside', first: 'pinion', snd: 'rodcap', take: 'brass', needs: ['plate'], ins: [3.1, 0, 0], via: [[3.1, 0, -4.4], [3.1, 0, 0]], slow: 1, show: [.3, .4, 0], view: v(152, 16, 4.6, -10, 0, 0) },
    ratchet: { name: 'Ratchet', task: 'Put on the ratchet', tip: 'Flat sides in the hole and on the shaft', first: 'ratchet', snd: 'rail', needs: ['pinion'], ins: [-2.2, 0, 0], show: [.1, .6, 0], view: nose, rock: { axis: [1, 0, 0], d: F, a: .32, travel: .62, n: 4, tick: 'rail', snd: 'mesh', task: 'Wiggle it onto the flats' } },
    pawl: { name: 'Pawl', task: 'Hook on the pawl', tip: 'A small catch with a hair spring', first: 'pawl', snd: 'rail', needs: ['ratchet'], ins: [-1.8, 0, 0], show: [.1, .6, 0], view: v(66, 14, 2.2, -38, 4, 3), bolts: [slim(-42.5, ...PP, F, .9, .5)], turn: { var: 'spin', hub: at(-41, 0, 0), dial: at(-44, 0, 0), r: 1.5, axis: F, dir: 1, turns: 1, clicks: 12, tick: 'tooth', end: 'mesh', task: 'Turn it and listen', tip: 'It clicks one way and locks the other', view: v(66, 14, 3, -38, 14, 0) } },
    rotor: { name: 'Rotor', task: 'Put on the rotor', first: 'rotor', snd: 'cap', heavy: true, needs: ['pawl'], ins: [-3, 0, 0], show: [.2, .5, 0], view: v(58, 14, 4.8, -46, 0, 0), align: { marks: [['pinion', at(-54.3, 0, 2.75)], ['rotor', at(-47.95, 0, 6.6)]], off: 1.15, key: 'rotorOff', hub: at(-50, 0, 0), axis: F, lift: .5, dir: F, reach: 3.2, guide: [0, 0, 1.7], win: .08, tick: 'tooth', snd: 'mesh', task: 'Line up the flats', tip: 'Dot to dot, then it drops on', view: v(70, 10, 3.2, -46, 0, 0) } },
    nut: { name: 'Rotor nut', task: 'Fit the rotor nut', tip: 'On most reels it has a left-hand thread', first: 'rotor nut', snd: 'rail', needs: ['rotor'], ins: [-2.4, 0, 0], show: [.1, .6, 0], view: v(66, 12, 3.2, -46, 15, 0), twist: { d: F, travel: .58, turns: 4, time: 1.6, task: 'Spin on the nut' } },
    osc: { name: 'Stroke gear', task: 'Set the gear on its post', tip: 'Its pin will push the spool in and out', first: 'stroke gear', snd: 'brass', take: 'brass', needs: ['nut'], ins: [0, 0, -2.4], show: [.2, .5, 0], view: open, fit: o => show(o, 0, 'clip'), fitted: o => show(o, 1, 'clip'), press: { points: [{ p: at(OX, OY, 6), d: BACK }], task: 'Push on the clip', tip: 'It keeps the gear on the post', snd: 'cbtn', time: .3, move: (o, k) => { o.userData.clip.visible = true; o.userData.clip.position.z = -.9 * (1 - k[0]); }, view: v(166, 14, 3.3, 10, 6, 0) } },
    slider: { name: 'Slider', task: 'Hang the slider on the rail', tip: 'The slot catches the pin of the gear', first: 'slider', snd: 'iron', needs: ['osc'], ins: [0, 0, -2.4], show: [.3, .5, 0], view: v(160, 16, 3.8, 10, 8, 0) },
    spindle: { name: 'Main shaft', task: 'Run the shaft through it all', tip: 'Nut, rotor, bearing, pinion, slider', first: 'main shaft', snd: 'pushrod', needs: ['slider'], ins: [-7.6, 0, 0], rail: 7.6, slow: 1, detents: { at: [.34, .62], snd: 'rail' }, show: [.3, .3, 0], view: v(140, 14, 7, -34, 0, 0), fit: o => show(o, 0, 'clip'), fitted: o => show(o, 1, 'clip'), press: { points: [{ p: at(OX, 0, -2.9), d: BACK }], task: 'Push in the clip', tip: 'Now the shaft moves with the slider', snd: 'cbtn', time: .3, move: (o, k) => { o.userData.clip.visible = true; o.userData.clip.position.z = -.9 * (1 - k[0]); }, view: v(164, 16, 3.3, 8, 12, 0) } },
    gear: { name: 'Drive gear', task: 'Lower in the drive gear', tip: '47 teeth here, 9 on the pinion', first: 'drive gear', snd: 'rlgear', heavy: true, needs: ['spindle'], ins: [0, 0, -3.6], rail: 3.6, show: [.3, .5, 0], view: open, fitted: o => o.userData.fat.scale.setScalar(1), rock: { axis: [0, 0, 1], d: BACK, a: .16, travel: .9, n: 5, tick: 'rail', snd: 'mesh', task: 'Turn it until the teeth meet' }, press: { points: [[-19, 8], [17, 7], [2, -20]].map(([x, y]) => ({ p: at(x, y - A, -7.7), d: BACK })), task: 'Dab grease on the teeth', tip: 'A little is plenty', snd: 'drop', time: .35, move: (o, k) => { const s = k[0] + k[1] + k[2]; o.userData.fat.scale.setScalar(s > .02 ? .55 + .15 * s : .001); } } },
    cover: { name: 'Side cover', task: 'Close the side cover', first: 'side cover', snd: 'cap', needs: ['gear'], ins: [0, 0, -2.8], show: [.2, .5, 0], view: open, bolts: SCREWS.map(([x, y]) => slim(x, y, -16.6, BACK, 1, .9)) },
    kick: { name: 'Trip lever', task: 'Lay in the trip lever', tip: 'The body will kick it to shut the bail', first: 'trip lever', snd: 'thin', needs: ['cover'], ins: [0, 0, 2], show: [.5, .3, 0], view: side },
    snap: { name: 'Bail spring', task: 'Lay in the bail spring', tip: 'It holds the bail open, or holds it shut', first: 'bail spring', snd: 'rail', needs: ['kick'], rot: [0, 0, S0.q], ins: [0, 0, 2], show: [.5, .3, 0], view: side },
    lid: { name: 'Arm cover', task: 'Cover the channel', first: 'arm cover', snd: 'thin', needs: ['snap'], ins: [0, 0, 2.2], show: [.5, .3, 0], view: side, bolts: [slim(-38.6, 0, 31.9, OUT, .9, .4)] },
    arm: { name: 'Bail arm', task: 'Fit the bail arm', tip: 'Its peg goes into the eye of the spring', first: 'bail arm', snd: 'cap', needs: ['lid'], rot: [0, 0, -SHUT], ins: [0, 0, 2.4], show: [.5, .3, 0], view: side, bolts: [slim(-PIV, 0, 34.6, OUT, 1.6, .5)] },
    roller: { name: 'Line roller', task: 'Slip on the line roller', tip: 'The line turns the corner here, so it spins', first: 'line roller', snd: 'rail', take: 'brass', needs: ['arm'], rot: [0, 0, -SHUT], ins: [-1.6, 0, 0], via: [[-1.8, 0, -.75], [0, 0, -.75]], show: [.4, .3, 0], view: v(38, -4, 2.8, -68, 8, 28) },
    bail: { name: 'Bail wire', task: 'Fit the bail wire', tip: 'It will sweep the line onto the roller', first: 'bail wire', snd: 'cslide', needs: ['roller'], rot: [0, 0, -SHUT], ins: [-2.6, 0, 0], show: [.3, .3, 0], view: v(52, 14, 4.8, -68, 6, 0), bolts: [slim(...tipAt, 35.6, OUT, 1, .7, { view: v(20, 12, 2.6, -70, 6, 30) }), slim(-PIV, 0, -34.6, BACK, 1.6, .5, { view: v(158, 12, 2.8, -64, 0, -30) })],
      turn: { var: 'flip', free: true, hub: at(-PIV, 0, 34), dial: at(-PIV, 0, 37), r: 3.4, reach: 4.6, axis: OUT, dir: 1, turns: .36, clicks: 9, tick: 'rail', end: 'rlbail', task: 'Swing the bail open', tip: 'Past the middle the spring takes over', view: v(12, 12, 4.8, -68, 0, 10) } },
    spool: { name: 'Spool', task: 'Put on the spool', first: 'spool', snd: 'rail', heavy: true, needs: ['bail'], ins: [-3.4, 0, 0], rail: 3.4, show: [.3, .4, 0], view: v(50, 14, 5, -72, 0, 0), ...seat },
    washers: { name: 'Drag washers', task: 'Stack the drag washers', tip: 'Felt, steel, felt: a brake for the line', first: 'drag washers', snd: 'thin', needs: ['spool'], ins: [-1.6, 0, 0], show: [.5, .6, 0], view: v(58, 12, 3.4, -80, 0, 0), each: o => o.children.map((c, i) => ({ o: c, d: F, len: 1.8 + i * .5 })) },
    knob: { name: 'Drag knob', task: 'Fit the drag knob', tip: 'Tighter knob, harder pull on the line', first: 'drag knob', snd: 'rail', needs: ['washers'], ins: [-2.4, 0, 0], show: [.3, .6, 0], view: v(58, 12, 3.4, -84, 0, 0), twist: { d: F, travel: .6, turns: 4, time: 1.6, task: 'Screw on the drag knob' } },
    handle: { name: 'Handle', task: 'Push the handle in', tip: 'Its square shaft goes through the gear', first: 'handle', snd: 'pushrod', heavy: true, needs: ['knob'], rot: [0, 0, REST], ins: [0, 0, 4.4], rail: 4.4, slow: 1, show: [.3, .5, 0], view: v(-34, 14, 6.6, -6, -12, 24) },
    cap: { name: 'Handle cap', task: 'Fit the cap on the far side', first: 'handle cap', snd: 'rail', needs: ['handle'], ins: [0, 0, -2.2], show: [.4, .6, 0], view: v(158, 14, 3.7, 0, 6, -20), twist: { d: BACK, travel: .5, turns: 4, time: 1.5, task: 'Screw on the cap' } },
    grip: { name: 'Knob', task: 'Slide on the walnut knob', first: 'walnut knob', snd: 'wood', take: 'wood', needs: ['cap'], ins: [0, 0, 3.6], rail: 3.6, show: [.3, .5, 0], view: v(-28, 14, 5.4, 8, -14, 50), bolts: [slim(...G0, 76.2, OUT, 1.2, .5)],
      turn: { hub: at(0, -A, 40), dial: at(0, -A, 50), r: 4.6, reach: 7, axis: OUT, dir: 1, turns: 2, hum: 'rlcrank', end: 'mesh', task: 'Crank it twice', tip: 'Watch the bail: the body trips it shut', view: v(-26, 14, 8.2, -22, -4, 10) } },
    rod: { name: 'Rod handle', task: 'Set the reel on the rod', tip: 'Back of the foot under the hood first', first: 'rod', snd: 'woodbase', take: 'wood', heavy: true, needs: ['grip'], fit: o => { o.userData.open = true; }, fitted: o => { o.userData.open = false; }, ins: [.8, 3.4, 0], via: [[.8, 3.4, 0, 0, 0, -.12], [.8, .5, 0, 0, 0, -.12], [0, .08, 0, 0, 0, -.1]], pivot: at(26, ROD - 9, 0), show: [.1, .4, 0], view: v(-22, 10, 9.6, -20, 24, 0),
      turn: { var: 'hood', hub: at(-46, ROD, 0), dial: at(-50, ROD, 0), r: 2.2, axis: F, dir: -1, turns: 2, clicks: 16, tick: 'wtick', end: 'tight', task: 'Screw the hood down', tip: 'It clamps the foot to the rod', view: v(48, 10, 3.8, -40, ROD - 4, 0) } },
    lure: { name: 'Float and hook', task: 'Tie on the float', first: 'float', snd: 'rail', take: 'wood', needs: ['rod'], ins: [-2, 0, 0], show: [.1, .5, 0], view: v(24, 8, 4.8, -94, 30, 0), fit: o => knot(o, 0), fitted: o => knot(o, 1),
      press: { points: [{ p: at(-D.RING.u, 43.2, 0), d: [0, -1, 0] }], task: 'Pull the knot tight', tip: 'Wet it first, then pull it down', snd: 'tight', time: .9, move: (o, k) => knot(o, k[0]), view: v(24, 6, 2.1, -100, 38, 0) } },
  },
  won: ['Nice cast!', 'Now wait for the float to dip'], wonTitle: 'It fishes!',
  start: { touch: true, task: 'Open the bail', tip: 'Tap the wire, then swipe up to cast', hub: at(-PIV, 0, 0), r: 4, view: PLAY },
};

/* ---------- механизм и рыбалка ---------- */
const qa = new T.Quaternion(), qb = new T.Quaternion(), YAW = 38 * PI / 180, POND = V(-22.6, -3.2, -28), YY = V(0, 1, 0), spin = o => 2 * Math.atan2(o.quaternion.x, o.quaternion.w), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a), ease = (k, dt) => 1 - Math.exp(-dt * k);
const toE = (x, y, z, o = V()) => o.set(x, y, z).applyAxisAngle(YY, YAW).add(POND), TIP = V(...at(-D.RING.u, D.RING.y - 5, 0)), HUNG = V(...HOME.lure), SAVE = 'desk-reel-catch', PER = .75;      // метров лески за оборот ручки: длина витка на шпуле × 5,2
const SHOW = { az: -38, el: 9, r: 7.6, h: 1.12 }, SIDE = V(-7.7, 0, -6.3), high = k => 13.2 + k.len, INNER = 'bearing plate pinion ratchet pawl osc slider gear'.split(' '), DROPS = 36, Q = V(), Q2 = V(), QA = V(), QB = V();
class Sim {
  constructor(parts, bus) { this.p = parts; this.b = bus; this.kinds = {}; this.drag = 45; this.reset(); }
  reset() { this.quiet(); Object.assign(this, { th: 0, w: 0, spin: 0, rotorOff: 0, flip: 0, hood: 0, q: SHUT, qv: 0, open: false, clock: 0, ready: false, running: false, title: false, flash: 0, s: 'idle', t: 0, turn: 0, back: 0, auto: 0, held: false, out: 0, cast: 10, aimAt: [0, 0], slip: 0, slipV: 0, T: 0, kg: 0, kind: null, bite: 0, near: 0, nib: 0, dip: 0, dv: 0, run1: 0, rest: 2, stam: 1, strain: 0, msg: null, up: 0, album: -1, loop: 0, slack: 0, wet: 0, empty: 0 }); if (this.lake) this.lake.o.visible = false; if (this.far) this.far.mesh.visible = this.near1.mesh.visible = false; this.thread = 0; this.drops?.list.forEach(d => { d.life = 0; }); this.hide(); }
  quiet() { for (const n of ['rlcrank', 'rlclick', 'rldrag', 'rlwater', 'fsong1', 'fservo']) this.b.loop(n, 0); }
  stop() { this.quiet(); Object.assign(this, { w: 0, title: false, running: false, s: 'idle', up: 0, out: 0 }); this.hide(); }
  run() { this.quiet(); this.hide(); Object.assign(this, { ready: true, running: true, title: true, s: 'idle', q: SHUT, open: false, flip: 0, out: 0 }); }
  enter() { this.title = false; this.running = true; const k = host.get(SAVE); if (k && typeof k === 'object') for (const q of KINDS) if (+k[q.id] > 0) this.kinds[q.id] = +k[q.id]; }
  say(t, left = 4) { this.msg = { t, left }; }
  get count() { return KINDS.filter(k => this.kinds[k.id]).length; }
  get rot() { return -(RATIO * this.th + this.spin); }
  hand(d, t) { if (t?.var === 'spin') { this.spin += d; return d; } if (t?.var === 'hood') { this.hood += Math.abs(d); return d; } if (t?.var === 'flip') { this.flip += d; this.q = Math.max(OPEN, SHUT - Math.abs(this.flip)); if (this.q < SHUT - .9 * (SHUT - OPEN)) this.open = true; return d; } this.th += d; this.trip(); return d; }
  // пятка рычага идёт по упору корпуса: он поднимается и проталкивает дужку за мёртвую точку
  trip() {
    if (!this.open) return; const a = Math.atan2(25.5, -4.3) + this.rot, lift = STOP(((a % TAU) + TAU) % TAU), e = HEEL - lift; if (pushed(OPEN) <= e) return;
    this.q = Math.max(this.q, OPEN + .3 * smooth(0, 1, 1 - e / 2.6)); if (lift > 33.4) { this.open = false; this.flip = 0; this.qv = 0; this.b.sound('rlbail', .8, 1.35); this.b.buzz(14); }
  }

  /* ---- действия ---- */
  bail() { if (this.open || this.s !== 'idle') return; this.open = true; this.flip = 0; this.s = 'open'; this.t = 0; this.b.sound('rlbail', .8, 1.05); this.b.buzz(12); }
  throw(p = .55, side = 0) {
    if (this.s !== 'open') return; Object.assign(this, { s: 'fly', t: 0, len: 1.05 + .3 * p, cast: 8 + 9 * p, aimAt: [clamp(side, -1, 1) * 5 + rnd(-.8, .8), lerp(4, -6, p)], from: this.p.lure.obj.position.clone(), plop: false, kind: null, empty: 0, near: 0, bite: 0, dip: 0, run1: 0, slack: 1 }); this.b.sound('rlcast', .65); this.b.buzz(16);
  }
  next() { if (this.s === 'idle') this.bail(); else if (this.s === 'open') this.throw(rnd(.4, .8), rnd(-.5, .5)); else if (this.s === 'show') this.free(); }
  kick() { if (this.ready && (this.s === 'idle' || this.s === 'open' && this.t > .4)) this.next(); }
  progress() { return this.s === 'idle' ? 0 : this.s === 'open' ? .5 : 1; }
  aim() { return this.s === 'idle' ? at(-74, 6, 22) : at(-D.RING.u, 30, 0); }
  pick() {
    const n = this.count, l = KINDS.map(k => k.odds * (this.kinds[k.id] ? 1 : 1.9) * (k.id === this.last ? .25 : 1) * (k.sings && n < 3 ? 0 : 1)); let r = Math.random() * l.reduce((a, b) => a + b, 0), i = 0; while ((r -= l[i]) > 0 && i < l.length - 1) i++;
    this.kind = this.wish ? KINDS.find(k => k.id === this.wish) : n ? KINDS[i] : KINDS[0]; const k = Math.random(); this.kg = lerp(...this.kind.kg, k * k); this.last = this.kind.id; this.shadow = { a: rnd(0, TAU), d: 9, size: this.kind.id === 'pike' ? 1.5 : .8 + .25 * k };
  }
  lose(t, snap) { if (snap) { this.b.sound('rlsnap', .7); this.b.buzz([30, 40, 30]); } this.b.loop('rldrag', 0); this.kind = null; this.near = 0; this.say(t, 5); this.s = 'back'; this.t = 0; this.from = this.p.lure.obj.position.clone(); this.slipV = 0; this.out = 0; }
  land() {
    const k = this.kind, fresh = !this.kinds[k.id]; this.kinds[k.id] = Math.max(this.kinds[k.id] || 0, this.kg); host.set(SAVE, this.kinds); this.fresh = fresh; this.s = 'show'; this.t = 0; this.up = 0; this.b.loop('rldrag', 0); this.b.sound('rlsplash', .75); this.b.sound('rldrip', .55, 1, .35); this.b.buzz([20, 40, 30]); this.splash(this.fx, this.fz, 16, 5.5); this.lake.ripple(this.fx, this.fz, 1.6); this.put(k); this.camera(k);
  }
  // вид подменяем, а не передаём: чужой вид ядро на широком экране подвинуло бы к самой катушке
  camera(k) { LEVEL.play = { ...SHOW, r: 7 + .12 * k.len, t: [SIDE.x, high(k) - k.len * .5 - 1.2, SIDE.z] }; this.b.look(true); }
  put(k) { this.hide(); const c = (this.made ||= {})[k.id] ||= k.make(this.M); if (!c.userData.on) { c.traverse(m => { m.userData.noBox = m.userData.noGhost = true; }); c.userData.on = true; } this.root.add(c); c.visible = true; this.c = c; if (k.sings) this.sing(c); }
  hide() { LEVEL.play = PLAY; if (this.c) { this.c.removeFromParent(); this.c = null; } if (this.voice) { this.voice.quit(); this.b.loop('fsong1', 0); this.b.loop('fservo', 0); this.voice = null; } }
  sing(c) { const b = this.b, s = this.voice = new fish.Sim(c.userData.parts, { sound: (n, v, r, a) => b.sound(n, v * .8, r, a), loop: (n, v, r, o) => b.loop(n, v, r, o), smoke() {}, shake() {}, buzz() {}, started() {}, look() {} }); s.ready = s.running = true; this.sung = 0; }
  free() { const k = this.kind; this.hide(); this.b.look(true); this.s = 'back'; this.t = 0; this.from = this.p.lure.obj.position.clone(); if (this.album < 0) { this.b.sound('rlsplash', .5, 1.1, .12); this.splash(0, 7, 10, 4); this.lake.ripple(0, 7, 1.4); if (k) this.say(this.count >= KINDS.length ? 'You have seen all ten kinds' : k.tail ? 'Back it goes. Cast again' : 'Back to the bottom. Cast again', 4); } this.album = -1; this.kind = null; this.kg = 0; this.out = 0; }
  // уже пойманные виды по очереди
  book() {
    if (!['idle', 'open', 'show'].includes(this.s) || this.s === 'show' && this.album < 0) return this.say(this.s === 'show' ? 'Tap it to let it go first' : 'Bring this one in first', 3); const l = KINDS.filter(k => this.kinds[k.id]); if (!l.length) return this.say('Nothing yet. Cast first', 3);
    if (this.album + 1 >= l.length) { this.album = 0; if (this.s === 'show') return this.free(); } else this.album++; const k = this.kind = l[Math.max(0, this.album)]; this.open = false; this.kg = this.kinds[k.id]; this.fresh = false; this.s = 'show'; this.t = .9; this.up = 1; this.put(k); this.camera(k); this.b.sound('rail', .4);
  }
  splash(x, z, n, v) { for (const d of this.drops.list) if (d.life <= 0 && n-- > 0) { const a = rnd(0, TAU), s = rnd(.2, 1) * v * .35; d.p.set(x + Math.cos(a) * .4, .1, z + Math.sin(a) * .4); d.v.set(Math.cos(a) * s, rnd(.5, 1) * v, Math.sin(a) * s); d.r = rnd(.07, .17); d.life = 2; } }

  /* ---- палец и клавиши ---- */
  touch(x, y, h) {
    if (!this.ready || this.title) return null; const me = this, P = 6.2, angle = (X, Y) => { const r = h.ray(X, Y), k = (P - r.origin.z) / r.direction.z, px = r.origin.x + r.direction.x * k, py = r.origin.y + r.direction.y * k + A * K; return [Math.atan2(py, px), Math.hypot(px, py), px, py]; };
    if (this.s === 'show') return { orbit: true, move() {}, up(m) { if (!m && me.t > 1) me.free(); } };
    const [a0, r0, px, py] = angle(x, y), g = end(REST + this.th, CRANK), knob = Math.hypot(px - g[0] * K, py - g[1] * K - A * K) < 1.9, q = h.px(V(-7, 0, 0)), spool = Math.hypot(q.x - x, q.y - y) < 5.2 * h.ppu, t0 = this.clock;
    if (this.s === 'open' && !knob) { let ly = y, lt = 0, v = 0; return { move(X, Y) { const dt = Math.max(.008, me.clock - lt); if (lt) v = lerp(v, (ly - Y) / dt, .5); ly = Y; lt = me.clock; if (y - Y > 90 && me.s === 'open') me.throw(clamp(.25 + v / 2600, .25, 1), (X - x) / 160); }, up(m) { if (me.s !== 'open') return; if (!m) me.throw(.5, 0); else if (y - ly > 34) me.throw(.35, 0); } }; }
    if (r0 > 8.2 && !spool) return null; let a = a0, turned = 0; this.held = true;
    return { move(X, Y) { const [n] = angle(X, Y), d = wrap(n - a); a = n; if (Math.abs(d) > 1.6) return; turned += Math.abs(d); if (d > 0) { me.turn += d; me.back = 0; } else if ((me.back -= d) > .9) { me.back = 0; me.b.sound('tooth', .6); me.b.buzz(12); me.say('The pawl holds. Crank the other way', 3); } }, up(m) { me.held = false; if (!m && me.s === 'idle') me.bail(); } };
  }
  key(k, down, rep) { if (k === ' ') { this.auto = down ? 8.5 : 0; return true; } if (k === 'ArrowUp' || k === 'Enter') { if (down && !rep) this.next(); return true; } return false; }
  teach() { this.say({ idle: 'Tap the bail wire, it flips open', open: 'Swipe up, the faster the farther', wait: 'Watch the float. Crank when it goes under', fight: 'Crank when it rests, wait when it runs', show: 'Tap to let it go' }[this.s] || 'Watch the line', 4); }
  read() { return [['Line', `${Math.round(this.out)} m`], ['Weight', this.s === 'show' ? weigh(this.kg) : this.s === 'fight' ? '?' : '–'], ['Kinds', `${this.count} of ${KINDS.length}`]]; }
  lesson() {
    const s = this.s, D = this.limit; if (this.msg) return this.msg.t; if (s === 'show') return this.album >= 0 ? `${this.kind.name}, best ${weigh(this.kg)}` : `${this.fresh ? 'New: ' : ''}${this.fresh ? this.kind.a : this.kind.name}, ${weigh(this.kg)}. Tap to let it go`; if (s === 'idle') return 'Tap the bail to open it'; if (s === 'open') return 'Swipe up to cast'; if (s === 'fly') return 'The spool stands still, the line peels off'; if (s === 'back') return ' ';
    if (s === 'wait') return this.bite > 0 ? 'It bit. Crank now' : this.empty > 1 ? 'Crank it in, then cast again' : this.near > .45 ? 'Something is down there' : 'Wait for the float to dip';
    if (this.strain > .12) return 'Too tight. Ease the drag'; if (D < .42 && this.slipV > .2) return 'Too loose. Tighten the drag'; if (!this.kind.pull) return 'Heavy, but it does not fight'; return this.slipV > .25 ? 'It runs. Let the drag sing' : 'Now crank it in';
  }
  get limit() { return lerp(.22, 1.3, this.drag / 100); }

  /* ---- время ---- */
  step(dt) {
    const b = this.b; this.clock += dt; this.t += dt; if (this.msg && (this.msg.left -= dt) < 0) this.msg = null;
    if (!this.open && this.q < SHUT && !this.flip) { this.qv += 170 * dt; this.q = Math.min(SHUT, this.q + this.qv * dt); if (this.q === SHUT) this.qv = 0; }
    if (this.open && !this.flip && this.s === 'open' && this.t < .5) this.q = lerp(SHUT, OPEN, smooth(0, .3, this.t));
    if (!this.ready) return; if (this.title) { this.w = 2.6; this.th += this.w * dt; return; } this.world();
    // ручка: палец накопил угол, механизм догоняет
    const want = this.auto || Math.min(15, this.turn * 22); this.w += (want - this.w) * ease(this.auto ? 9 : 40, dt); let d = Math.max(0, this.w * dt); if (!this.auto) { d = Math.min(d, this.turn); this.turn -= d; } if (d < 1e-5) d = 0; this.th += d; if (d) { this.trip(); if (this.open && this.s === 'open') { if (this.q > OPEN + .4 || !this.open) this.s = 'idle'; } } if (this.s === 'open' && !this.open) this.s = 'idle';
    const v = d / dt, reel = this.open ? 0 : v / TAU * PER; this.vis = lerp(this.vis || 0, v, ease(14, dt)); b.loop('rlcrank', clamp(this.vis * .05, 0, .5), clamp(.65 + this.vis * .055, .65, 1.25)); b.loop('rlclick', this.vis > .15 ? .34 * (1 - smooth(2, 5, this.vis)) : 0, clamp(this.vis * .5, .35, 1.2)); b.loop('rlwater', .3 * this.rise(dt), 1);
    this.lake.step(dt); this.fall(dt); let slip = 0;
    if (this.s === 'fly') this.fly(); else if (this.s === 'wait') this.wait(dt, reel, v); else if (this.s === 'fight') slip = this.fight(dt, reel, v); else if (this.s === 'show') this.shown(dt); else if (this.s === 'back' && this.t > .7) { this.s = this.open ? 'open' : 'idle'; if (this.open) this.t = 9; }
    this.slipV += (slip - this.slipV) * ease(12, dt); this.slip += this.slipV / PER * RATIO * TAU * .16 * dt; b.loop('rldrag', this.slipV > .08 ? clamp(.2 + this.slipV * .3, 0, .5) : 0, clamp(.75 + this.slipV * .25, .8, 1.25)); this.slack += ((this.s === 'wait' && this.open ? 1 : 0) - this.slack) * ease(5, dt);
    this.dv += ((this.dipTo || 0) - this.dip) * 160 * dt - this.dv * 11 * dt; this.dip += this.dv * dt;
  }
  rise(dt) { this.wet = Math.min(1, this.wet + dt / 1.5); return this.wet; }
  fly() { const k = this.t / this.len; if (!this.plop && this.t > this.len - .076) { this.plop = true; this.b.sound('rlplop', .8); } if (k < 1) { this.out = this.cast * smooth(0, 1, k); return; } this.s = 'wait'; this.t = 0; this.out = this.cast; [this.fx, this.fz] = this.aimAt; this.lake.ripple(this.fx, this.fz, 1.3); this.splash(this.fx, this.fz, 9, 3.6); this.b.buzz(18); this.dv = -5; this.nib = this.count ? rnd(3.2, 6.5) : 3.4; this.pick(); if (!this.running) { this.running = true; this.b.started(); } }
  spot() { const k = clamp((this.out - 1.2) / (this.cast - 1.2), 0, 1.6); this.fx = lerp(this.aimAt[0] * .25, this.aimAt[0], Math.min(1, k)); this.fz = Math.max(-8.4, lerp(8.6, this.aimAt[1], k)); }
  wait(dt, reel, v) {
    this.dipTo = 0; if (reel) { this.out = Math.max(0, this.out - reel * dt); this.empty += reel * dt; this.spot(); if ((this.wake = (this.wake || 0) - dt) < 0) { this.wake = .45; this.lake.ripple(this.fx, this.fz, .5); } } else this.spot();
    if (this.out <= 1.3) { this.s = 'back'; this.t = 0; this.out = 0; this.kind = null; this.from = this.p.lure.obj.position.clone(); this.say('Nothing this time. Cast again', 4); return; }
    const s = this.shadow; this.nib -= dt; this.near = smooth(3, .3, this.nib); s.d = lerp(.9, 8.5, smooth(.2, 3, this.nib)); s.a += dt * (.35 + .5 * this.near); if (this.nib < .9 && this.nib > 0) { const k = Math.floor(this.nib * 3.3); if (k !== this.tick1 && k < 3) { this.tick1 = k; this.dv = -2.6; this.lake.ripple(this.fx, this.fz, .5); this.b.sound('rldrip', .12, 1.3); this.b.buzz(8); } }
    if (this.nib <= 0 && !this.bite) { this.bite = 3.2; this.b.sound('rlplop', .75, .85); this.b.buzz([25, 40, 25]); this.lake.ripple(this.fx, this.fz, 1.2); }
    if (this.bite > 0) { this.dipTo = -1.9; this.bite -= dt; if (v > .5 && !this.open) return this.hook(); if (this.bite <= 0) { this.bite = 0; this.nib = rnd(4, 7); this.tick1 = -1; this.pick(); this.say('Too slow. Wait for the next one', 3.5); } }
  }
  hook() { Object.assign(this, { s: 'fight', t: 0, bite: 0, stam: 1, strain: 0, rest: .5, run1: 0, msg: null, T: .2 }); this.b.sound('rlsplash', .6); this.b.buzz([20, 30, 20]); this.splash(this.fx, this.fz, 10, 4.5); this.lake.ripple(this.fx, this.fz, 1.4); }
  fight(dt, reel, v) {
    const k = this.kind, D = this.limit; let F = .24 + .03 * Math.sqrt(this.kg); this.dipTo = -1.1;
    if (k.pull) { if (this.run1 > 0) { this.run1 -= dt; if (this.run1 <= 0) this.rest = rnd(1.8, 3); } else if ((this.rest -= dt) <= 0) { this.run1 = rnd(1.1, 2.1); this.b.sound('rlsplash', .5, rnd(.95, 1.15)); this.splash(this.fx, this.fz, 8, 4.2); this.lake.ripple(this.fx, this.fz, 1.2); this.b.buzz(20); } this.stam = Math.max(.25, this.stam - dt * .05 / k.pull * (this.T > .3 ? 1.3 : .5)); F = k.pull * (this.run1 > 0 ? 1.05 : .32) * (.45 + .55 * this.stam) + (this.run1 > 0 ? .06 * Math.sin(this.clock * 17) : 0); }
    this.T += (F + v * .034 - this.T) * ease(7, dt); const over = this.T - D, slip = over > 0 ? Math.min(2.6, over * 6.5) : 0, got = reel * (over > 0 ? Math.max(0, 1 - over * 3.4) : 1); this.out += (slip - got) * dt; this.strain = Math.max(0, this.strain + (Math.min(this.T, D) > .98 ? 1.1 : -.8) * dt); this.b.buzz?.(slip > .3 && Math.floor(this.clock * 9) !== this.bz ? (this.bz = Math.floor(this.clock * 9), 6) : 0);
    this.spot(); const s = this.shadow; s.d = .8 + .35 * Math.sin(this.clock * 2); s.a = PI / 2 + (this.run1 > 0 ? PI : 0) + .8 * Math.sin(this.clock * (this.run1 > 0 ? 5 : 1.6)); this.fx += .5 * this.stam * (k.pull || .1) * Math.sin(this.clock * 1.9) * (this.run1 > 0 ? 1.6 : .5); if ((this.wake = (this.wake || 0) - dt) < 0) { this.wake = this.run1 > 0 ? .3 : .6; this.lake.ripple(this.fx, this.fz, this.run1 > 0 ? .9 : .45); }
    if (this.strain > .75) { this.lose('The line snapped. Ease the drag a little', true); return 0; } if (this.out > this.cast + 14) { this.lose('It ran off. Tighten the drag a little'); return 0; } if (this.out <= 1.3) { this.out = 1.2; this.land(); return 0; } return slip;
  }
  shown(dt) {
    this.dipTo = 0; this.up = Math.min(1, this.up + dt / 1.15); const y = this.kind.sings; if (this.album < 0 && this.t > .5 && this.t < 7 && (this.drip = (this.drip || 0) - dt) < 0) { this.drip = .05 + this.t * .035; const d = this.drops.list.find(q => q.life <= 0); if (d) { d.p.copy(Q2.set(SIDE.x + rnd(-1, 1), this.hang - this.kind.len * rnd(.5, 1), SIDE.z + rnd(-.6, .6)).sub(POND).applyAxisAngle(YY, -YAW)); d.v.set(0, 0, 0); d.r = rnd(.06, .11); d.life = 3; } }
    if (y && this.voice) { const s = this.voice; if (!this.sung && this.t > 1.5) { this.sung = 1; s.play(0); } if (this.sung === 1 && s.sing && s.sing.t > 7.6) { this.sung = 2; s.quit(); s.out = 0; this.say('It only knows the one line today', 4); } s.step(dt); }
  }
  fall(dt) { const l = this.drops, m = l.m; l.list.forEach((d, i) => { if (d.life > 0) { d.life -= dt; d.v.y -= 13 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < 0 && d.v.y < 0) { if (i % 3 === 0 && Math.hypot(d.p.x, d.p.z) < RAD) this.lake.ripple(d.p.x, d.p.z, .3); d.life = 0; } } const r = d.life > 0 ? d.r : 0; m.makeScale(r, r * (1 + Math.min(1.2, Math.abs(d.v.y) * .1)), r).setPosition(d.p.x, d.p.y, d.p.z); l.mesh.setMatrixAt(i, m); }); l.mesh.instanceMatrix.needsUpdate = true; l.mesh.visible = l.list.some(d => d.life > 0); }

  /* ---- положение всего ---- */
  ropes() { if (this.far) return; this.root = this.p.frame.obj.parent; this.far = new Line(CORD.M.rlCord, 40, 5); this.near1 = new Line(CORD.M.rlCord, 128, 5); this.root.add(this.far.mesh, this.near1.mesh); }
  world() {
    this.ropes(); if (this.lake) return; const o = this.p, root = this.root; this.lake = new Lake(); this.lake.o.rotation.y = YAW; root.add(this.lake.o); this.M = CORD.M;
    const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), matcap('ground', { glass: true, color: 0xa9d6df, transparent: true, opacity: .9, depthWrite: false }), DROPS); mesh.frustumCulled = false; mesh.userData.noBox = mesh.userData.noGhost = true; this.lake.o.add(mesh); this.drops = { mesh, m: new T.Matrix4(), list: Array.from({ length: DROPS }, () => ({ p: V(), v: V(), r: .1, life: 0 })) };
  }
  pose(dt = 0) {
    const o = this.p, on = id => o[id].placed && !o[id].loose, r = this.rot, th = this.th, dx = THROW * Math.cos(HEAD0 - th * SLOW), q = this.q, live = this.ready && !this.title; qa.setFromAxisAngle(XX, r);
    if (on('pinion')) o.pinion.obj.rotation.x = r; if (on('ratchet')) o.ratchet.obj.rotation.x = r;
    if (on('pawl')) { const k = (((-r / TAU * 12) % 1) + 1) % 1; o.pawl.obj.rotation.x = .2 * k; }
    if (on('gear')) o.gear.obj.rotation.z = th; if (on('osc')) o.osc.obj.rotation.z = -th * SLOW; if (on('handle')) o.handle.obj.rotation.z = REST + th; if (on('cap')) o.cap.obj.rotation.z = th;
    if (on('grip')) { const [x, y] = end(REST + th, CRANK); o.grip.obj.position.set(...at(x, y, 0)); }
    if (on('slider')) o.slider.obj.position.x = (OX + dx) * K; for (const id of ['spindle', 'spool', 'washers', 'knob']) if (on(id)) o[id].obj.position.x = dx * K;
    const s = along(pinAt(q)), put = (id, x, y, z, a) => { if (!on(id)) return; const b = o[id].obj; b.position.set(x * K, y * K, z * K).applyQuaternion(qa); b.quaternion.copy(qa); if (a) b.quaternion.multiply(qb.setFromAxisAngle(ZZ, a)); };
    if (on('rotor')) o.rotor.obj.rotation.x = r - this.rotorOff; put('nut', 0, 0, 0); put('lid', 0, 0, 0); put('snap', ...LOCAL.snap, s.q); put('kick', pushed(q), -4.3, 0); for (const id of ['arm', 'roller', 'bail']) put(id, -PIV, 0, 0, -q);
    const g = o.snap.obj.userData; g.s.scale.x = (s.l - 2.3) / D.COIL; g.e.position.x = s.l * K;
    const n = o.nut; n.obj.userData.in.rotation.x = n.loose ? -2 * spin(n.obj) : 0;      // левая резьба: ядро крутит по часовой, показываем обратное
    const h = o.rod.obj.userData, k = h.open ? clamp(1 - this.hood / (TAU * 2), 0, 1) : 0; h.hood.position.x = -1.2 * k; h.hood.children[1].rotation.x = -k * TAU * 2;
    const deep = !live || CORD.M.rlShell.opacity < 1 && !(this.s === 'show' && this.up >= 1); for (const id of INNER) o[id].obj.visible = deep || !on(id);      // под закрытым корпусом их не видно
    const sp = o.spool.obj.userData.in; if (sp) sp.rotation.x = live ? this.slip : 0; if (on('knob')) o.knob.obj.rotation.x = live ? -(this.drag / 100) * 5 : 0;
    if (live) { this.world(); this.scene(dx, q); this.thread = 1; return; } if (this.lake) this.lake.o.visible = false; if (this.far) this.far.mesh.visible = this.near1.mesh.visible = false;
    if (o.lure.placed && !o.lure.loose) { this.ropes(); this.thread = this.title ? 1 : Math.min(1, this.thread + dt / .8); this.cord(dx, q, smooth(0, 1, this.thread)); } else this.thread = 0;
  }
  scene(dx, q) {
    const o = this.p, L = this.lake, lure = o.lure.obj, s = this.s, k = smooth(0, 1, this.wet), pack = o.spool.obj.userData.in.userData.pack; L.o.visible = true; L.o.position.copy(POND); L.o.position.y -= 7 * (1 - k) ** 2; L.o.scale.setScalar(.5 + .5 * k); if (pack) { const p = 1 - .012 * Math.min(20, this.out); pack.scale.set(1, p, p); }
    // поплавок
    let p = Q.copy(HUNG), sc = 1, tilt = .05 * Math.sin(this.clock * 1.7);
    if (s === 'fly') { const f = clamp(this.t / this.len, 0, 1), e = toE(this.aimAt[0], 0, this.aimAt[1], Q2); p.copy(this.from).lerp(e, f); p.y += 4 * (6.5 + 2.5 * this.cast / 17) * f * (1 - f); sc = 1 + .3 * f; tilt = -2.2 * Math.sin(f * PI) * (1 - f * .4); }
    else if (s === 'wait' || s === 'fight') { toE(this.fx, .1 + this.dip + .05 * Math.sin(this.clock * 2.2), this.fz, p); sc = 1.3; tilt = .09 * Math.sin(this.clock * 1.9) + (s === 'fight' ? .5 * Math.sin(this.clock * 6) * this.stam : 0); }
    else if (s === 'show') { const u = smooth(0, 1, this.up), ov = Math.sin(this.up * PI) * 1.2; const y1 = high(this.kind); toE(this.fx || 0, -1, this.fz || 8, p).lerp(Q2.copy(SIDE).setY(y1), u); p.y += ov; this.hang = p.y - 2.7; sc = 1.3; tilt = .04 * Math.sin(this.clock * 1.5); }
    else if (s === 'back') { const f = smooth(0, .7, this.t); p.copy(this.from).lerp(HUNG, f); p.y += 3 * f * (1 - f); sc = lerp(1.3, 1, f); }
    if (o.lure.placed && !o.lure.loose) { lure.position.copy(p); lure.scale.setScalar(sc); lure.rotation.set(0, s === 'idle' ? 0 : YAW, tilt); }
    // улов висит под поплавком и поворачивается
    if (this.c) { const u = this.t - 1; this.c.position.copy(p).y -= 1.7 * sc; this.c.rotation.set(0, YAW + (this.kind.sings ? .16 : .85) * Math.sin(this.clock * .9), (this.kind.tail && this.album < 0 ? .16 * Math.sin(this.clock * 13) * Math.exp(-Math.max(0, u) * .7) * (Math.sin(this.clock * 2.3) > -.2 ? 1 : .2) : 0) + .03 * Math.sin(this.clock * 1.5)); if (this.voice) this.voice.pose(0); }
    // тень под водой
    const f = L.u.fish.value, sh = this.shadow, a = (s === 'wait' ? this.near : s === 'fight' ? .75 : 0); if (sh && a > 0) { const b = sh.a; f.set(this.fx - Math.cos(b) * sh.d - .4, this.fz - Math.sin(b) * sh.d, s === 'wait' ? b : b, a); L.u.kind.value.set(sh.size, 1); } else f.w = 0;
    const far = this.far; far.mesh.visible = o.lure.placed && !o.lure.loose && s !== 'idle' && s !== 'open'; if (o.lure.placed && !o.lure.loose) this.cord(dx, q, 1); else this.near1.mesh.visible = false;
    if (far.mesh.visible) { const e = lure.position.clone(), top = 2.1 * sc; e.x -= Math.sin(tilt) * top; e.y += Math.cos(tilt) * top; const sag = s === 'fly' ? 1.2 : s === 'wait' ? lerp(.5, 2.6, this.slack) : s === 'fight' ? .25 + Math.max(0, .5 - this.T) : 0; far.set((u, v) => { v.copy(TIP).lerp(e, u); v.y -= sag * 4 * u * (1 - u); if (s === 'fly') v.x += .35 * Math.sin(u * 11 - this.clock * 16) * (1 - u) * u * 2; }, .045, .062); }
  }
  // леска от шпули через кольцо к поплавку; g — сколько её уже протянуто
  cord(dx, q, g) {
    const near = this.near1, s = this.s, far = this.far.mesh.visible, E = Q.copy(this.p.lure.obj.position); E.y += 2.2; near.mesh.visible = g > .01; const pass = f => (u, v) => { u *= g; if (far) return f(u, v); if (u < .88) f(u / .88, v); else v.copy(TIP).lerp(E, (u - .88) / .12); };
    if (this.open || q < 0) {      // дужка открыта: леска сходит через борт шпули, в полёте петлями
      const act = s === 'fly' ? 1 - smooth(.8, 1, this.t / this.len) : 0, x0 = -7.6 + dx * K, x1 = -8.5 + dx * K, b0 = act ? this.clock * 21 : .5, lo = .55 * this.slack;
      near.set(pass((u, v) => { const k = Math.max(0, (u - .14) / .86), e = Math.min(1, u / .14), b = b0 + (1 - k) * act * 4.2 * TAU, R = e < 1 ? lerp(2.07, 2.42, e) : 2.42 * (1 - k) ** (act ? .8 : 1) * (1 - .1 * Math.sin(k * 9) * act); v.set(e < 1 ? lerp(x0, x1, e) : lerp(x1, TIP.x, k ** .85) - .5 * act * Math.sin(k * PI), TIP.y * smooth(0, 1, k) + Math.cos(b) * R - lo * Math.sin(k * PI), Math.sin(b) * R); }), .04, .04);
    } else {      // через ролик; если прямая задевает шпулю, леска огибает её ровно настолько, насколько надо
      const c = PIV + (ARM + 2.4) * Math.cos(q), y = (ARM + 2.4) * Math.sin(q), R = Q2.set(-c * K, y * K, 3.04).applyQuaternion(qa).clone(), rad = 2.02, f = Math.atan2(R.z, R.y), r0 = Math.hypot(R.y, R.z), b = f + .95, X = dx * K, need = x => x > -8.5 + X ? 2.5 : x > -9.7 + X ? 1.75 : 0;
      const way = (t, m, v) => { const a = f * (1 - smooth(0, 1, t)), r = lerp(r0, TIP.y, t); return v.copy(R).lerp(TIP, t).lerp(QB.set(lerp(R.x, TIP.x, t), Math.cos(a) * r, Math.sin(a) * r), m); }; let m = 0;
      for (; m < 1; m += .1) { let ok = true; for (let i = 1; i < 16 && ok; i++) { way(i / 16, m, QA); ok = Math.hypot(QA.y, QA.z) >= need(QA.x); } if (ok) break; }
      near.set(pass((u, v) => { if (u < .22) { const e = u / .22; v.set(R.x + (1 - e) * .05, lerp(Math.cos(b) * rad, R.y, e), lerp(Math.sin(b) * rad, R.z, e)); } else way((u - .22) / .78, Math.min(1, m), v); }), .04, .04);
    }
  }
}
const CORD = { M: null };      // материалы катушки: нужны леске и улову

export const reel = {
  id: 'reel', short: 'Reel', name: 'Spinning Reel', about: 'One crank, two motions, one fish', price: 0, rate: 0, level: LEVEL, make: (id, M) => { CORD.M = M; return MAKE[id](M); }, home: HOME, Sim, looks: D.looks, words: { apart: 'The reel will come apart into pieces.', go: 'Go Fishing', take: 'thin', heavy: 'iron' }, still: true, xray: ['rlShell'], body: { c: at(-20, 6, 10), w: 8, d: 5, low: 6.5 }, sweep: [0, 9.4, 0, .1],
  sounds: 'cshell iron rail tap thin wtight wscrew rodcap brass mesh tooth cap tight twist cbtn pushrod rlgear drop cslide wood woodbase wtick rlspool rlbail rlcrank rlclick rldrag rlcast rlplop rlsplash rlwater rlsnap rldrip fsong1 fservo fflap'.split(' '), note: 'A fixed-spool reel, patented in England in 1905',
  controls: [{ label: 'Catches', act: s => s.book() }, { label: 'Cut view' }, { label: 'Drag', min: 0, max: 100, step: 1, value: 45, set: (s, v) => { s.drag = v; }, get: s => s.drag }],
};
