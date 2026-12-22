// Soundtrack for Menace vs Mara, made from nothing but maths. node score.cjs <ev.json> <out.pcm>  (48 kHz stereo s16le)
const fs = require('fs'), ev = JSON.parse(fs.readFileSync(process.argv[2])), sr = 48000, LEN = 90, N = LEN * sr, L = new Float32Array(N), R = new Float32Array(N), SL = new Float32Array(N), SR = new Float32Array(N);
let seed = 77; const noise = () => ((seed = Math.imul(1664525, seed) + 1013904223 | 0) / 2147483648), rnd = (a, b) => a + (b - a) * (noise() + 1) / 2, TAU = 6.283185, sin = (x) => Math.sin(TAU * x);
function add(t, d, fn, p = 0, wet = .25) { const s = Math.round(t * sr), n = d * sr; for (let i = 0; i < n; i++) { const j = s + i; if (j < 0) { fn(i / sr, i / n); continue; } if (j >= N) return; const a = fn(i / sr, i / n); L[j] += a * (1 - p); R[j] += a * (1 + p); SL[j] += a * wet * (1 - p); SR[j] += a * wet * (1 + p); } }
const tone = (t, f, a, d, p = 0, b = 0, k = 3) => add(t, d, (x, u) => a * sin(f * x + b * x * x / 2) * Math.min(x * 180, 1) * (1 - u) ** k, p);
// filtered noise: lo..hi are smoothing amounts (bigger = brighter); env picks a hit or a swell
function air(t, d, a, b, p = 0, env = (x, u) => Math.min(1, x * 490) * (1 - u) ** 4, wet) { let v = 0, w = 0; add(t, d, (x, u) => { v += b * (noise() - v); w += b * .16 * (v - w); return (v - w) * a * env(x, u); }, p, wet); }
const swell = (x, u) => sin(u / 2) ** 2, rise = (x, u) => u ** 3 * Math.min(1, (1 - u) * 40);
function punch(t, a, p = 0) { add(t, .42, (x, u) => a * .7 * sin(52 * x + 2.6 * (1 - Math.exp(-60 * x))) * Math.min(1, x * 500) * (1 - u) ** 4, p); air(t, .2, 1.0 * a, .2, p); air(t, .05, .7 * a, .85, p); air(t - .16, .18, .4 * a, .12, -p, rise); }
function metal(t, a, p = 0) { for (const f of [311, 523, 871, 1347, 2210, 3170]) tone(t, f * rnd(.98, 1.02), .035 * a, .9, p, 0, 4); air(t, .1, .3 * a, .7, p); }
function boom(t, a) { add(t, 2.4, (x, u) => a * .75 * sin(33 * x + 5 * (1 - Math.exp(-16 * x))) * Math.min(1, x * 300) * (1 - u) ** 2.6, 0, .1); air(t, 1.8, 1.3 * a, .05, 0, undefined, .5); air(t, .5, .8 * a, .35, 0, undefined, .5); for (let i = 0; i < 12; i++) air(t + rnd(.08, 1), .14, .22 * a, rnd(.1, .5), noise() * .7); }
function splash(t, a, p = 0) { air(t, .7, .55 * a, .4, p, (x, u) => Math.min(1, x * 60) * (1 - u) ** 2.5); air(t + .05, .4, .3 * a, .8, -p, swell); }
function zap(t0, t1, a, f, p) { for (let t = t0; t < t1; t += rnd(.03, .1)) { air(t, .05, .3 * a, .95, p + noise() * .2); tone(t, f * rnd(.7, 1.5), .035 * a, .06, p, rnd(-4000, 4000)); } add(t0, t1 - t0, (x, u) => a * .05 * Math.sign(sin(f / 8 * x)) * sin(f / 16 * x) * Math.min(1, x * 5) * Math.min(1, (1 - u) * 9), p); }

// places: rain on the street, a dripping tunnel, and the roar of the train
const STREET = [[0, 52.3, 1]], TUN = [[53.6, 59.3], [73.9, 90]], TRAIN = [59.2, 73.9];
for (let t = 0; t < 52.6; t += 1.5) for (const p of [-.6, .6]) { air(t - .75, 3, .075, .75, p, swell, .05); air(t - .75, 3, .2, .06, p, swell, .05); }
for (let i = 0; i < 700; i++) air(rnd(0, 52), .03, rnd(.02, .09), rnd(.4, .9), noise() * .8, undefined, .1);
for (const [a, b] of TUN) for (let t = a; t < b; t += 1.5) { air(t - .7, 3, .45, .012, .2, swell); if (noise() > -.3) { const f = rnd(700, 1500), x = t + rnd(0, 1); tone(x, f, .06, .16, noise() * .7, 5000); } }
for (let t = TRAIN[0]; t < TRAIN[1]; t += .8) { air(t - .4, 1.7, 1.15, .035, -.2, swell, .2); air(t - .4, 1.7, .13, .5, .3, swell, .1); }
for (let t = TRAIN[0]; t < TRAIN[1] - .6; t += .62) { punch(t, .16, -.3); punch(t + .13, .13, .3); }
for (const f of [311, 370, 466]) add(57.4, 1.7, (x, u) => .05 * (sin(f * x) + .4 * sin(2 * f * x)) * Math.min(1, x * 12) * Math.min(1, (1 - u) * 6), 0, .7);        // horn
air(57, 2.3, 1.2, .05, 0, rise); air(72.6, 1.3, .45, .6, 0, swell); for (const f of [1730, 2310]) add(72.55, 1.3, (x, u) => .035 * sin(f * x + 3 * sin(7 * x)) * Math.min(1, x * 20) * (1 - u), .2, .6);   // brakes
for (const t of [2.2, 21.5, 36.9]) { boom(t, .22); }                                             // distant thunder

// score: a low pulse that gets out of the way for the stare, doubles up in each round and drops to nothing before the last blow
const roots = [36.71, 36.71, 43.65, 34.65], bar = 60 / 132 * 4, at = (t) => t < 6 ? .35 : t < 7.6 ? 0 : t < 25 ? 1 : t < 26 ? .3 : t < 37.4 ? 1 : t < 50.1 ? 1.05 : t < 52.2 ? .35 : t < 54.6 ? 0 : t < 59.3 ? .6 : t < 73 ? 1.15 : t < 76 ? .3 : t < 79.8 ? 1.05 : t < 81.4 ? .3 : t < 82.7 ? 1 : 0;
for (let b = 0; b * bar < 83; b++) { const f = roots[(b >> 1) % 4], t0 = b * bar; for (let s = 0; s < 16; s++) { const t = t0 + s * bar / 16, g = at(t); if (!g) continue;
  if ([0, 3, 6, 8, 11, 14].includes(s)) add(t, .26, (x, u) => g * .15 * (sin(f * 2 * x) + .5 * Math.sign(sin(f * x)) * (1 - u) + .3 * sin(f * 4 * x)) * Math.min(1, x * 200) * (1 - u) ** 2, 0, .05);
  if (g >= .6) { if (s % 8 === 0 || s === 10) add(t, .3, (x, u) => g * .36 * sin(46 * x + 3 * (1 - Math.exp(-45 * x))) * (1 - u) ** 3, 0, .05); if (s % 8 === 4) air(t, .2, .3 * g, .5, .1); if (s % 2 === 0) air(t, .05, .07 * g, .95, s % 4 ? .5 : -.5, undefined, .05); }
  if (g > 1 && s % 4 === 2) tone(t, f * [8, 9.51, 12, 10.68][(b + (s >> 2)) % 4], .035, .3, .45, 0, 2); } }
for (let t = 0; t < 6; t += 3) tone(t, 73.42, .1, 3, 0, 0, 1);
for (let t = 6.1; t < 7.5; t += .7) { tone(t, 52, .5, .25, 0, -60); tone(t + .17, 46, .35, .25, 0, -60); }                                                              // two heartbeats on the eyes
add(6.1, 1.5, (x, u) => .07 * u * u * (sin(587 * x) + sin(622 * x)), 0, .5);
for (let t = 80; t < 81.4; t += .7) { tone(t, 52, .5, .25, 0, -60); tone(t + .17, 46, .35, .25, 0, -60); }

// every blow, at the very frame it lands
const blows = new Map(); for (const [t, k, s] of ev.fx) if (k === 'flash') { const n = ev.fx.filter((e) => e[1] === 'sparks' && Math.abs(e[0] - t) < .012).reduce((a, e) => a + e[2], 0); blows.set(t.toFixed(2), Math.max(blows.get(t.toFixed(2)) || 0, n)); }
let last = -9; for (const [k, n] of [...blows].sort((a, b) => a[0] - b[0])) { const t = +k, a = Math.min(1.05, .42 + n / 44), p = noise() * .3; if (t - last < .02) continue; last = t; punch(t, a, p); if (n > 11) metal(t, a * .7, -p); if (t < 52.3 || t > 73.9) splash(t + .02, .35 * a, p); if (n > 18) air(t, .8, .6 * a, .05, p); }
for (const [t, a] of [[8.6, .55], [18.83, .45], [32.62, .8], [34.25, .7], [36.6, .7], [45.84, .6], [48.7, .7], [52.3, 1.15], [54.95, .7], [66.97, .45], [72.51, .85], [74.21, .7], [79.12, .75]]) boom(t, a);
for (const t of [19.35, 24, 34.0, 41.45, 54.95, 74.25]) splash(t, 1.1); air(41.3, 1.1, .9, .2, 0, swell);                                                                      // the wave
air(27.0, .7, 1.0, .06, .3, swell); boom(28.0, .5); for (const f of [180, 263, 402, 611]) tone(28.0, f, .06, 1.4, .5);                                                       // the car flies past and lands
air(21, 1.3, .5, .12, -.4, swell); air(35.2, .5, .5, .15, .3, swell); air(63.05, .5, .9, .1, 0, swell);                                                                      // the swing, the wall flip, the low beam
zap(7.8, 8.6, .8, 900, -.2); zap(26, 27.2, 1, 760, -.3); zap(31.7, 32.6, 1, 880, 0); zap(38, 39.5, 1, 700, -.3); zap(50.2, 52.2, 1, 820, -.3); zap(51, 52.2, .9, 1300, .3); zap(64.7, 65.7, 1, 760, 0); zap(68.2, 69.6, .8, 1200, .1); zap(71.4, 72.5, 1, 900, 0); zap(80.3, 82.8, 1.1, 780, -.35); zap(80.3, 82.8, 1, 1250, .35);
air(67.2, .9, .6, .55, .2, swell);
// the last blow: everything sucks in, lands, hangs, then lets go
air(81.6, 1.24, 1.3, .1, 0, rise); tone(82.85, 40, .9, .7, 0, -20); punch(82.85, 1.2); metal(82.85, 1.1);
add(82.9, .66, (x, u) => .12 * (sin(880 * x) + sin(1318 * x)) * Math.min(1, x * 10) * (1 - .3 * u), 0, .6); boom(83.56, 1.5); boom(83.6, 1); splash(83.7, 1.4); add(83.7, 2.6, (x, u) => .035 * sin(3150 * x) * (1 - u) ** 2, 0, .1);
for (const t of [86.05, 86.6, 87.2, 87.8]) { splash(t, .28, -.4); punch(t, .12, -.4); }
for (const f of [73.42, 110, 146.84, 174.6]) add(84.8, 3.7, (x, u) => .035 * sin(f * x) * swell(x, u), 0, .6);
boom(88.4, 1.1); for (const f of [36.71, 73.42, 110, 146.84, 220]) tone(88.4, f, .12, 1.6, 0, 0, 1.5);

// echo (longer in the tunnel), soft limiter, fades
const out = Buffer.alloc(N * 4), D = [[4793, .3], [7919, .24], [11027, .19], [15013, .15]], bufs = [SL, SR]; for (const S of bufs) for (const [d, g] of D) for (let j = d; j < N; j++) S[j] += S[j - d] * g * (j > 53 * sr ? .62 : .4);
let peak = 0, clip = 0; for (let j = 0; j < N; j++) { const f = Math.min(1, j / 2400, (N - j) / 9600); [L, R].forEach((A, k) => { const x = (A[j] + .4 * bufs[1 - k][j]) * 1.05, y = Math.tanh(x) * .93 * f; peak = Math.max(peak, Math.abs(y)); if (Math.abs(x) > 2) clip++; out.writeInt16LE(Math.round(y * 32767), 4 * j + 2 * k); }); }
fs.writeFileSync(process.argv[3], out); console.log('peak', peak.toFixed(2), 'hard-pressed', (clip / N / 2 * 100).toFixed(2) + '%');
