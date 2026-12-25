// Куда штифт, ось или винт входит в глухую стенку: у приёмной детали нет отверстия.
// Ловим длинные рёбра одной детали, которые протыкают поверхность другой почти под прямым углом, и устья винтов без углубления
import * as T from '/vendor/three.js';
import { solid } from '/__audit/audit.js';
const g = window.game, E = g.E, P = g.P, L = E.level, eng = g.stage.engine, V = (x, y, z) => new T.Vector3(x, y, z), f = x => +x.toFixed(2), F = v => v.toArray().map(f);
const ray = new T.Ray();
function pierce(a, b, tol) {      // рёбра a сквозь поверхность b
  const box = a.box.clone().intersect(b.box); if (box.isEmpty()) return null; box.expandByScalar(.02);
  const p = a.G.attributes.position, A = V(), B = V(), d = V(), seg = new T.Box3(), seen = new Set(), out = [];
  for (let i = 0; i < p.count; i += 3) for (let k = 0; k < 3; k++) {
    A.fromBufferAttribute(p, i + k); B.fromBufferAttribute(p, i + (k + 1) % 3); const l = A.distanceTo(B); if (l < tol * 2) continue; seg.makeEmpty().expandByPoint(A).expandByPoint(B); if (!seg.intersectsBox(box)) continue;
    const key = [A, B].map(q => q.toArray().map(x => x.toFixed(3)).join()).sort().join('|'); if (seen.has(key)) continue; seen.add(key);
    d.copy(B).sub(A).divideScalar(l); ray.origin.copy(A); ray.direction.copy(d); const hits = b.bvh.raycast(ray, T.DoubleSide).filter(h => h.distance > tol && h.distance < l - tol && Math.abs(h.face.normal.dot(d)) > .8); if (hits.length) out.push([hits.length, hits[0].point.clone(), Math.min(hits[0].distance, l - hits[0].distance)]);
  }
  if (out.length < 4) return null; const near = out.map(o => o[1]).filter(q => q.distanceTo(out[0][1]) < .4), box2 = new T.Box3().setFromPoints(near), s = box2.getSize(V()); return { n: out.length, at: box2.getCenter(V()), size: f(Math.max(s.x, s.y, s.z)), deep: f(Math.max(...out.map(o => o[2]))) };
}
export function holes(tol = .045) {
  const out = { id: E.id, pins: [], screws: [] }, done = [], sim = g.sim; sim.stop?.(); sim.reset?.(); L.unpack?.(sim, P, 0);
  for (const p of Object.values(P)) { p.obj.removeFromParent(); p.placed = false; p.loose = 0; p.bolts?.forEach(b => b.removeFromParent()); } eng.updateMatrixWorld(true);
  for (const id of L.order) {
    const p = P[id], D = p.def, o = p.obj; eng.add(o); o.scale.setScalar(1); D.fit?.(o); o.position.copy(p.home); o.quaternion.copy(p.q); D.pre?.(sim, async (d, fn) => fn(1)); D.fitted?.(o); D.press?.move?.(o, D.press.points.map(() => 1), sim);
    const s = solid(o, eng, p.wires); p.placed = true; if (!s) continue;
    for (const [k, st] of done) { const a = pierce(s, st, tol), b = pierce(st, s, tol); if (a) out.pins.push([id, 'протыкает', k, a.n, 'пятно ' + a.size, 'глубина ' + a.deep, F(a.at), { on: k, by: id, d: F(p.ins.clone().normalize()), r: a.size }]); if (b) out.pins.push([k, 'протыкает надетую', id, b.n, 'пятно ' + b.size, 'глубина ' + b.deep, F(b.at), { on: id, by: k, d: F(p.ins.clone().normalize().negate()), r: b.size }]); }
    done.push([id, s]);
    (D.bolts || []).forEach((b, i) => { const d = V(...b.d).normalize(), at = V(...b.p), sc = b.s || 1; ray.origin.copy(at).addScaledVector(d, .6 * sc); ray.direction.copy(d).negate(); let y = 9; for (const [, st] of done) for (const h of st.bvh.raycast(ray, T.FrontSide)) y = Math.min(y, h.distance - .6 * sc); if (y < .1 * sc) out.screws.push([id, 'винт ' + i, 'дно на ' + f(y), 'длина ' + f((b.len || .52) * sc), { with: done.map(x => x[0]), at: F(at), d: F(d), r: .5 * sc }]); });
  }
  return out;
}

// показать одно место: приёмная деталь одна, взгляд оттуда, откуда входит вторая, чуть сбоку
export function show(at, o) {
  for (const p of Object.values(P)) { p.obj.visible = o.with ? o.with.includes(p.id) : p.id === o.on; p.ghost.visible = false; } const [x, y, z] = o.d, R = 180 / Math.PI; let el = Math.asin(Math.max(-1, Math.min(1, y))) * R, az = Math.hypot(x, z) < .05 ? 20 : -Math.atan2(x, z) * R; el += el > 60 ? -22 : 18; az += 16;
  g.stage.auto = true; g.stage.look({ az, el, r: Math.max(.35, o.r * 1.6), t: at, h: 1 }, true); g.stage.pad.top = g.stage.pad.bottom = g.stage.pad.left = g.stage.pad.right = 0; g.stage.off = g.stage.offX = 0; g.stage.update(0); g.stage.render(0);
}

// Где под винтами и осями гладкая стенка: игра рисует там отверстие (js/pits.js). Пары «ось → деталь» выбраны глазами по снимкам
const X = [1, 0, 0], X_ = [-1, 0, 0], Y = [0, 1, 0], Y_ = [0, -1, 0], Z = [0, 0, 1], Z_ = [0, 0, -1], PINS = { nixie: [['switch.base', Z]], camera: [['plate.big', X], ['plate.big', X_], ['plate.mid', X], ['plate.mid', X_]], red: [['plug.head', X]], stirling: [['displacer.link', X], ['crank.beamrod', Z], ['cpost.holder', Y_, .26], ['post.housing', Y_, .27]], musicbox: [['arbor.box', X_]], watch: [['seconds.trainbr', Z], ['revA.autobr', Z], ['revB.autobr', Z], ['redu.autobr', Z]], v8: [['pump.fan', Z_]] };
// патрубки, на которые труба надевается: точка и ось в осях самой детали
const PORTS = { stirling: [['maincyl', [11.6 * .09, 1.4, 0], Y, .2]], red: [['head', [.27, 1.8, 0], Y, .2], ['head', [.27, -.5, 1.8], Z, .2]], radial: [1, 2, 3, 4, 5].map(i => ['head' + i, [-1.95, 5.55, -.45], X_, .19]) };
const HAVE = ['lock.case', 'wankel.intake', 'scope.zoom'];      // здесь отверстие уже вырезано или нарисовано
export function pits(tol = .045) {
  const out = [], done = [], sim = g.sim, r3 = x => +x.toFixed(3), pins = PINS[E.id] || [], ports = PORTS[E.id] || []; sim.stop?.(); sim.reset?.(); L.unpack?.(sim, P, 0);
  for (const p of Object.values(P)) { p.obj.removeFromParent(); p.placed = false; p.loose = 0; p.bolts?.forEach(b => b.removeFromParent()); if (p.pits) p.pits.removeFromParent(); } eng.updateMatrixWorld(true);
  const put = (host, at, d, r) => out.push([host, ...at.toArray().map(r3), ...d.toArray().map(r3), r3(r)]);
  for (const id of L.order) {
    const p = P[id], D = p.def, o = p.obj; eng.add(o); o.scale.setScalar(1); D.fit?.(o); o.position.copy(p.home); o.quaternion.copy(p.q); D.pre?.(sim, async (d, fn) => fn(1)); D.fitted?.(o); D.press?.move?.(o, D.press.points.map(() => 1), sim);
    const s = solid(o, eng, p.wires); p.placed = true; if (!s) continue; done.push([id, s]);
    for (const b of D.bolts || []) {
      const sc = b.s || 1, d = V(...b.d).normalize(), at = V(...b.p), u = V(d.y, d.z, d.x).cross(d).normalize(), w = d.clone().cross(u); let host = null;
      const top = (r, a) => { ray.origin.copy(at).addScaledVector(d, .6 * sc).addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r); ray.direction.copy(d).negate(); let y = 9; for (const [k, st] of done) for (const h of st.bvh.raycast(ray, T.FrontSide)) if (h.distance < y) { y = h.distance; if (!r) host = k; } return .6 * sc - y; };
      const y0 = top(0, 0), ring = r => Array.from({ length: 8 }, (_, i) => top(r, i * Math.PI / 4)), flat = q => q.filter(y => Math.abs(y - y0) < .035 * sc).length; if (!host || Math.abs(y0) > .2 * sc || flat(ring(.09 * sc)) < 7 || flat(ring(.15 * sc)) < 4) continue;
      if (!HAVE.includes(E.id + '.' + host)) put(host, at.addScaledVector(d, y0), d, .1 * sc);
    }
  }
  for (const [q, n, r] of pins) { const [by, on] = q.split('.'), A = done.find(x => x[0] === by), B = done.find(x => x[0] === on), d = V(...n), m = A && B ? mouths(A[1], B[1], tol).filter(h => h.d.dot(d) > .97).sort((a, b) => b.at.dot(d) - a.at.dot(d))[0] : null; if (!m) out.push(['НЕТ', q]); else put(on, m.at, d, r || m.r * 1.04); }
  for (const [on, at, n, r] of ports) { const p = P[on], a = V(...at).applyQuaternion(p.q).add(p.home), d = V(...n).applyQuaternion(p.q), B = done.find(x => x[0] === on); ray.origin.copy(a); ray.direction.copy(d).negate(); const h = B[1].bvh.raycastFirst(ray, T.FrontSide); if (h) put(on, h.point, d, r); else out.push(['НЕТ', on]); }
  return out;
}
function mouths(a, b, tol) {      // устья: точки входа рёбер, собранные в кружки
  const box = a.box.clone().intersect(b.box), p = a.G.attributes.position, A = V(), B = V(), d = V(), seg = new T.Box3(), hit = []; box.expandByScalar(.02);
  for (let i = 0; i < p.count; i += 3) for (let k = 0; k < 3; k++) { A.fromBufferAttribute(p, i + k); B.fromBufferAttribute(p, i + (k + 1) % 3); const l = A.distanceTo(B); if (l < tol * 2) continue; seg.makeEmpty().expandByPoint(A).expandByPoint(B); if (!seg.intersectsBox(box)) continue;
    d.copy(B).sub(A).divideScalar(l); ray.origin.copy(A); ray.direction.copy(d); for (const h of b.bvh.raycast(ray, T.DoubleSide)) if (h.distance > tol && h.distance < l - tol && Math.abs(h.face.normal.dot(d)) > .9) hit.push([h.point.clone(), h.face.normal.clone()]); }
  const sets = []; for (const [q, n] of hit) { const s = sets.find(s => s.n.dot(n) > .97 && Math.abs(s.p[0].clone().sub(q).dot(n)) < .02 && s.p.some(x => x.distanceTo(q) < .3)); s ? s.p.push(q) : sets.push({ n, p: [q] }); }
  return sets.filter(s => s.p.length >= 6).map(s => { const c = new T.Box3().setFromPoints(s.p).getCenter(V()); return { at: c, d: s.n, r: Math.max(...s.p.map(x => x.distanceTo(c))), n: s.p.length }; });
}
