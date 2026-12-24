// Проверка верхнего края в Safari на iPhone: отдельная страница на каждый вариант, потому что Safari решает, чем залить место за часами, один раз при загрузке.
// node tools/edge/make.mjs — собирает страницы рядом с собой. Открывать на телефоне: …/tools/edge/
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const dir = path.dirname(fileURLToPath(import.meta.url)), PAPER = '#fdfdfe';
const VIEW = 'width=device-width,initial-scale=1,viewport-fit=cover';
// как устроена игра: страница не прокручивается, закреплённый слой на весь экран, в нём сцена WebGL, по краям непрозрачные полоски
const LOCK = 'html,body{height:100%;overflow:hidden;overscroll-behavior:none}', FULL = `#app{position:fixed;inset:0;background:${PAPER};overflow:hidden}#c{position:absolute;inset:0;width:100%;height:100%}`;
const strip = (h, c = PAPER, extra = '') => `.top{position:fixed;left:0;right:0;top:0;height:${h}px;background-color:${c};z-index:9;${extra}}`, LOW = `.low{position:fixed;left:0;right:0;bottom:-11px;height:16px;background-color:${PAPER};z-index:9}`;
const GAME = { css: LOCK + FULL + strip(12, PAPER, `box-shadow:0 0 4px 1px ${PAPER};pointer-events:none`) + LOW, wrap: b => `<main id="app"><canvas id="c"></canvas>${b}</main><i class="top"></i><i class="low"></i>` };
const plain = b => `<main>${b}</main>`;
export const LIST = [
  { name: 'как в игре сейчас', ...GAME },
  { name: 'ничего не закреплено', css: LOCK + 'main{position:absolute;inset:0}.keys{position:absolute}', wrap: plain },
  { name: 'высокая шапка', css: LOCK + FULL + strip(64), wrap: b => `<main id="app"><canvas id="c"></canvas>${b}</main><header class="top"></header>` },
  { name: 'обычная страница, липкая шапка', css: `header{position:sticky;top:0;height:64px;background:${PAPER};z-index:9}main{min-height:180vh}`, wrap: b => `<header></header><main>${b}</main>` },
  { name: 'только слой со сценой', css: LOCK + '#c{position:fixed;inset:0;width:100%;height:100%}', wrap: b => `<canvas id="c"></canvas><main>${b}</main>` },
  { name: 'без захода под края', ...GAME, view: 'width=device-width,initial-scale=1' },
  { name: 'страница знает обе темы', ...GAME, scheme: 'light dark' },
  { name: 'без метки цвета темы', ...GAME, theme: '' },
  { name: 'страница прокручена', css: strip(64) + '.say{position:fixed}main{min-height:220vh;background:repeating-linear-gradient(#fdfdfe 0 60px,#e9f3ff 60px 120px)}', wrap: b => `<main>${b}</main><header class="top"></header>`, js: "addEventListener('load',()=>scrollTo(0,150));" },
  { name: 'окно поверх страницы', css: LOCK + `dialog{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;padding:0;background:${PAPER};color:inherit}dialog::backdrop{background:${PAPER}}`, wrap: b => `<dialog id="d">${b}</dialog>`, js: 'document.getElementById("d").showModal();document.activeElement.blur();' },
  { name: 'цветные слои', css: LOCK + '#app{position:fixed;inset:0;background:#ff9ecb;overflow:hidden}' + strip(12, '#ffd60a'), root: '#7fd4ff', ask: 'color', wrap: b => `<main id="app">${b}</main><i class="top"></i>` },
];
const BASE = `*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html{-webkit-text-size-adjust:100%}body{margin:0;color:#000;font:17px/1.3 -apple-system,"SF Pro Text",Inter,sans-serif}
h1{margin:0;font-size:28px;line-height:1.15;letter-spacing:-.02em}p{margin:0;color:rgba(60,60,67,.78)}
button,a.b{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;padding:8px 14px;border:0;border-radius:25px;font:600 17px/1.2 -apple-system,"SF Pro Text",Inter,sans-serif;color:#000;background:#e8e8ed;text-decoration:none;cursor:pointer}
.main{background:#0088ff!important;color:#fff!important}button:active,a.b:active{opacity:.7}button:focus-visible,a:focus-visible{outline:3px solid #0088ff;outline-offset:2px}`;
const ASK = `.say{position:absolute;left:24px;right:24px;top:27vh;text-align:center;display:grid;gap:8px}.say b{font-size:76px;line-height:1;letter-spacing:-.04em}
.keys{position:fixed;left:7%;width:86%;bottom:max(env(safe-area-inset-bottom),14px);display:grid;gap:8px;grid-template-columns:1fr 1fr;z-index:10}.keys[hidden]{display:none}.keys p{grid-column:1/-1;text-align:center;font-weight:600;color:#000;padding-bottom:4px}.sw::before{content:"";width:20px;height:20px;border-radius:50%;margin-right:9px;background:var(--c);box-shadow:0 0 0 1px rgba(0,0,0,.18)}`;
const head = (title, css, { view = VIEW, scheme = 'only light', theme = PAPER, root = PAPER } = {}) => `<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><title>${title}</title><meta name="robots" content="noindex"><meta name="viewport" content="${view}">${scheme && `<meta name="color-scheme" content="${scheme}">`}${theme && `<meta name="theme-color" content="${theme}">`}
<style>${scheme && `html{color-scheme:${scheme}}`}html,body{background:${root}}${BASE}
${css}</style></head>`;
const N = LIST.length;
LIST.forEach((v, i) => {
  const n = i + 1, keys = v.ask ? `<div class="keys" id="k1"><p>Какого цвета место за часами?</p><button class="sw" style="--c:#ffd60a" data-v="y">Жёлтое</button><button class="sw" style="--c:#ff9ecb" data-v="p">Розовое</button><button class="sw" style="--c:#7fd4ff" data-v="b">Голубое</button><button class="sw" style="--c:#c8c8cc" data-v="g">Другое</button></div><div class="keys" id="k2" hidden><p>Поверх цвета есть тёмная тень?</p><button data-v="0">Нет</button><button data-v="1">Есть</button></div>`
    : `<div class="keys" id="k1"><p>Есть тёмная тень за часами?</p><button data-v="0">Нет, чисто</button><button data-v="1">Есть тень</button></div>`;
  const body = `<div class="say"><b>${n}</b><p>из ${N}: ${v.name}</p></div>${keys}`;
  fs.writeFileSync(`${dir}/${n}.html`, `${head(`${n} из ${N}`, ASK + v.css, v)}
<body>${v.wrap(body)}
<script>${v.js || ''}
{const c=document.getElementById('c'),g=c&&c.getContext('webgl2');if(g){const d=()=>{g.clearColor(253/255,253/255,254/255,1);g.clear(g.COLOR_BUFFER_BIT);requestAnimationFrame(d)};d()}}
const old=(new URLSearchParams(location.search).get('a')||'').padEnd(${i},'?').slice(0,${i}),k2=document.getElementById('k2');let got='';
document.querySelectorAll('.keys button').forEach(b=>b.addEventListener('click',()=>{got+=b.dataset.v;if(k2&&got.length<2){document.getElementById('k1').hidden=true;k2.hidden=false;return}location.replace('${n === N ? 'end' : n + 1}.html?a='+old+got)}));
</script></body></html>
`);
});
fs.writeFileSync(`${dir}/index.html`, `${head('Тень за часами', `main{min-height:100vh;min-height:100dvh;padding:28px 24px max(env(safe-area-inset-bottom),14px);display:flex;flex-direction:column;gap:14px;max-width:520px;margin:auto}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:6px 0}.two figure{margin:0;text-align:center;font-weight:600}.pic{height:118px;border-radius:22px;box-shadow:0 0 0 1px rgba(0,0,0,.12);background:${PAPER};margin-bottom:8px;padding:15px 20px;display:flex;justify-content:space-between;font-size:15px}.dark{background:linear-gradient(#8c8c8c,#949494 20%,#c8c8c8 38%,${PAPER} 56%)}#warn{padding:14px 16px;border-radius:18px;background:#fff1d6;color:#5c3b00}#warn[hidden]{display:none}.b{margin-top:auto}`)}
<body><main><h1>Есть ли тень за часами?</h1>
<p>Здесь ${N} страниц. На каждой посмотри на самый верх экрана, где часы и батарея, и ответь, есть ли там тёмная тень.</p>
<div class="two"><figure><div class="pic"><span>9:41</span><span>5G</span></div>Чисто</figure><figure><div class="pic dark"><span>9:41</span><span>5G</span></div>Тень</figure></div>
<p id="warn" hidden>Сейчас включена светлая тема. Включи тёмную, иначе тени не будет ни на одной странице.</p>
<p>В конце будет готовый ответ: скопируй его и пришли мне.</p>
<a class="b main" href="1.html">Начать</a></main>
<script>const q=matchMedia('(prefers-color-scheme:dark)'),w=()=>{document.getElementById('warn').hidden=q.matches};w();q.addEventListener('change',w)</script></body></html>
`);
fs.writeFileSync(`${dir}/end.html`, `${head('Ответ готов', `main{padding:28px 24px max(env(safe-area-inset-bottom),14px);display:grid;gap:14px;max-width:520px;margin:auto}[hidden]{display:none!important}.row{display:grid;gap:8px}ul{list-style:none;margin:0;padding:4px 16px;border-radius:20px;background:#f2f2f7;font-size:15px}li a{display:flex;justify-content:space-between;gap:12px;padding:5px 0;color:inherit;text-decoration:none}li+li a{border-top:.5px solid rgba(60,60,67,.24)}li b{white-space:nowrap}li .ok{color:#0a7a2f}#info{font-size:13px;overflow-wrap:anywhere}#env{position:absolute;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}`)}
<body><i id="env"></i><main>
<section class="row" id="ask"><h1>Последний вопрос</h1><p>Открой на айфоне Настройки, затем Приложения, Safari. Найди там переключатель про окраску вкладок цветом сайта, по-английски Allow Website Tinting. Он включён?</p><button data-t="включён">Включён</button><button data-t="выключен">Выключен</button><button data-t="такого пункта нет">Такого пункта нет</button><button data-t="не смотрел">Пропустить</button></section>
<section class="row" id="done" hidden><h1>Готово, спасибо!</h1><p>Скопируй ответ и вставь его в чат. Можно и просто прислать снимок этого экрана.</p><button class="main" id="copy">Скопировать ответ</button><ul id="list"></ul><p id="info"></p><a class="b" href="index.html">Пройти ещё раз</a></section></main>
<script>
const names=${JSON.stringify(LIST.map(v => v.name))},a=(new URLSearchParams(location.search).get('a')||'').padEnd(${N + 1},'?'),C={y:'жёлтое',p:'розовое',b:'голубое',g:'другое'},$=i=>document.getElementById(i),mq=q=>matchMedia(q).matches?'да':'нет';
const word=c=>c==='0'?'чисто':c==='1'?'тень':'нет ответа',rows=names.map((n,i)=>[i+1,n,i<${N - 1}?word(a[i]):(C[a[i]]||'нет ответа')+', '+word(a[i+1])]);
const e=getComputedStyle($('env')),v=(navigator.userAgent.match(/Version\\/([\\d.]+)/)||[])[1]||navigator.userAgent;
const info=t=>['Safari '+v,'экран '+screen.width+'×'+screen.height,'страница '+innerWidth+'×'+innerHeight,'отступы '+e.paddingTop+' '+e.paddingBottom,'тёмная тема: '+mq('(prefers-color-scheme:dark)'),'меньше прозрачности: '+mq('(prefers-reduced-transparency:reduce)'),'больше контраста: '+mq('(prefers-contrast:more)'),'полный экран доступен: '+(document.fullscreenEnabled||document.webkitFullscreenEnabled?'да':'нет'),'окраска сайтом: '+t].join(', ');
let text='';$('list').append(...rows.map(([n,name,r])=>{const l=document.createElement('li'),k=document.createElement('a'),s=document.createElement('span'),b=document.createElement('b');k.href=n+'.html?a='+a.slice(0,n-1);s.textContent=n+'. '+name;b.textContent=r;if(/чисто/.test(r))b.className='ok';k.append(s,b);l.append(k);return l}));
document.querySelectorAll('[data-t]').forEach(b=>b.addEventListener('click',()=>{const t=info(b.dataset.t);$('info').textContent=t;text='Тень за часами\\n'+rows.map(r=>r[0]+'. '+r[1]+': '+r[2]).join('\\n')+'\\n'+t;$('ask').hidden=true;$('done').hidden=false;scrollTo(0,0)}));
$('copy').addEventListener('click',async()=>{let ok=true;try{await navigator.clipboard.writeText(text)}catch{ok=false}$('copy').textContent=ok?'Скопировано':'Не вышло, пришли снимок экрана'});
</script></body></html>
`);
console.log('страниц', N + 2);
