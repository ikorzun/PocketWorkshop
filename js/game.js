// Ядро: сцена, палец, ход сборки, монетки. Про сами моторы ничего не знает: всё о них лежит в их модулях.
// Страница задаёт window.CFG = { engines, key } и подключает этот файл.
import * as T from '../vendor/three.js';
import { Stage, lite } from './scene.js';
import { bolt, TOOLS } from './kit.js';
import { ghostMaterial, texture } from './materials.js';
import { initAudio, play, loop, hush, wanted, heard, setMuted, isMuted, hold, quiet, buzz } from './audio.js';
import { menu, confirm, sheet, aside } from './ui.js';
import { Purse } from './coins.js';
import { host } from './host.js';
import pits from './pits.js';

const $ = id => document.getElementById(id), V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), ZZ = V(0, 0, 1), TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const EZ = { out: k => 1 - (1 - k) ** 3, in: k => k ** 3, io: k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, line: k => k };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, CFG = window.CFG, WORDS = { look: 'Remember how it looks', apart: 'The engine will come apart into pieces.', done: 'Built in', go: 'Controls', take: 'steel', heavy: 'iron', ...CFG.words };
const store = { get: () => host.get(CFG.key) || {}, set: o => host.set(CFG.key, { ...store.get(), ...o }) };
const shelf = { get: k => (store.get()[k] || {})[E.id] || null, set: (k, v) => store.set({ [k]: { ...store.get()[k], [E.id]: v } }) };     // запись о текущем моторе
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, plural = (n, one, many) => `${n}\u00a0${n === 1 ? one : many}`;
const BLUE = 0x0088ff, TILT = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), .62);

/* ---------- мир: каждый мотор строится один раз, когда его впервые показали ---------- */
const stage = new Stage($('c')), M = stage.M, worlds = new Map(), mats = {}; stage.engine.name = 'stand';
let E, L, P, sim, engine, COUNT, W = WORDS, EM = M;                                      // текущий мотор, его уровень, детали, кинематика, группа и число деталей
const purse = new Purse(CFG.engines, store); if (CFG.open) for (const e of CFG.engines) purse.own.add(e.id);      // open: монетки не нужны, открыто столько первых вещей, дальше — по цепочке
// Какую вещь надо собрать, чтобы открылась эта: предыдущую на полке. null — уже открыта. Начатая сборка не закрывается, даже если порядок на полке поменялся
const before = e => { const i = CFG.engines.indexOf(e), b = CFG.engines[i - 1]; return CFG.open && i >= CFG.open && !purse.built.has(e.id) && !purse.built.has(b.id) && !store.get().cur?.[e.id]?.done?.length ? b : null; };
wanted('wrong bell steel iron brass wood rail tight creak ring coin lid mesh tooth'.split(' '));

/* Путь детали к месту: прямая от ins или ломаная via — [сдвиг x, y, z и поворот x, y, z в радианах], от дальней точки к ближней.
   each — мелочь внутри одной детали, которая входит каждая по своей оси: толкатели, штанги, крышки шатунов, свечи. */
function route(p) {
  const D = p.def, P0 = D.pivot ? V(...D.pivot) : p.home, way = (D.via || [p.ins.clone().clampLength(0, D.rail || 2.3).toArray()]).map(w => ({ o: V(w[0], w[1], w[2]), q: new T.Quaternion().setFromEuler(new T.Euler(w[3] || 0, w[4] || 0, w[5] || 0)) })); way.push({ o: V(), q: new T.Quaternion() });
  const len = way.slice(1).map((w, i) => Math.max(.12, w.o.distanceTo(way[i].o) + w.q.angleTo(way[i].q) * .9)), sum = len.reduce((a, b) => a + b, 0), us = [0]; len.forEach(l => us.push(us.at(-1) + l / sum)); us[us.length - 1] = 1;
  p.us = us; p.rail = way[0].o.clone(); p.at = u => { let i = 0; while (i < us.length - 2 && u > us[i + 1]) i++; const k = clamp((u - us[i]) / (us[i + 1] - us[i]), 0, 1), q = way[i].q.clone().slerp(way[i + 1].q, k); return { pos: p.home.clone().sub(P0).applyQuaternion(q).add(P0).add(p.stop).sub(p.home).add(way[i].o).addScaledVector(way[i + 1].o.clone().sub(way[i].o), k), q: q.multiply(p.q) }; };
  p.mid = u => { const w = p.at(u); return w.pos.add(p.c.clone().applyQuaternion(w.q)); };
  p.subs = null; if (D.each) { p.obj.updateMatrixWorld(true); p.subs = D.each(p.obj).map(e => { const inv = p.q.clone().multiply(relative(e.o.parent, p.obj)).invert(), d = V(...e.d).normalize(); return { ...e, base: e.o.position.clone(), q0: e.o.quaternion.clone(), ax: d.clone().applyQuaternion(inv), go: d.clone().multiplyScalar(e.len || 1.2).sub(p.rail).applyQuaternion(inv), out: D.twist?.each ? D.twist.travel : 0, d }; }); }
}
function relative(o, top) { const q = new T.Quaternion(); for (let x = o; x && x !== top; x = x.parent) q.premultiply(x.quaternion); return q; }
function fan(p, k, out = 0) { p.subs?.forEach(s => { s.o.position.copy(s.base).addScaledVector(s.go, k).addScaledVector(s.ax, s.out * out); s.o.quaternion.copy(s.q0); }); }
function build(e) {      // у каждой вещи свои материалы поверх общих
  const M = mats[e.id] ||= Object.create(stage.M); e.looks?.(M); const root = new T.Group(), parts = {}; if (e.frame) root.add(e.frame(M));
  for (const id of e.level.order) {
    const def = e.level.parts[id], obj = e.make(id, M), wires = obj.userData.wires || [], q = new T.Quaternion().setFromEuler(new T.Euler(...(def.rot || [0, 0, 0])));
    wires.forEach(w => { w.visible = false; }); def.fit?.(obj); obj.updateMatrixWorld(true);
    const b = new T.Box3(); obj.children.filter(c => !wires.includes(c) && !c.userData.noBox).forEach(c => b.expandByObject(c, true));
    const g = new T.Group(), gm = ghostMaterial();
    obj.traverse(m => { if (!m.isMesh || m.userData.wire || m.material === M.fuel || m.userData.noGhost) return; const k = new T.Mesh(m.geometry, gm); k.matrixAutoUpdate = false; k.matrix.copy(m.matrixWorld); k.renderOrder = 5; g.add(k); });
    const home = V(...e.home[id]), ins = V(...def.ins), c = b.getCenter(V()), t = def.twist;
    g.visible = false; g.position.copy(home); g.quaternion.copy(q); root.add(g); wires.forEach(w => { w.visible = true; });
    // home — место, stop — где деталь встаёт под пальцем (резьбовая ещё не докручена), m — центр детали относительно места
    parts[id] = { id, obj, def, home, q, ins, c, box: b, m: c.clone().applyQuaternion(q), ghost: g, gm, wires, placed: false, bolts: [] };
    const out = def.twist?.each ? null : t || def.tap || def.rock; parts[id].stop = out ? home.clone().addScaledVector(V(...out.d), out.travel) : home.clone(); route(parts[id]);
  }
  for (const id of new Set((pits[e.id] || []).map(q => q[0]))) bore(parts[id], pits[e.id].filter(q => q[0] === id));
  return { root, parts, sim: new e.Sim(parts, bus), M };
}
// Отверстие под винт или ось: тёмное устье с бликом по нижней кромке. Видно, пока вещь собирают, потом его закрывает головка
function bore(p, list) {
  const g = new T.BufferGeometry(), P = [], uv = [], ix = [], back = p.q.clone().invert(); list.forEach(([, x, y, z, a, b, c, r], i) => {
    const n = V(a, b, c).applyQuaternion(back), at = V(x, y, z).sub(p.home).applyQuaternion(back).addScaledVector(n, .006), up = Math.abs(b) > .9 ? ZZ : UP, v = up.clone().applyQuaternion(back).addScaledVector(n, -up.clone().applyQuaternion(back).dot(n)).normalize().multiplyScalar(r * 1.32), u = v.clone().cross(n);
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...at.clone().addScaledVector(u, s).addScaledVector(v, t).toArray()); uv.push((s + 1) / 2, (t + 1) / 2); } ix.push(...[0, 1, 2, 0, 2, 3].map(k => k + i * 4));
  });
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  p.pits = new T.Mesh(g, M.pit ||= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false, map: texture(96, 96, q => {
    const dot = (y, r, c) => { q.fillStyle = c; q.beginPath(); q.arc(48, y, r, 0, TAU); q.fill(); }; dot(48.8, 41, 'rgba(255,255,255,.42)'); dot(47, 40, 'rgba(0,0,0,.3)'); dot(48, 37, '#0b0b0c'); const w = q.createLinearGradient(0, 48, 0, 85); w.addColorStop(0, 'rgba(120,122,128,0)'); w.addColorStop(1, 'rgba(120,122,128,.5)'); q.fillStyle = w; q.beginPath(); q.arc(48, 48, 36, 0, TAU); q.arc(48, 41, 36, 0, TAU, true); q.fill();
  }, { repeat: false }) })); Object.assign(p.pits.userData, { noBox: true, noGhost: true }); p.obj.add(p.pits);
}
const pit = on => { for (const p of Object.values(P)) if (p.pits) p.pits.visible = on; };
function use(id) {
  const e = CFG.engines.find(x => x.id === id) || CFG.engines[0]; if (e === E) return; if (E) clearXray(); let w = worlds.get(e.id); if (w) worlds.delete(e.id); else w = build(e); worlds.set(e.id, w); wanted(e.sounds); W = { ...WORDS, ...e.words }; EM = w.M;
  engine?.removeFromParent(); E = e; L = e.level; P = w.parts; sim = w.sim; engine = w.root; COUNT = L.order.length; stage.engine.add(engine); stage.body = e.body; glow.position.set(...(e.glow || [0, 0, 0])); Object.assign(window.game || {}, { E, P, sim, LEVEL: L, engine });
  while (worlds.size > 2) { const [id, old] = worlds.entries().next().value; worlds.delete(id); free(old); }
}
// в памяти телефона остаются две последние вещи
function free(w) { const own = new Set(Object.values(w.M)); for (const p of Object.values(w.parts)) p.gm.dispose(); w.root.traverse(o => { o.geometry?.dispose(); const m = o.material; if (m && !own.has(m) && !Object.values(M).includes(m)) { m.map?.dispose(); m.dispose(); } }); }
function clearXray() { S.xray = 0; for (const n of [].concat(E.xray || [])) { const m = EM[n]; if (m.transparent) { m.transparent = false; m.needsUpdate = true; } m.opacity = 1; m.depthWrite = true; } }
const tools = Object.fromEntries(Object.entries(TOOLS).map(([k, f]) => { const t = f(M); t.visible = false; stage.engine.add(t); return [k, t]; }));
const stream = new T.Mesh(new T.CylinderGeometry(.05, .035, 1, 10), M.fuel); stream.visible = false; stage.engine.add(stream);

// шкала прямо на колесе: обороты при пуске, пройденный оборот при ручной прокрутке
class Arc extends T.Curve { getPoint(t, o = V()) { const a = Math.PI / 2 - t * TAU; return o.set(Math.cos(a) * 3.12, Math.sin(a) * 3.12, 0); } }
const dial = new T.Group(), arc = (r, c, o) => { const m = new T.Mesh(new T.TubeGeometry(new Arc(), 120, r, 8), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false })); dial.add(m); return m; };
arc(.055, 0x8a8a94, .3); const dialFill = arc(.075, BLUE, 1); dial.visible = false; stage.engine.add(dial);
function putDial(c, r, ax) { dial.visible = true; dial.position.set(...c); dial.scale.setScalar(r / 3.12); dial.quaternion.setFromUnitVectors(ZZ, ax); dialTo(0); }
const basis = ax => Math.abs(ax.y) > .9 ? [V(1, 0, 0), V(0, 0, -Math.sign(ax.y))] : [V(0, 1, 0).cross(ax), V(0, 1, 0)];      // плоскость вращения: от первого вектора ко второму — против часовой
const onRing = (h, ax, a, r, up = 0) => { const [u, v] = basis(ax); return h.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r).addScaledVector(ax, up); };
const ringAt = (h, ax, a, r) => stage.px(local(onRing(h, ax, a, r, .3)));
const dialTo = k => { const n = dialFill.geometry.index.count; dialFill.geometry.setDrawRange(0, Math.floor(n * clamp(k, .004, 1) / 48) * 48); };

// Стрелка вращения: дуга вокруг оси, лежит в плоскости вращения и показывает, куда крутить. dir 0 — в обе стороны
const way = new T.Group(), wayM = [0xffffff, BLUE].map(c => new T.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: T.DoubleSide })); way.visible = false; stage.engine.add(way);
class Bow extends T.Curve { constructor(a, b) { super(); this.a = a; this.b = b; } getPoint(t, o = V()) { const a = lerp(this.a, this.b, t); return o.set(Math.cos(a), Math.sin(a), 0); } }
function putWay(hub, ax, r, dir) {
  for (const m of way.children) m.geometry.dispose(); way.clear(); const w = 3.2 / (r * stage.ppu), heads = dir ? [1] : [1, -1], end = Math.min(1.15, 78 / (r * stage.ppu)), cone = Math.min(w * 5.5, end * .8);
  for (const [i, m] of wayM.entries()) { const o = i ? 0 : w * .55, add = g => { const x = new T.Mesh(g, m); x.renderOrder = 30 + i; way.add(x); return x; }; add(new T.TubeGeometry(new Bow(-end + (dir ? 0 : cone * .7), end - cone * .7), 40, w + o, 8));
    for (const h of heads) { const c = add(new T.CylinderGeometry(0, cone * .5 + o * 1.5, cone + o * 2.4, 20)), a = h * (end - cone * .4); c.position.set(Math.cos(a), Math.sin(a), 0); c.rotation.z = a + (h < 0 ? Math.PI : 0); } }
  // серединой к камере; если ось смотрит на нас — дугой кверху
  const eye = V(0, 0, 1).transformDirection(engine.matrixWorld.clone().invert()), z = eye.dot(ax); if (Math.abs(z) < .42) ax = ax.clone().addScaledVector(eye, -z).normalize().multiplyScalar(.907).addScaledVector(eye, z < 0 ? -.42 : .42);      // с ребра дугу не видно — наклоняем к игроку
  const [u, v] = basis(ax), x = eye.dot(u), y = eye.dot(v), a = Math.hypot(x, y) > .4 ? Math.atan2(y, x) : Math.PI / 2;
  way.userData = { ax, dir, a, q: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(u, v, ax)) }; way.position.copy(hub); way.scale.set(r, r, r); way.visible = true;
}
function wayUpdate() { if (!way.visible) return; const { dir, a, q } = way.userData, k = calm ? .5 : stage.clock % 1.5 / 1.5; way.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(ZZ, a + (dir ? lerp(-.55, .55, EZ.io(k)) * dir : calm ? 0 : Math.sin(stage.clock * 3.4) * .3))); way.scale.y = Math.abs(way.scale.x) * (dir < 0 ? -1 : 1); for (const m of wayM) m.opacity = dir ? Math.min(1, k * 6, (1 - k) * 5) : 1; }

const puff = texture(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }, { repeat: false });
const smoke = Array.from({ length: 16 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0, color: 0x8d949c })); s.visible = false; stage.engine.add(s); return s; });
let si = 0;
const glow = new T.Sprite(new T.SpriteMaterial({ map: puff, color: 0xff8a1e, transparent: true, depthWrite: false, opacity: 0 })); glow.scale.setScalar(2.6); stage.engine.add(glow);

/* ---------- состояние ---------- */
const S = { mode: 'title', run: 0, tray: -1, cells: [], drag: null, holds: null, align: null, turn: null, work: null, service: 0, time: 0, err: 0, hint: 0, spin: null, show: 0, showGoal: 0, xray: 0, xrayGoal: 0, idle: 0, guide: null, busy: 0, twirl: 0, view: null };
// чем мотор сообщает о себе: звук, дым, дрожь, отдача в палец, «завёлся»
const bus = {
  sound(n, v = 1, r = 1, at) { play(n, v * (S.mode === 'title' ? .3 : 1), r, at || 0, at !== undefined); },      // at — через сколько секунд: ноты звучат точно в срок и без случайного сдвига высоты
  smoke(n, p, size, up) { for (let i = 0; i < n; i++) { const s = smoke[si++ % smoke.length]; s.visible = true; s.position.set(p[0] + (Math.random() - .5) * .15, p[1], p[2] + (Math.random() - .5) * .15); s.userData = { t: 0, life: 1 + Math.random() * .5, v: V((Math.random() - .3) * .7, up * (1 + i * .35), (Math.random() - .5) * .6), size }; } },
  shake(k) { if (!calm) stage.shake = k; }, buzz(ms) { if (S.mode === 'start') buzz(ms); }, started: () => started(), look(v) { if (S.mode === 'run' && v) look(v === true ? L.play || L.overview : v); }, loop(n, v, r, o) { loop(n, S.mode === 'title' ? 0 : v, r, o); },
};
// Рука для готовой вещи: луч от пальца в её координатах, угол вокруг оси, точка → экран
const palm = {
  ray(x, y) { const o = stage.cam.position, d = stage.unproject(x, y, V(0, 0, 0)).sub(o).normalize(), r = new T.Ray(o.clone(), d); engine.updateMatrixWorld(); return r.applyMatrix4(engine.matrixWorld.clone().invert()); },
  angle: (x, y, c, ax) => around(x, y, c, ax).a, px: v => stage.px(local(v)), look: v => look(v), buzz, get ppu() { return stage.ppu; }, get view() { return stage.view; }, calm,
};
const tweens = new Set();
const tween = (d, f, e = EZ.io, delay = 0) => new Promise(r => { tweens.add({ t: -delay, d, f, e, r }); });
const wait = d => tween(d, () => {});
const look = (v, now, p) => { if (!v) return; S.view = v; S.focus = p; stage.hull = null; stage.look(frame(v, p), now); };
/* Ракурс — за игроком. Повернул вещь сам — камера её обратно не крутит: меняется только точка, на которую смотрим, и охват.
   Поворачивает лишь тогда, когда места с этой стороны почти не видно (или игрок просит: двойное касание, подсказка в меню).
   see — где работать: деталь или список шаров { c, r }; soft — и без игрока не поворачивать, если нужная сторона и так видна */
function aim(v, p, see = p, soft) {
  if (!v) return false; const mine = stage.mine; S.see = see; if (v.az != null && !(mine ? open(v, see, soft ? .12 : .34) : soft && stage.away(v) <= .75)) { look(v, false, p); return true; }
  if (S.view === v && S.focus === p) { if (mine) shift(see); return false; }
  const was = stage.goal.r; S.view = v; S.focus = p; let f = frame(v, p, mine, see), keep = Math.abs((f.r || was) / was - 1) < .25; if (keep && mine && stage.zoom !== 1) { const z = refit(f, see, stage.zoom); if (z.fits === false) keep = false; else f = z; }
  stage.look({ r: f.r, t: f.t, h: f.h }, false, keep); return false;
}
// Повернул так, что место ушло за край экрана: сдвигаем кадр, не поворачивая вещь
const shift = see => { const g = stage.goal; stage.look(refit({ r: g.r, h: g.h, t: g.t.toArray() }, see, stage.zoom), false, true); };
const inside = q => q.x > 10 && q.x < stage.w - 10 && q.y > (roomy() ? 10 : stage.pad.top) && q.y < stage.h - (dock.col ? 10 : stage.pad.bottom);
function settle() {
  S.calmAt = 0; if (!stage.mine || S.drag || S.busy) return; if (S.mode === 'holds' && S.holds) { const g = group(); if (!g.some(i => inside(holdPx(i)))) shift(points(g)); }
  else if (S.mode === 'build') { const p = P[next()]; if (p && !inside(slotPx(p))) shift(p); } else if (spins() && !inside(spot())) shift(S.see);
}
const balls = {}, ball = r => balls[r = +r.toFixed(3)] ||= new T.SphereGeometry(r, 12, 8);
// Место открыто игроку хотя бы на треть от того, что видно с записанного ракурса (деталь уже в руке — хватает и малого). Деталь уходит внутрь — хватит видеть начало её пути, если она входит с нашей стороны
function open(v, see, enough) {
  if (!see || Array.isArray(see) && !see.length) return true; engine.updateWorldMatrix(true, true); const solid = [], add = o => o.traverseVisible(m => { if (m.isMesh && !m.material.transparent && !m.userData.wire) solid.push([m.geometry, m.matrixWorld]); });
  for (const i of L.order) if (P[i].placed && P[i] !== see && P[i].obj.parent) add(P[i].obj);
  const box = new T.Box3(), W = engine.matrixWorld; let main, side = [];
  if (see.ghost) {
    const w = see.at(0), pose = (pos, q) => W.clone().multiply(new T.Matrix4().compose(pos, q, V(1, 1, 1))), from = pose(w.pos, w.q), home = pose(see.home, see.q); main = see.ghost.children.map(k => [k.geometry, home.clone().multiply(k.matrix)]); side = see.ghost.children.map(k => [k.geometry, from.clone().multiply(k.matrix)]);
    for (const c of corners(see)) { box.expandByPoint(c); box.expandByPoint(c.sub(see.home).applyQuaternion(see.q.clone().invert()).applyQuaternion(w.q).add(w.pos)); }
  } else main = see.map(({ c, r }) => { box.expandByPoint(c.clone().addScalar(r)); box.expandByPoint(c.clone().addScalar(-r)); return [ball(r), W.clone().multiply(new T.Matrix4().makeTranslation(c.x, c.y, c.z))]; });
  const c = box.getCenter(V()), R = box.getSize(V()).length() / 2, t = V(...(v.t || c.toArray())), k = Math.PI / 180, from = (az, el) => stage.seen(V(0, 0, stage.dist).applyQuaternion(facing(az, el).invert()).add(t), c, R, solid, main, side);
  const [a, b] = from(stage.view.az, stage.view.el); if (a > .5) return true; const [a0, b0] = from(v.az * k, v.el * k); if (a0 > .12 && a >= enough * a0) return true;
  return b >= enough * b0 && (a0 <= .12 || !!see.ghost && see.mid(0).sub(see.mid(1)).normalize().transformDirection(W).z > .25);
}
const facing = (az, el) => new T.Quaternion().setFromAxisAngle(V(1, 0, 0), el).multiply(new T.Quaternion().setFromAxisAngle(UP, az));
// С чужого ракурса место может уйти за край кадра: сдвигаем точку, а если место крупнее кадра — отъезжаем
function refit(v, see, zoom = 1) {
  const all = !see ? [] : see.ghost ? corners(see) : see.flatMap(({ c, r }) => [-1, 1].flatMap(s => [V(r * s, 0, 0), V(0, r * s, 0), V(0, 0, r * s)].map(d => d.add(c)))); if (!all.length || !v.r) return v;
  const q = facing(stage.view.az, stage.view.el), t = V(...(v.t || stage.goal.t.toArray())), h = v.h || .78, at = all.map(c => c.sub(t).applyQuaternion(q)), span = k => [Math.min(...at.map(c => c[k])), Math.max(...at.map(c => c[k]))], [x0, x1] = span('x'), [y0, y1] = span('y'), r = zoom === 1 ? Math.max(v.r, (x1 - x0) / 2 * 1.2, (y1 - y0) / 2 * 1.2 / h) : v.r, X = r * zoom * .88, Y = X * h;
  const slide = (a, b, m) => b - a > 2 * m ? (a + b) / 2 : a < -m ? a + m : b > m ? b - m : 0; return { ...v, r, t: t.add(V(slide(x0, x1, X), slide(y0, y1, Y), 0).applyQuaternion(q.invert())).toArray(), fits: x1 - x0 <= 2 * X && y1 - y0 <= 2 * Y };
}
/* Ракурсы записаны под телефон: r — сколько видно по ширине. В большом окне решает высота, и вещь обрезало бы сверху и снизу.
   Поэтому там отъезжаем, пока не влезет всё собранное, но детали остаются хотя бы на четверть крупнее, чем на телефоне; сама деталь p и её место влезают всегда */
const roomy = () => Math.min(stage.w, stage.h) > 500 || aside();      // у телефона на боку высоты ещё меньше, чем в окне: мерка та же
function frame(v, p, mine, see) {
  if (v === (L.title || L.overview) && S.mode === 'title' && roomy()) return onStage(v); if (!v.r || v === L.title || v === L.overview) return v; if (!roomy()) return mine ? refit(v, see) : v; if (v === L.play) return aside() && stage.h > 500 ? { ...v, h: (v.h || .78) * 1.15 } : v;
  const free = Math.max(200, stage.h - stage.pad.top - stage.pad.bottom), wide = (stage.w - stage.pad.left - stage.pad.right) / free, tan = Math.tan(stage.cam.fov * Math.PI / 360) * free / stage.h, k = Math.PI / 180, t = V(...(v.t || stage.goal.t.toArray()));
  const az = mine || v.az == null ? stage.view.az : v.az * k, el = mine || v.el == null ? stage.view.el : v.el * k, turn = facing(az, el), base = v.h || .78;
  const need = (list, h = base) => { const all = list.flatMap(o => o.isVector3 ? [o] : standing(o)).map(c => c.sub(t).applyQuaternion(turn)); for (let n = 0; n < 4; n++) { const D = v.r * h / tan; h = Math.max(base, ...all.map(c => Math.max(Math.abs(c.y), Math.abs(c.x) / wide) * D / Math.max(D * .3, D - c.z) / v.r)); } return h; };
  engine.updateWorldMatrix(true, true); const shown = L.order.map(i => P[i]).filter(o => o.placed || o === p), cap = Math.max(base, free / (stage.h > 500 ? 500 : 360)), spots = S.holds ? S.holds.items.filter(i => i.view === v && !i.ok).map(i => i.p.clone().addScaledVector(i.d, i.body ? 0 : .3 * i.s)) : []; let whole = need(shown) * 1.05;
  // всё собранное может влезть, если встать по центру: тогда так и встаём
  if (shown.length) { const was = t.clone(), all = shown.flatMap(standing).map(c => c.sub(t).applyQuaternion(turn)), mid = a => (Math.min(...a) + Math.max(...a)) / 2; t.add(V(mid(all.map(c => c.x)), mid(all.map(c => c.y)), 0).applyQuaternion(turn.clone().invert())); const w = need(shown) * 1.05; if (w <= cap) whole = w; else t.copy(was); }
  const f = { ...v, t: t.toArray(), h: Math.max(base, Math.min(whole, cap), p ? need([p]) * (stage.h > 500 ? 1.1 : 1.2) : 0, spots.length ? need(spots) * 1.2 : 0) };
  if (p) field(f, [...new Set([...shown, p])].flatMap(standing), corners(p).map(c => c.add(p.at(0).pos).sub(p.home)), turn, tan * wide, tan);
  return mine ? refit(f, see) : f;
}
/* Сборка в большом окне и на телефоне боком: собранное вместе с новой деталью (body) занимает всё поле. Помещается — ставим по центру и подъезжаем, но не больше чем в 1,6 раза;
   начало пути детали (from) остаётся в кадре. Не помещается — это крупный план, его не трогаем. W и H — половина поля на расстоянии 1 */
function field(f, body, from, turn, W, H) {
  const o = V(...f.t), back = turn.clone().invert(), was = f.r * Math.max(1 / W, f.h / H), see = list => list.map(c => c.clone().sub(o).applyQuaternion(turn)); let D = was;
  const span = list => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const c of see(list)) { const x = c.x / (D - c.z) / W, y = c.y / (D - c.z) / H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, x1, y0, y1]; };
  for (let n = 0; n < 3; n++) {
    const a = span(body), b = span(from), e = Math.max(a[1] - a[0], a[3] - a[2]) / 2; if (!(e > 0 && e < 1.2)) break; D *= Math.max(1, e / .96);
    const put = i => { const m = (a[i] + a[i + 1]) / 2, room = Math.max(0, .96 - (a[i + 1] - a[i]) / 2), lo = b[i] - m + .96, hi = b[i + 1] - m - .96; return m + clamp(hi > 0 ? hi : lo < 0 ? lo : 0, -room, room); };
    o.add(V(put(0) * W * D, put(2) * H * D, 0).applyQuaternion(back));
  }
  const need = (list, k) => Math.max(...see(list).map(c => c.z + Math.max(Math.abs(c.x) / W, Math.abs(c.y) / H) / k)); D = clamp(Math.max(need(body, .8), need(from, .96)), D * .62, D); f.t = o.toArray(); f.r *= D / was;
}
/* Полка в большом окне и на телефоне боком: вещь занимает всё свободное поле и стоит ровно посередине. Она медленно вращается, поэтому берём её крайние точки
   и отъезжаем так, чтобы не выйти за поле ни в одном положении, а сцена в каждом кадре держит середину силуэта в середине поля (stage.hull) */
function onStage(v) {
  sim.step(.004); sim.pose(.004); engine.updateWorldMatrix(true, true); const inv = stage.engine.matrixWorld.clone().invert(), M4 = new T.Matrix4(), pts = [];
  engine.traverseVisible(m => { const a = m.isMesh && m.geometry.attributes.position, k = m.material; if (!a || m.userData.noBox || k.isMeshBasicMaterial && k.transparent || k.blending === T.AdditiveBlending) return; M4.multiplyMatrices(inv, m.matrixWorld); for (let i = 0, n = Math.max(1, a.count / 150 | 0); i < a.count; i += n) pts.push(V(0, 0, 0).fromBufferAttribute(a, i).applyMatrix4(M4)); }); if (E.sweep) for (let i = 0, [x, y, z, R] = E.sweep; i < 12; i++) pts.push(V(x + R * Math.cos(i * Math.PI / 6), y + R * Math.sin(i * Math.PI / 6), z)); if (!pts.length) return v;      // sweep — круг, который описывает винт
  const far = new Set(), d = V(0, 0, 0), N = 160; for (let i = 0; i < N; i++) { const y = 1 - (i + .5) * 2 / N, r = Math.sqrt(1 - y * y); d.set(r * Math.cos(i * 2.4), y, r * Math.sin(i * 2.4)); let top = -1e9, at; for (const p of pts) { const n = p.dot(d); if (n > top) { top = n; at = p; } } far.add(at); }
  const hull = stage.hull = [...far], t = new T.Box3().setFromPoints(hull).getCenter(V(0, 0, 0)), { pad, w, h, cam } = stage, tan = Math.tan(cam.fov * Math.PI / 360), W = tan * cam.aspect * (1 - (pad.left + pad.right) / w), H = tan * (1 - (pad.top + pad.bottom) / h), turns = Array.from({ length: 24 }, (_, i) => facing(i * Math.PI / 12, v.el * Math.PI / 180));
  let D = 3 * t.distanceTo(hull[0]) / Math.min(W, H); for (let n = 0; n < 6; n++) D *= Math.max(...turns.map(q => { const [x0, x1, y0, y1] = stage.span(q, t, D); return Math.max((x1 - x0) / W, (y1 - y0) / H) / 2; })) / .94;
  return { ...v, t: t.toArray(), r: D * W, h: H / W };
}
// восемь углов детали на её месте, в координатах вещи
const corners = p => [0, 1, 2, 3, 4, 5, 6, 7].map(i => V(p.box[i & 1 ? 'max' : 'min'].x, p.box[i & 2 ? 'max' : 'min'].y, p.box[i & 4 ? 'max' : 'min'].z).applyQuaternion(p.q).add(p.home));

// где деталь стоит сейчас: собранное на столе потом переезжает на место целиком (плата геймпада, труба прицела), и записанное место уже не то
const standing = p => { if (!p.placed) return corners(p); const m = engine.matrixWorld.clone().invert().multiply(p.obj.matrixWorld); return corners({ box: p.box, q: new T.Quaternion(), home: V(0, 0, 0) }).map(c => c.applyMatrix4(m)); };

/* ---------- интерфейс: строка задания и всё ---------- */
let sub = '', subT = 0;
const drawSub = (s, alert) => { $('sub').textContent = s; $('sub').className = alert ? 'alert' : ''; };
function say(name, text) { $('name').textContent = name; sub = text; subT = 0; drawSub(text); layout(); }
function note(text) { drawSub(text, true); subT = stage.clock + 2.6; }
const placed = () => L.order.filter(i => P[i].placed).length, step = () => `${placed() + 1} of ${COUNT}`;
function screen(id) { document.body.dataset.screen = id; $('begin').hidden = $('bays').hidden = id !== 'title'; if (CFG.engines.length < 2) $('bays').hidden = true; $('sheet').hidden = id !== 'run'; $('garage').hidden = id === 'title'; layout(); if (id === 'title') centre(true); }

// Лоток внизу, а у телефона на боку — столбиком справа (col). На широком экране слева текст, посередине вещь, справа выбор
const dock = { x: 0, y: 0, w: 0, h: 0, col: false };
function layout() {
  const w = innerWidth, h = innerHeight, id = document.body.dataset.screen, pad = stage.pad, d = $('dock').getBoundingClientRect();
  const other = stage.w !== w || stage.h !== h; if (other) stage.size(w, h);
  const col = d.height > d.width, wide = aside(), H = $('head').getBoundingClientRect(), gap = h <= 480 ? 14 : 24;
  Object.assign(dock, { x: d.x, y: d.y, w: d.width, h: d.height, col }); if (col) stage.fadeFrom(0, d.x - 34); else stage.fadeFrom(d.y - 34);
  // в большом окне вещи отдано всё поле, название и задание лежат поверх него
  const all = roomy() && id !== 'run'; pad.top = id === 'run' ? 24 : all ? id === 'build' ? 24 : gap : H.bottom; pad.left = all ? H.left : 0;
  const from = i => w - $(i).getBoundingClientRect().left; pad.right = !wide ? pad.left : id === 'run' ? from('sheet') + 8 : id === 'title' ? from($('bays').hidden ? 'begin' : 'bays') + gap / 2 : col ? w - d.x : pad.left;
  pad.bottom = wide && (id === 'run' || id === 'title' || col) ? gap : id === 'title' ? h - ($('bays').hidden ? $('begin') : $('bays')).getBoundingClientRect().top : id === 'run' ? panel.height : S.showGoal ? h - d.y : 24;
  if (other && S.view?.r) { stage.hull = null; const { r, t, h } = frame(S.view, S.focus, stage.mine, S.focus); if (t) stage.look({ r, t, h }); }      // окно растянули — кадр подобрать заново
}

/* ---------- детали под рукой ---------- */
const cellOf = id => S.cells.findIndex(c => c.id === id);
const fitOf = c => { const n = S.cells.length, w = dock.col ? dock.w * 1.1 : dock.w / n, h = dock.col ? dock.h / n * .92 : dock.h; return Math.min(w * .0084 / c.size.x, h * .0094 / c.size.y, .66 * Math.max(1, (dock.col ? dock.w : dock.h) / 132)); };
// ряд деталей стоит на нижнем краю: самая высокая касается его, остальные по её середине
const cellPx = i => dock.col ? { x: dock.x + dock.w / 2, y: dock.y + dock.h * (i + .5) / S.cells.length } : ({ x: dock.x + dock.w * (i + .5) / S.cells.length, y: dock.y + dock.h - 4 - Math.max(0, ...S.cells.map(c => fitOf(c) * c.size.y)) * 50 });
const showQuat = (cell, sway) => TILT.clone().multiply(new T.Quaternion().setFromAxisAngle(UP, sway)).multiply(cell.q);
function toHand(cell) {        // деталь лежит в держателе, центр детали — в его центре
  const p = P[cell.id], h = cell.holder; p.def.fit?.(p.obj); stage.hand.add(h); h.add(p.obj); p.obj.scale.setScalar(1); fan(p, 0); p.obj.quaternion.identity(); p.obj.position.copy(p.c).negate(); p.wires.forEach(x => { x.visible = false; });
}
function deal(i) {
  S.tray = i; S.showGoal = 1;
  S.cells = L.trays[i].filter(id => !P[id].placed).map((id, n) => {
    const cell = { id, holder: new T.Group(), q: new T.Quaternion().setFromEuler(new T.Euler(...P[id].def.show)), delay: .15 + n * .09, press: 1, y: 0 }, h = cell.holder;
    toHand(cell); h.quaternion.copy(showQuat(cell, 0)); h.updateMatrixWorld(true);
    const bb = new T.Box3(); h.traverseVisible(m => { if (m.isMesh && !m.userData.noBox) bb.expandByObject(m, true); }); cell.size = bb.getSize(V()); h.visible = false; return cell;
  });
  $('dock').replaceChildren(...S.cells.map(c => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', P[c.id].def.name); b.addEventListener('click', e => { if (e.detail === 0) autoPlace(c.id); }); return b; })); layout();
}
function clearHand() { for (const c of S.cells) stage.hand.remove(c.holder); S.cells = []; $('dock').replaceChildren(); }
function takeOut(cell) { const i = S.cells.indexOf(cell); if (i < 0) return; stage.hand.remove(cell.holder); S.cells.splice(i, 1); $('dock').children[i]?.remove(); }
function handUpdate(dt) {
  const soft = 1 - Math.exp(-dt * 11);
  S.cells.forEach((c, i) => {
    if (S.drag?.cell === c) return; if ((c.delay -= dt) > 0) return;
    const h = c.holder, q = cellPx(i), a = stage.at(q.x, q.y), fit = fitOf(c), t = stage.clock * .9 + i * 1.7;
    c.k = fit; c.press += ((S.press?.cell === c ? 1.14 : 1) - c.press) * (1 - Math.exp(-dt * 24)); c.hop = Math.max(0, (c.hop || 0) - dt / .7);
    const y = a.y + (calm ? 0 : Math.sin(t) * .035) + Math.abs(Math.sin(c.hop * 6.283)) * .16;
    if (!h.visible) { h.visible = true; h.position.set(a.x, a.y - 1.9, 0); h.scale.setScalar(fit * .6); }
    c.shake = Math.max(0, (c.shake || 0) - dt / .45); const dx = Math.sin(c.shake * 25) * .1 * c.shake;
    h.position.x += (a.x + dx - h.position.x) * (c.shake ? .6 : soft); h.position.y += (y - h.position.y) * soft; h.position.z = 0;
    h.scale.setScalar(h.scale.x + (fit * c.press - h.scale.x) * soft); h.quaternion.slerp(showQuat(c, calm ? 0 : Math.sin(t * .8) * .32), soft);
  });
}

/* ---------- ход сборки ---------- */
const ready = id => P[id].def.needs.every(n => P[n].placed), mates = p => p.def.twin ? L.order.filter(i => P[i].def.twin === p.def.twin) : [p.id];   // mates — одинаковые, взаимозаменяемые детали
const next = () => L.order.find(id => !P[id].placed && ready(id) && L.trays[S.tray]?.includes(id));
/* Ход сборки для площадки (js/host.js): где игрок сейчас, сколько он на этом шаге, сколько промахов и подсказок.
   Шаги — детали по порядку, потом то, что делают руками в конце, и пуск */
function where() {
  const m = S.mark, id = S.work?.id || next(), n = L.order.filter(i => P[i].placed && S.work !== P[i]).length, total = COUNT + (L.service || []).length + 1;
  if (!m) return { step: 'intro', index: 0, total, seconds: 0, misses: 0, helps: 0, all: 0 };
  return { step: id || (S.mode === 'start' ? 'start' : `finish_${S.service + 1}`), index: n + (id ? 0 : S.service) + 1, total, seconds: S.time - m.time, misses: S.slips - m.slips, helps: S.hint - m.hint, all: S.time };
}
const mark = () => { S.mark = { time: S.time, slips: S.slips, hint: S.hint, stuck: false }; };
const stepDone = () => { host.tell('step', E.id, where()); mark(); };
const gaveUp = reason => { if (['title', 'won', 'run'].includes(S.mode)) return; host.tell('quit', E.id, { ...where(), reason }); };
const LESSONS = ['place', 'tighten', 'turn', 'start'];      // четыре приёма, из которых состоит вся игра: каждый засчитывается один раз
function learn(id) { const l = store.get().learned || []; if (l.includes(id)) return; store.set({ learned: [...l, id] }); host.tell('learned', E.id, { step: id, index: LESSONS.indexOf(id) + 1, last: l.length + 1 === LESSONS.length }); }
function advance() {
  if (S.work) { stepDone(); learn('place'); }
  S.work = null; S.helped = false; const i = L.trays.findIndex(t => t.some(id => !P[id].placed)); save();
  if (i < 0) { clearHand(); pit(false); S.showGoal = 0; S.tray = 99; return serve(); }
  S.mode = 'build'; S.showGoal = 1; if (i !== S.tray) { clearHand(); deal(i); const flip = prompt() && L.flips?.includes(i); if (i) play(flip ? 'flip' : 'bell', flip ? .5 : .14, flip ? 1 : 1.3); } else prompt();
}
function prompt() {
  const id = next(), p = P[id]; if (!p) return; S.idle = 0;
  say(p.def.task, p.def.tip || step()); const turned = aim(p.def.view, p);
  if (id === L.order[0]) guideTo(p); return turned;
}
const local = v => engine.localToWorld(v.clone()), slotPx = p => stage.px(local(p.home.clone().add(p.m)));

// Деталь держится выше пальца, и чем выше ведёшь, тем больше фора: большой палец не тянется через весь экран
// деталь держится над пальцем; у лотка справа — чем ближе палец к нижнему краю, тем ниже, иначе до низа вещи не дотянуться
const lift = (y0, y) => dock.col ? 62 * clamp((stage.h - y) / 90, 0, 1) : 62 + .22 * Math.max(0, y0 - y), fingerFor = (y, y0) => dock.col ? Math.min(y + 62, (y + stage.h * 62 / 90) / (1 + 62 / 90)) : (y + 62 + .22 * y0) / 1.22;
function guideTo(p, once) { S.guide = { p, a: () => cellPx(cellOf(p.id)), b: () => { const q = slotPx(p); return { x: q.x, y: S.mouse ? q.y : fingerFor(q.y, cellPx(0).y) }; }, until: once ? stage.clock + 4.2 : 1e9 }; }
/* Куда ставить, видно всегда: силуэт следующей детали светится на своём месте, пока её не взяли, а сама она подпрыгивает в лотке.
   Если рядом с местом пусто (новый узел собирают отдельно), палец сразу показывает движение */
function outline(dt) {
  const p = S.mode === 'build' && !S.busy && !S.drag && P[next()] || null;
  if (S.out !== p) { if (S.out && !S.drag?.slots.includes(S.out)) S.out.ghost.visible = false; S.out = p; S.lit = 0; S.fresh = true; S.nudge = 0; }
  if (!p) { S.alone = false; return; }
  if (!stage.settled || S.show < .8) return;
  if (S.fresh) { S.fresh = false; S.alone = !L.order.some(i => P[i].placed && inView(P[i])); if (S.alone && !S.guide) guideTo(p); }
  S.lit = Math.min(1, S.lit + dt / .45); p.ghost.visible = true; if (S.guide?.p !== p) p.gm.uniforms.k.value = S.lit * (1 + Math.sin(stage.clock * 3.2) * .3);
  if ((S.nudge += dt) > 3.4 && !S.act && !calm) { S.nudge = 0; const c = S.cells[cellOf(p.id)]; if (c) c.hop = 1; }
}
const inView = p => { const q = corners(p).map(c => stage.px(local(c))), x = q.map(a => a.x), y = q.map(a => a.y), m = 24; return Math.max(...x) > m && Math.min(...x) < stage.w - m && Math.max(...y) > stage.pad.top + m && Math.min(...y) < (dock.col ? stage.h : dock.y) - m && (!dock.col || Math.min(...x) < dock.x - m); };
function pulse(p, d = 1.7) { p.ghost.visible = true; tween(d, k => { p.gm.uniforms.k.value = Math.sin(k * Math.PI) * 1.1; }, EZ.line).then(() => { if (!S.drag) p.ghost.visible = false; }); }

function grab(cell, x, y, touch) {
  const p = P[cell.id]; S.guide = null; S.idle = 0; play(p.def.take || (p.def.heavy ? W.heavy : W.take), .7); buzz(10);
  const h = cell.holder, q0 = stage.turn.quaternion.clone().invert().multiply(h.quaternion);
  engine.add(p.obj); h.visible = false; $('name').textContent = p.def.task;
  aim(p.def.view, p, p, true);
  const slots = [p, ...mates(p).filter(i => i !== p.id && !P[i].placed && ready(i)).map(i => P[i])];
  S.drag = { id: p.id, cell, x, y, y0: y, touch, k: 0, u: 0, n: 0, q0, s0: h.scale.x * 100, slots, slot: p, snap: false, pos: null };
  slots.forEach(s => { s.ghost.visible = true; });
}
function refuse(cell) {
  const p = P[cell.id]; let need = L.order.find(n => p.def.needs.includes(n) && !P[n].placed);
  for (let q; (q = L.order.find(n => P[need].def.needs.includes(n) && !P[n].placed));) need = q;
  S.err++; S.miss++; S.slips++; save(); play('wrong', .8); buzz(40); cell.shake = 1; note(`Too early. Fit the ${P[need].def.first} first`);
}
// Упор на пути: деталь задерживается, палец уходит вперёд, и она проскакивает со щелчком (кольца поршня, манжеты под стеклом)
function detent(p, d, goal) {
  const t = p.def.detents, s = t?.at[d.n]; if (s == null || goal <= s) return goal; if (goal < s + .1) return s + (goal - s) * .12;
  d.n++; play(t.snd, .8, 1 + d.n * .06); buzz(16); if (!calm) stage.shake = .22; return goal;
}
function dragUpdate(dt) {
  const d = S.drag; if (!d) return; if (d.auto) { fly(d, dt); if (S.drag !== d) return; } const p = P[d.id]; d.k = Math.min(1, d.k + dt / .28); const e = EZ.out(d.k), x = d.x, y = d.y - (d.touch ? lift(d.y0, d.y) * e : 0);
  // где деталь на экране относительно своей оси: a — вход, b — место
  // зона притягивания — около четверти детали на экране: ловит, когда она почти совпала с силуэтом. У дальнего конца пути зона уже, чем у места.
  // Последний отрезок — от остановки до силуэта: резьбовая и забивная детали встают не доезжая
  let best = 1e9, u = 0, R = 1; const was = d.slot;
  for (const s of d.slots) {
    const us = [...s.us, 1], pts = [...s.us.map(k => stage.px(local(s.mid(k)))), slotPx(s)], box = corners(s).map(c => stage.px(local(c))), xs = box.map(q => q.x), ys = box.map(q => q.y), short = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), r = clamp(short * .25, d.touch ? 44 : 34, 110);
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, w = l < 900 ? 1 : clamp(((x - a.x) * dx + (y - a.y) * dy) / l, 0, 1), v = lerp(us[i], us[i + 1], w), q = Math.hypot(x - a.x - dx * w, y - a.y - dy * w) * (s === was ? .8 : 1) * (l < 900 ? 1 : 1.5 - .5 * v); if (q < best - .5) { best = q; u = v; R = r; d.slot = s; } }
  }
  if (was !== d.slot) { d.snap = false; d.n = 0; d.slot.def.fit?.(p.obj); }
  d.near = best / R; const on = d.k > .7 && best < (d.snap ? R * 1.15 : R); if (on && !d.snap) { play('rail', .5); buzz(8); d.u = 0; d.t = 0; d.n = 0; } d.snap = on;
  if (on) { d.t += dt; if (d.t > .16) d.u += clamp(detent(p, d, u * 1.06) - d.u, -dt * 5, dt * (p.def.slow ? 1.9 : p.def.via ? 2.6 : 4.2)); }
  const way = d.slot.at(on ? clamp(d.u, 0, 1) : 0); d.w = (d.w || 0) + ((on ? 1 : 0) - (d.w || 0)) * (1 - Math.exp(-dt * 14)); const q = d.q0.clone().slerp(d.slot.q.clone().slerp(way.q, d.w), e), home = d.slot.stop.clone().add(d.slot.m); fan(p, (1 - clamp(d.u, 0, 1)) * d.w, d.w);
  // свободную деталь несём ближе к камере, чтобы не цеплялась за собранное, и на столько же уменьшаем: на экране она ровно с силуэт
  const D = stage.dist, z = local(home).z, front = Math.min(4, (D - z) * .3), s = lerp(d.s0 / stage.ppuAt(z + front), lerp((D - z - front) / (D - z), 1, d.w), e);
  const free = engine.worldToLocal(stage.unproject(x, y, local(home), front)), goal = on ? d.slot.mid(clamp(d.u, 0, 1)) : free;
  d.pos ? d.pos.lerp(goal, 1 - Math.exp(-dt * (on ? 22 : 40))) : d.pos = free;
  p.obj.scale.setScalar(s); p.obj.quaternion.copy(q); p.obj.position.copy(d.pos).sub(d.slot.c.clone().multiplyScalar(s).applyQuaternion(q));
  d.slots.forEach(o => { o.gm.uniforms.k.value = o === d.slot && on ? 1.35 : .85 + Math.sin(stage.clock * 6) * .2; });
  if (on && d.u > .86) drop();
}
// Кнопка-помощь ведёт деталь сама: из лотка к началу пути, потом по пути до места
function fly(d, dt) {
  const s = d.slot, a = d.auto, t = a.t += dt, m = clamp((t - .7) / .8, 0, 1), k = EZ.io(clamp(t / .7, 0, 1)), q = m < 1 ? stage.px(local(s.mid(m))) : slotPx(s); d.x = lerp(a.x, q.x, k); d.y = lerp(a.y, q.y, k); if (t > 2.6) { d.near = 0; drop(); }
}
function drop() {
  const d = S.drag; if (!d) return; S.drag = null; if (S.act === 'part') S.act = 'spent'; d.slots.forEach(s => { s.ghost.visible = false; });
  let p = P[d.id]; if (!d.snap) { if (!(d.near < 1.2)) return putBack(d); d.u = d.n = 0; }      // отпустили рядом — тоже встаёт
  if (d.slot !== p) { const o = d.slot; fan(p, 0); [p.obj, o.obj] = [o.obj, p.obj]; route(p); route(o); const other = S.cells.find(c => c.id === o.id); if (other) other.id = p.id; d.cell.id = o.id; p = o; }   // одинаковые детали взаимозаменяемы
  takeOut(d.cell); install(p, clamp(d.u, 0, 1), d.n);
}
function putBack(d) {
  const p = P[d.id], h = d.cell.holder, q = stage.px(local(d.pos)), a = stage.at(q.x, q.y), s = p.obj.scale.x * stage.ppuAt(local(d.pos).z) / 100, turn = stage.turn.quaternion.clone().multiply(p.obj.quaternion);
  S.miss++; S.slips++; toHand(d.cell); h.position.set(a.x, a.y, 0); h.scale.setScalar(s); h.quaternion.copy(turn); h.visible = true; play('rail', .3, .8); say(P[next()].def.task, step());
}
// Деталь доехала до места; дальше по очереди всё, что с ней надо сделать руками
async function install(p, from, n = 0) {
  const o = p.obj, D = p.def, run = S.run, d = { n }; S.guide = null; S.busy++; S.work = p;
  if (o.parent !== engine) engine.add(o); o.scale.setScalar(1); o.quaternion.copy(p.q); D.pre?.(sim, tween);
  await tween(Math.max(.07, (D.heavy ? .4 : D.slow ? .6 : .32) * (D.via ? 2 : 1) * (1 - from)), k => { if (run !== S.run) return; if (D.detents) detent(p, d, from + (1 - from) * k + .1); const u = from + (1 - from) * k, w = p.at(u); o.position.copy(w.pos); o.quaternion.copy(w.q); fan(p, 1 - u, 1); }, from > .5 || D.slow ? EZ.line : EZ.in); if (run !== S.run) return;
  play(D.snd, 1); buzz(25); if (!calm) stage.shake = D.heavy ? .8 : .35;
  flash(p); seat(p); if (D.twist || D.tap || D.rock) { o.position.copy(p.stop); fan(p, 0, 1); p.loose = 1; } await D.post?.(sim, tween); if (run !== S.run) return; S.busy--;
  const wires = () => p.wires.forEach(w => { w.visible = true; const c = w.geometry.index.count; tween(D.after ? 1.5 : .7, k => w.geometry.setDrawRange(0, Math.floor(c * k / 3) * 3)); });
  if (D.rock) { await rockIn(p); if (run !== S.run) return; } if (D.tap) { await tapIn(p); if (run !== S.run) return; } if (D.twist) { await twist(p); if (run !== S.run) return; } wires();
  if (D.press) { await clips(p); if (run !== S.run) return; }
  if (D.then) { S.busy++; await D.then(sim, tween); if (run !== S.run) return; S.busy--; }
  if (D.after) { S.busy++; if (!stage.mine) look(D.after); await wait(1.5); if (run !== S.run) return; S.busy--; }
  const screws = async () => { if (D.bolts && !D.late) await bolts([p], D.bolts.map(b => [p, b]), !!D.star); };
  if (!D.align) await screws(); if (run !== S.run) return;
  if (D.align) { await alignTo(p); if (run !== S.run) return; await screws(); if (run !== S.run) return; }
  if (D.late && mates(p).every(i => P[i].placed)) { const ids = L.star || mates(p); await bolts(ids.map(i => P[i]), ids.flatMap(i => P[i].def.bolts.map(b => [P[i], b])), true); if (run !== S.run) return; }     // затяжка крест-накрест, когда все на месте
  if (D.turn) { await turn(D.turn); if (run !== S.run) return; }
  advance();
}
function seat(p) { const o = p.obj; if (o.parent !== engine) engine.add(o); o.position.copy(p.home); o.quaternion.copy(p.q); o.scale.setScalar(1); fan(p, 0); p.def.fitted?.(o); p.placed = true; p.loose = 0; }
function flash(p) { p.ghost.visible = true; tween(.5, k => { p.gm.uniforms.k.value = 1.7 * (1 - k); }, EZ.out).then(() => { p.ghost.visible = false; }); }

/* ---------- прижал палец: винты, резьба руками, масло, бензин, спичка ----------
   Инструмент крутит сам, движение пальца по кругу ускоряет. Чем ближе к затяжке, тем туже. */
const orient = d => new T.Quaternion().setFromUnitVectors(UP, V(...d));
// одинаковые винты делят одну геометрию: её не строим заново и не копим в памяти
const screws = new WeakMap();
function screw(look, len) { let m = screws.get(EM); if (!m) screws.set(EM, m = new Map()); const k = `${look} ${len}`; if (!m.has(k)) m.set(k, bolt(EM, look, len)); return m.get(k).clone(); }
function addBolt(p, b, done) {
  const o = screw(b.look, b.len), s = b.s || 1; o.scale.setScalar(s); o.quaternion.copy(orient(b.d)); o.position.set(...b.p); engine.add(o); p.bolts.push(o); o.userData.host = b.host;
  if (done) fix(p, o); return o;
}
const fix = (p, o) => { if (o.userData.host) { engine.updateMatrixWorld(true); return o.userData.host(P).attach(o); } const r = p.obj.quaternion.clone(), q = p.obj.position.clone(); p.obj.position.copy(p.home); p.obj.quaternion.copy(p.q); p.obj.updateMatrixWorld(true); engine.updateMatrixWorld(true); p.obj.attach(o); p.obj.quaternion.copy(r); p.obj.position.copy(q); };
const BYHAND = 'Press and hold, circle to go faster', HOLD = 'Press and hold, or turn it yourself';
function bolts(parts, list, star) {
  const v0 = parts[0].def.view, k = list[0][1].s || 1, items = list.map(([p, b], i) => { const o = addBolt(p, b), d = V(...b.d), at = V(...b.p), s = b.s || 1, up = .42 * Math.min(1, s * 1.4), far = Math.max(2.4, (b.len || 0) * s + 1); o.position.copy(at).addScaledVector(d, far); tween(b.len > 1 ? .5 : .3, k => o.position.copy(at).addScaledVector(d, lerp(far, up, k)), EZ.out, i * .06); return { p: at, d, o, part: p, view: b.view || (star && !parts[0].def.star && L.starView) || v0, prog: 0, s, up, turns: 5 }; });
  const D = parts[0].def; if (D.byHand) return holds({ items: items.map(i => ({ ...i, turns: 4 })), tool: 'hand', time: D.byHand.time || 1.7, title: D.byHand.task, tip: D.byHand.tip || BYHAND, reach: 90 });
  return holds({ items, tool: L.driver || (list[0][1].look === 'slot' ? 'flat' : 'hex'), time: 1.75, star, ...(L.driver === 'mallet' ? { title: list.length > 1 ? 'Drive in the pins' : 'Drive in the pin', tip: 'Tap it three times' } : { title: D.star ? 'Tighten from the middle out' : star ? 'Tighten in a star pattern' : `Tighten the ${(list[0][1].look || 'hex') === 'hex' || list[0][1].look === 'wide' ? 'bolt' : 'screw'}${list.length > 1 ? 's' : ''}`, tip: D.star ? 'Hold, the wrench follows the order' : star ? 'Hold, the wrench follows the star' : 'Hold, circle to go faster' }) });
}
function twist(p) {
  const t = p.def.twist; if (t.each) return holds({ items: p.subs.map(s => ({ p: V(...s.p), d: s.d, sub: s, part: p, prog: 0, s: 1, view: s.view || t.view || p.def.view, turns: t.turns || 3 })), tool: 'hand', time: t.time || 1.3, title: t.task, tip: BYHAND, reach: 70 }).then(() => seat(p));
  const d = V(...t.d); return holds({ items: [{ p: p.home.clone().add(p.m), d, o: p.obj, body: p, travel: t.travel, prog: 0, s: 1, view: t.view || p.def.view, turns: t.turns || 4 }], tool: 'hand', time: t.time || 2.1, title: t.task || 'Screw it in by hand', tip: BYHAND, reach: 96 });
}
// Посадить на место ударами: точки по кругу, деталь кренится к той стороне, где уже били
function tapIn(p) {
  const t = p.def.tap, d = V(...t.d); return holds({ items: t.points.map(q => ({ p: V(...q), d, tapped: p, prog: 0, s: t.s || 1, up: 0, hits: t.hits || (t.points.length > 1 ? 2 : 3), view: t.view || p.def.view })), tool: 'mallet', tap: p, snd: t.snd, size: t.size, title: t.task || 'Tap it home', tip: t.points.length > 1 ? 'Tap one side, then the other' : 'Tap it three times', reach: 80 }).then(() => { seat(p); play(t.end || p.def.snd, .9); flash(p); });
}
function tapPose(h) {
  const p = h.tap, t = p.def.tap, d = V(...t.d), mid = V(), w = V(); let sum = 0, mean = 0; h.items.forEach(i => { mid.add(i.p); mean += i.prog; }); mid.multiplyScalar(1 / h.items.length); mean /= h.items.length;
  h.items.forEach(i => { const r = i.p.clone().sub(mid); r.addScaledVector(d, -r.dot(d)); sum += r.lengthSq(); w.add(r.cross(d).multiplyScalar((mean - i.prog) * t.travel)); });
  const a = sum ? Math.min(.09, w.length() / sum) : 0, q = a ? new T.Quaternion().setFromAxisAngle(w.normalize(), a) : new T.Quaternion(); p.obj.quaternion.copy(q).multiply(p.q); p.obj.position.copy(p.home).sub(mid).applyQuaternion(q).add(mid).addScaledVector(d, t.travel * (1 - mean));
}
// Защёлки: коснулся — щёлкнула
const clips = p => { const t = p.def.press; t.move?.(p.obj, t.points.map(() => 0), sim); return holds({ items: t.points.map(q => ({ p: V(...q.p), d: V(...(q.d || [0, 0, 1])), prog: 0, s: 1, view: q.view || t.view || p.def.view })), tool: 'press', time: t.time || .18, snd: t.snd || 'wbezel', title: t.task, tip: t.tip || (t.points.length > 1 ? 'Press each one' : 'Press it'), on: () => t.move?.(p.obj, S.holds.items.map(i => i.prog), sim) }); };

/* ---------- покачать: деталь идёт туго, палец водит влево-вправо, и она оседает с каждым качком ----------
   axis — вокруг чего качается; ось вдоль посадки значит «поводить шестерню, пока зубья не войдут» */
const rockIn = p => new Promise(done => { const t = p.def.rock; S.mode = 'rock'; S.showGoal = 0; S.rock = { p, t, done, ax: V(...t.axis), d: V(...t.d), n: t.n || 5, k: 0, a: 0, goal: 0, sink: 0, dir: 0, run: 0 }; aim(t.view || p.def.view, undefined, p); say(t.task || 'Rock it into place', twists(t) ? HOLD : 'Press and hold'); spotGuide(); });
const twists = t => Math.abs(V(...t.axis).normalize().dot(V(...t.d).normalize())) > .9;      // деталь поворачивают вокруг оси посадки, а не шатают
const rockPx = () => { const p = S.rock.p; return stage.px(local(S.rock.t.hub ? V(...S.rock.t.hub) : p.stop.clone().add(p.m))); };
// Палец ведут туда, куда едет ближняя к нам сторона детали: у колеса на лежачей оси это вверх-вниз. Поперёк тоже считается
function rockMove(dx, dy) { const n = S.rock.ax.clone().transformDirection(engine.matrixWorld), l = Math.hypot(n.x, n.y); if (l < .5) return Math.abs(dy) > Math.abs(dx) ? -dy : dx; const a = (dx * n.y + dy * n.x) / l, b = (dx * n.x - dy * n.y) / l; return Math.abs(b) > Math.abs(a) ? b : a; }
function rockBy(dx) {
  const R = S.rock; if (!R || R.over || !dx) return; S.idle = 0; R.goal = clamp(R.goal + dx / 70, -1, 1); const s = Math.sign(dx); if (s !== R.dir) { R.dir = s; R.run = 0; } R.run += Math.abs(dx);
  if (R.run > 30 && R.last !== s) { R.last = s; R.k++; S.guide = null; play(R.t.tick || 'rail', .65, .85 + R.k * .07); buzz(10 + R.k * 3); if (!calm) stage.shake = .12; if (R.k >= R.n) { R.over = true; if (S.act === 'rock') S.act = 'spent'; R.goal = 0; } }
}
function rockUpdate(dt) {
  const R = S.rock; if (!R) return; const p = R.p, soft = 1 - Math.exp(-dt * 16); if (S.act !== 'rock' && !S.auto) R.goal *= Math.exp(-dt * 7); R.a += (R.goal - R.a) * soft; R.sink += (R.k / R.n - R.sink) * (1 - Math.exp(-dt * 13));
  const ang = R.a * (R.t.a || .09) * (1 - R.sink * .55), hub = R.t.hub ? V(...R.t.hub) : p.home.clone().add(p.m), q = new T.Quaternion().setFromAxisAngle(R.ax, ang); p.obj.quaternion.copy(q).multiply(p.q); p.obj.position.copy(p.home).sub(hub).applyQuaternion(q).add(hub).addScaledVector(R.d, R.t.travel * (1 - R.sink));
  if (R.over && R.sink > .97 && Math.abs(R.a) < .05) { S.rock = null; seat(p); play(R.t.snd || 'mesh', 1); buzz(26); if (!calm) stage.shake = .35; flash(p); wait(.25).then(R.done); }
}
async function serve() {
  const run = S.run;
  for (; S.service < (L.service || []).length; S.service++) {
    const s = L.service[S.service]; if (s.turn) await turn(s.turn); else await holds({ items: s.points.map(q => ({ p: V(...q.p), d: V(...q.d), prog: 0, s: 1, view: s.view })), tool: s.tool, time: s.time, title: s.task, tip: s.tip, on: s.on });
    if (run !== S.run) return; stepDone(); await (s.then ? s.then(sim, tween, say) : wait(.4)); if (run !== S.run) return;
  }
  readyToStart();
}
const holds = h => new Promise(done => {
  S.mode = 'holds'; S.holds = Object.assign(h, { done, act: null, next: null, gap: 0, screw: h.tool in { hex: 1, flat: 1, driver: 1, hand: 1 }, tick: 0 }); S.showGoal = 0; S.twirl = 0;
  $('marks').replaceChildren(...h.items.map(() => document.createElement('i'))); say(h.title, h.tip); reachFor();
  const i = h.items[0]; if (!S.taught || !h.screw || h.tool === 'hand') S.guide = { hold: () => holdPx(h.tool === 'hand' ? i : group()[0]) };
});
// точки, до которых можно дотянуться: в ракурсе камеры — записанные для него, а повернул игрок — все, что смотрят на него
const faces = i => i.d.clone().transformDirection(engine.matrixWorld).z > -.15;
function group() { const left = S.holds.items.filter(i => !i.ok); if (S.holds.star) return left.slice(0, 1); const front = stage.mine ? left.filter(faces) : [], on = front.filter(i => inside(holdPx(i))); return on.length ? on : (front.length ? front : left).filter((i, n, a) => i.view === a[0].view); }
const points = list => list.map(i => ({ c: i.p.clone().addScaledVector(i.d, i.body ? 0 : .3 * i.s), r: .16 * i.s }));
function reachFor() { const g = group(); return stage.mine && !g.some(faces) ? look(g[0].view) : aim(g[0].view, undefined, points(g)); }
const holdPx = i => stage.px(local(i.p.clone().addScaledVector(i.d, i.body ? 0 : .3 * i.s)));
const closest = (list, x, y, max) => { let b = null; for (const i of list) { const q = holdPx(i), d = Math.hypot(q.x - x, q.y - y); if (d < max) { max = d; b = i; } } return b; };
const HUM = { hex: 'screw', flat: 'screw', driver: 'wscrew', hand: 'twist', fuel: 'petrol' }, END = { hex: 'tight', flat: 'tight', driver: 'wtight', hand: 'tight', oil: 'drop', fuel: 'lid' };
function holdStart(i) { const h = S.holds; h.act = i; h.next = null; S.guide = null; S.idle = 0; S.twirl = 0; if (h.tool === 'mallet') i.more = (i.more || 0) + 1; i.go = true; if (h.tool === 'match') play('match', .9); if (h.tool === 'fuel') loop('petrol', .7); }
function holdRest() { for (const n of Object.values(HUM)) loop(n); for (const t of Object.values(tools)) t.visible = false; stream.visible = false; $('ring').style.opacity = 0; if (S.holds) S.holds.act = null; }
function holdStop() { holdRest(); if (S.holds) S.holds.next = null; }
function holdsUpdate(dt) {
  const h = S.holds; if (!h) return; const now = performance.now(), live = group();
  h.items.forEach((i, n) => { const m = $('marks').children[n]; if (!m) return; const q = holdPx(i); m.style.transform = `translate(${q.x}px,${q.y}px)`; m.className = i.ok || i === h.act || h.next || !live.includes(i) || !stage.settled ? 'off' : ''; });
  if (h.next && (h.gap -= dt) < 0 && stage.settled) holdStart(h.next); else if (S.auto && !h.act && !h.next && stage.settled) holdStart(live[0]);
  const a = h.tool === 'mallet' && h.items.find(i => i.swing || i.more) || h.tool === 'press' && h.items.find(i => i.go && !i.ok) || h.act; if (!a) return; const q = holdPx(a), ring = $('ring'), was = a.prog; let stiff = 0;
  if (h.tool === 'mallet') hammer(h, a, dt);
  else if (h.screw) {
    stiff = smooth(.55, 1, a.prog); const pace = h.items.some(i => i.ok) ? 1.3 : 1, stroke = .45 + 1.1 * Math.sin(a.prog * a.turns * Math.PI * 1.35) ** 2;     // запястье: поворот, перехват, поворот
    a.prog += dt / h.time * pace * stroke * (1 - .5 * stiff) * 1.25 + S.twirl / (TAU * a.turns) * (1 - .5 * stiff); S.twirl = 0; a.prog = Math.min(1, a.prog);
    const v = (a.prog - was) / dt * h.time; loop(HUM[h.tool], clamp(.12 + v * .3, 0, .7) * (1 - .35 * stiff), clamp(.72 + v * .26, .6, 1.7) * (1 - .22 * stiff));
    const t = Math.floor(a.prog * a.turns * 4); if (t !== h.tick) { h.tick = t; buzz(3 + stiff * 9); }
    if (was < .74 && a.prog >= .74 && h.tool !== 'driver') play('creak', .5, h.tool === 'hand' ? .8 : 1);
  } else a.prog = Math.min(1, a.prog + dt / h.time);
  h.on?.(sim, P, (h.items.indexOf(a) + a.prog) / h.items.length); if (h.tap) tapPose(h);
  ring.style.opacity = 1; ring.style.transform = `translate(${q.x}px,${q.y}px)`; ring.style.setProperty('--w', 7 + stiff * 5); ring.lastElementChild.style.strokeDashoffset = 339.3 * (1 - a.prog);
  const yaw = -stage.view.az, t = tools[h.tool], ang = a.prog * a.turns * TAU, jit = stiff * Math.sin(now * .11) * .02;
  if (t) t.visible = true;
  if (a.sub) { const b = a.sub; b.o.position.copy(b.base).addScaledVector(b.ax, b.out * (1 - a.prog)); b.o.quaternion.setFromAxisAngle(b.ax, -ang + jit).multiply(b.q0); }
  else if (a.body) { a.o.position.copy(a.body.home).addScaledVector(a.d, a.travel * (1 - a.prog)); a.o.quaternion.setFromAxisAngle(a.d, -ang + jit).multiply(a.body.q); }
  else if (h.screw) {
    a.o.position.copy(a.p).addScaledVector(a.d, a.up * (1 - a.prog)); a.o.quaternion.copy(orient(a.d.toArray())).multiply(new T.Quaternion().setFromAxisAngle(UP, -ang + jit));
    if (t) { t.scale.setScalar(.85 * Math.min(1, a.s * 1.15)); t.position.copy(a.o.position).addScaledVector(a.d, .16 * a.s); t.quaternion.copy(a.o.quaternion); }
  } else if (h.tool === 'mallet') {      // замах из-за пальца, удар, отскок
    const s = a.swing, k = !s ? 1 : s < .13 ? 1 - (s / .13) ** 2 : Math.min(1, (s - .13) / .24), y = a.tapped ? h.tap.def.tap.travel * (1 - a.prog) : a.up * (1 - a.prog); if (a.o) { a.o.position.copy(a.p).addScaledVector(a.d, y); a.o.quaternion.copy(orient(a.d.toArray())); }
    t.scale.setScalar(h.size || .42); t.quaternion.copy(orient(a.d.toArray())).multiply(new T.Quaternion().setFromAxisAngle(UP, a.d.z < 0 ? Math.PI + .7 : -.7)).multiply(new T.Quaternion().setFromAxisAngle(ZZ, .62 * k)); t.position.copy(a.p).addScaledVector(a.d, y + (a.o ? .15 * a.s : .01) + .5 * k);
  } else if (h.tool === 'oil') {
    const k = .75; t.scale.setScalar(k); t.rotation.set(0, yaw, .12 + .3 * Math.sin(a.prog * Math.PI), 'YXZ'); t.position.copy(a.p).add(V(0, .12, 0)).sub(V(-2.1, 1.1, 0).multiplyScalar(k).applyEuler(t.rotation));
  } else if (h.tool === 'match') {
    const k = Math.min(1, a.prog * 3); t.scale.setScalar(1); t.rotation.set(0, yaw, -.95, 'YXZ'); t.position.copy(a.p).add(V((1 - k) * 1.6, (1 - k) * .8, 0).applyAxisAngle(UP, yaw)); t.userData.flame.scale.setScalar(.35 + .65 * Math.min(1, a.prog * 4) + Math.sin(now * .03) * .05);
  } else if (h.tool === 'fuel') {
    const k = .78, tip = a.p.clone().add(V(0, .75, 0)); t.scale.setScalar(k); t.rotation.set(0, yaw, 2.05, 'YXZ'); t.position.copy(tip).sub(V(0, 4, 0).multiplyScalar(k).applyEuler(t.rotation));
    stream.visible = true; stream.scale.y = .85; stream.position.copy(tip).add(V(0, -.42, 0));
  }
  if (a.prog < 1) return;
  a.ok = true; a.swing = a.more = 0; holdRest(); if (h.tool === 'press') play(h.snd, .9); else if (END[h.tool]) play(END[h.tool], h.screw ? .9 : .8); buzz(h.screw ? 34 : 18); if (h.screw || h.tool in { mallet: 1, press: 1 }) { if (!calm) stage.shake = .3; pop(q); S.taught = true; }
  if (a.body) seat(a.body); else if (a.o) { a.o.position.copy(a.p); fix(a.part, a.o); }
  const left = h.items.filter(i => !i.ok).length; if (!left) { $('marks').replaceChildren(); S.holds = null; if (S.act === 'hold') S.act = 'spent'; learn('tighten'); return h.done(); }
  say(h.title, `${h.items.length - left} of ${h.items.length}`); const g = group(); if (stage.mine && g.some(faces)) { if (!g.some(i => inside(holdPx(i)))) aim(g[0].view, undefined, points(g)); } else if (g[0].view !== a.view) look(g[0].view);
  if (S.act === 'hold' || S.key || S.auto) { h.next = closest(g, q.x, q.y, 1e9); h.gap = .12; }
}
// Киянка: каждое касание — удар, прижатый палец бьёт сам. Клин садится за три удара
function hammer(h, a, dt) {
  if (!a.swing) { a.more = Math.max(0, (a.more || 0) - 1); a.swing = .001; a.hit = false; a.from = a.prog; return; }
  a.swing += dt; if (a.swing > .13 && !a.hit) { a.hit = true; const n = a.n = (a.n || 0) + 1; play(h.snd || 'tap', .75 + n * .1, .9 + n * .13); buzz(12 + n * 6); if (!calm) stage.shake = .18 + n * .08; }
  if (a.hit) { const N = a.hits || 3; a.prog = a.n >= N ? Math.min(1, a.prog + dt * 9) : Math.min(a.n / N, a.prog + dt * 9); } if (a.swing > .37) { a.swing = 0; if (h.act !== a && !a.more) { for (const t of Object.values(tools)) t.visible = false; $('ring').style.opacity = 0; } else if (!a.more) a.more = 1; }
}
function pop(q) { const el = $('pop'); el.style.translate = `${q.x}px ${q.y}px`; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }     // зелёное кольцо: затянуто

/* ---------- угол пальца вокруг оси на экране; растёт против часовой, если смотреть навстречу оси ---------- */
const edgeOn = ax => { S.flat = stage.mine && Math.abs(ax.clone().transformDirection(engine.matrixWorld).z) < .34; };      // решаем при касании: посреди жеста счёт не меняется
function around(x, y, c, ax) {
  const w = local(c), q = stage.px(w), n = ax.clone().transformDirection(engine.matrixWorld), s = Math.sign(n.z) || 1, r = Math.hypot(x - q.x, y - q.y);
  if (E.upright) {      // ось стоит вертикально и видна под углом: круг на экране сплющен, угол берём в плоскости вращения
    const o = stage.cam.position, d = stage.unproject(x, y, V(0, 0, 0)).sub(o).normalize(), k = d.dot(n);
    if (Math.abs(k) > .2) { const h = engine.worldToLocal(o.clone().addScaledVector(d, w.clone().sub(o).dot(n) / k)).sub(c), [u, v] = basis(ax); return { a: Math.atan2(h.dot(v), h.dot(u)), r }; }
  }
  if (S.flat) return { a: ((x - q.x) * n.y + (y - q.y) * n.x) / (Math.hypot(n.x, n.y) * 70), r: 99 };      // колесо видно с ребра: палец ведёт его ближний край
  return { a: Math.atan2(q.y - y, x - q.x) * s, r };
}

/* ---------- совместить метки: деталь крутится пальцем, пока белые точки не встретятся ---------- */
const alignTo = p => new Promise(done => {
  const a = p.def.align, run = S.run; S.mode = 'align'; S.showGoal = 0; S.align = { p, a, done, lift: 0, tooth: 0, hub: a.hub ? V(...a.hub) : p.home.clone(), ax: V(...(a.axis || [0, 0, 1])), key: a.key || 'camOff' }; aim(a.view, undefined, a.marks.map(([id, m]) => { const o = P[id].obj; o.updateWorldMatrix(true, false); return { c: engine.worldToLocal(o.localToWorld(V(...(m || o.userData.mark)))), r: .1 }; }));
  const A = S.align; tween(.45, k => { if (run !== S.run) return; sim[A.key] = a.off * k; A.lift = (a.lift || 0) * k; }).then(() => { A.set = true; });
  $('marks').replaceChildren(...a.marks.map(() => document.createElement('i'))); say(a.task || 'Line up the marks', HOLD); spotGuide();
});
function alignUpdate() {     // кольца следуют за метками
  const A = S.align; if (!A) return; if (A.a.lift) A.p.obj.position.copy(A.p.home).addScaledVector(V(...(A.a.dir || [0, 0, -1])), A.lift);
  A.a.marks.forEach(([id, m], i) => { const el = $('marks').children[i], o = P[id].obj; if (!el) return; const q = stage.px(o.localToWorld(V(...(m || o.userData.mark)))); el.style.transform = `translate(${q.x}px,${q.y}px)`; el.className = stage.settled && !A.over ? 'aim' : 'off'; });
}
function alignTurn(da) {
  const A = S.align; if (!A || A.over || !A.set) return; S.guide = null; sim[A.key] = wrap(sim[A.key] + da);
  const tooth = Math.round(sim[A.key] / (TAU / (A.a.teeth || 40))); if (tooth !== A.tooth) { A.tooth = tooth; play(A.a.tick || 'tooth', .5); buzz(4); }
  if (Math.abs(sim[A.key]) < (A.a.win || .1)) {
    A.over = true; const s = sim[A.key], run = S.run; buzz(24); tween(.3, k => { if (run !== S.run) return; sim[A.key] = s * (1 - k); A.lift = (A.a.lift || 0) * (1 - k); }, EZ.in).then(() => { if (run !== S.run) return; alignUpdate(); sim[A.key] = 0; if (A.a.lift) A.p.obj.position.copy(A.p.home); S.align = null; learn('turn'); $('marks').replaceChildren(); play(A.a.snd || 'mesh', 1); if (!calm) stage.shake = .35; flash(A.p); wait(.35).then(A.done); });
  }
}

/* ---------- провернуть вал рукой, подвести пламя, завести пружину ----------
   turns — сколько оборотов нужно; key с окном [a, b] — вместо оборотов регулировка до нужного места */
const turn = t => new Promise(done => {
  S.mode = 'turn'; S.showGoal = 0; S.turn = { t, done, hub: V(...t.hub), ax: V(...(t.axis || [0, 0, 1])), sum: 0, v: 0, seg: 0, hold: 0, reach: t.reach || t.r * 1.35 }; aim(t.view, undefined, [{ c: V(...(t.dial || t.hub)), r: S.turn.reach / 2 }]); say(t.task, HOLD); sim.w = 0; if (!t.key) putDial(t.dial || t.hub, t.r, S.turn.ax);
  spotGuide();
});
function turnBy(da) {
  const h = S.turn; if (!h || h.over) return; const t = h.t; if (Math.abs(da) > .02) { S.guide = null; S.idle = 0; } h.v += Math.abs(da);
  if (t.key) sim[t.key] = clamp(sim[t.key] + da / TAU * t.pitch, 0, 1); else { const s = t.dir || 1; h.sum += sim.hand(Math.max(-h.sum, da * s) * s, t) * s; dialTo(h.sum / (TAU * t.turns)); }
  const seg = Math.floor((t.key ? sim[t.key] * 24 : h.sum / (TAU / (t.clicks || 16)))); if (seg !== h.seg) { h.seg = seg; buzz(4); if (t.tick) play(t.tick, .45); }
  if (!t.key && h.sum >= TAU * t.turns) turnOver();
}
function turnUpdate(dt) {
  const h = S.turn; if (!h) return; const t = h.t, v = h.v / Math.max(dt, .001); h.v = 0; h.speed = lerp(h.speed || 0, v, 1 - Math.exp(-dt * 12)); if (t.hum) loop(t.hum, h.over ? 0 : clamp(h.speed * .12, 0, .75), clamp(.75 + h.speed * .05, .7, 1.5));
  if (t.key && !h.over) { const on = sim[t.key] >= t.win[0] && sim[t.key] <= t.win[1]; h.hold = on ? h.hold + dt : 0; if (on !== h.on) { h.on = on; if (on) { play('rail', .5); buzz(12); note(t.good); } } if (h.hold > .45) turnOver(); }
}
function turnOver() { const h = S.turn; h.over = true; if (S.act === 'turn') S.act = 'spent'; if (h.t.hum) loop(h.t.hum); play(h.t.end || 'tight', .8); buzz(28); const v = h.t.var || 'th', a = sim[v], b = h.t.free ? a : Math.round(a / TAU) * TAU; tween(.35, k => { if (!h.t.key && S.turn === h) sim[v] = lerp(a, b, k); }).then(() => { if (S.turn !== h) return; dial.visible = false; S.turn = null; learn('turn'); h.done(); }); }

/* ---------- идёт само ----------
   Палец прижат к детали и стоит, зажат пробел или нажата кнопка-помощь: качаем, подводим метки, проворачиваем и заводим за игрока.
   Двигать самому можно по-прежнему, так быстрее */
const SPINS = { rock: 1, align: 1, turn: 1, spin: 1 }, spins = () => S.rock && !S.rock.over || S.align && !S.align.over || S.turn && !S.turn.over || S.mode === 'start' && !L.start.touch;
const spot = () => S.rock ? rockPx() : stage.px(local(S.align?.at || S.align?.hub || S.turn?.hub || V(...L.start.hub)));
const pressed = () => !!(S.auto || S.key || S.act in SPINS && stage.clock - S.still.t > .3), aimOf = t => (t.win[0] + t.win[1]) / 2;
function drive(dt) {
  const on = pressed(); S.go = on ? Math.min(1, (S.go || 0) + dt * 5) : 0; if (!on) return; const v = dt * S.go, step = (d, m) => Math.sign(d) * Math.min(Math.abs(d), m);
  if (S.rock) { if (!S.rock.over) { S.guide = null; S.rock.t0 = (S.rock.t0 || 0) + dt; rockBy((Math.floor(S.rock.t0 / .3) % 2 ? -1 : 1) * dt * 300); } }
  else if (S.align) { if (S.align.set) alignTurn(-step(sim[S.align.key], 1.15 * v)); }
  else if (S.turn) { const t = S.turn.t; S.guide = null; if (t.key) turnBy(step(aimOf(t) - sim[t.key], .42 * v) * TAU / t.pitch); else turnBy((t.dir || 1) * TAU * t.turns / clamp(t.turns * 1.5, 1.1, 3) * v); }
  else if (S.mode === 'start') { const s = L.start; if (s.touch ? !S.auto && !S.key : false) return; S.guide = null; if (!s.touch && !s.flick) return sim.kick(v * 8); if ((S.beat = (S.beat || 0) - dt) < 0) { S.beat = s.flick ? .9 : .6; if (s.flick) play('flip', 1); sim.kick(1); } }
}
// Точка нажатия — в середине детали; если там метка, то на свободном месте рядом
function freeSpot(A) {
  const marks = A.a.marks.map(([id, m]) => { const o = P[id].obj; return stage.px(o.localToWorld(V(...(m || o.userData.mark)))); }), room = v => { const q = stage.px(local(v)); return Math.min(...marks.map(m => Math.hypot(m.x - q.x, m.y - q.y))); };
  if (room(A.hub) > 40) return A.hub; const r = (A.a.guide || [0, 0, 1.1])[2] * .62; return [0, 1, 2, 3, 4, 5, 6, 7].map(i => onRing(A.hub, A.ax, i * TAU / 8, r)).reduce((a, b) => room(b) > room(a) ? b : a, A.hub);
}
// Что показать, пока палец не прижат: точку, куда нажать, и стрелку, куда крутится. Прижат — кольцо заполняется
function showSpin() {
  const on = spins(), wait = on && !pressed() && !(S.act in SPINS) && stage.settled, el = $('spot'), R = S.rock, A = S.align, H = S.turn;
  el.className = wait ? '' : 'off'; if (on) { const q = spot(); el.style.transform = `translate(${q.x}px,${q.y}px)`; }
  if (R) { R.p.ghost.visible = wait; R.p.gm.uniforms.k.value = .75 + Math.sin(stage.clock * 5) * .35; }
  if (!wait || L.start.flick && S.mode === 'start') way.visible = false;
  else if (!way.visible) {
    if (R) { if (twists(R.t)) { const hub = R.t.hub ? V(...R.t.hub) : R.p.home.clone().add(R.p.m), far = Math.max(...corners(R.p).map(c => { c.sub(hub); return c.addScaledVector(R.ax, -c.dot(R.ax)).length(); })); putWay(hub, R.ax, clamp(far * .82, 60 / stage.ppu, 120 / stage.ppu), 0); } }
    else if (A) { A.at = freeSpot(A); if (A.set) putWay(A.hub, A.ax, (A.a.guide || [0, 0, 1.1])[2], -Math.sign(sim[A.key])); }
    else if (H) putWay(H.t.key ? H.hub : V(...(H.t.dial || H.t.hub)), H.ax, H.t.key ? 62 / stage.ppu : H.t.r, H.t.key ? Math.sign(aimOf(H.t) - sim[H.t.key]) : H.t.dir || 1);
    else { const s = L.start; putWay(V(...s.dial), V(...(s.axis || [0, 0, 1])), s.dialR || s.r, s.dir || 1); }
  }
  wayUpdate();
  const ring = on && pressed() && (R || A || H?.t.key), r = $('ring'); if (ring) { const q = spot(), k = R ? R.k / R.n : A ? 1 - Math.abs(sim[A.key] / A.a.off) : 1 - Math.abs(aimOf(H.t) - sim[H.t.key]) / Math.max(.01, Math.abs(aimOf(H.t) - (H.v0 ??= sim[H.t.key]))); r.style.opacity = 1; r.style.transform = `translate(${q.x}px,${q.y}px)`; r.style.setProperty('--w', 7); r.lastElementChild.style.strokeDashoffset = 339.3 * (1 - clamp(k, 0, 1)); }
  else if (S.ring) r.style.opacity = 0; S.ring = !!ring;
}

/* ---------- кнопка-помощь: шаг не двигается — снизу появляется значок, он ставит деталь или доделывает начатое ---------- */
const job = () => S.holds || S.align || S.turn || S.rock || (S.mode === 'start' ? L.start : S.mode === 'build' && !S.busy ? S.drag?.auto ? S.job : P[next()] : null) || null;
const gain = () => S.holds ? S.holds.items.reduce((n, i) => n + i.prog, 0) : S.align ? S.align.set ? -Math.abs(sim[S.align.key]) : null : S.rock ? S.rock.k : S.turn ? S.turn.t.key ? -Math.abs(aimOf(S.turn.t) - sim[S.turn.t.key]) : S.turn.sum / (TAU * S.turn.t.turns) : S.mode === 'start' ? sim.progress() : placed();
function helpUpdate(dt) {
  const j = job(), el = $('help'); if (j !== S.job) { S.job = j; S.stuck = S.miss = 0; S.best = null; S.begun = S.offer = false; S.auto = null; }
  const g = j && gain(); if (g != null && (S.best == null || g > S.best + .004)) { if (S.best != null) { S.stuck = 0; if (!S.begun) { S.begun = true; const t = S.align?.a.tip || S.turn?.t.tip || (S.mode === 'start' ? L.start.tip : ''); if (t && sub === HOLD) { sub = t; if (!subT) drawSub(t); } } } S.best = g; }
  if (j) S.stuck += dt; if (j && (S.stuck > (S.helped ? 1 : S.mode === 'build' ? 12 : 6) || S.miss > 1)) { S.offer = true; if (S.mark && !S.mark.stuck) { S.mark.stuck = true; host.tell('stuck', E.id, { ...where(), action: S.mode, cause: S.miss > 1 ? 'misses' : 'time' }); } }
  const on = !!j && S.offer && !S.auto && !S.drag?.auto; if (on === el.hidden) { el.hidden = !on; if (on) el.dataset.at = S.mode === 'build' ? 'tray' : 'mid'; }
  if (!on || S.mode === 'build' || !stage.settled) return;
  // без лотка кнопка стоит посередине, а если под ней точка, на которую надо нажать, — отходит в сторону
  const w = $('ui').offsetWidth, x0 = (stage.w - w) / 2, y = el.offsetTop + 28, far = Math.min(w / 2 - 44, 196), X = { mid: x0 + w / 2, right: x0 + w / 2 + far, left: x0 + w / 2 - far }, pts = S.holds ? group().map(holdPx) : [spot()], free = at => pts.every(q => Math.hypot(q.x - X[at], q.y - y) > 76);
  if (!free(el.dataset.at)) el.dataset.at = Object.keys(X).find(free) || 'mid';
}
function help() {
  if (!S.job || S.auto || S.drag || S.busy) return; initAudio(); buzz(10); S.hint++; S.helped = true; S.guide = null; save();
  if (S.mode !== 'build') { S.auto = S.job; return; }
  const p = P[next()], cell = p && S.cells[cellOf(p.id)]; if (!cell) return; const q = cellPx(cellOf(p.id)); grab(cell, q.x, q.y, false); S.drag.auto = { t: 0, x: q.x, y: q.y };
}

/* ---------- пуск ---------- */
function readyToStart() {
  const s = L.start; S.mode = 'start'; S.showGoal = 0; sim.stop(); sim.ready = true; aim(s.view, undefined, s.r ? [{ c: V(...(s.dial || s.hub)), r: (s.dialR || s.r) * .7 }] : undefined); say(s.task, s.touch || s.flick ? s.tip : HOLD); if (!s.touch) putDial(s.dial, s.dialR || s.r, V(...(s.axis || [0, 0, 1]))); startGuide(); save();
}
function startGuide() { const s = L.start, h = V(...s.hub); S.guide = s.touch ? { hold: () => stage.px(local(V(...sim.aim()))) } : s.flick ? { a: () => bladePx(h, 2.5), b: () => bladePx(h, 3.6) } : { hold: spot }; }
const bladePx = (h, a) => stage.px(local(h.clone().add(V(Math.cos(a) * L.start.r * .75, Math.sin(a) * L.start.r * .75, 0))));
function spinTo(x, y, t) {
  const s = L.start, q = around(x, y, V(...s.hub), V(...(s.axis || [0, 0, 1]))), da = wrap(q.a - S.spin.a), dt = Math.max(.004, (t - S.spin.t) / 1000); S.spin.a = q.a; S.spin.t = t; if (Math.abs(da) > .02) S.guide = null;
  if (!s.flick) return sim.kick(s.oneway ? Math.max(0, da * s.dir) : Math.abs(da));
  // толчок винта: короткий резкий взмах, один на касание
  const f = S.spin; f.sum = (f.sum || 0) + da; f.v = lerp(f.v || 0, Math.abs(da) / dt, .4); sim.th += clamp(da, -.2, .2) * (f.done ? 0 : 1); if (!f.done && Math.abs(f.sum) > .42 && f.v > 2) { f.done = true; play('flip', 1); buzz(26); sim.kick(1); }
}
function started() {
  if (S.mode !== 'start') return; stepDone(); learn('start'); S.mode = 'won'; S.guide = S.spin = null; if (S.act === 'spin') S.act = 'spent'; dial.visible = false; play('bell', .6); buzz(60); say(...L.won); look(L.overview);
  const stars = 1 + (S.err <= 2) + (S.hint === 0), b = shelf.get('best'), best = !b || stars > b.stars || (stars === b.stars && S.time < b.time) ? { stars, time: S.time } : b; shelf.set('best', best); shelf.set('cur', null); purse.finish(E.id); host.tell('built', E.id);
  const run = S.run; wait(L.wonWait || 2.8).then(() => { if (S.mode === 'won' && run === S.run) toRun({ stars, time: S.time, err: S.err, hint: S.hint }); });
}
// Мотор работает, под ним шторка с ручками
function toRun(r) {
  S.mode = 'run'; const best = r || shelf.get('best') || { stars: 0, time: 0 };
  $('runName').textContent = r ? L.wonTitle || 'It runs!' : E.name; $('stars').innerHTML = [1, 2, 3].map(i => `<svg class="${i <= best.stars ? 'on' : ''}"><use href="#i-star"/></svg>`).join(''); $('stars').setAttribute('aria-label', `${best.stars} of 3 stars`);
  $('score').textContent = r ? `${clock(r.time)}, mistakes:\u00a0${r.err}, hints:\u00a0${r.hint}` : best.time ? `${W.done} ${clock(best.time)}` : '';
  const rows = E.controls.flatMap((c, i) => { const l = document.createElement('label'), n = document.createElement('input'); l.textContent = c.label; l.htmlFor = n.id = 'ctl' + i;
    if (c.act) { const b = document.createElement('button'); b.type = 'button'; b.className = 'act'; b.textContent = c.label; b.addEventListener('click', () => { buzz(8); c.act(sim); }); if (c.get) b.sync = () => { const t = c.get(sim); if (b.textContent !== t) b.textContent = t; }; return [b]; }
    if (c.set) { Object.assign(n, { type: 'range', min: c.min, max: c.max, step: c.step, value: c.value }); n.addEventListener('input', () => { c.set(sim, +n.value); fill(n); }); c.set(sim, c.value); fill(n); if (c.get) l.sync = () => { const x = `${c.get(sim)}`; if (n.value !== x) { n.value = x; fill(n); } }; return [l, n]; }
    l.className = 'act'; n.type = 'checkbox'; n.setAttribute('switch', ''); n.setAttribute('role', 'switch'); n.addEventListener('change', () => { if (c.flip) c.flip(sim, n.checked); else S.xrayGoal = n.checked ? 1 : 0; }); if (c.get) l.sync = () => { const v = !!c.get(sim); if (n.checked !== v) n.checked = v; }; l.append(n); return [l]; }), acts = rows.filter(e => e.className === 'act'), bar = document.createElement('div'); bar.className = 'line acts'; bar.append(...acts);
  $('controls').replaceChildren(...rows.filter(e => !acts.includes(e)), ...(acts.length ? [bar] : []));      // ползунки строками, действия и переключатели — одним рядом над главной кнопкой
  $('earn').textContent = purse.rate && E.rate ? `Earns ${plural(E.rate, 'coin', 'coins')} per minute, even when the game is closed` : E.note || ''; $('earn').hidden = !$('earn').textContent; tall = 0;
  const nx = CFG.engines[CFG.engines.indexOf(E) + 1]; after = CFG.open && r && nx && !purse.built.has(nx.id) ? nx.id : undefined; $('home').textContent = after ? `Next: ${nx.name}` : 'All Models';      // только что собрали — зовём к следующей
  $('home').hidden = CFG.engines.length < 2; sim.enter?.(); readout(true); screen('run'); look(L.play || L.overview); reserve(); panel.show();
}
let after;      // куда ведёт кнопка под моделью
// Место под строкой-подсказкой только растёт: иначе панель дышит и модель уезжает из-под пальца
let tall = 0;
function reserve() { const e = $('earn'); e.style.minHeight = 0; tall = Math.max(tall, e.offsetHeight); e.style.minHeight = `${tall}px`; }
// Показания вещи и строка-подсказка под ними; меняются только вместе с содержимым
let shown = '';
function readout(now) {
  const r = $('read'), v = sim.read?.(), t = sim.lesson?.(), k = JSON.stringify([v, t]); if (!now && k === shown) return; shown = k; if (r) { r.hidden = !v; if (v) r.replaceChildren(...v.map(([n, x]) => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = n; b.textContent = x; d.append(a, b); return d; })); }
  if (t != null) { $('earn').textContent = t; $('earn').hidden = !t; reserve(); }
}
const fill = i => i.style.setProperty('--p', `calc(${(i.value - i.min) / (i.max - i.min)} * (100% - 38px) + 19px)`);

/* ---------- подсказка ---------- */
function spotGuide() { S.guide = { hold: spot }; }
function hint(byPlayer) {
  if (S.mode === 'run') return sim.teach?.();
  S.idle = 0; if (byPlayer) look(S.view, false, S.focus); else if (!S.told && stage.mine && S.view.az != null && stage.away(S.view) > .75) S.told = true, note(S.mouse ? 'Double-click to turn it back' : 'Double-tap to turn it back');      // сама игра вещь не крутит, только напоминает как
  if (S.mode === 'build' && !S.drag) { const p = P[next()]; if (!p) return; if (byPlayer) { if (P[L.order[0]].placed) { S.hint++; save(); } look(p.def.view, false, p); } guideTo(p, true); }
  else if (S.mode === 'holds') S.guide = { hold: () => holdPx(group()[0]) }; else if (S.mode in { align: 1, rock: 1, turn: 1 }) spotGuide(); else if (S.mode === 'start') startGuide();
}
function guideUpdate() {
  const g = S.guide, el = $('finger'); if (!g || S.mode === 'title' || !stage.settled) { el.style.opacity = 0; return; }
  if (g.until < stage.clock) { g.p.ghost.visible = false; S.guide = null; return; }
  const k = performance.now() % 2000 / 2000; let q, o = 1, s = 1;
  if (g.hold) { q = g.hold(); s = k < .2 ? 1.3 - k * 2 : k > .8 ? .9 + (k - .8) * 2 : .9; }
  else { const a = g.a(), b = g.b(), u = EZ.io(clamp((k - .12) / .6, 0, 1)); q = { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) }; o = k < .1 ? k * 10 : k > .85 ? (1 - k) / .15 : 1; if (g.p && !g.p.placed) { g.p.ghost.visible = true; g.p.gm.uniforms.k.value = .55 + .5 * u; } }
  el.style.opacity = o; el.style.transform = `translate(${q.x}px,${q.y}px) scale(${s})`;
}

/* ---------- запуск, разборка, сохранение ---------- */
function save() { if (['title', 'intro', 'won', 'run'].includes(S.mode)) return; shelf.set('cur', { done: L.order.filter(i => P[i].placed && S.work !== P[i]), time: S.time, err: S.err, hint: S.hint }); }
function complete() { pit(false); for (const p of Object.values(P)) { seat(p); p.wires.forEach(w => { w.visible = true; w.geometry.setDrawRange(0, Infinity); }); (p.def.bolts || []).forEach(b => addBolt(p, b, true)); } }
const unbolt = p => { p.bolts.forEach(b => b.removeFromParent()); p.bolts = []; };
function strip(p) { p.placed = false; unbolt(p); p.obj.removeFromParent(); p.obj.quaternion.identity(); p.ghost.visible = false; if (p.pits) p.pits.visible = true; }
function whole(on) {       // собранный мотор: работает или стоит
  S.run++; tweens.clear(); clearHand();      // всё, что начато до выхода, дальше не идёт
  holdStop(); hush(); S.showGoal = 0; S.tray = -1; S.busy = 0; S.holds = S.align = S.turn = S.rock = S.guide = S.drag = S.work = null; $('marks').replaceChildren(); dial.visible = way.visible = false; S.xrayGoal = 0; S.key = false;
  for (const p of Object.values(P)) strip(p); sim.reset(); complete(); if (on) sim.run();
}
const time = m => m < 60 ? `${m}\u00a0min` : `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${m % 60}\u00a0min` : ''}`;
function toTitle(id) {
  if (S.mode && S.mode !== 'title') { if (E) gaveUp('left'); host.tell('left', E.id); } S.mode = 'title'; use(id || E?.id || CFG.engines[0].id); whole(purse.built.has(E.id)); store.set({ pick: E.id }); drawTitle(); screen('title'); centre(); look(L.title || L.overview, true);
}
const partway = () => { const n = shelf.get('cur')?.done?.length || 0; return n > 0 && (n < COUNT || !purse.built.has(E.id)); };      // сборка начата и не закончена
// Одна строка под названием говорит, что с мотором и чего ждать
function drawTitle() {
  const own = purse.own.has(E.id), built = purse.built.has(E.id), n = shelf.get('cur')?.done?.length || 0, nx = purse.next, go = $('play'), alt = $('fresh'), need = before(E), half = own && !need && partway();      // half — сборка начата: справа синяя «Продолжить», слева серая вторая кнопка
  const text = need ? `${plural(COUNT, 'part', 'parts')}. ${E.about}` : half ? `${n} of ${COUNT} parts in place` : built ? purse.ready ? `Enough coins for the ${nx.name}` : nx && E.rate ? `Earns ${plural(E.rate, 'coin', 'coins')} per minute` : L.idle || (purse.built.size < CFG.engines.length ? 'Built and running' : 'All engines are built')
    : own ? `${plural(COUNT, 'part', 'parts')}. ${E.about}`
    : E !== nx ? `Build the ${nx.name} first` : purse.ready ? `${plural(COUNT, 'part', 'parts')}. ${E.about}` : purse.rate ? `Enough coins in ${time(purse.wait)}` : `The ${CFG.engines[0].name} will earn the coins for it`;
  if (S.mode === 'title') { $('name').textContent = E.name; drawSub(text); }
  go.replaceChildren(half ? 'Continue' : built ? W.go : own ? 'Assemble' : `Assemble for ${E.price}`); if (!own) go.insertAdjacentHTML('beforeend', '<svg><use href="#i-coin"/></svg>');
  if (need) { go.textContent = `Build the ${need.name.length > 18 ? need.short : need.name} to unlock`; go.insertAdjacentHTML('afterbegin', '<svg><use href="#i-lock"/></svg>'); }
  go.classList.toggle('shut', !!need); go.disabled = !own && !(E === nx && purse.ready); alt.hidden = !half; alt.textContent = built ? W.go : 'Start Over';
  $('c').classList.toggle('pale', !own || !!need);
  for (const b of $('bays').children) { const e = CFG.engines.find(x => x.id === b.dataset.id), has = purse.own.has(e.id), done = purse.built.has(e.id); b.setAttribute('aria-pressed', e === E); const lack = before(e); b.setAttribute('aria-label', lack ? `${e.name}, locked. Build the ${lack.name} to unlock` : e.name); b.classList.toggle('locked', !has || !!lack); b.classList.toggle('ripe', !has && e === nx && purse.ready); b.lastElementChild.innerHTML = CFG.open ? e.short || e.name : has ? done ? 'Running' : 'Assemble' : `<svg><use href="#i-coin"/></svg>${e.price}`; }
  drawCoins();
}
var near0;
// Выбранная карточка — в середину полки. Только когда полка уже на экране: скрытая не прокручивается
function centre(again) { if (!CFG.open || !E || near0 === E.id && !again) return; if (again) near0 = null; const box = $('bays'), b = box.querySelector('[aria-pressed=true]'); if (b) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, top: b.offsetTop - (box.clientHeight - b.offsetHeight) / 2, behavior: calm || !near0 ? 'auto' : 'smooth' }); near0 = E.id; }
function drawCoins() { const el = $('coins'), on = !!purse.next && (purse.built.size > 0 || purse.coins >= 1); el.hidden = !on; if (on) $('coinsN').textContent = `${Math.floor(purse.coins)} of ${purse.price}`; el.setAttribute('aria-label', on ? `Coins: ${$('coinsN').textContent}` : ''); }
async function begin(resume) {
  if (S.mode === 'intro' || before(E)) return; initAudio(); if (!purse.own.has(E.id)) { if (!purse.buy()) return; play('coin', .9); $('c').classList.remove('pale'); }
  gaveUp('restarted'); host.tell('started', E.id); if (S.mode !== 'title' && S.mode !== 'run') whole(true); hush(); S.mode = 'intro'; S.run++; S.fast = S.told = false; S.mark = null; S.xrayGoal = 0; const run = S.run, first = E.sounds;
  const cur = resume ? shelf.get('cur') : null, keep = new Set(cur?.done || []); for (let n = -1; n !== keep.size;) { n = keep.size; for (const i of keep) if (!L.parts[i]?.needs.every(k => keep.has(k))) keep.delete(i); }      // порядок сборки мог поменяться с прошлого раза
  if (!resume) shelf.set('cur', null);
  const w0 = sim.w, t0 = sim.th; sim.stop(); screen('build'); say(W.look, plural(COUNT, 'part', 'parts')); look(L.overview); drawCoins();
  const stop = Math.ceil((t0 + w0 * .3) / (TAU * 2)) * TAU * 2; sim.w = 0; if (w0) await tween(.75, k => { sim.th = lerp(t0, stop, k); }, EZ.out); else await wait(.4); if (run !== S.run) return; sim.reset(); L.unpack?.(sim, P, keep.size);
  const order = L.order.filter(i => !keep.has(i)).reverse(), gap = Math.min(.06, 1.3 / order.length);
  await Promise.all(order.map((id, i) => { const p = P[id]; p.placed = false; p.wires.forEach(x => { x.visible = false; }); const d = p.ins.clone().setLength(Math.min(3.6, L.overview.r * .7)); if (i % 3 === 0) wait(i * gap).then(() => play(p.def.take || W.take, .35, .9 + i * .02)); const from = p.obj.position.clone(); return tween(.55, k => { p.obj.position.copy(from).addScaledVector(d, EZ.out(k)); p.obj.scale.setScalar(Math.max(.001, 1 - EZ.in(k))); }, EZ.line, i * gap).then(() => strip(p)); }));
  if (run !== S.run) return; for (const p of Object.values(P)) if (p.placed && p.def.late && !mates(p).every(i => P[i].placed)) unbolt(p);
  Object.assign(S, { time: cur?.time || 0, err: cur?.err || 0, hint: cur?.hint || 0, service: 0, tray: -1, idle: 0, slips: 0 }); mark(); advance();
}
async function autoPlace(id) {   // без жестов: VoiceOver и клавиатура
  const cell = S.cells[cellOf(id)]; if (S.mode !== 'build' || S.busy || S.drag || !cell) return; if (!ready(id)) return refuse(cell);
  const p = P[id]; aim(p.def.view, p, p, true); engine.add(p.obj); takeOut(cell); install(p, 0);
}

/* ---------- палец ---------- */
const reach = () => Math.max(S.holds.reach || 58, Math.min(stage.w, stage.h) * .07);
const root = $('app'), ptr = new Map(), many = new Map(); S.mouse = matchMedia('(hover:hover) and (pointer:fine)').matches; let gap = 0, lastTap = { t: 0, x: 0, y: 0 };
const cellAt = (x, y) => S.show > .8 && S.mode === 'build' && (dock.col ? x > dock.x - 14 && y > dock.y && y < dock.y + dock.h : y > dock.y - 14 && x > dock.x && x < dock.x + dock.w) ? S.cells[Math.floor((dock.col ? (y - dock.y) / dock.h : (x - dock.x) / dock.w) * S.cells.length)] : null;
const near = (x, y, hub, r) => { const q = stage.px(local(hub)); return Math.hypot(q.x - x, q.y - y) < Math.max(78, r * stage.ppu); };
root.addEventListener('pointerdown', e => {
  if (e.target.closest('.ui')) return; initAudio(); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); try { root.setPointerCapture(e.pointerId); } catch {}
  const x = e.clientX, y = e.clientY; S.mouse = e.pointerType === 'mouse';
  if (S.drag) return;                                                        // второй палец крутит двигатель, пока первый держит деталь
  if (S.mode === 'run' && (many.size || S.act === 'play' && S.play?.many)) { const g = sim.touch?.(x, y, palm); if (g) many.set(e.pointerId, g); return; }      // инструмент: каждый палец играет сам по себе, аккордом
  if (ptr.size === 2 && S.act === 'play' && S.play?.tap) { S.play.up(false); S.play = null; for (const k of ptr.keys()) if (k !== e.pointerId) ptr.delete(k); }      // печать двумя пальцами: вторая клавиша — это клавиша, а не щипок
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; gap = Math.hypot(a.x - b.x, a.y - b.y); if (S.act === 'hold') holdStop(); S.play?.up(true); S.play = S.spin = S.press = null; S.act = 'pinch'; return; } if (ptr.size > 1) return;
  Object.assign(S, { act: 'orbit', id: e.pointerId, x0: x, y0: y, t0: e.timeStamp, moved: false, flat: false, still: { t: stage.clock, x, y } }); stage.halt();
  const cell = cellAt(x, y);
  if (S.mode === 'intro') S.fast = true;
  else if (cell && !S.busy) { S.act = 'part'; S.press = { cell, touch: e.pointerType !== 'mouse' }; buzz(5); }
  else if (S.mode === 'holds' && S.holds) { const i = closest(group(), x, y, reach()); if (i) { S.act = 'hold'; S.last = null; holdStart(i); } }
  else if (S.mode === 'align' && S.align) { const A = S.align; if (near(x, y, A.hub, A.a.reach || 2.1)) { S.act = 'align'; edgeOn(A.ax); A.last = around(x, y, A.hub, A.ax).a; } }
  else if (S.mode === 'rock' && S.rock) { const q = rockPx(); if (Math.hypot(q.x - x, q.y - y) < Math.max(150, Math.min(stage.w, stage.h) * .2)) { S.act = 'rock'; S.rock.x = x; S.rock.y = y; } }
  else if (S.mode === 'turn' && S.turn) { const h = S.turn; if (near(x, y, h.hub, h.reach)) { S.act = 'turn'; edgeOn(h.ax); h.last = around(x, y, h.hub, h.ax).a; } }
  else if (sim.touch && (S.mode === 'run' || S.mode === 'start' && L.start.touch)) { const g = sim.touch(x, y, palm); if (g) { S.act = g.orbit ? 'orbit' : 'play'; S.play = g; } }
  else if (S.mode === 'start' && !L.start.touch) { const s = L.start, h = V(...s.hub); if (near(x, y, h, s.r * 1.15)) { S.act = 'spin'; edgeOn(V(...(s.axis || [0, 0, 1]))); S.spin = { a: around(x, y, h, V(...(s.axis || [0, 0, 1]))).a, t: e.timeStamp }; } }
});
root.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (e.pointerType === 'mouse') root.style.cursor = S.drag || S.press ? 'grabbing' : p || e.target.closest('.ui') ? '' : cellAt(e.clientX, e.clientY) ? 'grab' : S.mode === 'holds' && S.holds && closest(group(), e.clientX, e.clientY, reach()) ? 'pointer' : '';
  if (!p) return; const x = e.clientX, y = e.clientY, dx = x - p.x, dy = y - p.y, dt = clamp((e.timeStamp - p.t) / 1000, .004, .05); Object.assign(p, { x, y, t: e.timeStamp }); if (many.has(e.pointerId)) return many.get(e.pointerId).move(x, y, true);
  if (S.act === 'pinch') { if (ptr.size < 2) return; const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); stage.zoomBy(gap / Math.max(1, d)); gap = d; stage.orbit(dx / 2, dy / 2, dt); return; }
  if (e.pointerId !== S.id) { if (S.drag) stage.orbit(dx, dy, dt); return; }
  const far = Math.hypot(x - S.x0, y - S.y0); S.moved ||= far > 8; if (Math.hypot(x - S.still.x, y - S.still.y) > 6) S.still = { t: stage.clock, x, y };
  if (S.drag) { if (!S.drag.auto) { S.drag.x = x; S.drag.y = y; } }
  else if (S.act === 'part' && S.press) { if (far > 9) { const { cell, touch } = S.press; S.press = null; if (ready(cell.id)) grab(cell, x, y, touch); else { refuse(cell); S.act = 'spent'; } } }
  else if (S.act === 'orbit') { if (S.moved) { stage.orbit(dx, dy, dt); S.turned = stage.clock; } }
  else if (S.act === 'hold') {     // палец ходит по кругу — ключ крутится быстрее
    const i = S.holds?.act || S.holds?.next; if (!i) return; const q = holdPx(i), r = Math.hypot(x - q.x, y - q.y), a = Math.atan2(y - q.y, x - q.x); if (r > 15 && S.last?.i === i) S.twirl += Math.min(.8, Math.abs(wrap(a - S.last.a))); S.last = r > 15 ? { i, a } : null;
  }
  else if (S.act === 'rock' && S.rock) { rockBy(rockMove(x - S.rock.x, y - S.rock.y)); if (S.rock) { S.rock.x = x; S.rock.y = y; } }
  else if (S.act === 'align' && S.align) { const A = S.align, a = around(x, y, A.hub, A.ax).a; alignTurn(wrap(a - A.last)); A.last = a; }
  else if (S.act === 'turn' && S.turn) { const h = S.turn, a = around(x, y, h.hub, h.ax); if (a.r > 12) { turnBy(clamp(wrap(a.a - h.last), -.7, .7)); h.last = a.a; } }
  else if (S.act === 'spin' && S.spin) spinTo(x, y, e.timeStamp);
  else if (S.act === 'play') S.play?.move(x, y, S.moved);
});
function up(e) {
  if (!ptr.delete(e.pointerId)) return; initAudio(); if (many.has(e.pointerId)) { const g = many.get(e.pointerId); many.delete(e.pointerId); return g.up(false); } stage.letGo(); if (S.act === 'pinch') { if (!ptr.size) S.act = null; return; } if (e.pointerId !== S.id) return;
  const cell = S.press?.cell; S.press = null; if (S.drag && !S.drag.auto) { dragUpdate(1 / 60); drop(); } if (S.act === 'hold') holdStop(); if (S.play) { S.play.up(S.moved || e.type !== 'pointerup'); S.play = null; }
  if (cell && e.type === 'pointerup') { cell.hop = 1; const p = P[cell.id]; play(p.def.take || (p.def.heavy ? W.heavy : W.take), .4); note(p.def.name); if (ready(cell.id)) { aim(p.def.view, p, p, true); pulse(p); } }
  else if (S.act === 'orbit' && !S.moved) { if (e.timeStamp - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40) { look(S.view, false, S.focus); lastTap.t = 0; } else lastTap = { t: e.timeStamp, x: e.clientX, y: e.clientY }; }
  else if (S.act === 'orbit') S.calmAt = stage.clock + .8;
  S.spin = null; S.act = null;
}
root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
root.addEventListener('wheel', e => { if (e.target.closest('.ui')) return; e.preventDefault(); stage.zoomBy(Math.exp(e.deltaY * .001)); }, { passive: false });
for (const t of ['contextmenu', 'gesturestart', 'dblclick']) root.addEventListener(t, e => e.preventDefault());
root.addEventListener('touchmove', e => { if (!e.target.closest('input,.strip,.long .scroll')) e.preventDefault(); }, { passive: false });

addEventListener('keydown', e => {
  if (e.target.closest?.('button,input,dialog')) return; const k = e.key;
  if (S.mode === 'run' && sim.key && !e.metaKey && !e.ctrlKey && !e.altKey && sim.key(k, true, e.repeat)) { e.preventDefault(); initAudio(); return; }      // вещь сама слушает клавиатуру компьютера
  if (k === ' ' || k === 'Enter') { e.preventDefault(); S.key = true; if (S.mode === 'holds' && S.holds && !S.holds.act && !S.holds.next) holdStart(group()[0]); }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (d) { e.preventDefault(); if (S.mode === 'align' && d[0]) alignTurn(-d[0] * .06); else if (S.mode === 'rock' && d[0]) rockBy(d[0] * 40); else if (S.mode === 'turn' && d[0]) turnBy(-d[0] * .3); else { stage.orbit(d[0] * 22, d[1] * 22); stage.letGo(); } }
});
addEventListener('keyup', e => { if (S.mode === 'run') sim.key?.(e.key, false); if (e.key === ' ' || e.key === 'Enter') { S.key = false; if (S.holds && S.act !== 'hold') holdStop(); } });
addEventListener('resize', () => { layout(); if (S.mode === 'title') centre(true); if (S.mode === 'run') { tall = 0; reserve(); panel.fit(); } });

/* ---------- кнопки ---------- */
const panel = sheet($('sheet'), () => layout()), on = (id, f) => $(id).addEventListener('click', f); menu($('more'), $('menu'));
on('play', () => { const need = before(E); if (need) { initAudio(); play('rail', .5); toTitle(need.id); } else if (purse.built.has(E.id) && !partway()) { initAudio(); toRun(); } else begin(partway()); });
on('fresh', async () => { if (purse.built.has(E.id)) { initAudio(); toRun(); } else if (await confirm('Start over?', W.apart, 'Start Over')) begin(false); }); on('hint', () => hint(true)); on('help', help); on('garage', () => leave()); on('home', () => leave(after));
function leave(id) { save(); initAudio(); toTitle(id); }
on('restart', async () => { if (await confirm('Start over?', W.apart, 'Start Over')) begin(false); });
// отпускаем кнопку после мыши и пальца: иначе пробел, которым крутят винты, переключал бы звук
for (const i of ['sound', 'soundRow']) on(i, e => { if (e.detail) e.currentTarget.blur(); initAudio(); setMuted(!isMuted()); store.set({ mute: isMuted() }); drawSound(); });
for (const i of ['tone', 'toneRow']) on(i, e => { if (e.detail) e.currentTarget.blur(); store.set({ dark: !stage.dark }); setTone(); });
// одно и то же действие — кнопкой вверху и строкой в «Ещё»
const both = (id, icon, words) => { for (const b of [$(id), $(id + 'Row')]) b.querySelector('use').setAttribute('href', icon); $(id).title = words; $(id).setAttribute('aria-label', words); $(id + 'Row').querySelector('span').textContent = words; };
// светлый или тёмный фон: выбор игрока помнится
function setTone() {
  const dark = stage.dark = !!store.get().dark, root = document.documentElement; if (dark) root.dataset.theme = 'dark'; else delete root.dataset.theme; stage.tone(dark);
  document.querySelector('meta[name=theme-color]').content = dark ? '#000000' : '#fdfdfe'; document.querySelector('meta[name=color-scheme]').content = dark ? 'only dark' : 'only light';
  both('tone', dark ? '#i-sun' : '#i-moon', dark ? 'Light Background' : 'Dark Background');
}
function drawSound() { both('sound', isMuted() ? '#i-mute' : '#i-sound', isMuted() ? 'Turn Sound On' : 'Turn Sound Off'); }
if (CFG.open) $('bays').classList.add('strip'); $('bays').addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) $('bays').scrollLeft += e.deltaY; }, { passive: true });
$('bays').style.setProperty('--rows', Math.ceil(CFG.engines.length / 3)); if (CFG.engines.length > 1) $('bays').replaceChildren(...CFG.engines.map(e => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = e.id; b.setAttribute('aria-label', e.name); b.innerHTML = `<img src="img/${e.id}.webp" alt="" draggable="false"><svg class="key"><use href="#i-lock"/></svg><span></span>`; b.addEventListener('click', () => { initAudio(); if (e !== E) { play('rail', .5); toTitle(e.id); } }); return b; }));
// Для проверки: долгое нажатие на монеты добавляет недостающее
{ let t; const c = $('coins'); c.addEventListener('pointerdown', () => { t = setTimeout(() => { if (!purse.next) return; purse.coins = purse.price; purse.save(); play('coin', .9); buzz(30); drawTitle(); }, 3000); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) c.addEventListener(n, () => clearTimeout(t)); }

/* ---------- кадр ---------- */
let last = performance.now(), second = 0;
function tick(dt) {
  if (S.mode === 'intro' && S.fast) dt *= 3;
  for (const t of [...tweens]) { if (!tweens.has(t)) continue; t.t += dt; if (t.t < 0) continue; const k = Math.min(1, t.t / t.d); t.f(t.e(k)); if (k >= 1) { tweens.delete(t); t.r(); } }
  if (['build', 'holds', 'align', 'turn', 'start'].includes(S.mode)) S.time += dt;
  if (['build', 'holds', 'align', 'turn'].includes(S.mode) && !S.guide && !S.act && !S.busy) { S.idle += dt; if (S.idle > (S.mode === 'build' ? 5 : 12)) hint(false); }
  if (S.calmAt && stage.clock > S.calmAt && !S.act) settle();
  if (subT && stage.clock > subT) { subT = 0; drawSub(sub); }
  if ((second += dt) > 1) { second = 0; if (purse.tick() > 0) { purse.save(); drawCoins(); $('coins').classList.remove('hop'); void $('coins').offsetWidth; $('coins').classList.add('hop'); } if (S.mode === 'title' && purse.next) drawTitle(); }
  stage.bare = S.mode === 'build' && (S.alone || !L.order.some(i => P[i].placed)); stage.body = S.view?.body || E.body;      // висеть ещё нечему — и тени нет
  stage.still = !!E.still && (S.mode === 'start' || S.mode === 'run');      // на чём печатают, то не парит
  S.show += (S.showGoal - S.show) * (1 - Math.exp(-dt * 10)); stage.hand.position.y = (S.show - 1) * 2.2;
  if (S.mode !== 'intro') sim.step(dt); sim.pose(dt);
  if (S.mode === 'title' && !calm && S.act !== 'orbit' && !(stage.clock - S.turned < 3)) { if (stage.auto) stage.goal.az += dt * .16; else { stage.goal.az = stage.view.az; stage.goal.el = .35; stage.auto = true; } }
  stage.update(dt); handUpdate(dt); dragUpdate(dt); holdsUpdate(dt); alignUpdate(); rockUpdate(dt); turnUpdate(dt); drive(dt); helpUpdate(dt); showSpin(); guideUpdate(); outline(dt);
  for (const s of smoke) if (s.visible) { const u = s.userData; u.t += dt; const k = u.t / u.life; if (k >= 1) { s.visible = false; continue; } s.position.addScaledVector(u.v, dt); u.v.multiplyScalar(1 - dt * 1.3); s.scale.setScalar(u.size * (.35 + k * 1.7)); s.material.opacity = .42 * (1 - k); }
  if (E.xray && (S.xray !== S.xrayGoal || S.xray)) { S.xray = clamp(S.xray + (S.xrayGoal ? dt : -dt) * 2.5, 0, 1); for (const n of [].concat(E.xray)) { const m = EM[n], clear = S.xray > 0; if (m.transparent !== clear) { m.transparent = clear; m.needsUpdate = true; } m.opacity = 1 - S.xray * .8; m.depthWrite = S.xray < .5; } }
  glow.material.opacity = (sim.flash || 0) * (E.glowAlways ? 1 : S.xray); M.mark.emissiveIntensity = S.mode === 'align' ? .9 + Math.sin(stage.clock * 7) * .1 : .4;
  if (S.mode === 'run') { if (sim.read || sim.lesson) readout(); for (const l of $('controls').querySelectorAll('.act,label')) l.sync?.(); }
  if (S.mode === 'start' && dial.visible) { dialTo(sim.progress()); if (L.start.more && sim.fires && sub === L.start.tip) say(L.start.task, L.start.more); }
}
function frameLoop(now) { if (window.__manual) return; const dt = Math.min(.05, (now - last) / 1000); last = now; if (!S.halt) { tick(dt); stage.render(S.show); } requestAnimationFrame(frameLoop); }

/* ---------- старт ---------- */
setMuted(!!store.get().mute); drawSound(); setTone(); const got = purse.tick(); purse.save();
{ const ids = CFG.engines.map(e => e.id), pick = store.get().pick; toTitle(purse.ready ? purse.next.id : ids.includes(pick) && !before(CFG.engines[ids.indexOf(pick)]) ? pick : CFG.engines.find(e => !purse.built.has(e.id) && !before(e))?.id || ids[0]); if (got > 0) note(`While you were away: ${plural(got, 'coin', 'coins')}`); }
host.watch({ pause: on => { S.halt = on; hold(on); }, sound: on => quiet(!on) });
stage.update(0); document.fonts?.ready.then(layout); requestAnimationFrame(frameLoop);
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ go: ['build', 'holds', 'align', 'turn', 'start'].includes(S.mode) })); hot?.ready?.(d => { if (d?.go && shelf.get('cur')) begin(true); });
window.game = { render: () => stage.render(S.show), win: started, next, S, E, P, sim, engine, stage, dock, purse, heard, slotPx, cellPx, cellOf, holdPx, group, spot, corners, around, palm, fingerFor, open, look, LEVEL: L, tick, lite, local, toTitle, V, drawTitle };   // для отладки и автотестов
