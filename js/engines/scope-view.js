// Что видно в прицел: стрельбище, лист и плита, перекрестье, тень зрачка, просветлённое стекло и лучи.
// Мир плоский и измеряется в метрах на ста метрах: лист в нуле, белая плита на трёхстах — в PLATE.
import * as T from '../../vendor/three.js';
import { texture } from '../materials.js';

const TAU = Math.PI * 2, FACE = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif';
export const RING = .05, PLATE = { x: 1.25, y: .62, r: .083 };      // шаг колец на листе; плита полметра в поперечнике
const LEAF = [-.65, -1.12, 1.3, 1.74], STAND = [.95, .36, .6, .6], PX = 590;      // угол и размер картинок в мире

/* ---------- лист на раме ---------- */
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const plank = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); const tall = h > w; for (let i = 0; i < 26; i++) { g.fillStyle = rnd() < .5 ? 'rgba(60,34,12,.16)' : 'rgba(255,226,176,.16)'; tall ? g.fillRect(x + rnd() * w, y, 1 + rnd() * 1.6, h) : g.fillRect(x, y + rnd() * h, w, 1 + rnd() * 1.6); } g.fillStyle = 'rgba(255,240,210,.4)'; tall ? g.fillRect(x + w - 3, y, 3, h) : g.fillRect(x, y, w, 2.5); g.fillStyle = 'rgba(50,28,8,.4)'; tall ? g.fillRect(x, y, 3, h) : g.fillRect(x, y + h - 3, w, 3); };
export function drawLeaf(g, W, H) {
  const X = x => (x - LEAF[0]) * PX, Y = y => (LEAF[1] + LEAF[3] - y) * PX, s = m => m * PX; seed = 5; g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const k of [-1, 1]) plank(g, X(k * .49) - s(.026), Y(.56), s(.052), s(1.62), '#a9824f'); plank(g, X(-.55), Y(.51), s(1.1), s(.05), '#b98f59'); plank(g, X(-.55), Y(-.46), s(1.1), s(.05), '#a97f4b');
  g.fillStyle = 'rgba(40,30,16,.28)'; g.fillRect(X(-.41), Y(.41), s(.84), s(.84)); g.fillStyle = '#c9a878'; g.fillRect(X(-.435), Y(.435), s(.87), s(.87)); g.fillStyle = '#f7f3e8'; g.fillRect(X(-.42), Y(.42), s(.84), s(.84));
  const l = g.createLinearGradient(X(-.42), Y(.42), X(.42), Y(-.42)); l.addColorStop(0, 'rgba(120,104,80,.13)'); l.addColorStop(.6, 'rgba(255,255,255,.1)'); l.addColorStop(1, 'rgba(255,240,206,.35)'); g.fillStyle = l; g.fillRect(X(-.42), Y(.42), s(.84), s(.84));
  g.fillStyle = '#d9e4ea'; g.beginPath(); g.arc(X(0), Y(0), s(RING * 4), 0, TAU); g.fill(); g.fillStyle = '#f7f3e8'; g.beginPath(); g.arc(X(0), Y(0), s(RING * 2), 0, TAU); g.fill(); g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(X(0), Y(0), s(RING), 0, TAU); g.fill();
  g.strokeStyle = '#26303a'; for (let i = 1; i <= 7; i++) { g.lineWidth = i === 1 ? 4 : 2.6; g.beginPath(); g.arc(X(0), Y(0), s(RING * i), 0, TAU); g.stroke(); }
  g.fillStyle = '#26303a'; g.font = `700 21px ${FACE}`; for (let i = 2; i <= 7; i++) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) g.fillText(i, X(a * RING * (i - .5) * Math.SQRT1_2), Y(b * RING * (i - .5) * Math.SQRT1_2) + 1);
  g.font = `600 19px ${FACE}`; g.fillText('100 m', X(-.355), Y(.388)); g.fillText('1 ring = 7 clicks', X(.275), Y(-.39)); g.fillStyle = '#8f8a7c'; for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { g.beginPath(); g.arc(X(a * .405), Y(b * .405), 4.5, 0, TAU); g.fill(); }
  // трава у ног рамы
  for (let i = 0; i < 520; i++) { const k = i % 2 ? 1 : -1, x = X(k * .49 + (rnd() - .5) * .28), h = 16 + rnd() * 62, y = Y(-1.12) + 4; g.strokeStyle = ['#5d7a34', '#7f9a45', '#a9b45c', '#4c662c'][rnd() * 4 | 0]; g.globalAlpha = .85; g.lineWidth = 1.6 + rnd() * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (rnd() - .5) * 10, y - h * .6, x + (rnd() - .5) * 30, y - h); g.stroke(); } g.globalAlpha = 1;
}
// пробоина: тёмная дырка в яркой наклейке, как на мишенях для пристрелки
export function drawHole(g, x, y) {
  const X = (x - LEAF[0]) * PX, Y = (LEAF[1] + LEAF[3] - y) * PX, r = .0125 * PX, blob = (R, n, k) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = R * (1 + (i === n ? 0 : (Math.sin(i * 2.7 + x * 90) * .5 + Math.sin(i * 4.1 + y * 70) * .5)) * k); g.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } g.closePath(); g.fill(); };
  g.fillStyle = '#ff5a1f'; blob(r * 1.75, 18, .2); g.fillStyle = '#fff2df'; blob(r * 1.08, 14, .14); g.fillStyle = '#17130f'; blob(r * .8, 12, .08);
}
const pic = (w, h, draw) => Object.assign(texture(w, h, draw, { srgb: false, repeat: false }), { premultiplyAlpha: true });
const standTex = () => pic(512, 512, g => { const s = 512 / .6, X = x => (x - STAND[0]) * s, Y = y => (STAND[1] + STAND[3] - y) * s, bar = (x0, y0, x1, y1, w, c, h) => { g.lineCap = 'round'; g.strokeStyle = c; g.lineWidth = w * s; g.beginPath(); g.moveTo(X(x0), Y(y0)); g.lineTo(X(x1), Y(y1)); g.stroke(); g.strokeStyle = h; g.lineWidth = w * s * .3; g.beginPath(); g.moveTo(X(x0) + w * s * .22, Y(y0) - w * s * .2); g.lineTo(X(x1) + w * s * .22, Y(y1) - w * s * .2); g.stroke(); };
  g.fillStyle = 'rgba(60,40,20,.28)'; g.beginPath(); g.ellipse(X(1.25), Y(.40), .25 * s, .02 * s, 0, 0, TAU); g.fill(); for (const k of [-1, 1]) for (const d of [-1, 1]) bar(1.25 + k * .19, .84, 1.25 + k * .19 + d * .045, .40, .013, '#5d5a55', '#b8b0a2'); bar(1.03, .84, 1.47, .84, .016, '#6a6660', '#cfc6b6');
  g.strokeStyle = '#4b4945'; g.lineWidth = 3; for (const k of [-1, 1]) { g.setLineDash([5, 3]); g.beginPath(); g.moveTo(X(1.25 + k * .045), Y(.84)); g.lineTo(X(1.25 + k * .045), Y(.68)); g.stroke(); } g.setLineDash([]); });
export function drawPlate(g, W) {
  const c = W / 2; g.clearRect(0, 0, W, W); const l = g.createLinearGradient(0, 0, W, W); l.addColorStop(0, '#dfe1e0'); l.addColorStop(.6, '#fbfaf5'); l.addColorStop(1, '#fff7e4'); g.fillStyle = '#7c7a74'; g.beginPath(); g.arc(c, c, c - 1, 0, TAU); g.fill(); g.fillStyle = l; g.beginPath(); g.arc(c - 1, c - 1, c - 6, 0, TAU); g.fill();
}
export function drawSplash(g, W, x, y) { const c = W / 2, X = c + x / PLATE.r * c, Y = c - y / PLATE.r * c; g.fillStyle = '#5b5d60'; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, q = 8 + (i * 7 % 5) * 3.4; g.beginPath(); g.moveTo(X + Math.cos(a - .12) * 6, Y + Math.sin(a - .12) * 6); g.lineTo(X + Math.cos(a) * q * 1.5, Y + Math.sin(a) * q * 1.5); g.lineTo(X + Math.cos(a + .12) * 6, Y + Math.sin(a + .12) * 6); g.fill(); } g.beginPath(); g.arc(X, Y, 10, 0, TAU); g.fill(); g.fillStyle = '#a9adb1'; g.beginPath(); g.arc(X + 1.5, Y + 1.5, 4.5, 0, TAU); g.fill(); }

/* ---------- картинка в окуляре ----------
   Не холст на каждый кадр, а одна программа для видеокарты: увеличение, качание, марево и резкость меняются без перерисовки. */
export function makeView() {
  const flat = pic(4, 4, g => { g.fillStyle = '#bac8a0'; g.fillRect(0, 0, 4, 4); }), leaf = pic(Math.round(LEAF[2] * PX), Math.round(LEAF[3] * PX), drawLeaf), plate = pic(256, 256, drawPlate);
  const u = { land: { value: flat }, leaf: { value: leaf }, stand: { value: standTex() }, plate: { value: plate }, aim: { value: new T.Vector2() }, field: { value: 1.6 }, time: { value: 0 }, blur: { value: 0 }, box: { value: new T.Vector2() }, on: { value: 0 }, inv: { value: 1 }, swing: { value: 0 }, puff: { value: new T.Vector3(0, 0, 9) }, mark: { value: new T.Vector3(0, 0, 9) }, heat: { value: 1 } };
  const img = new Image(); img.onload = () => { const l = new T.CanvasTexture(img); l.anisotropy = 4; u.land.value = l; m.uniformsNeedUpdate = true; }; img.src = new URL('../../img/range.webp', import.meta.url).href;
  const m = new T.ShaderMaterial({ uniforms: u, toneMapped: false,
    vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
varying vec2 q; uniform sampler2D land,leaf,stand,plate; uniform vec2 aim,box; uniform float field,time,blur,on,inv,swing,heat; uniform vec3 puff,mark;
float ha(vec2 p){p=fract(p*vec2(.1031,.1130)+.37);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.7);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);vec3 o=vec3(1.,0.,0.);vec4 h=vec4(ha(i),ha(i+o.xy),ha(i+o.yx),ha(i+o.xx));return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
vec4 pic(sampler2D t,vec2 uv,float b){vec2 e=step(vec2(0.),uv)*step(uv,vec2(1.));return texture2D(t,uv,b)*e.x*e.y;}
vec3 world(vec2 w,float b){
  vec3 c=texture2D(land,vec2((w.x+3.2)/8.,(w.y+3.)/6.6),b).rgb;if(b<.01){float g=smoothstep(1.02,.2,w.y),h=smoothstep(.1,-1.2,w.y);c*=1.+g*mix(.36*(nz(w*vec2(150.,90.))-.5)+.24*(nz(w*vec2(310.,190.)+7.)-.5),.42*(nz(vec2(w.x*84.+sin(w.y*23.)*1.2,w.y*17.))-.5)+.3*(nz(vec2(w.x*170.-sin(w.y*31.),w.y*29.)+3.)-.5),h);c*=1.+(1.-g)*step(w.y,1.9)*.12*(nz(w*vec2(120.,70.))-.5);}
  vec4 s=pic(stand,(w-vec2(${STAND[0]},${STAND[1]}))/vec2(${STAND[2]},${STAND[3]}),b);c=c*(1.-s.a)+s.rgb;
  vec2 p=w-vec2(${PLATE.x},${PLATE.y});float cs=cos(swing);p.y=${PLATE.r}-(${PLATE.r}-p.y)/max(.2,cs);s=pic(plate,p/${PLATE.r}*.5+.5,b);c=c*(1.-s.a)+s.rgb*(1.+.35*sin(swing));
  if(puff.z<1.6){vec2 d=(w-puff.xy-vec2(.02*puff.z,.035*puff.z))/(.025+.075*sqrt(puff.z));float n=.8+.2*sin(d.x*5.+puff.z*3.)*sin(d.y*6.+1.);c=mix(c,vec3(.80,.68,.52),smoothstep(1.,.1,length(d)*n)*(1.-puff.z/1.6)*.85);}
  s=pic(leaf,(w-vec2(${LEAF[0]},${LEAF[1]}))/vec2(${LEAF[2]},${LEAF[3]}),b);c=c*(1.-s.a)+s.rgb;
  return c;
}
float bar(float d,float w,float e){return 1.-smoothstep(w-e,w+e,d);}
void main(){
  float r=length(q);vec2 d=q*inv*(1.+.03*r*r),w=aim+d*field;
  w+=heat*.0017*vec2(sin(w.y*41.+time*3.9+sin(w.x*13.+time*1.3)*1.4),.7*sin(w.y*57.-time*5.1+w.x*17.))*smoothstep(-1.6,.5,w.y);
  vec3 c=vec3(0.);
  if(blur>.004){float g=0.;for(int i=0;i<16;i++){g+=2.399963;float k=sqrt((float(i)+.5)/16.);c+=world(w+vec2(cos(g),sin(g))*k*blur*field*.2,min(5.,log2(1.+blur*42.)));}c/=16.;}
  else{vec2 e=q*r*r*field*.0024;vec3 m=world(w,0.);c=vec3(world(w+e,0.).r,m.g,world(w-e,0.).b);}
  float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.14)*vec3(1.02,1.025,.995);c=clamp((c-.5)*1.07+.515,0.,1.);
  float px=fwidth(q.x)*.7+blur*.03,x=abs(q.x),y=abs(q.y),k=1./(1.+blur*34.);
  if(mark.z<1.){vec2 z=(mark.xy-aim)/field*inv;float R=mix(.34,.055,smoothstep(0.,.45,mark.z));c=mix(c,vec3(1.,.42,.1),bar(abs(length(q-z)-R),.006,px)*(1.-smoothstep(.55,1.,mark.z)));}
  float a=max(bar(y,mix(.0026,.017,smoothstep(.64,.67,x)),px),bar(x,mix(.0026,.017,smoothstep(.64,.67,y)),px));
  for(int i=1;i<5;i++){float p=float(i)*.125;a=max(a,max(bar(length(vec2(x-p,y)),.0105,px),bar(length(vec2(x,y-p)),.0105,px)));}
  c=mix(c,vec3(.035,.035,.04),a*.96*k);
  c*=1.-.38*pow(r,5.);c*=smoothstep(1.22,.90,length(q*.93-box))*step(length(box),2.4);c*=1.-smoothstep(.972,.99,r);
  gl_FragColor=vec4(c*on,1.);
}` });
  return { m, u, leaf, plate };
}

/* ---------- просветлённое стекло ----------
   Почти прозрачно в середине, к краю отблёскивает лиловым и зелёным, окно студии отражается дважды: от передней и от задней стороны. */
export const coat = (a = [.50, .20, .86], b = [.10, .62, .44], base = .03, win = 1, tint = 1) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, uniforms: { A: { value: new T.Vector3(...a) }, B: { value: new T.Vector3(...b) }, base: { value: base }, W: { value: win }, G: { value: tint } },
  vertexShader: 'varying vec3 n,v,a;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;a=normalMatrix*vec3(0.,0.,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec3 n,v,a;uniform vec3 A,B;uniform float base,W,G;
float win(vec2 p,vec2 c,vec2 s,float e){p=abs(p-c)-s;return (1.-smoothstep(-e,e,p.x))*(1.-smoothstep(-e,e,p.y));}
void main(){vec3 V=normalize(v),N=normalize(n),X=normalize(a);float s=sign(dot(N,V));N*=s;X*=sign(dot(X,V));float c=dot(N,V),f=pow(1.-c,2.2);vec3 x=normalize(vec3(V.z,0.,-V.x)),y=cross(V,x),d=(N-X)*3.1;
  vec2 m=vec2(dot(x,d),dot(y,d))+vec2(dot(x,X),dot(y,X))*.55;m+=vec2(m.y*.16,-m.x*.10)*(1.+.4*dot(m,m));
  float w=W*(s>0.?win(m,vec2(-.30,.36),vec2(.17,.15),.045)*(1.-.45*win(m,vec2(-.30,.36),vec2(.010,.3),.012))*(1.-.45*win(m,vec2(-.30,.36),vec2(.3,.008),.012)):0.),w2=W*(s<0.?win(m,vec2(.26,-.30),vec2(.12,.10),.06):0.);
  float ga=exp(-dot(m-vec2(-.42,.30),m-vec2(-.42,.30))*3.4),gb=exp(-dot(m-vec2(.46,-.34),m-vec2(.46,-.34))*2.6);
  vec3 col=(A*ga+B*gb+mix(A,B,.5+.5*m.x)*(f*.9+.12))/max(.12,ga+gb+f*.9+.12)*(.75+.5*f+.35*gb);col=mix(col,vec3(1.),clamp(w,0.,1.)*.92);col=mix(col,A*1.3+.12,w2*.8);
  gl_FragColor=vec4(col,clamp(base+(f*.5+ga*.16+gb*.24)*G+w*.62+w2*.24,0.,1.));}` });

/* ---------- лучи ----------
   Верхние жёлтые, нижние синие: видно, как картинка переворачивается дважды. Точки считает тонкая линза. */
export class Rays {
  constructor(K) {
    this.K = K; this.h = [11.4, 7.4, 3.4, -3.4, -7.4, -11.4]; const n = this.h.length, m = this.m = 10, p = n * m * 4, g = this.g = new T.BufferGeometry(), c = new Float32Array(p * 3), ix = [], Y = [1, .56, .04], U = [.10, .50, 1];
    this.h.forEach((h, i) => { for (let j = 0; j < m * 4; j++) c.set(h > 0 ? Y : U, (i * m * 4 + j) * 3); for (let j = 0; j < m - 1; j++) for (let k = 0; k < 4; k++) { const a = (i * m + j) * 4, b = a + 4, q = (k + 1) % 4; ix.push(a + k, a + q, b + k, a + q, b + q, b + k); } });
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(p * 3), 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(ix);
    this.mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: T.DoubleSide, toneMapped: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; Object.assign(this.mesh.userData, { noGhost: true, noBox: true }); this.mesh.visible = false;
  }
  // za, zb — оборачивающие линзы, dx, dy — куда барабаны сдвинули трубку
  set(za, zb, dx, dy) {
    const O = -143, F1 = -24, F2 = 82, E = 111.5, X = 139, K = this.K, a = this.g.attributes.position.array, w = .42; let o = 0;
    for (const h of this.h) {
      const ya = -h * (za - F1) / (F1 - O), yf = -ya * (E - F2) / (F2 - zb), ye = yf * .82, P = [[-250, h, 0], [O - 4, h, 0], [O, h, 0], [F1, 0, .6], [za + 4, ya, 1], [zb - 4, ya, 1], [F2, 0, .5], [E, yf, 0], [X, ye, 0], [235, ye, 0]];
      for (const [z, y, k] of P) for (const [i, j] of [[-w, -w], [w, -w], [w, w], [-w, w]]) { a[o++] = (dx * k + i) * K; a[o++] = (y + dy * k + j) * K; a[o++] = z * K; }
    } this.g.attributes.position.needsUpdate = true;
  }
}
