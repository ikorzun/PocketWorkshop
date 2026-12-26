// Всё, что в карбюраторе течёт и дымит: струи воздуха, туман бензина, струйка ускорительного насоса, чёрный дым, вспышка, путь бензина внутри, а ещё цифры и стрелки-подсказки.
import * as T from '../../vendor/three.js';
import { flame } from '../kit.js';
import { rim } from '../materials.js';

const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const AIR = 110, FOG = 300, M4 = new T.Matrix4(), P = V(0, 0, 0), S = V(0, 0, 0), Q0 = new T.Quaternion(), BLUE = 0x0a84ff;
const quiet = o => { o.traverse(c => { c.userData.noGhost = c.userData.noBox = true; c.castShadow = c.receiveShadow = false; c.frustumCulled = false; }); return o; };
const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return Object.assign(t, { g }); };

export function makeFlow(M, K, { BX, BZ, R1, R2, GY, exit, jets, wells, pump }) {
  const root = new T.Group(), mm = v => V(v[0] * K, v[1] * K, v[2] * K), base = (map, o) => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map, ...o });
  // воздух: тонкие штрихи падают в горловину, разгоняются в узком месте и летят вниз по стеклу
  const airM = base(null, { color: 0x6aa6cc, opacity: .7 }), air = new T.InstancedMesh(new T.SphereGeometry(.62, 6, 6).scale(1, .82, 1), airM, AIR), aS = Array.from({ length: AIR }, (_, i) => ({ b: i % 2, u: rnd(i), a: rnd(i + 90) * TAU, r: .25 + .7 * rnd(i + 200) ** .6 })); air.renderOrder = 3;
  const wide = (y, b) => { const R = b ? R2 : R1, n = b ? 12.6 : 10.6; return y > 112 ? (b ? 17 : 13) + (y - 112) * .42 : y > 60 ? b ? 17 : 13.4 : y > 36 ? lerp(n, y > 53 ? b ? 17 : 13.4 : R, Math.abs(y - 53) / (y > 53 ? 7 : 17)) : y > 8 ? R : 14.6; };
  // бензин: капли летят от малых диффузоров
  const fogM = base(null, { color: 0xe39a1c, opacity: .8 }), fog = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), fogM, FOG), fS = Array.from({ length: FOG }, (_, i) => ({ b: i % 3 === 2 ? 1 : 0, u: rnd(i + 400), a: rnd(i + 500) * TAU, r: rnd(i + 600) ** .6, z: .55 + rnd(i + 700) * .75, k: rnd(i + 800) })); fog.renderOrder = 3;
  // облако в стекле: по его цвету видно смесь
  const haze = [-1, 1].map(k => { const m = new T.Mesh(new T.CylinderGeometry(16.6 * K, 16.6 * K, (-6 - GY - 1) * K, 40, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: T.BackSide, uniforms: { c: { value: new T.Color(0xf0b042) }, a: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 u;varying vec3 n,e;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 n,e;uniform vec3 c;uniform float a,t;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float s(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float d=abs(dot(normalize(n),normalize(e)));float w=s(vec2(u.x*14.,u.y*3.+t*2.))*.6+s(vec2(u.x*31.,u.y*6.+t*3.4))*.4;gl_FragColor=vec4(c,a*smoothstep(.05,.8,d)*(.45+.8*w)*smoothstep(0.,.12,u.y));\n#include <colorspace_fragment>\n}' })); m.position.set(k * BX * K, (GY - 7) / 2 * K, BZ * K); m.renderOrder = 2; root.add(m); return m; });
  root.add(air, fog);
  // две струйки ускорительного насоса
  const jetM = base(null, { color: 0xf0a51e, opacity: .9 }), squirt = [-1, 1].map(k => { const m = new T.Mesh(new T.CylinderGeometry(.9 * K, 1.5 * K, 1, 10), jetM); m.position.set(k * 15.4 * K, 0, BZ * K); m.renderOrder = 3; root.add(m); return m; });
  // вспышка из горловины и чёрный дым из выхлопа
  const fire = flame(M, 74 * K); fire.position.set(-BX * K, 100 * K, BZ * K); fire.children[0].renderOrder = 6; root.add(fire);
  const puff = canvas(128, 128, g => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = i ? 26 : 0, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, q = g.createRadialGradient(x, y, 0, x, y, 34); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } });
  const puffs = Array.from({ length: 14 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0, toneMapped: false })); s.visible = false; s.renderOrder = 5; root.add(s); return s; }); let pi = 0;
  // путь бензина: виден только в прозрачном корпусе
  const dash = canvas(64, 16, (g, w, h) => { g.fillStyle = '#d97706'; g.fillRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#d97706'); q.addColorStop(.5, '#fff0b0'); q.addColorStop(1, '#d97706'); g.fillStyle = q; g.fillRect(0, 0, w, h); }); dash.wrapS = dash.wrapT = T.RepeatWrapping; const pathM = [0, 1].map(() => base(dash.clone(), { transparent: false, depthWrite: true })), path = new T.Group(); pathM.forEach(m => { m.map.wrapS = m.map.wrapT = T.RepeatWrapping; m.map.needsUpdate = true; });
  const way = (pts, m, r = 1.9) => { const c = new T.CatmullRomCurve3(pts.map(mm), false, 'centripetal'), g = new T.TubeGeometry(c, 60, r * K, 10), n = c.getLength() / K / 12, u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * n); path.add(new T.Mesh(g, pathM[m])); };
  [0, 1].forEach(i => { const [jx, jz] = jets[i], [wx, wz] = wells[i], k = i ? 1 : -1; way([[jx, 47, jz], [jx, 41, jz], [jx * .8, 38.5, (jz + wz) / 2 + 2], [wx, 40, wz], [wx, 50, wz], [wx, 64, wz], [lerp(wx, k * BX, .25), 66, lerp(wz, BZ, .25)], [k * (BX - 2), 66, BZ + 2]], i); });
  way([[-4, 48, 34], [pump[0] + 8, 46, 42], [pump[0], pump[1] - 6, 47], [pump[0], pump[1] + 6, 47], [-9, 74, 40], [-1, 79, 11], [0, 80, 2], [0, 82, BZ], [0, 87, BZ]], 1, 1.4); way([[wells[0][0], 58, wells[0][1]], [8, 68, 10.5], [30, 68, 9], [38, 66, -2], [39, 60, -9], [40, 42, -22], [40, 21, -24], [24, 12, -30], [-6, 11, -30], [-BX + 6, 10, -24]], 0, 1.4); root.add(path);
  // стрелка вокруг винта и мягкое кольцо «сюда»
  const arc = new T.Group(), arcM = base(null, { color: BLUE, side: T.DoubleSide, depthTest: false }); { const s = new T.Shape(), a0 = -.5, a1 = 3.9, r0 = 10.4, r1 = 12.6; for (let i = 0; i <= 40; i++) { const a = lerp(a0, a1, i / 40); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r1, Math.sin(a) * r1); } for (const [r, d] of [[15.6, 0], [11.5, .42], [7.4, 0]]) s.lineTo(Math.cos(a1 + d) * r, Math.sin(a1 + d) * r); for (let i = 40; i >= 0; i--) { const a = lerp(a0, a1, i / 40); s.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); } const m = new T.Mesh(new T.ShapeGeometry(s, 8).scale(K, K, K), arcM); m.renderOrder = 9; arc.add(m); } root.add(arc);
  const ringM = new T.SpriteMaterial({ map: canvas(128, 128, g => { g.strokeStyle = '#0a84ff'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 54, 0, TAU); g.stroke(); }), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }), ring = new T.Sprite(ringM); ring.renderOrder = 9; root.add(ring);
  // цифры прямо у детали
  const tagT = canvas(320, 112, () => {}), tag = new T.Sprite(new T.SpriteMaterial({ map: tagT, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); tag.renderOrder = 10; tag.scale.set(27 * K, 9.45 * K, 1); root.add(tag); let said = '';
  const write = t => { if (t === said) return; said = t; const g = tagT.g; g.clearRect(0, 0, 320, 112); g.font = '600 58px "Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = Math.min(300, g.measureText(t).width + 52); g.fillStyle = 'rgba(20,22,26,.88)'; g.beginPath(); g.roundRect(160 - w / 2, 10, w, 92, 46); g.fill(); g.fillStyle = '#fff'; g.fillText(t, 160, 59); tagT.needsUpdate = true; };
  quiet(root); const lit = new T.Color(), RICH = new T.Color(0x4d3319), GOOD = new T.Color(0xf0b042), LEAN = new T.Color(0x9cc7de); let clock = 0;

  const flow = {
    root, path, write, tag,
    puff(n = 1, dark = 1) { for (let i = 0; i < n; i++) { const s = puffs[pi++ % puffs.length], j = () => Math.random() - .5; s.visible = true; s.position.set(exit[0] * K, exit[1] * K, exit[2] * K); s.material.color.set(dark ? 0x26221e : 0x9aa0a6).lerp(lit.set(0x9a8c7e), dark ? rim.value : 0); s.userData = { t: -i * .05, life: 1.1 + Math.random() * .5, vx: .15 + Math.random() * .3, vy: 2 + Math.random() * .7, vz: j() * .5, a: dark ? .62 : .3, r: j() * 2 }; s.material.rotation = Math.random() * TAU; } },
    /* s: f1, f2 — потоки в камерах 0..1, mix −1..1 беднее-богаче, sq — струйка, fl — вспышка, see — корпус прозрачный, dt */
    set({ f1, f2, mix, wet, sq, fl, see, side, dt }) {
      clock += dt; const F = [f1, f2], go = Math.max(f1, f2) > .01; air.visible = fog.visible = go; lit.copy(GOOD).lerp(mix > 0 ? RICH : LEAN, clamp(Math.abs(mix) * 1.25 - .1, 0, 1)); airM.color.setHex(0x5f9ec8).lerp(LEAN, rim.value * .8);
      haze.forEach((m, i) => { const f = F[i]; m.visible = f > .01; m.material.uniforms.a.value = f > .01 ? clamp(.55 + f * .45, 0, .9) * wet * clamp(.8 + mix * .6, .12, 1.1) : 0; m.material.uniforms.c.value.copy(lit); m.material.uniforms.t.value += dt * (1.2 + f * 7); });
      if (go) {
        aS.forEach((a, i) => { const f = F[a.b], v = f > .01 ? .5 + f * 2.2 : 0; a.u += dt * v * (a.u > .5 && a.u < .62 ? 1.7 : 1); if (a.u > 1) { a.u -= 1; a.a = Math.random() * TAU; } const y = lerp(158, GY + 4, a.u), r = wide(y, a.b) * a.r, k = f > .01 ? Math.min(1, a.u * 7) * (i / AIR < .4 + f ? 1 : 0) : 0; P.set((a.b ? BX : -BX) + Math.cos(a.a + y * .006) * r, y, BZ + Math.sin(a.a + y * .006) * r).multiplyScalar(K); S.set(K * k, (7 + v * 9) * K * k, K * k); air.setMatrixAt(i, M4.compose(P, Q0, S)); }); air.instanceMatrix.needsUpdate = true;
        const n = wet * clamp(.72 + mix * .6, .06, 1); fogM.color.copy(GOOD).lerp(RICH, clamp(mix, 0, 1) * .8); fS.forEach((a, i) => { const f = F[a.b], v = f > .01 ? .7 + f * 2.2 : 0; a.u += dt * v; if (a.u > 1) { a.u -= 1; a.a = Math.random() * TAU; } const y = lerp(60, GY + 3, a.u), r = Math.min(wide(y, a.b), lerp(2, 15, ease(a.u * 1.5))) * a.r, on = a.k < n && f > .01 ? 1 : 0, s = K * .74 * a.z * on * (1 - .4 * a.u) * (mix > .3 ? 1.25 : 1); P.set((a.b ? BX : -BX) + Math.cos(a.a + a.u * 2.4) * r, y, BZ + Math.sin(a.a + a.u * 2.4) * r).multiplyScalar(K); S.set(s, s * (1 + v * .5), s); fog.setMatrixAt(i, M4.compose(P, Q0, S)); }); fog.instanceMatrix.needsUpdate = true;
      }
      squirt.forEach(m => { m.visible = sq > .02; const h = 40 * ease(sq * 1.6) * K; m.scale.set(.5 + sq * .6, h, .5 + sq * .6); m.position.y = 76 * K - h / 2; });
      fire.visible = fl > .02; if (fire.visible) { fire.userData.sprite.scale.set(38 * K * (.6 + fl * .5) * (1 + .1 * Math.sin(clock * 60)), 74 * K * ease(fl * 1.4), 1); fire.userData.sprite.material.opacity = Math.min(1, fl * 2); }
      for (const s of puffs) if (s.visible) { const u = s.userData; u.t += dt; const k = u.t / u.life; if (k >= 1) { s.visible = false; continue; } if (k < 0) { s.material.opacity = 0; continue; } s.position.x += u.vx * dt; s.position.y += u.vy * dt; s.position.z += u.vz * dt; u.vx *= 1 - dt * 1.6; s.scale.setScalar(lerp(10, 44, ease(k) ** .7) * K); s.material.rotation += u.r * dt * .4; s.material.opacity = u.a * (1 - k) ** 1.3 * Math.min(1, k * 9); }
      path.visible = see; if (see) pathM.forEach((m, i) => { m.map.offset.x -= dt * (F[i] > .01 ? .6 + F[i] * 3 : 0); });
    },
    // стрелка: +1 выкручивать, −1 закручивать, 0 спрятать
    turn(p, dir, k) { arc.visible = k > .02; if (!arc.visible) return; arc.position.set(p[0] * K, p[1] * K, p[2] * K); arc.rotation.set(0, 1.05, 0); arc.scale.set(dir > 0 ? 1.15 : -1.15, 1.15, 1.15); arc.children[0].rotation.z = clock * .9 % TAU; arcM.opacity = k * (.82 + .18 * Math.sin(clock * 5)); },
    ring(p, r, k) { ring.visible = k > .02; if (!ring.visible) return; const w = clock * .8 % 1; ring.position.set(p[0] * K, p[1] * K, p[2] * K); ring.scale.setScalar(r * 2 * K * (.8 + .5 * w)); ringM.opacity = k * (1 - w) ** .7 * .95; },
    label(p, t) { tag.visible = !!t; if (!t) return; write(t); tag.position.set(p[0] * K, p[1] * K, p[2] * K); },
  };
  flow.turn([0, 0, 0], 1, 0); flow.ring([0, 0, 0], 1, 0); flow.label([0, 0, 0], ''); return flow;
}
