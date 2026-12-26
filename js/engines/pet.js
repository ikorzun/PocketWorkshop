// Питомец на экране 32 × 16 точек: жизнь, меню на трёх кнопках и рисунки. Ни сцены, ни браузера здесь нет, поэтому всё проверяется в node.
// Это гайка с глазами и лапками. Дырка с резьбой — её рот. Из яйца выходит шайба, потом маленькая гайка, потом одна из четырёх взрослых: какая, решает уход.
export const W = 32, H = 16, ICONS = ['food', 'light', 'play', 'medicine', 'clean', 'meter', 'scold', 'call'];
export const FORMS = { egg: 'Egg', baby: 'Washer', child: 'Little nut', hex: 'Hex nut', wing: 'Wing nut', square: 'Square nut', cap: 'Golden cap nut' };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), art = s => s.trim().split('\n').map(r => r.trim());

/* ---------- рисунки ---------- */
const EGG = art(`
....####....
..##....##..
.#........#.
.#..##....#.
#...###....#
#....#..##.#
#.......##.#
#..........#
#.##.......#
#.###...#..#
.#.#...##.#.
.#........#.
..##....##..
....####....`), BOWL = art(`
#..#....#..#
##.##..##.##
#.#..##..#.#
.#........#.
.#..##....#.
..##....##..
....####....`), LID = art(`
....####....
..##....##..
.#..##....#.
#...##..#..#
#.#..##..#.#
.#.##..##.#.`);
const CRACK = [[0, 7], [1, 6], [2, 7], [3, 8], [4, 7], [5, 6], [6, 7], [7, 8], [8, 7], [9, 6], [10, 7], [11, 7]];
const BODY = {
  baby: art(`
...####...
.##....##.
.#......#.
#........#
#........#
#........#
.#......#.
.##....##.
...####...`),
  child: art(`
...######...
..#......#..
..#......#..
.#........#.
#..........#
#..........#
.#........#.
..#......#..
..#......#..
...######...`),
  hex: art(`
....########....
...#........#...
...#........#...
..#..........#..
.#............#.
.#............#.
#..............#
.#............#.
.#............#.
..#..........#..
...#........#...
...#........#...
....########....`),
  wing: art(`
...######...
..#......#..
.#........#.
.#........#.
#..........#
#..........#
#..........#
#..........#
#..........#
.#........#.
.##########.`),
  square: art(`
.############.
#............#
#............#
#............#
#............#
#............#
#............#
#............#
#............#
#............#
#............#
.############.`),
  cap: art(`
.....####.....
...##....##...
..#........#..
.#..........#.
.#..........#.
.#..........#.
.#..........#.
.#..........#.
##############
#...#....#...#
#...#....#...#
.############.`),
};
const WING = [art(`
.###..
#...#.
#....#
#....#
.#....
..#...
...##.`), art(`
......
......
.###..
#...##
#.....
#.....
.#####`)];
// где у кого глаза и рот: расстояние между глазами, высота глаза, середина рта
const LOOK = { baby: { e: [3, 6], y: 3, h: 2, m: 6, s: 0 }, child: { e: [3, 8], y: 2, h: 2, m: 6, s: 1 }, hex: { e: [5, 10], y: 3, h: 3, m: 8, s: 2 }, wing: { e: [3, 8], y: 3, h: 2, m: 7, s: 1 }, square: { e: [3, 10], y: 4, h: 2, m: 8, s: 1, brow: 1 }, cap: { e: [4, 9], y: 2, h: 2, m: 5, s: 1 } };
const HEAP = art(`
....#...
...#.#..
..#..##.
.#.#...#
.#...#.#
########`), BOLT = art(`
.######.
.#....#.
.#....#.
.######.
...##...
..####..
...##...
..####..`), DROP = art(`
...#....
..#.#...
..#.#...
.#...#..
#.....#.
#.#...#.
#..##.#.
.#####..`), HEART = art(`
.##.##.
#######
#######
.#####.
..###..
...#...`), HOLLOW = art(`
.##.##.
#..#..#
#.....#
.#...#.
..#.#..
...#...`), CASE = art(`
..###..
#######
#..#..#
#######
#.....#
#######`), CAN = art(`
#.........
.##..###..
...##...#.
...#.....#
...#..#..#
...#.###.#
...#..#..#
...#######`), BROOM = art(`
...#
...#
...#
..##
..##
.###
.###
.###
####
####
####
####`), HAND = art(`
..####...
.#....###
#.......#
#....####
#...##...
.#...#...
..###....`);
// знаки 3 × 5
const FONT = {};
const GLYPH = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11153', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', '?': '71202', '!': '22202', '-': '00700', '.': '00002', ' ': '00000', '>': '42124', '<': '12421' };
for (const c in GLYPH) FONT[c] = [...GLYPH[c]].map(Number);

/* ---------- холст в 512 точек ---------- */
export class Dots {
  constructor() { this.d = new Uint8Array(W * H); }
  clear() { this.d.fill(0); }
  set(x, y, v = 1) { x |= 0; y |= 0; if (x >= 0 && x < W && y >= 0 && y < H) this.d[y * W + x] = v; }
  put(a, x, y, { flip, cut = 0, skew = 0, solid } = {}) { a.forEach((r, j) => { if (j < cut) return; const n = r.length, k = skew ? Math.round(skew * (a.length - 1 - j) / a.length) : 0; let i0 = r.indexOf('#'), i1 = r.lastIndexOf('#'); for (let i = 0; i < n; i++) { const on = r[flip ? n - 1 - i : i] === '#'; if (on) this.set(x + i + k, y + j); else if (solid && i > (flip ? n - 1 - i1 : i0) && i < (flip ? n - 1 - i0 : i1)) this.set(x + i + k, y + j, 0); } }); }
  text(s, x, y, v = 1) { for (const c of String(s)) { (FONT[c] || []).forEach((b, j) => { for (let i = 0; i < 3; i++) if (b >> (2 - i) & 1) this.set(x + i, y + j, v); }); x += 4; } }
  mid(s, y) { this.text(s, Math.round((W - s.length * 4 + 1) / 2), y); }
  box(x, y, w, h, v = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, v); }
}
// Питомец с нужным лицом. x — середина, y — нижний край лап. face: eyes open|shut|happy|sad|wide|left|right, mouth hole|smile|open|flat|sad|chew
export function critter(g, form, x, foot, { step = 0, eyes = 'open', mouth = 'hole', up = 0, flap = 0, rust = 0 } = {}) {
  const b = BODY[form], L = LOOK[form], w = b[0].length, h = b.length, feet = form === 'baby' ? 0 : 2, X = Math.round(x - w / 2), Y = foot - feet - h + 1 - up;
  if (form === 'wing') { const q = WING[flap ? 1 : 0]; g.put(q, X - 5, Y - 3); g.put(q, X + w - 1, Y - 3, { flip: true }); }
  g.put(b, X, Y, { solid: true });
  if (feet) { const a = X + Math.round(w * .22), c = X + w - 1 - Math.round(w * .22), y = Y + h; g.set(a, y); g.set(c, y); if (step !== 1 || up) { g.set(a, y + 1); g.set(a - 1, y + 1); } if (step !== 2 || up) { g.set(c, y + 1); g.set(c + 1, y + 1); } }
  const E = L.e.map(e => X + e), y = Y + L.y, H1 = L.h, dx = eyes === 'left' ? -1 : eyes === 'right' ? 1 : 0;
  E.forEach((e, i) => {
    const s = i ? 1 : -1; if (eyes === 'shut') { g.set(e - (i ? 0 : 1), y + H1 - 1); g.set(e, y + H1 - 1); g.set(e + (i ? 1 : 0), y + H1 - 1); } else if (eyes === 'happy' && form === 'baby') { g.set(e, y); g.set(e + s, y + 1); } else if (eyes === 'happy') { g.set(e, y + H1 - 2); g.set(e - 1, y + H1 - 1); g.set(e + 1, y + H1 - 1); }
    else if (eyes === 'sad') { for (let k = 1; k < H1 + 1; k++) g.set(e, y + k - (H1 > 2 ? 0 : 1)); g.set(e + s, y - 1 + (H1 > 2 ? 1 : 0)); } else if (eyes === 'wide' && form !== 'baby') { for (let k = 0; k < H1; k++) { g.set(e, y + k); g.set(e - s, y + k); } } else for (let k = 0; k < H1; k++) g.set(e + dx, y + k);
    if (L.brow && eyes !== 'happy') { g.set(e + s, y - 2); g.set(e, y - (eyes === 'sad' ? 2 : 1) - (eyes === 'sad' ? 0 : 0)); g.set(e - s, y - 1); }
  });
  const c = X + w / 2, m = Y + L.m, S = L.s, R = (a, b2, q, v = 1) => { for (let i = a; i <= b2; i++) g.set(c + i, q, v); };      // рот симметричен: слева −1, справа 0
  if (mouth === 'hole') { if (S === 2) { R(-2, 1, m - 1); R(-2, 1, m + 2); for (const i of [-3, 2]) { g.set(c + i, m); g.set(c + i, m + 1); } } else if (S === 1) { R(-1, 0, m - 1 + (form === 'child' ? 0 : 0)); R(-1, 0, m + 1); g.set(c - 2, m); g.set(c + 1, m); } else R(-1, 0, m); }
  if (mouth === 'open') { if (S === 2) R(-3, 2, m - 1), R(-3, 2, m), R(-3, 2, m + 1), R(-2, 1, m + 2); else if (S === 1) R(-2, 1, m - 1), R(-2, 1, m), R(-1, 0, m + 1); else R(-1, 0, m - 1), R(-1, 0, m); }
  if (mouth === 'smile') { const q = S + 1; g.set(c - 1 - q, m); g.set(c + q, m); R(-q, q - 1, m + 1); } if (mouth === 'sad') { const q = S + 1; g.set(c - 1 - q, m + 1); g.set(c + q, m + 1); R(-q, q - 1, m); } if (mouth === 'flat' || mouth === 'chew') R(-1 - (S > 0), S > 0, m + (mouth === 'chew' ? 1 : 0));
  if (rust) for (let i = 0; i < 6 + w / 2; i++) { const a = X + 1 + Math.floor((i * .618 + .13) % 1 * (w - 2)), d = Y + 1 + Math.floor((i * .755 + .31) % 1 * (h - 2)); if ((i + rust) % 2 && b[d - Y][a - X] === '.' && !g.d[d * W + a]) g.set(a, d); }
  return { x: X, y: Y, w, h };
}

/* ---------- жизнь ----------
   Время жизни идёт в секундах: шайба 60 с, маленькая гайка до пятой минуты, дальше взрослая. */
const BABY = 60, GROWN = 300, DAY = 60, RATE = { baby: [30, 38], child: [46, 58], adult: [62, 74] }, NAP = 34, AWAKE = 128, NEED = { food: 0, light: 1, play: 2, medicine: 3, clean: 4, scold: 6 };
const fresh = () => ({ form: 'egg', age: 0, food: 1, joy: 1, manners: 0, gram: 5, heaps: 0, rust: 0, nap: 0, dark: false, up: 0, hunger: 0, bored: 0, gut: 0, dirty: 0, starve: 0, whim: 24, fuss: 0, wait: 0, slips: 0, wins: 0, games: 0, sweets: 0, sick: 0, unfair: 0, lonely: 0, gone: 0, kin: 0, t: 0 });
export class Pet {
  constructor(saved, { rnd = Math.random, now = Date.now } = {}) { this.rnd = rnd; this.now = now; this.g = new Dots(); this.out = []; this.sel = -1; this.fast = 1; this.live = false; this.load(saved); }
  load(s) { this.s = Object.assign(fresh(), s && FORMS[s.form] ? s : null); this.mode = this.s.gone ? 'note' : this.s.form === 'egg' ? 'egg' : 'idle'; this.t = 0; this.x = 16; this.go = 0; this.dir = 1; this.walk = 0; this.mood = null; this.hello = 0; this.pick = 0; this.sel = -1; }
  save() { this.s.t = this.now(); return { ...this.s }; }
  say(e, n) { this.out.push(n === undefined ? [e] : [e, n]); }
  get adult() { return BODY[this.s.form] && !['baby', 'child'].includes(this.s.form); }
  get born() { return this.s.form !== 'egg' && !this.s.gone; }
  get asleep() { return this.s.nap > 0; }
  get years() { return Math.floor(this.s.age / DAY); }
  egg(kin) { const k = kin ?? this.s.kin; this.load(null); this.s.kin = k; this.mode = 'egg'; this.t = 0; this.say('beep'); }
  // вернулись после перерыва: только проголодалась, никогда не уходит
  back() {
    const s = this.s, away = s.t ? (this.now() - s.t) / 1000 : 0; this.live = true; if (!this.born || away < 90) return false;
    const n = Math.floor(away / 1200) + (away > 300 ? 1 : 0); s.food = Math.max(Math.min(s.food, 1), s.food - n); s.nap = 0; s.dark = false; s.up = 0; s.wait = s.fuss = s.lonely = s.starve = 0; this.hello = 5; this.mode = 'idle'; this.t = 0; this.say('hello'); return true;
  }

  // чего ей надо прямо сейчас: null — всё хорошо
  need() { const s = this.s; if (!this.born) return null; if (s.rust) return 'medicine'; if (this.asleep) return s.dark ? null : 'light'; if (s.food === 0) return 'food'; if (s.joy === 0) return 'play'; if (s.heaps) return 'clean'; if (s.fuss > 0) return 'scold'; if (s.food < 2) return 'food'; if (s.joy < 2) return 'play'; return null; }
  get calls() { const s = this.s; return this.born && !['grow', 'leave'].includes(this.mode) && (s.rust > 0 || this.asleep && !s.dark && s.nap < NAP - 5 || !this.asleep && (s.food === 0 || s.joy === 0 || s.fuss > 0 || s.heaps > 2)); }

  /* три кнопки: 0 — следующий значок, 1 — выбрать, 2 — назад */
  press(i) {
    const m = this.mode, s = this.s; if (m === 'egg') { this.t += .5; this.knock = .3; this.say('knock'); return; } if (m === 'note') { if (this.t > 1.2) this.egg(s.kin + 1); return; } if (m === 'hatch' || m === 'grow' || m === 'leave' || m === 'dance') return;
    if (m === 'idle') {
      if (i === 0) { this.sel = this.sel >= 6 ? -1 : this.sel + 1; this.say('beep'); } else if (i === 2) { if (this.sel >= 0) this.say('beep'); this.sel = -1; } else if (this.sel >= 0) this.open(ICONS[this.sel]); return;
    }
    if (m === 'food' || m === 'lamp') { if (i === 0) { this.pick = 1 - this.pick; this.say('beep'); } else if (i === 2) this.home(); else m === 'food' ? this.feed(this.pick) : this.lamp(this.pick === 0); return; }
    if (m === 'meter') { if (i === 2) return this.home(); this.say('beep'); this.page = (this.page + 1) % 4; return; }
    if (m === 'guess') { if (i !== 1 && !this.told) this.guess(i === 0 ? -1 : 1); return; }
    if (m === 'score') { this.home(); return; }
    if (i === 2 && ['eat', 'no', 'scold', 'clean', 'heal'].includes(m) && this.t > .6) this.home();
  }
  home() { this.say('beep'); this.mode = 'idle'; this.t = 0; this.pick = 0; }
  act(m) { this.mode = m; this.t = 0; }
  open(k) {
    const s = this.s; this.say('beep'); this.pick = 0;
    if (k === 'food') { if (this.asleep) return this.no(); this.act('food'); } else if (k === 'light') { this.act('lamp'); this.pick = s.dark || !this.asleep ? 0 : 1; } else if (k === 'meter') { this.page = 0; this.act('meter'); }
    else if (k === 'play') { if (this.asleep || s.rust) return this.no(); Object.assign(this, { round: 0, hits: 0, told: 0 }); this.act('guess'); }
    else if (k === 'medicine') { if (!s.rust) return this.no(); this.act('heal'); this.say('sip'); }
    else if (k === 'clean') { this.wipe = s.heaps; this.act('clean'); if (s.heaps) this.say('sweep'); }
    else if (k === 'scold') { this.act('scold'); if (s.fuss > 0) { s.fuss = 0; s.manners = Math.min(4, s.manners + 1); s.whim = 60 + this.rnd() * 50; this.fair = true; } else { this.fair = false; if (!this.asleep) { s.unfair++; s.joy = Math.max(0, s.joy - 1); } } this.say('scold'); }
  }
  no() { this.act('no'); this.say('no'); }
  feed(k) {
    const s = this.s; if (s.rust || (k ? s.sweets > 30 : s.food >= 4)) return this.no(); this.act('eat'); this.what = k; this.say('eat');
    if (k) { s.joy = Math.min(4, s.joy + 1); s.sweets++; s.gram += 2; } else { s.food = Math.min(4, s.food + 1); s.gram += 1; } s.bored = k ? 0 : s.bored; s.hunger = k ? s.hunger : 0; s.gut += k ? 4 : 11;
  }
  lamp(on) { const s = this.s; s.dark = !on; this.act('idle'); this.sel = -1; this.say('lamp'); if (!this.asleep && !on) s.peek = 4; }
  guess(d) { this.told = d; this.way = this.rnd() < .5 ? -1 : 1; this.t = 0; this.say('beep'); if (d === this.way) this.hits++; }

  /* ход времени */
  step(dt) {
    const s = this.s, k = dt * this.fast; this.t += dt; this.tick = (this.tick || 0) + dt; if (this.knock > 0) this.knock -= dt; if (this.hello > 0) this.hello -= dt;
    const m = this.mode, t = this.t;
    if (m === 'egg') { if (t > 5) { this.act('hatch'); this.say('crack'); } return; }
    if (m === 'hatch') { if (t > 1.7) { Object.assign(s, { form: 'baby', age: 0, food: 1, joy: 1 }); this.act('idle'); this.x = 16; this.hello = 2; this.say('hatch'); } return; }
    if (m === 'grow') { if (t > 2.6) { const big = !['baby', 'child'].includes(this.next); s.form = this.next; s.gram = Math.max(s.gram, big ? 14 : 8); this.act(big ? 'dance' : 'idle'); this.hello = 2; this.x = 16; this.say(big ? 'adult' : 'grown'); } return; }
    if (m === 'dance') { if (t > 5.2) this.act('idle'); return; }
    if (m === 'leave') { if (t > 5) { s.gone = 1; this.act('note'); } return; } if (m === 'note') return;
    if (m === 'eat' && t > 2.6 || m === 'no' && t > 1.1 || m === 'scold' && t > 1.7 || m === 'score' && t > 3 || m === 'meter' && t > 14 || (m === 'food' || m === 'lamp') && t > 14) this.act('idle');
    if (m === 'clean' && t > 1.5) { if (this.wipe) this.say('clean'); s.heaps = 0; s.dirty = 0; this.act('idle'); this.hello = this.wipe ? 1.5 : 0; }
    if (m === 'heal' && t > 2) { s.rust = Math.max(0, s.rust - 1); this.say(s.rust ? 'beep' : 'well'); this.act('idle'); this.hello = s.rust ? 0 : 2; if (!s.rust) s.sweets = 0; }
    if (m === 'guess' && this.told && t > 1.7) { this.told = 0; this.t = 0; if (++this.round === 5) { const won = this.hits > 2; s.games++; if (won) { s.wins++; s.joy = 4; } else s.joy = Math.min(4, s.joy + 1); s.bored = 0; s.gram = Math.max(5, s.gram - 1); this.act('score'); this.say(won ? 'win' : 'lose'); } }
    this.roam(dt); if (!this.live) return;
    // дела идут только когда за ней смотрят
    s.age += k; const R = RATE[s.form === 'baby' ? 'baby' : s.form === 'child' ? 'child' : 'adult'], busy = ['guess', 'eat', 'grow'].includes(m);
    if (this.asleep) { s.nap = Math.max(0, s.nap - k); if (s.dark) s.lonely = 0; else s.lonely += k; if (s.lonely > 20) { s.lonely = -99; s.slips++; s.joy = Math.max(0, s.joy - 1); } if (s.nap === 0) { s.dark = false; s.up = 0; s.lonely = 0; this.hello = 2; this.say('wake'); } }
    else {
      if (s.peek > 0 && (s.peek -= dt) <= 0) s.dark = false; s.up += k; if ((s.hunger += k) > R[0]) { s.hunger = 0; s.food = Math.max(0, s.food - 1); } if (!busy && (s.bored += k) > R[1]) { s.bored = 0; s.joy = Math.max(0, s.joy - 1); }
      if ((s.gut += k) > 64) { s.gut = 0; if (s.heaps < 3) { s.heaps++; this.say('oops'); } } if (s.heaps > 1) s.dirty += k * (s.heaps - 1); if ((s.starve = s.food === 0 ? s.starve + k : 0) > 75 || s.dirty > 80 || s.sweets > 9) { s.starve = s.dirty = 0; s.sweets = 0; if (!s.rust) { s.rust = 2; s.sick++; this.say('rust'); } }
      if (s.fuss > 0) { if ((s.fuss -= k) <= 0) { s.fuss = 0; s.whim = 70 + this.rnd() * 50; } } else if (s.form !== 'baby' && s.food > 1 && s.joy > 1 && !s.rust && !s.heaps && s.manners < 4 && !busy && (s.whim -= k) <= 0) { s.fuss = 22; }
      if (s.form !== 'baby' && s.up > AWAKE && !busy && !s.rust && m === 'idle') { s.nap = NAP; s.lonely = 0; s.fuss = 0; this.say('sleep'); }
    }
    // зовёт: пищит и ждёт, а не дождётся — это промах хозяина
    if (this.calls) { const was = s.wait; s.wait += k; if (!this.asleep && was < 24 && s.wait >= 24 && s.fuss <= 0) s.slips++; if (this.rang === undefined || (this.rang -= dt) <= 0) { this.rang = 7; this.say('call'); } if (s.wait > 45 && s.food === 0 && s.joy === 0) s.away = (s.away || 0) + k; } else { s.wait = 0; s.away = 0; if (this.rang < 5) this.rang = undefined; }
    if (s.away > 110 && m === 'idle') { s.away = 0; this.sel = -1; this.act('leave'); this.say('leave'); return; }
    if (m === 'idle' && !this.asleep && !this.hello) { if (s.form === 'baby' && s.age > BABY) this.evolve('child'); else if (s.form === 'child' && s.age > GROWN) this.evolve(this.fate()); } if (this.hello < 0) this.hello = 0;
  }
  // кем вырастет: ни одного промаха — золотой колпачок, играли много — барашек, запустили — квадратная
  fate() { const s = this.s; return !s.slips && !s.sick && s.manners > 0 && !s.unfair ? 'cap' : s.slips > 2 ? 'square' : s.games > 2 ? 'wing' : 'hex'; }
  evolve(to) { this.next = to; this.sel = -1; this.act('grow'); this.say('grow'); }
  roam(dt) {
    if (this.mode !== 'idle' || this.asleep) return; if ((this.walk -= dt) > 0) return; this.walk = .5; const s = this.s, w = BODY[s.form]?.[0].length || 10, lo = w / 2 + (s.form === 'wing' ? 5 : 1), hi = 31 - s.heaps * 8 - w / 2 - (s.form === 'wing' ? 4 : 0);
    this.beat = (this.beat || 0) + 1; if (this.go > 0) { this.go--; this.x += this.dir * (s.form === 'baby' ? 2 : 1); } else if (this.rnd() < .5) { this.go = 2 + Math.floor(this.rnd() * 5); if (this.rnd() < .45) this.dir = -this.dir; } else this.gaze = ['left', 'right', 'open', 'shut'][Math.floor(this.rnd() * 4)];
    if (this.x >= hi) { this.x = hi; this.dir = -1; } if (this.x <= lo) { this.x = Math.min(lo, Math.max(hi, lo * .6)); this.dir = 1; } if (hi < lo) this.x = Math.max(w / 2 - 3, hi);
  }
  poke() { if (this.mode === 'egg') return this.press(0); if (this.mode !== 'idle' || !this.born || this.asleep || this.s.rust) return; if (this.hello <= .2) { this.hello = 1; this.say('hop'); } }

  /* ---------- кадр ---------- */
  draw() {
    const g = this.g, s = this.s, m = this.mode, t = this.t, two = Math.floor((this.tick || 0) * 2) % 2, F = s.form, sick = s.rust ? 1 + two : 0; g.clear();
    const pet = (x, o = {}) => critter(g, F, x, H - 1, { flap: two, rust: sick, ...o }), heaps = () => { for (let i = 0; i < s.heaps; i++) { const x = W - 8 - i * 8; g.put(HEAP, x, H - 6); g.set(x + 2 + two, H - 9); g.set(x + 2 + (1 - two), H - 10); g.set(x + 6 - two, H - 8); } };
    if (m === 'egg') { const hot = t > 3.2, k = this.knock > 0 ? (two ? 2 : -2) : Math.floor(t * (hot ? 5 : 1.6)) % 4; g.put(EGG, 10, 1, { skew: this.knock > 0 ? k : [0, hot ? 2 : 1, 0, hot ? -2 : -1][k] }); if (hot) CRACK.slice(0, t > 4.2 ? 12 : 6).forEach(([x, y]) => { if (x > 0 && x < 11) g.set(10 + x, y + 1); }); return g; }
    if (m === 'hatch' && t < .28) { g.put(EGG, 10, 1, { skew: t < .14 ? 2 : -2 }); CRACK.forEach(([x, y]) => { if (x > 0 && x < 11) g.set(10 + x, y + 1); }); return g; }
    if (m === 'hatch') { const k = Math.floor(clamp(t - .15, 0, 1.2) * 5), up = [0, 1, 3, 4, 5, 5, 5][k]; critter(g, 'baby', 16, 14 - up, { eyes: k > 4 ? 'happy' : k > 2 ? 'open' : 'shut', mouth: k > 4 ? 'smile' : 'hole' }); g.put(BOWL, 10, 9, { solid: true }); if (k < 5) g.put(LID, 10 + [0, 0, 3, 8, 14][k], [3, 1, 0, 3, 8][k], { solid: true }); return g; }
    if (m === 'grow') { const k = Math.floor(t * (4 + t * 3)) % 2, n = k ? this.next : F; critter(g, n, 16, H - 1, { eyes: 'wide', mouth: 'hole', flap: two }); if (t > 1.9 && k) for (let i = 0; i < W * H; i++) g.d[i] ^= 1; return g; }
    if (m === 'dance') { const b = Math.floor(t * 4), hop = b % 2; pet(16 + [0, 3, 0, -3][b % 4], { up: hop ? 1 : 0, eyes: 'happy', mouth: b % 4 > 1 ? 'open' : 'smile', step: b % 2 ? 1 : 2, flap: hop }); for (let i = 0; i < 7; i++) { const a = (i * 11 + b * 3) % 32, q = (i * 5 + b * 2) % 14; if (Math.abs(a - 16) > 11) { g.set(a, q); if ((i + b) % 3 === 0) { g.set(a - 1, q); g.set(a + 1, q); g.set(a, q - 1); g.set(a, q + 1); } } } return g; }
    if (m === 'food') { g.text('BOLT', 10, 2); g.text('OIL', 10, 9); g.text('>', 4 + two, this.pick ? 9 : 2); return g; } if (m === 'lamp') { g.text('ON', 10, 2); g.text('OFF', 10, 9); g.text('>', 4 + two, this.pick ? 9 : 2); return g; }
    if (m === 'meter') { const p = this.page, row = n => { for (let i = 0; i < 4; i++) g.put(i < n ? HEART : HOLLOW, 1 + i * 8, 9); }; if (p === 0) { g.mid('FED', 1); row(s.food); } else if (p === 1) { g.mid('HAPPY', 1); row(s.joy); } else if (p === 2) { g.text('AGE', 1, 2); g.text(this.years, 31 - String(this.years).length * 4, 2); g.text('GRAMS', 1, 9); g.text(s.gram, 31 - String(s.gram).length * 4, 9); } else { g.mid('MANNERS', 1); g.box(2, 9, 28, 6); g.box(3, 10, 26, 4, 0); g.box(4, 11, s.manners * 6, 2); } return g; }
    if (m === 'leave') { const x = 10 + t * 6.4; pet(x, { step: 1 + two, eyes: 'sad', mouth: 'flat' }); g.put(CASE, Math.round(x) + 10, H - 6 - two); return g; }
    if (m === 'note') { const L = 'GONE TO FIND A BOLT', n = Math.floor(t * 9) % (L.length * 4 + 34); g.text(L, 32 - n, 2); g.box(8, 9, 16, 6); g.box(9, 10, 14, 4, 0); g.box(10, 11, 10, 1); g.box(10, 13, 7, 1); return g; }
    if (m === 'guess') {
      for (let i = 0; i < 5; i++) if (i < this.round) g.set(12 + i * 2, 0); if (!this.told) { const d = Math.floor(t * 4) % 2 ? 'left' : 'right'; pet(16, { eyes: d, mouth: 'hole' }); g.text('<', 1 + two, 6); g.text('>', 28 - two, 6); }
      else if (t < .7) pet(16 + (Math.floor(t * 12) % 2 ? 1 : -1), { eyes: 'shut', mouth: 'flat' }); else { const ok = this.told === this.way, x = 16 + this.way * Math.min(7, Math.floor((t - .7) * 20)); pet(x, { eyes: ok ? 'happy' : this.way < 0 ? 'left' : 'right', mouth: ok ? 'smile' : 'flat', step: 1 + two }); g.text(ok ? '!' : '-', this.way < 0 ? 27 : 2, 5); } return g; }
    if (m === 'score') { const won = this.hits > 2; g.text(this.hits, 2, 5); g.text(5 - this.hits, 27, 5); pet(16, { up: won ? two : 0, eyes: won ? 'happy' : 'sad', mouth: won ? (two ? 'open' : 'smile') : 'sad' }); return g; }
    if (this.asleep || s.dark) { if (s.dark) { g.d.fill(1); if (this.asleep) { g.text('Z', 11 + two, 7, 0); g.text('Z', 17 + two, 3, 0); } else { for (const e of [12, 19]) g.box(e, 7, 2, 2, 0); } return g; } heaps(); pet(Math.min(14, 31 - s.heaps * 8 - 8), { eyes: 'shut', mouth: two ? 'flat' : 'hole' }); const z = 31 - s.heaps * 8 - 5; g.text('Z', z, two ? 0 : 1); return g; }
    if (m === 'eat') { const q = Math.min(3, Math.floor(t / .6)), a = this.what ? DROP : BOLT, bite = Math.floor(t * 3.4) % 2, w = BODY[F][0].length; pet(20, { mouth: bite ? 'open' : 'chew', eyes: t > 2 ? 'happy' : 'left' }); if (q < 3) g.put(a, Math.max(0, 20 - w / 2 - 9 - (F === 'wing' ? 3 : 0)) | 0, H - 9 + (t < .3 ? -2 : 0), { cut: [0, 3, 6][q] }); return g; }
    if (m === 'no') { heaps(); pet(14, { eyes: Math.floor(t * 6) % 2 ? 'left' : 'right', mouth: 'flat' }); return g; }
    if (m === 'scold') { const w = BODY[F][0].length / 2; pet(21, { eyes: this.fair ? 'sad' : 'wide', mouth: this.fair ? 'flat' : 'sad' }); g.put(HAND, (Math.floor(t * 4) % 2) * 2, 5); if (!this.fair && t > .5) g.text('?', 21 - w - 5, 0); return g; }
    if (m === 'heal') { pet(23, { eyes: t > 1.3 ? 'open' : 'shut', mouth: 'hole' }); const k = Math.floor(t * 6) % 3; g.put(CAN, 1, 5, { flip: true }); if (t < 1.4) g.set(12, 5 + k * 2); return g; }
    if (m === 'clean') { const x = Math.round(W - 2 - t / 1.5 * 34); if (this.wipe) { const n = s.heaps; for (let i = 0; i < n; i++) { const X = W - 8 - i * 8; if (X < x) g.put(HEAP, X, H - 6); } } if (x > 18 || !this.wipe) pet(Math.min(x - 12, 14), { eyes: 'right' }); else pet(Math.max(-12, x - 9), { eyes: 'wide', step: 1 + two }); g.put(BROOM, x, H - 12 - two); return g; }
    heaps(); const joy = this.hello > 0, low = this.need() && this.calls, hop = joy ? Math.floor(this.tick * 5) % 2 : F === 'baby' && this.go ? this.beat % 2 : 0;
    pet(this.x, { up: hop * (F === 'baby' ? 2 : 1), step: this.go || low ? 1 + this.beat % 2 : 0, eyes: joy ? 'happy' : s.rust ? 'sad' : low ? 'sad' : this.go ? this.dir < 0 ? 'left' : 'right' : this.gaze || 'open', mouth: joy ? 'smile' : s.rust || low && this.need() !== 'scold' ? 'sad' : 'hole' });
    return g;
  }

  /* ---------- что посоветовать: одна строка, всегда следующий полезный шаг ---------- */
  hint() {
    const s = this.s, m = this.mode, W1 = { food: 'bowl', light: 'bulb', play: 'ball', medicine: 'oil can', clean: 'broom', meter: 'dial', scold: 'hand' };
    if (m === 'egg') return 'Something is moving in there'; if (m === 'hatch') return 'Here it comes'; if (m === 'grow') return 'It is changing'; if (m === 'dance') return `It grew into a ${FORMS[s.form].toLowerCase()}`; if (m === 'leave') return 'It packed its little suitcase'; if (m === 'note') return 'It left a note. Any button for a new egg';
    if (m === 'eat') return this.what ? 'A drop of oil, its favorite' : 'Crunch, crunch, crunch'; if (m === 'heal') return 'Rust remover, one drop at a time'; if (m === 'clean') return this.wipe ? 'Sweeping up the filings' : 'Nothing to sweep, but thanks'; if (m === 'scold') return this.fair ? 'It called for nothing. Now it knows' : 'It did nothing wrong';
    if (m === 'no') return this.asleep ? 'Shh, it is asleep' : s.rust ? 'It is too rusty for that' : 'No, thank you'; if (m === 'food') return this.pick ? 'Middle button gives it a drop of oil' : 'Middle button serves it a bolt'; if (m === 'lamp') return this.asleep && this.pick === 0 && !s.dark ? 'Left button for off, middle to confirm' : this.pick ? 'Middle button turns the light off' : 'Middle button turns the light on';
    if (m === 'meter') return ['Four full hearts mean a full tank', 'Play with it to fill these', 'It gains a gram with every bolt', 'Scold it only when it calls for nothing'][this.page]; if (m === 'guess') return this.told ? this.t < .7 ? 'It rolls' : this.told === this.way ? 'You guessed it' : 'The other way this time' : 'Which way will it roll? Left or right'; if (m === 'score') return this.hits > 2 ? `You won ${this.hits} to ${5 - this.hits}` : `It won ${5 - this.hits} to ${this.hits}`;
    const n = this.need(), on = this.sel >= 0 ? ICONS[this.sel] : null; if (this.hello > 2.5) return 'It missed you'; if (n && on === n) return { food: 'Middle button opens the menu', light: 'Middle button, then turn it off', play: 'Middle button starts the game', medicine: 'Middle button gives it a drop', clean: 'Middle button sweeps the floor', scold: 'Middle button: no calling for nothing' }[n];
    const why = { food: s.food ? 'Getting hungry' : 'It is hungry', light: 'It fell asleep', play: s.joy ? 'It wants to play' : 'It is bored', medicine: 'It got rusty', clean: 'What a mess', scold: 'It calls for nothing' }[n];
    if (n) return `${why}. Left button to the ${W1[n]}`; if (this.asleep) return 'Shh. It sleeps for half a minute'; if (on) return { food: 'It is full, but it never says no to oil', light: 'It needs the light off only to sleep', play: 'Middle button starts the game', medicine: 'It is not rusty at all', clean: 'The floor is clean', meter: 'Middle button shows how it is doing', scold: 'It is behaving well' }[on];
    return s.form === 'baby' ? 'In a minute it will grow up a little' : s.form === 'child' ? 'Look after it well and see who it becomes' : s.form === 'cap' ? 'Pure gold. Nobody could do it better' : 'All is well. Try the dial with the left button';
  }
}
export const petNeed = NEED;
