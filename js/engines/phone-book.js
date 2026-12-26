// Телефонная книжка: номера, кто отвечает, слова голосов (подписи — слово в слово) и рисунки на бумаге
import * as T from '../../vendor/three.js';
import { host } from '../host.js';

export const SAY = {
  vptime: 'At the third stroke, it will be exactly now. Beep. Beep. Beep.', vpcake: 'Bakery. No? Wrong number, dear. But since you are here, have you eaten?', vpcat: 'Meow. This is the cat. The humans are out. Please leave a fish after the tone.',
  vpsleep: 'Hello? Do you know what time it is? No, really. I took the clock apart and now I can\'t tell.', vprobot: 'Hello, human. To prove you are not a robot, please turn the dial. Thank you. That was very convincing.', vpoper: 'Operator. I would connect you, but somebody has left three screws over.',
  vpnone: 'The number you have dialed is still in pieces. Please assemble it and try again.', vpcall: 'Good evening. We are calling about the spare screw you have left. We know which one.',
};
// номер → кто это в книжке, кто на проводе, что звучит: [звук, громкость, сколько секунд, подпись]
export const BOOK = [
  { n: '0', who: 'The operator', on: 'Operator', v: [['vpoper']] }, { n: '246', who: 'The time', on: 'The time', v: [['vptime']] }, { n: '359', who: 'The bakery', on: 'The bakery', v: [['vpcake']] }, { n: '472', who: 'The cat', on: 'The cat', v: [['vpcat']] },
  { n: '518', who: 'A sleepy man', on: 'A sleepy man', v: [['vpsleep']] }, { n: '603', who: 'A robot', on: 'A robot', v: [['vprobot']] }, { n: '777', who: 'Yourself', on: 'Yourself', busy: 1 },
  { n: '227', who: 'A singing fish', on: 'A singing fish', v: [['fsong1', .8, 16.25, 'A rubber fish is singing down the line']] }, { n: '888', who: 'A V8', on: 'A V8 engine', v: [['vcrank', .7, 1.5, 'Somebody turns a key'], ['vrev', .8, 4.7, 'It revs. That was the whole answer'], ['vidle', .8, 3.6, 'Eight cylinders, breathing']] }, { n: '135', who: 'A golden bird', on: 'A golden bird', v: [['esong1', .8, 11.8, 'A small golden bird, very clear']] },
  { n: '101', who: '', on: 'Nobody', v: [1, 2, 3].map(() => ['phstatic', .5, 0, 'Only static. And somebody knocking, far away']) },
];
export const find = d => BOOK.find(b => b.n === d);
const KEY = 'phone-book', seen = new Set();
export const reached = () => { const l = host.get(KEY); if (Array.isArray(l)) l.forEach(n => find(n) && seen.add(n)); return seen; };
export const reach = n => { const had = reached().has(n); if (!had) { seen.add(n); host.set(KEY, [...seen]); } return !had; };

/* ---------- бумага ---------- */
export const CW = 112, CH = 49; const S = 10, FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif', W = CW * S, H = CH * S;
const cv = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
let paper = null, tex = null;
export function sheet() { paper ||= cv(); if (!tex) { tex = new T.CanvasTexture(paper); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; draw(''); } return tex; }
// карандаш: цифры нарисованы штрихами, чтобы почерк был один на всех телефонах
const DIGIT = [[[.4, .02, .14, .3, .14, .7, .4, .99, .68, .7, .68, .3, .4, .02, .3, .08]], [[.22, .26, .5, .02, .47, .5, .46, 1]], [[.12, .26, .3, .03, .6, .08, .66, .34, .4, .68, .06, .97, .4, .93, .76, .96]], [[.12, .1, .45, 0, .66, .2, .34, .46, .7, .64, .52, .97, .08, .9]], [[.48, 0, .28, .34, .08, .64, .8, .61], [.6, .34, .56, 1]], [[.7, .03, .22, .05, .16, .44, .5, .38, .74, .64, .52, .97, .08, .9]], [[.62, .02, .26, .32, .12, .74, .4, 1, .7, .75, .46, .5, .15, .7]], [[.08, .07, .4, .04, .74, .04, .48, .5, .34, 1], [.22, .52, .62, .48]], [[.62, .14, .36, 0, .16, .2, .4, .46, .68, .74, .4, 1, .12, .76, .4, .46, .64, .2, .56, .06]], [[.66, .28, .4, .5, .14, .28, .4, .02, .65, .24, .6, .62, .48, 1]]];
function pencil(g, q, x, y, k, w) {
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = 'rgba(40,44,58,.94)'; g.lineWidth = w; g.beginPath(); const P = i => [x + q[i * 2] * k, y + q[i * 2 + 1] * k], n = q.length / 2; g.moveTo(...P(0));
  for (let i = 1; i < n - 1; i++) { const a = P(i), b = P(i + 1); g.quadraticCurveTo(...a, ...(i === n - 2 ? b : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])); } if (n === 2) g.lineTo(...P(1)); g.stroke();
}
export function draw(dialed) {
  if (!paper) return; const g = paper.getContext('2d'), R = reached(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#f7f1df'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
  g.fillStyle = '#2b3a55'; g.fillRect(0, 0, W, 98);      // шапка: полоска с набранными цифрами и счёт
  for (let i = 0; i < 3; i++) { g.fillStyle = '#fffdf4'; g.beginPath(); g.roundRect(22 + i * 84, 9, 76, 80, 8); g.fill(); }
  g.textAlign = 'center'; [...dialed].forEach((c, i) => { for (const q of DIGIT[c]) pencil(g, q, 33 + i * 84 + [0, 3, -2][i], 20 + [1, -2, 2][i], 60, 7.5); });
  g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = `600 50px ${FACE}`; g.fillText(`Reached ${R.size} of ${BOOK.length}`, W - 26, 52);
  const row = 64, y0 = 98 + 34; g.strokeStyle = '#c9bf9f'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(16, 98 + i * row + 2); g.lineTo(W - 16, 98 + i * row + 2); g.stroke(); } g.beginPath(); g.moveTo(W / 2, 108); g.lineTo(W / 2, H - 10); g.stroke();
  BOOK.forEach((b, i) => { const x = i < 6 ? 0 : W / 2, y = y0 + i % 6 * row, on = R.has(b.n), hid = !b.who && !on; g.textAlign = 'right'; g.fillStyle = '#b3261e'; g.font = `700 50px ${FACE}`; g.fillText(hid ? '?' : b.n, x + 116, y + 2); g.textAlign = 'left'; g.fillStyle = '#23262e'; g.font = `500 44px ${FACE}`; g.fillText(b.who || (on ? 'Nobody at all' : 'Not in the book'), x + 140, y + 2); if (on) pencil(g, [0, .45, .3, .95, .36, .8, 1, -.1], x + 500, y - 22, 40, 8); });
  tex.needsUpdate = true;
}
