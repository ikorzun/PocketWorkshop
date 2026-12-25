// Снимок для мгновенной камеры: полка мастерской на холсте 512 × 512, подпись маркером и проявление.
import * as T from '../../vendor/three.js';

const PI = Math.PI, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- почерк ----------
   Буквы маркером, одной линией: так подпись одинакова на всех телефонах. Клетка: 10 в высоту, y вниз; «~» — плавная линия */
const HAND = Object.fromEntries(`A 7 0,10 3.5,0 7,10|1.4,6.6 5.7,6.3
B 6 0,0 0,10|~0,0 3.5,0 5,2.2 3.5,4.6 0,4.8|~0,4.8 4.5,4.8 6,7.4 4,10 0,10
C 6 ~6,1.6 4,0 1.4,1.2 0,5 1.2,8.8 3.8,10 6,8.6
D 6.4 0,0 0,10|~0,0 3.6,.4 6.4,4.6 4,9.2 0,10
E 5 5,0 0,0 0,10 5,10|0,5 4,4.8
F 5 5,0 0,0 0,10|0,5 4,4.8
G 6.6 ~6,1.6 4,0 1.4,1.2 0,5 1.2,8.8 3.8,10 6.2,8.8 6.4,5.8|6.6,5.8 3.8,5.8
H 6 0,0 0,10|6,0 6,10|0,5.1 6,4.8
I 1 .5,0 .5,10
J 5 ~4.5,0 4.6,7 3.2,10 .8,9.4 0,7.6
K 6 0,0 0,10|5.6,0 .2,5.6|1.8,4.2 6,10
L 5 0,0 0,10 5,10
M 8 0,10 .8,0 4,6.6 7.2,0 8,10
N 6.4 0,10 0,0 6.4,10 6.4,0
O 7 ~3.6,0 1,1.2 0,5 1,8.8 3.5,10 6,8.8 7,5 6,1.2 3.4,0
P 5.6 0,0 0,10|~0,0 4,0 5.6,2.8 4,5.4 0,5.6
Q 7 ~3.6,0 1,1.2 0,5 1,8.8 3.5,10 6,8.8 7,5 6,1.2 3.4,0|4.4,7.4 7,10.6
R 6 0,0 0,10|~0,0 4,0 5.6,2.8 4,5.4 0,5.6|2.4,5.6 6,10
S 5.6 ~5.4,1.4 3.4,0 .8,.8 .6,3.4 3,4.8 5.2,6.2 5.2,8.8 2.8,10 0,8.8
T 6.2 0,0 6.2,0|3.1,0 3.1,10
U 6.4 ~0,0 0,6.4 1.2,9.4 3.2,10 5.4,9 6.4,6 6.4,0
V 6.6 0,0 3.4,10 6.6,0
W 9 0,0 2.2,10 4.5,3 6.8,10 9,0
X 6.2 0,0 6.2,10|6,0 0,10
Y 6.2 0,0 3.1,5|6.2,0 2.4,10
Z 6 0,0 6,0 0,10 6,10
0 6 ~3,0 .8,1.4 0,5 .8,8.6 3,10 5.2,8.6 6,5 5.2,1.4 2.8,0
1 2.4 0,2 2,0 2,10
2 5.6 ~.2,2.4 1.2,.4 3.2,0 5.2,1.4 5,3.8 0,10|0,10 5.6,10
3 5.4 ~.2,1 2.4,0 4.8,1 4.4,3.8 1.8,4.8|~1.8,4.8 5,5.6 5.2,8.4 2.6,10 0,9
4 6 4.2,10 4.2,0 0,6.8 6,6.8
5 5.4 4.8,0 .8,0 .4,4.4|~.4,4.4 3.4,3.6 5.4,6.2 4.4,9.2 1.8,10 0,9
6 5.6 ~4.6,.2 1.6,2.4 0,6.4 1,9.4 3.2,10 5.4,8.4 4.8,5.6 2.4,5 .2,7
7 5.4 0,0 5.4,0 1.6,10
8 5.6 ~2.8,4.6 .8,3 1.2,.6 3,0 4.8,1 4.6,3.2 2.8,4.6 .4,6.4 .2,8.8 2.8,10 5.4,8.8 5.2,6.4 2.8,4.6
9 5.6 ~5.2,3 3.8,5 1,4.4 .4,1.8 2.4,0 4.8,.8 5.4,3.4 5,7 3.4,10
& 7 ~6.6,10 1.6,3.4 1.6,.8 3.2,0 4.4,1.4 3.6,3.6 .6,6 .4,8.8 2.8,10 5.4,8.6 6.6,5.6
- 3.4 0,5.4 3.4,5.2
. .6 0,9.6 .3,10
' 1 .7,0 .1,2.4
? 5 ~0,1.8 1.4,0 4,.2 5,2.2 3.4,4.6 2.4,7|2.4,9.7 2.5,10`.split('\n').map(l => { const [c, w, ...p] = l.split(' '); return [c, { w: +w, s: p.join(' ').split('|').map(q => ({ soft: q[0] === '~', p: q.replace('~', '').split(' ').map(a => a.split(',').map(Number)) })) }]; }));
const clean = s => s.toUpperCase().replace(/[’‘`]/g, "'"), wide = s => [...s].reduce((a, c) => a + (HAND[c]?.w ?? 3.4) + 2.7, -2.7);
// строка маркером: h — рост букв, max — сколько места по ширине; at 0 — от x вправо, .5 — по середине, 1 — влево от x
export function scribble(g, text, x, y, h, max, at = 0, seed = 7, pen = .105) {
  const s = clean(text), r = rng(seed), n = wide(s), k = Math.min(h / 10, max / n); x -= n * k * at; g.lineCap = g.lineJoin = 'round';
  for (const c of s) {
    const q = HAND[c]; if (!q) { x += (3.4 + 2.7) * k; continue; }
    g.save(); g.translate(x, y + (r() - .5) * k * .9); g.rotate((r() - .5) * .07 - .02); const z = k * (.96 + r() * .08); g.scale(z, z); g.lineWidth = pen * 10 * (.92 + r() * .16);
    for (const { soft, p } of q.s) { g.beginPath(); g.moveTo(...p[0]); if (!soft || p.length < 3) for (const a of p.slice(1)) g.lineTo(...a); else { for (let i = 1; i < p.length - 1; i++) { const e = i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; g.quadraticCurveTo(p[i][0], p[i][1], e[0], e[1]); } } g.stroke(); }
    g.restore(); x += (q.w + 2.7) * k;
  }
}

/* ---------- кого снимать ---------- */
const files = new Map();
function thumb(id) {      // картинка с полки; не пришла — снимем без неё
  if (!files.has(id)) files.set(id, (async () => { const p = new Image(); p.src = new URL(`../../img/${id}.webp`, import.meta.url).href; try { await p.decode(); return p; } catch { files.delete(id); return null; } })());
  return files.get(id);
}
// очередь снимков: каждая собранная вещь отдельно, между ними пары; собрана одна камера — она сама и силуэты соседей
export function scenes() {
  const all = window.CFG?.engines || [], built = window.game?.purse?.built, has = all.filter(e => built?.has(e.id)), mine = has.filter(e => e.id !== 'camera'), me = all.find(e => e.id === 'camera');
  if (!mine.length) { const next = all.filter(e => e.id !== 'camera' && !built?.has(e.id)).slice(0, 2); return [{ list: [me].filter(Boolean), dark: next, name: 'Self portrait' }, { list: [me].filter(Boolean), dark: next.slice().reverse(), name: 'Who is next?' }]; }
  const out = []; mine.forEach((e, i) => { out.push({ list: [e], name: e.name }); if (i % 2 && mine.length > 1) out.push({ list: [mine[i - 1], e], name: 'My shelf' }); });
  if (mine.length > 2) out.push({ list: mine.slice(-3), name: 'The whole gang' }); if (me) out.push({ list: [me], name: 'Self portrait' }); return out;
}

/* ---------- сцена на полке ---------- */
const W = 512, FLOOR = 412;
const glowAt = (g, x, y, r, c, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
function boards(g, y0, y1, base, r, lines) {      // доски задней стенки или кромка полки: волокна вдоль
  g.fillStyle = base; g.fillRect(0, y0, W, y1 - y0); g.save(); g.beginPath(); g.rect(0, y0, W, y1 - y0); g.clip();
  for (let i = 0; i < lines; i++) { const y = y0 + r() * (y1 - y0), a = 1 + r() * 5, f = .6 + r(), p = r() * 6; g.strokeStyle = r() < .6 ? 'rgba(52,24,8,.22)' : 'rgba(255,206,140,.16)'; g.lineWidth = .6 + r() * 2; g.beginPath(); for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin(x / W * 6.28 * f + p) * a); g.stroke(); } g.restore();
}
const PROPS = [      // что стоит в глубине, не в фокусе
  g => { [['#b8862f', 30, 176], ['#7d2f22', 26, 196], ['#2f4a4c', 34, 168], ['#d8c39a', 22, 186]].reduce((x, [c, w, h]) => { g.fillStyle = c; g.fillRect(x, FLOOR - 26 - h, w, h); g.fillStyle = 'rgba(255,235,200,.35)'; g.fillRect(x + 4, FLOOR - h, w - 8, 5); return x + w + 2; }, 14); g.fillStyle = '#a5512e'; g.beginPath(); g.moveTo(420, FLOOR - 104); g.lineTo(500, FLOOR - 104); g.lineTo(488, FLOOR - 26); g.lineTo(432, FLOOR - 26); g.fill(); g.fillStyle = '#4c6b38'; for (const [x, y, a] of [[440, 268, -.7], [462, 246, -.1], [486, 262, .6], [452, 232, -.35], [478, 236, .3]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 13, 50, 0, 0, 7); g.fill(); g.restore(); } },
  g => { g.fillStyle = 'rgba(214,226,214,.55)'; g.fillRect(26, FLOOR - 128, 70, 102); g.fillStyle = '#c9a24a'; g.fillRect(22, FLOOR - 142, 78, 18); g.strokeStyle = '#8d3a22'; g.lineWidth = 9; for (const [x, a] of [[44, -14], [60, 4], [76, 16]]) { g.beginPath(); g.moveTo(x, FLOOR - 60); g.lineTo(x + a, FLOOR - 208); g.stroke(); } g.fillStyle = '#2f4a4c'; g.beginPath(); g.arc(446, FLOOR - 86, 58, 0, 7); g.fill(); g.fillStyle = '#efe3c4'; g.beginPath(); g.arc(446, FLOOR - 86, 46, 0, 7); g.fill(); g.strokeStyle = '#3a2618'; g.lineWidth = 6; g.beginPath(); g.moveTo(446, FLOOR - 118); g.lineTo(446, FLOOR - 86); g.lineTo(470, FLOOR - 74); g.stroke(); },
  g => { g.fillStyle = '#3d5a50'; g.fillRect(400, FLOOR - 150, 96, 124); g.fillStyle = '#d8b25c'; g.fillRect(412, FLOOR - 120, 72, 34); g.fillStyle = '#7a3a22'; g.beginPath(); g.moveTo(28, FLOOR - 26); g.lineTo(44, FLOOR - 170); g.lineTo(88, FLOOR - 170); g.lineTo(104, FLOOR - 26); g.fill(); glowAt(g, 66, FLOOR - 190, 90, 'rgba(255,214,130,.9)'); },
];
// p — картинка, стоит на полке низом; dark — силуэт того, что ещё не собрано
function stand(g, p, x, y, w, h, { dark, dim = 0 } = {}) {
  const k = Math.min(w / p.width, h / p.height), a = p.width * k, b = p.height * k, c = canvas(Math.ceil(a), Math.ceil(b)), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(p, 0, 0, a, b); q.globalCompositeOperation = 'source-atop';
  if (dark) { q.fillStyle = '#23150d'; q.globalAlpha = .93; q.fillRect(0, 0, a, b); } else { const s = q.createLinearGradient(0, 0, a, b * .5); s.addColorStop(0, 'rgba(255,208,130,.20)'); s.addColorStop(.5, 'rgba(120,60,20,.10)'); s.addColorStop(1, 'rgba(40,16,8,.42)'); q.fillStyle = s; q.fillRect(0, 0, a, b); if (dim) { q.fillStyle = `rgba(48,26,14,${dim})`; q.fillRect(0, 0, a, b); } }
  g.save(); g.translate(x, y); g.save(); g.scale(1, .13); glowAt(g, a * .07, 0, a * .62, 'rgba(24,8,0,.85)'); glowAt(g, 0, 0, a * .44, 'rgba(16,4,0,.9)'); g.restore(); g.drawImage(c, -a / 2, -b + 3); g.restore();
}
export async function picture(scene, seed) {
  const [list, dark] = await Promise.all([scene.list, scene.dark || []].map(l => Promise.all(l.map(e => thumb(e.id))))), r = rng(seed * 7919 + 13), c = canvas(W, W), g = c.getContext('2d'), n = list.filter(Boolean), m = dark.filter(Boolean);
  // задний план рисуем мелко и растягиваем: сам собой выходит не в фокусе
  const back = canvas(W, W), b = back.getContext('2d'); boards(b, 0, W, '#8a5a34', r, 90); for (let x = 60 + r() * 40; x < W; x += 118) { b.fillStyle = 'rgba(30,12,4,.55)'; b.fillRect(x, 0, 5, W); b.fillStyle = 'rgba(255,214,150,.2)'; b.fillRect(x + 5, 0, 3, W); }
  glowAt(b, 120, 60, 420, 'rgba(255,214,140,.85)'); const low = b.createLinearGradient(0, 0, 0, W); low.addColorStop(0, 'rgba(20,8,2,.75)'); low.addColorStop(.16, 'rgba(20,8,2,.1)'); low.addColorStop(.55, 'rgba(20,8,2,0)'); low.addColorStop(1, 'rgba(20,8,2,.6)'); b.fillStyle = low; b.fillRect(0, 0, W, W); PROPS[seed % PROPS.length](b);
  const s = canvas(72, 72); s.getContext('2d').drawImage(back, 0, 0, 72, 72); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, W, W);
  // полка: доска в перспективе и её кромка
  boards(g, 372, 440, '#a8703c', r, 46); const top = g.createLinearGradient(0, 372, 0, 440); top.addColorStop(0, 'rgba(40,16,4,.72)'); top.addColorStop(.5, 'rgba(40,16,4,.12)'); top.addColorStop(1, 'rgba(255,220,160,.18)'); g.fillStyle = top; g.fillRect(0, 372, W, 68);
  boards(g, 440, 486, '#7a4a26', r, 26); g.fillStyle = 'rgba(255,222,168,.55)'; g.fillRect(0, 439, W, 2.5); const under = g.createLinearGradient(0, 440, 0, 512); under.addColorStop(0, 'rgba(20,6,0,.05)'); under.addColorStop(.62, 'rgba(20,6,0,.4)'); under.addColorStop(.64, 'rgba(12,4,0,.94)'); under.addColorStop(1, 'rgba(12,4,0,1)'); g.fillStyle = under; g.fillRect(0, 440, W, 72); glowAt(g, 130, 400, 260, 'rgba(255,214,140,.34)');
  m.forEach((p, i) => { const f = canvas(150, 150), q = f.getContext('2d'); q.scale(150 / W, 150 / W); stand(q, p, i ? 432 : 84, 398, 210, 220, { dark: true }); g.drawImage(f, 0, 0, W, W); });
  if (n.length === 1) stand(g, n[0], m.length ? 256 : 252 + r() * 16, 420, m.length ? 300 : 392, m.length ? 270 : 318); else if (n.length === 2) { stand(g, n[0], 168, 404, 262, 258, { dim: .16 }); stand(g, n[1], 338, 424, 286, 280); } else if (n.length > 2) { stand(g, n[0], 118, 402, 214, 226, { dim: .2 }); stand(g, n[2], 398, 402, 214, 226, { dim: .2 }); stand(g, n[1], 258, 426, 250, 262); }
  if (n.length && m.length) { g.save(); g.fillStyle = 'rgba(255,240,210,.9)'; for (const x of m.length > 1 ? [84, 432] : [84]) { g.strokeStyle = 'rgba(255,236,200,.85)'; scribble(g, '?', x, 262, 46, 60, .5, 3); } g.restore(); }
  // плёнка: чуть мягче, тёплые света, приподнятые тени, тёмные углы и засветка с края
  const soft = canvas(300, 300); soft.getContext('2d').drawImage(c, 0, 0, 300, 300); g.globalAlpha = .55; g.drawImage(soft, 0, 0, W, W); g.globalAlpha = 1;
  const wash = (op, c, a) => { g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = c; g.fillRect(0, 0, W, W); }; wash('soft-light', '#ffd89a', .55); wash('screen', '#3a2430', .3); wash('multiply', '#fff0d2', .8); g.globalAlpha = 1;
  g.globalCompositeOperation = 'multiply'; const v = g.createRadialGradient(256, 244, 150, 256, 256, 372); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(1, 'rgba(104,66,52,1)'); g.fillStyle = v; g.fillRect(0, 0, W, W);
  g.globalCompositeOperation = 'screen'; const leak = g.createLinearGradient(W, 80, W - 130, 130); leak.addColorStop(0, 'rgba(255,120,40,.42)'); leak.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = leak; g.fillRect(0, 0, W, W); g.globalCompositeOperation = 'source-over';
  const cap = canvas(704, 184), q = cap.getContext('2d'), d = new Date(), M = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' '); q.strokeStyle = '#2a3347'; scribble(q, scene.name, 40, 38, 58, 590, 0, seed + 5, .115); q.strokeStyle = '#8b3a2a'; scribble(q, `${d.getDate()} ${M[d.getMonth()]} ${d.getFullYear()}`, 660, 124, 32, 300, 1, seed + 9, .12);
  return { image: c, cap, name: scene.name };
}

/* ---------- проявление ----------
   k 0 — глухая серо-зелёная эмульсия; дальше проступают тени, потом контраст и цвет, пятнами и не везде сразу */
const NOISE = 'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}';
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = ''; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; };
export class Film {
  constructor() {
    const one = canvas(8, 8); this.map = tex(one); this.cap = tex(one); this.k = { value: 0 }; this.seed = { value: 1 }; this.light = { value: 0 };
    const vert = 'varying vec2 u;varying vec3 n,p;void main(){u=uv;vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*q;}', gloss = 'vec3 N=normalize(n),V=normalize(-p),R=reflect(-V,N);float sheen=smoothstep(.55,1.,dot(R,normalize(vec3(-.5,.62,.6))))*.2+pow(1.-abs(dot(N,V)),3.)*.18;';
    this.image = new T.ShaderMaterial({ transparent: true, uniforms: { map: { value: this.map }, k: this.k, seed: this.seed, light: this.light }, vertexShader: vert, fragmentShader: `uniform sampler2D map;uniform float k,seed,light;varying vec2 u;varying vec3 n,p;${NOISE}
void main(){vec3 c=texture2D(map,u).rgb;float m=n2(u*3.3+seed)*.7+n2(u*9.+seed*1.7)*.3,e=1.-smoothstep(0.,.16,min(min(u.x,1.-u.x),min(u.y,1.-u.y))),d=clamp(k*1.42-.3*m-.12*e,0.,1.);
c=pow(c,vec3(1.-light*.34))*(1.+light*.16);float l=dot(c,vec3(.3,.59,.11)),g=smoothstep(.04,.6,d);vec3 blank=vec3(.55,.6,.545)+(m-.5)*.03,early=mix(blank,vec3(.3,.42,.4)*(.5+l*1.35),g*.9),late=mix(vec3(l)*vec3(1.04,1.,.86),c,smoothstep(.45,1.,d));
c=mix(early,late,smoothstep(.34,.95,d));${gloss}gl_FragColor=vec4(c+sheen*(1.-c),1.);}` });
    this.note = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { map: { value: this.cap }, k: this.k }, vertexShader: vert, fragmentShader: 'uniform sampler2D map;uniform float k;varying vec2 u;varying vec3 n,p;void main(){vec4 c=texture2D(map,u);gl_FragColor=vec4(c.rgb/max(c.a,.02),c.a*.92*smoothstep(0.,.06,(k-.86)*7.4-u.x));}' });
    this.note.uniforms.map.value.premultiplyAlpha = true;
  }
  // новый снимок в рамку: холсты меняются, текстуры те же
  set(shot, seed) { for (const [t, c] of [[this.map, shot.image], [this.cap, shot.cap]]) { if (t.image.width !== c.width) t.dispose(); t.image = c; t.needsUpdate = true; } this.seed.value = seed % 17 + 1; }
}
