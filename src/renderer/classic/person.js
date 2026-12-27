// The movement engine as it was when the first films with people were approved. Films without "movement: natural" use it, so they never change. Do not edit.
// A person who moves like one. The film says what they do (walk, turn, punch, take a hit) and this works out how the body does it:
// planted feet that never slide, weight over the standing foot, hips before shoulders before hands, and hair and coat arriving late.
// Everything is worked out once when the film loads, 60 times a second, so any moment can be shown in any order.
// Facing +Z at rotation 0; the person's left is +X. Plain maths only, so it can be tested without a screen.

import { STYLES, G } from './fight-styles.js';

export const RATE = 60;
const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sat = (v) => clamp(v, 0, 1);
const mix = (a, b, q) => a + (b - a) * q;
const smooth = (q) => { q = sat(q); return q * q * (3 - 2 * q); };
const glide = (q) => { q = sat(q); return q * q * q * (10 - 15 * q + 6 * q * q); }; // how a hand or foot travels: soft start, soft stop
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]), norm = (a) => { const n = len(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const mix3 = (a, b, q) => [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)];
// Turns are kept as quaternions [x, y, z, w].
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qrot = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); };
const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];
const turn = (axis, deg) => { const h = deg * RAD / 2, s = Math.sin(h); return [axis === 0 ? s : 0, axis === 1 ? s : 0, axis === 2 ? s : 0, Math.cos(h)]; };
const euler = (yaw, pitch, roll) => qmul(qmul(turn(1, yaw), turn(0, pitch)), turn(2, roll));
const slerp = (a, b, k) => { // short way round; close enough to exact for the small angles between body parts
  const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = [0, 1, 2, 3].map((i) => mix(a[i], b[i] * s, k)), n = Math.hypot(...q) || 1;
  return q.map((v) => v / n);
};
function basis(x, y, z) {
  const [a, b, c, d, e, f, g, h, i] = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t = a + e + i;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(h - f) / s, (c - g) / s, (d - b) / s, s / 4]; }
  if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; return [s / 4, (b + d) / s, (c + g) / s, (h - f) / s]; }
  if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; return [(b + d) / s, s / 4, (f + h) / s, (c - g) / s]; }
  const s = Math.sqrt(1 + i - a - e) * 2; return [(c + g) / s, (f + h) / s, s / 4, (d - b) / s];
}
// A bone hangs down its own -Y; its +Z is turned toward `front`.
function bone(dir, front) {
  const y = mul(dir, -1); let z = sub(front, mul(y, dot(front, y)));
  z = len(z) < 1e-4 ? [0, 0, 1] : norm(z);
  return basis(cross(y, z), y, z);
}
// Two bones from a to a target: where the elbow or knee goes.
function reach(a, target, l1, l2, pole) {
  let d = sub(target, a), D = len(d); const u = D > 1e-5 ? mul(d, 1 / D) : [0, -1, 0];
  D = clamp(D, Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.9985);
  let p = sub(pole, mul(u, dot(pole, u))); p = norm(p);
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return { mid: add(add(a, mul(u, x)), mul(p, h)), end: add(a, mul(u, D)), pole: p };
}

// ---------- Curves ----------
// Flows through every key without overshooting: speeds up and slows down, holds when two keys are equal.
class Track {
  constructor(rest = 0) { this.rest = rest; this.keys = []; }
  key(t, v) { // a later instruction replaces whatever was planned after it
    while (this.keys.length && this.keys[this.keys.length - 1].t >= t - 1e-6) this.keys.pop();
    this.keys.push({ t, v }); return this;
  }
  hold(t) { const v = this.at(t); while (this.keys.length && this.keys[this.keys.length - 1].t >= t - 1e-6) this.keys.pop(); this.keys.push({ t, v }); return v; }
  at(t) {
    const k = this.keys, n = k.length;
    if (!n) return this.rest;
    if (t <= k[0].t) return k[0].v;
    if (t >= k[n - 1].t) return k[n - 1].v;
    let i = 0; while (k[i + 1].t < t) i++;
    const h = k[i + 1].t - k[i].t, q = (t - k[i].t) / h, d = (j) => (k[j + 1].v - k[j].v) / (k[j + 1].t - k[j].t);
    const m = (j) => { if (j === 0 || j === n - 1) return 0; const a = d(j - 1), b = d(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
    const q2 = q * q, q3 = q2 * q;
    return k[i].v * (2 * q3 - 3 * q2 + 1) + m(i) * h * (q3 - 2 * q2 + q) + k[i + 1].v * (3 * q2 - 2 * q3) + m(i + 1) * h * (q3 - q2);
  }
}
class Track3 {
  constructor(rest) { this.a = rest.map((v) => new Track(v)); }
  key(t, v) { this.a.forEach((k, i) => k.key(t, v[i])); return this; }
  hold(t) { return this.a.map((k) => k.hold(t)); }
  at(t) { return this.a.map((k) => k.at(t)); }
}
// Rounds off a baked row of numbers without making it late.
function soften(row, seconds) {
  const s = seconds * RATE, r = Math.ceil(s * 2.5), w = []; let sum = 0;
  if (r < 1) return row.slice();
  for (let i = -r; i <= r; i++) { const g = Math.exp(-i * i / (2 * s * s)); w.push(g); sum += g; }
  return row.map((_, i) => { let v = 0; for (let j = -r; j <= r; j++) v += row[clamp(i + j, 0, row.length - 1)] * w[j + r]; return v / sum; });
}
// Follows a baked row like something with weight: late, and swinging a little past before it settles.
function trail(row, speed, damp = 0.6) {
  let x = row[0], v = 0; const dt = 1 / RATE / 4;
  return row.map((to) => { for (let i = 0; i < 4; i++) { v += (speed * speed * (to - x) - 2 * damp * speed * v) * dt; x += v * dt; } return x; });
}

// ---------- The body, for someone 1.8 m tall ----------
const B = { hipW: 0.092, hipY: -0.05, thigh: 0.435, shin: 0.425, ankle: 0.085, ball: 0.135, heel: 0.055, chestY: 0.13, shW: 0.182, shY: 0.335, neckY: 0.42, headY: 0.105, arm: 0.285, fore: 0.255, fist: 0.075 };
const STAND = B.thigh + B.shin + B.ankle - B.hipY - 0.012; // pelvis height, standing tall
export const JOINTS = ['pelvis', 'belly', 'chest', 'neck', 'head', 'arm-l', 'arm-r', 'fore-l', 'fore-r', 'hand-l', 'hand-r', 'thigh-l', 'thigh-r', 'shin-l', 'shin-r', 'foot-l', 'foot-r'];
const J = Object.fromEntries(JOINTS.map((n, i) => [n, i]));
export const BODY = B;

// Every solid piece, in Shotline's own shapes, hung on the joint it moves with.
export function pieces(c) {
  const out = [], put = (on, shape, position, color, more) => out.push({ on, shape, position, rotation: [0, 0, 0], color, ...more });
  const skin = { finish: 'skin' }, wear = { finish: 'cloth' };
  put('pelvis', 'lathe', [0, 0, 0], c.legs, { profile: [[0, -0.115], [0.07, -0.11], [0.125, -0.06], [0.142, 0], [0.13, 0.06], [0.118, 0.11]], scale: [1.12, 1, 0.82], ...wear });
  put('pelvis', 'lathe', [0, 0.075, 0], c.belt, { profile: [[0.126, 0], [0.133, 0.006], [0.133, 0.038], [0.126, 0.044]], scale: [1.12, 1, 0.84], finish: 'satin' });
  put('belly', 'lathe', [0, 0, 0], c.top, { profile: [[0.118, -0.09], [0.122, -0.03], [0.126, 0.04], [0.136, 0.1]], scale: [1.12, 1, 0.8], ...wear });
  put('chest', 'lathe', [0, 0, 0], c.top, { profile: [[0.126, -0.03], [0.142, 0.05], [0.16, 0.14], [0.17, 0.225], [0.164, 0.3], [0.118, 0.365], [0.066, 0.41], [0, 0.415]], scale: [1.12, 1, 0.74], ...wear });
  put('chest', 'capsule', [0, 0.322, -0.004], c.top, { radius: 0.066, height: 0.4, rotation: [0, 0, 90], scale: [1, 1, 0.98], ...wear }); // the line of the shoulders
  if (c.shirt) {
    put('chest', 'tube', [0, 0, 0], c.shirt, { path: [[0, 0.355, 0.068], [0, 0.28, 0.108], [0, 0.18, 0.116], [0, 0.06, 0.1], [0, -0.03, 0.094]], radii: [0.03, 0.025, 0.02, 0.018, 0.018], sides: 16, scale: [2, 1, 0.98], ...wear });
    for (const s of [1, -1]) put('chest', 'tube', [0, 0, 0], c.top, { path: [[s * 0.03, 0.415, -0.062], [s * 0.072, 0.4, -0.01], [s * 0.066, 0.355, 0.066], [s * 0.042, 0.26, 0.115], [s * 0.032, 0.14, 0.122], [s * 0.03, -0.03, 0.103]], radii: [0.02, 0.021, 0.02, 0.017, 0.012, 0.01], sides: 12, ...wear });
  }
  put('neck', 'lathe', [0, -0.03, 0], c.skin, { profile: [[0.066, 0], [0.054, 0.045], [0.053, 0.12]], ...skin });
  put('head', 'lathe', [0, 0, 0], c.skin, { profile: [[0, -0.118], [0.03, -0.113], [0.054, -0.085], [0.069, -0.035], [0.077, 0.02], [0.077, 0.065], [0.06, 0.107], [0.03, 0.124], [0, 0.127]], scale: [0.98, 1, 1.2], ...skin });
  put('head', 'sphere', [0, -0.062, 0.03], c.skin, { radius: 0.052, scale: [0.95, 0.85, 1.05], ...skin }); // jaw
  put('head', 'lathe', [0, 0, -0.01], c.hair, { profile: [[0.081, 0.03], [0.083, 0.068], [0.066, 0.112], [0.034, 0.131], [0, 0.134]], scale: [0.99, 1, 1.17], finish: 'matte', texture: 'bark' });
  put('head', 'tube', [0, 0, 0], c.skin, { path: [[0, 0.03, 0.088], [0, 0.002, 0.102], [0, -0.016, 0.108], [0, -0.022, 0.094]], radii: [0.007, 0.01, 0.014, 0.008], sides: 12, ...skin });
  put('head', 'tube', [0, 0, 0], c.skin, { path: [[-0.022, -0.051, 0.079], [0, -0.049, 0.09], [0.022, -0.051, 0.079]], radii: [0.003, 0.008, 0.003], sides: 10, ...skin });
  for (const s of [1, -1]) {
    put('head', 'sphere', [s * 0.029, 0.02, 0.0765], '#f1ece4', { radius: 0.0125, scale: [1.15, 0.5, 0.8], finish: 'satin' });
    put('head', 'sphere', [s * 0.029, 0.02, 0.0845], '#1c1410', { radius: 0.0066, scale: [1, 0.95, 0.6], finish: 'glossy' });
    put('head', 'tube', [0, 0, 0], c.hair, { path: [[s * 0.012, 0.037, 0.092], [s * 0.03, 0.043, 0.087], [s * 0.05, 0.037, 0.07]], radii: [0.003, 0.0046, 0.002], sides: 8 });
    put('head', 'sphere', [s * 0.077, 0, -0.006], c.skin, { radius: 0.02, scale: [0.4, 1.15, 0.8], ...skin });
  }
  for (const [n, s] of [['l', 1], ['r', -1]]) {
    put(`arm-${n}`, 'sphere', [0, -0.012, 0], c.sleeve, { radius: 0.063, scale: [1, 1.05, 1], ...wear });
    put(`arm-${n}`, 'lathe', [0, -B.arm, 0], c.sleeve, { profile: [[0.04, -0.02], [0.044, 0.03], [0.052, 0.12], [0.056, 0.19], [0.058, 0.27]], ...wear });
    put(`fore-${n}`, 'sphere', [0, 0, 0], c.sleeve, { radius: 0.0435, ...wear });
    put(`fore-${n}`, 'lathe', [0, -B.fore, 0], c.sleeve, { profile: [[0.031, 0.02], [0.035, 0.05], [0.045, 0.15], [0.046, 0.2], [0.042, 0.26]], ...wear });
    put(`fore-${n}`, 'lathe', [0, -B.fore, 0], c.skin, { profile: [[0.024, -0.015], [0.026, 0.01], [0.029, 0.05]], ...skin });
    put(`hand-${n}`, 'sphere', [0, -0.042, 0.002], c.skin, { radius: 0.04, scale: [0.46, 1.12, 0.95], ...skin });
    put(`hand-${n}`, 'tube', [0, 0, 0], c.skin, { path: [[-s * 0.004, -0.02, 0.026], [-s * 0.014, -0.045, 0.046], [-s * 0.02, -0.072, 0.045]], radii: [0.013, 0.0115, 0.009], sides: 10, ...skin });
    put(`thigh-${n}`, 'lathe', [0, -B.thigh, 0], c.legs, { profile: [[0.052, -0.02], [0.056, 0.04], [0.068, 0.16], [0.08, 0.29], [0.084, 0.38], [0.074, 0.45], [0, 0.49]], scale: [0.98, 1, 1.05], ...wear });
    put(`shin-${n}`, 'sphere', [0, 0, 0.004], c.legs, { radius: 0.0555, ...wear });
    put(`shin-${n}`, 'lathe', [0, -B.shin, 0], c.legs, { profile: [[0.043, 0.08], [0.046, 0.14], [0.056, 0.24], [0.058, 0.31], [0.052, 0.39], [0.05, 0.43]], scale: [1, 1, 1.04], ...wear });
    put(`shin-${n}`, 'lathe', [0, -B.shin, 0], c.boots, { profile: [[0.044, -0.03], [0.047, 0.03], [0.05, 0.12], [0.053, 0.165], [0.049, 0.172]], scale: [1, 1, 1.08], finish: 'satin' });
    // A foot in two parts would bend at the toes; the ball is where it rolls.
    put(`foot-${n}`, 'mesh', [0, 0, 0], c.boots, { ...footShape(), facets: false, finish: 'satin' });
    put(`foot-${n}`, 'box', [0, -B.ankle + 0.009, 0.062], c.sole, { size: [0.082, 0.018, 0.262], round: 0.008, finish: 'matte' });
  }
  return out;
}
function footShape() { // a boot: rings of points from heel to toe
  const rings = [[-0.068, 0.02, 0.05], [-0.06, 0.036, 0.095], [-0.02, 0.041, 0.115], [0.035, 0.04, 0.1], [0.085, 0.043, 0.073], [0.135, 0.046, 0.058], [0.175, 0.04, 0.048], [0.197, 0.02, 0.032]], n = 14, points = [], faces = [];
  rings.forEach(([z, w, h]) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, y = Math.sin(a), x = Math.cos(a); points.push([Math.sign(x) * Math.abs(x) ** 0.75 * w, -B.ankle + 0.012 + (y > 0 ? y ** 0.8 * h : 0), z]); } });
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) faces.push([r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i]);
  for (const r of [0, rings.length - 1]) { points.push([0, -B.ankle + 0.02, rings[r][0]]); for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; faces.push(r ? [a, b, points.length - 1] : [b, a, points.length - 1]); } }
  return { points, faces };
}
export const FINGERS = [0.026, 0.009, -0.009, -0.026].map((z, i) => ({ z, l: [0.036, 0.04, 0.038, 0.031][i], r: 0.0092 }));

// ---------- Recorded movement ----------
// Fits a recording (see movement-file.js) to our body: same directions for every limb, sized by leg length so planted feet stay planted.
const fitted = new WeakMap();
function fit(rec) {
  if (fitted.has(rec)) return fitted.get(rec);
  const a = rec.at, n = rec.count, gap = (p, q) => len(sub(p, q)), low = (row) => row.reduce((m, p) => Math.min(m, p[1]), 1e9);
  const leg = ['Left', 'Right'].reduce((s, d) => s + gap(a[`${d}UpLeg`][0], a[`${d}Leg`][0]) + gap(a[`${d}Leg`][0], a[`${d}Foot`][0]), 0) / 2, k = (B.thigh + B.shin) / leg;
  const sole = Math.min(low(a.LeftFoot), low(a.RightFoot)) * k, lift = Math.abs(sole - B.ankle) < 0.12 ? B.ankle - sole : 0; // their ankles may sit higher or lower than ours
  const flat = Object.fromEntries(['Left', 'Right'].map((d) => [d, Math.asin(clamp((low(a[`${d}Foot`]) - low(a[`${d}ToeBase`])) / gap(a[`${d}Foot`][0], a[`${d}ToeBase`][0]), 0, 0.9)) / RAD]));
  // Mixamo's hips, chest and head stand square in their rest pose, so their own turn is exact. Anything built differently goes by where the joints are.
  const square = (n, p, up, l, m) => { const q = qinv(rec.turns[n][0]), u = qrot(q, norm(sub(a[up][0], a[p][0]))), x = qrot(q, norm(sub(a[l][0], a[m][0]))); return u[1] > 0.88 && (n === 'Head' || x[0] > 0.8); };
  const own = { Hips: square('Hips', 'Hips', 'Spine', 'LeftUpLeg', 'RightUpLeg'), Chest: square('Chest', 'Spine', 'Neck', 'LeftArm', 'RightArm'), Head: a.HeadTop_End ? square('Head', 'Head', 'HeadTop_End', 'LeftArm', 'RightArm') : true };
  const rows = [], was = {};
  for (let i = 0; i < n; i++) {
    const g = (name) => { const p = a[name][i]; return [p[0] * k, p[1] * k + lift, p[2] * k]; }, dir = (p, q) => norm(sub(q, p));
    const frame = (left, up) => { const x = norm(sub(left, mul(up, dot(left, up)))); return basis(x, up, cross(x, up)); };
    const hl = g('LeftUpLeg'), hr = g('RightUpLeg'), hips = mul(add(hl, hr), 0.5), hipUp = dir(hips, g('Spine')), qp = own.Hips ? rec.turns.Hips[i] : frame(sub(hl, hr), hipUp);
    const sl = g('LeftArm'), sr = g('RightArm'), qc = own.Chest ? rec.turns.Chest[i] : frame(sub(sl, sr), dir(g('Spine'), g('Neck')));
    const ht = rec.turns.Head[i], qh = !own.Head ? frame(qrot(ht, [1, 0, 0]), dir(g('Head'), g('HeadTop_End'))) : ht;
    const row = { P: sub(hips, qrot(qp, [0, B.hipY, 0])), qp, qc, qh };
    for (const [m, d] of [['l', 'Left'], ['r', 'Right']]) {
      const S = g(`${d}Arm`), E = g(`${d}ForeArm`), W = g(`${d}Hand`), H = g(`${d}UpLeg`), K = g(`${d}Leg`), A = g(`${d}Foot`), O = g(`${d}ToeBase`);
      const out = (p, q, z, key, rest) => { const u = dir(p, z), v = sub(sub(q, p), mul(u, dot(sub(q, p), u))); if (len(v) > 0.012 || !was[key]) was[key] = len(v) > 0.004 ? norm(v) : rest; return was[key]; }; // a straight limb keeps the bend it had
      const toe = dir(A, O), side = cross(dir(A, K), toe), x = len(side) > 0.15 ? (was[`f${m}`] = norm(side)) : was[`f${m}`] || qrot(qp, [1, 0, 0]), q0 = basis(x, cross(toe, x), toe);
      const M = a[`${d}HandMiddle1`] && g(`${d}HandMiddle1`), M2 = M && a[`${d}HandMiddle2`] && g(`${d}HandMiddle2`), M3 = M2 && a[`${d}HandMiddle3`] && g(`${d}HandMiddle3`), hd = M ? dir(W, M) : dir(E, W);
      const bend = M2 ? Math.acos(clamp(dot(hd, M3 ? dir(M2, M3) : dir(M, M2)), -1, 1)) / RAD : 30;
      row[m] = { up: dir(S, E), fore: dir(E, W), pole: out(S, E, W, `a${m}`, qrot(qc, [0, -0.2, -1])), hd, curl: sat(bend / (M3 ? 165 : 85)), ankle: A, knee: out(H, K, A, `k${m}`, qrot(qp, [0, 0, 1])), foot: qmul(q0, turn(0, -flat[d])) };
    }
    rows.push(row);
  }
  const yaw = (q) => { const f = qrot(q, [0, 0, 1]); return Math.atan2(f[0], f[2]) / RAD; };
  let spun = 0; for (let i = 1; i < n; i++) spun += ((yaw(rows[i].qp) - yaw(rows[i - 1].qp) + 540) % 360 + 360) % 360 - 180;
  const v = { rows, n, spun, seconds: (n - 1) / RATE };
  fitted.set(rec, v); return v;
}
const PARTS = ['up', 'fore', 'pole', 'hd', 'knee'];
function between(A, Z, q) { // two moments of a recording, mixed
  const o = { P: mix3(A.P, Z.P, q), qp: slerp(A.qp, Z.qp, q), qc: slerp(A.qc, Z.qc, q), qh: slerp(A.qh, Z.qh, q) };
  for (const m of ['l', 'r']) { const a = A[m], b = Z[m]; o[m] = { ankle: mix3(a.ankle, b.ankle, q), foot: slerp(a.foot, b.foot, q), curl: mix(a.curl, b.curl, q) }; for (const n of PARTS) o[m][n] = norm(mix3(a[n], b[n], q)); }
  return o;
}
// Where the recording is at time t of the film, placed in the world. p comes from plan().
function played(p, t) {
  const c = p.fit, first = p.from * RATE, span = p.until * RATE - first, u = clamp((t - p.t0) * p.rate * RATE, 0, p.count * span - 1e-6), lap = Math.floor(u / span);
  const look = (f) => { const i = clamp(Math.floor(f), 0, c.n - 2); return between(c.rows[i], c.rows[i + 1], sat(f - i)); }, row = look(first + u - lap * span);
  const left = lap ? 1 - smooth((u - lap * span) / (0.2 * RATE * p.rate)) : 0;
  if (left > 0) { // a loop rarely ends quite where it began: carry the difference over and let it fade
    const Z = p.last || (p.last = look(first + span)), A = p.first || (p.first = look(first)), gap = sub(sub(Z.P, A.P), p.step), drift = (a, b) => slerp([0, 0, 0, 1], qmul(b, qinv(a)), left);
    row.P = add(row.P, mul(gap, left)); for (const n of ['qp', 'qc', 'qh']) row[n] = qmul(drift(A[n], Z[n]), row[n]);
    for (const m of ['l', 'r']) { row[m].ankle = add(row[m].ankle, mul(sub(sub(Z[m].ankle, A[m].ankle), p.step), left)); row[m].foot = qmul(drift(A[m].foot, Z[m].foot), row[m].foot); for (const n of PARTS) row[m][n] = norm(add(row[m][n], mul(sub(Z[m][n], A[m][n]), left))); }
  }
  const off = add(mul(p.lap, lap), p.shift), put = (v) => { const w = qrot(p.turn, add(v, off)); return [w[0] + p.x, w[1], w[2] + p.z]; };
  row.P = put(row.P); for (const n of ['qp', 'qc', 'qh']) row[n] = qmul(p.turn, row[n]);
  for (const m of ['l', 'r']) { row[m].ankle = put(row[m].ankle); row[m].foot = qmul(p.turn, row[m].foot); for (const n of PARTS) row[m][n] = qrot(p.turn, row[m][n]); }
  return row;
}

// ---------- What they do ----------
// Turns a style's key poses into the same kind of rows a recording gives.
function authored(style, about) {
  const T = {}, of = (n, i, rest) => (T[n + i] = T[n + i] || new Track(rest)), S = about.S, last = {};
  const keyAll = (n, t, v, rest) => v.forEach((x, i) => of(n, i, rest ? rest[i] : x).key(t, x));
  for (const f of ['l', 'r']) { keyAll(`f${f}`, 0, [...S[f], 0]); last[f] = [...S[f], 0]; }
  const pose = (t, v) => { for (const n in v) { const hand = /^[lr][hH]$/.test(n); if (hand) of(`w${n[0]}`, 0).key(t, n[1] === 'H' ? 1 : 0); keyAll(n, t, [].concat(v[n])); } };
  // to: [x, z, yaw]; heel: how far the heel stays up after landing; via: [time, x, height, z] on the way (or [time, x, height] when z does not change)
  const foot = (f, t0, t1, to, up = 0.06, heel = 0, via = null) => {
    const a = last[f], yaw = a[3] + ((to[2] - a[3] + 540) % 360 + 360) % 360 - 180, turnTo = Math.abs(to[2]) > 180 || via ? to[2] : yaw, b = [to[0], G + (heel ? 0.135 * Math.sin(heel * RAD) : 0), to[1], turnTo, heel], k = [0, 1, 2, 3, 4].map((i) => of(`f${f}`, i));
    k.forEach((q, i) => q.key(t0, a[i]));
    if (via) for (const v of via) { k[0].key(v[0], v[1]); k[1].key(v[0], v[2]); if (v.length > 3) k[2].key(v[0], v[3]); }
    else { const far = Math.hypot(b[0] - a[0], b[2] - a[2]); k[1].key((t0 + t1) / 2, Math.max(a[1], b[1]) + up * Math.min(1, 0.3 + far * 2)); k[4].key(t0 + (t1 - t0) * 0.35, 24 * Math.min(1, far * 2)); }
    k.forEach((q, i) => q.key(t1, b[i])); last[f] = b;
  };
  const seconds = style.make({ ...about, pose, foot }) || about.time, n = Math.round(seconds * RATE) + 1, rows = [], raw = [], L = (B.thigh + B.shin) * 0.992;
  const val = (name, t, rest, m = 3) => (T[`${name}0`] ? [...Array(m).keys()].map((i) => T[`${name}${i}`].at(t)) : rest);
  for (let i = 0; i < n; i++) {
    const t = i / RATE, P = val('p', t, [0, 0.83, 0]), qp = euler(...val('hip', t, [0, 0, 0])), qc = euler(...val('ch', t, [0, 0, 0])), qh = euler(...val('hd', t, [0, 0, 0])), f = { l: val('fl', t, null, 5), r: val('fr', t, null, 5) }, row = { P, qp, qc, qh };
    const hip = (m) => add(P, qrot(qp, [(m === 'l' ? 1 : -1) * B.hipW, B.hipY, 0]));
    for (let k = 0; k < 40; k++) { // sink until both standing legs reach
      let sink = 0; for (const m of ['l', 'r']) if (f[m][1] < 0.17) sink = Math.max(sink, len(sub(hip(m), f[m])) - L); if (sink <= 1e-4) break; P[1] -= sink * 1.1;
    }
    const C = add(P, qrot(qp, [0, B.chestY, 0]));
    raw.push({ row, C, f, t, hip });
  }
  // Which way elbows and knees point, eased so a limb that swings past straight never flicks over.
  const flatten = (list) => { const side = list.map(([d, v]) => norm(sub(v, mul(d, dot(v, d))))), e = [0, 1, 2].map((c) => soften(side.map((v) => v[c]), 0.09)); return side.map((_, i) => norm([e[0][i], e[1][i], e[2][i]])); };
  const spots = {}, ways = {};
  for (const m of ['l', 'r']) {
    const sx = m === 'l' ? 1 : -1;
    spots[m] = raw.map(({ row, C, f, t, hip }) => { const { qp, qc } = row, sh = add(C, qrot(qc, [sx * B.shW, B.shY - 0.012, 0])), w = T[`w${m}0`] ? smooth(T[`w${m}0`].at(t)) : 0, near = add(C, qrot(qc, val(`${m}h`, t, [sx * 0.2, 0.1, 0.25]))), aimed = mix3(near, val(`${m}H`, t, near), w), close = Math.max(0, 0.24 - len(sub(aimed, sh))), hand = add(aimed, mul(norm(qrot(qc, [sx * 0.35, 0, 1])), close)) /* never through the shoulder */, A = [f[m][0], f[m][1], f[m][2]], fy = f[m][3] * RAD, air = smooth((A[1] - 0.2) / 0.25); return { sh, w, hand, A, air, h: hip(m), knee: norm(add(add(mul([Math.sin(fy), 0, Math.cos(fy)], 0.7 * (1 - air)), qrot(qp, [sx * 0.12, 0, 0.6])), [0, 0.1, 0])), elbow: qrot(qc, [sx * 0.75, -0.5, -0.45]) }; });
    ways[m] = { elbow: flatten(spots[m].map((v) => [norm(sub(v.hand, v.sh)), v.elbow])), knee: flatten(spots[m].map((v) => [norm(sub(v.A, v.h)), v.knee])) };
  }
  for (let i = 0; i < n; i++) {
    const { row, f, t } = raw[i], { qp } = row;
    for (const m of ['l', 'r']) {
      const { sh, w, hand, A, air, h } = spots[m][i], a = reach(sh, hand, B.arm, B.fore, ways[m].elbow[i]), fore = norm(sub(a.end, a.mid)), floor = w * smooth((0.2 - hand[1]) / 0.1), g = reach(h, A, B.thigh, B.shin, ways[m].knee[i]), ground = euler(f[m][3], f[m][4], 0), sky = qmul(bone(norm(sub(g.end, g.mid)), g.pole), turn(0, 22));
      row[m] = { up: norm(sub(a.mid, sh)), fore, pole: a.pole, hd: norm(mix3(fore, norm(add(mul([fore[0], 0, fore[2]], 1), qrot(qp, [0, 0, -0.35]))), floor)), curl: T[`${m}c0`] ? mix(T[`${m}c0`].at(t), 0, floor) : 0.3, ankle: g.end, knee: g.pole, foot: slerp(ground, sky, air) };
    }
    rows.push(row);
  }
  return { rows, n, seconds: (n - 1) / RATE, ends: last };
}
const HITS = { ankle: ['ankl', [0, 0.03, 0], 0.05], head: ['head', [0, 0.01, 0.02], 0.1], chest: ['C', [0, 0.23, 0], 0.13], belly: ['C', [0, 0.02, 0], 0.115], ribs: ['C', [0, 0.1, 0], 0.15], leg: ['P', [0, -0.3, 0], 0.09] };

// others: everybody else in the film as they were worked out last time round, so people can aim at each other.
function plan(o, end, others = {}) {
  const s = (o.height || 1.8) / 1.8, k = 1 / s; // worked out at 1.8 m, then sized
  const zero = (...n) => Object.fromEntries(n.map((x) => [x, new Track()]));
  const T = { x: new Track(o.position[0] * k), z: new Track(o.position[2] * k), yaw: new Track(o.rotation[1]), crouch: new Track(0.012), ...zero('hips', 'chest', 'lean', 'side', 'pelvisLean', 'hipRoll', 'fwd', 'slide', 'nod', 'tip', 'guard', 'reachL', 'reachR', 'wild', 'spinl', 'spinr', 'heell', 'heelr', 'floor', 'low', 'lie', 'flop'),
    handL: new Track3([0.1, 0.33, 0.27]), handR: new Track3([-0.1, 0.33, 0.24]), elbowL: new Track(), elbowR: new Track(), wildL: new Track3([0.5, 0.25, 0.2]), wildR: new Track3([-0.5, 0.25, 0.2]), curlL: new Track(0.32), curlR: new Track(0.32), breath: new Track(1) };
  const steps = { l: [], r: [] }, looks = [{ t: -1, at: null }], aims = [], kicks = [], notes = [], plays = [], strikes = [];
  const st = { x: o.position[0] * k, z: o.position[2] * k, yaw: o.rotation[1], fight: false, feet: false, free: 0 };
  const out = (x, z, yaw, dx, dz) => [x + Math.cos(yaw * RAD) * dx + Math.sin(yaw * RAD) * dz, z - Math.sin(yaw * RAD) * dx + Math.cos(yaw * RAD) * dz];
  const stance = (f, fight, x = st.x, z = st.z, yaw = st.yaw) => {
    const sx = f === 'l' ? 1 : -1, [dx, dz, dy] = fight ? (f === 'l' ? [0.1, 0.25, -8] : [-0.13, -0.24, -42]) : [sx * 0.105, f === 'l' ? 0.02 : -0.03, sx * 9];
    return { at: out(x, z, yaw, dx, dz), yaw: yaw + dy };
  };
  const feet = { l: stance('l', false), r: stance('r', false) }, first = { l: { ...feet.l }, r: { ...feet.r } };
  const step = (f, t0, t1, to, more = {}) => { const from = feet[f], d = Math.hypot(to.at[0] - from.at[0], to.at[1] - from.at[1]); steps[f].push({ t0, t1, from: { ...from }, to, big: sat(d / 0.6), ...more }); feet[f] = to; };
  const near = (yaw, from) => from + ((yaw - from + 540) % 360 + 360) % 360 - 180;
  // Move a track: from wherever it is at t0, through each [time, value].
  const go = (name, t0, ...keys) => { T[name].hold(t0); for (const [t, v] of keys) T[name].key(t, v); };
  // Somebody else's middle, or a part of them, at time t.
  const body = (who, t) => { const b = others[who]; if (!b) return null; const j = b.joints[clamp(Math.round(t * RATE), 0, b.joints.length - 1)]; return { j, k: b.scale * k, root: mul([b.T.x.at(t), 0, b.T.z.at(t)], b.scale * k) }; };
  const toward = (who, t) => { const b = body(who, t); if (!b) return null; return Math.atan2(b.root[0] - st.x, b.root[2] - st.z) / RAD; };
  const face = (who, t, d = 0.3) => { const y = toward(who, t); if (y == null) return; const yaw = near(y, st.yaw); if (Math.abs(yaw - st.yaw) > 1.5) { go('yaw', t - d, [t, yaw]); st.yaw = yaw; } };
  const watch = (t, m) => looks.push(m.who ? { t, who: m.who } : { t, at: m.at ? m.at.map((v) => v * k) : null });
  const relax = (t, d = 0.6) => {
    go('guard', t, [t + d, 0]); go('hips', t, [t + d, 0]); go('chest', t + 0.04, [t + d + 0.1, 0]); go('lean', t, [t + d, 0]); go('crouch', t, [t + d, 0.012]); go('fwd', t, [t + d, 0]); go('nod', t, [t + d, 0]);
    go('curlL', t + 0.05, [t + d + 0.1, 0.32]); go('curlR', t, [t + d, 0.3]); st.fight = false;
  };
  const guard = (t, d = 0.45) => {
    go('guard', t, [t + d, 1]); go('hips', t, [t + d, -20]); go('chest', t + 0.05, [t + d + 0.08, -30]); go('lean', t, [t + d, 6]); go('crouch', t, [t + d, 0.045]); go('nod', t, [t + d, 5]);
    go('curlL', t, [t + d * 0.8, 1]); go('curlR', t + 0.05, [t + d, 1]); st.fight = true;
    if (!st.feet) { const t0 = Math.max(t, st.free); step('r', t0 + 0.05, t0 + 0.3, stance('r', true)); step('l', t0 + 0.33, t0 + 0.55, stance('l', true)); st.free = t0 + 0.55; st.feet = true; }
  };
  const recover = (t) => { // back to the ready pose
    go('hips', t, [t + 0.4, -20]); go('chest', t + 0.04, [t + 0.48, -30]); go('lean', t, [t + 0.42, 6]); go('side', t, [t + 0.42, 0]); go('crouch', t, [t + 0.42, 0.045]); go('nod', t, [t + 0.4, 5]); go('fwd', t, [t + 0.45, 0]);
  };
  // Where a blow should land: the front of the part that is really there at that moment.
  const target = (m, t, part, sideways = 0) => {
    if (m.at) return { at: m.at.map((v) => v * k), dir: null };
    const b = body(m.who, t); if (!b) return null;
    const dir = norm(sub(b.root, [st.x, 0, st.z])), right = [-dir[2], 0, dir[0]];
    if (m.blocked) { const f = b.j[m.blocked], c = mul(mix3(f.elbow, f.end, 0.62), b.k); return { at: sub(c, mul(dir, 0.045)), dir }; }
    if (m.dodged) return { at: add(sub([b.root[0], (part === 'head' ? 1.6 : 1.25) * b.k, b.root[2]], mul(dir, part === 'head' ? 0.09 : 0.05)), mul(right, 0)), dir };
    const [n, off, r] = HITS[part] || HITS.chest, q = n === 'head' ? b.j.qh : n === 'P' ? b.j.qp : n === 'ankl' ? [0, 0, 0, 1] : b.j.qc, c = mul(add(b.j[n], qrot(q, off)), b.k);
    return { at: add(sub(c, mul(dir, r * b.k * (sideways ? 0.45 : 1))), mul(right, sideways * r * b.k * 0.9)), dir };
  };
  const cut = (t, ease) => { // whatever they were in the middle of stops here, from exactly this pose
    const p = plays[plays.length - 1]; if (!p || p.t1 <= t || p.t0 >= t) return;
    const E = played(p, t), F = qrot(E.qp, [0, 0, 1]); p.t1 = t; if (ease) p.ease = ease;
    T.x.hold(t); T.z.hold(t); st.x = T.x.at(t); st.z = T.z.at(t); st.yaw = p.own ? p.face : near(Math.atan2(F[0], F[2]) / RAD, st.yaw); T.yaw.key(t, st.yaw); st.free = t;
    for (const f of ['l', 'r']) { const w = qrot(E[f].foot, [0, 0, 1]), to = { at: [E[f].ankle[0], E[f].ankle[2]], yaw: Math.atan2(w[0], w[2]) / RAD }; steps[f] = steps[f].filter((q) => q.t0 < t - 0.001); const q = steps[f][steps[f].length - 1]; if (q && q.t1 > t) { q.t1 = t; q.to = to; } feet[f] = to; }
  };
  const startOf = (m) => m.t - ((STYLES[m.do] && STYLES[m.do].lead) || 0);
  for (const m of o.moves.slice().sort((a, b) => startOf(a) - startOf(b))) {
    const t = ['walk', 'turn', 'step'].includes(m.do) ? Math.max(m.t, st.free) : m.t;
    const lying = plays[plays.length - 1]; if (lying && lying.t1 === Infinity && m.do !== 'look') { lying.t1 = t; if (m.do === 'rise' && lying.faceDown) notes.push(`rise at ${m.t} s: they are lying on their front, and rise only works from the back. Play a recorded get-up instead.`); }
    if (st.down && !['rise', 'look', 'play'].includes(m.do)) { notes.push(`${m.do} at ${m.t} s: they are on the floor. Add a rise first.`); continue; }
    const style = STYLES[m.do];
    if (style) {
      const t0 = startOf(m); let mid = false;
      cut(t0); // a foot already in the air finishes that step while the new move takes over; later steps are dropped
      for (const f of ['l', 'r']) { const was = steps[f].length; steps[f] = steps[f].filter((q) => q.t0 < t0 - 0.001); const q = steps[f][steps[f].length - 1]; if (q && q.t1 > t0) mid = true; if (q && (q.t1 > t0 || steps[f].length < was)) feet[f] = q.to; }
      if (m.who) face(m.who, t0 + 0.05, 0.25);
      const b = m.who && body(m.who, m.t), D = b ? Math.hypot(b.root[0] - st.x, b.root[2] - st.z) : 1.2; let yaw = b ? near(Math.atan2(b.root[0] - st.x, b.root[2] - st.z) / RAD, st.yaw) : st.yaw, far = 2;
      if (style.travel) { const to = m.to ? [m.to[0] * k, m.to[2] * k] : out(st.x, st.z, yaw, 0, D - (m.gap ?? 1.4) * k); far = Math.max(0.8, Math.hypot(to[0] - st.x, to[1] - st.z)); yaw = near(Math.atan2(to[0] - st.x, to[1] - st.z) / RAD - 90, st.yaw); }
      const inv = (w) => qrot(turn(1, -yaw), [w[0] - st.x, w[1], w[2] - st.z]), S = {}; for (const f of ['l', 'r']) { const w = inv([feet[f].at[0], G, feet[f].at[1]]); S[f] = [w[0], G, w[2], ((feet[f].yaw - yaw + 540) % 360 + 360) % 360 - 180]; }
      let hit = [0, style.part === 'ankle' ? 0.12 : 1.4, 0.8]; const adv = style.want ? clamp(D - style.want, -0.25, 0.9) : 0;
      if (style.limb && b) { const w = target(m, m.t, m.part || style.part, style.limb === 'foot' ? style.side * -0.5 : 0); if (w) { hit = inv(w.at); const from = style.limb === 'foot' ? [0, 0.79, 0.24 + adv] : [-0.1, 1.25, 0.15 + adv], d = norm(sub(hit, from)); hit = sub(hit, mul(d, style.limb === 'foot' ? 0.05 : B.fist)); } }
      const c = authored(style, { S, hit, adv, far, time: m.time || 1.6, odd: (i) => Math.sin(i * 12.9898 + (o.seed || 0) * 4.1) });
      const p = { fit: c, t0, t1: t0 + c.seconds, from: 0, until: c.seconds, rate: 1, count: 1, lap: [0, 0, 0], step: [0, 0, 0], turn: turn(1, yaw), shift: [0, 0, 0], x: st.x, z: st.z, ease: style.travel ? 0.22 : mid ? 0.26 : 0.16, own: true, face: yaw + (style.travel ? 90 : 0) };
      if (style.travel) p.face = yaw; plays.push(p); if (style.limb) strikes.push({ do: m.do, t: m.t, at: add(qrot(p.turn, hit), [st.x, 0, st.z]), limb: style.limb });
      T.x.hold(t0); T.z.hold(t0); const E = played(p, p.t1); for (let d = 0.05; d < c.seconds; d += 0.05) { const v = played(p, t0 + d).P; T.x.key(t0 + d, v[0]); T.z.key(t0 + d, v[2]); } T.x.key(p.t1, E.P[0]); T.z.key(p.t1, E.P[2]);
      go('yaw', t0, [t0 + 0.2, yaw]); st.x = E.P[0]; st.z = E.P[2]; st.yaw = yaw; relax(t0, 0.25);
      for (const f of ['l', 'r']) { const q = steps[f][steps[f].length - 1], e = E[f].ankle; step(f, Math.min(p.t1 - 0.05, Math.max(t0, q ? q.t1 : 0)), p.t1, { at: [e[0], e[2]], yaw: yaw + c.ends[f][3] }); }
      st.feet = false; st.free = p.t1; if (m.who) watch(t0, m); continue;
    }
    if (m.do !== 'look') cut(t, 0.12);
    if (m.do === 'look') watch(t, m);
    else if (m.do === 'guard') { guard(t, m.time); if (m.who) { face(m.who, t + 0.4, 0.4); watch(t, m); } }
    else if (m.do === 'relax') { relax(t, m.time); }
    else if (m.do === 'walk') {
      const to = [m.to[0] * k, m.to[2] * k], dx = to[0] - st.x, dz = to[1] - st.z, D = Math.hypot(dx, dz);
      if (D < 0.05) continue;
      if (st.fight) relax(t, 0.5);
      const v = clamp((m.speed || 1.35) * k, 0.4, 2.4), full = 0.74 * (v / 1.35) ** 0.55, n = Math.max(1, Math.round(D / full)), L = D / n, beat = L / v, yaw = near(Math.atan2(dx, dz) / RAD, st.yaw), ux = dx / D, uz = dz / D;
      const path = (d, sx, w = 0.052) => ({ at: [st.x + ux * d + uz * sx * w, st.z + uz * d - ux * sx * w], yaw: yaw + sx * 5 });
      go('yaw', t, [t + Math.max(0.3, Math.abs(yaw - st.yaw) / 160), yaw]);
      T.x.hold(t); T.z.hold(t);
      let last = t + beat * 1.35, off = t + beat * 0.55, f = m.lead === 'right' ? 'r' : 'l';
      const at = (tt, d) => { T.x.key(tt, st.x + ux * d); T.z.key(tt, st.z + uz * d); };
      for (let i = 1; i <= n; i++) {
        // No two steps alike: a few millimetres and hundredths of a second different each time.
        const odd = Math.sin(i * 12.9898 + (o.seed || 0)) * 0.5;
        step(f, off, last, path(i * L + (i < n ? odd * 0.02 : 0), f === 'l' ? 1 : -1, 0.052 + odd * 0.01), { walk: 1 });
        at(last, (i - 0.5) * L);
        off = last + beat * 0.2; f = f === 'l' ? 'r' : 'l'; if (i < n) last += beat * (1 + odd * 0.03);
      }
      const stop = last + beat * 1.2; at(stop, D); st.x = to[0]; st.z = to[1]; st.yaw = yaw; st.free = stop; st.feet = false;
      step(f, last + beat * 0.32, stop - beat * 0.05, stance(f, false), { walk: 0.6 });
      watch(t - 0.05, m.who ? m : {});
    } else if (m.do === 'step') { // a fighter's step: never crossing the feet, always facing the other one
      const d = m.time || 0.42, b = m.who && body(m.who, t + d); let to = m.to ? [m.to[0] * k, m.to[2] * k] : [st.x, st.z];
      if (b && !m.to) { const v = norm(sub([st.x, 0, st.z], b.root)); to = [b.root[0] + v[0] * (m.gap ?? 1) * k, b.root[2] + v[2] * (m.gap ?? 1) * k]; }
      const D = Math.hypot(to[0] - st.x, to[1] - st.z); if (D < 0.02) continue;
      if (!st.fight) guard(t - 0.1, 0.4);
      const fwd = Math.sin(st.yaw * RAD) * (to[0] - st.x) + Math.cos(st.yaw * RAD) * (to[1] - st.z) > 0, one = fwd ? 'l' : 'r', two = fwd ? 'r' : 'l', n = Math.max(1, Math.ceil(D / 0.5)), x0 = st.x, z0 = st.z, each = d * Math.max(1, n * 0.8) / n;
      T.x.hold(t); T.z.hold(t);
      for (let i = 1; i <= n; i++) {
        const a = t + (i - 1) * each; st.x = mix(x0, to[0], i / n); st.z = mix(z0, to[1], i / n); if (m.who) { const y = toward(m.who, a + each); if (y != null) st.yaw = near(y, st.yaw); }
        step(one, a, a + each * 0.52, stance(one, true), { glide: 1 }); step(two, a + each * 0.46, a + each * 0.98, stance(two, true), { glide: 1 });
      }
      const e = t + each * n; T.x.key(e, st.x); T.z.key(e, st.z); go('yaw', t, [e, st.yaw]); st.free = e; st.feet = true;
    } else if (m.do === 'play') { // a recorded movement
      if (!m.clip) { notes.push(`play at ${m.t} s: ${m.problem || `couldn't use ${m.file}.`}`); continue; }
      const c = fit(m.clip), from = clamp(m.from ?? 0, 0, c.seconds - 0.1), until = clamp(m.until ?? c.seconds, from + 0.1, c.seconds), rate = clamp(m.rate ?? 1, 0.1, 4), A = c.rows[Math.round(from * RATE)], Z = c.rows[Math.min(c.n - 1, Math.round(until * RATE))], lap = [Z.P[0] - A.P[0], 0, Z.P[2] - A.P[2]], far = len(lap);
      let time = m.time ?? (until - from) / rate, face = m.face ?? (m.who && toward(m.who, t)) ?? st.yaw;
      if (m.to) { // travel there: turn that way and repeat for as long as it takes
        const dx = m.to[0] * k - st.x, dz = m.to[2] * k - st.z;
        if (far < 0.25) notes.push(`play at ${m.t} s: ${m.file} stays on the spot, so it can't travel. On Mixamo, untick "In Place" before downloading.`);
        else { face = (Math.atan2(dx, dz) - Math.atan2(lap[0], lap[2])) / RAD; time = Math.hypot(dx, dz) / far * (until - from) / rate; }
      }
      face = near(face, st.yaw);
      const p = { fit: c, t0: t, t1: t + time, from, until, rate, count: Math.max(1, Math.ceil(time * rate / (until - from) - 1e-6)), lap: m.time || m.to ? lap : [0, 0, 0], step: lap, turn: turn(1, face), shift: m.at ? [0, 0, 0] : [-A.P[0], 0, -A.P[2]], x: m.at ? m.at[0] * k : st.x, z: m.at ? m.at[2] * k : st.z, ease: clamp(m.blend ?? 0.25, 0.02, 1) };
      const E = played(p, p.t1), up = qrot(E.qc, [0, 1, 0])[1], down = E.P[1] < 0.42 && up < 0.5;
      T.x.hold(t); T.z.hold(t); for (let d = 0.1; d < time; d += 0.1) { const v = played(p, t + d).P; T.x.key(t + d, v[0]); T.z.key(t + d, v[2]); }
      T.x.key(p.t1, E.P[0]); T.z.key(p.t1, E.P[2]);
      const F = qrot(E.qp, [0, 0, 1]), yaw = down ? face : near(Math.atan2(F[0], F[2]) / RAD, st.yaw); go('yaw', t, [p.t1, yaw]); st.x = E.P[0]; st.z = E.P[2]; st.yaw = yaw;
      relax(t, Math.min(0.3, time)); st.feet = false; st.free = p.t1; looks.push({ t, at: null });
      for (const f of ['l', 'r']) { const w = qrot(E[f].foot, [0, 0, 1]); steps[f] = steps[f].filter((q) => q.t1 <= t + 0.001); step(f, t, p.t1, { at: [E[f].ankle[0], E[f].ankle[2]], yaw: Math.atan2(w[0], w[2]) / RAD }); }
      for (const n of ['floor', 'lie', 'flop', 'lean', 'pelvisLean', 'low']) if (down || st.down) go(n, t, [p.t1, down ? { floor: 1, lie: 1, flop: 1, lean: -88, pelvisLean: -87, low: 0.118 }[n] : 0]);
      st.down = down;
      if (down) { p.t1 = Infinity; p.faceDown = qrot(E.qc, [0, 0, 1])[1] < 0; st.yaw = p.faceDown ? st.yaw : near(Math.atan2(-qrot(E.qc, [0, 1, 0])[0], -qrot(E.qc, [0, 1, 0])[2]) / RAD, st.yaw); T.yaw.key(t + time, st.yaw); }
      else { step('r', p.t1 + 0.12, p.t1 + 0.42, stance('r', !!m.guard)); step('l', p.t1 + 0.46, p.t1 + 0.74, stance('l', !!m.guard)); st.free = p.t1 + 0.76; st.feet = !!m.guard; if (m.guard) guard(p.t1 - 0.1, 0.45); }
      plays.push(p);
    } else if (m.do === 'turn') {
      const yaw = near(m.who ? toward(m.who, t + 0.5) ?? st.yaw : m.face, st.yaw), a = yaw - st.yaw, d = m.time || clamp(0.45 + Math.abs(a) / 200, 0.5, 1.4), fight = !!m.guard, one = a > 0 ? 'l' : 'r', two = a > 0 ? 'r' : 'l';
      // Head first (see looks), then shoulders, then hips, then feet.
      go('yaw', t + 0.06, [t + d * 0.95, yaw]);
      const c0 = T.chest.hold(t); T.chest.key(t + d * 0.38, c0 + clamp(a * 0.28, -24, 24)); T.chest.key(t + d * 1.05, 0);
      go('hips', t + 0.05, [t + d * 0.45, clamp(a * 0.1, -9, 9)], [t + d, 0]); go('crouch', t, [t + d * 0.5, 0.03], [t + d * 1.1, 0.012]);
      st.yaw = yaw; st.free = t + d * 1.02; st.feet = fight;
      watch(t - 0.12, m.who || m.at ? m : { at: mul(add([st.x, 1.6, st.z], [Math.sin(yaw * RAD) * 5, 0, Math.cos(yaw * RAD) * 5]), s) });
      step(one, t + d * 0.16, t + d * 0.55, stance(one, fight)); step(two, t + d * 0.62, t + d * 1.02, stance(two, fight));
      if (fight) guard(t + d * 0.6, 0.5);
    } else if (m.do === 'punch') { // t is the moment it lands
      const w = m.hand === 'left' ? 'L' : 'R', sg = w === 'R' ? 1 : -1, p = m.power ?? 1, quick = w === 'L' && m.kind !== 'hook', back = t - (quick ? 0.17 : 0.27), over = quick ? 0.6 : 1;
      if (!st.fight) guard(t - 0.75, 0.4);
      if (m.who) face(m.who, t);
      const hit = target(m, t, m.part || 'head'); if (!hit) continue;
      const R = T[`reach${w}`], H = T[`hand${w}`];
      go('hips', back - 0.2, [back, -20 - sg * 14 * p * over], [t - 0.035, -20 + sg * 44 * p * over], [t + 0.07, -20 + sg * 49 * p * over], [t + 0.5, -20]);
      go('chest', back - 0.17, [back + 0.05, -30 - sg * 20 * p * over], [t + 0.005, w === 'R' ? 42 * p : -30 - 40 * p * 0.35 + 12], [t + 0.1, w === 'R' ? 48 * p : -34], [t + 0.58, -30]);
      go('fwd', back - 0.2, [back, -0.055 * p * over], [t, 0.13 * p], [t + 0.09, 0.145 * p], [t + 0.6, 0.01]);
      const sink = hit.at[1] < 1.2 ? 0.14 : 0.055; go('crouch', back - 0.2, [back + 0.03, 0.03 + sink], [t + 0.02, sink], [t + 0.5, 0.045]);
      go('lean', back - 0.1, [back + 0.05, 3], [t + 0.03, 13 * p + (sink > 0.1 ? 7 : 0)], [t + 0.55, 6]);
      go('side', back, [t, sg * 4], [t + 0.5, 0]); go('nod', back, [t, 9], [t + 0.5, 5]);
      const rest = w === 'L' ? [0.1, 0.33, 0.27] : [-0.1, 0.33, 0.24]; H.hold(back - 0.12); H.key(back + 0.06, add(rest, m.kind === 'hook' ? [-sg * 0.22, -0.06, -0.08] : [-sg * 0.03, -0.07, -0.13])); H.key(t, m.kind === 'hook' ? add(rest, [-sg * 0.28, -0.02, 0.1]) : rest); H.key(t + 0.3, rest);
      R.hold(back + 0.1); R.key(t, 1); R.key(t + 0.055, 1); R.key(t + 0.36, 0);
      const O = T[`hand${w === 'R' ? 'L' : 'R'}`], g2 = w === 'R' ? [0.1, 0.33, 0.27] : [-0.1, 0.33, 0.24]; O.hold(back); O.key(t, add(g2, [0, 0.03, -0.1])); O.key(t + 0.5, g2);
      if (w === 'R') { go('spinr', back + 0.04, [t, 34], [t + 0.14, 34], [t + 0.52, 0]); go('heelr', back + 0.04, [t, 38], [t + 0.14, 38], [t + 0.52, 0]); }
      aims.push({ w, t, at: hit.at, hook: m.kind === 'hook' }); if (m.who || m.at) watch(back - 0.3, m);
    } else if (m.do === 'kick') { // t is the moment it lands; kind: round (from the side) or front (straight)
      const f = m.leg === 'left' ? 'l' : 'r', o2 = f === 'l' ? 'r' : 'l', sg = f === 'r' ? 1 : -1, round = m.kind !== 'front';
      if (!st.fight) guard(t - 0.95, 0.4);
      if (m.who) face(m.who, t - 0.05);
      const hit = target(m, t, m.part || (round ? 'ribs' : 'chest'), round ? sg : 0); if (!hit) continue;
      const Y = st.yaw * RAD, F = [Math.sin(Y), 0, Math.cos(Y)], sd = mul([Math.cos(Y), 0, -Math.sin(Y)], -sg), at = (a, b, y) => add([st.x, y, st.z], add(mul(F, a), mul(sd, b)));
      const t0 = t - (round ? 0.44 : 0.4), t1 = t + 0.5, from = feet[f], hipY = 0.93, tr = new Track3([0, 0, 0]), po = new Track3([0, 0, 0]);
      const leg = norm(sub(hit.at, at(0.04, 0.05, hipY))), C = sub(hit.at, mul(round ? leg : [leg[0], 0, leg[2]], round ? 0.06 : 0.1));
      if (!round) C[1] = hit.at[1] - 0.03;
      tr.key(t0, [from.at[0], B.ankle, from.at[1]]); po.key(t0, F);
      if (round) {
        tr.key(t - 0.23, at(-0.14, 0.4, 0.6)); po.key(t - 0.23, norm(add(add(mul(F, 0.9), mul(sd, 0.45)), [0, 0.5, 0])));
        tr.key(t - 0.09, mix3(at(0.22, 0.66, mix(0.6, hit.at[1], 0.72)), C, 0.25)); tr.key(t, C); tr.key(t + 0.045, sub(C, mul(sd, 0.05))); po.key(t, norm(add(add(mul(sd, -0.7), mul(F, 0.15)), [0, 0.65, 0]))); po.key(t + 0.06, norm(add(mul(sd, -0.7), [0, 0.65, 0])));
        tr.key(t + 0.24, at(0.32, 0.2, 0.55)); po.key(t + 0.26, norm(add(F, [0, 0.6, 0])));
      } else { tr.key(t - 0.16, at(0.24, 0.02, 0.62)); po.key(t - 0.16, norm(add(F, [0, 1, 0]))); tr.key(t, C); tr.key(t + 0.05, add(C, mul(F, 0.045))); tr.key(t + 0.24, at(0.36, 0.04, 0.55)); po.key(t + 0.24, norm(add(F, [0, 0.8, 0]))); }
      const land = stance(f, true); tr.key(t1, [land.at[0], B.ankle, land.at[1]]); po.key(t1, F);
      step(f, t0, t1, land, { kick: 1 }); kicks.push({ f, t0, t1, t, at: hit.at, tr, po, flex: round ? 48 : -8 });
      if (round) {
        const h = f === 'r' ? [8, 60, 64] : [-46, -78, -80];
        go('hips', t0 - 0.08, [t - 0.2, h[0]], [t, h[1]], [t + 0.07, h[2]], [t + 0.52, -20]); go('chest', t0 - 0.04, [t - 0.18, f === 'r' ? -22 : -38], [t, f === 'r' ? 26 : -48], [t + 0.12, f === 'r' ? 34 : -52], [t + 0.58, -30]);
        go('lean', t0, [t - 0.18, 0], [t, -15], [t + 0.1, -16], [t + 0.5, 6]); go('side', t0, [t - 0.18, -sg * 8], [t, -sg * 23], [t + 0.1, -sg * 24], [t + 0.52, 0]); go('hipRoll', t0, [t - 0.15, -sg * 12], [t, -sg * 26], [t + 0.08, -sg * 26], [t + 0.42, 0]); go('pelvisLean', t0, [t, -10], [t + 0.45, 0]);
        go(`spin${o2}`, t0 + 0.05, [t, sg * 58], [t + 0.1, sg * 60], [t + 0.5, 0]); go(`heel${o2}`, t0 + 0.05, [t - 0.1, 13], [t + 0.05, 9], [t + 0.45, 0]);
        const arm = T[`hand${f === 'r' ? 'R' : 'L'}`], g0 = f === 'r' ? [-0.1, 0.33, 0.24] : [0.1, 0.33, 0.27]; arm.hold(t0); arm.key(t + 0.02, [-sg * 0.42, 0.05, -0.12]); arm.key(t + 0.5, g0);
      } else {
        go('hips', t0 - 0.08, [t - 0.14, -20 + sg * 14], [t, -20 + sg * 34], [t + 0.07, -20 + sg * 36], [t + 0.5, -20]); go('chest', t0, [t, -26], [t + 0.5, -30]);
        go('lean', t0, [t - 0.14, 8], [t, -20], [t + 0.07, -21], [t + 0.48, 8]); go('pelvisLean', t0, [t - 0.14, -6], [t, -20], [t + 0.42, 0]); go('hipRoll', t0, [t, -sg * 6], [t + 0.4, 0]);
        go(`heel${o2}`, t0 + 0.1, [t, 11], [t + 0.35, 0]);
      }
      go('crouch', t0 - 0.1, [t0 + 0.06, 0.085], [t - 0.05, 0.03], [t + 0.5, 0.05]); go('slide', t0, [t, round ? 0.05 : 0.09], [t + 0.5, 0]);
      st.feet = true; st.free = t1; watch(t0 - 0.2, m);
    } else if (m.do === 'block') { // t is the moment the blow arrives
      const w = m.hand === 'right' ? 'R' : 'L', sx = w === 'L' ? 1 : -1, H = T[`hand${w}`], rest = w === 'L' ? [0.1, 0.33, 0.27] : [-0.1, 0.33, 0.24], low = m.low, up = low ? [sx * 0.2, 0.24, 0.2] : [sx * 0.07, 0.5, 0.27];
      if (!st.fight) guard(t - 0.6, 0.4);
      if (m.who) face(m.who, t);
      H.hold(t - 0.2); H.key(t - 0.03, up); H.key(t + 0.05, add(up, [-sx * 0.01, 0, -0.07])); H.key(t + 0.14, add(up, [0, -0.01, -0.05])); H.key(t + 0.42, rest);
      go(`elbow${w}`, t - 0.2, [t - 0.03, 1], [t + 0.14, 1], [t + 0.42, 0]);
      go('chest', t - 0.22, [t, -30 - sx * 10], [t + 0.08, -30 - sx * 17], [t + 0.45, -30]); go('lean', t - 0.2, [t, 2], [t + 0.07, low ? 10 : -5], [t + 0.42, 6]); go('side', t - 0.2, [t, low ? -sx * 9 : 0], [t + 0.4, 0]); go('nod', t - 0.2, [t, 13], [t + 0.42, 5]); go('crouch', t - 0.2, [t, 0.075], [t + 0.08, 0.09], [t + 0.45, 0.045]); go('fwd', t, [t + 0.08, low ? -0.1 : -0.05], [t + 0.45, 0]);
      if (m.shove) { // a heavy blow moves you even when you stop it
        const Y = st.yaw * RAD, d = 0.2 * m.shove; st.x -= Math.sin(Y) * d; st.z -= Math.cos(Y) * d; T.x.hold(t); T.z.hold(t); T.x.key(t + 0.26, st.x); T.z.key(t + 0.26, st.z);
        step('r', t + 0.03, t + 0.23, stance('r', true), { quick: 1 }); step('l', t + 0.2, t + 0.44, stance('l', true), { glide: 1 }); st.free = Math.max(st.free, t + 0.45);
      }
    } else if (m.do === 'dodge') { // t is the moment the blow would have landed; way: down, back, left or right (their own left or right)
      if (!st.fight) guard(t - 0.6, 0.4);
      if (m.who) face(m.who, t);
      const a = t - 0.24, sx = m.way === 'left' ? 1 : m.way === 'right' ? -1 : 0;
      if (m.way === 'back') { go('lean', a, [t, -26], [t + 0.1, -25], [t + 0.5, 6]); go('pelvisLean', a, [t, -9], [t + 0.45, 0]); go('fwd', a, [t, -0.13], [t + 0.1, -0.13], [t + 0.5, 0]); go('nod', a, [t, 14], [t + 0.5, 5]); go('crouch', a, [t, 0.09], [t + 0.5, 0.045]); go('heell', a, [t, 8], [t + 0.35, 0]); }
      else if (sx) { go('side', a, [t, -sx * 27], [t + 0.08, -sx * 27], [t + 0.45, 0]); go('lean', a, [t, 14], [t + 0.45, 6]); go('chest', a, [t, -30 + sx * 22], [t + 0.48, -30]); go('hips', a, [t, -20 + sx * 10], [t + 0.42, -20]); go('crouch', a, [t, 0.12], [t + 0.45, 0.045]); go('tip', a, [t, sx * 9], [t + 0.4, 0]); }
      else { go('crouch', a, [t - 0.02, 0.36], [t + 0.1, 0.37], [t + 0.52, 0.045]); go('lean', a, [t, 27], [t + 0.1, 29], [t + 0.52, 6]); go('pelvisLean', a, [t, 13], [t + 0.5, 0]); go('nod', a, [t, -14], [t + 0.5, 5]); go('heelr', a, [t, 30], [t + 0.5, 0]); }
    } else if (m.do === 'hit') { // t is the moment it lands; `from` points from the person toward whatever strikes them
      const b = m.who && body(m.who, t), fr = norm(m.from ? [m.from[0], 0, m.from[2]] : b ? sub(b.root, [st.x, 0, st.z]) : [0, 0, 1]), sideOn = m.sideways || 0;
      const p = m.power ?? 0.7, yaw = st.yaw * RAD, f = [Math.sin(yaw), 0, Math.cos(yaw)], l = [Math.cos(yaw), 0, -Math.sin(yaw)], blow = sideOn ? norm(add(mul(fr, 0.55), mul([-fr[2], 0, fr[0]], -sideOn))) : fr;
      const front = dot(blow, f), left = dot(blow, l), light = p < 0.45, fold = m.part === 'belly' || m.part === 'ribs', head = m.part === 'head' ? 1.35 : 1, tw = m.shoulder === 'left' ? 1 : -1, fight = !o.loose && (st.fight || !!m.who);
      if (m.who) watch(t + (light ? 0.1 : 0.45), m); else if (m.look !== false) looks.push({ t: t + 0.5, at: add([st.x, 1.45, st.z], fr) });
      go('nod', t, [t + 0.07, (fold ? 5 : -22) * p * front * head], [t + 0.24, (fold ? 26 : 13) * p * head], [t + 0.6, 10 * p], [t + 1.3, fight ? 5 : 2]); go('tip', t, [t + 0.09, -30 * p * left * head], [t + 0.35, 14 * p * left], [t + 0.9, 0]);
      go('lean', t, [t + 0.13, (fold ? 34 : -23 / head) * p * front], [t + 0.42, (fold ? 38 : -6) * p], [t + 0.72, 21 * p], [t + 1.25, fight ? 6 : 7 * p], [t + 2.1, fight ? 6 : 1]);
      go('pelvisLean', t, [t + 0.16, (fold ? -14 : 9) * p * front], [t + 0.6, 12 * p], [t + 1.4, 0]);
      go('side', t, [t + 0.14, 26 * p * left], [t + 0.55, -9 * p * (light ? 0.4 : 1) + 6 * left * p], [t + 0.95, light ? 0 : 5 * p], [t + 1.6, 0]);
      const c0 = fight ? -30 : 0, h0 = fight ? -20 : 0;
      go('chest', t, [t + 0.13, c0 + 28 * p * tw * head], [t + 0.55, c0 - 12 * p * tw], [t + 1.1, c0]); go('hips', t + 0.05, [t + 0.28, h0 + 11 * p * tw], [t + 0.9, h0]);
      go('crouch', t + 0.05, [t + 0.3, 0.045 + 0.05 * p], [t + 0.62, light ? 0.06 : 0.12 * p + 0.02], [t + 1.2, 0.05], [t + 1.9, fight ? 0.045 : 0.012]);
      go('breath', t + 0.8, [t + 1.4, 1 + 2.6 * p], [t + 5, 1.4]);
      if (light) { go('fwd', t, [t + 0.1, -0.06 * front], [t + 0.5, 0]); const g = T.guard.at(t); go('guard', t, [t + 0.12, g * 0.75], [t + 0.45, g]); continue; }
      const push = 0.72 * p, move = (tt, d) => { T.x.key(tt, st.x - blow[0] * d); T.z.key(tt, st.z - blow[2] * d); };
      T.x.hold(t); T.z.hold(t); move(t + 0.16, push * 0.3); move(t + 0.42, push * 0.78); move(t + 0.8, push * 1.06); move(t + 1.3, push);
      go('guard', t, [t + 0.3, 0]); st.fight = false;
      // Hands are left behind by the blow, fly out for balance (one higher than the other), then come down or back up to guard.
      go('wild', t, [t + 0.15, 0.95], [t + 0.75, 0.88], [t + 1.4, 0]);
      const hug = fold ? 0.55 : 1, w3 = (n, ...ks) => ks.forEach(([tt, v]) => T[n].key(tt, v));
      w3('wildL', [t - 0.01, [0.2, 0.0, 0.32]], [t + 0.17, [0.26 * hug, fold ? -0.02 : 0.2, 0.46 * (fold ? 0.6 : 1)]], [t + 0.45, [0.56 * hug, fold ? 0.1 : 0.42, 0.14]], [t + 0.78, [0.58 * hug, 0.16, 0.22]], [t + 1.3, [0.3, -0.12, 0.2]]);
      w3('wildR', [t - 0.01, [-0.2, 0.0, 0.3]], [t + 0.2, [-0.24 * hug, fold ? -0.05 : 0.1, 0.48 * (fold ? 0.55 : 1)]], [t + 0.54, [-0.6, 0.24, 0.02]], [t + 0.88, [-0.53, 0.3, 0.2]], [t + 1.4, [-0.28, -0.14, 0.18]]);
      for (const [c, d] of [['curlL', 0], ['curlR', 0.04]]) go(c, t, [t + 0.16 + d, 0.05], [t + 0.8 + d, 0.1], [t + 1.3 + d, 0.34]);
      const land = (q) => [st.x - blow[0] * push * q, st.z - blow[2] * push * q], a = sideOn ? (left > 0 ? 'r' : 'l') : m.shoulder === 'left' ? 'l' : 'r', e = a === 'l' ? 'r' : 'l', P1 = land(1.22), P2 = land(0.92);
      const one = stance(a, false, P1[0], P1[1]), two = stance(e, false, P2[0], P2[1]); one.yaw += a === 'r' ? -16 : 16; one.at = out(...one.at, st.yaw, a === 'r' ? -0.05 : 0.05, 0);
      step(a, t + 0.1, t + 0.35, one, { quick: 1 }); step(e, t + 0.4, t + 0.69, two, { quick: 1 });
      const P = land(1); st.x = P[0]; st.z = P[1]; st.feet = false;
      if (fight) { const y = m.who ? toward(m.who, t + 1.2) : null; if (y != null) { const n = near(y, st.yaw); go('yaw', t + 0.7, [t + 1.2, n]); st.yaw = n; } step('r', t + 0.8, t + 1.06, stance('r', true)); step('l', t + 1.08, t + 1.32, stance('l', true)); st.feet = true; guard(t + 0.85, 0.45); st.free = t + 1.34; }
      else { step(a, t + 1.25, t + 1.66, stance(a, false)); st.free = t + 1.7; }
    } else if (m.do === 'fall') { // knocked off their feet, onto their back
      const b = m.who && body(m.who, t), fr = norm(m.from ? [m.from[0], 0, m.from[2]] : b ? sub(b.root, [st.x, 0, st.z]) : [Math.sin(st.yaw * RAD), 0, Math.cos(st.yaw * RAD)]), yaw = near(Math.atan2(fr[0], fr[2]) / RAD, st.yaw), far = 0.98 * (m.power ?? 1);
      go('yaw', t, [t + 0.35, yaw]); const x0 = st.x, z0 = st.z, at = (d) => [x0 - fr[0] * d, z0 - fr[2] * d]; T.x.hold(t); T.z.hold(t);
      for (const [d, q] of [[0.13, 0.2], [0.4, 0.62], [0.74, 0.96], [1.15, 1]]) { const v = at(far * q); T.x.key(t + d, v[0]); T.z.key(t + d, v[1]); }
      go('lean', t, [t + 0.13, -8], [t + 0.36, 12], [t + 0.6, -14], [t + 0.76, -36], [t + 1.0, -87], [t + 1.1, -83], [t + 1.22, -88]); go('pelvisLean', t, [t + 0.16, -14], [t + 0.45, -6], [t + 0.72, -34], [t + 1.0, -84], [t + 1.3, -87]);
      go('nod', t, [t + 0.08, 22], [t + 0.7, 30], [t + 0.98, 34], [t + 1.12, -4], [t + 1.24, 7], [t + 1.5, 0]); go('side', t, [t + 0.3, 5], [t + 1, 0]); go('tip', t, [t + 0.4, -5], [t + 1.6, 9]);
      go('hips', t, [t + 0.4, 6], [t + 1, 0]); go('chest', t, [t + 0.3, 10], [t + 1, 0]); go('fwd', t, [t + 0.3, 0]); go('crouch', t, [t + 0.3, 0.12]); go('guard', t, [t + 0.18, 0]); st.fight = false; st.feet = false;
      const low = 0.8; T.low.key(t, low); T.low.key(t + 0.3, low); T.low.key(t + 0.72, 0.17); T.low.key(t + 0.8, 0.125); T.low.key(t + 0.9, 0.15); T.low.key(t + 1.05, 0.118); go('floor', t + 0.16, [t + 0.42, 1]); go('lie', t + 0.72, [t + 1.0, 1]);
      go('wild', t, [t + 0.14, 1]);
      const w3 = (n, ...ks) => ks.forEach(([tt, v]) => T[n].key(tt, v));
      w3('wildL', [t - 0.01, [0.2, 0.1, 0.3]], [t + 0.16, [0.24, 0.02, 0.47]], [t + 0.42, [0.5, 0.36, 0.25]], [t + 0.7, [0.44, -0.12, -0.24]], [t + 0.98, [0.56, 0.12, -0.04]], [t + 1.4, [0.5, 0.02, -0.06]]);
      w3('wildR', [t - 0.01, [-0.2, 0.1, 0.3]], [t + 0.19, [-0.26, 0.05, 0.46]], [t + 0.48, [-0.56, 0.3, 0.12]], [t + 0.73, [-0.42, -0.14, -0.26]], [t + 1.03, [-0.58, 0.3, -0.03]], [t + 1.5, [-0.52, 0.26, -0.06]]);
      for (const c of ['curlL', 'curlR']) go(c, t, [t + 0.16, 0.05], [t + 1, 0.05], [t + 1.7, 0.4]);
      go('breath', t + 1, [t + 1.6, 3.2], [t + 6, 1.8]);
      const E = at(far), spot = (d, sx, dy) => { const c = out(E[0], E[1], yaw, sx, d); return { at: c, yaw: yaw + dy }; };
      step('r', t + 0.1, t + 0.34, { at: out(...at(far * 0.46), yaw, -0.13, 0), yaw: yaw - 22 }, { quick: 1 });
      step('l', t + 0.36, t + 1.26, spot(0.8, 0.13, 14), { kickUp: 0.3 }); step('r', t + 0.68, t + 1.36, spot(0.74, -0.16, -20), { kickUp: 0.17 });
      go('flop', t + 0.6, [t + 1.25, 1]); st.x = E[0]; st.z = E[1]; st.yaw = yaw; st.down = true; st.free = t + 1.5; looks.push({ t: t + 0.05, at: null });
    } else if (m.do === 'rise') { // sit up, feet under, weight over the feet, then stand
      if (!st.down) { notes.push(`rise at ${m.t} s: they are already standing.`); continue; }
      const F = [Math.sin(st.yaw * RAD), 0, Math.cos(st.yaw * RAD)];
      go('nod', t, [t + 0.2, 24], [t + 0.8, 8], [t + 1.4, -8], [t + 2, 5]); go('lean', t + 0.05, [t + 0.45, -52], [t + 0.75, -14], [t + 1.1, 32], [t + 1.5, 34], [t + 2.05, 6]); go('pelvisLean', t + 0.15, [t + 0.6, -48], [t + 0.9, -16], [t + 1.25, 18], [t + 1.65, 14], [t + 2.05, 0]);
      go('tip', t, [t + 0.5, 0]); go('lie', t + 0.1, [t + 0.8, 0]); go('flop', t + 0.1, [t + 0.5, 0]); go('low', t + 0.4, [t + 0.8, 0.15], [t + 1.1, 0.3], [t + 1.35, 0.46], [t + 1.8, 0.82]); go('floor', t + 1.4, [t + 1.85, 0]); go('crouch', t, [t + 1.5, 0.1], [t + 2.1, 0.045]);
      go('side', t, [t + 0.5, 9], [t + 0.95, 7], [t + 1.5, 0]); go('chest', t, [t + 0.5, -14], [t + 1.1, -6], [t + 1.6, 0]);
      T.wildL.hold(t); T.wildL.key(t + 0.55, [0.26, 0.05, 0.36]); T.wildL.key(t + 1.0, [0.2, -0.05, 0.38]); T.wildL.key(t + 1.5, [0.17, 0.02, 0.33]);
      T.wildR.hold(t); T.wildR.key(t + 0.45, [-0.36, -0.12, -0.26]); T.wildR.key(t + 0.85, [-0.34, -0.17, -0.24]); T.wildR.key(t + 1.2, [-0.26, -0.18, 0.18]); T.wildR.key(t + 1.6, [-0.18, 0, 0.3]); go('wild', t + 1.4, [t + 1.95, 0]);
      const spot = (d, sx, dy) => ({ at: out(st.x, st.z, st.yaw, sx, d), yaw: st.yaw + dy });
      step('r', t + 0.2, t + 0.62, spot(0.36, -0.15, -20), { quick: 1 }); step('l', t + 0.42, t + 0.84, spot(0.47, 0.12, 6), { quick: 1 });
      T.x.hold(t + 0.75); T.z.hold(t + 0.75); st.x += F[0] * 0.42; st.z += F[2] * 0.42; T.x.key(t + 1.3, st.x); T.z.key(t + 1.3, st.z); st.down = false;
      const y = m.who ? toward(m.who, t + 1.8) : null; if (y != null) { const n = near(y, st.yaw); go('yaw', t + 1.3, [t + 1.85, n]); st.yaw = n; } if (m.who) watch(t + 0.4, m);
      step('r', t + 1.4, t + 1.72, stance('r', true)); step('l', t + 1.74, t + 2.02, stance('l', true)); st.feet = true; guard(t + 1.5, 0.55); st.free = t + 2.05;
    }
  }
  return { T, steps, looks, aims, kicks, notes, plays, strikes, first, scale: s, frames: Math.max(2, Math.ceil(end * RATE) + 2) };
}

// Where a foot is at time t. Between steps it does not move at all.
function footAt(list, home, t, spin, heel, flop) {
  let s = null, next = null;
  for (const q of list) { if (q.t0 <= t) s = q; else { next = q; break; } }
  const at = s ? s.to : home, r = { at: at.at, yaw: at.yaw, roll: 0, lift: 0, down: 1 };
  if (s && t < s.t1) { // swinging through
    const u = (t - s.t0) / (s.t1 - s.t0), g = s.walk ? mix(u, glide(u), 0.8) : glide(u), W = s.walk || 0, up = mix(12, 46, W) * mix(0.5, 1, s.big), toe = mix(3, 19, W) * s.big;
    r.at = [mix(s.from.at[0], s.to.at[0], g), mix(s.from.at[1], s.to.at[1], g)]; r.yaw = mix(s.from.yaw, s.to.yaw, smooth(u));
    r.roll = u < 0.5 ? mix(up, 0, smooth(u / 0.5) * 0.9) : mix(up * 0.1, -toe, smooth((u - 0.5) / 0.4));
    r.lift = Math.sin(Math.PI * u) ** 1.3 * (s.kickUp || mix(0.035, 0.07, s.quick ? 1 : s.glide ? 0 : W ? 0.1 : s.big)); r.down = 0; r.roll -= 58 * flop;
    return r;
  }
  if (s && !s.kick) r.roll = -mix(3, 19, s.walk || 0) * s.big * (1 - smooth((t - s.t1) / 0.11)) * (1 - flop); // heel first, then the sole
  if (next && !flop) { const lead = next.walk ? 0.27 : 0.16, up = mix(12, 46, next.walk || 0) * mix(0.5, 1, next.big), q = sat((t - next.t0 + lead) / lead); r.roll += up * q * q; } // the heel peels up before the foot leaves
  r.roll += heel - 58 * flop; r.yaw += spin;
  return r;
}
// The ankle, from the ball of the foot on the ground and how far the foot has rolled over it.
function ankleOf(f) {
  const q = turn(1, f.yaw), piv = f.roll >= 0 ? 0 : -(B.ball + B.heel), a = [0, B.ankle, -B.ball - piv], r = turn(0, f.roll);
  const base = add([f.at[0], f.lift, f.at[1]], qrot(q, [0, 0, B.ball])); // `at` is the spot under the ankle
  return { at: add(base, qrot(q, add([0, 0, piv], qrot(r, a)))), turn: qmul(q, r) };
}

// quick: work out the movement only, leaving hair and coat for later.
function bake(o, end, others, quick) {
  const pl = plan(o, end, others), { T, steps, looks, aims, first } = pl, N = pl.frames, F = [...Array(N).keys()], seed = o.seed || 0;
  const time = F.map((i) => i / RATE), fwdOf = (y) => [Math.sin(y * RAD), 0, Math.cos(y * RAD)];
  const feet = { l: time.map((t) => footAt(steps.l, first.l, t, T.spinl.at(t), T.heell.at(t), T.flop.at(t))), r: time.map((t) => footAt(steps.r, first.r, t, T.spinr.at(t), T.heelr.at(t), T.flop.at(t))) };
  const ank = { l: feet.l.map(ankleOf), r: feet.r.map(ankleOf) };
  for (const q of pl.kicks) for (let i = Math.ceil(q.t0 * RATE); i <= q.t1 * RATE && i < N; i++) { const w = smooth(Math.min((time[i] - q.t0) / 0.08, (q.t1 - time[i]) / 0.12)); ank[q.f][i] = { at: q.tr.at(time[i]), turn: ank[q.f][i].turn, kick: w, pole: norm(q.po.at(time[i])), flex: q.flex }; feet[q.f][i].down = 0; }
  // Recorded movement takes over smoothly, and hands back the same way.
  const rec = time.map((t) => {
    let c = null;
    for (const p of pl.plays) { // each one takes over from the one before it, or from our own movement
      if (t < p.t0 - 0.001 || t > p.t1 + p.ease) continue;
      const row = played(p, Math.min(t, p.t1)), into = smooth((t - p.t0) / p.ease + 1e-6), away = smooth((p.t1 + p.ease - t) / p.ease);
      c = c ? { w: mix(c.w, 1, into) * (t > p.t1 ? away : 1), row: between(c.row, row, into) } : { w: Math.min(into, away), row };
    }
    return c;
  });
  rec.forEach((c, i) => { if (!c) return; for (const f of ['l', 'r']) { const a = ank[f][i], e = c.row[f], far = len(sub(a.at, e.ankle)), at = mix3(a.at, e.ankle, c.w); if (feet[f][i].down) at[1] += Math.min(0.06, far * 0.3) * 4 * c.w * (1 - c.w); ank[f][i] = { at, turn: slerp(a.turn, e.foot, c.w), clip: c.w, pole: e.knee }; feet[f][i].down = 0; } });
  const yaw = soften(time.map((t) => T.yaw.at(t)), 0.05);
  // How far apart the feet are along the way they face, and which foot carries the weight.
  const apart = soften(F.map((i) => dot(sub(ank.l[i].at, ank.r[i].at), fwdOf(yaw[i]))), 0.025), rootX = soften(time.map((t) => T.x.at(t)), 0.05), rootZ = soften(time.map((t) => T.z.at(t)), 0.05);
  const pace = soften(F.map((i) => { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1); return Math.hypot(rootX[b] - rootX[a], rootZ[b] - rootZ[a]) * RATE / (b - a); }), 0.12), going = pace.map((v) => smooth((v - 0.15) / 0.7));
  const ahead = (row, s) => F.map((i) => row[clamp(i + Math.round(s * RATE), 0, N - 1)]);
  const load = soften(ahead(F.map((i) => feet.l[i].down - feet.r[i].down), 0.09), 0.075); // weight arrives over a foot just before the other one lifts
  const slow = time.map((t) => Math.sin(t * 0.83 + seed) * 0.6 + Math.sin(t * 0.47 + 1.3 + seed) * 0.4), small = time.map((t) => Math.sin(t * 1.9 + 0.7 + seed) * 0.5 + Math.sin(t * 3.1 + seed * 2) * 0.3);
  const inhale = (() => { let p = 0; return time.map((t) => { const b = T.breath.at(t); p += (1.5 + 1.1 * b) / RATE; return Math.sin(p) * (0.6 + 0.4 * b); }); })();
  const still = going.map((g) => 1 - g);
  // Pelvis: over the feet, dropping when they are apart, rising over the standing leg.
  const px = [], pz = [], py = [];
  for (const i of F) {
    const t = time[i], f = fwdOf(yaw[i]), l = [f[2], 0, -f[0]], sway = load[i] * mix(0.055, 0.026, going[i]) + slow[i] * 0.013 * still[i], ford = T.fwd.at(t) + T.slide.at(t) + 0.013 * T.guard.at(t) * Math.sin(t * 8.3 + seed * 3);
    px.push(rootX[i] + l[0] * sway + f[0] * ford); pz.push(rootZ[i] + l[2] * sway + f[2] * ford);
  }
  for (const i of F) {
    let h = STAND - T.crouch.at(time[i]) - 0.012 * going[i] - 0.012 * T.guard.at(time[i]) * (0.5 + 0.5 * Math.sin(time[i] * 8.3 + 1.2 + seed * 3));
    for (const n of ['l', 'r']) {
      const a = ank[n][i].at, sx = n === 'l' ? 1 : -1, y = yaw[i] + T.hips.at(time[i]), hx = px[i] + Math.cos(y * RAD) * sx * B.hipW, hz = pz[i] - Math.sin(y * RAD) * sx * B.hipW, d = Math.hypot(hx - a[0], hz - a[2]), L = (B.thigh + B.shin) * 0.992;
      if (feet[n][i].down) h = Math.min(h, a[1] + Math.sqrt(Math.max(0.05, L * L - d * d)) - B.hipY);
    }
    py.push(h);
  }
  const low = soften(py.map((v, i) => { let m = v; for (let j = -2; j <= 2; j++) m = Math.min(m, py[clamp(i + j, 0, N - 1)]); return m; }), 0.04).map((v, i) => mix(v, T.low.at(time[i]), smooth(T.floor.at(time[i]))));
  const step = apart.map((v) => clamp(v / 0.7, -1, 1));
  const hipYaw = F.map((i) => yaw[i] + T.hips.at(time[i]) - 6.5 * step[i] * going[i]), hipRoll = F.map((i) => T.hipRoll.at(time[i]) + 4.2 * load[i] * mix(0.8, 1, going[i]) + 1.3 * slow[i] * still[i]);
  const speedUp = soften(F.map((i) => { const a = Math.max(0, i - 6), b = Math.min(N - 1, i + 6); return (pace[b] - pace[a]) * RATE / (b - a); }), 0.08);
  const chestYaw = trail(F.map((i) => 8.5 * step[i] * going[i]), 22, 0.75).map((v, i) => yaw[i] + T.chest.at(time[i]) + v + 1.2 * small[i] * still[i]);
  const chestRoll = trail(F.map((i) => -2.4 * load[i]), 16, 0.7).map((v, i) => v + T.side.at(time[i]) - 1.1 * slow[i] * still[i]);
  const chestLean = F.map((i) => T.lean.at(time[i]) + 3.2 * going[i] + clamp(speedUp[i] * 2.2, -6, 7) - 0.9 * inhale[i]);
  // Arms swing from the shoulder against the legs, a little late, the elbow later still.
  const swing = { l: trail(F.map((i) => -step[i] * going[i]), 13, 0.62), r: trail(F.map((i) => step[i] * going[i]), 12.2, 0.62) };
  const bend = { l: trail(swing.l, 11, 0.6), r: trail(swing.r, 10.4, 0.6) };
  // Where they look: eyes and head get there first.
  const gaze = F.map(() => null);
  looks.sort((a, b) => a.t - b.t);
  for (const i of F) { let j = 0; while (j + 1 < looks.length && looks[j + 1].t <= time[i]) j++; const w = others && others[looks[j].who]; gaze[i] = w ? mul(w.joints[Math.min(i, w.joints.length - 1)].head, w.scale / pl.scale) : looks[j].at; }
  const headYaw = [], headPitch = [];
  for (const i of F) {
    const at = gaze[i], eye = [px[i], low[i] + 0.72, pz[i]];
    if (!at) { headYaw.push(yaw[i]); headPitch.push(3); continue; }
    const d = sub(at, eye); let y = Math.atan2(d[0], d[2]) / RAD; y = yaw[i] + ((y - yaw[i] + 540) % 360 + 360) % 360 - 180;
    headYaw.push(y); headPitch.push(clamp(-Math.atan2(d[1], Math.hypot(d[0], d[2])) / RAD, -35, 40));
  }
  const hy = trail(headYaw, 13, 0.92), hp = trail(headPitch, 12, 0.92);

  const pose = new Float32Array(N * JOINTS.length * 7), curl = new Float32Array(N * 2), S = pl.scale, wrist = { l: [], r: [] };
  const set = (i, j, p, q) => { const b = (i * JOINTS.length + J[j]) * 7; pose.set([p[0] * S, p[1] * S, p[2] * S, q[0], q[1], q[2], q[3]], b); };
  const joints = [];
  for (const i of F) {
    const t = time[i], c = rec[i], cw = c ? c.w : 0; let P = [px[i], low[i], pz[i]], qp = euler(hipYaw[i], T.pelvisLean.at(t) + 2.5 * going[i] + T.lean.at(t) * 0.25 * (1 - T.floor.at(t)), hipRoll[i]);
    let qc = euler(chestYaw[i], chestLean[i], chestRoll[i]);
    if (c) { P = mix3(P, c.row.P, cw); qp = slerp(qp, c.row.qp, cw); qc = slerp(qc, c.row.qc, cw); }
    const C = add(P, qrot(qp, [0, B.chestY, 0]));
    set(i, 'pelvis', P, qp); set(i, 'belly', add(P, qrot(slerp(qp, qc, 0.35), [0, 0.1, 0])), slerp(qp, qc, 0.55)); set(i, 'chest', C, qc);
    const neck = add(C, qrot(qc, [0, B.neckY - 0.025, -0.006])), up1 = euler(clamp(hy[i], chestYaw[i] - 72, chestYaw[i] + 72) + 1.6 * small[i] * still[i], hp[i] + T.nod.at(t) + 0.8 * slow[i], T.tip.at(t) - chestRoll[i] * 0.15 + 1.4 * slow[i] * still[i]), lie = smooth(T.lie.at(t)); let qh = lie > 0 ? slerp(up1, qmul(qc, euler(0, T.nod.at(t) + 6, T.tip.at(t))), lie) : up1; if (c) qh = slerp(qh, c.row.qh, cw); const qn = slerp(qc, qh, 0.5);
    const head = add(add(neck, qrot(qn, [0, 0.062, 0.012])), qrot(qh, [0, B.headY, 0.012]));
    set(i, 'neck', neck, qn); set(i, 'head', head, qh);
    const row = { P, qp, C, qc, head, qh };
    for (const n of ['l', 'r']) {
      const sx = n === 'l' ? 1 : -1, W = n.toUpperCase(), shrug = 0.006 * inhale[i];
      const sh = add(C, qrot(qc, [sx * B.shW, B.shY - 0.012 + shrug, 0.012 * swing[n][i]]));
      // Hanging arm
      const a = (4 + 24 * swing[n][i] + (swing[n][i] < 0 ? 4 * swing[n][i] : 0) + 2 * small[i] * sx * still[i]) * RAD, e = (17 + 5 * sx * slow[i] * still[i] + 17 * Math.max(-0.35, bend[n][i])) * RAD, out = (8 + 1.5 * slow[i]) * RAD;
      const qa = euler(mix(yaw[i], chestYaw[i], 0.75), chestLean[i] * mix(0.35, 1, sat(T.floor.at(t))), chestRoll[i] * 0.3), up = [sx * Math.sin(out) * B.arm, -Math.cos(a) * Math.cos(out) * B.arm, Math.sin(a) * B.arm], lo = [-sx * 0.03, -Math.cos(a + e) * B.fore, Math.sin(a + e) * B.fore];
      let hand = add(sh, qrot(qa, add(up, lo))), pole = qrot(qa, [sx * 0.25, -0.1, -1]);
      // Hands up
      const g = smooth(T.guard.at(t)), bob = [0, 0.006 * small[i] + 0.004 * inhale[i], 0.006 * slow[i]];
      if (g > 0) { const q = euler(mix(yaw[i], chestYaw[i], 0.6), chestLean[i] * 0.5, 0); hand = mix3(hand, add(C, qrot(q, add(T[`hand${W}`].at(t), bob))), g); const eb = T[`elbow${W}`].at(t); pole = mix3(pole, qrot(q, mix3([sx * 0.55, -1, -0.15], [sx * 0.5, -1, 0.5], eb)), g); }
      const w = smooth(T.wild.at(t)); if (w > 0) { hand = mix3(hand, add(C, qrot(qa, T[`wild${W}`].at(t))), w); pole = mix3(pole, qrot(qa, [sx * 0.35, -0.75, -0.6]), w); }
      const r = T[`reach${W}`].at(t); let straight = 0;
      if (r > 0) {
        const aim = aims.filter((q) => q.w === W).reduce((b, q) => (!b || Math.abs(q.t - t) < Math.abs(b.t - t) ? q : b), null), dir = norm(sub(aim.at, sh));
        hand = mix3(hand, sub(aim.at, mul(dir, B.fist)), r); pole = mix3(pole, qrot(qc, aim.hook ? [sx * 1, 0.1, -0.2] : [sx * 0.8, -0.6, 0]), r); straight = r;
      }
      const cr = c && c.row[n]; if (cr) { hand = mix3(hand, add(add(sh, mul(cr.up, B.arm)), mul(cr.fore, B.fore)), cw); pole = mix3(norm(pole), cr.pole, cw); }
      if (hand[1] < 0.045) hand = [hand[0], 0.045, hand[2]]; // hands rest on the floor, not in it
      row[n] = { sh, hand, pole: norm(pole), straight, clip: cw, hd: cr && cr.hd }; wrist[n].push(hand);
    }
    joints.push(row);
    curl[i * 2] = mix(T.curlL.at(t), c ? c.row.l.curl : 0, cw); curl[i * 2 + 1] = mix(T.curlR.at(t), c ? c.row.r.curl : 0, cw);
  }
  // Hands travel in soft curves; a punch keeps its snap.
  for (const n of ['l', 'r']) {
    const soft = [0, 1, 2].map((c) => soften(wrist[n].map((v) => v[c]), 0.035)), late = [0, 1, 2].map((c) => trail(wrist[n].map((v) => v[c]), 26, 0.55));
    // Which way each elbow points. Near the floor it swings round to point up and out, slowly, so it never flicks over.
    const sx = n === 'l' ? 1 : -1, ways = joints.map((g, i) => { const r = g[n], d = norm(sub(r.hand, r.sh)), low = T.floor.at(time[i]) * smooth((0.6 - r.sh[1]) / 0.4), v = add(r.pole, mul(add(qrot(g.qc, [sx * 0.5, 0, 0]), [0, 1.4, 0]), low)); return norm(sub(v, mul(d, dot(v, d)))); }), easy = [0, 1, 2].map((c) => soften(ways.map((v) => v[c]), 0.11));
    for (const i of F) {
      const r = joints[i][n], target = mix3([soft[0][i], soft[1][i], soft[2][i]], r.hand, Math.max(smooth(r.straight * 2), r.clip)); const a = reach(r.sh, target, B.arm, B.fore, norm(mix3(r.pole, [easy[0][i], easy[1][i], easy[2][i]], Math.max(sat(T.floor.at(time[i]) * 4) * (1 - r.clip), sat(6 * r.clip * (1 - r.clip))))));
      const front = mul(a.pole, -1);
      const d1 = norm(sub(a.mid, r.sh)), d2 = norm(sub(a.end, a.mid)); let q2 = bone(d2, front);
      set(i, `arm-${n}`, r.sh, bone(d1, front)); set(i, `fore-${n}`, a.mid, q2);
      const drag = mul(sub([late[0][i], late[1][i], late[2][i]], target), (1 - r.straight) * 2.2), own = norm(add(d2, drag.map((v) => clamp(v, -0.5, 0.5)))), hd = r.hd ? norm(mix3(own, r.hd, r.clip)) : own;
      set(i, `hand-${n}`, a.end, bone(hd, front)); r.end = a.end; r.elbow = a.mid;
    }
  }
  for (const i of F) for (const n of ['l', 'r']) {
    const r = joints[i], sx = n === 'l' ? 1 : -1, hip = add(r.P, qrot(r.qp, [sx * B.hipW, B.hipY, 0])), a = ank[n][i], f = fwdOf(feet[n][i].yaw), own = norm(add(add(mul(f, 0.6), qrot(r.qp, [sx * 0.08, 0, 0.5])), [0, 0.12 + 1.1 * smooth(T.floor.at(time[i])), 0])), k = reach(hip, a.at, B.thigh, B.shin, a.kick || a.clip ? norm(mix3(own, a.pole, a.kick || a.clip)) : own);
    set(i, `thigh-${n}`, hip, bone(norm(sub(k.mid, hip)), k.pole)); set(i, `shin-${n}`, k.mid, bone(norm(sub(k.end, k.mid)), k.pole)); const qs = bone(norm(sub(k.end, k.mid)), k.pole); set(i, `foot-${n}`, k.end, a.kick ? slerp(a.turn, qmul(qs, turn(0, a.flex)), a.kick) : a.turn);
    r[`hip${n}`] = hip; r[`knee${n}`] = k.mid; r[`ank${n}`] = k.end; r[`gap${n}`] = len(sub(k.end, a.at)); r[`foot${n}`] = a.turn; r[`bend${n}`] = k.pole;
  }
  const out = { frames: N, pose, curl, scale: S, joints, feet, T, aims, kicks: pl.kicks, strikes: pl.strikes, notes: pl.notes };
  if (quick) return out;
  out.braids = o.braids ? hang(joints, S, o.braids) : null;
  out.coat = o.coat ? cloth(joints, S, o.coatLength || 0.6) : null;
  return out;
}

// Everybody in the film together. A blow aimed at somebody finds where they really are, and they react: they block it or dodge it
// if they were told to at that moment, and otherwise it lands. Worked out a few times over, because each depends on the other.
export function bakeAll(people, end) {
  const cast = people.map((o) => ({ ...o, moves: o.moves.map((m) => ({ ...m })) })), byId = Object.fromEntries(cast.map((o) => [o.id, o]));
  for (const o of cast) for (const m of o.moves.slice()) {
    const style = STYLES[m.do]; if (!(['punch', 'kick'].includes(m.do) || (style && style.limb)) || !m.who || !byId[m.who]) continue;
    const v = byId[m.who], guard = v.moves.find((d) => (['block', 'dodge'].includes(d.do) || (STYLES[d.do] && STYLES[d.do].evade)) && Math.abs(d.t - m.t) < 0.2), kick = m.do === 'kick', part = m.part || (style ? style.part : kick ? (m.kind === 'front' ? 'chest' : 'ribs') : 'head');
    if (guard) { guard.t = m.t; guard.who = guard.who || o.id; if (guard.do === 'block') { m.blocked = guard.hand === 'right' ? 'r' : 'l'; if (part !== 'head') guard.low = true; if (kick) guard.shove = guard.shove ?? 1; } else m.dodged = true; continue; }
    if (m.lands === false) continue;
    const right = kick ? m.leg !== 'left' : m.hand !== 'left', power = m.force ?? (style ? style.force : kick ? 0.8 : right ? 0.6 : 0.35);
    v.moves.push(m.drop || m.do === 'sweep' ? { do: 'fall', t: m.t, who: o.id, power: 1 } : { do: 'hit', t: m.t, who: o.id, power, part, shoulder: right ? 'left' : 'right', sideways: style ? style.side : kick && m.kind !== 'front' ? (right ? 1 : -1) : 0 });
  }
  let last = {};
  // Every exchange depends on the one before it, so keep going until nobody moves any more.
  if (cast.length > 1) for (let i = 0; i < 40; i++) {
    let moved = i ? 0 : 1; const now = { ...last };
    for (const o of cast) { const b = now[o.id] = bake(o, end, now, true), was = last[o.id]; if (was) for (let f = 0; f < b.frames; f += 6) moved = Math.max(moved, len(sub(b.joints[f].head, was.joints[f].head)), len(sub(b.joints[f].l.end, was.joints[f].l.end)), len(sub(b.joints[f].r.end, was.joints[f].r.end))); }
    last = now; if (moved < 0.002) break;
  }
  return cast.map((o) => {
    const b = bake(o, end, last, false);
    for (const m of o.moves) if (m.who && (!byId[m.who] || m.who === o.id)) b.notes.push(`${m.do} at ${m.t} s: there is nobody else called "${m.who}".`);
    return b;
  });
}
export const bakeOne = (o, end) => bakeAll([o], end)[0];

// ---------- Things that hang ----------
// Points joined by threads that fall, get dragged about and bump into the body.
// The loops below run millions of times, so they work on flat rows of numbers.
function pushOut(P, i, l) { // keep a point outside a limb: l = [ax, ay, az, bx-ax, by-ay, bz-az, 1/length squared, radius]
  const x = P[i] - l[0], y = P[i + 1] - l[1], z = P[i + 2] - l[2]; let q = (x * l[3] + y * l[4] + z * l[5]) * l[6]; q = q < 0 ? 0 : q > 1 ? 1 : q;
  const dx = x - l[3] * q, dy = y - l[4] * q, dz = z - l[5] * q, d = dx * dx + dy * dy + dz * dz, r = l[7];
  if (d >= r * r || d < 1e-12) return false;
  const k = r / Math.sqrt(d) - 1; P[i] += dx * k; P[i + 1] += dy * k; P[i + 2] += dz * k; return true;
}
const limb = (a, b, r) => { const d = sub(b, a); return [...a, ...d, 1 / (dot(d, d) || 1), r]; };
function fall(P, O, from, to, keep, g) { for (let i = from; i < to; i++) { const p = P[i], v = (p - O[i]) * keep; O[i] = p; P[i] = p + v - (i % 3 === 1 ? g : 0); } }
const SUBS = 3;

function hang(joints, S, how) {
  const n = how.count, rows = Math.max(3, how.rows || 6), seg = (how.length || 0.34) / rows, roots = [], row = (rows + 1) * 3, size = n * row, P = new Float64Array(size), dt = 1 / RATE / SUBS;
  for (let i = 0; i < n; i++) { const a = mix(-70, 70, n > 1 ? i / (n - 1) : 0.5) * RAD; roots.push({ at: [Math.sin(a) * 0.079, 0.04 + 0.03 * Math.cos(a * 1.4), -0.014 - Math.cos(a) * 0.086], l: seg * (0.88 + 0.24 * Math.abs(Math.sin(i * 7.3))), a }); }
  roots.forEach((r, i) => { const b = add(joints[0].head, qrot(joints[0].qh, r.at)); for (let j = 0; j <= rows; j++) P.set([b[0], b[1] - j * r.l, b[2]], i * row + j * 3); });
  const O = P.slice(), data = new Float32Array(joints.length * size);
  const go = (A, G, q) => {
    const head = mix3(A.head, G.head, q), qh = slerp(A.qh, G.qh, q), C = mix3(A.C, G.C, q), qc = slerp(A.qc, G.qc, q);
    const body = [limb(add(head, qrot(qh, [0, -0.03, 0.01])), add(head, qrot(qh, [0, 0.045, -0.002])), 0.092), limb(add(C, qrot(qc, [0, 0.3, -0.005])), add(C, qrot(qc, [0, 0.02, 0])), 0.14), limb(mix3(A.l.sh, G.l.sh, q), mix3(A.r.sh, G.r.sh, q), 0.078)];
    fall(P, O, 0, size, 0.972, 11.5 * dt * dt); // rope-heavy: they swing once or twice and settle
    roots.forEach((r, i) => {
      const base = add(head, qrot(qh, r.at)), off = add(base, mul(norm(qrot(qh, [Math.sin(r.a) * 0.8, -1.5, -Math.cos(r.a) * 0.8])), r.l)), s0 = i * row;
      for (let it = 0; it < 6; it++) {
        P[s0] = base[0]; P[s0 + 1] = base[1]; P[s0 + 2] = base[2];
        for (let c = 0; c < 3; c++) P[s0 + 3 + c] += (off[c] - P[s0 + 3 + c]) * 0.4;
        for (let j = 1; j <= rows; j++) {
          const a = s0 + (j - 1) * 3, b = a + 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1, e = (d - r.l) / d, w = j === 1 ? 1 : 0.5;
          P[b] -= x * e * w; P[b + 1] -= y * e * w; P[b + 2] -= z * e * w; if (j > 1) { P[a] += x * e * 0.5; P[a + 1] += y * e * 0.5; P[a + 2] += z * e * 0.5; }
          if (j > 2) { const m = s0 + (j - 2) * 3; for (let c = 0; c < 3; c++) P[a + c] += ((P[m + c] + P[b + c]) / 2 - P[a + c]) * 0.025; } // a little stiffness, so they never kink
          for (const l of body) pushOut(P, b, l);
        }
      }
    });
  };
  for (let w = 0; w < 180; w++) go(joints[0], joints[0], 0);
  joints.forEach((g, f) => { if (f) for (let s = 1; s <= SUBS; s++) go(joints[f - 1], g, s / SUBS); for (let i = 0; i < size; i++) data[f * size + i] = P[i] * S; });
  return { data, count: n, rows, radius: (how.radius || 0.0125) * S };
}
function cloth(joints, S, length) {
  const cols = 27, rows = 11, gap = 14 * RAD, seg = length / rows, id = (c, r) => r * cols + c, total = cols * (rows + 1), size = total * 3, P = new Float64Array(size), dt = 1 / RATE / SUBS;
  const ang = (c) => gap + (Math.PI * 2 - gap * 2) * c / (cols - 1), wide = (r) => 1 + 0.5 * r / rows;
  const rest = (i) => { const c = i % cols, r = Math.floor(i / cols), a = ang(c); return [Math.sin(a) * 0.162 * wide(r), 0.1 - r * seg, Math.cos(a) * 0.126 * wide(r)]; };
  for (let i = 0; i < total; i++) P.set(add(joints[0].P, qrot(joints[0].qp, rest(i))), i * 3);
  const O = P.slice(), A3 = [], B3 = [], L0 = [], K = [], WA = [], WB = [];
  const tie = (a, b, k) => { A3.push(a * 3); B3.push(b * 3); L0.push(len(sub(rest(a), rest(b)))); K.push(k); WA.push(a < cols ? 0 : b < cols ? 1 : 0.5); WB.push(b < cols ? 0 : a < cols ? 1 : 0.5); };
  for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) {
    if (r < rows) tie(id(c, r), id(c, r + 1), 1); if (r && c < cols - 1) tie(id(c, r), id(c + 1, r), 0.8);
    if (r < rows && c < cols - 1) { tie(id(c, r), id(c + 1, r + 1), 0.25); tie(id(c + 1, r), id(c, r + 1), 0.25); }
    if (r < rows - 1) tie(id(c, r), id(c, r + 2), 0.16); if (r && c < cols - 2) tie(id(c, r), id(c + 2, r), 0.1);
  }
  const ta = Int32Array.from(A3), tb = Int32Array.from(B3), t0 = Float64Array.from(L0), tk = Float64Array.from(K), wa = Float64Array.from(WA), wb = Float64Array.from(WB), n = ta.length, pins = [...Array(cols).keys()].map(rest);
  const data = new Float32Array(joints.length * size);
  const go = (A, G, q) => {
    const at = (k) => mix3(A[k], G[k], q), hips = at('P'), qp = slerp(A.qp, G.qp, q), on = (v) => add(hips, qrot(qp, v));
    const body = [limb(on([0.055, -0.03, 0]), on([-0.055, -0.03, 0]), 0.118), limb(on([0.045, 0.06, 0]), on([-0.045, 0.06, 0]), 0.112)];
    for (const s of ['l', 'r']) { const k = at(`knee${s}`), e = mix3(A[s].end, G[s].end, q); body.push(limb(at(`hip${s}`), k, 0.094), limb(k, at(`ank${s}`), 0.072), limb(e, add(e, [0, -0.06, 0]), 0.045)); }
    fall(P, O, cols * 3, size, 0.975, 9.8 * dt * dt);
    pins.forEach((v, c) => P.set(on(v), c * 3));
    for (let it = 0; it < 7; it++) {
      for (let i = 0; i < n; i++) {
        const a = ta[i], b = tb[i], x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], l = Math.sqrt(x * x + y * y + z * z) || 1, e = (l - t0[i]) / l * tk[i], u = e * wa[i], v = e * wb[i];
        P[a] += x * u; P[a + 1] += y * u; P[a + 2] += z * u; P[b] -= x * v; P[b + 1] -= y * v; P[b + 2] -= z * v;
      }
      if (it % 2 === 0) for (let i = cols * 3; i < size; i += 3) {
        let hit = false; for (const l of body) hit = pushOut(P, i, l) || hit;
        if (hit) for (let c = 0; c < 3; c++) O[i + c] += (P[i + c] - O[i + c]) * 0.06; // cloth rubs on what it touches
        if (P[i + 1] < 0.02) P[i + 1] = 0.02;
      }
    }
  };
  for (let w = 0; w < 240; w++) go(joints[0], joints[0], 0);
  joints.forEach((g, f) => { if (f) for (let s = 1; s <= SUBS; s++) go(joints[f - 1], g, s / SUBS); for (let i = 0; i < size; i++) data[f * size + i] = P[i] * S; });
  const index = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols - 1; c++) index.push(id(c, r), id(c, r + 1), id(c + 1, r), id(c + 1, r), id(c, r + 1), id(c + 1, r + 1));
  return { data, points: total, index, cols, rows };
}
