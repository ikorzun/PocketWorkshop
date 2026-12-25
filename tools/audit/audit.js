// Замер сборки на настоящей геометрии: путь каждой детали, подход инструмента к каждому винту, за что держится винт и деталь
import * as T from '/vendor/three.js';
import { MeshBVH } from '/__audit/bvh.js';
import { bolt, TOOLS } from '/js/kit.js';
const g = window.game, E = g.E, P = g.P, L = E.level, eng = g.stage.engine, V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
const fake = new Proxy({}, { get: (t, k) => t[k] ||= new T.MeshBasicMaterial() }), D1 = V(.31, .9, .3).normalize(), D2 = V(-.72, -.2, .66).normalize(), D3 = V(.13, -.83, -.54).normalize(), D4 = V(.88, .11, -.45).normalize();
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function solid(obj, frame, skip = []) {      // вся деталь одной сеткой в координатах двигателя
  obj.updateMatrixWorld(true); const inv = frame.matrixWorld.clone().invert(), pos = [];
  obj.traverse(m => { if (!m.isMesh || m.userData.noBox || m.userData.wire || skip.includes(m) || m.material?.transparent && m.material.opacity === 0) return; for (let q = m; q && q !== obj; q = q.parent) if (q.userData.noBox) return;
    const a = m.geometry.attributes.position; if (!a) return; const ix = m.geometry.index, mx = inv.clone().multiply(m.matrixWorld), flip = mx.determinant() < 0, v = V(); const n = ix ? ix.count : a.count;
    const insts = m.isInstancedMesh ? Array.from({ length: m.count }, (_, i) => { const q = new T.Matrix4(); m.getMatrixAt(i, q); return mx.clone().multiply(q); }) : [mx];
    for (const M of insts) for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map(k => v.fromBufferAttribute(a, ix ? ix.getX(i + k) : i + k).applyMatrix4(M).toArray()); if (flip) t.reverse(); pos.push(...t.flat()); } });
  if (!pos.length) return null; const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); G.computeBoundingBox(); return { G, bvh: new MeshBVH(G, { maxLeafTris: 8 }), box: G.boundingBox, pts: null };
}
function points(s, n = 700) {
  if (s.pts) return s.pts; const p = s.G.attributes.position, tri = p.count / 3, cum = new Float64Array(tri), a = V(), b = V(), c = V(); let sum = 0; for (let i = 0; i < tri; i++) { a.fromBufferAttribute(p, i * 3); b.fromBufferAttribute(p, i * 3 + 1); c.fromBufferAttribute(p, i * 3 + 2); sum += b.sub(a).cross(c.sub(a)).length(); cum[i] = sum; }
  const at = x => { let l = 0, h = tri - 1; while (l < h) { const m = (l + h) >> 1; cum[m] < x ? l = m + 1 : h = m; } return l; }; s.pts = [];
  for (let i = 0; i < n; i++) { const k = at(rnd() * sum); let u = rnd(), w = rnd(); if (u + w > 1) { u = 1 - u; w = 1 - w; } a.fromBufferAttribute(p, k * 3); b.fromBufferAttribute(p, k * 3 + 1); c.fromBufferAttribute(p, k * 3 + 2); s.pts.push(a.clone().addScaledVector(b.sub(a), u).addScaledVector(c.sub(a), w)); } return s.pts;
}
const ray = new T.Ray(), hit = {};
const wind = (s, p, d) => { ray.origin.copy(p); ray.direction.copy(d); let n = 0; for (const h of s.bvh.raycast(ray, T.DoubleSide)) n += h.face.normal.dot(d) > 0 ? 1 : -1; return n; };
const depth = (s, p) => { if (!s.box.containsPoint(p) || wind(s, p, D1) < 1 || wind(s, p, D2) < 1 || wind(s, p, D3) < 1 || wind(s, p, D4) < 1) return 0; s.bvh.closestPointToPoint(p, hit); return hit.distance; };
const dist = (s, p, max) => { const r = s.bvh.closestPointToPoint(p, hit, 0, max); return r ? r.distance : max; };
const ID = new T.Matrix4();
function cross(mov, st, M, n, tol = .015) {        // насколько глубоко одно тело сидит в другом при сдвиге M
  const b = mov.box.clone().applyMatrix4(M); if (!b.intersectsBox(st.box)) return { d: 0, n: 0 }; let d = 0, k = 0, at = null; const q = V(), I = M.clone().invert();
  for (const p of points(mov, n)) { q.copy(p).applyMatrix4(M); const x = depth(st, q); if (x > tol) k++; if (x > d) { d = x; at = q.toArray(); } }
  for (const p of points(st, n)) { if (!b.containsPoint(p)) continue; q.copy(p).applyMatrix4(I); const x = depth(mov, q); if (x > tol) k++; if (x > d) { d = x; at = p.toArray(); } } return { d, n: k, at };
}
const move = v => new T.Matrix4().makeTranslation(v.x, v.y, v.z);
const f = x => +x.toFixed(3), F = a => a?.map(x => +x.toFixed(2));
export function audit(only) {
  const out = { id: E.id, path: [], tool: [], hold: [], loose: [], inside: [] }, done = [], sim = g.sim; sim.stop?.(); sim.reset?.(); L.unpack?.(sim);
  for (const p of Object.values(P)) { p.obj.removeFromParent(); p.placed = false; p.loose = 0; p.bolts?.forEach(b => b.removeFromParent()); } eng.updateMatrixWorld(true);
  const frame = E.frame ? solid(E.frame(fake), new T.Group()) : null; if (frame) done.push(['frame', frame]);
  const parts = {}, boltsOf = {}, tools = Object.fromEntries(['hex', 'flat', 'driver', 'mallet'].map(k => [k, TOOLS[k](fake)]));
  const late = {};
  for (const id of L.order) {
    const p = P[id], D = p.def, o = p.obj; eng.add(o); o.scale.setScalar(1); D.fit?.(o); o.position.copy(p.home); o.quaternion.copy(p.q); D.pre?.(sim, async (d, fn) => fn(1));
    D.fitted?.(o); const s = solid(o, eng, p.wires); if (!s) { p.placed = true; continue; }
    if (!only || only.includes(id)) {
      const N = 20, at1 = p.at(1), H = new T.Matrix4().compose(p.home, p.q, V(1, 1, 1)).invert(), pose = u => { const w = p.at(u); return new T.Matrix4().compose(w.pos, w.q, V(1, 1, 1)).multiply(H); };
      D.fit?.(o); if (D.press) D.press.move?.(o, D.press.points.map(() => 0), sim); const pieces = p.subs ? p.subs.map(q => ({ s: solid(q.o, eng), M: u => move(q.d.clone().multiplyScalar((q.len || 1.2) * (1 - u) + q.out)) })) : [{ s: D.fit || D.press ? solid(o, eng, p.wires) : s, M: pose }]; D.press?.move?.(o, D.press.points.map(() => 1), sim); D.fitted?.(o);
      for (const [k, st] of done) { const h = cross(s, st, ID); let m = { d: 0 }; for (const c of pieces) { if (!c.s) continue; for (let i = 0; i <= N; i++) { const b = cross(c.s, st, c.M(1 - i / N), pieces.length > 1 ? 260 : 700); if (b.d > m.d) m = { ...b, i }; } } if (m.d > h.d + .03 && m.n > 3) out.path.push([id, k, 'в пути ' + f(m.d), 'на месте ' + f(h.d), 'доля пути ' + f(m.i / N), 'точек ' + m.n, F(m.at)]); if (h.d > .1) out.inside.push([id, k, f(h.d), h.n, F(h.at)]); }
      let near = 9, who = ''; for (const [k, st] of done) { for (const q of points(s)) { const d = dist(st, q, near); if (d < near) { near = d; who = k; } } for (const q of points(st)) { if (s.box.distanceToPoint(q) > near) continue; const d = dist(s, q, near); if (d < near) { near = d; who = k; } } } if (done.length && near > .015) out.loose.push([id, 'зазор ' + f(near), 'ближе всего ' + who]);
    }
    p.placed = true; done.push([id, s]); parts[id] = s;
    if (D.carry) { const home = {}, S0 = {}; D.press.move(o, [1], sim); if (D.turn) sim[D.turn.var] = 0; sim.pose(0); eng.updateMatrixWorld(true); for (const c of D.carry) { S0[c] = solid(P[c].obj, eng); home[c] = P[c].obj.position.clone(); } const st0 = done.filter(([k]) => !D.carry.includes(k)).map(([k]) => [k, solid(P[k].obj, eng)]);
      for (let i = 0; i <= 24; i++) { const turn = i > 20; D.press.move(o, [Math.min(1, i / 20)], sim); if (D.turn) sim[D.turn.var] = turn ? (i - 20) / 4 : 0; sim.pose(0); for (const c of D.carry) for (const [k, st] of turn ? st0.map(([k]) => [k, solid(P[k].obj, eng)]) : st0) { const m = cross(S0[c], st, move(P[c].obj.position.clone().sub(home[c])), 500); if (m.d > .03 && m.n > 3) out.path.push([c, k, 'ряд целиком', (turn ? 'рычаг ' : 'вниз ') + i, f(m.d), m.n, F(m.at)]); } } D.press.move(o, [1], sim); if (D.turn) sim[D.turn.var] = 1; sim.pose(0); eng.updateMatrixWorld(true); for (const e of done) if (D.carry.includes(e[0]) || e[0] === 'refl') { e[1] = solid(P[e[0]].obj, eng); if (e[0] === id) parts[id] = e[1]; } }
    const mates = D.twin ? L.order.filter(i => P[i].def.twin === D.twin) : [id], list = D.bolts ? D.late ? mates.every(i => P[i].placed) ? mates.flatMap(i => P[i].def.bolts.map(b => [i, b])) : [] : D.bolts.map(b => [id, b]) : [];
    try { sim.pose?.(0); } catch { }
    list.forEach(([own, b], bi) => {
      const sc = b.s || 1, d = V(...b.d).normalize(), at = V(...b.p), qn = new T.Quaternion().setFromUnitVectors(UP, d), kind = L.driver || (b.look === 'slot' || list[0][1].look === 'slot' ? 'flat' : 'hex'), up = .42 * Math.min(1, sc * 1.4), t = tools[kind], root = new T.Group(); root.updateMatrixWorld();
      if (!only || only.includes(id)) {
        const place = y => { if (kind === 'mallet' || D.byHand) return null; t.scale.setScalar(.85 * Math.min(1, sc * 1.15)); t.position.copy(at).addScaledVector(d, y + .16 * sc); t.quaternion.copy(qn); root.add(t); return solid(t, root); };
        const bad = {}; for (const y of [0, up / 2, up]) { const ts = place(y); if (!ts) continue; for (const [k, st] of done) { const c = cross(ts, st, ID, 900), al = c.at ? V(...c.at).sub(at).dot(d) : 0; if (c.d > .03 && c.n > 2 && al > .3 * sc && c.d > (bad[k]?.[0] || 0)) bad[k] = [f(c.d), c.n, F(c.at)]; } }
        for (const k in bad) out.tool.push([id, 'винт ' + bi, kind, 'сквозь ' + k, ...bad[k]]);
        const bo = bolt(fake, b.look, b.len); bo.scale.setScalar(sc); bo.quaternion.copy(qn); bo.position.copy(at); root.add(bo); const bs = solid(bo, root); { const q = []; const pp = points(bs, 900); bs.pts = pp.filter(v => v.clone().sub(at).dot(d) > .05 * sc); bs.box = new T.Box3().setFromPoints(bs.pts); } const fly = {}; for (let i = 0; i <= 10; i++) for (const [k, st] of done) { const off = d.clone().multiplyScalar(up + (Math.max(2.4, (b.len || 0) * sc + 1) - up) * i / 10); let m = 0, n = 0; for (const p of bs.pts) { const x = depth(st, p.clone().add(off)); if (x > .012) n++; m = Math.max(m, x); } if (n > 3 && m > .02) fly[k] = Math.max(fly[k] || 0, f(m)); } for (const k in fly) if (fly[k] > .025) out.tool.push([id, 'винт ' + bi, 'влёт', 'сквозь ' + k, fly[k]]);
        const side = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => new T.Vector3(x * .14 * sc, 0, z * .14 * sc).applyQuaternion(qn)); const seq = [], air = {}; for (let y = .03; y <= 4; y += .03) for (const [k, st] of done) { if (seq.some(x => x[0] === k)) continue; if (side.some(w => depth(st, at.clone().addScaledVector(d, -y).add(w)) > 0)) seq.push([k, f(y)]); } if (b.host) for (const q of Object.values(P)) q.obj.traverse(x => { if (x === b.host(P)) own = q.id; }); const nxt = seq.find(x => x[0] !== own); let ownEnd = 0; { const st = parts[own]; for (let y = .03; y <= 4; y += .03) if (depth(st, at.clone().addScaledVector(d, -y)) > 0) ownEnd = y; } const inn = { ok: seq.some(x => x[0] === own) && nxt && nxt[1] < (b.len || .52) * sc - .02 }; let gap = 9; for (const [, st] of done) for (const w of side) gap = Math.min(gap, dist(st, at.clone().add(w).addScaledVector(w, .2), gap)); const head = done.filter(([, st]) => depth(st, at.clone().addScaledVector(d, .1 * sc)) > .02).map(x => x[0]);
        if (!inn.ok || gap > .05 || head.length) out.hold.push([id, 'винт ' + bi, 'длина ' + f((b.len || .52) * sc) + ' под винтом ' + (seq.map(x => x.join(' ')).join(', ') || 'пусто') + ' (своя до ' + f(ownEnd) + ')', 'под головкой зазор ' + f(gap), head.length ? 'головка утоплена в ' + head : '']);
      }
    });
    try { sim.pose?.(0); } catch { }      // детали, которые модель сдвинула сама, пересчитываем
    for (const e of done) if (P[e[0]] && e[0] !== id) { const o = P[e[0]].obj; o.updateMatrixWorld(true); const h = o.position.toArray().concat(o.quaternion.toArray()).map(x => x.toFixed(3)).join(); if (e[2] && e[2] !== h) e[1] = solid(o, eng, P[e[0]].wires); e[2] = h; }
  }
  return out;
}
