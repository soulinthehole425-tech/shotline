// A real human body for `body: real`: one connected skin that follows the same joints as our own figures.
// The skin is Meta's Momentum Human Rig (Apache 2.0, see src/vendor/mhr). The movement is all ours, from person.js.
import * as THREE from 'three';
import { JOINTS, BODY as B } from './person.js';

const J = Object.fromEntries(JOINTS.map((n, i) => [n, i])), V = (a) => new THREE.Vector3(...a), I = new THREE.Quaternion();
let loading = null;
export const loadBody = () => (loading = loading || fetch(new URL('../vendor/mhr/body.bin', import.meta.url)).then((r) => { if (!r.ok) throw new Error('the body file is missing'); return r.arrayBuffer(); }).then(readBody).catch((e) => { loading = null; throw e; }));

export function readBody(buf) {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const types = { Float32Array, Uint16Array, Uint8Array, Int16Array }, get = (k) => { const a = head.arrays[k]; return new types[a.type](buf, 4 + n + a.at, a.length); };
  return { ...head, get, ...rig(head) };
}
// A bone hangs down its own -Y with +Z toward `front`, the same as in person.js.
function hang(dir, front) { const y = dir.clone().negate().normalize(), z = front.clone().addScaledVector(y, -front.dot(y)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); }

const FINGER = ['index', 'middle', 'ring', 'pinky', 'thumb'], FOLD = [[1.15, 1.45, 0.9], [1.2, 1.5, 0.95], [1.25, 1.5, 0.95], [1.3, 1.45, 0.9], [0.25, 0.5, 0.7]];
// Lines the model's own joints up with ours, standing as it was modelled: where each of our joints sits in it, which way it faces, how much to stretch.
function rig(head) {
  const P = (n) => V(head.joints[n]), bones = [], id = {}, rest = {}, add = (n) => { id[n] = bones.length; bones.push(n); };
  const of = (n, o, q, y = 1) => { rest[n] = { o, q, qi: q.clone().invert(), y }; };
  const sh = P('l_uparm'), hip = P('l_upleg'), chest = V([0, sh.y - (B.shY - 0.012) * 100, sh.z]), pelvis = V([0, hip.y - B.hipY * 100, hip.z]);
  of('pelvis', pelvis, I); of('belly', pelvis.clone().lerp(chest, 0.75), I); of('chest', chest, I); of('neck', chest.clone().add(V([0, B.neckY * 100, 0])), I); of('head', chest.clone().add(V([0, (B.neckY + B.headY) * 100, 0])), I);
  ['pelvis', 'belly', 'mid', 'chest', 'neck', 'head'].forEach(add);
  const fingers = [];
  for (const s of ['l', 'r']) {
    const a = P(`${s}_uparm`), b = P(`${s}_lowarm`), c = P(`${s}_wrist`), ab = b.clone().sub(a), bc = c.clone().sub(b), ac = c.clone().sub(a), bend = ab.clone().addScaledVector(ac, -ab.dot(ac) / ac.lengthSq()).negate();
    of(`arm-${s}`, a, hang(ab, bend), B.arm * 100 / ab.length()); of(`fore-${s}`, b, hang(bc, bend), B.fore * 100 / bc.length());
    const along = P(`${s}_middle1`).sub(c); of(`hand-${s}`, c, hang(along, P(`${s}_index1`).sub(P(`${s}_pinky1`))));
    const h = P(`${s}_upleg`), k = P(`${s}_lowleg`), f = P(`${s}_foot`), toe = P(`${s}_ball`).sub(f); toe.y = 0;
    of(`thigh-${s}`, h, hang(k.clone().sub(h), toe), B.thigh * 100 / k.distanceTo(h)); of(`shin-${s}`, k, hang(f.clone().sub(k), toe), B.shin * 100 / f.distanceTo(k)); of(`foot-${s}`, f, hang(V([0, -1, 0]), toe), B.ankle * 100 / f.y);
    for (let i = 0; i < 5; i++) add(`up${i}-${s}`); for (let i = 0; i < 6; i++) add(`fo${i}-${s}`); for (let i = 0; i < 5; i++) add(`th${i}-${s}`); for (let i = 0; i < 5; i++) add(`sh${i}-${s}`); add(`hand-${s}`); add(`foot-${s}`);
    const palm = V([s === 'l' ? -1 : 1, 0, 0]).applyQuaternion(rest[`hand-${s}`].q);
    FINGER.forEach((n, i) => { const at = [1, 2, 3].map((k) => P(`${s}_${n}${k}`)); at.push(P(`${s}_${n}_null`)); [0, 1, 2].forEach((k) => { add(`${n}${k}-${s}`); }); fingers.push({ s, i, first: id[`${n}0-${s}`], at, axis: [0, 1, 2].map((k) => at[k + 1].clone().sub(at[k]).cross(palm).normalize()) }); });
  }
  const map = head.names.map((n) => {
    const s = n[0], t = /twist(\d)/.exec(n), f = /_(index|middle|ring|pinky|thumb)(\d|_null)/.exec(n);
    if (/head|jaw|teeth|tongue|eye/.test(n)) return id.head; if (/neck/.test(n)) return id.neck; if (/spine3|clavicle/.test(n)) return id.chest; if (/spine2/.test(n)) return id.mid; if (/spine1/.test(n)) return id.belly; if (/spine0|root|body_world/.test(n)) return id.pelvis;
    if (f) return f[2] === '0' ? id[`hand-${s}`] : id[`${f[1]}${f[2] === '_null' ? 2 : +f[2] - 1}-${s}`];
    if (/wrist_twist/.test(n)) return id[`fo5-${s}`]; if (/wrist/.test(n)) return id[`hand-${s}`]; if (/uparm/.test(n)) return id[`up${t ? t[1] : 4}-${s}`]; if (/lowarm/.test(n)) return id[`fo${t ? t[1] : 0}-${s}`];
    if (/upleg/.test(n)) return id[`th${t ? t[1] : 4}-${s}`]; if (/lowleg/.test(n)) return id[`sh${t ? t[1] : 0}-${s}`]; return id[`foot-${s}`];
  });
  return { bones, id, rest, map, fingers };
}

// Clothes: a loose T-shirt, trousers and shoes, made from the skin itself. Each is smoothed over the way cloth hangs, then lifted off the body.
function dress(d, pos) {
  const N = d.verts, b = d.get('bones'), w = d.get('weights'), base = Float32Array.from(d.get('base')), F = d.get('faces'), part = new Array(N), kin = Array.from({ length: N }, () => new Set()), lift = new Float32Array(N), eyes = ['l_eye', 'r_eye'].map((n) => V(d.joints[n]));
  for (let i = 0; i < F.length; i += 3) for (let k = 0; k < 3; k++) kin[F[i + k]].add(F[i + (k + 1) % 3]).add(F[i + (k + 2) % 3]);
  const along = (p, n) => p.clone().sub(d.rest[n].o).dot(V([0, -1, 0]).applyQuaternion(d.rest[n].q)), ramp = (v, a, z) => { const q = Math.max(0, Math.min(1, (v - a) / (z - a))); return q * q * (3 - 2 * q); };
  const bone = Array.from({ length: N }, (_, i) => { let m = i * 8; for (let k = m; k < i * 8 + 8; k++) if (w[k] > w[m]) m = k; return d.bones[d.map[b[m]]]; }), at = (i) => V([base[i * 3], base[i * 3 + 1], base[i * 3 + 2]]);
  const sleeve = (i) => along(at(i), `arm-${bone[i].slice(-1)}`) - 17, hairline = (i) => base[i * 3 + 1] - 157 - 11.5 * ramp(base[i * 3 + 2], -5, 10.5), collar = (i) => base[i * 3 + 1] + 0.4 * base[i * 3 + 2] - 146.5, height = (y) => (i) => base[i * 3 + 1] - y;
  const LEG = /^(pelvis|th\d)/, ARM = /^(up|fo)\d/, FOOT = /^(foot|sh\d)/, HEAD = /^(head|neck)$/, NECK = /^(chest|neck)$/, ear = (i) => Math.abs(base[i * 3]) > 7.4 && base[i * 3 + 1] < 166;
  // Every hem is a clean line: points beside it slide onto it, so no edge is ragged.
  for (const [who, f] of [[LEG, height(88)], [ARM, sleeve], [FOOT, height(9)], [FOOT, height(1.9)], [NECK, collar], [HEAD, hairline]]) {
    const v = new Float32Array(N).fill(NaN); for (let i = 0; i < N; i++) if (who.test(bone[i]) && !(who === HEAD && ear(i))) v[i] = f(i);
    const go = []; for (let i = 0; i < N; i++) { let best = 0.5, to = -1; for (const j of kin[i]) if (v[i] * v[j] < 0) { const q = v[i] / (v[i] - v[j]); if (q < best) { best = q; to = j; } } if (to >= 0) go.push([i, to, best]); }
    const b0 = base.slice(), p0 = pos.slice(); for (const [i, k, q] of go) for (let c = 0; c < 3; c++) { base[i * 3 + c] = b0[i * 3 + c] * (1 - q) + b0[k * 3 + c] * q; pos[i * 3 + c] = p0[i * 3 + c] * (1 - q) + p0[k * 3 + c] * q; }
  }
  const E = 0.02;
  for (let i = 0; i < N; i++) {
    const n = bone[i], v = at(i), y = v.y, e = Math.min(...eyes.map((c) => c.distanceTo(v)));
    if (/^foot/.test(n) || (/^sh\d/.test(n) && y < 9 - E)) { part[i] = y > 9 - E ? 'legs' : y < 1.9 - E ? 'sole' : 'boots'; lift[i] = y > 9 - E ? 2.2 : 1 + 0.5 * ramp(y, 4, 1.5); }
    else if (LEG.test(n) && y > 88 - E) { part[i] = 'top'; lift[i] = 2.3; }
    else if (/^(th|sh)\d/.test(n) || n === 'pelvis') { part[i] = 'legs'; lift[i] = 1.1 + 1.3 * ramp(y, 50, 12) + 0.5 * ramp(y, 60, 75) * ramp(y, 88, 78); }
    else if (/^up\d/.test(n)) { const a = sleeve(i) + 17; part[i] = a < 17 + E ? 'top' : 'skin'; lift[i] = 0.9 + 1.1 * ramp(a, 2, 16); }
    else if (NECK.test(n) && Math.abs(v.x) < 12 && collar(i) > E) { part[i] = n === 'neck' && hairline(i) > -E ? 'hair' : 'skin'; lift[i] = 0.4; }
    else if (/^(chest|mid|belly|neck)$/.test(n)) { part[i] = 'top'; lift[i] = 0.7 + 1.5 * ramp(y, 128, 100); }
    else if (n === 'head' && e < 1.32 && v.z > 10.8) part[i] = Math.min(...eyes.map((c) => Math.hypot(c.x - v.x, c.y - v.y))) < 0.52 ? 'iris' : 'white';
    else if (n === 'head' && hairline(i) > -E && !ear(i)) { part[i] = 'hair'; lift[i] = 0.4; }
    else part[i] = 'skin';
  }
  const near = kin.map((k) => [...k]), passes = { top: 22, legs: 24, boots: 16, sole: 16, hair: 3 }, edge = part.map((p, i) => near[i].some((j) => part[j] !== p));
  for (let r = 0; r < 24; r++) { const old = pos.slice(); for (let i = 0; i < N; i++) { if (r >= (passes[part[i]] || 0) || (edge[i] && r > 5) || (part[i] === 'top' && Math.abs(base[i * 3]) > 19 && r > 7)) continue; for (let c = 0; c < 3; c++) { let t = 0; for (const j of near[i]) t += old[j * 3 + c]; pos[i * 3 + c] = old[i * 3 + c] * 0.45 + t / near[i].length * 0.55; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(F.slice(), 1)); g.computeVertexNormals(); const nrm = g.attributes.normal.array;
  for (let i = 0; i < N; i++) {
    const p = part[i], x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2]; let up = lift[i] * (p === 'skin' ? 0 : 1);
    if (p === 'top') up += 0.22 * Math.sin(y * 0.55 + x * 0.35 + 1.5 * Math.sin(z * 0.3)) * ramp(y, 132, 105); // soft folds
    if (p === 'legs') up += 0.3 * Math.sin(y * 0.8 + x * 0.3 + 1.3 * Math.sin(z * 0.45)) * (ramp(y, 34, 14) + 0.5 * ramp(Math.abs(y - 50), 14, 2));
    for (let c = 0; c < 3; c++) pos[i * 3 + c] += nrm[i * 3 + c] * up; if ((p === 'boots' || p === 'sole') && pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 0;
  }
  return part;
}
// One clean color per triangle. Points on a hem line belong to the cloth above it, so a triangle that leaves the line takes the color of what is below.
function paint(g, part, wear) {
  const F = g.index.array, seen = new Map(), from = [], tints = [], index = new Uint32Array(F.length), tint = Object.fromEntries(Object.entries({ white: '#e9e4da', iris: '#1c1410', sole: '#2a2826', ...wear }).map(([k, v]) => [k, new THREE.Color(v)]));
  for (let i = 0; i < F.length; i += 3) {
    const p = [part[F[i]], part[F[i + 1]], part[F[i + 2]]], own = (p[0] === p[1] && p[1] === p[2] ? p[0] : ['sole', 'boots', 'legs', 'skin'].find((n) => p.includes(n))) || (p[1] === p[2] ? p[1] : p[0]);
    for (let k = 0; k < 3; k++) { const key = `${F[i + k]}${own}`; let n = seen.get(key); if (n == null) { seen.set(key, n = from.length); from.push(F[i + k]); tints.push(tint[own] || tint.skin); } index[i + k] = n; }
  }
  for (const n of ['position', 'normal', 'skinIndex', 'skinWeight']) { const a = g.attributes[n], s = a.itemSize, out = new a.array.constructor(from.length * s); from.forEach((o, i) => { for (let c = 0; c < s; c++) out[i * s + c] = a.array[o * s + c]; }); g.setAttribute(n, new THREE.BufferAttribute(out, s)); }
  const c = new Float32Array(from.length * 3); tints.forEach((t, i) => t.toArray(c, i * 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(index, 1));
}

// The skin itself. build: up to 45 numbers, about -3 to 3, that change the body, head and hands. face: how strong each expression is.
export function skinOf(d, { build = [], face = {}, wear = null } = {}) {
  const pos = Float32Array.from(d.get('base')), mixIn = (k, w) => { const on = d.get(`i${k}`), v = d.get(`d${k}`), m = d.scale[k] * w; on.forEach((i, n) => { for (let c = 0; c < 3; c++) pos[i * 3 + c] += v[n * 3 + c] * m; }); };
  build.slice(0, 45).forEach((w, k) => { if (w) mixIn(k, w); }); for (const n in face) { d.expressions.forEach((e, k) => { if (e === n || e.replace(/_[LRTB]+$/, '') === n) mixIn(45 + k, face[n]); }); }
  const g = new THREE.BufferGeometry(), part = wear && dress(d, pos);
  const N = d.verts, si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), b = d.get('bones'), w = d.get('weights');
  for (let i = 0; i < N; i++) {
    const sum = new Map(); for (let k = i * 8; k < i * 8 + 8; k++) if (w[k]) sum.set(d.map[b[k]], (sum.get(d.map[b[k]]) || 0) + w[k]);
    const top = [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4), all = top.reduce((t, x) => t + x[1], 0); top.forEach(([j, v], k) => { si[i * 4 + k] = j; sw[i * 4 + k] = v / all; });
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(d.get('faces').slice(), 1)); g.computeVertexNormals(); if (part) paint(g, part, wear);
  return g;
}
export function buildBody(d, options, m) {
  const mesh = new THREE.SkinnedMesh(skinOf(d, options), m), bones = d.bones.map((n) => { const o = new THREE.Bone(); o.name = n; o.matrixAutoUpdate = false; mesh.add(o); return o; });
  mesh.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

const UP = V([0, 1, 0]), scaleOf = new THREE.Vector3(), one = new THREE.Vector3(), t0 = new THREE.Matrix4(), t1 = new THREE.Matrix4();
const across = (from, to) => new THREE.Quaternion().setFromUnitVectors(UP.clone().applyQuaternion(from), UP.clone().applyQuaternion(to)).multiply(from); // `from`, tipped so it points the way `to` does
// Moves the skin to where our joints are. at(name) gives { p, q }; size is the person's height over 1.8; curl is how closed each hand is.
export function poseBody(d, mesh, at, size, curl) {
  const { id, rest } = d, B0 = mesh.skeleton.bones, put = (n, p, q, r) => { const m = B0[id[n]].matrix; m.compose(p, q, scaleOf.setScalar(size / 100).multiply(one.set(1, r.y, 1))); m.multiply(t0.makeRotationFromQuaternion(r.qi)).multiply(t1.makeTranslation(-r.o.x, -r.o.y, -r.o.z)); return m; };
  for (const n of ['pelvis', 'belly', 'chest', 'neck', 'head']) { const a = at(n); put(n, a.p, a.q, rest[n]); }
  const mid = B0[id.mid].matrix.elements, x = B0[id.belly].matrix.elements, y = B0[id.chest].matrix.elements; for (let i = 0; i < 16; i++) mid[i] = (x[i] + y[i]) / 2;
  const limb = (n, count, short, s, from, whole) => { // turns gradually along its length, like real skin over the bone: from none at one end to all of it at the other
    const a = at(n), r = rest[n], f = at(from), other = across(f.q.clone().multiply(rest[from].qi).multiply(r.q), a.q), start = short === 'up' || short === 'th' ? other : a.q, end = start === other ? a.q : other;
    for (let k = 0; k < count; k++) put(`${short}${k}-${s}`, a.p, start.clone().slerp(end, k / whole), r);
  };
  for (const s of ['l', 'r']) {
    limb(`arm-${s}`, 5, 'up', s, 'chest', 4); limb(`fore-${s}`, 6, 'fo', s, `hand-${s}`, 5); limb(`thigh-${s}`, 5, 'th', s, 'pelvis', 4); limb(`shin-${s}`, 5, 'sh', s, `foot-${s}`, 5);
    for (const n of [`hand-${s}`, `foot-${s}`]) { const a = at(n); put(n, a.p, a.q, rest[n]); }
  }
  const q = new THREE.Quaternion();
  for (const f of d.fingers) {
    let from = B0[id[`hand-${f.s}`]].matrix; const c = curl[f.s === 'l' ? 0 : 1], u = Math.max(0, Math.min(1, c + f.i * 0.05 * (1 - c)) - 0.12) / 0.88;
    for (let k = 0; k < 3; k++) { const o = f.at[k], m = B0[f.first + k].matrix; m.copy(from).multiply(t0.makeTranslation(o.x, o.y, o.z)).multiply(t1.makeRotationFromQuaternion(q.setFromAxisAngle(f.axis[k], u * FOLD[f.i][k]))).multiply(t0.makeTranslation(-o.x, -o.y, -o.z)); from = m; }
  }
  for (const b of B0) b.matrixWorldNeedsUpdate = true;
}
