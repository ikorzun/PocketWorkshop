// Тостер: хром с отражением комнаты, накал нихрома, хлеб, который румянится, и всё, что видно над прорезями.
import * as T from '../../vendor/three.js';
import { matcap, texture, rim } from '../materials.js';

const PI = Math.PI, TAU = PI * 2, MM = 1 / .026, FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif';
let seed = 41; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, f3 = a => new T.Float32BufferAttribute(a, 3);
// общие ручки: накал 0…1, переход из мира в чертёж тостера, часы
export const heat = { k: { value: 0 }, lid: { value: 0 }, m: { value: new T.Matrix4() }, t: { value: 0 } };

const HEAD = `uniform mat4 heatM;uniform float heatK,heatT,lidK;varying vec3 vM;
float deepAt(vec3 p){return mix(1.,.05+.95*exp(-max(0.,184.-p.y)/13.),lidK*step(abs(p.x),126.8)*step(abs(p.z),78.8)*step(34.,p.y));}      // под корпусом темно: свет попадает только через прорези
vec3 glowAt(vec3 p){vec3 d=max(abs(vec3(p.x,p.y-116.,p.z))-vec3(74.,58.,38.),0.);return vec3(1.,.38,.07)*heatK*exp(-length(d)/15.);}
float backAt(vec3 p,vec3 n){return mix(1.,.2,smoothstep(.2,.8,dot(n,vec3(p.x/84.,0.,p.z/42.))));}      // спинки, обращённые наружу, почти не светятся
`;
// добавка к готовому маткапу: свои строки до расчёта цвета и после него
function patch(m, key, pars, before, after, uni = {}) {
  const f = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    f(s); Object.assign(s.uniforms, { heatK: heat.k, lidK: heat.lid, heatM: heat.m, heatT: heat.t }, uni);
    s.vertexShader = 'uniform mat4 heatM;varying vec3 vM,vL;varying vec2 vU;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\nvM=(heatM*modelMatrix*vec4(position,1.)).xyz*${MM.toFixed(4)};vL=position*${MM.toFixed(4)};vU=uv;`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', () => HEAD + 'varying vec3 vL;varying vec2 vU;\n' + pars + 'void main() {').replace('vec3 V=normalize(vViewPosition),mc', () => before + '\nvec3 V=normalize(vViewPosition),mc').replace(/vec3 outgoingLight=([^;]*);/, 'vec3 outgoingLight=$1;' + after);
  };
  m.customProgramCacheKey = () => key; return m;
}
const THIN = 'if(opacity<.999){float fx=1.-abs(dot(normal,normalize(vViewPosition)));diffuseColor.a*=mix(1.,.3+2.4*fx*fx,(1.-opacity)/.8);}';      // «See inside»: в лоб стенка прозрачна, по краям видна
// всё, что стоит рядом с лентой, подсвечено тёплым; self — сама лента: от тёмно-красного к оранжевому
export const hot = (m, amount = .8, self) => self
  ? patch(m, 'hotSelf' + JSON.stringify(m.defines), '', '', 'outgoingLight*=deepAt(vM);{float q=clamp(heatK*(.93+.07*sin(vM.y*.31+heatT*1.7)),0.,1.);vec3 g=mix(mix(vec3(.42,.03,.01),vec3(1.,.2,.02),smoothstep(.15,.6,q)),vec3(1.,.52,.14),smoothstep(.55,1.,q));outgoingLight=mix(outgoingLight,g*1.12,smoothstep(.02,.3,q));}')
  : patch(m, 'hot' + JSON.stringify(m.defines), 'uniform float hotA;\n', '', 'outgoingLight*=deepAt(vM);outgoingLight*=1.-.72*heatK*lidK*step(abs(vM.x),126.8)*step(abs(vM.z),78.8);outgoingLight+=glowAt(vM)*backAt(vM,mat3(heatM)*(vec4(normal,0.)*viewMatrix).xyz)*hotA*(.3+.7*diffuseColor.rgb);' + THIN, { hotA: { value: amount } });

/* ---------- хром: отражение светлой комнаты считается по-честному, лучом ---------- */
const ROOM = `uniform float slotK,wobK;
float band(float a,float b,float x,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
vec3 room(vec3 r,vec3 p,vec3 v){
  float az=atan(dot(cross(v,r),vec3(0.,1.,0.)),dot(vec3(v.x,0.,v.z),vec3(r.x,0.,r.z))),y=r.y,wy=max(fwidth(y),.006),wa=max(min(fwidth(az),.3),.008);
  // стол: белый, у самого корпуса тень; за краем стола темно, дальше светлеет пол
  vec3 q=p+r*(p.y/max(.02,-y));float far=length(q.xz),foot=length(max(abs(q.xz)-vec2(120.,72.),0.)),wf=max(min(fwidth(q.x)+fwidth(q.z),300.),3.);vec2 e=abs(q.xz-vec2(30.,-10.))-vec2(400.,290.);float off=max(e.x,e.y);
  vec3 table=mix(vec3(.98,.98,.975),vec3(.47,.48,.51),smoothstep(130.,430.,far));table*=1.-.80*exp(-foot/30.);table*=1.-.16*smoothstep(.1,.9,sin(az*2.+q.x*.004+1.2));
  vec3 floorC=mix(vec3(.05,.05,.053),vec3(.40,.39,.385),smoothstep(0.,1500.,off));floorC=mix(floorC,vec3(.15,.145,.15),smoothstep(1500.,5200.,off));floorC*=.86+.14*sin(az*3.+.6);
  vec3 low=mix(table,floorC,smoothstep(-wf,wf,off));low=mix(low,vec3(.62,.60,.58),(1.-smoothstep(4.,8.+wf*2.,abs(off-4.)))*.6);
  // стена, окно с переплётом слева, полка и лампа справа, светлый потолок
  vec3 wall=mix(vec3(.34,.345,.36),vec3(.74,.745,.76),smoothstep(.02,.62,y));wall=mix(vec3(.10,.10,.11),wall,smoothstep(.03,.085+wy,y));
  float win=band(-1.25,-.28,az,wa)*band(.15,.74,y,wy),bars=band(-.80,-.75,az,wa)+band(.44,.465,y,wy);wall=mix(wall,vec3(1.22,1.24,1.28),win*(1.-.72*min(1.,bars)));
  float shelf=band(.55,1.5,az,wa)*band(.30,.33,y,wy),lamp=band(.95,1.32,az,wa)*band(.40,.66,y,wy*1.5);wall=mix(wall,vec3(.17,.16,.16),shelf);wall=mix(wall,vec3(1.2,1.1,.94),lamp);
  wall=mix(wall,vec3(.97,.975,.99),smoothstep(.70,.95,y));
  vec3 c=mix(low,wall,smoothstep(-wy,wy,y));
  return mix(c,c*vec3(.62,.64,.70)*mix(.55,1.15,smoothstep(.25,.95,max(c.r,c.b))),rimD);      // ночью в комнате темнее, окно остаётся
}
`;
export const chrome = ({ slots = false, wob = 0 } = {}) => patch(matcap('ground', { shade: [.62, .63, .66] }), 'chromeRoom', 'uniform float rimD;\n' + ROOM, '',
  `{ vec3 eye=(heatM*vec4(cameraPosition,1.)).xyz*${MM.toFixed(4)},v=normalize(eye-vM),n=normalize(mat3(heatM)*(vec4(normal,0.)*viewMatrix).xyz);
     n=normalize(n+wobK*vec3(sin(vM.y*.052+vM.z*.031+1.),sin(vM.x*.037+vM.z*.049),sin(vM.x*.043+vM.y*.061+2.)));
     vec3 r=reflect(-v,n);vec3 c=room(r,vL,v);
     float tb=(-r.y)/max(.05,length(r.xz)),base=slotK*smoothstep(.0,1.,tb)*step(vL.y,120.)*(1.-smoothstep(32.+tb*4.,34.+tb*13.,vL.y));c=mix(c,vec3(.035,.03,.03),base*.94);
     float f=pow(1.-max(0.,dot(n,v)),5.);c*=mix(vec3(.93,.945,.965),vec3(1.),f);outgoingLight=c*mix(vec3(.74,.75,.78),vec3(1.),sh);
     {vec2 gq=max(vec2(abs(vM.x),abs(abs(vM.z)-21.))-vec2(56.,3.),0.);outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.,.60,.30)+vec3(.10,.03,0.),slotK*heatK*.85*exp(-max(0.,length(gq)-8.)/9.)*smoothstep(170.,186.,vM.y));} }` + THIN, { rimD: rim, slotK: { value: slots ? 1 : 0 }, wobK: { value: wob } });

/* ---------- хлеб ---------- */
const CRUMB = `uniform float brown,printK,kindK,inK;uniform sampler2D print;uniform vec3 bites[4];
float hh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float pore(vec3 p,float c){vec3 i=floor(p/c);float m=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec3 g=i+vec3(x,y,0.);vec3 o=vec3(hh(g),hh(g+17.),.5);float r=.16+.36*hh(g+31.)*hh(g+5.);vec2 d=(p/c-g-o).xy;d.x*=.8+.5*hh(g+9.);m=max(m,1.-smoothstep(r*.55,r,length(d)));}return m;}
vec3 toastRamp(float t){vec3 c=mix(vec3(.985,.945,.83),vec3(.96,.80,.47),smoothstep(.08,.30,t));c=mix(c,vec3(.80,.47,.15),smoothstep(.28,.52,t));c=mix(c,vec3(.44,.20,.055),smoothstep(.50,.78,t));c=mix(c,vec3(.115,.062,.035),smoothstep(.76,1.02,t));return mix(c,vec3(.030,.027,.027),smoothstep(1.0,1.3,t));}
float biteAt(vec2 p){float d=1e3;for(int i=0;i<4;i++){if(bites[i].z<=0.)continue;vec2 q=p-bites[i].xy;d=min(d,length(q)-bites[i].z+1.5*abs(sin(atan(q.y,q.x)*7.)));}return d;}
vec3 dent(vec3 n,float h){vec3 X=-dFdx(vViewPosition),Y=-dFdy(vViewPosition),a=cross(Y,n),b=cross(n,X);float d=dot(X,a);return normalize(abs(d)*n-sign(d)*(dFdx(h)*a+dFdy(h)*b));}
`;
const BAKE = `
{ float cut=biteAt(vL.xy);if(cut<0.)discard;
  float fine=1.-smoothstep(.25,.9,fwidth(vL.x)+fwidth(vL.y)),n1=nn(vL*.07+3.),n2=nn(vL*.35+9.),n3=nn(vL*1.7);bool waffle=kindK>.5&&kindK<1.5;
  float side=vU.x,crust=waffle?0.:smoothstep(.945,.985,side),p1=pore(vL,4.6),p2=pore(vL+40.,2.1),h=0.,t=brown,pic=0.;
  if(gl_FrontFacing){
    vec2 q=vec2(vL.x*(vL.z>0.?1.:-1.),vL.y)/92.+vec2(.5,.02);if(printK>0.&&crust<.5&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)pic=texture2D(print,q).r*printK;
    float wires=0.;if(!waffle){float x=abs(mod(vL.x+7.5,15.)-7.5);wires=(1.-smoothstep(.7,2.6,x))*(1.-crust)*(1.-pic*.8);}
    t=brown*(.80+.34*n1+.16*n2)*(1.-mix(.36,.13,smoothstep(.7,1.15,brown))*wires)*mix(1.,1.18,smoothstep(.72,.95,side))*mix(1.,.80,smoothstep(60.,104.,vL.y)*.6)+pic*(.5*smoothstep(.05,.36,brown)*(1.-smoothstep(.8,1.05,brown))-.62*smoothstep(.95,1.2,brown));
    if(waffle)t=.16+brown*(.60+.62*side)*(.86+.28*n1);
    vec3 c=toastRamp(t);float holes=max(p1,p2*.7)*(waffle?.25:1.);c*=1.-holes*mix(.20,.38,smoothstep(.1,.5,brown))*(1.-crust);c*=.95+.10*n3;c=mix(c,c*vec3(.90,.875,.82),pic*(1.-smoothstep(.05,.3,brown)));
    vec3 cr=mix(vec3(.63,.33,.11),vec3(.76,.46,.18),n2*.7+.3*n1);cr=mix(cr,vec3(.05,.036,.032),smoothstep(.62,1.25,brown*(.8+.4*n1)));if(kindK>1.5){cr=mix(vec3(.58,.27,.075),vec3(.74,.42,.13),n1);cr=mix(cr,vec3(.05,.036,.032),smoothstep(.7,1.25,brown));}
    c=mix(c,cr,crust);h=-holes*.034*(1.-crust)+n3*.006+n2*.012*(1.-crust*.6)-pic*.02;c=mix(c,vec3(.98,.93,.80)*(1.-p2*.2),(1.-smoothstep(.2,1.5,cut))*.8);
    diffuseColor.rgb=c;normal=dent(normal,h*fine*.9);
  }else{ vec3 c=vec3(.97,.92,.79)*(1.-max(p1,p2*.6)*.26)*(.95+.1*n3);diffuseColor.rgb=mix(c,toastRamp(brown),.16);normal=normalize(vViewPosition); } }`;
export const toastMat = i => {
  const u = { brown: { value: 0 }, printK: { value: 0 }, kindK: { value: 0 }, inK: { value: 0 }, print: { value: PRINTS[i].map }, bites: { value: [0, 1, 2, 3].map(() => new T.Vector3()) } };
  const m = patch(matcap('porcelain', { shade: [.62, .56, .52], side: T.DoubleSide }), 'toast', CRUMB, BAKE, 'outgoingLight*=mix(1.,sqrt(deepAt(vM)),inK);outgoingLight*=mix(1.,.86,smoothstep(.95,1.3,brown));outgoingLight+=glowAt(vM)*.85*(.35+.65*diffuseColor.rgb);', u);
  m.userData.u = u; return m;
};

/* ---------- картинки, которые выжигает тостер ---------- */
const pic = (name, draw) => ({ name, map: texture(512, 512, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, w / 2); }, { srgb: false, repeat: false }) });
const gearPath = (g, c, n, r0, r1) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, s = TAU / n; [[-.34, r0], [-.2, r1], [.2, r1], [.34, r0]].forEach(([k, r], j) => g[i + j ? 'lineTo' : 'moveTo'](c + Math.cos(a + k * s) * r, c + Math.sin(a + k * s) * r)); } g.closePath(); };
export const PRINTS = [
  pic('A smile', (g, w, c) => { g.lineWidth = 30; g.beginPath(); g.arc(c, c, 196, 0, TAU); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(c + s * 68, c - 54, 23, 40, 0, 0, TAU); g.fill(); } g.beginPath(); g.arc(c, c + 6, 116, .32, PI - .32); g.stroke(); }),
  pic('A gear', (g, w, c) => { gearPath(g, c, 10, 156, 214); g.arc(c, c, 62, 0, TAU, true); g.fill('evenodd'); }),
  pic('Hello', (g, w, c) => { g.font = `900 150px ${FACE}`; g.fillText('HELLO', c, c - 36, w - 44); g.lineWidth = 26; g.beginPath(); g.arc(c, c - 150, 260, .95, PI - .95); g.stroke(); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, r = i % 2 ? 20 : 48; g[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * r, 104 + Math.sin(a) * r); } g.closePath(); g.fill(); }),
  pic('Today', (g, w, c) => { const d = new Date(), m = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')[d.getMonth()]; g.lineWidth = 20; g.beginPath(); g.roundRect(58, 52, w - 116, w - 100, 44); g.stroke(); g.font = `900 100px ${FACE}`; g.fillText(m, c, 134); g.fillRect(58, 190, w - 116, 16); g.font = `900 210px ${FACE}`; g.fillText(String(d.getDate()), c, 330); }),
  pic('A heart', (g, w, c) => { g.beginPath(); g.moveTo(c, 432); g.bezierCurveTo(20, 262, 70, 66, 190, 84); g.bezierCurveTo(232, 92, 250, 124, c, 156); g.bezierCurveTo(262, 124, 280, 92, 322, 84); g.bezierCurveTo(442, 66, 492, 262, c, 432); g.fill(); }),
  pic('A bolt', (g, w, c) => { g.beginPath(); [[300, 40], [118, 282], [236, 282], [196, 472], [394, 214], [270, 214]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); }),
];

/* ---------- ломтики: начало внизу посередине, лицо в +z ---------- */
const mesh = (P, U, ix, mat, K) => { const g = new T.BufferGeometry(); g.setAttribute('position', f3(P.map(v => v * K))); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('grain', new T.BufferAttribute(new Float32Array(P.length / 3 * 4), 4)); const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; };
// кольца контура от середины лица до середины спины; u — доля от середины к краю (1 — корка)
function loaf(outline, prof, cx, cy, wave) {
  const P = [], U = [], ix = [], n = outline.length; for (const [s, z] of prof) for (const [x, y] of outline) { const X = cx + (x - cx) * s, Y = cy + (y - cy) * s; P.push(X, Y, z + (Math.abs(z) > 5 ? Math.sign(z) * wave(X, Y) : 0)); U.push(Math.min(1, s), 0); }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); } return [P, U, ix];
}
export function breadShape(i, M, K) {
  const mat = M['toast' + i], s = new T.Shape(); s.moveTo(-47, 0); s.lineTo(47, 0); s.quadraticCurveTo(52, 0, 52, 5); s.bezierCurveTo(51, 26, 50, 44, 49.6, 58); s.bezierCurveTo(50, 63, 56, 66, 56, 77); s.bezierCurveTo(56, 94, 38, 103, 0, 104); s.bezierCurveTo(-38, 103, -56, 94, -56, 77); s.bezierCurveTo(-56, 66, -50, 63, -49.6, 58); s.bezierCurveTo(-50, 44, -51, 26, -52, 5); s.quadraticCurveTo(-52, 0, -47, 0);
  const out = s.getSpacedPoints(110).slice(0, -1).map(p => [p.x, p.y]), prof = [[.001, 6.2], [.35, 6.3], [.65, 6.4], [.86, 6.5], [.94, 6.5], [.968, 6.2], [.988, 5.3], [1, 3.6], [1.006, 0], [1, -3.6], [.988, -5.3], [.968, -6.2], [.94, -6.5], [.86, -6.5], [.65, -6.4], [.35, -6.3], [.001, -6.2]];
  const wave = (x, y) => .34 * Math.sin(x * .07 + i * 2 + 1) * Math.sin(y * .06 + i), bread = mesh(...loaf(out, prof, 0, 50, wave), mat, K);
  // вафля: клетка с глубокими карманами
  const lines = (a, b, n, rib) => { const c = (b - a - rib) / n, r = [a]; for (let k = 0; k < n; k++) r.push(a + rib + k * c, a + rib + k * c + 1.5, a + (k + 1) * c - 1.5, a + (k + 1) * c); r.push(b); return r; }, X = lines(-52, 52, 6, 4.2), Y = lines(1, 103, 6, 4.2), P = [], U = [], ix = [], nx = X.length, deep = (list, k) => { const m = (k - 1) % 4; return k > 0 && k < list.length - 1 && (m === 1 || m === 2); };
  const round = (x, y) => { const cx = 40, y0 = 13, y1 = 91, dx = Math.max(0, Math.abs(x) - cx), dy = y < y0 ? y - y0 : y > y1 ? y - y1 : 0, l = Math.hypot(dx, dy); if (l <= 12 || !dx) return [x, y]; const f = 12 / l; return [Math.sign(x) * (cx + dx * f), (y < y0 ? y0 : y1) + dy * f]; };
  for (const z of [1, -1]) Y.forEach((y, j) => X.forEach((x, k) => { const d = deep(X, k) && deep(Y, j), e = !k || !j || k === nx - 1 || j === Y.length - 1; P.push(...round(x, y), z * (d ? 2.6 : e ? 5.4 : 7)); U.push(d ? .1 : 1, 0); })); const half = nx * Y.length;
  for (let j = 0; j < Y.length - 1; j++) for (let k = 0; k < nx - 1; k++) { const a = j * nx + k, b = a + 1, c = a + nx, d = c + 1; ix.push(a, b, c, b, d, c, half + a, half + c, half + b, half + b, half + c, half + d); }
  const edge = [...X.map((_, k) => k), ...Y.slice(1).map((_, j) => (j + 2) * nx - 1), ...X.slice(1).map((_, k) => half - 2 - k), ...Y.slice(1, -1).map((_, j) => (Y.length - 2 - j) * nx)]; edge.forEach((a, q) => { const b = edge[(q + 1) % edge.length]; ix.push(a, a + half, b, b, a + half, b + half); });
  const waffle = mesh(P, U, ix, mat, K);
  // половинка бублика: срез лицом, спинка глянцевая с кунжутом
  const ring = [...Array(72)].map((_, k) => [Math.cos(k / 72 * TAU), Math.sin(k / 72 * TAU)]), bp = [[14, 7, .5], [22, 7.2, .6], [34, 7.2, .7], [44, 7, .85], [49, 6.6, .93], [51.4, 5, 1], [52, 2, 1], [50.6, -2, 1], [46, -5.6, 1], [38, -7.4, 1], [30, -7.6, 1], [22, -6.4, 1], [16, -3.4, 1], [13, 0, 1], [12.6, 4, 1], [13, 6, .96], [14, 7, .5]], Q = [], W = [], jx = [];
  bp.forEach(([r, z, c]) => ring.forEach(([x, y]) => { Q.push(x * r, 52 + y * r, z + (c < .9 ? .3 * Math.sin(x * r * .12 + 1) * Math.sin(y * r * .1) : 0)); W.push(c, 0); })); for (let j = 0; j < bp.length - 1; j++) for (let k = 0; k < 72; k++) { const a = j * 72 + k, b = j * 72 + (k + 1) % 72; jx.push(a, a + 72, b, b, a + 72, b + 72); }
  const bagel = new T.Group(), sd = []; bagel.add(mesh(Q, W, jx, mat, K)); for (let k = 0; k < 90; k++) { const a = rnd() * TAU, r = 19 + rnd() * 28, z = r < 30 ? -6 - (r - 19) * .13 : r < 38 ? -7.5 : -7.4 + (r - 38) * .24, g = new T.SphereGeometry(1, 6, 5); g.scale(1.5, .9, .5); g.rotateZ(rnd() * PI); g.translate(Math.cos(a) * r, 52 + Math.sin(a) * r, z - .1); sd.push(g); } const sg = T.mergeGeometries(sd); sg.scale(K, K, K); sg.setAttribute('grain', new T.BufferAttribute(new Float32Array(sg.attributes.position.count * 4), 4)); const seeds = new T.Mesh(sg, M.seedT); seeds.castShadow = true; bagel.add(seeds);
  return [bread, waffle, bagel];
}

/* ---------- над прорезями: отсвет, дрожащий воздух, крошки ---------- */
export const CRUMBS = 34;
export function sheet(K) {
  const quiet = m => { m.userData.noGhost = m.userData.noBox = true; m.visible = false; m.castShadow = false; m.frustumCulled = false; return m; }, own = (g, o) => quiet(new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, ...o })));
  const slots = T.mergeGeometries([21, -21].map(z => new T.PlaneGeometry(126 * K, 20 * K).rotateX(-PI / 2).translate(0, 181 * K, z * K)));
  const fog = own(slots, { uniforms: { k: heat.k }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying vec2 u;void main(){float a=(1.-pow(abs(u.x),6.))*(1.-pow(abs(u.y),4.));gl_FragColor=vec4(1.,.50,.10,a*k*.38);}' }); fog.renderOrder = 5;
  const haze = own(new T.PlaneGeometry(1, 1, 1, 1), { uniforms: { k: heat.k, t: heat.t, d: rim }, vertexShader: `varying vec2 u;void main(){u=uv;vec3 b=(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz,up=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz),s=normalize(cross(up,normalize(-b)));gl_Position=projectionMatrix*vec4(b+s*position.x*${(150 * K).toFixed(3)}+up*(position.y+.5)*${(120 * K).toFixed(3)},1.);}`,
    fragmentShader: `uniform float k,t,d;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      void main(){float x=u.x*9.+(n(vec2(u.x*5.,u.y*3.-t*1.5))-.5)*2.2,w=n(vec2(x,u.y*1.6-t*1.1)),l=smoothstep(.56,.7,w)-smoothstep(.70,.86,w),e=smoothstep(0.,.12,u.y)*pow(1.-u.y,1.4)*(1.-pow(abs(u.x*2.-1.),3.));gl_FragColor=vec4(mix(vec3(.62,.60,.60),vec3(1.,.90,.82),d),l*e*k*mix(.2,.13,d));}` }); haze.position.y = 190 * K; haze.renderOrder = 6;
  const g = new T.BufferGeometry(), ix = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(CRUMBS * 12), 3)); for (let i = 0; i < CRUMBS; i++) { const a = i * 4; ix.push(a, a + 1, a + 2, a, a + 3, a + 1, a, a + 2, a + 3, a + 1, a + 3, a + 2); } g.setIndex(ix); const crumbs = quiet(new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x9a6227, side: T.DoubleSide })));
  return { fog, haze, crumbs };
}
