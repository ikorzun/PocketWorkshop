// «Энигма I»: проводка роторов и рефлектора как в настоящей машине (Crypto Museum, Wikipedia «Enigma rotor details»)
const N = 26, code = s => [...s].map(c => c.charCodeAt(0) - 65), m = x => ((x % N) + N) % N;
export const ROTOR = Object.fromEntries(Object.entries({ I: ['EKMFLGDQVZNTOWYHXUSPAIBRCJ', 'Q'], II: ['AJDKSIRUXBLHWTMCQGZNPYFVOE', 'E'], III: ['BDFHJLCPRTXVZNYEIWGAKMUSQO', 'V'], IV: ['ESOVPZJAYQUIRHXLNFTGKDCMWB', 'J'], V: ['VZBRGITYUPSDNHLXAWMJQOFECK', 'Z'] }).map(([k, [w, n]]) => { const f = code(w), b = []; f.forEach((y, x) => { b[y] = x; }); return [k, { f, b, notch: code(n)[0] }]; }));
const REF = code('YRUHQSLDPXNGOKMIEBFZCWVJAT');

export class Cipher {
  constructor(set = ['I', 'II', 'III'], plugs = '', rings = [0, 0, 0]) { this.r = set.map(k => ROTOR[k]); this.rings = rings; this.pos = [0, 0, 0]; this.plug = [...Array(N).keys()]; for (const p of plugs.split(' ').filter(Boolean)) { const [a, b] = code(p); this.plug[a] = b; this.plug[b] = a; } }
  // шаг роторов до замыкания лампы; средний иногда шагает дважды подряд — так устроены собачки
  step() { const p = this.pos, [, M, R] = this.r, mid = p[1] === M.notch, right = p[2] === R.notch; if (mid) p[0] = m(p[0] + 1); if (mid || right) p[1] = m(p[1] + 1); p[2] = m(p[2] + 1); return [mid, mid || right, true]; }
  // путь тока: номера контактов на каждой границе, справа налево и обратно
  trace(k) {
    const o = [], pass = (i, x, back) => { const s = this.pos[i] - this.rings[i], y = m(this.r[i][back ? 'b' : 'f'][m(x + s)] - s); o.push(y); return y; };
    let x = this.plug[k]; o.push(x); x = pass(2, x); x = pass(1, x); x = pass(0, x); x = REF[x]; o.push(x); x = pass(0, x, true); x = pass(1, x, true); x = pass(2, x, true); return { via: o, out: this.plug[x], plugged: [k !== this.plug[k], x !== this.plug[x]] };
  }
  press(k) { this.step(); return this.trace(k); }
  run(text) { return code(text).map(k => String.fromCharCode(65 + this.press(k).out)).join(''); }
}
