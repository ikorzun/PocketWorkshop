// Материалы заднего моста: крашеное литьё, шлифованные зубья, асфальт на ленте, лёд, масло, резиновая утка.
import * as T from '../../vendor/three.js';
import { caps, loadCaps, matcap, paint, texture } from '../materials.js';

if (!caps.blackAlu) await loadCaps(new URL('../../img/matcaps-watch.webp', import.meta.url).href, ['lacquer', 'ruby', 'rhodium', 'gilt', 'polish', 'satin', 'blueSteel', 'redAlu', 'blackAlu'], 3);
const PI = Math.PI, TAU = PI * 2, FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif';
let seed = 29; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// прозрачность по-взрослому: в лоб стенка почти не видна, по краям остаётся контур
const thin = (m, key) => { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace(/vec3 outgoingLight=([^;]*);/, 'vec3 outgoingLight=$1;if(opacity<.999){float fx=1.-abs(dot(normal,normalize(vViewPosition)));diffuseColor.a*=mix(1.,.25+2.6*fx*fx,(1.-opacity)/.8);}'); }; m.customProgramCacheKey = () => key + JSON.stringify(m.defines); return m; };

const road = icy => texture(256, 512, (g, w, h) => {
  g.fillStyle = '#4a4b4e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = 40 + rnd() * 110 | 0; g.fillStyle = `rgba(${v},${v},${v + 3},.5)`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); }
  g.strokeStyle = 'rgba(20,20,22,.55)'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 9; i++) g.lineTo(x += (rnd() - .5) * 46, y += 8 + rnd() * 18); g.stroke(); }
  g.fillStyle = '#f0ede2'; g.fillRect(icy ? 14 : w - 26, 0, 12, h); g.fillStyle = '#f2c230'; g.fillRect(w / 2 - 7, 60, 14, h / 2 - 40);
});
const ice = () => texture(256, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h); const edge = () => { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, k = 1 + Math.sin(a * 3 + 1) * .05 + Math.sin(a * 7) * .03, c = Math.cos(a), s = Math.sin(a), e = q => Math.sign(q) * Math.abs(q) ** .5; g.lineTo(w / 2 + e(c) * w * .46 * k, h / 2 + e(s) * h * .47 * k); } g.closePath(); }; edge(); const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#d9f2fb'); q.addColorStop(.45, '#a5d8ee'); q.addColorStop(.6, '#e9f9ff'); q.addColorStop(1, '#8fcbe6'); g.fillStyle = q; g.fill(); g.save(); edge(); g.clip();
  g.strokeStyle = 'rgba(255,255,255,.95)'; for (let k = 0; k < 9; k++) { let x = rnd() * w, y = rnd() * h; g.lineWidth = 1 + rnd() * 3; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 6; i++) g.lineTo(x += (rnd() - .5) * 90, y += (rnd() - .5) * 90); g.stroke(); } g.restore(); g.lineWidth = 7; g.strokeStyle = '#f7fdff'; edge(); g.stroke();
}, { repeat: false });
const spiral = () => texture(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, TAU); g.fill(); g.strokeStyle = '#1c1a1a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU * 2.6, r = 3 + i / 90 * 50; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.stroke(); }, { repeat: false });
const rope = () => { const t = texture(64, 64, (g, w) => { g.fillStyle = '#c23b2c'; g.fillRect(0, 0, w, w); g.strokeStyle = '#f3e6d0'; g.lineWidth = 12; for (let i = -1; i < 3; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 32, 64); g.stroke(); } }); t.repeat.set(26, 2); return t; };
const toothy = () => texture(4, 64, (g, w, h) => { const q = g.createLinearGradient(0, h, 0, 0); q.addColorStop(0, '#4a4b50'); q.addColorStop(.34, '#96979c'); q.addColorStop(.75, '#ececee'); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.fillRect(0, 0, w, h); }, { repeat: false });      // впадина между зубьями темнее вершины
const dial = () => texture(384, 384, (g, w) => { const c = w / 2; g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, w, w); g.strokeStyle = g.fillStyle = '#1b1b1d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 34px ${FACE}`; for (let i = 0; i <= 40; i++) { const a = (i - 20) / 20 * 2.3; g.lineWidth = i % 5 ? 3 : 6; g.beginPath(); g.moveTo(c + Math.sin(a) * 176, c - Math.cos(a) * 176); g.lineTo(c + Math.sin(a) * (i % 5 ? 160 : 148), c - Math.cos(a) * (i % 5 ? 160 : 148)); g.stroke(); if (!(i % 10)) g.fillText((i * .01).toFixed(1), c + Math.sin(a) * 118, c - Math.cos(a) * 118); } g.strokeStyle = '#1f9d4d'; g.lineWidth = 15; g.beginPath(); const p = k => (k - 20) / 20 * 2.3 - PI / 2; g.arc(c, c, 137, p(15), p(20)); g.stroke(); g.font = `600 26px ${FACE}`; g.fillText('mm', c, c + 74); g.font = `700 22px ${FACE}`; g.fillText('BACKLASH', c, c + 112); }, { repeat: false });

/* ---------- счётчики оборотов: три окошка, цифры меняются на ходу ---------- */
const CW = 1024, CH = 116, board = document.createElement('canvas'); board.width = CW; board.height = CH;
export const COUNT = { tex: null, last: '' };
export function counts(list) {
  const key = list.join('|'); if (key === COUNT.last || !COUNT.tex) return; COUNT.last = key; const g = board.getContext('2d'); g.fillStyle = '#d8d6ce'; g.fillRect(0, 0, CW, CH); g.textBaseline = 'middle';
  ['LEFT', 'RING GEAR', 'RIGHT'].forEach((n, i) => { const x = [18, 366, 714][i], w = 292, t = list[i], cut = 118; g.fillStyle = '#26282c'; g.font = `800 ${n.length > 6 ? 30 : 34}px ${FACE}`; g.textAlign = 'left'; if (n.length > 6) { g.fillText('RING', x, 40); g.fillText('GEAR', x, 76); } else g.fillText(n, x, 58, cut - 8);
    g.fillStyle = '#141416'; g.beginPath(); g.roundRect(x + cut - 8, 10, w - cut + 8, CH - 20, 10); g.fill(); const q = g.createLinearGradient(0, 10, 0, CH - 10); q.addColorStop(0, 'rgba(255,255,255,.02)'); q.addColorStop(.5, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,.02)'); g.fillStyle = q; g.fillRect(x + cut - 4, 12, w - cut, CH - 24); g.fillStyle = i === 1 ? '#ffd34d' : '#f7f6f1'; g.textAlign = 'right'; g.font = `800 82px ${FACE}`; g.fillText(t, x + w - 12, 62, w - cut - 12); });
  COUNT.tex.needsUpdate = true;
}

export function looks(M) {
  if (M.redHous) return; const met = (n, grain, o) => matcap(n, { grain, shade: [.56, .57, .6], ...o }), bump = M.red.bumpMap, belt = icy => matcap('stove', { map: road(icy), own: .82, shade: [.55, .55, .57] });
  M.polish ||= matcap('polish', { shade: [.6, .6, .62] }); COUNT.tex = new T.CanvasTexture(board); COUNT.tex.colorSpace = T.SRGBColorSpace; COUNT.tex.anisotropy = 8; COUNT.last = '';
  Object.assign(M, {      // red в имени — знак сборщику: литью нужна развёртка коробкой, иначе бугры разного размера
    redHous: thin(paint(0x1f5a6b, { bumpMap: bump, bumpScale: .12, shade: [.52, .54, .58] }), 'redHous'), redLid: thin(paint(0x1f5a6b, { shade: [.52, .54, .58] }), 'redLid'), redRim: thin(paint(0x1f5a6b, { shade: [.52, .54, .58] }), 'redRim'), clampS: met('zinc', 0, { tint: [.86, .84, .82] }),
    gearS: met('steel', [.1, .05, 30], { map: toothy(), tint: [1.2, 1.19, 1.18] }), forgeS: met('steel', [.1, .05, 30], { tint: [1.15, 1.13, 1.1] }), rollS: met('polish', 0, { tint: [1.05, 1.05, 1.08] }), cageS: met('brassSatin', 0, { tint: [1.05, .96, .86] }), shaftS: met('steel', [.16, .07, 30], { tint: [1.12, 1.12, 1.15] }), nutS: met('oxide', 0, { tint: [1.5, 1.4, 1.3] }),
    redIron: matcap('steel', { tint: [.74, .725, .71], shade: [.55, .55, .57], bumpMap: bump, bumpScale: .3 }), redCap: matcap('steel', { tint: [.82, .8, .785], shade: [.55, .55, .57], bumpMap: bump, bumpScale: .22 }), forkS: met('brassSatin', 0, { tint: [1.02, .98, .9] }), coilS: paint(0x2a2c31),
    redStand: paint(0x3b4048, { bumpMap: bump, bumpScale: .1 }), railS: met('zinc', 0, { tint: [.8, .79, .78] }), leverS: paint(0xc8352a), padS: matcap('rubber', { tint: [1.3, 1.3, 1.3], shade: [.6, .6, .6] }), beltL: belt(true), beltR: belt(false),
    iceS: matcap('porcelain', { map: ice(), transparent: true, depthWrite: false, tint: [1.02, 1.05, 1.08], shade: [.7, .75, .8], polygonOffset: true, polygonOffsetFactor: -2 }),
    tyreS: matcap('rubber', { tint: [1.12, 1.12, 1.14], shade: [.58, .58, .6] }), chalkS: matcap('porcelain', { tint: [1.02, 1.01, .97], shade: [.66, .66, .68] }), wheelS: paint(0xe8dcc0, { shade: [.62, .61, .6] }), chromeS: met('polish', 0),
    gaskS: matcap('porcelain', { tint: [.62, .42, .27], shade: [.55, .52, .5], bumpMap: bump, bumpScale: .1 }), motorS: paint(0xd98a1f), duckS: paint(0xffc91a, { shade: [.74, .66, .52] }), beakS: paint(0xf0641e, { shade: [.7, .6, .55] }), ropeS: matcap('porcelain', { map: rope(), shade: [.6, .58, .58] }), dizzyS: new T.MeshBasicMaterial({ map: spiral(), transparent: true }),
    oilS: matcap('porcelain', { transparent: true, opacity: .8, depthWrite: false, tint: [.86, .5, .1], shade: [.7, .62, .5] }), dialS: matcap('porcelain', { map: dial(), shade: [.72, .72, .74] }), countS: matcap('porcelain', { map: COUNT.tex, shade: [.72, .72, .74] }),
  });
  M.beltL.map.repeat.set(1, 1); counts(['0.0', '0.0', '0.0']);
}
