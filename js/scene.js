// Рендер. Двигатель висит в белом пространстве и вращается сам; камера и свет неподвижны.
// Детали в «руке» у нижнего края — вторая сцена поверх первой, в пикселях экрана.
import * as T from '../vendor/three.js';
import { makeMaterials, texture, rim } from './materials.js';

const HALF = Math.PI / 2, RAD = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const near = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));      // кратчайший поворот
const qx = a => new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), a);
const qy = a => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a);
export const lite = matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 8) < 4;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const PAPER = a => `rgba(253,253,254,${a})`;      // --paper из game.css: к нему фон приходит у верхнего и нижнего края
const CARBON = a => `rgba(27,29,32,${a})`;         // --low-paper тёмного фона: глубокий карбон внизу, кверху он уходит в чёрный
// зерно в один уровень яркости: без него плавный переход идёт полосами
const grain = (g, w, h, up) => { const d = g.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const n = Math.random() < .5 ? up : 0; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0); };
const BACK = {
  light: (g, w, h) => {
    const c = g.createRadialGradient(w / 2, h * .42, 10, w / 2, h * .46, h * .62);
    c.addColorStop(0, '#ffffff'); c.addColorStop(.5, '#fbfbfd'); c.addColorStop(1, '#f4f5f8'); g.fillStyle = c; g.fillRect(0, 0, w, h);
    const e = g.createLinearGradient(0, 0, 0, h); e.addColorStop(0, PAPER(1)); e.addColorStop(.12, PAPER(0)); e.addColorStop(.8, PAPER(0)); e.addColorStop(.9, PAPER(.5)); e.addColorStop(1, PAPER(1)); g.fillStyle = e; g.fillRect(0, 0, w, h);
    grain(g, w, h, -1);
  },
  dark: (g, w, h) => {
    const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, '#000'); c.addColorStop(.06, '#000'); c.addColorStop(.3, '#0a0b0c'); c.addColorStop(.62, '#15171a'); c.addColorStop(1, CARBON(1)); g.fillStyle = c; g.fillRect(0, 0, w, h);
    const e = g.createRadialGradient(w / 2, h * .5, 4, w / 2, h * .5, h * .36); e.addColorStop(0, 'rgba(120,132,152,.13)'); e.addColorStop(.55, 'rgba(120,132,152,.05)'); e.addColorStop(1, 'rgba(120,132,152,0)'); g.fillStyle = e; g.fillRect(0, 0, w, h);
    grain(g, w, h * .97 | 0, 1);
  },
};
const FADE = paper => g => { const c = g.createLinearGradient(0, 0, 0, 128); c.addColorStop(0, paper(0)); c.addColorStop(.38, paper(.43)); c.addColorStop(.94, paper(.5)); g.fillStyle = c; g.fillRect(0, 0, 4, 128); };

export class Stage {
  constructor(el) {
    const r = this.r = new T.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.debug.checkShaderErrors = !!window.__manual;      // проверка каждой программы останавливает видеокарту, нужна только в тестах
    r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.06;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.autoClear = false;
    this.M = makeMaterials();
    this.scene = new T.Scene(); this.hand = new T.Scene();
    this.cam = new T.PerspectiveCamera(27, 1, 1, 220);
    this.view = { az: .5, el: .4, r: 9.6, t: new T.Vector3(-.7, 3, 0) };  // углы, охват и точка двигателя в центре экрана
    this.goal = { ...this.view, t: this.view.t.clone() };
    this.spin = { x: 0, y: 0 }; this.auto = true;                          // auto: плывём к цели; иначе двигатель держит игрок
    this.body = { c: [-.7, 3, 0], w: 9, d: 4.2, low: 5.6 };                  // габариты мотора: по ним ложится тень
    this.zoom = 1; this.shake = 0; this.clock = 0; this.pad = { top: 0, bottom: 0, left: 0, right: 0 };
    this.build(); this.buildHand(); this.tone(false);
  }
  // светлый или тёмный фон: картинка позади, растворение под лотком, тень и контровой свет на деталях
  tone(dark) {
    const t = this.tones ??= {}, o = t[dark] ??= { back: texture(256, 512, dark ? BACK.dark : BACK.light, { repeat: false }), fade: texture(4, 128, FADE(dark ? CARBON : PAPER), { repeat: false }) };
    this.scene.background = o.back; this.fade.material.map = o.fade; this.blob.material.color.set(dark ? 0 : 0xffffff); this.deep = dark ? 3 : 1; rim.value = dark ? 1 : 0;
  }

  build() {
    const s = this.scene;
    this.turn = new T.Group(); s.add(this.turn);
    this.engine = new T.Group(); this.turn.add(this.engine);
    // мягкая тень далеко внизу: двигатель висит, а не стоит
    const soft = texture(128, 128, g => { const c = g.createRadialGradient(64, 64, 2, 64, 64, 63); c.addColorStop(0, 'rgba(30,38,56,1)'); c.addColorStop(.45, 'rgba(30,38,56,.42)'); c.addColorStop(1, 'rgba(30,38,56,0)'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); }, { repeat: false });
    this.blob = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: soft, blending: 5, depthTest: false, depthWrite: false, opacity: .2, toneMapped: false })); this.blob.renderOrder = -10;      // 5 — CustomBlending: рисуется в общем проходе раньше деталей, а не поверх них
    s.add(this.blob);
    const key = new T.DirectionalLight(0xfffaf2, 2.9); key.position.set(-9, 19, 16); key.castShadow = true;
    key.shadow.mapSize.setScalar(lite ? 1536 : 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 5;
    Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 4, far: 48 }); s.add(key);
  }

  buildHand() {
    const s = this.hand, l = new T.DirectionalLight(0xfffaf2, 2.9); l.position.set(-3, 7, 6); s.add(l);
    const f = new T.DirectionalLight(0xdfeaff, .9); f.position.set(5, 0, 5); s.add(f);
    this.handCam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60); this.handCam.position.z = 30;
    // край прокрутки: контент под деталями растворяется в цвете фона
    this.fade = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })); this.fade.position.z = -20; this.fade.renderOrder = -5; s.add(this.fade);
  }

  size(w, h) {
    Object.assign(this, { w, h }); this.r.setSize(w, h, false); this.cam.aspect = w / h;
    const c = this.handCam; c.left = -w / 200; c.right = w / 200; c.top = h / 200; c.bottom = -h / 200; c.updateProjectionMatrix();
  }
  // пиксели экрана → координаты сцены «руки» (единица = 100 px)
  at(x, y) { return { x: (x - this.w / 2) / 100, y: (this.h / 2 - y) / 100 }; }
  // мягкая подложка под лотком: снизу от y, а у лотка справа — от x
  fadeFrom(y, x) {
    const f = this.fade, side = x != null, d = side ? this.w - x : this.h - y, p = side ? this.at(x + d / 2, this.h / 2) : this.at(this.w / 2, y + d / 2);
    f.scale.set((side ? this.h : this.w) / 100, d / 100, 1); f.rotation.z = side ? Math.PI / 2 : 0; f.position.x = p.x; f.position.y = p.y;
  }

  // Плавно повернуть к ракурсу. Углы в градусах, t — точка двигателя, r — сколько вокруг неё показать, h — доля r, которая должна влезть по высоте
  look(v, now, keep) {
    const g = this.goal, c = this.view;
    if (v.az != null) { this.base = v; g.az = v.az * RAD; g.el = v.el * RAD; this.auto = true; this.spin.x = this.spin.y = 0; } else if (!this.auto) { g.az = c.az; g.el = c.el; }
    if (v.r) { g.r = v.r; g.h = v.h || .78; } if (v.t) g.t.set(...v.t); if (!keep) this.zoom = 1;
    if (now) { Object.assign(c, { az: g.az, el: g.el, r: g.r, h: g.h }); c.t.copy(g.t); }
  }
  // насколько текущий ракурс отличается от заданного, радианы
  away(v) { const a = qx(v.el * RAD).multiply(qy(v.az * RAD)); return this.turn.quaternion.angleTo(a); }
  // игрок повернул вещь сам и далеко от того, как её поставила камера
  get mine() { return !this.auto && !!this.base && this.away(this.base) > .3; }
  /* Какая доля цели открыта, если смотреть из точки from в точку c (всё в координатах вещи, r — радиус цели).
     Маленький снимок: собранное рисуем чёрным, цели — зелёным и красным, считаем точки; второй снимок без собранного — сколько точек могло бы быть.
     solid, main, side — списки [геометрия, матрица]; возвращает доли [main, side] */
  seen(from, c, r, solid, main, side = []) {
    const N = 96, R = this.r, paint = (color, over) => new T.MeshBasicMaterial({ color, side: T.DoubleSide, toneMapped: false, fog: false, ...(over ? { blending: T.AdditiveBlending, transparent: true, depthWrite: false } : {}) });
    const k = this.peep ??= { to: new T.WebGLRenderTarget(N, N), cam: new T.PerspectiveCamera(30, 1, .1, 200), px: new Uint8Array(N * N * 4), black: paint(0), green: paint(0x00ff00, true), red: paint(0xff0000, true) };
    const world = p => this.turn.localToWorld(p.clone()), eye = world(from), at = world(c), d = eye.distanceTo(at), add = (list, m) => list.map(([geo, mat]) => { const o = new T.Mesh(geo, m); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = o.frustumCulled = false; o.matrixWorld.copy(mat); return o; });
    Object.assign(k.cam, { fov: 2 * Math.atan(r * 1.08 / d) / RAD, near: Math.max(.05, d * .02), far: d + 60 }); k.cam.position.copy(eye); k.cam.up.set(0, Math.abs(eye.y - at.y) > d * .95 ? 0 : 1, Math.abs(eye.y - at.y) > d * .95 ? 1 : 0); k.cam.lookAt(at); k.cam.updateProjectionMatrix();
    const scene = new T.Scene(), wall = add(solid, k.black); scene.add(...wall, ...add(main, k.green), ...add(side, k.red));
    const shot = () => { R.clear(); R.render(scene, k.cam); R.readRenderTargetPixels(k.to, 0, 0, N, N, k.px); let g = 0, e = 0; for (let i = 0; i < k.px.length; i += 4) { if (k.px[i] > 99) e++; if (k.px[i + 1] > 99) g++; } return [g, e]; };
    const live = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(k.to); R.setClearColor(0, 1);      // после карты теней цвет очистки остаётся белым
    const a = shot(); for (const o of wall) o.visible = false; const b = shot(); R.setRenderTarget(null); R.shadowMap.autoUpdate = live;
    return a.map((n, i) => b[i] ? n / b[i] : 0);
  }
  get settled() { const v = this.view, g = this.goal; return !this.auto || (Math.abs(near(v.az, g.az)) + Math.abs(v.el - g.el) < .06 && v.t.distanceTo(g.t) < .25); }

  // Палец крутит двигатель один к одному, после отпускания он докручивается сам
  orbit(dx, dy, dt = 1 / 60) {
    const k = 3.3 / Math.min(this.w, 460), v = this.view; this.auto = false;
    v.az += dx * k; v.el = clamp(v.el + dy * k, -HALF, HALF);
    const q = .55, s = this.spin; s.x += (dx * k / dt - s.x) * q; s.y += (dy * k / dt - s.y) * q; this.touch = true;
  }
  letGo() { this.touch = false; if (calm) this.spin.x = this.spin.y = 0; }
  halt() { if (!this.auto) this.spin.x = this.spin.y = 0; }
  zoomBy(k) { this.zoom = clamp(this.zoom * k, .4, 2); }

  // края силуэта крайних точек hull при повороте q вокруг t с расстояния D: слева, справа, снизу, сверху
  span(q, t, D) { const p = this.dot ??= new T.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const c of this.hull) { p.copy(c).sub(t).applyQuaternion(q); const k = D - p.z, x = p.x / k, y = p.y / k; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, x1, y0, y1]; }

  update(dt) {
    const v = this.view, g = this.goal, s = this.spin, k = 1 - Math.exp(-dt * 5.5);
    this.clock += dt;
    if (this.auto) { v.az += near(v.az, g.az) * k; v.el += (g.el - v.el) * k; }
    else if (this.touch) { const f = Math.exp(-dt * 14); s.x *= f; s.y *= f; }       // палец замер — запас вращения тает
    else { v.az += s.x * dt; v.el = clamp(v.el + s.y * dt, -HALF, HALF); const f = Math.exp(-dt * 2.6); s.x *= f; s.y *= f; }
    v.r += (g.r * this.zoom - v.r) * (1 - Math.exp(-dt * 9)); v.t.lerp(g.t, k);

    const c = this.cam, tan = Math.tan(c.fov * Math.PI / 360), free = Math.max(.3, (this.h - this.pad.top - this.pad.bottom) / this.h);
    const D = this.dist = Math.max(v.r / (tan * c.aspect * (1 - (this.pad.left + this.pad.right) / this.w)), v.r * (v.h = v.h == null || g.h == null ? g.h || .78 : v.h + (g.h - v.h) * (1 - Math.exp(-dt * 9))) / (tan * free));
    this.shake *= Math.exp(-dt * 9);
    const T0 = this.turn, bob = calm ? 0 : this.air = (this.air ?? 1) + ((this.still ? 0 : 1) - (this.air ?? 1)) * (1 - Math.exp(-dt * 4)), t = this.clock, q = T0.quaternion.copy(qx(v.el)).multiply(qy(v.az));
    T0.position.copy(v.t).applyQuaternion(q).negate();
    T0.position.y += bob * Math.sin(t * 1.25) * .07 * Math.min(1, v.r / 4) +      // вблизи вещь покачивается слабее, иначе мелкая деталь уходит из-под пальца
       Math.sin(performance.now() * .09) * this.shake * .035;
    this.engine.rotation.z = Math.sin(performance.now() * .07) * this.shake * .0022;
    c.position.set(0, 0, D); c.near = Math.max(1, D - 40); c.far = D + 80;
    const off = (this.pad.top - this.pad.bottom) / 2; this.off = (this.off ?? off) + (off - (this.off ?? off)) * k;
    this.offX = (this.offX ?? 0) + ((this.pad.right - this.pad.left) / 2 - (this.offX ?? 0)) * k;
    const m0 = this.mid ??= [0, 0]; if (this.hull) { const [x0, x1, y0, y1] = this.span(q, v.t, D), u = this.h / 4 / tan; m0[0] = (x0 + x1) * u; m0[1] = (y0 + y1) * u; } else { m0[0] -= m0[0] * k; m0[1] -= m0[1] * k; }      // середина силуэта — в середину поля
    c.setViewOffset(this.w, this.h, this.offX + m0[0], -this.off - m0[1], this.w, this.h);
    this.ppu = this.h / (2 * D * tan);
    const b = this.blob, B = this.body, m = new T.Vector3(...B.c).applyQuaternion(q).add(T0.position), wide = Math.hypot(Math.cos(v.az) * B.w, Math.sin(v.az) * B.d);
    b.position.set(m.x, m.y - B.low - 1.4 * Math.abs(Math.sin(v.el)) - bob * Math.sin(t * 1.25) * .14, -10); b.scale.set(wide * 2.5, 3.1, 1); c.updateMatrixWorld(); this.scene.updateMatrixWorld();
    // под открытой шторкой тень просвечивала бы пятном, а у нижнего края обрывалась бы полосой
    b.material.opacity += ((this.bare ? 0 : this.pad.bottom > this.h * .3 ? .04 : .2) * this.deep * clamp((this.h - this.px(b.position).y - 60) / 70, 0, 1) - b.material.opacity) * k;
  }

  render(hand) {
    const r = this.r; r.clear(); r.render(this.scene, this.cam);
    if (hand > .01) { this.fade.material.opacity = hand; r.clearDepth(); r.render(this.hand, this.handCam); }
  }

  // сколько пикселей в единице на глубине z
  ppuAt(z) { return this.ppu * this.dist / Math.max(1, this.dist - z); }
  // мир → пиксели экрана
  px(v3) { const p = v3.clone().project(this.cam); return { x: (p.x + 1) * this.w / 2, y: (1 - p.y) * this.h / 2, z: p.z }; }
  // пиксели → точка на плоскости, параллельной экрану и проходящей через p (front — ближе к камере)
  unproject(x, y, p, front = 0) {
    const o = this.cam.position, d = new T.Vector3(x / this.w * 2 - 1, 1 - y / this.h * 2, .5).unproject(this.cam).sub(o).normalize();
    return o.clone().addScaledVector(d, (p.z + front - o.z) / d.z);
  }
}
