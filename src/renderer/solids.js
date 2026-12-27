// The solid things in a scene, as plain maths, so movement can keep clear of them: how far a point is from each one (negative = inside).
const RAD = Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qrot = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); };
const euler = (r) => { const [x, y, z] = r.map((v) => v * RAD / 2); return qmul(qmul([Math.sin(x), 0, 0, Math.cos(x)], [0, Math.sin(y), 0, Math.cos(y)]), [0, 0, Math.sin(z), Math.cos(z)]); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), three = (s) => (Array.isArray(s) ? s : [s ?? 1, s ?? 1, s ?? 1]);

const toBox = (p, h) => { const q = p.map((v, i) => Math.abs(v) - h[i]); return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(0, Math.max(...q)); };
const toLine = (p, a, b, r, r2 = r) => { const d = sub(b, a), u = clamp(dot(sub(p, a), d) / (dot(d, d) || 1), 0, 1); return len(sub(p, add(a, mul(d, u)))) - (r + (r2 - r) * u); };
const toRound = (p, h, r) => { const a = Math.hypot(p[0], p[2]) - r, b = Math.abs(p[1]) - h; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b)); };
function toOutline(p, line) { // a turned shape: the distance to its outline, seen from the side
  const x = Math.hypot(p[0], p[2]), y = p[1]; let best = 1e9, inside = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, ay] = line[j], [bx, by] = line[i], dx = bx - ax, dy = by - ay, u = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    if (!(ax < 1e-6 && bx < 1e-6)) best = Math.min(best, Math.hypot(x - ax - dx * u, y - ay - dy * u));
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside ? -best : best;
}
function toTriangle(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), n = cross(ab, ac), nn = dot(n, n); if (nn < 1e-14) return toLine(p, a, b, 0);
  const ap = sub(p, a), v = dot(cross(ap, ac), n) / nn, w = dot(cross(ab, ap), n) / nn;
  if (v >= 0 && w >= 0 && v + w <= 1) return Math.abs(dot(ap, n)) / Math.sqrt(nn);
  return Math.min(toLine(p, a, b, 0), toLine(p, b, c, 0), toLine(p, c, a, 0));
}

function shapeOf(o, s) { // { far: distance from the middle to its furthest point, d: distance to a point, box: its corners } in its own space
  const m = (v) => v.map((x, i) => x * s[i]), wide = Math.max(Math.abs(s[0]), Math.abs(s[2])), box = (lo, hi) => ({ lo, hi });
  switch (o.shape) {
    case 'box': { const h = m(o.size).map((v) => Math.abs(v) / 2); return { d: (p) => toBox(p, h), box: box(mul(h, -1), h) }; }
    case 'sphere': { const r = o.radius * Math.min(...s.map(Math.abs)), e = s.map((k) => o.radius * Math.abs(k)); return { d: (p) => { const k = Math.hypot(...p.map((v, i) => v / e[i])) || 1e-6; return (k - 1) * Math.max(r, len(p) / k); }, box: box(mul(e, -1), e) }; }
    case 'capsule': { const r = o.radius * wide, h = Math.max(0, o.height * s[1] / 2 - r); return { d: (p) => toLine(p, [0, -h, 0], [0, h, 0], r), box: box([-r, -h - r, -r], [r, h + r, r]) }; }
    case 'cylinder': { const r = Math.max(o.radius, o.top ?? o.radius) * wide, h = o.height * s[1] / 2; return { d: (p) => toRound(p, h, r), box: box([-r, -h, -r], [r, h, r]) }; }
    case 'cone': { const r = o.radius * wide, h = o.height * s[1] / 2, line = [[0, -h], [r, -h], [0, h]]; return { d: (p) => toOutline(p, line), box: box([-r, -h, -r], [r, h, r]) }; }
    case 'lathe': { const pr = o.profile.map(([r, y]) => [r * wide, y * s[1]]), big = Math.max(...pr.map((v) => v[0])), ring = Math.min(...pr.map((v) => v[0])) > 0.4 * big && Math.abs(pr[0][0] - pr[pr.length - 1][0]) < 0.2 * big && pr.length > 4, line = ring ? pr : [[0, pr[0][1]], ...pr, [0, pr[pr.length - 1][1]]], ys = pr.map((v) => v[1]);
      return { d: (p) => toOutline(p, line), box: box([-big, Math.min(...ys), -big], [big, Math.max(...ys), big]) }; }
    case 'tube': { const pts = o.path.map(m), k = o.radii.length - 1, rad = pts.map((_, i) => { const q = k * i / (pts.length - 1), a = Math.floor(q), b = Math.min(k, a + 1); return (o.radii[a] + (o.radii[b] - o.radii[a]) * (q - a)) * wide; }), r = Math.max(...rad), lo = [0, 1, 2].map((c) => Math.min(...pts.map((v) => v[c])) - r), hi = [0, 1, 2].map((c) => Math.max(...pts.map((v) => v[c])) + r);
      return { d: (p) => { let b = 1e9; for (let i = 1; i < pts.length; i++) b = Math.min(b, toLine(p, pts[i - 1], pts[i], rad[i - 1], rad[i])); return b; }, box: box(lo, hi) }; }
    case 'mesh': { if (!o.faces.length || o.faces.length > 3000) return null; const pts = o.points.map(m), tri = o.faces.flatMap((f) => (f.length === 4 ? [[f[0], f[1], f[2]], [f[0], f[2], f[3]]] : [f])).map((f) => f.map((i) => pts[i])), lo = [0, 1, 2].map((c) => Math.min(...pts.map((v) => v[c]))), hi = [0, 1, 2].map((c) => Math.max(...pts.map((v) => v[c])));
      return { d: (p) => { let b = 1e9; for (const t of tri) b = Math.min(b, toTriangle(p, ...t)); return b; }, box: box(lo, hi) }; }
    default: return null;
  }
}
const along = (path, key, t, rest) => { const k = path.filter((v) => v[key]); if (!k.length) return rest; if (t <= k[0].t) return k[0][key]; for (let i = 1; i < k.length; i++) if (t < k[i].t) { const q = (t - k[i - 1].t) / (k[i].t - k[i - 1].t); return k[i][key].map((v, c) => k[i - 1][key][c] + (v - k[i - 1][key][c]) * q); } return k[k.length - 1][key]; };
const placeOf = (o) => { // where it is at time t, inside whatever holds it
  const a = o.animate, still = { p: o.position, q: euler(o.rotation) }; if (!a) return () => still;
  if (a.path) return (t) => ({ p: along(a.path, 'at', t, o.position), q: euler(along(a.path, 'rotation', t, o.rotation)) });
  return (t) => ({ p: add(o.position, mul(sub(a.to, o.position), a.end > a.start ? clamp((t - a.start) / (a.end - a.start), 0, 1) : 1)), q: still.q });
};

// Every solid in the film. Each has: id, top (the id of the object it belongs to), d(point, t), and corners(t).
export function solidsOf(objects) {
  const out = [];
  const go = (o, chain, moving, top, size) => {
    if (o.shape === 'person' || o.shape === 'model' || o.loosePart) return;
    const here = placeOf(o), c = [...chain, { here, size }], mine = three(o.scale).map((v, i) => v * size[i]), moves = moving || !!o.animate;
    if (o.shape === 'group') { (o.children || []).forEach((k) => go(k, c, moves, top, mine)); return; }
    const s = shapeOf(o, mine); if (!s) return;
    let was = null, at = null; // the last place worked out, used again while time stands still
    const place = (t) => { if (at && (!moves || was === t)) return at; let p = [0, 0, 0], q = [0, 0, 0, 1]; for (const n of c) { const f = n.here(t); p = add(p, qrot(q, f.p.map((v, i) => v * n.size[i]))); q = qmul(q, f.q); } was = t; return (at = { p, q, i: [-q[0], -q[1], -q[2], q[3]] }); };
    const mid = mul(add(s.box.lo, s.box.hi), 0.5), far = len(sub(s.box.hi, mid));
    out.push({ id: o.id, top, moves, place,
      d: (p, t = 0) => { const f = place(t), v = qrot(f.i, sub(p, f.p)), away = len(sub(v, mid)) - far; return away > 0.3 ? away : s.d(v); }, // far off: near enough
      corners: (t = 0) => { const f = place(t), v = []; for (let i = 0; i < 8; i++) v.push(add(f.p, qrot(f.q, [i & 1 ? s.box.hi[0] : s.box.lo[0], i & 2 ? s.box.hi[1] : s.box.lo[1], i & 4 ? s.box.hi[2] : s.box.lo[2]]))); return v; } });
  };
  objects.forEach((o) => go(o, [], false, o.id, [1, 1, 1]));
  return out;
}

// Everything person.js wants to know about the surroundings.
export function spaceOf(objects, eye = null) {
  const byId = {}; const go = (o) => { byId[o.id] = o; }; objects.forEach(go);
  return { solids: solidsOf(objects), eye, placeOf: (id) => (byId[id] ? { p: byId[id].position, yaw: byId[id].rotation[1] } : null) };
}
