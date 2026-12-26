// Бритва: матовый чёрный корпус, сетка с шестигранными дырочками и заросший кактус, которого бреют.
// Кактус живёт в своих миллиметрах: начало у дна горшка, Y вверх, лицо в +z. Волосы — ленты из шейдера, длину даёт карта: u вокруг, v от земли к макушке.
import * as T from '../../vendor/three.js';
import { cyl, lathe, tubePath, Build } from '../kit.js';
import { matcap, texture, rim } from '../materials.js';

const PI = Math.PI, TAU = PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
let seed = 77; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, f32 = (a, n) => new T.BufferAttribute(new Float32Array(a), n);

/* ---------- добавки к маткапам ---------- */
function patch(m, key, mm, pars, before, after, uni = {}) {
  const f = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    f(s); Object.assign(s.uniforms, uni);
    s.vertexShader = 'varying vec3 vL;varying vec2 vU;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\nvL=position*${mm.toFixed(4)};vU=uv;`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', () => 'varying vec3 vL;varying vec2 vU;\n' + pars + 'void main() {').replace('vec3 V=normalize(vViewPosition),mc', () => before + '\nvec3 V=normalize(vViewPosition),mc').replace(/vec3 outgoingLight=([^;]*);/, 'vec3 outgoingLight=$1;' + after);
  };
  m.customProgramCacheKey = () => key + JSON.stringify(m.defines); return m;
}
const THIN = 'if(opacity<.999){float fx=1.-abs(dot(normal,normalize(vViewPosition)));diffuseColor.a*=mix(1.,.35+2.2*fx*fx,(1.-opacity)/.8);}';      // «See inside»: в лоб прозрачно, по краям стенку видно
const DOTS = `float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 dent(vec3 n,float h){vec3 X=-dFdx(vViewPosition),Y=-dFdy(vViewPosition),a=cross(Y,n),b=cross(n,X);float d=dot(X,a);return normalize(abs(d)*n-sign(d)*(dFdx(h)*a+dFdy(h)*b));}
float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// плоские стенки чуть выпуклые, как у настоящего корпуса; у чёрного лака мелкая шагрень
export const shellMat = (m, mm) => patch(m, 'shvBody', mm, 'uniform mat3 normalMatrix;\n' + DOTS, `{ vec3 c=vec3(vL.x*.0075,(vL.y-40.)*.0042,0.);normal=normalize(normal+(normalMatrix*c)*abs(dot(normal,normalMatrix*vec3(0.,0.,1.))));float g=nn(vL*4.2);normal=dent(normal,g*.0010*(1.-smoothstep(.3,1.2,fwidth(vL.x*4.2)+fwidth(vL.y*4.2)))); }`, THIN);
export const steelMat = (m, mm) => patch(m, 'shvSteel', mm, '', '', THIN);
// сетка: шестигранные дырочки; издалека они сливаются в ровный серый
export const foilMat = (m, mm) => patch(m, 'shvFoil', mm, 'float hexa(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x);}\n', `
  vec2 fp=vU/1.06,fs=vec2(1.,1.7320508),fa=mod(fp,fs)-fs*.5,fb=mod(fp-fs*.5,fs)-fs*.5,fq=dot(fa,fa)<dot(fb,fb)?fa:fb;float fw=fwidth(fp.x)+fwidth(fp.y),fd=hexa(fq),far=smoothstep(.45,1.1,fw),rimmed=step(1.6,vU.y)*step(vU.y,30.4)*step(abs(vU.x),21.8);
  if(rimmed>.5&&far<.5&&fd<.385)discard;
  diffuseColor.rgb*=mix(1.,mix(.78+.34*smoothstep(.385,.47,fd),.60,far),rimmed);`, '');

/* ---------- форма кактуса ---------- */
export const RIBS = 22, SOIL = 46, H = 128, EYE = [14.4, 84, 4.7], MW = 256, MH = 128;
const R0 = 40, Y1 = 92, PROF = (() => { const p = []; for (let i = 0; i <= 60; i++) { const y = Y1 * i / 60; p.push([R0 - 5.5 * Math.max(0, 1 - y / 26) ** 2, y]); } for (let i = 1; i <= 80; i++) { const a = i / 80 * PI / 2, e = 2 / 2.25; p.push([R0 * Math.cos(a) ** e, Y1 + (H - Y1) * Math.sin(a) ** e]); } p.at(-1)[0] = 0; let s = 0; return p.map((q, i) => { if (i) s += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); return [q[0], q[1], s]; }); })();
export const ARC = PROF.at(-1)[2];
const seek = (k, x) => { let a = 0, b = PROF.length - 1; while (b - a > 1) { const m = a + b >> 1; PROF[m][k] <= x ? a = m : b = m; } return [a, b, clamp((x - PROF[a][k]) / Math.max(1e-6, PROF[b][k] - PROF[a][k]), 0, 1)]; };
export function rad(y) { if (y <= 0) return PROF[0][0]; if (y >= H) return 0; const [a, b, k] = seek(1, y); return mix(PROF[a][0], PROF[b][0], k); }
const arcOf = y => { const [a, b, k] = seek(1, clamp(y, 0, H)); return mix(PROF[a][2], PROF[b][2], k); };
function surf(th, s) { const [a, b, k] = seek(2, clamp(s, 0, ARC)), r = mix(PROF[a][0], PROF[b][0], k), y = mix(PROF[a][1], PROF[b][1], k); let dr = PROF[b][0] - PROF[a][0], dy = PROF[b][1] - PROF[a][1]; const l = Math.hypot(dr, dy) || 1; dr /= l; dy /= l; const S = Math.sin(th), C = Math.cos(th); return { r, y, p: [S * r, y, C * r], n: [S * dy, -dr, C * dy], d: [-S * dr, -dy, -C * dr] }; }      // точка, нормаль и направление вниз по коже
const rib = u => { const c = Math.abs(Math.cos(PI * RIBS * u)); return .055 * (c ** .75 * 1.5 - .75); };

/* ---------- фасоны: что надо оставить. a — путь вбок по коже от середины лица, y — высота, x z — место в плане ---------- */
export const STYLES = [
  { name: 'Mustache', dye: [.30, .135, .05], comb: 1, len: .92, done: 'Very distinguished', keep: (a, y) => { const x = Math.abs(a), m = 72.5 - 3.5 * sm(4, 16, x) + 7 * sm(18, 38, x), h = 5.6 - 3.4 * sm(16, 40, x); return x < 39 && Math.abs(y - m) < h; } },
  { name: 'Goatee', dye: [.10, .085, .08], len: 1.05, done: 'Now he plays the saxophone', keep: (a, y) => { const x = Math.abs(a); return y > 24 && y < 60 && x < 13.5 - 6 * sm(50, 26, y); } },
  { name: 'Mohawk', dye: [.80, .10, .16], stand: 1, len: 1.15, done: 'He asks for louder music', keep: (a, y, x, z) => Math.abs(x) < 9 && y > (z > 0 ? 94 : 60) },
  { name: 'Monk', dye: [.36, .22, .11], len: .8, done: 'He has taken a vow of silence', keep: (a, y) => y > 90 && y < 109 && (Math.abs(a) > 25 || y > 101) },
  { name: 'Heart', dye: [.78, .05, .09], stand: 1, len: .34, done: 'He is blushing', keep: (a, y) => { const x = Math.abs(a) / 20, v = (y - 35) / 19; return x * x + (v * 1.05 - .72 * Math.sqrt(x)) ** 2 < 1; } },
];

/* ---------- кожа ---------- */
const skinMat = (uni, mm) => patch(matcap('porcelain', { shade: [.52, .55, .52] }), 'shvSkin', mm, 'uniform sampler2D mask;uniform float grow,dyeK;uniform vec3 dyeC;\n' + DOTS, `
  vec4 mk=texture2D(mask,vU);float fur=max(mk.r,smoothstep(.15,.8,grow)),crest=abs(cos(vU.x*${(PI * RIBS).toFixed(4)})),R=length(vL.xz),n1=nn(vL*.16),n2=nn(vL*.8+7.);
  vec3 g=mix(vec3(.045,.125,.035),vec3(.215,.385,.115),smoothstep(.02,.85,crest));g=mix(g,vec3(.33,.50,.20),smoothstep(.93,1.,crest)*.55);g*=.86+.24*n1+.10*n2;g=mix(g,vec3(.42,.56,.27),smoothstep(.80,1.,vU.y)*.35);g=mix(g,vec3(.34,.33,.17),(1.-smoothstep(0.,.13,vU.y))*.5);
  vec2 q=vec2((fract(vU.x*${RIBS}.+.5)-.5)*6.2831853*R/${RIBS}.,(fract(vU.y*${ROWS}.)-.5)*${(ARC / ROWS).toFixed(4)});float wool=1.-smoothstep(.75,1.5,length(q*vec2(1.,.85))+n2*.4);wool*=step(3.,R);
  g=mix(g,vec3(.80,.78,.70),wool*.9);
  diffuseColor.rgb=mix(g,mix(vec3(.50,.49,.46),dyeC*.42+.012,smoothstep(.15,.5,mk.g)*dyeK)*(.55+.5*n2),smoothstep(.12,.75,fur)*.94);`, '', uni);
const ROWS = 26;
function skin(uni, K) {
  const nu = RIBS * 8, nv = 46, P = [], U = [], ix = []; for (let j = 0; j <= nv; j++) { const s = ARC * (j / nv); for (let i = 0; i <= nu; i++) { const u = i / nu, q = surf((u - .5) * TAU, s), k = 1 + rib(u) * Math.min(1, q.r / 18); P.push(q.p[0] * k * K, q.y * K, q.p[2] * k * K); U.push(u, j / nv); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1; ix.push(a, b, c); if (j < nv - 1) ix.push(b, c + 1, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', f32(P, 3)); g.setAttribute('uv', f32(U, 2)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal, v = new T.Vector3();
  for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; v.fromBufferAttribute(N, a).add(new T.Vector3().fromBufferAttribute(N, b)).normalize(); if (j === nv) v.set(0, 1, 0); for (const i of j === nv ? Array.from({ length: nu + 1 }, (_, i) => a + i) : [a, b]) N.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute('grain', new T.BufferAttribute(new Float32Array(P.length / 3 * 4), 4)); const m = new T.Mesh(g, skinMat(uni, 1 / K)); m.castShadow = m.receiveShadow = true; return m;
}

/* ---------- волосы ---------- */
const KEY = 'vec3(-.341,.72,.606)';
const LIGHT = `uniform float dark;varying vec3 vT,vN;varying vec4 vC;varying float vA;
void main(){ vec3 t=normalize(vT),n=normalize(vN),L=${KEY};float tl=dot(t,L),st=sqrt(max(0.,1.-tl*tl)),w=.5+.5*dot(n,L),tv=t.z,sv=sqrt(max(0.,1.-tv*tv));
  float sp=pow(max(0.,st*sv-tl*tv),26.);vec3 c=vC.rgb*mix(.42,1.,vA)*mix(.60,1.04,w)*mix(.80,1.,st);c+=mix(vec3(.10),vC.rgb*.5+.06,.5)*sp*vA*w;c+=vC.rgb*dark*.03;c*=mix(1.,.76+.32*(.5+.5*cos(vC.a*9.+vC.r*40.)),1.-smoothstep(.3,.95,fwidth(vC.a)));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SIDE = K => `vec3 sideOf(vec3 t,vec3 p){vec3 e=isOrthographic?vec3(0.,0.,1.):-p;vec3 s=cross(t,e);float l=length(s);return l>1e-5?s/l:vec3(1.,0.,0.);}\nconst float K=${K.toFixed(5)};\n`;
const HAIR = K => `attribute vec3 aD;attribute vec4 aS,aU;uniform sampler2D mask;uniform float grow,dyeK,comb,stand,dyLen,time,near,fine;uniform vec3 head,dyeC;varying vec3 vT,vN;varying vec4 vC;varying float vA;
${SIDE(K)}
vec3 way(float s,vec3 N,vec3 D,vec3 S,float dye,float u){
  float a=aS.z,b=aS.w*2.-1.,puff=(4.2+6.5*a)*(1.-exp(-s/7.));vec3 p=N*puff+D*s*.86+S*(b*.27*s+sin(s*.30+a*41.)*.055*s+sin(s*.13+b*17.)*.07*s);p.y-=s*s*.011*abs(N.y);
  if(dye>0.){ float o=u>.5?1.:-1.;vec3 c=N*(puff*.75+1.5)+S*o*s*.84+D*(s*.42-s*s*.026+b*.10*s);vec3 q=N*s*.97+S*b*.20*s+D*(a-.5)*.30*s;p=mix(p,c,comb*dye);p=mix(p,q,stand*dye); }
  return p; }
void main(){
  vec4 m=texture2D(mask,aU.xy);float r=aS.z,kind=aU.w,L=max(clamp((m.r-.3)/.7,0.,1.),smoothstep(r*.55,r*.55+.45,grow)),dye=smoothstep(.2,.55,m.g)*dyeK;if(kind>.5&&kind<1.5){L=1.;dye=0.;}
  vec3 N=normal,D=aD,S=cross(N,D);float len=aU.z*L*mix(1.,dyLen,dye),s=aS.x*len;vec3 p,q;
  if(kind>.5&&kind<1.5){p=(N+S*(aS.w-.5)*1.3+D*(r-.5)*1.2)*s;q=p+(N+S*(aS.w-.5)*1.3+D*(r-.5)*1.2)*.2;}else{p=way(s,N,D,S,dye,aU.x);q=way(s+.4,N,D,S,dye,aU.x);}
  vec3 at=position/K+p,h=at-head;float d=length(h),k=near*(1.-smoothstep(9.,27.,d))*aS.x;if(kind<.5||kind>1.5){h-=N*min(0.,dot(h,N));at+=h/max(d,1.)*k*7.+S*sin(time*61.+r*50.)*.5*k;}
  vec4 mv=modelViewMatrix*vec4(at*K,1.);vec3 t=normalize((modelViewMatrix*vec4(q-p,0.)).xyz);float w=(kind>.5&&kind<1.5?.24:mix(.44,.58,r))*(1.-.75*aS.x*aS.x)*fine*step(.02,L);mv.xyz+=sideOf(t,mv.xyz)*aS.y*w*K;
  vT=t;vN=normalize(normalMatrix*N);vA=smoothstep(0.,.62,aS.x+.12*r)*mix(.75,1.,L);
  vec3 c=vec3(.90,.875,.84)*(.80+.26*fract(r*7.3));if(kind>1.5)c*=vec3(.66,.65,.65);if(kind>.5&&kind<1.5){c=vec3(.80,.66,.36);vA=1.;}
  vC=vec4(mix(c,dyeC*(.7+.6*fract(r*7.3)),dye),aS.y);gl_Position=projectionMatrix*mv; }`;
export const DROPS = 60;
const DROP = K => `attribute vec4 aS;attribute float aI;uniform vec4 fp[${DROPS}],fq[${DROPS}];uniform vec3 dyeC;varying vec3 vT,vN;varying vec4 vC;varying float vA;
${SIDE(K)}
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 bend(float s){float a=aS.z,b=aS.w*2.-1.;return vec3(s*15.-7.5,sin(s*3.1+a)*2.6*(a-.3)+b*1.5,b*s*4.+sin(s*4.+b*5.)*1.2);}
void main(){int i=int(aI+.5);vec4 p=fp[i],q=fq[i];float k=abs(p.w);vec3 a=turn(q,bend(aS.x)*k),b=turn(q,bend(aS.x+.05)*k);vec4 mv=modelViewMatrix*vec4((p.xyz+a)*K,1.);vec3 t=normalize((modelViewMatrix*vec4(b-a,0.)).xyz+1e-6);mv.xyz+=sideOf(t,mv.xyz)*aS.y*.42*k*(1.-.6*aS.x)*K;
  vT=t;vN=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);vA=.85;vC=vec4(p.w<0.?dyeC:vec3(.86,.835,.80)*(.82+.2*aS.z),aS.y);gl_Position=projectionMatrix*mv; }`;

export class Customer {
  constructor(M, K) {
    this.K = K; this.L = new Float32Array(MW * MH).fill(1); this.dye = new Uint8Array(MW * MH); this.img = null; this.i = -1; this.fall = []; this.next = 0; this.dirty = true;
    const c = this.cv = document.createElement('canvas'); c.width = MW; c.height = MH; this.g = c.getContext('2d', { willReadFrequently: true }); this.img = this.g.createImageData(MW, MH); this.map = new T.CanvasTexture(c); this.map.flipY = false; this.map.wrapS = T.RepeatWrapping;
    this.at = new Float32Array(MW * MH * 3); this.row = []; for (let j = 0; j < MH; j++) { const s = ARC * (j + .5) / MH; this.row.push(surf(0, s)); for (let i = 0; i < MW; i++) this.at.set(surf(((i + .5) / MW - .5) * TAU, s).p, (j * MW + i) * 3); }
    const v = x => ({ value: x }), u = this.u = { mask: v(this.map), grow: v(0), dyeK: v(0), comb: v(0), stand: v(0), dyLen: v(1), time: v(0), near: v(0), fine: v(1), head: v(new T.Vector3(0, 999, 0)), dyeC: v(new T.Vector3(1, 1, 1)), dark: rim, fp: v(Array.from({ length: DROPS }, () => new T.Vector4())), fq: v(Array.from({ length: DROPS }, () => new T.Vector4(0, 0, 0, 1))) };
    const up = new T.Group(); up.position.y = SOIL * K; this.up = up; this.skin = skin(u, K); this.hair = this.grass(); this.drops = this.litter(); up.add(this.skin, this.hair, this.drops); this.paint();
  }
  shader(vertexShader) { const m = new T.ShaderMaterial({ uniforms: this.u, vertexShader, fragmentShader: LIGHT, side: T.DoubleSide }), o = new T.Mesh(new T.BufferGeometry(), m); o.userData.noGhost = true; o.frustumCulled = false; return o; }
  // прядь: [угол, путь, длина, вид]; вид 0 волос, 1 колючка, 2 бровь
  grass() {
    const K = this.K, P = [], N = [], D = [], S = [], U = [], ix = []; this.root = []; const strand = (th, s, len, kind, dir, seg) => {
      const q = surf(th, s), k = 1 + rib(th / TAU + .5) * Math.min(1, q.r / 18), u = th / TAU + .5, v = s / ARC, a = rnd(), b = rnd(), n0 = P.length / 3; if (kind !== 1) this.root.push({ i: clamp(v * MH | 0, 0, MH - 1) * MW + (Math.floor(u * MW) + MW) % MW, p: q.p, n: q.n, on: true });
      for (let i = 0; i <= seg; i++) for (const e of i < seg ? [-1, 1] : [0]) { P.push(q.p[0] * k * K, q.y * K, q.p[2] * k * K); N.push(...q.n); D.push(...(dir || q.d)); S.push(i / seg, e, a, b); U.push(u, v, len, kind); }
      for (let i = 0; i < seg; i++) { const a = n0 + i * 2; if (i < seg - 1) ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else ix.push(a, a + 1, a + 2); } };
    const total = 5500, near = (th, y) => { const a = th * R0; for (const e of [-1, 1]) { const dx = Math.abs(a - e * EYE[0]); if (dx < 7.4 && y > EYE[1] - 5 && y < EYE[1] + 5) return 0; if (dx < 7 && y >= EYE[1] + 5 && y < EYE[1] + 34) return y - EYE[1] - .8; } return 99; };
    let area = 0; const cum = PROF.map((q, i) => { if (i) area += (q[0] + PROF[i - 1][0]) / 2 * (q[2] - PROF[i - 1][2]); return area; });
    for (let n = 0; n < total; n++) {      // поровну на каждый клочок кожи, гуще на рёбрах
      const x = (n + .5) / total * area; let i = cum.findIndex(c => c >= x); const s = mix(PROF[i - 1][2], PROF[i][2], (x - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1])), t = n * .61803399 % 1, c = (Math.floor(t * RIBS) + .5 + (rnd() - .5) * (rnd() < .7 ? .62 : 1)) / RIBS - .5 / RIBS, th = (c - .5) * TAU, q = surf(th, s), a = Math.abs(th) * R0, room = near(th, q.y); if (room <= 0) continue;
      const beard = sm(30, 18, a) * sm(16, 26, q.y) * sm(66, 58, q.y), len = Math.min(mix(20 + rnd() * 9, 29 + rnd() * 8, beard), room + (rnd() < .12 ? 3 : 0), q.y * .9 + 5); strand(th, s, len, 0, null, len > 12 ? 5 : 3);
    }
    for (const e of [-1, 1]) for (let i = 0; i < 64; i++) { const k = i / 63, x = mix(5.5, 25, k) + (rnd() - .5) * 2, y = EYE[1] + 9.2 + 3.4 * Math.sin(k * PI * .8) + (rnd() - .5) * 3, th = e * x / R0, q = surf(th, arcOf(y)), t = [Math.cos(th) * e, 0, -Math.sin(th) * e], up = mix(.55, .05, k) + (rnd() - .5) * .3, l = Math.hypot(1, up); strand(th, arcOf(y), 11 + 8 * k + rnd() * 4, 2, [t[0] / l, up / l, t[2] / l], 5); }
    for (let i = 0; i < RIBS; i++) for (let j = 0; j < ROWS; j++) { const s = ARC * (j + .5) / ROWS, th = i / RIBS * TAU - PI, q = surf(th, s), a = Math.abs(th) * R0; if (q.r < 5 || q.y < 2 || Math.abs(a - EYE[0]) < 6.5 && Math.abs(q.y - EYE[1]) < 6 || a < 11 && q.y > 58 && q.y < 70) continue; for (let k = 0; k < 4; k++) strand(th + (rnd() - .5) * .012, s + (rnd() - .5) * .6, 2.6 + rnd() * 2.2, 1, null, 1); }
    const o = this.shader(HAIR(K)), g = o.geometry; g.setAttribute('position', f32(P, 3)); g.setAttribute('normal', f32(N, 3)); g.setAttribute('aD', f32(D, 3)); g.setAttribute('aS', f32(S, 4)); g.setAttribute('aU', f32(U, 4)); g.setIndex(ix); this.alive = this.root.length; return o;
  }
  litter() {
    const P = [], S = [], I = [], ix = [], seg = 4; for (let n = 0; n < DROPS; n++) for (let k = 0; k < 7; k++) { const a = rnd(), b = rnd(), n0 = I.length; for (let i = 0; i <= seg; i++) for (const e of [-1, 1]) { P.push(0, 0, 0); S.push(i / seg, e, a, b); I.push(n); } for (let i = 0; i < seg; i++) { const q = n0 + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const o = this.shader(DROP(this.K)), g = o.geometry; g.setAttribute('position', f32(P, 3)); g.setAttribute('aS', f32(S, 4)); g.setAttribute('aI', f32(I, 1)); g.setIndex(ix); o.visible = false; return o;
  }
  paint() { const d = this.img.data, L = this.L, y = this.dye; for (let i = 0; i < L.length; i++) { const j = i * 4; d[j] = L[i] * 255; d[j + 1] = y[i]; d[j + 3] = 255; } this.g.putImageData(this.img, 0, 0); this.map.needsUpdate = true; this.dirty = false; }
  fill(v = 1) { this.L.fill(v); this.paint(); this.count(); for (const r of this.root) r.on = v > .5; }
  style(i) { this.i = i; const S = STYLES[i], y = this.dye, a = this.at; for (let k = 0; k < y.length; k++) { const x = a[k * 3], h = a[k * 3 + 1], z = a[k * 3 + 2]; y[k] = S && S.keep(Math.atan2(x, z) * R0, h, x, z) ? 255 : 0; } if (S) { this.u.comb.value = S.comb || 0; this.u.stand.value = S.stand || 0; this.u.dyLen.value = S.len; this.u.dyeC.value.set(...S.dye); } this.paint(); this.count(); }
  // луч в миллиметрах кактуса: где он касается шерсти. air — мимо, рядом
  hit(o, d) {
    const f = (t, q) => { q.copy(d).multiplyScalar(t).add(o); const y = q.y - SOIL, r = Math.hypot(q.x, q.z); return y > H ? Math.hypot(r, y - H) : r - rad(y) - 1.6; }, q = new T.Vector3(), l = Math.hypot(d.x, d.z) || 1e-6, mid = -(o.x * d.x + o.z * d.z) / (l * l); let best = 1e9, bt = mid, a = null;
    for (let i = 0; i <= 90; i++) { const t = mid + (i / 90 - .62) * 180, v = f(t, q); if (v < best) { best = v; bt = t; } if (v < 0) { a = t; break; } }
    if (a !== null) { let x = a - 2, y = a; for (let i = 0; i < 10; i++) { const m = (x + y) / 2; f(m, q) < 0 ? y = m : x = m; } bt = y; } f(bt, q); return this.touch(q.x, q.y - SOIL, q.z, a !== null ? 0 : Math.max(0, best));
  }
  touch(x, y, z, gap = 0) { const th = Math.atan2(x, z), top = y > Y1 ? Math.atan2(Math.max(0, y - Y1) / (H - Y1), Math.hypot(x, z) / R0) : 0, yy = y <= Y1 ? Math.max(3, y) : Y1 + (H - Y1) * Math.sin(top) ** (2 / 2.25), s = surf(th, arcOf(yy)); return { th, y: s.y, p: s.p, n: s.n, gap, q: [x, y, z] }; }
  // срезать под сеткой: c — касание, X — ось бритвы (в осях кактуса). На макушке полоса шире: вглубь пальцем не достать. Крашеные волосы упрямее: задел мимоходом — ещё не испортил
  cut(c, X, dt, W = 14.5, V = 8) {
    const crown = sm(.62, .92, c.n[1]); V += 22 * crown; W += 5 * crown; const L = this.L, A = this.at, [cx, cy, cz] = c.p; let hit = false; for (let j = 0; j < MH; j++) { const q = this.row[j]; if (Math.abs(q.y - cy) > Math.max(W, V) + 1) continue; const span = q.r < Math.max(W, V) * 1.25 ? MW / 2 : Math.ceil((W + 2) / q.r / TAU * MW) + 1, i0 = Math.round((c.th / TAU + .5) * MW); for (let e = -span; e < span; e++) { const i = ((i0 + e) % MW + MW) % MW, k = j * MW + i; if (L[k] <= 0) continue; const x = A[k * 3] - cx, y = A[k * 3 + 1] - cy, z = A[k * 3 + 2] - cz, a = x * X[0] + y * X[1] + z * X[2], b = x * x + y * y + z * z - a * a, d = a * a / (W * W) + b / (V * V); if (d < 1) { L[k] = Math.max(0, L[k] - dt * 13 * Math.min(1, 1.6 - 1.4 * d) * (this.dye[k] ? .3 : 1)); if (L[k] < .06) L[k] = 0; hit = true; } } }
    if (hit) this.dirty = true; return hit;
  }
  count() { let n = 0, keep = 0, kept = 0, white = 0, left = 0; for (const r of this.root) { const l = this.L[r.i] > .35; if (l) n++; if (this.dye[r.i]) { keep++; if (l) kept++; } else { white++; if (l) left++; } } this.stat = { shaved: 1 - n / this.root.length, clean: 1 - left / Math.max(1, white), kept: keep ? kept / keep : 1 }; return this.stat; }
  // упавшие пряди отрываются там, где бритва прошла; push — куда она двигалась
  shed(push, most = 5) { let n = 0; for (const r of this.root) { const l = this.L[r.i]; if (r.on && l < .35) { r.on = false; n++; if (n % 6 === 1 && n < most * 6) this.drop(r, push); } else if (!r.on && l > .6) r.on = true; } return n; }
  drop(r, push) { const i = this.next = (this.next + 1) % DROPS, v = 26 + rnd() * 40; this.fall[i] = { p: [r.p[0] + r.n[0] * 9, r.p[1] + SOIL, r.p[2] + r.n[2] * 9], v: [r.n[0] * v + push[0] * .3, 30 + rnd() * 50 + push[1] * .2, r.n[2] * v + push[2] * .3], ax: [rnd() - .5, rnd() - .5, rnd() - .5], a: rnd() * 6, w: 3 + rnd() * 5, k: .8 + rnd() * .5, t: 0, dye: this.dye[r.i] > 0 && this.u.dyeK.value > .5, down: false }; }
  sweep() { for (const f of this.fall) if (f) f.gone = true; }
  update(dt) {
    const F = this.u.fp.value, Q = this.u.fq.value, v = new T.Vector3(); let live = false; for (let i = 0; i < DROPS; i++) { const f = this.fall[i]; if (!f) { F[i].w = 0; continue; } live = true; f.t += dt; if (f.gone && (f.k -= dt * 2) <= .02) { this.fall[i] = null; F[i].w = 0; continue; }
      if (!f.down) { const e = Math.exp(-dt * 2.6), r = Math.hypot(f.p[0], f.p[2]); f.v[0] *= e; f.v[2] *= e; f.v[1] = f.v[1] * e - 520 * dt; for (let k = 0; k < 3; k++) f.p[k] += f.v[k] * dt; f.p[0] += Math.sin(f.t * 5 + i) * 9 * dt; f.a += f.w * dt; if (f.p[1] < 62 && r < 58) { const o = 26 * dt / Math.max(1, r) * 3; f.p[0] += f.p[0] * o; f.p[2] += f.p[2] * o; } if (f.p[1] < 1.6) { f.p[1] = 1.2 + (i % 5) * .7; f.down = true; f.ax = [.02, 1, .03]; } }
      F[i].set(f.p[0], f.p[1] - SOIL, f.p[2], f.k * (f.dye ? -1 : 1)); v.set(...f.ax).normalize().multiplyScalar(Math.sin(f.a / 2)); Q[i].set(v.x, v.y, v.z, Math.cos(f.a / 2)); }
    this.drops.visible = live; if (this.dirty) this.paint();
  }
}

/* ---------- лицо, цветок, горшок ---------- */
export function face(M, K) {
  const put = (o, th, y, out = 0) => { const s = surf(th, arcOf(y)), g = new T.Group(); g.add(o); g.position.set((s.p[0] + s.n[0] * out) * K, (s.y + s.n[1] * out) * K, (s.p[2] + s.n[2] * out) * K); g.rotation.y = th; return g; }, B = () => new Build(K), eyes = [], joys = [];
  for (const e of [-1, 1]) { const th = e * EYE[0] / R0, a = B().add(new T.SphereGeometry(EYE[2], 26, 20), 'eyeS', [0, 0, 0], [0, 0, 0], [.86, 1.08, .62]).done(M), j = B().add(tubePath([[-4.4, -1.4, 0], [-2.6, 1.6, .5], [0, 2.8, .7], [2.6, 1.6, .5], [4.4, -1.4, 0]], .95, 22, 8), 'eyeS').done(M); eyes.push(put(a, th, EYE[1], 1.6)); joys.push(put(j, th, EYE[1], 3)); j.visible = false; }
  const mouth = put(B().add(tubePath([[-9, 2.6, -1.2], [-6.4, .2, -.2], [-3, -1.5, .5], [0, -2, .7], [3, -1.5, .5], [6.4, .2, -.2], [9, 2.6, -1.2]], .72, 30, 8), 'lipS').done(M), 0, 64, 2.6);
  const petal = (l, w) => { const n = 7, P = [], ix = []; for (let i = 0; i <= n; i++) { const t = i / n, h = w * Math.sin(PI * Math.min(1, t * .93 + .07)) ** .7; for (const e of [-1, 0, 1]) P.push(e * h, t * l * .72 + Math.abs(e) * .5, l * (1 - (1 - t) ** 1.6) * .62 + (t > .7 ? (t - .7) * l * .5 : 0)); } for (let i = 0; i < n; i++) for (const e of [0, 1]) { const a = i * 3 + e; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', f32(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const f = B(); for (const [n, l, w, tilt, o] of [[11, 15, 2.5, .34, 0], [10, 13, 2.3, .06, .3], [8, 10, 2, -.25, .1]]) for (let i = 0; i < n; i++) f.add(petal(l, w), 'petS', [0, 1, 0], [tilt, (i + o) / n * TAU, 0, 'YXZ']); f.add(new T.SphereGeometry(2.4, 16, 10), 'pistS', [0, 3, 0]); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1 + Math.sqrt(i) * .75; f.add(cyl(.16, .16, 6, 'y', 5), 'pistS', [Math.cos(a) * r, 5, Math.sin(a) * r], [Math.sin(a) * .25, 0, -Math.cos(a) * .25]).add(new T.SphereGeometry(.5, 6, 5), 'pistS', [Math.cos(a) * r * 1.5, 8, Math.sin(a) * r * 1.5]); } f.add(lathe([[0, -3], [2.6, -2.4], [3.4, 0], [2.6, 2.4], [0, 2.6]], 'y', 20), 'stemS');
  const flower = new T.Group(), s = surf(.5, ARC - 14); flower.add(f.done(M)); flower.position.set(s.p[0] * K, (s.y + 1) * K, s.p[2] * K); flower.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...s.n)); flower.visible = false; flower.traverse(o => { o.userData.noBox = o.userData.noGhost = true; });
  return { eyes, joys, mouth, flower };
}
export function pot(M, K) {
  const q = new Build(K).add(lathe([[0, 0], [33, 0], [34.6, 1.2], [36, 2.4], [43.4, 35], [43.6, 35.4], [47.4, 35.4], [48.6, 36.4], [50, 49], [49.2, 50.4], [47.6, 51], [46, 50.4], [45.4, 49], [44.6, 44], [0, 44]], 'y', 72), 'potS');
  for (let i = 0; i < 230; i++) { const a = i * 2.39996, r = Math.sqrt(i / 230) * 13 + 32.2, k = .9 + rnd() * 1.5, g = new T.SphereGeometry(1, 6, 5); q.add(g, i % 9 === 0 ? 'pebS' : i % 3 ? 'peb2S' : 'peb3S', [Math.cos(a) * r, 44.6 + rnd() * .8, Math.sin(a) * r], [rnd() * 3, rnd() * 3, rnd() * 3], [k * 1.25, k * .8, k]); }
  return q.done(M);
}
export const clay = () => { const t = texture(512, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const y = rnd() * h, a = .02 + rnd() * .06; g.fillStyle = rnd() < .5 ? `rgba(70,30,14,${a})` : `rgba(255,240,225,${a * 1.6})`; g.fillRect(rnd() * w, y, 20 + rnd() * 120, .7 + rnd() * 1.6); } for (let i = 0; i < 14; i++) { const x = rnd() * w, y = h * (.35 + rnd() * .6), r = 18 + rnd() * 40, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,246,236,.20)'); q.addColorStop(1, 'rgba(255,246,236,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } }); return t; };
