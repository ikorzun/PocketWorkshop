// Озеро: круглый кусок воды с берегом. Своя система: начало в середине воды, +Z к игроку, единицы сцены. Плюс живая леска.
import * as T from '../../vendor/three.js';
import { lathe, cyl, Build } from '../kit.js';
import { matcap, paint } from '../materials.js';

const PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;
export const RAD = 11.4, shore = a => RAD * (1 + .035 * Math.sin(a * 3 + .6) + .025 * Math.sin(a * 5 + 2) + .012 * Math.sin(a * 9));      // берег чуть неровный

/* ---------- вода: всё считает шейдер — рябь, круги от поплавка, тень рыбы, отражение окна ---------- */
const water = () => new T.ShaderMaterial({
  uniforms: { t: { value: 0 }, R: { value: RAD }, ring: { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, 9, 0)) }, fish: { value: new T.Vector4(0, 0, 0, 0) }, kind: { value: new T.Vector2(1, 0) } },
  vertexShader: 'varying vec2 q;varying vec3 w;void main(){q=position.xz;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `
uniform float t,R;uniform vec4 ring[6];uniform vec4 fish;uniform vec2 kind;varying vec2 q;varying vec3 w;
vec2 wave(vec2 p,vec2 d,float k,float s,float a){return d*k*a*cos(dot(p,d)*k+t*s);}
float body(vec2 p,float L){float x=p.x/L,w=.17*pow(max(0.,1.-pow(abs(x*1.05-.08),2.3)),.8)*(1.-.45*smoothstep(-.1,-.8,x));float tail=step(x,-.72)*smoothstep(-1.12,-1.,x)*(.02+.75*(-.72-x));return (max(w,tail)-9.*max(0.,abs(x+.06)-1.04))*L-abs(p.y);}
void main(){
  vec2 g=wave(q,vec2(.8,.6),1.1,1.3,.012)+wave(q,vec2(-.5,.86),1.9,-1.7,.007)+wave(q,vec2(.96,-.28),3.3,2.3,.003);float foam=0.;
  for(int i=0;i<6;i++){vec4 r=ring[i];if(r.w<=0.)continue;vec2 d=q-r.xy;float l=length(d)+.001,f=r.z*2.6,e=exp(-r.z*1.15)*r.w,b=exp(-pow((l-f)*1.15,2.))*step(.0,f)+.6*exp(-pow((l-f*.55)*1.5,2.));g+=d/l*cos((l-f)*7.)*b*e*.34;foam+=b*e*smoothstep(.55,1.,cos((l-f)*7.))*.35;}
  vec3 n=normalize(vec3(-g.x,1.,-g.y)),v=normalize(cameraPosition-w);
  float d=length(q)/R,deep=1.-smoothstep(.45,1.02,d+.05*sin(atan(q.y,q.x)*7.+1.));
  vec3 c=mix(vec3(.32,.66,.58),vec3(.05,.29,.36),deep);
  float ca=cos(fish.z),sa=sin(fish.z);vec2 p=q+g*1.4-fish.xy;p=vec2(p.x*ca+p.y*sa,-p.x*sa+p.y*ca);p.y+=sin(p.x*1.6-t*7.)*.11*smoothstep(.5,-1.6,p.x)*kind.y;
  float s=smoothstep(-.22,.12,body(p,2.1*kind.x));c=mix(c,vec3(.0,.02,.035),s*fish.w*.92);
  vec3 r=reflect(-v,n);float F=.035+.7*pow(1.-max(dot(n,v),0.),4.);
  float win=smoothstep(.05,.16,r.y)*(1.-smoothstep(.9,1.,r.y));vec3 sky=mix(vec3(.55,.72,.80),vec3(.90,.96,.98),smoothstep(.1,.75,r.y));
  c=mix(c,sky,F*win*(1.-.6*s*fish.w));vec3 L=normalize(vec3(-.40,.62,-.68));c+=vec3(1.,.97,.9)*(pow(max(dot(r,L),0.),260.)*.9+pow(max(dot(r,L),0.),22.)*.10);
  c+=vec3(.85,.95,.95)*(foam+.22*smoothstep(.965,1.0,d+.012*sin(t*1.4+atan(q.y,q.x)*5.)));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}` });

// полоса вокруг пруда: профиль [доля от берега, добавка, высота], по нему оборачиваем неровный контур
function band(prof, n = 120, jit = 0, seed = 3) {
  const p = [], ix = [], uv = [], m = prof.length, r = seeded(seed), J = Array.from({ length: n }, () => prof.map(() => (r() - .5) * jit));
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const a = i / n * TAU, [add, y] = prof[j], q = shore(a) + add; p.push(Math.cos(a) * q, y + J[i % n][j], Math.sin(a) * q); uv.push(i / n * 24, j / m); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j < m; j++) { const a = j, b = n * m + j, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); for (const k of [a, b]) N.setXYZ(k, v.x, v.y, v.z); } return g;
}
// изогнутый лист: от корня вверх, к концу сужается
function blade(h, w, lean, turn, n = 7) {
  const p = [], ix = []; for (let i = 0; i <= n; i++) { const k = i / n, x = lean * k * k, y = h * (k - .12 * Math.abs(lean) / h * k * k * k), q = w * (1 - k ** 2.2) * .5 + .01; p.push(x, y, -q, x + .05 * w, y, 0, x, y, q); }
  for (let i = 0; i < n; i++) for (const j of [0, 1]) { const a = i * 3 + j, b = a + 3; ix.push(a, b, a + 1, b, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g.rotateY(turn);
}
const pad = r => { const n = 26, p = [0, 0, 0], ix = []; for (let i = 0; i <= n; i++) { const a = .22 + i / n * (TAU - .44), q = r * (1 + .03 * Math.sin(a * 6)); p.push(Math.cos(a) * q * .55, .02, Math.sin(a) * q * .55, Math.cos(a) * q, .1, Math.sin(a) * q); } for (let i = 0; i < n; i++) { const a = 1 + i * 2; ix.push(0, a + 2, a, a, a + 2, a + 1, a + 1, a + 2, a + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const petal = (l, w, up, turn) => { const p = [], ix = [], n = 5; for (let i = 0; i <= n; i++) { const k = i / n, q = w * Math.sin(PI * Math.min(1, k * .92 + .06)) ** .8, x = l * k, y = up * k * k; p.push(x, y + .1 * w, -q, x, y - .06 * w, 0, x, y + .1 * w, q); } for (let i = 0; i < n; i++) for (const j of [0, 1]) { const a = i * 3 + j, b = a + 3; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g.rotateY(turn); };

let MM;
const looks = () => MM ||= {
  turf: matcap('porcelain', { color: 0x5f9a3c, tint: [1.05, 1.05, .95], shade: [.6, .62, .56] }), sand: matcap('porcelain', { color: 0xd8bd8a, shade: [.72, .68, .62] }), soil: matcap('porcelain', { color: 0x6b4a30, shade: [.66, .62, .6] }),
  reed: matcap('porcelain', { color: 0x6fa03a, side: T.DoubleSide, shade: [.62, .64, .55] }), cat: matcap('rubber', { tint: [4.4, 2.5, 1.5], shade: [.7, .66, .64] }), leaf: paint(0x4f9440, { side: T.DoubleSide }), stone: matcap('porcelain', { color: 0x9aa3a6, shade: [.62, .64, .68] }), petal: matcap('porcelain', { color: 0xffd9e2, side: T.DoubleSide, shade: [.86, .78, .8] }), core: paint(0xf2b52e),
};

export class Lake {
  constructor() {
    const M = looks(), o = this.o = new T.Group(), r = seeded(77); o.userData.noBox = o.userData.noGhost = true;
    const g = new T.CircleGeometry(RAD * 1.06, 64).rotateX(-PI / 2); this.m = water(); const w = new T.Mesh(g, this.m); o.add(w); this.u = this.m.uniforms;
    const b = new Build();
    b.add(band([[-.5, -.35], [-.05, .02], [.35, .2], [.75, .27]]), 'sand').add(band([[.7, .22], [.95, .42], [1.5, .55], [2.2, .5], [2.75, .2], [2.95, -.2]], 120, .07), 'turf').add(band([[2.9, -.1], [2.86, -.6], [2.5, -1.3], [1.7, -1.9], [.4, -2.25], [-3, -2.4], [-RAD, -2.4]], 120, .05, 8), 'soil');
    const clump = (a, q, n, h) => { const x0 = Math.cos(a) * (shore(a) + q), z0 = Math.sin(a) * (shore(a) + q); for (let i = 0; i < n; i++) { const x = x0 + (r() - .5) * 1.7, z = z0 + (r() - .5) * 1.1, H = h * (.6 + r() * .5); b.add(blade(H, .26 + r() * .12, (r() - .5) * 2.4, r() * TAU), 'reed', [x, .15, z]); if (i % 4 === 0) { const c = h * (.95 + r() * .35), tilt = (r() - .5) * .16; b.add(cyl(.045, .06, c, 'y', 7), 'reed', [x - tilt * c / 2, .15 + c / 2, z], [0, 0, tilt]).add(lathe([[0, 0], [.15, .05], [.19, .16], [.19, 1.02], [.15, 1.13], [.03, 1.18], [.02, 1.6], [0, 1.6]], 'y', 12), 'cat', [x - tilt * c, .15 + c * .98, z], [0, 0, tilt]); } } };
    clump(-2.3, -.3, 17, 4.6); clump(-2.72, .3, 11, 3.5); clump(-.62, -.2, 13, 4.2); clump(-.98, .5, 7, 3.2); clump(2.72, .7, 7, 1.7); clump(.4, .9, 6, 1.6);
    for (let i = 0; i < 90; i++) { const a = r() * TAU, q = 1.1 + r() * 1.5; b.add(blade(.4 + r() * .6, .16, (r() - .5) * .7, r() * TAU, 3), 'reed', [Math.cos(a) * (shore(a) + q), .36, Math.sin(a) * (shore(a) + q)]); }
    for (const [a, q, s] of [[2.35, .1, .75], [2.52, .7, .5], [2.2, .8, .42], [.72, .2, .62], [.88, .8, .4], [-1.6, .3, .6], [-1.45, .7, .42]]) b.add(new T.SphereGeometry(1, 12, 8), 'stone', [Math.cos(a) * (shore(a) + q), .22, Math.sin(a) * (shore(a) + q)], [r(), r() * 3, r()], [s * 1.25, s * .72, s]);
    const all = b.done(M); o.add(all); for (const m of all.children) m.castShadow = false;
    const P = this.pads = new T.Group(), list = [[-6.6, -4.9, 1.25, .4], [-4.6, -6.9, .95, 2.2], [-7.9, -2.6, .85, 4.2], [7.1, -4.3, 1.15, 5.4], [5.4, -6.6, .8, 1.2], [8.4, 1.4, .9, 3], [-8.2, 2.9, .8, 1]]; o.add(P);
    const q = new Build(); for (const [x, z, s, a] of list) q.add(pad(s), 'leaf', [x, .04, z], [0, a, 0]);
    for (const [x, z, s] of [[-6.35, -4.7, 1], [7, -4.1, .8]]) { for (let i = 0; i < 9; i++) q.add(petal(.85 * s, .22 * s, .32 * s, i / 9 * TAU), 'petal', [x, .14, z]); for (let i = 0; i < 7; i++) q.add(petal(.6 * s, .19 * s, .5 * s, i / 7 * TAU + .3), 'petal', [x, .18, z]); q.add(new T.SphereGeometry(.17 * s, 12, 8), 'core', [x, .32, z]); }
    const f = q.done(M); P.add(f); for (const m of f.children) m.castShadow = false; o.traverse(m => { m.userData.noBox = m.userData.noGhost = true; m.frustumCulled = false; }); this.i = 0;
  }
  ripple(x, z, a = 1) { this.u.ring.value[this.i++ % 6].set(x, z, 0, a); }
  step(dt) { this.u.t.value += dt; for (const r of this.u.ring.value) if (r.w > 0 && (r.z += dt) > 5) r.w = 0; this.pads.position.y = .025 * Math.sin(this.u.t.value * 1.3); }
}

// Живая леска: трубка по точкам; толщина может меняться к дальнему концу
export class Line {
  constructor(mat, n = 60, m = 5) {
    Object.assign(this, { n, m }); const g = this.g = new T.BufferGeometry(), N = (n + 1) * m, ix = []; this.P = Array.from({ length: n + 1 }, () => V()); this.a = [V(), V(), V(), V()];
    for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['grain', 4]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(N * s), s)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; ix.push(a, b, a + m, b, b + m, a + m); }
    g.setIndex(ix); this.mesh = new T.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.userData.noBox = this.mesh.userData.noGhost = true;
  }
  // f(k, v): точка лески при k от 0 до 1; r0 → r1 — радиус
  set(f, r0 = .05, r1 = r0) {
    const { n, m, g, P } = this, p = g.attributes.position.array, q = g.attributes.normal.array, [t, N, B, u] = this.a; for (let i = 0; i <= n; i++) f(i / n, P[i]); u.set(.3, 1, .2);
    for (let i = 0; i <= n; i++) { t.copy(P[Math.min(n, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); if (i) u.copy(N); N.copy(u).addScaledVector(t, -u.dot(t)); if (N.lengthSq() < 1e-6) N.set(t.y, -t.x, 0); N.normalize(); B.crossVectors(t, N); const r = lerp(r0, r1, i / n); for (let j = 0; j < m; j++) { const a = j / m * TAU, c = Math.cos(a), s = Math.sin(a), e = (i * m + j) * 3; for (const [k, w] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const v = N[w] * c + B[w] * s; q[e + k] = v; p[e + k] = P[i][w] + v * r; } } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }
}
