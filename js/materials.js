// Материалы: маткапы и процедурные карты дерева, литья и таблички.
import * as T from '../vendor/three.js';

function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}
export function texture(w, h, draw, { srgb = true, repeat = true } = {}) {
  const t = new T.CanvasTexture(canvas(w, h, draw));
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
// Детерминированный шум: одинаковый вид при каждом запуске
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

function wood(base, dark, light, seed) {
  return texture(1024, 512, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const y = r() * h, a = 3 + r() * 9, f = 1 + Math.floor(r() * 2), p = r() * 6.28;
      g.strokeStyle = r() < .6 ? dark : light;
      g.globalAlpha = .05 + r() * .2; g.lineWidth = .6 + r() * 2.4;
      g.beginPath();
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * 6.283 * f + p) * a);
      g.stroke();
    }
    for (let i = 0; i < 900; i++) {            // короткие поры
      g.globalAlpha = .12 + r() * .25; g.fillStyle = dark;
      g.fillRect(r() * w, r() * h, 8 + r() * 26, 1);
    }
  });
}
const cast = () => texture(256, 256, (g, w, h) => {
  const r = rng(77);
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const v = 96 + r() * 64 | 0;
    g.fillStyle = `rgba(${v},${v},${v},.16)`;
    g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); g.fill();
  }
  for (let i = 0; i < 46; i++) {           // пологие волны: крашеное литьё не бывает идеально ровным
    const x = r() * w, y = r() * h, R = 26 + r() * 46, v = r() < .5 ? 0 : 255;
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R); q.addColorStop(0, `rgba(${v},${v},${v},.34)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  }
}, { srgb: false });

/* ---------- маткапы ----------
   Маткап — снимок шара из нужного материала в студии: цвет пикселя берётся по направлению нормали.
   Двигатель вращается, а камера и свет стоят, поэтому блики ведут себя как настоящие.
   Все 16 шаров сняты в одном свете и лежат в одном листе 4×4. */
const CAPS = ['red', 'steel', 'ground', 'alu', 'brass', 'brassSatin', 'bronze', 'oxide', 'stove', 'wood', 'porcelain', 'rubber', 'silicone', 'spring', 'fuel', 'zinc'];
export const caps = {};
async function picture(url) {      // связь моргнула — пробуем ещё трижды
  for (let i = 0; ; i++) { const p = new Image(); p.src = url; try { await p.decode(); return p; } catch (e) { if (i === 3) throw e; await new Promise(r => setTimeout(r, 400 * 2 ** i)); } }
}
export async function loadCaps(url, names, cols) {      // лист шаров → по текстуре на материал
  const sheet = await picture(url), n = sheet.width / cols;
  names.forEach((name, i) => {
    const c = canvas(n, n, g => g.drawImage(sheet, i % cols * n, Math.floor(i / cols) * n, n, n, 0, 0, n, n)), t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    const d = c.getContext('2d').getImageData(0, 0, n, n).data, sum = [0, 0, 0]; let k = 0;       // средний цвет шара: им делится маткап там, где цвет даёт карта
    for (let y = 0; y < n; y += 3) for (let x = 0; x < n; x += 3) if (Math.hypot(x - n / 2, y - n / 2) < n * .46) { k++; for (let q = 0; q < 3; q++) sum[q] += (d[(y * n + x) * 4 + q] / 255) ** 2.2; }
    caps[name] = { t, mean: sum.map(v => v / k) };
  });
}
await loadCaps(new URL('../img/matcaps.webp', import.meta.url).href, CAPS, 4);

const PARS = `
uniform sampler2D cap;uniform float rimK; uniform vec3 capTint, capShade; varying vec4 vGrain;
#ifdef GRAIN
uniform vec3 grainK;    // разброс вдоль блика, глубина рисок, их частота
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
float n1(float x){float i=floor(x),f=x-i;return mix(h1(i),h1(i+1.),f*f*(3.-2.*f));}
#endif
#ifdef FIELD
varying vec3 vPos, vTx, vTy; uniform vec4 fieldK;     // шаг пятен, их радиус, сдвиг сетки
vec4 fieldAt(){
#if FIELD==1
  float b=-1e9;vec2 best=vec2(1.,0.),g=fieldK.xy;float ry=floor((vPos.y-fieldK.z)/(g.x*.8));
  for(int j=-2;j<=2;j++){float row=ry+float(j),sh=mod(row,2.)*.5,cx=floor((vPos.x-fieldK.w)/g.x-sh);for(int i=-1;i<=2;i++){float col=cx+float(i);vec2 d=vPos.xy-vec2((col+sh)*g.x+fieldK.w,row*g.x*.8+fieldK.z);float o=row*1000.+col;if(dot(d,d)<g.y*g.y&&o>b){b=o;best=d;}}}
  float l=max(length(best),1e-4);vec2 t=vec2(-best.y,best.x)/l;return vec4(vTx*t.x+vTy*t.y,l+b*.013);
#else
  float l=max(length(vPos.xy),1e-4);vec2 t=vPos.xy/l;return vec4(vTx*t.x+vTy*t.y,atan(t.y,t.x)*fieldK.x);
#endif
}
#endif
vec3 capAt(vec3 n,vec3 V,float b){vec3 x=normalize(vec3(V.z,0.,-V.x)),y=cross(V,x);n=normalize(n);return texture2D(cap,vec2(dot(x,n),dot(y,n))*.485+.5,b).rgb;}
`;
// Контровой свет для тёмного фона: чёрные детали отделяются от него краем. Одна ручка на все материалы, на светлом фоне ноль
export const rim = { value: 0 };
const MAIN = `
vec3 V=normalize(vViewPosition),mc=vec3(0.);bool plain=true;
#ifdef GRAIN
{ // обработанный металл: риски от резца растягивают блик поперёк себя
#ifdef FIELD
  vec4 gr=fieldAt();
#else
  vec4 gr=vGrain;
#endif
  vec3 s=cross(normal,gr.xyz);float l=length(s);
  if(l>.25){
    plain=false;s/=l;float q=gr.w*grainK.z,fade=1.-smoothstep(.3,1.1,fwidth(q));
    vec3 n0=normal+s*(n1(q)+.5*n1(q*2.7+9.)-.75)*grainK.y*fade,a=s*grainK.x;
    mc=capAt(n0,V,1.)*.32+(capAt(n0+a,V,1.5)+capAt(n0-a,V,1.5))*.22+(capAt(n0+a*2.,V,2.)+capAt(n0-a*2.,V,2.))*.12;
  }
}
#endif
if(plain)mc=capAt(normal,V,0.);
#ifdef ENAMEL
mc-=mc.g*.62*(1.-smoothstep(0.,.005,length(fwidth(vNormal))));      // плоская стенка ловит софтбокс целиком: блик на ней слабее, чем на скруглениях
#endif
float sh=mix(1.,getShadowMask(),smoothstep(-.05,.35,dot(normal,vec3(-.341,.72,.606))));   // тень только там, куда вообще светит ключевой
#ifdef LACQUER
mc=diffuseColor.rgb*(mc.r-mc.b)*capTint.x*.95+mc.b*.9;     // лак: тело цвета дерева, поверх белый блик
#else
mc*=diffuseColor.rgb*capTint;
#endif
vec3 outgoingLight=mc*mix(capShade,vec3(1.),sh)+totalEmissiveRadiance;
if(rimK>0.){ // только тёмным местам, светлое видно и так; у цветного блик своего цвета, у чёрного холодный белый
  float e=1.-abs(dot(normal,V)),hi=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)),lo=min(outgoingLight.r,min(outgoingLight.g,outgoingLight.b)),l=dot(outgoingLight,vec3(.3,.6,.1));
  outgoingLight+=mix(vec3(.62,.7,.84),outgoingLight/max(hi,.01)*.62,smoothstep(.15,.6,(hi-lo)/max(hi,.01)))*(rimK*(.014+e*e*e*.42)*(1.-smoothstep(.02,.3,l)));
}
#ifdef GLASS
{ float f=pow(1.-abs(dot(normal,V)),2.),hi=smoothstep(.55,.95,min(mc.r,min(mc.g,mc.b)));outgoingLight=mix(diffuseColor.rgb,vec3(1.),hi*.9);diffuseColor.a=min(1.,diffuseColor.a*(.35+f*1.6)+hi*.5); }
#endif
`;
export function matcap(name, { tint = [1, 1, 1], shade = [.5, .5, .5], grain, glass, own, lacquer, enamel, field, ...o } = {}) {
  const c = caps[name], m = new T.MeshLambertMaterial(o), t = lacquer ? [1 / (c.mean[0] - c.mean[2]), 1, 1] : own ? tint.map((v, i) => v * own / c.mean[i]) : tint;
  const u = { rimK: rim, cap: { value: c.t }, capTint: { value: new T.Vector3(...t) }, capShade: { value: new T.Vector3(...shade) }, grainK: { value: new T.Vector3(...(grain || [0, 0, 1])) }, fieldK: { value: new T.Vector4(...(field?.slice(1) || [1, 1]), 0, 0) } };
  m.defines = { ...(grain && { GRAIN: 1 }), ...(glass && { GLASS: 1 }), ...(lacquer && { LACQUER: 1 }), ...(enamel && { ENAMEL: 1 }), ...(field && { FIELD: field[0] === 'perl' ? 1 : 2 }) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 grain; varying vec4 vGrain;\n#ifdef FIELD\nvarying vec3 vPos, vTx, vTy;\n#endif').replace('vViewPosition = - mvPosition.xyz;', 'vViewPosition = - mvPosition.xyz; vGrain = vec4(normalMatrix * grain.xyz, grain.w);\n#ifdef FIELD\nvPos = position; vTx = normalize(normalMatrix * vec3(1., 0., 0.)); vTy = normalize(normalMatrix * vec3(0., 1., 0.));\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>' + PARS)
      .replace(/#include <lights_(lambert_fragment|fragment_begin|fragment_maps|fragment_end)>/g, '').replace('#include <aomap_fragment>', '').replace(/vec3 outgoingLight = .*;/, MAIN);
  };
  return m;
}

// Пламя: синее основание, светлое ядро, оранжевый край, который держит форму и на белом фоне
const flameTexture = () => texture(96, 192, (g, w, h) => {
  const d = g.createImageData(w, h), mix = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k)), S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const wide = t => t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t ** .62) ** .9 * (1 - t * .35);          // форма капли: t от фитиля к кончику
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = (h - 10 - y) / (h - 22), q = Math.abs(x + .5 - w / 2) / (w * .44), W = wide(t) + .001, e = q / W, i = (y * w + x) * 4, core = 1 - S(.2, .8, e + Math.max(0, t - .62) * 1.6), low = 1 - S(.02, .26, t);
    const c = [mix(255, 255, core), mix(118, 244, core), mix(8, 196, core)]; d.data[i] = mix(c[0], 70, low * .85); d.data[i + 1] = mix(c[1], 130, low * .7); d.data[i + 2] = mix(c[2], 255, low * .85); d.data[i + 3] = 255 * (1 - S(.62, 1.05, e)) * (t > 0 && t < 1 ? 1 : 0) * mix(.92, .55, low);
  }
  g.putImageData(d, 0, 0);
}, { repeat: false });

export function makeMaterials() {
  const walnut = wood('#6b4226', '#2c170b', '#a9743f', 23), maple = wood('#c98f4e', '#8a5423', '#eabf7f', 31);
  const bump = cast(), enamel = () => matcap('red', { enamel: true, bumpMap: bump, bumpScale: .09, tint: [1.22, 1.2, 1.2], shade: [.46, .34, .36] });
  return {
    red: enamel(),
    redCast: enamel(),                                                              // станина и головка: умеют становиться прозрачными
    steel: matcap('steel', { grain: [.24, .1, 26], tint: [1.42, 1.43, 1.46], shade: [.52, .53, .56] }),         // точёная сталь: обод, шестерни вала
    milled: matcap('steel', { grain: [.13, .07, 34], shade: [.54, .55, .58], tint: [1.36, 1.37, 1.4] }),   // фрезерованная: щёки, шатун
    ground: matcap('ground', { grain: [.05, .025, 40], shade: [.55, .56, .6] }),    // шлифованная: валы, оси, клапаны
    alu: matcap('alu', { grain: [.17, .08, 30], tint: [1.12, 1.11, 1.09], shade: [.58, .58, .6] }),           // точёный алюминий: поршень, шкив
    zinc: matcap('zinc', { tint: [1.1, 1.01, .94], shade: [.55, .56, .6] }),
    spring: matcap('spring', { tint: [1.35, 1.22, 1.08], shade: [.5, .5, .54] }),
    brass: matcap('brass', { grain: [.05, .02, 30], shade: [.55, .5, .42] }),       // полированная латунь
    brassSatin: matcap('brassSatin', { grain: [.18, .08, 30], shade: [.55, .5, .42] }),
    bronze: matcap('bronze', { grain: [.12, .06, 34], shade: [.52, .46, .42] }),
    oxide: matcap('oxide', { tint: [1.15, 1.02, .88], shade: [.6, .6, .62] }),
    stove: matcap('stove', { bumpMap: bump, bumpScale: .3, shade: [.6, .6, .6] }),
    rubber: matcap('rubber', { shade: [.6, .6, .6] }),
    silicone: matcap('silicone', { shade: [.5, .4, .42] }),
    porcelain: matcap('porcelain', { shade: [.68, .69, .74] }),
    wood: matcap('wood', { map: wood('#7d2a19', '#3f0f08', '#b4553a', 11), lacquer: true, shade: [.5, .44, .42] }),
    woodEnd: matcap('wood', { lacquer: true, color: 0x4a160d, shade: [.48, .42, .4] }),
    walnut: matcap('wood', { map: walnut, lacquer: true, shade: [.5, .46, .44] }),
    maple: matcap('wood', { map: maple, lacquer: true, shade: [.56, .5, .46] }),
    brassCase: matcap('brass', { grain: [.05, .02, 30], shade: [.55, .5, .42] }),   // корпуса, которые умеют становиться прозрачными
    aluCase: matcap('alu', { grain: [.12, .05, 30], tint: [1.08, 1.08, 1.08], shade: [.56, .57, .6] }),
    black: matcap('stove', { tint: [1.5, 1.52, 1.6], shade: [.6, .6, .62] }),        // чёрное анодирование
    blued: matcap('ground', { tint: [.16, .3, .95], shade: [.5, .5, .6] }),           // воронёные винты
    wax: matcap('porcelain', { tint: [1.0, .97, .9], shade: [.72, .7, .7] }),
    flame: new T.SpriteMaterial({ map: flameTexture(), transparent: true, depthWrite: false, toneMapped: false }),
    fuel: matcap('fuel', { shade: [.75, .78, .75] }),
    glass: matcap('ground', { glass: true, color: 0xb9ccd4, transparent: true, opacity: .42, depthWrite: false }),
    hose: matcap('porcelain', { glass: true, color: 0xb4cfbd, transparent: true, opacity: .95 }),
    dark: new T.MeshBasicMaterial({ color: 0x0b0b0c }),
    mark: new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .55 }),
  };
}
// Краска поверх детали: белым рисуем на прозрачном, цвет даёт tint
export const inked = (w, h, draw, tint = [1.15, 1.15, 1.12]) => matcap('porcelain', { map: texture(w, h, (g, W, H) => { g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, W, H); }, { repeat: false }), transparent: true, tint, shade: [.72, .72, .72], polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
export const paint = (color, o) => matcap('wood', { lacquer: true, color, shade: [.6, .6, .62], ...o });      // глянцевая краска любого цвета с белым бликом
// Табличка: краски даёт картинка, блеск — сатиновая латунь
export const plateMaterial = map => matcap('brassSatin', { map, own: 1, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });

// Контур места установки: системный синий, плотнее по краям, виден сквозь детали
export function ghostMaterial() {
  return new T.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { k: { value: 1 }, d: rim },      // на тёмном фоне контур светлее и плотнее
    vertexShader: `varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n,v;uniform float k,d;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.5);gl_FragColor=vec4(d*.12,.533+d*.12,1.,min(.9,(.13+f*.6)*k*(1.+d*.45)));}`,
  });
}

const FACE = '-apple-system,"SF Pro Display",Inter,sans-serif';
export function plateTexture() {
  const t = texture(512, 384, drawPlate, { repeat: false });
  document.fonts?.load(`800 58px ${FACE}`, 'HMIS').then(() => { drawPlate(t.image.getContext('2d'), 512, 384); t.needsUpdate = true; });
  return t;
}
function drawPlate(g, w, h) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  g.translate(w / 2, h / 2);
  const gr = g.createLinearGradient(-150, -80, 150, 80);
  gr.addColorStop(0, '#f0cd7c'); gr.addColorStop(.5, '#c8973c'); gr.addColorStop(1, '#eac673');
  g.fillStyle = '#2b1c08'; g.beginPath(); g.ellipse(0, 6, 158, 86, 0, 0, 7); g.fill();
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 6, 151, 79, 0, 0, 7); g.fill();
  g.strokeStyle = '#6b4714'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 6, 138, 67, 0, 0, 7); g.stroke();
  g.fillStyle = '#3c2407'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 56px ${FACE}`; g.fillText('HM-01', 0, -6);
  g.font = `700 23px ${FACE}`; g.fillText('HIT & MISS', 0, 40);
  // надпись дугой белой эмалью
  g.fillStyle = '#f4efe6'; g.font = `700 23px ${FACE}`;
  const arc = (s, r, from, to, flip) => [...s].forEach((c, i) => {
    const a = from + (to - from) * i / (s.length - 1);
    g.save(); g.translate(Math.cos(a) * r * 1.28, Math.sin(a) * r * .86 + 6);
    g.rotate(Math.atan2(Math.sin(a) * 1.28, Math.cos(a) * .86) + (flip ? -Math.PI / 2 : Math.PI / 2)); g.fillText(c, 0, 0); g.restore();
  });
  arc('DESKTOP', 148, -2.45, -.69, false);
  arc('ENGINE', 152, 2.32, .82, true);
}
