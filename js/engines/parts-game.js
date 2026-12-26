// Карманная приставка изнутри: кадр 160×144 в четыре оттенка, запуск с логотипом (и без него, если картридж не слышно) и своя игра SPARE PARTS.
// Ничего не знает ни о three.js, ни о браузере: проверяется в node. Оттенок 0 — самый светлый, 3 — самый тёмный.
export const W = 160, H = 144, COLS = 8, ROWS = 10, CELL = 14, KINDS = ['Hex nut', 'Bolt head', 'Washer', 'Spring'];
const FX = 5, FY = 1, PX = 122, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/* ---------- шрифт 5×7: строка — семь рядов по пять точек, записанных числом до 31 ---------- */
const GLYPH = Object.fromEntries(Object.entries({
  A: '14 17 17 31 17 17 17', B: '30 17 17 30 17 17 30', C: '14 17 16 16 16 17 14', D: '30 17 17 17 17 17 30', E: '31 16 16 30 16 16 31', F: '31 16 16 30 16 16 16', G: '14 17 16 23 17 17 15', H: '17 17 17 31 17 17 17', I: '14 4 4 4 4 4 14', J: '7 2 2 2 18 18 12', K: '17 18 20 24 20 18 17', L: '16 16 16 16 16 16 31', M: '17 27 21 21 17 17 17',
  N: '17 25 21 19 17 17 17', O: '14 17 17 17 17 17 14', P: '30 17 17 30 16 16 16', Q: '14 17 17 17 21 18 13', R: '30 17 17 30 20 18 17', S: '15 16 16 14 1 1 30', T: '31 4 4 4 4 4 4', U: '17 17 17 17 17 17 14', V: '17 17 17 17 17 10 4', W: '17 17 17 21 21 27 17', X: '17 17 10 4 10 17 17', Y: '17 17 10 4 4 4 4', Z: '31 1 2 4 8 16 31',
  0: '14 17 19 21 25 17 14', 1: '4 12 4 4 4 4 14', 2: '14 17 1 6 8 16 31', 3: '30 1 1 14 1 1 30', 4: '2 6 10 18 31 2 2', 5: '31 16 30 1 1 17 14', 6: '14 16 16 30 17 17 14', 7: '31 1 2 4 8 8 8', 8: '14 17 17 14 17 17 14', 9: '14 17 17 15 1 1 14', '-': '0 0 0 14 0 0 0', '.': '0 0 0 0 0 12 12', '!': '4 4 4 4 4 0 4', '+': '0 4 4 31 4 4 0',
}).map(([k, s]) => [k, s.split(' ').map(Number)]));

/* ---------- картинки: пробел — прозрачно ---------- */
const ART = [
  `   33333333   
   30000013   
  3001111123  
  3011333123  
 301133331123 
 301300003123 
30113000031123
30113000031123
 301300003123 
 301133331123 
  3011333123  
  3011111223  
   31222223   
   33333333   `,
  `    333333    
  3322222233  
 322222222223 
 322222220022 
3222222200002 
32222220000223
32222200002223
32220000222223
32200002222223
3220000222222 
 322002222223 
 322222222233 
  3322222333  
    333333    `,
  `    333333    
  3311111133  
 311111111123 
 311133331123 
31113    31123
3113      3123
3113      3123
3113      3123
3113      3223
31113    31223
 311133331223 
 311112222223 
  3322222233  
    333333    `,
  `   33333333   
  3000000003  
   3333333023 
  33    33023 
 302333330023 
 300000000233 
  3333333023  
  33    33023 
 302333330023 
 300000000233 
  3333333023  
  33    33023 
  3000000003  
   33333333   `,
].map(s => s.split('\n').map(r => r.padEnd(CELL).slice(0, CELL)));
export const art = ART;

/* ---------- кадр ---------- */
export class Frame {
  constructor() { this.px = new Uint8Array(W * H); }
  clear(c = 0) { this.px.fill(c); }
  dot(x, y, c) { if (x >= 0 && y >= 0 && x < W && y < H) this.px[y * W + x] = c; }
  rect(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) this.px[j * W + i] = c; }
  frame(x, y, w, h, c) { this.rect(x, y, w, 1, c); this.rect(x, y + h - 1, w, 1, c); this.rect(x, y, 1, h, c); this.rect(x + w - 1, y, 1, h, c); }
  // flip: 1 — все оттенки наоборот (вспышка перед исчезновением)
  sprite(k, x, y, flip = 0, top = -99) { x = Math.round(x); y = Math.round(y); const a = ART[k]; for (let j = 0; j < CELL; j++) if (y + j >= top) for (let i = 0; i < CELL; i++) { const c = a[j].charCodeAt(i); if (c !== 32) this.dot(x + i, y + j, flip ? 51 - c : c - 48); } }
  text(s, x, y, c = 3, k = 1, gap = 1) { x = Math.round(x); y = Math.round(y); for (const q of String(s)) { const g = GLYPH[q]; if (g) for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (g[j] >> (4 - i) & 1) this.rect(x + i * k, y + j * k, k, k, c); x += (5 + gap) * k; } }
  bold(s, x, y, c, k) { for (const o of [0, 1]) this.text(s, x + o, y, c, k); }
  mid(s, x, y, c, k = 1, gap = 1) { this.text(s, x - ((5 + gap) * String(s).length - gap) * k / 2, y, c, k, gap); }
}

/* ---------- игра ----------
   Пара деталей падает в поддон 8×10. Три одинаковых в ряд или столбик либо четыре соприкасающихся защёлкиваются и исчезают. */
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];      // где вторая деталь пары относительно первой
export class Game {
  constructor(rand = Math.random, best = 0) { this.rand = rand; this.best = best; this.out = []; this.t = 0; this.held = {}; this.taught = 0; this.made = 0; this.plays = 0; this.title(); }
  say(...e) { this.out.push(e); }
  title() { this.mode = 'title'; this.t = 0; this.g = Array.from({ length: ROWS }, () => Array(COLS).fill(-1)); this.auto = false; this.p = null; }
  start(auto = false) {
    Object.assign(this, { mode: 'play', t: 0, auto, score: 0, groups: 0, level: 1, chain: 0, puffs: [], fall: {}, flash: null, p: null, deal: 0, plan: null, record: false, soft: false, wipe: 0, pop: null }); this.g = Array.from({ length: ROWS }, () => Array(COLS).fill(-1)); this.next = this.pair(); if (!auto) this.plays++; this.spawn(); if (!auto) this.say('start');
  }
  // в самой первой партии первые пары подобраны так, чтобы тройка получилась сразу
  pair() { const n = this.deal++; if (!this.made && !this.auto && n < 4) return [[0, 0], [0, 1], [1, 1], [2, 3]][n].slice(); return [0, 1].map(() => Math.floor(this.rand() * 3.999)); }
  spawn() { this.p = { k: this.next, c: 3, r: 0, d: 0, f: 0, lock: 0 }; this.next = this.pair(); this.soft = false; this.chain = 0; this.plan = null; this.mode = 'play'; if (!this.free(3, 0) || !this.free(4, 0)) this.end(); }
  end() { this.mode = 'over'; this.t = 0; this.wipe = 0; this.p = null; if (this.score > this.best && !this.auto) { this.best = this.score; this.record = true; this.say('best', this.best); } this.say('over'); }
  free(c, r) { return c >= 0 && c < COLS && r < ROWS && (r < 0 || this.g[r][c] < 0); }
  cells(p = this.p, c = p.c, r = p.r, d = p.d) { return [[c, r, p.k[0]], [c + DIR[d][0], r + DIR[d][1], p.k[1]]]; }
  fits(c, r, d, f = this.p.f) { return this.cells(this.p, c, r, d).every(([x, y]) => this.free(x, y) && (f <= 0 || this.free(x, y + 1))); }
  shift(s) { const p = this.p; if (!p) return false; if (this.fits(p.c + s, p.r, p.d)) { p.c += s; p.lock = Math.min(p.lock, .15); this.say('move'); return true; } if (p.f > .5 && this.fits(p.c + s, p.r + 1, p.d, 0)) { p.c += s; p.r++; p.f = 0; this.say('move'); return true; } return false; }
  spin(s) {
    const p = this.p; if (!p) return; const d = (p.d + s + 4) % 4; for (const [x, y] of [[0, 0], [-DIR[d][0], 0], [0, -1]]) if (this.fits(p.c + x, p.r + y, d)) { p.c += x; p.r += y; p.d = d; p.lock = Math.min(p.lock, .1); this.say('turn'); return; }
    if (this.fits(p.c, p.r, (p.d + 2) % 4)) { p.d = (p.d + 2) % 4; this.say('turn'); }      // в узкой щели пара переворачивается
  }

  /* кнопки: left right up down a b start select */
  press(b) {
    if (this.held[b]) return; this.held[b] = { t: 0, n: 0 };
    if (this.auto) return; if (this.mode === 'title') { if (b === 'start' || b === 'a') this.start(); return; } if (this.mode === 'over') { if (this.t > .9 && (b === 'start' || b === 'a')) this.start(); return; }
    if (b === 'start') { if (this.mode === 'pause') { this.mode = this.was; this.say('pause', 0); } else { this.was = this.mode; this.mode = 'pause'; this.say('pause', 1); } return; } if (this.mode !== 'play' || !this.p) return; this.act(b);
  }
  act(b) { if (b === 'left' || b === 'right') { if (this.shift(b === 'left' ? -1 : 1)) this.taught |= 1; } else if (b === 'a' || b === 'up') { this.spin(1); this.taught |= 2; } else if (b === 'b') { this.spin(-1); this.taught |= 2; } else if (b === 'down') { this.soft = true; this.taught |= 4; } }
  lift(b) { delete this.held[b]; if (b === 'down') this.soft = false; }

  speed() { return 1.15 * 1.22 ** (Math.min(14, this.level) - 1); }      // клеток в секунду
  step(dt) {
    this.t += dt; for (const b of ['left', 'right']) { const h = this.held[b]; if (h) { h.t += dt; if (h.t > .22 + h.n * .06) { h.n++; if (this.mode === 'play' && !this.auto) this.act(b); } } }
    if (this.mode === 'title' || this.mode === 'pause') return; for (const q of this.puffs) q.t += dt; this.puffs = this.puffs.filter(q => q.t < .42); if (this.pop && (this.pop.t += dt) > 1) this.pop = null;
    if (this.mode === 'over') { this.wipe = Math.min(ROWS, this.wipe + dt * 16); if (this.auto && this.t > 3) this.start(true); return; }
    if (this.mode === 'play') { if (this.auto) this.think(dt); if (this.p) this.sink(dt); }
    else if (this.mode === 'fall') { let left = 0; for (const k in this.fall) { const o = this.fall[k]; o.v = Math.min(30, o.v + 90 * dt); o.y -= o.v * dt; if (o.y <= 0) delete this.fall[k]; else left++; } if (!left) { if (this.dropped) this.say('land', .7); this.check(); } }
    else if (this.mode === 'flash' && this.t > .38) this.clear();
  }
  sink(dt) {
    const p = this.p, below = this.cells().every(([x, y]) => this.free(x, y + 1)); if (!below) { p.f = 0; p.lock += dt; if (p.lock > (this.soft ? .06 : .42)) this.settle(); return; }
    p.lock = 0; p.f += dt * (this.soft ? Math.max(24, this.speed()) : this.speed()); let n = 0; while (p.f >= 1 && n++ < 4) { p.f -= 1; p.r++; if (this.soft && !this.auto) this.score++; if (!this.cells().every(([x, y]) => this.free(x, y + 1))) p.f = 0; }
  }
  settle() {
    const l = this.cells().sort((a, b) => b[1] - a[1]); let gone = false; this.fall = {}; this.dropped = false; for (const [c, r, k] of l) { let y = r; while (this.free(c, y + 1)) y++; if (y < 0) { gone = true; continue; } this.g[y][c] = k; if (y > r) { this.fall[y * COLS + c] = { y: y - r, v: 6 }; this.dropped = true; } }
    this.p = null; this.say('land', 1); if (gone) return this.end(); this.mode = 'fall'; this.t = 0;
  }
  groupsNow() {
    const g = this.g, hit = new Set(), seen = new Set(); let n = 0; const run = (l) => { let i = 0; while (i < l.length) { const [c, r] = l[i], k = g[r][c]; let j = i + 1; while (j < l.length && g[l[j][1]][l[j][0]] === k) j++; if (k >= 0 && j - i >= 3) { l.slice(i, j).forEach(([x, y]) => hit.add(y * COLS + x)); } i = j; } };
    for (let r = 0; r < ROWS; r++) run(Array.from({ length: COLS }, (_, c) => [c, r])); for (let c = 0; c < COLS; c++) run(Array.from({ length: ROWS }, (_, r) => [c, r]));
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const q = r * COLS + c; if (g[r][c] < 0 || seen.has(q)) continue; const st = [[c, r]], all = [], k = g[r][c]; seen.add(q); while (st.length) { const [x, y] = st.pop(); all.push(y * COLS + x); for (const [a, b] of DIR) { const X = x + a, Y = y + b, z = Y * COLS + X; if (X >= 0 && X < COLS && Y >= 0 && Y < ROWS && !seen.has(z) && g[Y][X] === k) { seen.add(z); st.push([X, Y]); } } } if (all.length >= 4) all.forEach(z => hit.add(z)); if (all.some(z => hit.has(z))) n++; }
    return { hit, n };
  }
  check() { const { hit, n } = this.groupsNow(); this.t = 0; if (!hit.size) { this.spawn(); return; } this.flash = hit; this.found = n; this.chain++; this.mode = 'flash'; this.say('clear', this.chain, hit.size); }
  clear() {
    const n = this.flash.size, pts = n * 10 * 2 ** Math.min(5, this.chain - 1); if (!this.auto) { this.score = Math.min(999999, this.score + pts); this.made += this.found; } this.groups += this.found; let sx = 0, sy = 0; for (const q of this.flash) { const c = q % COLS, r = Math.floor(q / COLS); this.g[r][c] = -1; this.puffs.push({ c, r, t: 0 }); sx += c; sy += r; }
    this.pop = { x: FX + (sx / n + .5) * CELL, y: FY + (sy / n + .5) * CELL, s: this.chain > 1 ? `X${this.chain}` : String(pts), t: 0 }; this.flash = null; const l = 1 + Math.floor(this.groups / 10); if (l > this.level) { this.level = l; this.say('level', l); }
    this.fall = {}; this.dropped = false; for (let c = 0; c < COLS; c++) { let y = ROWS - 1; for (let r = ROWS - 1; r >= 0; r--) if (this.g[r][c] >= 0) { if (r !== y) { this.g[y][c] = this.g[r][c]; this.g[r][c] = -1; this.fall[y * COLS + c] = { y: y - r, v: 3 }; this.dropped = true; } y--; } } this.mode = 'fall'; this.t = 0;
  }

  /* сам себе игрок: витрина на полке и проверки */
  think(dt) {
    const p = this.p; if (!p) return; if (!this.plan) {
      let best = -1e9; for (let d = 0; d < 4; d++) for (let c = 0; c < COLS; c++) { const l = this.cells(p, c, 0, d); if (l.some(([x]) => x < 0 || x >= COLS)) continue; const keep = this.g.map(r => r.slice()); let bad = false, top = ROWS; for (const [x, , k] of l.sort((a, b) => b[1] - a[1])) { let y = -1; while (this.free(x, y + 1)) y++; if (y < 0) { bad = true; break; } this.g[y][x] = k; top = Math.min(top, y); } if (!bad) { const { hit } = this.groupsNow(); let near = 0; for (const [x, , k] of l) for (let y = 0; y < ROWS; y++) if (this.g[y][x] === k) for (const [a, b] of DIR) if (this.g[y + b]?.[x + a] === k) near++; const s = hit.size * 9 + near * 1.6 + top * 1.7 - Math.abs(c - 3) * .05 + this.rand() * .4; if (s > best) { best = s; this.plan = { c, d, t: .35 }; } } this.g = keep; }
      this.plan ||= { c: 3, d: 0, t: .3 };
    }
    const q = this.plan; if ((q.t -= dt) > 0) return; q.t = .13; if (p.d !== q.d) { const d = p.d; this.spin((q.d - p.d + 4) % 4 === 3 ? -1 : 1); if (p.d === d) q.d = d; } else if (p.c !== q.c) { if (!this.shift(Math.sign(q.c - p.c))) q.c = p.c; } else this.soft = true;
  }

  hint() {
    const m = this.mode; if (m === 'title') return 'Press START to play'; if (m === 'pause') return 'Paused. START goes on'; if (m === 'over') return this.record ? `New best, ${this.score}. START plays again` : 'The tray is full. START plays again';
    if (!(this.taught & 1)) return 'Slide the pair with the black cross'; if (!(this.taught & 2)) return 'A and B turn it around'; if (!(this.taught & 4)) return 'Hold the cross down to drop it'; if (!this.made) return 'Put three of a kind in a row'; return '';
  }

  /* ---------- рисунок ---------- */
  draw(f) {
    const m = this.mode; f.clear(0); if (m === 'title') return this.cover(f); f.rect(FX - 4, 0, 3, H, 3); f.rect(FX - 1, 0, 1, H, 1); f.rect(FX + COLS * CELL + 1, 0, 3, H, 3); f.rect(FX + COLS * CELL, 0, 1, H, 1); f.rect(FX - 4, H - 3, COLS * CELL + 8, 3, 3); f.rect(0, 0, 1, H, 1);
    for (let c = 1; c < COLS; c++) for (let r = 1; r < ROWS; r++) f.dot(FX + c * CELL, FY + r * CELL, 1);
    if (m !== 'pause') { const blink = Math.floor(this.t * 16) % 2; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const k = this.g[r][c]; if (k < 0) continue; const q = r * COLS + c, o = this.fall[q]; f.sprite(k, FX + c * CELL, FY + (r - (m === 'fall' && o ? o.y : 0)) * CELL, this.flash?.has(q) && blink); }
      if (this.p) for (const [c, r, k] of this.cells()) f.sprite(k, FX + c * CELL, FY + (r + this.p.f) * CELL);
      for (const q of this.puffs) { const x = FX + (q.c + .5) * CELL, y = FY + (q.r + .5) * CELL, d = 3 + q.t * 22, s = q.t < .2 ? 3 : 2; for (let i = 0; i < 6; i++) f.rect(x + Math.cos(i * 1.047 + q.c) * d - 1, y + Math.sin(i * 1.047 + q.c) * d * .8 + q.t * q.t * 40 - 1, s, s, q.t < .25 ? 3 : 2); } }
    if (this.pop && m !== 'pause') { const s = this.pop.s, w = s.length * 6 + 5, x = clamp(this.pop.x - w / 2, FX, FX + COLS * CELL - w), y = Math.max(2, this.pop.y - 6 - this.pop.t * 14); f.rect(x, y, w, 11, 3); f.text(s, x + 3, y + 2, 0); }
    if (m === 'over') { const n = Math.floor(this.wipe); for (let r = ROWS - n; r < ROWS; r++) for (let c = 0; c < COLS; c++) { f.rect(FX + c * CELL, FY + r * CELL, CELL, CELL, 1); f.frame(FX + c * CELL, FY + r * CELL, CELL, CELL, 2); f.rect(FX + c * CELL + 6, FY + r * CELL + 6, 2, 2, 2); } if (n >= ROWS) { const x = FX + 10; f.rect(x, 34, 92, 74, 3); f.rect(x + 2, 36, 88, 70, 0); f.mid('GAME', x + 46, 42, 3, 2); f.mid('OVER', x + 46, 59, 3, 2); f.mid(this.record ? 'NEW BEST' : 'SCORE', x + 46, 79, this.record && Math.floor(this.t * 3) % 2 ? 1 : 2); f.mid(this.score, x + 46, 91, 3); } }
    if (m === 'pause') { f.rect(FX, FY, COLS * CELL, H - 4, 1); f.rect(FX + 16, 56, 80, 26, 3); f.mid('PAUSE', FX + 56, 62, 0, 2); }
    // справа: что дальше, счёт
    f.rect(PX - 1, 0, W - PX + 1, H, 1); f.text('NEXT', PX + 7, 5); f.rect(PX + 1, 14, 35, 22, 3); f.rect(PX + 2, 15, 33, 20, 0); if (this.next && m !== 'over') { f.sprite(this.next[0], PX + 5, 18); f.sprite(this.next[1], PX + 19, 18); }
    const box = (t, v, y) => { f.text(t, PX + (37 - t.length * 6) / 2 + 1, y); f.rect(PX + 1, y + 9, 35, 11, 0); const s = String(v); f.text(s, PX + 36 - s.length * 6 + (s.length > 5 ? 1 : -1), y + 11, 3, 1, s.length > 5 ? 0 : 1); }; box('SCORE', this.score, 45); box('BEST', Math.max(this.best, this.auto ? 0 : this.score), 71); box('LEVEL', this.level, 97);
    f.rect(PX + 1, 126, 35, 5, 0); f.rect(PX + 2, 127, Math.round(33 * (this.groups % 10) / 10), 3, 3);
  }
  cover(f) {
    f.rect(0, 0, W, H, 0); for (let i = 0; i < 12; i++) { const x = i * 16 - Math.floor(this.t * 9) % 16 - 8; f.sprite((i + Math.floor(this.t * 9 / 16)) % 4, x, 3); f.sprite((i * 3 + Math.floor(this.t * 9 / 16) * 3 + 1) % 4, W - CELL - x, H - 17); } f.rect(0, 19, W, 2, 3); f.rect(0, H - 21, W, 2, 3); f.rect(0, 21, W, 2, 1); f.rect(0, H - 23, W, 2, 1);
    [['SPARE', 29], ['PARTS', 55]].forEach(([s, y], j) => { for (let i = 0; i < 5; i++) { const x = 36 + i * 18, u = Math.max(0, 1 - Math.max(0, this.t * 2.6 - i * .16 - j * .5)) ** 2, Y = y - Math.round(u * 40); if (this.t * 2.6 < i * .16 + j * .5) continue; f.bold(s[i], x + 2, Y + 2, 1, 3); f.bold(s[i], x, Y, 3, 3); } });
    if (this.t > 1.2 && Math.floor(this.t * 1.6) % 3) f.mid('PRESS START', W / 2, 87, 3); if (this.best) f.mid(`BEST ${this.best}`, W / 2, 104, 2);
  }
}

/* ---------- приставка: питание, логотип, контакты картриджа ----------
   Картридж вставлен плохо — вместо слова съезжает чёрная полоса, и всё висит. */
const NAME = 'SPARESCREW', FALL = 2.3;
export class Handheld {
  constructor(rand = Math.random, best = 0) { this.rand = rand; this.f = new Frame(); this.game = new Game(rand, best); this.mode = 'off'; this.t = 0; this.out = []; this.good = true; this.f.clear(0); }
  on(good = true, cart = true) { this.good = good && cart; this.cart = cart; this.mode = 'boot'; this.t = 0; this.dinged = false; this.junk = Array.from({ length: 24 }, () => Math.floor(this.rand() * 256)); this.game.held = {}; this.game.title(); }
  off() { this.mode = 'off'; this.t = 0; this.game.held = {}; this.game.title(); this.f.clear(0); }
  demo() { this.mode = 'game'; this.t = 0; this.game.start(true); this.game.auto = true; this.game.out.length = 0; }
  press(b) { if (this.mode === 'game') this.game.press(b); }
  lift(b) { this.game.lift(b); }
  get hung() { return this.mode === 'hang'; }
  step(dt) {
    if (this.mode === 'off') return; this.t += dt; if (this.mode === 'boot') { if (!this.dinged && this.t > FALL + .12) { this.dinged = true; if (this.good) this.out.push(['ding']); else { this.mode = 'hang'; this.out.push(['hang']); } } if (this.good && this.t > FALL + 1.9) { this.mode = 'game'; this.t = 0; this.game.title(); this.out.push(['ready']); } }
    if (this.mode === 'game') { this.game.step(dt); for (const e of this.game.out.splice(0)) this.out.push(e); }
  }
  draw() {
    const f = this.f; if (this.mode === 'off') { f.clear(0); return f; } if (this.mode === 'game') { this.game.draw(f); return f; } f.clear(0); const y = Math.round(-16 + Math.min(1, this.t / FALL) * 80), x = 21;
    if (this.good) { f.bold(NAME, x, y, 3, 2); f.rect(x, y + 17, 119, 2, 3); return f; }
    if (!this.cart) { f.rect(x, y - 2, 118, 19, 3); return f; }
    // испорченный логотип: чёрная полоса, в ней случайные клетки
    f.rect(x, y - 2, 118, 19, 3); for (let i = 0; i < 24; i++) for (let b = 0; b < 8; b++) if (this.junk[i] >> b & 1 && (i * 7 + b * 3) % 5 < 2) f.rect(x + 3 + (i % 12) * 9.5 + (b % 4) * 2, y + (i < 12 ? 0 : 8) + (b >> 2) * 4, 2, 2 + (b & 2), b & 1); return f;
  }
}
