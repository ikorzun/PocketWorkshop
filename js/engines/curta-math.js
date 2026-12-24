// Арифметика «Курты»: что делает один оборот ручки. Без графики, поэтому проверяется отдельно.
// Цифры лежат от младшей к старшей. Колёса умеют крутиться только вперёд: вычитание — это прибавление дополнения до девяти и единица в конце.
export const SET = 8, RES = 11, CNT = 6;

// Ряд колёс d, каретка на позиции pos, add(k) — цифра на оси k. Каждый шаг: колесо n, ось k, зубьев от барабана s, перенос c
export function drive(d, pos, add, minus) {
  const steps = [], out = d.slice(); let c = minus ? 1 : 0;
  for (let n = pos, k = 0; n < d.length; n++, k++) { const s = minus ? 9 - add(k) : add(k), v = d[n] + s + c; steps.push({ n, k, s, c }); out[n] = v % 10; c = v > 9 ? 1 : 0; }
  return { steps, out };
}
// Один оборот: результат ± установка × 10^позиция, счётчик ± 1 в той же позиции. Рычаг реверса меняет направление счётчика
export function turnPlan({ set, res, cnt, pos, minus, rev }) {
  return { res: drive(res, pos, k => set[k] || 0, minus), cnt: drive(cnt, pos, k => k ? 0 : 1, minus !== rev) };
}
export const digits = (n, len) => Array.from({ length: len }, (_, i) => Number(BigInt(n) / 10n ** BigInt(i) % 10n));
export const number = d => d.reduceRight((a, v) => a * 10 + v, 0);
