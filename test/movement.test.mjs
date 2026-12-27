// Checks that a recorded movement survives the trip: file -> reader -> our person, and still moves the same way.
import fs from 'fs'; import { registerHooks, createRequire } from 'module';
const root = new URL('../', import.meta.url);
registerHooks({ resolve: (s, c, next) => next(s.startsWith('three/addons/') ? new URL(`node_modules/three/examples/jsm/${s.slice(13)}`, root).href : s, c) });
const person = await import(new URL('src/renderer/person.js', root)), { readMovement } = await import(new URL('src/renderer/movement-file.js', root)), { makeMovement } = await import('./make-movement.mjs');
const { parseScene } = createRequire(import.meta.url)('../src/main/scene.js'); let bad = 0;
const ok = (what, good, more = '') => { console.log(good ? '  ok  ' : ' FAIL ', what, more); if (!good) bad++; };
const base = { shape: 'person', height: 1.8, position: [0, 0, 0], rotation: [0, 0, 0], colors: {}, seed: 0 }, who = (id, moves, more = {}) => ({ ...base, id, moves, ...more });
const src = person.bakeAll([who('a', [{ t: 0.2, do: 'walk', to: [0, 0, 5] }, { t: 5.2, do: 'punch', at: [0, 1.4, 5.7] }]), who('b', [{ t: 1, do: 'fall', from: [0, 0, 1] }])], 7.5);
const buf = (t) => new TextEncoder().encode(t).buffer, out = process.argv[2];
const text = { walk: makeMovement(src[0], 0.2, 4), strike: makeMovement(src[0], 4.2, 6.5), stride: makeMovement(src[0], 1.5, 1.5 + 1.0667), fall: makeMovement(src[1], 0.8, 3) };
if (out) for (const n in text) fs.writeFileSync(`${out}/Test ${n}.fbx`, text[n]);
const rec = Object.fromEntries(Object.entries(text).map(([n, v]) => [n, readMovement(buf(v))]));
ok('reads the file', rec.walk.count === 229, `${rec.walk.count} steps, ${rec.walk.seconds.toFixed(2)} s`);
const deg = (a, b) => { const q = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]); return 2 * Math.acos(Math.min(1, q)) * 180 / Math.PI; }, dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
for (const [n, from, len, s] of [['walk', 0.2, 3.8, 0], ['strike', 4.2, 2.3, 0], ['fall', 0.8, 2.2, 1]]) {
  const p0 = src[s].joints[Math.round(from * 60)].P, b = person.bakeAll([who('x', [{ t: 0, do: 'play', file: n, clip: rec[n], face: 0 }], { position: [p0[0], 0, p0[2]] })], len + 1.5)[0];
  let turn = 0, hand = 0, foot = 0, slip = 0; for (let i = 20; i < len * 60 - 2; i++) { const a = b.joints[i], c = src[s].joints[i + Math.round(from * 60)]; for (const k of ['qp', 'qc', 'qh']) turn = Math.max(turn, deg(a[k], c[k])); for (const m of 'lr') { hand = Math.max(hand, dist(a[m].end, c[m].end)); foot = Math.max(foot, dist(a[`ank${m}`], c[`ank${m}`])); const f = src[s].feet[m]; if (s === 0 && f[i + Math.round(from * 60)].down && f[i + 1 + Math.round(from * 60)].down && f[i + Math.round(from * 60)].roll === 0 && f[i + 1 + Math.round(from * 60)].roll === 0) slip = Math.max(slip, dist(a[`ank${m}`], b.joints[i + 1][`ank${m}`])); } }
  ok(`${n} comes back the same`, turn < 9 && hand < 0.09 && foot < 0.06 && slip < 0.004, `body ${turn.toFixed(1)}°, hands ${(hand * 100).toFixed(1)} cm, feet ${(foot * 100).toFixed(1)} cm, planted foot slip ${(slip * 1000).toFixed(1)} mm`);
}
// In a film: walk, a recording, then our own guard; travelling on a loop; down and up again.
const jump = (b) => { let m = 0, at = 0; const n = person.JOINTS.length * 7; for (let i = 2; i < b.frames; i++) for (let j = 0; j < person.JOINTS.length; j++) { const o = j * 7, d = Math.hypot(...[0, 1, 2].map((c) => b.pose[i * n + o + c] - 2 * b.pose[(i - 1) * n + o + c] + b.pose[(i - 2) * n + o + c])); if (d > m) { m = d; at = `${person.JOINTS[j]} at ${(i / 60).toFixed(2)} s`; } } return [m, at]; };
const mixd = person.bakeAll([who('x', [{ t: 0.2, do: 'walk', to: [0, 0, 1.5] }, { t: 2.5, do: 'play', file: 's', clip: rec.strike }, { t: 5.8, do: 'guard' }, { t: 7, do: 'punch', at: [0, 1.4, 2.4] }])], 8)[0], j1 = jump(mixd);
ok('hands over without a jolt', j1[0] < 0.08 && !mixd.pose.some(Number.isNaN), `sharpest ${(j1[0] * 100).toFixed(1)} cm, ${j1[1]}`);
const run = person.bakeAll([who('x', [{ t: 0.3, do: 'play', file: 's', clip: rec.stride, to: [4, 0, 3] }])], 6)[0], e = run.joints[run.frames - 1].P, j2 = jump(run);
ok('travels to where it is told', dist([e[0], e[2]], [4, 3]) < 0.12 && j2[0] < 0.08, `ends at ${e[0].toFixed(2)}, ${e[2].toFixed(2)}; sharpest ${(j2[0] * 100).toFixed(1)} cm, ${j2[1]}`);
const up = person.bakeAll([who('x', [{ t: 0.5, do: 'play', file: 'f', clip: rec.fall }, { t: 4, do: 'rise' }])], 7)[0], j3 = jump(up);
ok('stays down, then gets up', up.joints[210].P[1] < 0.2 && up.joints[419].P[1] > 0.8 && !up.notes.length && j3[0] < 0.08, `sharpest ${(j3[0] * 100).toFixed(1)} cm, ${j3[1]} ${up.notes}`);
for (const [what, v] of [['a file that is not a movement', buf('hello')], ['an empty file', new ArrayBuffer(0)], ['the wrong skeleton', buf(text.walk.replaceAll('Hips', 'Middle'))]]) { let m = ''; try { readMovement(v); } catch (x) { m = x.message; } ok(`explains ${what}`, m.length > 20, m); }
const y = (m) => parseScene(`film: x\nobjects:\n  - id: a\n    shape: person\n    moves:\n      - {t: 1, do: play, ${m}}\nshots:\n  - {name: a, length: 2, camera: [0, 1, 4], target: [0, 1, 0]}\n`);
ok('takes a good line', !y('file: Fast Run').warnings.length, y('file: Fast Run').warnings.join()); ok('refuses other folders', y('file: ../secret').warnings.length === 1); ok('refuses a bad number', y('file: Fast Run, rate: fast').warnings.length === 1);
// Off a bike, across a wall and past a fence: the movement check must find nothing. Walking straight through the wall, it must.
const { spaceOf } = await import(new URL('src/renderer/solids.js', root)), wall = (h, d) => ({ id: 'wall', shape: 'box', size: [2.4, h, d], position: [0, h / 2, 0], rotation: [0, 0, 0], scale: 1 }), eye = () => [-0.9, 1.35, 6.2];
const across = (h, d, moves) => person.bakeAll([who('x', moves, { position: [0, 0, -1.6] })], 7, spaceOf([wall(h, d)], eye))[0], said = (b) => (b.check || []).map((c) => c.say);
for (const [n, h, d] of [['wall', 0.5, 0.2], ['fence', 0.66, 0.06]]) { const b = across(h, d, [{ t: 0.4, do: 'over', what: 'wall' }]), j = jump(b); ok(`steps over a ${n} cleanly`, !b.notes.length && !said(b).length && j[0] < 0.08, [...b.notes, ...said(b), `sharpest ${(j[0] * 100).toFixed(1)} cm`].join(' | ')); }
{ const b = across(0.5, 0.2, [{ t: 0.4, do: 'walk', to: [0, 0, 2] }]); ok('notices a walk through a wall', said(b).some((t) => /into wall/.test(t)), `${said(b).length} warnings`); }
{ const b = across(0.95, 0.2, [{ t: 0.4, do: 'over', what: 'wall' }]); ok('says when a wall is too tall', b.notes.some((t) => /too tall/.test(t))); }
{ const y = fs.readFileSync(new URL('projects/bike-test/scene.yaml', root), 'utf8'), r = parseScene(y), b = person.bakeAll(r.scene.objects.filter((o) => o.shape === 'person'), 8, spaceOf(r.scene.objects, () => r.scene.shots[0].camera))[0], j = jump(b);
  ok('gets off a bike and walks away cleanly', !r.warnings.length && !b.notes.length && !said(b).length && j[0] < 0.08, [...r.warnings, ...b.notes, ...said(b), `sharpest ${(j[0] * 100).toFixed(1)} cm`].join(' | ')); }
process.exit(bad ? 1 : 0);
