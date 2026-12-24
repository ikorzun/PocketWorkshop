// Новолуния, полнолуния и затмения. Формулы из книги Ж. Меёса «Astronomical Algorithms», главы 47, 49 и 54.
const D = Math.PI / 180, sin = x => Math.sin(x * D), cos = x => Math.cos(x * D);
export const SYN = 29.530588861, YEAR = 365.24219, toJD = ms => ms / 864e5 + 2440587.5, fromJD = jd => new Date((jd - 2440587.5) * 864e5);

// Средние долготы Солнца и Луны и средняя аномалия Луны, градусы
export function sky(jd) {
  const d = jd - 2451545, L = 218.3164 + 13.17639648 * d, M = 134.9634 + 13.06499295 * d, S = 280.4665 + .98564736 * d, e = 297.8502 + 12.19074912 * d, g = 357.5291 + .98560028 * d;
  return { sun: S, moon: L + 6.289 * sin(M) + 1.274 * sin(2 * e - M) + .658 * sin(2 * e) + .214 * sin(2 * M) - .186 * sin(g), mean: L, M };
}
// k целое — новолуние, с половиной — полнолуние; счёт от 6 января 2000 года
export function syzygy(k) {
  const T = k / 1236.85, T2 = T * T, full = Math.abs(k % 1) > .25, E = 1 - .002516 * T, M = 2.5534 + 29.1053567 * k, m = 201.5643 + 385.81693528 * k + .0107582 * T2, F = 160.7108 + 390.67050284 * k - .0016118 * T2, O = 124.7746 - 1.56375588 * k + .0020672 * T2;
  let jd = 2451550.09766 + SYN * k + .00015437 * T2; const F1 = F - .02665 * sin(O);
  jd += (full ? -.4065 : -.4075) * sin(m) + (full ? .1727 : .1721) * E * sin(M) + .0161 * sin(2 * m) - .0097 * sin(2 * F1) + .0073 * E * sin(m - M) - .005 * E * sin(m + M) - .0023 * sin(m - 2 * F1) + .0021 * E * sin(2 * M);
  if (Math.abs(sin(F)) > .36) return { k, jd, full };
  const P = .207 * E * sin(M) + .0024 * E * sin(2 * M) - .0392 * sin(m) + .0116 * sin(2 * m) - .0073 * E * sin(m + M) + .0067 * E * sin(m - M) + .0118 * sin(2 * F1), Q = 5.2207 - .0048 * E * cos(M) + .002 * E * cos(2 * M) - .3299 * cos(m) - .006 * E * cos(m + M) + .0041 * E * cos(m - M);
  const g = Math.abs((P * cos(F1) + Q * sin(F1)) * (1 - .0048 * Math.abs(cos(F1)))), u = .0059 + .0046 * E * cos(M) - .0182 * cos(m) + .0004 * cos(2 * m) - .0005 * cos(M + m); let kind;
  if (full) kind = (1.0128 - u - g) / .545 > 1 ? 'Total' : (1.0128 - u - g) / .545 > 0 ? 'Partial' : (1.5573 + u - g) / .545 > 0 ? 'Penumbral' : null;
  else kind = g > 1.5433 + u ? null : g > .9972 ? 'Partial' : u < 0 ? 'Total' : u < .00464 * Math.sqrt(1 - g * g) ? 'Hybrid' : 'Annular';
  return { k, jd, full, kind };
}
export const lunation = jd => (jd - 2451550.09766) / SYN;
// ближайшее затмение после (dir = 1) или до (dir = −1) даты
export function eclipse(jd, dir = 1) { let k = Math.round(lunation(jd) * 2) / 2 - dir; for (let i = 0; i < 40; i++, k += dir / 2) { const s = syzygy(k); if (s.kind && (s.jd - jd) * dir > 0) return s; } return null; }
