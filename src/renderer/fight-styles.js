// Signature moves for fighting styles, written as key poses. person.js turns them into a moving body.
// Everything is in the fighter's own space at 1.8 m tall: they start at the middle, the other fighter is straight ahead on +Z, their left is +X.
// A pose can set: p (hips), hip / ch / hd (turn of hips, chest, head: [yaw, pitch, roll], pitch forward is +), lh / rh (hands, measured from the chest),
// lH / rH (hands at a spot in the world, for the floor or a target), lc / rc (how closed each hand is). foot() moves a foot; between moves feet stay put.
const G = 0.085; // ankle height when the foot is flat
const FACE = { l: [0.1, 0.36, 0.3], r: [-0.1, 0.36, 0.3] }, OUT = { l: [0.5, 0.12, -0.1], r: [-0.5, 0.12, -0.1] };

// wide: elbows stay out to the side. pace: how much slower than written it plays (set against recordings of real capoeira). crisp: no follow-through, for moves held up by the hands.
// lead: seconds from the start of the move to the moment it lands. want: how far from the other one's middle it works best.
export const STYLES = {
  // ---------- Capoeira ----------
  ginga: { idle: true, make({ pose, foot, time, S, adv, odd }) { // the rocking triangle step everything else comes out of
    const n = Math.max(1, Math.round(time / 0.94)), beat = time / n; let first = S.r[2] < S.l[2] - 0.2 ? 'l' : 'r';
    pose(0, { p: [0, 0.8, 0], hip: [0, 6, 0], ch: [0, 15, 0], hd: [0, 4, 0], lh: [0.3, 0.2, 0.28], rh: [-0.3, 0.2, 0.28], lc: 0.25, rc: 0.25 });
    for (let i = 0; i < n; i++) {
      const f = first, o = f === 'r' ? 'l' : 'r', s = f === 'r' ? 1 : -1, a = odd(i), b = odd(i + 7), t = i * beat + (i ? 0.05 * a : 0), d = beat, z0 = adv * i / n, z = adv * (i + 0.45) / n, z1 = adv * (i + 1) / n; first = o; // no two steps alike
      foot(o, t, t + d * 0.32, [s * 0.27, 0.06 + z0, s * 14]); // square up on the standing foot
      foot(f, t + d * 0.1, t + d * 0.5, [s * (0.02 + 0.05 * b), -0.64 - 0.07 * a + z, -s * 16], 0.05, 32);
      pose(t + d * 0.3, { p: [s * 0.13, 0.76, -0.05 + z0], [f + 'h']: [-s * 0.34, 0.12, 0.3], [o + 'h']: [s * 0.36, 0.1, 0.12] });
      pose(t + d * 0.52, { p: [s * 0.11, 0.7 + 0.02 * b, -0.17 + z], hip: [-s * 24, 14, s * 5], ch: [s * 26, 32 + 4 * a, -s * 11], hd: [0, 4, s * 7], [f + 'h']: [s * 0.03, 0.4 + 0.03 * b, 0.34], [o + 'h']: [s * 0.58, 0.16 + 0.06 * a, -0.3] });
      pose(t + d * 0.66, { p: [s * 0.08, 0.695 + 0.02 * b, -0.15 + z], [o + 'h']: [s * 0.6, 0.12 + 0.06 * a, -0.26] });
      foot(f, t + d * 0.68, t + d * 1.0, [-s * 0.27, 0.05 + z1, -s * 14]);
      pose(t + d, { p: [-s * 0.03, 0.79, z1], hip: [s * 4, 6, 0], ch: [-s * 5, 17, 0], hd: [0, 4, 0], [f + 'h']: [-s * 0.38, 0.16, 0.24], [o + 'h']: [s * 0.28, 0.18, 0.28] });
    }
  } },
  cartwheel: { pace: 1.2, crisp: true, travel: 'side', make({ pose, foot, far }) { // travels along +X
    const k = far / 2.05, X = (x) => x * k, T = 1.35;
    pose(0, { p: [0, 0.85, 0], ch: [0, 5, 0], hd: [0, 0, 0], lc: 0.1, rc: 0.1 });
    foot('l', 0.02, 0.26, [X(0.36), 0.0, 70]);
    pose(0.24, { p: [X(0.24), 0.8, 0], hip: [0, 0, -18], ch: [0, 6, -38], hd: [30, 20, -30], lH: [X(0.6), 0.75, 0.05], rH: [X(0.45), 1.75, 0] });
    pose(0.42, { p: [X(0.52), 0.83, 0], hip: [0, 0, -72], ch: [0, 4, -112], hd: [10, 10, -100], lH: [X(0.84), 0.06, 0.02], rH: [X(1.12), 0.62, 0.02] });
    foot('r', 0.2, 1.0, [X(1.78), 0.0, -8], 0, 0, [[0.42, X(0.02), 1.3], [0.62, X(1.32), 1.84], [0.82, X(1.85), 1.02]]);
    foot('l', 0.36, 1.2, [X(2.3), 0.02, 12], 0, 0, [[0.5, X(0.42), 0.75], [0.66, X(0.5), 1.72], [0.84, X(1.45), 1.72], [1.02, X(2.2), 0.85]]);
    pose(0.55, { p: [X(0.82), 0.98, 0], hip: [0, 0, -138], ch: [0, 0, -165], hd: [0, 8, -165], lH: [X(0.84), 0.06, 0.02], rH: [X(1.24), 0.06, 0.02] });
    pose(0.68, { p: [X(1.08), 1.0, 0], hip: [0, 0, -188], ch: [0, 0, -190], hd: [0, 8, -185], lH: [X(0.84), 0.07, 0.02], rH: [X(1.24), 0.06, 0.02] });
    pose(0.86, { p: [X(1.42), 0.88, 0], hip: [0, 0, -250], ch: [0, 6, -238], hd: [0, 10, -235], lh: [0.55, 0.36, 0.12], rH: [X(1.24), 0.08, 0.02] });
    pose(1.02, { p: [X(1.72), 0.79, 0], hip: [0, 4, -316], ch: [0, 14, -298], hd: [0, 5, -310], lh: OUT.l, rh: OUT.r });
    pose(T, { p: [X(2.05), 0.8, 0], hip: [0, 6, -360], ch: [0, 16, -360], hd: [0, 4, -360], lh: FACE.l, rh: FACE.r, lc: 0.3, rc: 0.3 });
    return T;
  } },
  heelspin: { pace: 1.28, lead: 0.72, want: 0.98, part: 'head', force: 0.85, side: -1, limb: 'foot', make({ pose, foot, hit, adv, S }) { // meia lua de compasso: hands down, back turned, heel whips round
    const z = adv, L = [0.0, 0.3 + z];
    pose(0, { p: [0, 0.82, 0], hip: [0, 8, 0], ch: [0, 18, 0], hd: [0, 0, 0], lh: FACE.l, rh: FACE.r, lc: 0.15, rc: 0.15 });
    foot('l', 0, 0.26, [...L, -80]); foot('l', 0.3, 0.72, [...L, -185], 0.004); foot('l', 0.72, 1.08, [...L, -352], 0.004);
    pose(0.28, { p: [0, 0.76, 0.06 + z * 0.6], hip: [-62, 28, 0], ch: [-84, 58, 0], hd: [-70, 45, 0], lH: [0.0, 0.5, 0.28 + z], rH: [-0.4, 0.45, 0.2 + z] });
    foot('r', 0.24, 1.2, [-0.2, -0.24 + z, -375], 0, 0, [[0.44, 0.3, 0.4, -0.5 + z * 0.8], [0.56, 0.74, 0.82, 0.02 + z], [0.65, 0.5, hit[1] * 0.93, 0.62 + z], [0.72, ...hit], [0.79, -0.42, hit[1] * 0.97, 0.7 + z], [0.93, -0.72, 0.72, 0.1 + z]]);
    pose(0.5, { p: [0.0, 0.75, 0.2 + z], hip: [-128, 62, 0], ch: [-140, 112, 0], hd: [-140, 130, 0], lH: [0.12, 0.07, -0.12 + z], rH: [-0.26, 0.07, -0.1 + z] });
    pose(0.72, { p: [0.0, 0.79, 0.24 + z], hip: [-184, 78, 10], ch: [-184, 122, 0], hd: [-184, 150, 0], lH: [0.1, 0.07, -0.16 + z], rH: [-0.24, 0.07, -0.12 + z] });
    pose(0.92, { p: [-0.03, 0.76, 0.14 + z], hip: [-262, 48, 6], ch: [-240, 82, 0], hd: [-250, 70, 0], lH: [-0.1, 0.32, 0.0 + z], rH: [-0.36, 0.25, -0.12 + z] });
    pose(1.22, { p: [-0.05, 0.8, 0.04 + z], hip: [-354, 14, 0], ch: [-352, 26, 0], hd: [-358, 6, 0], lh: FACE.l, rh: FACE.r });
    pose(1.38, { p: [-0.05, 0.82, 0.03 + z], hip: [-360, 8, 0], ch: [-360, 18, 0], hd: [-360, 4, 0] });
    return 1.38;
  } },
  sweep: { pace: 1.27, lead: 0.62, want: 0.92, part: 'ankle', force: 1, side: -1, limb: 'foot', make({ pose, foot, hit, adv }) { // rasteira: down on the hands, leg scythes along the floor
    const z = adv, L = [0.04, 0.24 + z];
    pose(0, { p: [0, 0.82, 0], hip: [0, 8, 0], ch: [0, 20, 0], hd: [0, 6, 0], lh: FACE.l, rh: FACE.r, lc: 0.15, rc: 0.15 });
    foot('l', 0, 0.24, [...L, -40], 0.05, 20); foot('l', 0.34, 0.62, [...L, -130], 0.004, 24); foot('l', 0.62, 0.95, [...L, -290], 0.004, 24); foot('l', 0.98, 1.4, [0.2, 0.12 + z, -350]);
    pose(0.3, { p: [0.02, 0.54, 0.05 + z * 0.65], hip: [-45, 34, 0], ch: [-62, 58, 0], hd: [-30, 20, 0], lH: [0.1, 0.25, 0.3 + z], rH: [-0.4, 0.2, 0.1 + z] });
    foot('r', 0.2, 1.24, [-0.2, 0.02 + z, -372], 0, 0, [[0.4, 0.45, 0.16, -0.42 + z], [0.52, 0.76, 0.11, 0.22 + z], [0.62, ...hit], [0.72, -0.5, 0.12, 0.68 + z], [0.9, -0.72, 0.13, 0.05 + z]]);
    pose(0.62, { p: [0.03, 0.4, 0.14 + z], hip: [-150, 42, 0], ch: [-160, 66, 0], hd: [-175, 20, 0], lH: [0.24, 0.07, -0.24 + z], rH: [-0.24, 0.07, -0.26 + z] });
    pose(0.92, { p: [0.02, 0.44, 0.1 + z], hip: [-275, 36, 0], ch: [-268, 52, 0], hd: [-300, 14, 0], lH: [0.0, 0.12, -0.3 + z], rH: [-0.42, 0.12, -0.05 + z] });
    pose(1.3, { p: [0, 0.76, 0.06 + z], hip: [-355, 14, 0], ch: [-355, 28, 0], hd: [-360, 12, 0], lh: FACE.l, rh: FACE.r });
    pose(1.5, { p: [0, 0.82, 0.06 + z], hip: [-360, 8, 0], ch: [-360, 18, 0] });
    return 1.5;
  } },
  esquiva: { pace: 1.5, lead: 0.36, evade: true, make({ pose, foot }) { // drops under it, one hand on the floor
    pose(0, { p: [0, 0.82, 0], hip: [0, 8, 0], ch: [0, 18, 0], hd: [0, 4, 0], lh: FACE.l, rh: FACE.r, lc: 0.25, rc: 0.25 });
    foot('l', 0, 0.2, [0.3, 0.12, 26]); foot('r', 0.06, 0.34, [-0.16, -0.62, -20], 0.04, 34);
    pose(0.36, { p: [0.12, 0.47, -0.12], hip: [14, 22, -8], ch: [26, 52, -26], hd: [6, 8, -20], lH: [0.6, 0.08, 0.02], rh: [0.04, 0.5, 0.24] });
    pose(0.52, { p: [0.12, 0.46, -0.1], hip: [14, 24, -8], ch: [28, 54, -27], hd: [6, 6, -20], lH: [0.6, 0.08, 0.02], rh: [0.04, 0.5, 0.24] });
    foot('r', 0.6, 0.78, [-0.22, -0.5, -20]); foot('l', 0.74, 0.98, [0.22, -0.12, 10]);
    pose(0.98, { p: [0, 0.8, -0.28], hip: [0, 8, 0], ch: [0, 18, 0], hd: [0, 4, 0], lh: FACE.l, rh: FACE.r });
    return 1.02;
  } },
  armada: { pace: 1.28, lead: 0.74, want: 0.95, part: 'head', force: 0.8, side: -1, limb: 'foot', make({ pose, foot, hit, adv }) { // steps across, spins upright, and the back leg fans round at head height
    const z = adv, L = [0.02, 0.22 + z];
    pose(0, { p: [0, 0.82, 0], hip: [0, 8, 0], ch: [0, 18, 0], hd: [0, 4, 0], lh: FACE.l, rh: FACE.r, lc: 0.25, rc: 0.25 });
    foot('l', 0, 0.26, [...L, -75]); foot('l', 0.3, 0.54, [...L, -190], 0.004, 14); foot('l', 0.54, 0.8, [...L, -285], 0.004, 14); foot('l', 0.82, 1.12, [...L, -350], 0.004);
    pose(0.28, { p: [0, 0.79, 0.05 + z * 0.6], hip: [-70, 6, 0], ch: [-105, 12, 0], hd: [-40, 4, 0], lh: [0.16, 0.24, 0.32], rh: [-0.42, 0.12, 0.12] });
    foot('r', 0.28, 1.2, [-0.2, -0.2 + z, -372], 0, 0, [[0.46, 0.3, 0.42, -0.36 + z], [0.6, 0.66, hit[1] * 0.72, 0.32 + z], [0.74, ...hit], [0.86, -0.56, hit[1] * 0.78, 0.5 + z], [1.0, -0.56, 0.5, 0.0 + z]]);
    pose(0.52, { p: [0.0, 0.83, 0.18 + z], hip: [-185, 2, -8], ch: [-225, 4, -8], hd: [-285, 0, 0], lh: [0.4, 0.2, 0.18], rh: [-0.5, 0.18, 0.05] });
    pose(0.74, { p: [0.0, 0.85, 0.16 + z], hip: [-285, 0, -24], ch: [-300, 4, -32], hd: [-350, 0, -14], lh: [0.52, 0.24, 0.05], rh: [-0.3, 0.22, 0.3] });
    pose(0.96, { p: [-0.02, 0.81, 0.08 + z], hip: [-342, 6, -8], ch: [-350, 14, -10], hd: [-360, 2, -4], lh: [0.42, 0.2, 0.2], rh: [-0.3, 0.24, 0.26] });
    pose(1.28, { p: [-0.03, 0.82, 0.02 + z], hip: [-360, 8, 0], ch: [-360, 18, 0], hd: [-360, 4, 0], lh: FACE.l, rh: FACE.r });
    return 1.3;
  } },
  negativa: { pace: 1.45, lead: 0.38, evade: true, make({ pose, foot }) { // sits right down to the floor behind one long leg, then pushes back up
    pose(0, { p: [0, 0.82, 0], hip: [0, 8, 0], ch: [0, 18, 0], hd: [0, 4, 0], lh: FACE.l, rh: FACE.r, lc: 0.25, rc: 0.25 });
    foot('r', 0, 0.2, [-0.2, -0.3, -32], 0.04, 30); foot('l', 0.08, 0.38, [0.26, 0.4, 12], 0.03);
    pose(0.38, { p: [-0.08, 0.36, -0.24], hip: [-14, -10, 8], ch: [-24, 16, 30], hd: [-2, 6, 14], rH: [-0.56, 0.07, -0.34], lh: [0.06, 0.4, 0.28] });
    pose(0.58, { p: [-0.09, 0.34, -0.25], hip: [-16, -10, 8], ch: [-28, 18, 32], hd: [-2, 6, 14], rH: [-0.56, 0.07, -0.34], lh: [0.06, 0.4, 0.28] });
    foot('l', 0.68, 0.98, [0.22, -0.16, 12]); foot('r', 0.96, 1.16, [-0.22, -0.4, -16]);
    pose(0.88, { p: [-0.02, 0.62, -0.28], hip: [-6, 18, 2], ch: [-10, 34, 8], hd: [0, 6, 4], rh: [-0.36, 0.0, 0.2], lh: [0.12, 0.36, 0.3] });
    pose(1.18, { p: [0, 0.8, -0.28], hip: [0, 8, 0], ch: [0, 18, 0], hd: [0, 4, 0], lh: FACE.l, rh: FACE.r });
    return 1.2;
  } },
  // ---------- Drunken style ----------
  sway: { idle: true, make({ pose, foot, time, S, odd }) { // never quite falls over: hips circle one way, shoulders the other, feet catch up late
    const d0 = 0.72, n = Math.max(1, Math.round(time / d0)), d = time / n, put = { l: [S.l[0], S.l[2]], r: [S.r[0], S.r[2]] };
    pose(0, { p: [0, 0.83, 0], hip: [0, 0, 0], ch: [0, 6, 0], hd: [0, 8, 0], lh: [0.2, 0.12, 0.34], rh: [-0.12, 0.3, 0.36], lc: 0.55, rc: 0.55 });
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? -1 : 1, f = s > 0 ? 'l' : 'r', t = i * d, a = odd(i), b = odd(i + 9), to = i === n - 1 ? 0 : a * 0.14;
      put[f] = [s * (0.17 + 0.08 * b), to + (i % 3 === 1 ? -0.16 : 0.1)];
      foot(f, t + d * 0.3, t + d * 0.72, [...put[f], s * (16 + 14 * a)], 0.05);
      pose(t + d * 0.5, { p: [s * 0.15, 0.79 + 0.02 * a, to * 0.6 + 0.05], hip: [s * 10, -8, s * 9], ch: [-s * 20, i % 3 === 2 ? -14 : 24 + 8 * b, -s * 15], hd: [s * 12, i % 3 === 2 ? -4 : 20, -s * 20], [f + 'h']: [s * 0.42, 0.2 + 0.12 * a, 0.2], [(f === 'l' ? 'r' : 'l') + 'h']: [-s * 0.1, 0.34, 0.38] });
      pose(t + d, { p: [s * 0.05, 0.82, to * 0.4], hip: [-s * 6, 6, s * 2], ch: [s * 12, 10, s * 6], hd: [-s * 8, 12, s * 12], [f + 'h']: [s * 0.18, 0.3, 0.36], [(f === 'l' ? 'r' : 'l') + 'h']: [-s * 0.34, 0.08, 0.26] });
    }
  } },
  reel: { lead: 0.4, evade: true, make({ pose, foot }) { // bends right over backwards, about to fall, then swings back up
    pose(0, { p: [0, 0.83, 0], hip: [0, 0, 0], ch: [0, 10, 0], hd: [0, 10, 0], lh: [0.2, 0.2, 0.34], rh: [-0.12, 0.3, 0.36], lc: 0.4, rc: 0.55 });
    foot('l', 0.02, 0.26, [0.2, 0.12, 24]); foot('r', 0.08, 0.34, [-0.22, -0.2, -30]);
    pose(0.4, { p: [0.02, 0.66, 0.04], hip: [4, -38, 3], ch: [10, -72, 8], hd: [6, -52, 10], lh: [0.62, 0.3, 0.02], rh: [-0.5, 0.42, 0.22] });
    pose(0.54, { p: [0.02, 0.65, 0.04], hip: [0, -40, 0], ch: [-6, -76, -6], hd: [0, -58, -6], lh: [0.6, 0.42, 0.04], rh: [-0.6, 0.3, 0.05] });
    pose(0.86, { p: [-0.05, 0.76, -0.02], hip: [-12, 4, -4], ch: [-34, 22, -16], hd: [-10, 24, -14], lh: [0.3, 0.1, 0.32], rh: [-0.42, 0.1, 0.0] });
    foot('l', 0.8, 1.06, [0.16, 0.14, 12]);
    pose(1.15, { p: [0.02, 0.82, 0], hip: [0, 2, 2], ch: [6, 14, 8], hd: [4, 14, 12], lh: [0.2, 0.2, 0.34], rh: [-0.12, 0.3, 0.36] });
    return 1.15;
  } },
  cupfist: { wide: true, lead: 0.62, want: 0.86, part: 'head', force: 0.6, side: 0, limb: 'hand', make({ pose, foot, hit, adv }) { // stumbles in and lets the whole body throw the hand
    const z = adv;
    pose(0, { p: [0, 0.83, 0], hip: [0, 0, 0], ch: [0, 10, 0], hd: [0, 10, 0], lh: [0.2, 0.2, 0.34], rh: [-0.12, 0.3, 0.36], lc: 0.55, rc: 0.55 });
    pose(0.24, { p: [-0.12, 0.76, -0.02 + z * 0.15], hip: [-28, 4, -8], ch: [-62, 10, -18], hd: [-12, 6, -20], lh: [0.16, 0.34, 0.34], rh: [-0.5, 0.02, -0.22] });
    foot('l', 0.12, 0.42, [0.16, 0.2 + z, 8], 0.07); foot('r', 0.42, 0.74, [-0.12, 0.02 + z, -34], 0.05, 18);
    pose(0.46, { p: [-0.02, 0.74, 0.04 + z * 0.75], hip: [0, 10, -4], ch: [-30, 18, -10], hd: [0, 4, -10], lh: [0.24, 0.26, 0.26], rh: [-0.52, 0.2, 0.0] });
    pose(0.62, { p: [0.04, 0.79, 0.1 + z], hip: [34, 10, 4], ch: [46, 16, 8], hd: [6, 2, 6], lh: [0.42, 0.02, -0.12], rH: hit });
    pose(0.69, { p: [0.05, 0.79, 0.11 + z], hip: [38, 10, 5], ch: [54, 17, 9], hd: [8, 4, 8], rH: [hit[0] + 0.05, hit[1] - 0.01, hit[2] + 0.02] });
    pose(0.8, { rh: [-0.02, 0.26, 0.48] });
    pose(0.95, { p: [0.1, 0.77, 0.08 + z], hip: [30, 12, 6], ch: [58, 30, 14], hd: [10, 16, 14], lh: [0.46, 0.0, -0.08], rh: [0.14, 0.18, 0.36] });
    pose(1.3, { p: [0, 0.82, 0.04 + z], hip: [0, 4, 0], ch: [-6, 12, -8], hd: [0, 12, -10], lh: [0.2, 0.2, 0.34], rh: [-0.12, 0.3, 0.36] });
    return 1.3;
  } },
  lurch: { lead: 0.86, want: 0.72, part: 'chest', force: 0.85, side: 0, limb: 'hands', make({ pose, foot, hit, adv }) { // looks like tripping, then both palms arrive
    const z = adv;
    pose(0, { p: [0, 0.83, 0], hip: [0, 0, 0], ch: [0, 10, 0], hd: [0, 10, 0], lh: [0.2, 0.2, 0.34], rh: [-0.12, 0.3, 0.36], lc: 0.45, rc: 0.45 });
    foot('r', 0.06, 0.32, [0.1, 0.05 + z * 0.35, -30], 0.06); // crosses over itself
    pose(0.32, { p: [0.17, 0.78, 0.02 + z * 0.3], hip: [22, 2, 10], ch: [32, 20, 22], hd: [10, 24, 28], lh: [0.55, 0.3, 0.02], rh: [-0.3, 0.08, 0.24] });
    foot('l', 0.32, 0.6, [0.2, 0.1 + z * 0.75, 24], 0.07);
    pose(0.6, { p: [-0.02, 0.72, -0.02 + z * 0.75], hip: [-10, 2, -8], ch: [-22, 6, -12], hd: [-4, 6, -14], lh: [0.2, 0.2, 0.06], rh: [-0.2, 0.16, 0.04], lc: 0.05, rc: 0.05 });
    foot('r', 0.62, 0.84, [-0.12, 0.26 + z, -10], 0.05);
    pose(0.86, { p: [0, 0.74, 0.12 + z], hip: [4, 14, 0], ch: [2, 24, 0], hd: [0, 2, 0], lH: [0.09, hit[1], hit[2]], rH: [-0.09, hit[1] - 0.05, hit[2]] });
    pose(0.95, { p: [0, 0.74, 0.15 + z], hip: [4, 15, 0], ch: [2, 27, 0], hd: [0, 4, 0], lH: [0.1, hit[1], hit[2] + 0.05], rH: [-0.1, hit[1] - 0.05, hit[2] + 0.05] });
    pose(1.35, { p: [0.04, 0.81, 0.1 + z], hip: [0, 4, 4], ch: [10, 14, 10], hd: [4, 14, 14], lh: [0.2, 0.2, 0.34], rh: [-0.12, 0.3, 0.36], lc: 0.5, rc: 0.5 });
    return 1.35;
  } },
};
export { G };
