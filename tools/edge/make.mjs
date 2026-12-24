// Проверка верхнего края в Safari на iPhone. Страницы сменяют друг друга сами, человек записывает экран, а цвет места за часами меряется потом по кадрам записи.
// Проверяется не вёрстка (она почти везде как в игре), а что было до этого: вид перехода, предыдущая страница, касание, новая вкладка.
// node tools/edge/make.mjs — собирает страницы рядом с собой. Открывать на телефоне: …/tools/edge/
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const dir = path.dirname(fileURLToPath(import.meta.url)), root = path.join(dir, '../..'), PAPER = '#fdfdfe';
const LOCK = 'html,body{height:100%;overflow:hidden;overscroll-behavior:none}';
const game = (app = PAPER, top = PAPER, h = 12) => `${LOCK}#app{position:fixed;inset:0;background:${app};touch-action:none;overflow:hidden}#c{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
.edge{position:fixed;left:0;right:0;height:16px;background-color:${PAPER};box-shadow:0 0 4px 1px ${PAPER};z-index:9;pointer-events:none}.top{top:0;height:${h}px;background-color:${top};box-shadow:0 0 4px 1px ${top}}.low{bottom:-11px}`;
const canvas = '<canvas id="c"></canvas>', wrap = (b, c = canvas, top = '<i class="edge top"></i>') => `<main id="app">${c}${b}</main>${top}<i class="edge low"></i>`;
const GAME = { css: game(), wrap: b => wrap(b) }, COLOR = { css: game('#ff9ecb', '#ffd60a'), wrap: b => wrap(b, ''), root: '#7fd4ff' };
const TOP = "const top_=()=>{const e=document.createElement('i');e.className='edge top';document.body.append(e);return e};";
const LIST = [
  { name: 'как в игре, открыта нажатием', ...GAME, stay: 3500 },
  { name: 'как в игре, обычный переход', ...GAME },
  { name: 'как в игре, переход с заменой', ...GAME, by: 'replace' },
  { name: 'как в игре, потом обновление', ...GAME, js: "if(!sessionStorage.edgeR){sessionStorage.edgeR=1;setTimeout(()=>location.reload(),1500);stop_=1}else{delete sessionStorage.edgeR;say('обновлена')}" },
  { name: 'цветные слои', ...COLOR },
  { name: 'без полосок', css: LOCK, wrap: b => `<main>${b}</main>` },
  { name: 'как в игре, после страницы без полосок', ...GAME },
  { name: 'высокая полоса', css: game(PAPER, PAPER, 64), wrap: b => wrap(b) },
  { name: 'обычная страница, липкая шапка', css: `header{position:sticky;top:0;height:64px;background:${PAPER};z-index:9}main{min-height:180vh}`, wrap: b => `<header></header><main>${b}</main>` },
  { name: 'страница знает обе темы', ...GAME, scheme: 'light dark' },
  { name: 'полоска появляется позже', css: game(), wrap: b => wrap(b, canvas, ''), stay: 3500, js: TOP + "setTimeout(()=>{top_();say('полоска есть')},1500);" },
  { name: 'полоска убрана и возвращена', ...GAME, stay: 4000, js: TOP + "setTimeout(()=>{document.querySelector('.top').remove();say('полоски нет');setTimeout(()=>{top_();say('полоска снова есть')},900)},1200);" },
  { name: 'сама игра', game: true, stay: 5000 },
  { name: 'проведи пальцем по экрану', ...GAME, touch: true, js: TOP + "addEventListener('touchend',()=>{say('спасибо, теперь не трогай');setTimeout(()=>{document.querySelector('.top').remove();say('полоски нет');setTimeout(()=>{top_();say('полоска снова есть');setTimeout(next,1800)},900)},1800)},{once:true});stop_=1;" },
  { name: 'как в игре, после касания', ...GAME },
  { name: 'цветные слои, после касания', ...COLOR },
  { name: 'нажми кнопку', ...GAME, tab: true, js: 'stop_=1;' },
  { name: 'как в игре, новая вкладка', ...GAME, stay: 3500 },
  { name: 'цветные слои, новая вкладка', ...COLOR },
  { name: 'как в игре, та же новая вкладка', ...GAME },
];
const N = LIST.length, url = n => (n > N ? 'end' : n) + '.html';
const BASE = `*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html{-webkit-text-size-adjust:100%}body{margin:0;color:#000;font:17px/1.35 -apple-system,"SF Pro Text",Inter,sans-serif}h1{margin:0;font-size:28px;line-height:1.15;letter-spacing:-.02em}p,ol{margin:0}
.b{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;padding:8px 14px;border-radius:25px;font-weight:600;color:#fff;background:#0088ff;text-decoration:none}.b:active{opacity:.7}.b:focus-visible{outline:3px solid #0088ff;outline-offset:2px}`;
const SAY = `.say{position:absolute;left:24px;right:24px;top:30vh;text-align:center;display:grid;gap:8px}.say b{font-size:92px;line-height:1;letter-spacing:-.04em}.say .b{margin-top:14px}#s{min-height:24px;font-weight:600}`;
const head = (title, css, { scheme = 'only light', root = PAPER } = {}) => `<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><title>${title}</title><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="${scheme}"><meta name="theme-color" content="${PAPER}">
<style>html{color-scheme:${scheme}}html,body{background:${root}}${BASE}
${css}</style></head>`;
const TEXT = 'main{min-height:100vh;min-height:100dvh;padding:28px 24px max(env(safe-area-inset-bottom),14px);display:flex;flex-direction:column;gap:16px;max-width:520px;margin:auto}ol{padding-left:24px;display:grid;gap:10px}#warn{padding:14px 16px;border-radius:18px;background:#fff1d6;color:#5c3b00}[hidden]{display:none!important}.b{margin-top:auto}';
LIST.forEach((v, i) => {
  const n = i + 1, by = LIST[n]?.by || 'assign', go = `const next=()=>location.${by}('${v.game ? 'tools/edge/' : ''}${url(n + 1)}');`;
  if (v.game) {      // настоящая страница игры: адреса считаются от корня сайта, через пять секунд — дальше
    const html = fs.readFileSync(`${root}/index.html`, 'utf8').replace('<head>', '<head><base href="../../"><meta name="robots" content="noindex">').replace('</body>', `<script>${go}setTimeout(next,${v.stay})</script></body>`);
    if (!html.includes('<base') || !html.includes('setTimeout(next')) throw new Error('index.html изменился, копия игры не собралась');
    return fs.writeFileSync(`${dir}/${n}.html`, html);
  }
  const body = `<div class="say"><b>${n}</b><p>из ${N}: ${v.name}</p><p id="s"></p>${v.tab ? `<a class="b" target="_blank" rel="opener" href="${url(n + 1)}">Открыть новую вкладку</a>` : ''}</div>`;
  fs.writeFileSync(`${dir}/${n}.html`, `${head(`${n} из ${N}`, SAY + v.css, v)}
<body>${v.wrap(body)}
<script>${go}let stop_=0;const say=t=>{document.getElementById('s').textContent=t};
{const c=document.getElementById('c'),g=c&&c.getContext('webgl2');if(g){const d=()=>{g.clearColor(253/255,253/255,254/255,1);g.clear(g.COLOR_BUFFER_BIT);requestAnimationFrame(d)};d()}}
${v.js || ''}
if(!stop_)setTimeout(next,${v.stay || 2500});</script></body></html>
`);
});
fs.writeFileSync(`${dir}/index.html`, `${head('Запись верхнего края', TEXT)}
<body><main><h1>Запиши экран, страницы сменятся сами</h1>
<p id="warn" hidden>Сейчас включена светлая тема. Включи тёмную, иначе тени не будет.</p>
<ol><li>Включи запись экрана в Пункте управления.</li><li>Вернись сюда и нажми «Начать».</li><li>Дальше ничего не трогай. Дважды попрошу: на 14-й странице провести пальцем, на 17-й нажать кнопку.</li><li>Когда появится «Готово», останови запись и пришли видео в чат.</li></ol>
<p>Всё вместе займёт около минуты.</p><a class="b" href="1.html">Начать</a></main>
<script>const q=matchMedia('(prefers-color-scheme:dark)'),w=()=>{document.getElementById('warn').hidden=q.matches};w();q.addEventListener('change',w)</script></body></html>
`);
fs.writeFileSync(`${dir}/end.html`, `${head('Готово', TEXT)}
<body><main><h1>Готово, спасибо!</h1><p>Останови запись экрана и пришли видео в чат.</p><p>Эту вкладку можно закрыть.</p></main></body></html>
`);
console.log('страниц', N + 2);
