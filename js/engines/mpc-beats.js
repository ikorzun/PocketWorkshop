// Драм-машина: шестнадцать звуков, уроки и готовый бит. Такт — 16 шагов, рисунок — два такта. Ноты в полутонах от записанной: бас от до большой октавы, аккорд от Cm7.
export const PADS = [['mkick', 'Kick', .85], ['msnare', 'Snare', .74], ['mhat', 'Hat', .72], ['mopen', 'Open hat', .5], ['mrim', 'Rim', .7], ['mclap', 'Clap', .6], ['mshaker', 'Shaker', .62], ['mcow', 'Cowbell', .34], ['mtom', 'Low tom', .64], ['mtomhi', 'High tom', .64], ['mcrash', 'Crash', .42], ['mride', 'Ride', .5], ['mbass', 'Bass', .6], ['mchord', 'Chord', .46], ['mvox', 'Voice', .6], ['mscratch', 'Scratch', .52]].map(([snd, name, vol], i) => ({ i, snd, name, vol }));
export const STEPS = 32, SWING = .58, BASS = 12, CHORD = 13;
export const late = k => k % 2 ? SWING * 2 - 1 : 0;      // свинг: вторая из каждой пары шестнадцатых чуть опаздывает
// какую ноту возьмёт бас или аккорд на этом шаге: первый такт в до миноре, второй в фа
export const tuneAt = (pad, k) => pad === CHORD ? (k < 16 ? 0 : 5) : pad === BASS ? [0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 3, 3, 5, 5, -2, -2, 5, 5, 5, 5, 5, 5, 3, 3, 3, 3, -2, -2, -2, 0, -5, -2][k % STEPS] : 0;
// 16 LEVELS: один звук на всех пэдах, по ступеням минорной пентатоники
export const SCALE = [-12, -9, -7, -5, -2, 0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
export const BANKS = [['A', 'Main kit', 0], ['B', 'Low kit', -4], ['C', 'High kit', 4], ['D', 'Tiny kit', 9]];
export const LAYERS = [
  { pad: 0, steps: [0, 8, 16, 24], task: 'Tap the kick on one and three', done: 'Steady. Now the snare' },
  { pad: 1, steps: [4, 12, 20, 28], task: 'Snare on two and four', done: 'That makes heads nod' },
  { pad: 2, steps: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30], need: 13, task: 'Hats in between, twice as fast', done: 'Good. The bass finds its own notes' },
  { pad: 12, steps: [0, 6, 10, 16, 22, 26], task: 'Follow the light with the bass', done: 'That is a beat' },
];
export const empty = () => PADS.map(() => ({}));
// готовый бит: бочка с подхватом, малый с тихими призраками, хэты через раз слабее, бас за бочкой, аккорд в начале такта
export function demo() {
  const p = empty(), put = (pad, list) => { for (const [k, v, n] of list) p[pad][k] = [v, n ?? tuneAt(pad, k)]; };
  put(0, [[0, 1], [7, .7], [10, .95], [16, 1], [19, .62], [26, .95], [31, .5]]); put(1, [[4, 1], [9, .3], [12, 1], [15, .26], [20, 1], [25, .3], [28, 1], [30, .34]]);
  put(2, [...Array(16)].map((_, i) => [i * 2, i % 2 ? .52 : .82]).filter(([k]) => k !== 22).concat([[13, .34], [29, .34]])); put(3, [[22, .62]]); put(4, [[14, .4]]);
  put(12, [[0, 1, 0], [7, .7, 0], [10, .95, 3], [14, .75, -2], [16, 1, 5], [19, .7, 5], [23, .7, 3], [26, .95, -2], [30, .7, -5]]); put(13, [[0, .8, 0], [6, .42, 0], [16, .8, 5], [22, .42, 5]]); put(14, [[28, .5]]);
  return p;
}
export const count = p => p.reduce((n, q) => n + Object.keys(q).length, 0);
