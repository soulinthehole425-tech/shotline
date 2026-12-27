// Looks over finished movement and says what is wrong with it, and when: hips that drop, a leg that looks straight while it lifts over something,
// feet that slide, and body parts that go through things. It only reads the finished joints, so it can check anybody, however they were moved.
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const qrot = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); };
const angle = (a, b) => Math.acos(Math.min(1, Math.max(-1, dot(a, b) / ((len(a) * len(b)) || 1)))) * 180 / Math.PI;
// How bent a knee is: 180 is straight. With a camera, how bent it looks from there: how far the knee sits off the line from hip to ankle in the picture.
// A knee pointing right at the camera sits on that line, so the leg looks straight however much it is bent.
export function kneeAngle(hip, knee, ankle, eye) {
  if (!eye) return angle(sub(hip, knee), sub(ankle, knee));
  const v = sub(knee, eye), n = mul(v, 1 / (len(v) || 1)), flat = (a) => sub(a, mul(n, dot(a, n))), a = flat(sub(hip, knee)), b = flat(sub(ankle, knee)), line = sub(b, a), L = len(line);
  if (L < 0.12) return 0; // folded right up, or seen from the end
  const u = Math.min(1, Math.max(0, -dot(a, line) / (L * L))), off = len(add(a, mul(line, u)));
  return 180 - 2 * Math.atan2(off, L / 2) * 180 / Math.PI;
}
// Points down a leg, with how thick it is there: [name, point, radius].
export function legPoints(hip, knee, ankle, foot, k = 1) {
  const on = (z, y = -0.045) => add(ankle, qrot(foot, [0, y * k, z * k])), part = (a, b, q) => add(a, mul(sub(b, a), q));
  return [['foot', on(-0.045), 0.036 * k], ['foot', on(0.05), 0.036 * k], ['foot', on(0.15, -0.058), 0.026 * k], ['shin', part(knee, ankle, 0.75), 0.045 * k], ['shin', part(knee, ankle, 0.4), 0.052 * k], ['knee', knee, 0.054 * k], ['thigh', part(hip, knee, 0.7), 0.062 * k], ['thigh', part(hip, knee, 0.42), 0.07 * k]];
}
// joint(i, name) -> { p, q } for frame i. seated(t), busy(t): times when hips are meant to be low, or a leg is meant to be straight (a kick).
export function checkMovement({ frames, rate = 60, size = 1, joint, solids = [], eye = null, seated = () => false, busy = () => false, lifting = null }) {
  const found = [], k = size, every = 2, spans = {};
  const mark = (key, i, amount, say) => { const s = spans[key]; if (s && i - s.last <= 12) { s.last = i; if (amount > s.worst) { s.worst = amount; s.at = i; } } else { spans[key] = { first: i, last: i, worst: amount, at: i, say, key }; found.push(spans[key]); } };
  const hips = [], near = [];
  for (let i = 0; i < frames; i++) hips.push(joint(i, 'pelvis').p[1]);
  // The floor, big rooms the person stands inside, and things nowhere near them are left out.
  for (const s of solids) { const c = s.corners(0), hi = Math.max(...c.map((v) => v[1])); if (!s.moves && hi < 0.03) continue; let close = false, inside = 0, n = 0; for (let i = 0; i < frames; i += 10) { const d = s.d(joint(i, 'pelvis').p, i / rate); if (d < 1.3 * k) close = true; n++; if (d < -0.12 * k) inside++; } if (close && inside < n * 0.5) near.push(s); }
  const planted = { l: null, r: null };
  for (let i = 0; i < frames; i++) {
    const t = i / rate, sit = seated(t), act = busy(t);
    if (!sit && !act) { // compare with how high the hips were just before and will be just after
      let before = 0, after = 0; for (let j = 6; j <= rate * 0.8; j += 3) { before = Math.max(before, hips[Math.max(0, i - j)]); after = Math.max(after, hips[Math.min(frames - 1, i + j)]); }
      const drop = Math.min(before, after) - hips[i]; if (drop > 0.095 * k) mark('hips', i, drop, (w) => `the hips drop ${Math.round(w * 100)} cm, which looks like a crouch.`);
    }
    for (const n of ['l', 'r']) {
      const side = n === 'l' ? 'left' : 'right', hip = joint(i, `thigh-${n}`).p, knee = joint(i, `shin-${n}`).p, f = joint(i, `foot-${n}`), ankle = f.p;
      // A foot is down while the ball of it touches the floor. It may turn there, but not travel.
      const ball = add(ankle, qrot(f.q, [0, -0.085 * k, 0.135 * k])), was = planted[n];
      if (ball[1] < 0.014 * k && ball[1] > -0.05) { if (was && i - was.i === 1) { const d = Math.hypot(ball[0] - was.p[0], ball[2] - was.p[2]); was.i = i; const step = Math.hypot(ball[0] - was.q[0], ball[2] - was.q[2]) * rate; was.q = ball; if (step > 0.9 * k) planted[n] = { i, p: ball, q: ball }; else if (d > 0.03 * k) mark(`slide-${n}`, i, d, (w) => `the ${side} foot slides ${Math.round(w * 100)} cm while it is on the ground.`); } else planted[n] = { i, p: ball, q: ball }; } else planted[n] = null;
      if (lifting ? lifting(t, n) : ankle[1] > 0.32 * k && !act && !sit) {
        const real = kneeAngle(hip, knee, ankle), seen = eye && eye(t) ? kneeAngle(hip, knee, ankle, eye(t)) : 0;
        if (real > 152) mark(`straight-${n}`, i, real, (w) => `the ${side} leg is nearly straight (${Math.round(w)} degrees) while it lifts, which looks like a kick.`);
        else if (seen > 150) mark(`seen-${n}`, i, seen, (w) => `the ${side} knee is bent, but from this camera the leg looks straight (${Math.round(w)} degrees).`);
      }
      if (i % every === 0) for (const s of near) for (const [what, p, r] of legPoints(hip, knee, ankle, f.q, k)) {
        const deep = r - s.d(p, t); if (deep > (what === 'thigh' ? sit ? 0.075 : 0.035 : 0.016) * k) mark(`in-${n}-${what}-${s.top}`, i, deep, (w) => `the ${side} ${what} goes ${Math.max(1, Math.round(w * 100))} cm into ${s.top}.`);
      }
    }
  }
  return found.filter((s) => s.key.startsWith('seen') ? s.last - s.first >= rate * 0.09 : true).map((s) => ({ t: s.at / rate, from: s.first / rate, to: s.last / rate, kind: s.key.split('-')[0], worst: s.worst, say: s.say(s.worst) })).sort((a, b) => a.t - b.t);
}
