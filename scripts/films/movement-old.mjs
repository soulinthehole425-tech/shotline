// The movement test's figure posed the old way: groups inside groups, legs on `walk` and `swing`, everything else on path keys.
import { pieces, BODY as B } from '../../src/renderer/person.js';
const [PUNCH, HIT] = process.argv.slice(2).map(Number), coat = '#2c4257';
const look = { skin: '#8a5636', hair: '#15100d', top: coat, sleeve: coat, shirt: '#d9d3c6', legs: '#3a4350', boots: '#1c1b1b', sole: '#111111', belt: coat }, all = pieces(look);
let n = 0; const skin = (on) => all.filter((p) => p.on === on).map(({ on: _, radii, ...p }) => ({ id: `old-${n++}`, ...p, ...(radii ? { radius: radii } : {}) }));
const keys = (...k) => ({ animate: { path: k.map(([t, r]) => ({ t, rotation: r })) } });
const g = (id, position, children, more = {}) => ({ id, shape: 'group', position, ...more, children });
const back = PUNCH - 0.27, up = 4.75, down = 6.3;
const finger = (sx) => [0.026, 0.009, -0.009, -0.026].map((z) => ({ id: `old-${n++}`, shape: 'capsule', position: [-sx * 0.014, -0.092, z], rotation: [0, 0, -sx * 50], radius: 0.0092, height: 0.06, color: look.skin, finish: 'skin' }));
const arm = (s, sx) => g(`arm-${s}`, [sx * B.shW, B.shY, 0], [...skin(`arm-${s}`), g(`fore-${s}`, [0, -B.arm, 0], [...skin(`fore-${s}`), g(`hand-${s}`, [0, -B.fore, 0], [...skin(`hand-${s}`), ...finger(sx)])],
  s === 'r' ? keys([up, [-12, 0, 0]], [up + 0.45, [-135, 0, 0]], [back, [-135, 0, 0]], [PUNCH, [-8, 0, 0]], [PUNCH + 0.4, [-135, 0, 0]], [down, [-135, 0, 0]], [down + 0.6, [-12, 0, 0]], [HIT, [-12, 0, 0]], [HIT + 0.35, [-50, 0, 0]], [HIT + 1.4, [-12, 0, 0]])
    : keys([up, [-12, 0, 0]], [up + 0.45, [-135, 0, 0]], [down, [-135, 0, 0]], [down + 0.6, [-12, 0, 0]], [HIT, [-12, 0, 0]], [HIT + 0.35, [-50, 0, 0]], [HIT + 1.4, [-12, 0, 0]]))],
  { rotation: [0, 0, sx * 6], ...(s === 'r' ? keys([up, [0, 0, -6]], [up + 0.45, [-35, 0, -6]], [back, [-15, 0, -6]], [PUNCH, [-88, 0, 4]], [PUNCH + 0.4, [-35, 0, -6]], [down, [-35, 0, -6]], [down + 0.6, [0, 0, -6]], [HIT, [0, 0, -6]], [HIT + 0.35, [-60, 0, -30]], [HIT + 1.4, [0, 0, -6]])
    : keys([up, [0, 0, 6]], [up + 0.45, [-45, 0, 6]], [down, [-45, 0, 6]], [down + 0.6, [0, 0, 6]], [HIT, [0, 0, 6]], [HIT + 0.35, [-60, 0, 30]], [HIT + 1.4, [0, 0, 6]])) });
const leg = (s, sx) => g(`leg-${s}`, [sx * B.hipW, B.hipY, 0], [...skin(`thigh-${s}`), g(`shin-${s}`, [0, -B.thigh, 0], [...skin(`shin-${s}`), g(`foot-${s}`, [0, -B.shin, 0], skin(`foot-${s}`))], { swing: s === 'l' ? [30, 2] : [30, 2], phase: s === 'l' ? 0.25 : 0.75 })], { swing: [-24, 24], phase: s === 'l' ? 0 : 0.5 });
const skirt = { id: 'old-coat', shape: 'lathe', position: [0, -0.46, 0], profile: [[0.24, 0], [0.2, 0.28], [0.162, 0.56]], scale: [1, 1, 0.78], sides: 40, color: coat, finish: 'cloth' };
const braids = [...Array(11)].map((_, i) => { const a = (-82 + 16.4 * i) * Math.PI / 180, x = Math.sin(a) * 0.082, z = -0.014 - Math.cos(a) * 0.09; return { id: `old-braid-${i}`, shape: 'tube', path: [[x, 0.06, z], [x * 1.15, -0.05, z * 1.15 - 0.01], [x * 1.2, -0.28, z * 1.2 - 0.03]], radius: [0.0125, 0.0125, 0.008], sides: 8, color: look.hair }; });
const chest = g('chest', [0, B.chestY, 0], [...skin('chest'), arm('l', 1), arm('r', -1), g('neck', [0, B.neckY - 0.025, 0], [...skin('neck'), g('head', [0, 0.062 + B.headY, 0.02], [...skin('head'), ...braids], keys([3.95, [0, 0, 0]], [4.3, [0, 30, 0]], [4.8, [0, 0, 0]], [6.5, [0, 0, 0]], [6.9, [0, -65, 0]], [HIT, [0, -65, 0]], [HIT + 0.8, [0, 0, 0]]))])],
  keys([up, [0, 0, 0]], [up + 0.45, [4, -25, 0]], [back, [4, -45, 0]], [PUNCH, [10, 35, 0]], [PUNCH + 0.5, [4, -25, 0]], [down, [4, -25, 0]], [down + 0.6, [0, 0, 0]], [HIT, [0, 0, 0]], [HIT + 0.25, [-18, 0, 0]], [HIT + 0.9, [0, 0, 0]]));
const tall = B.thigh + B.shin + B.ankle - B.hipY;
const body = g('body', [0, tall, 0], [...skin('pelvis'), g('belly', [0, 0.1, 0], skin('belly')), skirt, chest, leg('l', 1), leg('r', -1)]);
const D = Math.hypot(1.5, 4.4);
console.log(JSON.stringify({ id: 'figure', shape: 'group', position: [-1.5, 0, -4.4], rotation: [0, 18.8, 0], walk: 1.42, scale: 1.82 / 1.8,
  animate: { path: [{ t: 0.3, at: [-1.5, 0, -4.4], rotation: [0, 18.8, 0] }, { t: 0.3 + D / 1.35, at: [0.1, 0, 0] }, { t: 4.1, rotation: [0, 18.8, 0] }, { t: 4.8, rotation: [0, 90, 0] }, { t: HIT, at: [0.1, 0, 0] }, { t: HIT + 0.6, at: [-0.47, 0, 0] }] }, children: [body] }));
