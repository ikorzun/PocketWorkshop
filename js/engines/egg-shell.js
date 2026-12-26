// Скорлупа яйца: профиль, решётка в конформных координатах, эмаль поверх гравировки, камни. Миллиметры, Y вверх, угол считается от зрителя (+Z) к +X.
import * as T from '../../vendor/three.js';
import { matcap, caps } from '../materials.js';

export const PI = Math.PI, TAU = PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const N = 8, YC = 82, A1 = 42, A2 = 58, R = 35, BELT = 90;      // ячеек по кругу, самое широкое место, полуоси вниз и вверх, радиус, разъём
export const rAt = y => R * Math.sqrt(Math.max(0, 1 - ((y - YC) / (y < YC ? A1 : A2)) ** 2)), slope = y => { const a = y < YC ? A1 : A2; return -R * R * (y - YC) / (a * a) / Math.max(rAt(y), .01); };
export const nAt = y => { const k = slope(y), l = Math.hypot(1, k); return [1 / l, -k / l]; };      // нормаль: наружу и вверх
// Решётка: по высоте идёт не миллиметр, а доля от радиуса, поэтому ячейки остаются квадратными до самого верха
const Y0 = 41, Y1 = 139, STEP = .1, TAB = (() => { const n = Math.round((Y1 - Y0) / STEP), t = new Float64Array(n + 1); let s = 0; for (let i = 0; i < n; i++) { const y = Y0 + (i + .5) * STEP; t[i] = s; s += Math.hypot(1, slope(y)) / rAt(y) * STEP * N / TAU; } t[n] = s; const z = t[Math.round((BELT - Y0) / STEP)]; return t.map(v => v - z); })();
export const sAt = y => { const k = clamp((y - Y0) / STEP, 0, TAB.length - 1.001), i = Math.floor(k); return TAB[i] + (TAB[i + 1] - TAB[i]) * (k - i); };
export const yAt = s => { let a = 0, b = TAB.length - 1; while (b - a > 1) { const m = (a + b) >> 1; TAB[m] < s ? a = m : b = m; } return Y0 + (a + (s - TAB[a]) / (TAB[b] - TAB[a])) * STEP; };
export const AZ = u => u * TAU / N;
export const spot = (u, s, off = 0) => { const y = yAt(s), [nr, ny] = nAt(y), r = rAt(y) + off * nr, a = AZ(u); return { p: [Math.sin(a) * r, y + off * ny, Math.cos(a) * r], n: [Math.sin(a) * nr, ny, Math.cos(a) * nr], r }; };

// кусок скорлупы от y0 до y1: uv — координаты решётки, grain — направление по кругу
export function crust(y0, y1, off, cols, rows, back) {
  const p = [], n = [], uv = [], g = [], ix = [], s0 = sAt(y0), s1 = sAt(y1), k = back ? -1 : 1;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const u = i / cols * N, s = s0 + (s1 - s0) * j / rows, q = spot(u, s, off), a = AZ(u); p.push(...q.p); n.push(...q.n.map(v => v * k)); uv.push(u, s); g.push(Math.cos(a), 0, -Math.sin(a), 0); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1; back ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); o.setAttribute('grain', new T.Float32BufferAttribute(g, 4)); o.setIndex(ix); return o;
}
// узлы решётки между двумя высотами
export function knots(y0, y1) { const o = []; for (let j = Math.ceil(sAt(y0) * 2); j <= sAt(y1) * 2; j++) for (let i = 0; i < N; i++) o.push([i + (j & 1) / 2, j / 2]); return o; }
// проволока решётки: два семейства косых линий
export function lattice(y0, y1, off, w) {
  const out = [], s0 = sAt(y0), s1 = sAt(y1); for (const d of [1, -1]) for (let i = 0; i < N; i++) { const pts = []; for (let j = 0; j <= 16; j++) { const s = s0 + (s1 - s0) * j / 16; pts.push(new T.Vector3(...spot(i + d * s, s, off).p)); } out.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 28, w, 5)); } return out;
}

/* ---------- эмаль ----------
   Под прозрачной краской лежит гравированный металл: в каждой ячейке свои волнистые лучи и кольца. Свет проходит краску дважды,
   поэтому гребни светятся чистым цветом, а впадины и края уходят в глубину. Сверху — ровное стекло с белым бликом. */
const PARS = `

#ifdef DOME
#define RAYS 96.
#elif defined(BAND)
#define RAYS 48.
#else
#define RAYS 32.
#endif
uniform vec3 inkA;uniform vec4 inkB;uniform sampler2D coat;varying vec2 vCell;
vec3 coatAt(vec3 n,vec3 V){vec3 x=normalize(vec3(V.z,0.,-V.x)),y=cross(V,x);return texture2D(coat,vec2(dot(x,n),dot(y,n))*.485+.5).rgb;}
`, MAIN = `
vec3 outgoingLight;{
vec3 Tu=normalize(vGrain.xyz-normal*dot(normal,vGrain.xyz)),Tv=cross(normal,Tu);
vec2 f=fract(vec2(vCell.x+vCell.y,vCell.x-vCell.y))-.5,p=vec2(f.x+f.y,f.x-f.y)*.5;
#ifdef DOME
p=vCell;
#elif defined(BAND)
p=vec2(fract(vCell.x)-.5,vCell.y);
#endif
float rr=max(length(p),.004),th=atan(p.y,p.x),px=length(fwidth(vCell))*.7,far=1.-smoothstep(.5,2.4,RAYS*px/rr),ring=1.-smoothstep(.5,2.4,95.*px);
vec2 er=p/rr;vec3 Er=Tu*er.x+Tv*er.y,Et=Tv*er.x-Tu*er.y;
float w=RAYS*th+1.05*sin(rr*31.+.6),fine=cos(w),petal=cos(8.*th+rr*3.);
vec3 nn=normal+Et*(fine*.36*far+petal*.16)+Er*(sin(rr*110.)*.09*ring+.06*fine*far*cos(rr*31.));
float m=0.;for(int i=-2;i<=2;i++){float q=float(i);m+=dot(capAt(nn+Et*q*.16,V,1.),vec3(.34,.4,.26))*(i==0?.3:abs(q)<1.5?.22:.13);}
m=pow(max(m,0.),inkB.x)*inkB.y;
float ndv=max(dot(normal,V),.0),path=inkB.z*(1.+.9*(1.-ndv)*(1.-ndv)+.35*(1.-ndv))*(1.-.22*fine*far-.1*petal);
vec3 T1=exp(-inkA*path),glowC=exp(-inkA*inkB.z*.62);
vec3 c=T1*m+glowC*glowC*(.10+.12*ndv);
float shade=mix(.62,1.,sh);c*=shade;
vec3 k=coatAt(normal,V);float fr=pow(1.-ndv,4.);
c+=k*k*.95*mix(.75,1.,sh)+fr*vec3(.10,.10,.11);
if(opacity<.999){float x=(1.-opacity)/.8;vec3 g=mix(exp(-inkA*inkB.z*.42),vec3(1.),.08);float spec=smoothstep(.3,.9,k.g),line=max(0.,fine)*far*.10+max(0.,petal)*.05;c=mix(c,g*(.75+.3*fr)+k*k,x);diffuseColor.a=mix(1.,clamp(.10+.62*pow(1.-ndv,2.4)+line+spec*.6,0.,1.),x);}
outgoingLight=c+totalEmissiveRadiance;}
`;
export const COLORS = [      // поглощение по каналам, [контраст, яркость, толщина]
  { n: 'Ruby red', a: [.13, 3.6, 2.7], b: [1.75, 2.1, 1] },
  { n: 'Royal blue', a: [3.4, 1.9, .16], b: [1.7, 2.1, 1] },
  { n: 'Emerald', a: [3.6, .5, 1.75], b: [1.7, 1.75, 1] },
  { n: 'Lilac', a: [.7, 1.35, .32], b: [1.6, 1.8, 1] },
  { n: 'Pearl white', a: [.07, .11, .2], b: [1.35, 1.5, 1] },
];
export function enamel(band) {
  const m = matcap('satin'), f = m.onBeforeCompile, u = { inkA: { value: new T.Vector3(...COLORS[0].a) }, inkB: { value: new T.Vector4(...COLORS[0].b, 0) }, coat: { value: caps.lacquer.t } }; if (band) m.defines[band === 'dome' ? 'DOME' : 'BAND'] = 1;
  m.onBeforeCompile = s => { f(s); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCell;').replace('vGrain = vec4', 'vCell = uv; vGrain = vec4'); s.fragmentShader = s.fragmentShader.replace('uniform sampler2D cap;', PARS + 'uniform sampler2D cap;').replace(/vec3 outgoingLight=([^;]*);/, MAIN); };
  m.customProgramCacheKey = () => 'enamel'; m.userData.ink = u; return m;
}
// чеканное золото листьев: жилки и тонкая штриховка вырезаны по поверхности (uv: вдоль листа, поперёк −1…1)
export function chased(o) {
  const m = matcap('gilt', o), f = m.onBeforeCompile;
  m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCell;').replace('vGrain = vec4', 'vCell = uv; vGrain = vec4'); s.fragmentShader = s.fragmentShader.replace('uniform sampler2D cap;', `varying vec2 vCell;uniform sampler2D cap;`).replace(/vec3 outgoingLight=([^;]*);/, `vec3 outgoingLight;{
    float t=vCell.x,e=abs(vCell.y),a=t*7.5-e*(1.9-.6*t),fa=fwidth(a),fe=fwidth(vCell.y),far=1.-smoothstep(.1,.35,fa*6.),h=-pow(.5+.5*cos(6.2831*a),7.)*smoothstep(.05,.2,e)*(1.-smoothstep(.72,.9,e))*1.1*(1.-smoothstep(.035,.11,fa))+exp(-pow(vCell.y*11.,2.))*(1.-t*.5)*1.6*(1.-smoothstep(.03,.1,fe))+smoothstep(.80,.94,e)*.9*(1.-smoothstep(.025,.08,fe))+cos(6.2831*a*6.)*.10*far*(1.-smoothstep(.7,.85,e))*smoothstep(.1,.2,e);
    if(vCell.y<-1.5)h=0.;h*=.014;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float d=dot(sx,r1);vec3 nn=normalize(abs(d)*normal-sign(d)*(dFdx(h)*r1+dFdy(h)*r2)*1.15);
    vec3 c=mix(mc,capAt(nn,V,0.)*capTint,.88);outgoingLight=c*mix(capShade,vec3(1.),sh)*mix(.8,1.,smoothstep(-.012,.0,h));}`); };
  m.customProgramCacheKey = () => 'chased'; return m;
}
// плавная смена краски
export const ink = (m, a, b, k) => { const u = m.userData.ink, A = COLORS[a], B = COLORS[b], l = (x, y) => x + (y - x) * k; u.inkA.value.set(...A.a.map((v, i) => l(v, B.a[i]))); u.inkB.value.set(...A.b.map((v, i) => l(v, B.b[i])), 0); };

/* ---------- камни ----------
   Огранка розой: плоское дно и купол из граней. Каждая грань вспыхивает, когда её отражение поймает одну из ламп. */
export function rose(r, h = .62, n = 6) {
  const P = (k, a, y) => [Math.cos(a) * k * r, y * r, Math.sin(a) * k * r], p = [], st = TAU / n, tri = (a, b, c) => p.push(...a, ...b, ...c), top = [0, h, 0].map(v => v * r);
  for (let i = 0; i < n; i++) { const a = i * st, g = [P(1, a - st / 2, 0), P(1, a, 0), P(1, a + st / 2, 0)], m0 = P(.58, a, h * .68), m1 = P(.58, a + st, h * .68); tri(top, m1, m0); tri(m0, m1, g[2]); tri(m0, g[1], g[0]); tri(m0, g[2], g[1]); tri(g[0], g[1], [0, -.12 * r, 0]); tri(g[1], g[2], [0, -.12 * r, 0]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
export const LAMPS = [[-.42, .62, .66], [.55, .35, .76], [.05, -.35, .94], [-.75, .05, .66], [.3, .8, .52]].map(v => new T.Vector3(...v).normalize());
export function gem(tint, body, fire = 1, gloss = .55) {
  const m = matcap('polish'), f = m.onBeforeCompile; m.flatShading = true;
  m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace(/vec3 outgoingLight=([^;]*);/, `vec3 outgoingLight;{vec3 a=capAt(normal,V,0.),q=normalize(vec3(-normal.y*1.7+normal.x*.6,normal.x*1.7+normal.y*.6,normal.z*.35)),b=capAt(q,V,2.),e=capAt(normalize(q.yxz*vec3(1.,-1.,1.)),V,2.);
    vec3 in1=b*.62+e*.5;in1=pow(in1,vec3(1.9))*1.18;vec3 tn=vec3(${tint.join()});vec3 c=in1*tn+vec3(${body.join()});c+=pow(a,vec3(3.))*float(${gloss.toFixed(2)});
    float fl=0.;${LAMPS.map(l => `fl+=smoothstep(.965,.995,dot(normal,vec3(${l.toArray().map(v => v.toFixed(3)).join()})));`).join('')}
    vec3 rb=.5+.5*cos(6.2831*(normal.x*2.7+normal.y*3.1+vec3(0.,.33,.67)));c+=tn*fl*1.2*float(${fire.toFixed(2)})+rb*fl*float(${(gloss*.45).toFixed(2)})+(rb-.5)*.09*in1;outgoingLight=c*mix(.7,1.,sh);}`); };
  m.customProgramCacheKey = () => 'gem' + tint + body + fire; return m;
}
