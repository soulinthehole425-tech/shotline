// Getting a leg over something: off a bike, or across a wall, a fence or a step. Written as key poses, like fight-styles.js.
// The knee bends deep and points outward, the foot stays near the hips and only just clears, and the weight is on the other foot first.
// Own space at 1.8 m tall: +Z is forward, +X their left. top(x, z) is how high the thing is there; `lift` and `knee` are tuned by person.js until nothing touches.
const G = 0.085, SOLE = 0.05;
const KNEE = [-0.7, 0.4, 0.5]; // outward, a bit up and forward: where a lifting knee starts from. person.js then finds the way that stays clear and looks bent.

// Everything below is written for getting off to the left with the right leg going over; the other side is the mirror image.
const mirrored = ({ pose, foot }) => {
  const flip = (v) => [-v[0], ...v.slice(1)], turnBack = (v) => [-v[0], v[1], -v[2]], other = { l: 'r', r: 'l' };
  return { pose: (t, v) => pose(t, Object.fromEntries(Object.entries(v).map(([k, x]) => (k === 'p' ? [k, flip(x)] : ['hip', 'ch', 'hd'].includes(k) ? [k, turnBack(x)] : /^k[lr]$/.test(k) ? [`k${other[k[1]]}`, flip(x)] : /^k[lr]w$/.test(k) ? [`k${other[k[1]]}w`, x] : [other[k[0]] + k.slice(1), Array.isArray(x) ? flip(x) : x])))),
    foot: (f, t0, t1, to, up, heel, via) => foot(other[f], t0, t1, [-to[0], to[1], -to[2]], up, heel, via && via.map((v) => [v[0], -v[1], v[2], v[3]])) };
};

// Astride something, hands on the bars. Holds until the next move.
export const seated = ({ seat, grips }) => ({ make({ pose, S }) {
  const hands = grips ? { lH: grips[0], rH: grips[1], lc: 0.85, rc: 0.85 } : { lh: [0.12, -0.05, 0.3], rh: [-0.12, -0.05, 0.3], lc: 0.3, rc: 0.3 };
  for (const [t, a] of [[0, 0], [1.4, 1.2], [2.9, -0.4], [4.2, 0.9], [5.6, 0]]) pose(t, { p: [0, seat, 0], hip: [0, grips ? 9 : 2, 0], ch: [0, (grips ? 21 : 4) + a, 0], hd: [0, 6 - a, 0], ...hands, kl: [0.35, 0.25, 1], kr: [-0.35, 0.25, 1], klw: 1, krw: 1 });
  return 5.6;
} });

export const off = ({ seat, grips, side = 'left', half, top, lift = 0, wide = 0, knee = KNEE }) => ({ make(api) {
  const { pose, foot } = side === 'right' ? mirrored(api) : api, S = side === 'right' ? { l: [-api.S.r[0], api.S.r[1], api.S.r[2]], r: [-api.S.l[0], api.S.l[1], api.S.l[2]] } : api.S;
  const g = grips && (side === 'right' ? grips.slice().reverse().map((v) => [-v[0], v[1], v[2]]) : grips), hold = g ? { lH: g[0], rH: g[1], lc: 0.85, rc: 0.85 } : {}, z = -0.5;
  const L = [Math.max(S.l[0], half + 0.22 + wide), S.l[2] + 0.02], land = [L[0] - 0.05, L[1] - 0.34], up = (x, zz) => Math.max(G + 0.02, top(x, zz) + G + SOLE) + lift, body = L[0] - 0.06 + wide * 0.6, high = Math.min(0.955, Math.max(0.93, seat + 0.07));
  const legs = { kl: [0.25, 0.15, 1], klw: 1 }, bent = { kr: knee, krw: 1 }, out = -half - 0.1, c = up(0, z);
  pose(0, { p: [0, seat, 0], hip: [0, 9, 0], ch: [0, 21, 0], hd: [0, 6, 0], ...hold, kl: [0.35, 0.25, 1], klw: 1, kr: [-0.35, 0.25, 1], krw: 1 });
  pose(0.35, { p: [0.015, seat, 0.01], ch: [4, 25, -3], hd: [14, 16, 0] }); // a look down to that side, then the upper body goes over the standing foot
  if (L[0] > S.l[0] + 0.02 || Math.abs(L[1] - S.l[2]) > 0.02) foot('l', 0.02, 0.32, [...L, 10], 0.09);
  pose(0.7, { p: [0.05, high + 0.01, 0.02], hip: [-2, 15, -5], ch: [-3, 32, -15], hd: [6, 20, -4], ...hold, ...legs, ...bent });
  pose(0.98, { p: [body * 0.6, high + 0.005, 0.02], hip: [-5, 20, -14], ch: [-6, 39, -14] });
  const via = [[0.88, S.r[0] - 0.02, 0.3, S.r[2] - 0.14], [1.04, Math.min(out, S.r[0] + 0.02) - 0.03, 0.62, S.r[2] - 0.34], [1.22, out + 0.02, c - 0.06, z + 0.04], [1.38, -half * 0.4, c, z], [1.54, half * 0.6, c, z], [1.72, half + 0.14, c - 0.08, z], [1.96, land[0] + 0.01, 0.4, land[1] - 0.13]];
  foot('r', 0.7, 2.3, [...land, -16], 0, 0, via);
  pose(1.36, { p: [body, high + 0.01, 0.01], hip: [-13, 23, -22], ch: [-9, 44, -11], hd: [-4, 26, 0], ...hold, ...bent });
  pose(1.58, { p: [body + 0.15 + wide * 0.4, high + 0.01, 0.01], kr: [knee[0], knee[1] * 0.75, knee[2]], krw: 1 });
  pose(1.76, { kr: [-0.85, 0.1, 0.5] }); // the knee comes round to the front as the foot crosses
  pose(1.82, { p: [body + 0.18 + wide * 0.4, high + 0.005, 0.0], hip: [-14, 18, -13], ch: [-10, 38, -5], hd: [-2, 24, 0] });
  pose(2.02, { kr: [-0.3, 0, 1] });
  pose(2.2, { p: [body + 0.08, 0.905, -0.03], hip: [-14, 10, -3], ch: [-8, 27, 1], hd: [0, 16, 0], kr: [-0.05, 0.2, 1], krw: 0.8, klw: 0.5 });
  pose(2.45, { p: [body + 0.06, 0.905, -0.12], hip: [-9, 5, 0], ch: [-4, 14, 1], hd: [6, 8, 0], krw: 0, klw: 0 });
  if (g) { pose(2.05, { lH: g[0], lc: 0.85 }); pose(2.2, { rH: g[1], rc: 0.85 }); pose(2.45, { lh: [0.25, -0.04, 0.22], lc: 0.35 }); } // one hand lets go, then the other
  pose(2.76, { p: [body + 0.055, 0.918, -0.16], hip: [-6, 2, 0], ch: [0, 5, 0], hd: [10, 3, 0], lh: [0.235, -0.15, 0.1], rh: [-0.235, -0.12, 0.16], rc: 0.32 });
  return 2.76;
} });

// Over something in front, right leg first. z0, z1: where it starts and ends; h: how high.
export const over = ({ lead = 'right', z0, z1, h, top, lift = 0, wide = 0, knee = KNEE }) => ({ make(api) {
  const { pose, foot } = lead === 'left' ? mirrored(api) : api, S = lead === 'left' ? { l: [-api.S.r[0], api.S.r[1], api.S.r[2]], r: [-api.S.l[0], api.S.l[1], api.S.l[2]] } : api.S, A = z0 - 0.23, B = z1 + 0.17, C = z1 + 0.42, y = h + G + SOLE + lift, mid = (z0 + z1) / 2, tall = Math.min(1, h / 0.45), x = 0.1, dip = 0.03 * tall;
  const front = { kr: [knee[0] * 0.55, 0.45, 0.85], krw: 1 }, back = { kl: [-knee[0] * 1.1, knee[1], knee[2] * 0.8], klw: 1 };
  pose(0, { p: [0, 0.9, 0], ch: [0, 4, 0], hd: [0, 10, 0], lh: [0.24, -0.14, 0.1], rh: [-0.24, -0.14, 0.12], lc: 0.3, rc: 0.3 });
  foot('l', 0.02, 0.34, [x, A, 6], 0.09);
  pose(0.5, { p: [x * 0.75, 0.905 - dip * 0.3, A - 0.02], hip: [0, 2, -3], ch: [0, 7, 2], hd: [0, 20, 0], lh: [0.3, -0.05, 0.14], rh: [-0.27, -0.12, 0.08] }); // weight over the standing foot
  foot('r', 0.5, 1.22, [-x, B, -6], 0, -8, [[0.68, -x - 0.05, y * 0.74 + 0.03, z0 - 0.25], [0.83, -x - 0.06, y, mid - 0.13 - (z1 - z0) * 0.2], [0.98, -x - 0.05, y + 0.02, z1 + 0.1]]);
  pose(0.83, { p: [x * 0.85, 0.915 - dip, A + 0.05], hip: [-8, -4, -9 * tall], ch: [5, 9, 5], hd: [0, 24, 0], lh: [0.42, 0.02, 0.16], rh: [-0.34, 0.0, 0.12], ...front });
  pose(1.2, { p: [0.01, 0.9 - dip * 0.4, mid - 0.08], hip: [-6, 4, 0], ch: [3, 10, 0], hd: [0, 20, 0], krw: 0 });
  // The back foot leaves while the hips are still above it all. Once they are past, a trailing thigh would drag through.
  pose(1.38, { p: [-x * 0.45, 0.92 - dip * 0.2, mid - 0.02], hip: [2, 8, 3], ch: [-3, 12, -3], hd: [0, 16, 0], lh: [0.36, 0.02, 0.1], rh: [-0.42, 0.02, 0.18], ...back });
  foot('l', 1.36, 2.24, [x, C, 6], 0, 0, [[1.5, x + 0.08 + wide, y * 0.78 + 0.03, z0 - 0.27], [1.72, x + 0.1 + wide, y + 0.02, z0 - 0.13], [1.9, x + 0.09 + wide, y + 0.03, z1 + 0.1], [2.05, x + 0.03, y * 0.62, z1 + 0.33]]);
  pose(1.62, { p: [-x * 0.8, 0.925, mid + 0.09], hip: [10, 10, 9 * tall], ch: [-5, 14, -4], hd: [0, 13, 0], ...back });
  pose(1.86, { p: [-x * 0.85, 0.925, B - 0.02], hip: [12, 9, 11 * tall], ch: [-5, 14, -4], hd: [0, 10, 0], ...back });
  pose(2.2, { p: [0.02, 0.905, (B + C) / 2 + 0.02], hip: [0, 3, 0], ch: [0, 5, 0], hd: [0, 5, 0], klw: 0, lh: [0.24, -0.13, 0.1], rh: [-0.24, -0.13, 0.12] });
  return 2.3;
} });
