// Мелодии для валика. Три пьесы на одном гребне: у каждого зубчика своя нота, на частые ноты по два зубчика, как у настоящих шкатулок.
// Запись: нота/длительность. Бас — аккорд и доли, на которых он начинается. Все авторы умерли больше 100 лет назад.
export const TEETH = 'A2 E3 G3 G#3 A3 B3 C4 D4 E4 F4 G4 G#4 A4 A4 B4 C5 C5 D5 D#5 E5 E5 F5'.split(' ');
const CH = { Am: 'A2 E3 A3', E: 'E3 G#3 B3', C: 'G3 C4 E4', G: 'G3 B3 D4', F: 'A3 C4 F4', C0: 'E3 G3 C4', A4: 'A2 E3 A3 C4', F4: 'A3 C4 A3 C4', AT: 'E4 A4 C5 E5' }, step = (n, k) => Array.from({ length: n }, (_, i) => i * k);
const by = (k, list) => list.split(' ').map((c, i) => [c, i * k]);
const SRC = [
  { name: 'Für Elise', by: 'Ludwig van Beethoven, 1810', len: 100, m: 'E5 D#5 E5 D#5 E5 B4 D5 C5 A4/3 C4 E4 A4 B4/3 E4 G#4 B4 C5/3 E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4/3 C4 E4 A4 B4/3 E4 C5 B4 A4/3 B4 C5 D5 E5/3 G4 F5 E5 D5/3 F4 E5 D5 C5/3 E4 D5 C5 B4/3 E5 D#5 E5 D#5 E5 B4 D5 C5 A4/3 C4 E4 A4 B4/3 E4 C5 B4 A4/9',
    b: [...[8, 20, 32, 44, 62, 79, 91].map(t => ['Am', t]), ...[14, 38, 68, 85].map(t => ['E', t]), ['C', 50], ['G', 56]] },
  { name: 'Silent Night', by: 'Franz Xaver Gruber, 1818', len: 72, m: 'G4/1.5 A4/.5 G4 E4/3 G4/1.5 A4/.5 G4 E4/3 D5/2 D5 B4/3 C5/2 C5 G4/3 A4/2 A4 C5/1.5 B4/.5 A4 G4/1.5 A4/.5 G4 E4/3 A4/2 A4 C5/1.5 B4/.5 A4 G4/1.5 A4/.5 G4 E4/3 D5/2 D5 F5/1.5 D5/.5 B4 C5/3 E5/3 C5 G4 E4 G4/1.5 F4/.5 D4 C4/6',
    b: by(3, 'C0 C0 C0 C0 G G C0 C0 F F C0 C0 F F C0 C0 G G C0 C0 C0 G C0 C') },
  { name: 'Swan Lake', by: 'Pyotr Tchaikovsky, 1876', len: 64, m: 'E5/4 A4 B4 C5 D5 E5/3 C5 E5/3 C5 E5/3 A4 C5 A4 F4 C5 A4/5 D5 C5 B4 E5/4 A4 B4 C5 D5 E5/3 C5 E5/3 C5 E5/3 A4 C5 A4 F4 C5 A4/8',
    b: by(4, 'A4 A4 A4 A4 A4 F4 A4 A4 A4 A4 A4 A4 A4 F4 A4 AT') },
];
const HZ = n => { const m = /([A-G]#?)(\d)/.exec(n); return 440 * 2 ** (['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].indexOf(m[1]) / 12 + +m[2] - 4 - .75); };
export const PITCH = TEETH.map(n => HZ(n) * 2);      // шкатулка звучит октавой выше записи
export const TUNES = SRC.map(s => {      // события: p — доля оборота, i — зубчик, v — громкость
  const ev = [], last = {}, add = (t, n, v) => { const own = TEETH.flatMap((x, i) => x === n ? [i] : []); if (!own.length) throw Error('нет зубчика ' + n); const i = own.sort((a, b) => (last[a] ?? -9) - (last[b] ?? -9))[0]; if (ev.some(e => e.n === n && Math.abs(e.t - t) < .01)) return; last[i] = t; ev.push({ t, n, i, v, p: t / s.len }); };
  let t = 0; for (const x of s.m.split(' ')) { const [n, d = 1] = x.split('/'); add(t, n, 1); t += +d; } if (Math.abs(t - s.len) > .001) throw Error(`${s.name}: длина ${t}`);
  for (const [c, at] of s.b) CH[c].split(' ').forEach((n, k) => add(at + k, n, .46));
  return { name: s.name, by: s.by, ev: ev.sort((a, b) => a.p - b.p) };
});
