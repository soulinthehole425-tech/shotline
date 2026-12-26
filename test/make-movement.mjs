// Makes a stand-in movement file for testing play: a figure with Mixamo's joint names and its own proportions, following a movement
// Shotline worked out itself. Nothing in it comes from Mixamo.
import * as THREE from 'three';
const V = (a) => new THREE.Vector3(...a);
// Centimetres, arms out, facing +Z: [parent, offset]
const BONES = { Hips: [null, [0, 98, 0]], Spine: ['Hips', [0, 10, -1]], Spine1: ['Spine', [0, 12, -1]], Spine2: ['Spine1', [0, 13, 0]], Neck: ['Spine2', [0, 15, 1]], Head: ['Neck', [0, 9, 2]], HeadTop_End: ['Head', [0, 19, 3]] };
for (const [d, s] of [['Left', 1], ['Right', -1]]) Object.assign(BONES, {
  [`${d}Shoulder`]: ['Spine2', [s * 5, 10, 0]], [`${d}Arm`]: [`${d}Shoulder`, [s * 11, 0, -2]], [`${d}ForeArm`]: [`${d}Arm`, [s * 27, 0, 0]], [`${d}Hand`]: [`${d}ForeArm`, [s * 26, 0, 0]], [`${d}HandMiddle1`]: [`${d}Hand`, [s * 10, 0, 0]], [`${d}HandMiddle2`]: [`${d}HandMiddle1`, [s * 4, 0, 0]], [`${d}HandMiddle3`]: [`${d}HandMiddle2`, [s * 3, 0, 0]],
  [`${d}UpLeg`]: ['Hips', [s * 9, -6, 0]], [`${d}Leg`]: [`${d}UpLeg`, [0, -41, 0]], [`${d}Foot`]: [`${d}Leg`, [0, -41, -1]], [`${d}ToeBase`]: [`${d}Foot`, [0, -8, 11]], [`${d}Toe_End`]: [`${d}ToeBase`, [0, 0, 7]] });
const names = Object.keys(BONES);
// A turn that carries the bone's own rest direction and side onto the ones wanted.
const aim = (rest, side, dir, pole) => { const f = (y, z) => { const a = V(y).normalize(), b = V(z).addScaledVector(a, -V(z).dot(a)).normalize(), c = a.clone().cross(b); return new THREE.Matrix4().makeBasis(c, a, b); }; return new THREE.Quaternion().setFromRotationMatrix(f(dir, pole).multiply(f(rest, side).transpose())); };
const q4 = (q) => new THREE.Quaternion(...q), d3 = (a, b) => b.map((v, i) => v - a[i]);

export function makeMovement(b, from, to, hz = 30) {
  const at = {}, keys = [], every = 60 / hz, curves = Object.fromEntries(names.map((n) => [n, [[], [], []]])), hips = [[], [], []];
  for (let i = Math.round(from * 60); i <= to * 60; i += every) {
    const j = b.joints[i], W = { Hips: q4(j.qp), Spine: q4(j.qc), Spine1: q4(j.qc), Spine2: q4(j.qc), Neck: q4(j.qc), Head: q4(j.qh), HeadTop_End: q4(j.qh) }, back = (v) => v.map((x) => -x);
    for (const [d, s, m] of [['Left', 1, 'l'], ['Right', -1, 'r']]) {
      const a = j[m], bend = a.pole, f = new THREE.Vector3(0, 0, 1).applyQuaternion(q4(j[`foot${m}`]));
      W[`${d}Shoulder`] = q4(j.qc); W[`${d}Arm`] = aim([s, 0, 0], [0, 0, -1], d3(a.sh, a.elbow), bend); W[`${d}ForeArm`] = aim([s, 0, 0], [0, 0, -1], d3(a.elbow, a.end), bend);
      for (const n of ['Hand', 'HandMiddle1', 'HandMiddle2', 'HandMiddle3']) W[d + n] = W[`${d}ForeArm`];
      W[`${d}UpLeg`] = aim([0, -1, 0], [0, 0, 1], d3(j[`hip${m}`], j[`knee${m}`]), j[`bend${m}`]); W[`${d}Leg`] = aim(BONES[`${d}Foot`][1], [0, 0, 1], d3(j[`knee${m}`], j[`ank${m}`]), j[`bend${m}`]);
      for (const n of ['Foot', 'ToeBase', 'Toe_End']) W[d + n] = q4(j[`foot${m}`]);
    }
    keys.push((i / 60 - from));
    const root = V([(j.hipl[0] + j.hipr[0]) / 2, 0, (j.hipl[2] + j.hipr[2]) / 2]).multiplyScalar(82.02 / 0.86); root.y = (j.hipl[1] + j.hipr[1]) / 2 * 82.02 / 0.86 - (0.085 * 82.02 / 0.86 - 8); root.add(V([0, 6, 0]).applyQuaternion(W.Hips));
    root.toArray().forEach((v, c) => hips[c].push(v));
    for (const n of names) { const p = BONES[n][0], q = p ? W[p].clone().invert().multiply(W[n]) : W[n], e = new THREE.Euler().setFromQuaternion(q, 'ZYX'); [e.x, e.y, e.z].forEach((v, c) => { const row = curves[n][c], deg = v * 180 / Math.PI, was = row.length ? row[row.length - 1] : deg; row.push(was + ((deg - was + 540) % 360 + 360) % 360 - 180); }); }
  }
  let id = 1000; const objects = [], links = [], T = keys.map((t) => Math.round(t * 46186158000)), end = T[T.length - 1], ids = {};
  for (const n of names) { ids[n] = id++; objects.push(`Model: ${ids[n]}, "Model::mixamorig:${n}", "LimbNode" {\n Version: 232\n Properties70:  {\n P: "Lcl Translation", "Lcl Translation", "", "A",${BONES[n][1].join(',')}\n }\n }`); links.push(`C: "OO",${ids[n]},${BONES[n][0] ? ids[BONES[n][0]] : 0}`); }
  const stack = id++, layer = id++; objects.push(`AnimationStack: ${stack}, "AnimStack::mixamo.com", "" {\n Properties70:  {\n P: "LocalStop", "KTime", "Time", "",${end}\n }\n }`, `AnimationLayer: ${layer}, "AnimLayer::BaseLayer", "" {\n }`); links.push(`C: "OO",${layer},${stack}`);
  const track = (n, prop, short, rows) => { const node = id++; objects.push(`AnimationCurveNode: ${node}, "AnimCurveNode::${short}", "" {\n Properties70:  {\n P: "d|X", "Number", "", "A",${rows[0][0]}\n P: "d|Y", "Number", "", "A",${rows[1][0]}\n P: "d|Z", "Number", "", "A",${rows[2][0]}\n }\n }`); links.push(`C: "OO",${node},${layer}`, `C: "OP",${node},${ids[n]}, "${prop}"`);
    rows.forEach((row, c) => { const cv = id++; objects.push(`AnimationCurve: ${cv}, "AnimCurve::", "" {\n Default: 0\n KeyVer: 4008\n KeyTime: *${T.length} {\n a: ${T.join(',')}\n }\n KeyValueFloat: *${row.length} {\n a: ${row.map((v) => v.toFixed(5)).join(',')}\n }\n }`); links.push(`C: "OP",${cv},${node}, "d|${'XYZ'[c]}"`); }); };
  track('Hips', 'Lcl Translation', 'T', hips); for (const n of names) track(n, 'Lcl Rotation', 'R', curves[n]);
  const file = `; FBX 7.4.0 project file\n; Made by Shotline for testing\nFBXHeaderExtension:  {\n FBXHeaderVersion: 1003\n FBXVersion: 7400\n}\nGlobalSettings:  {\n Version: 1000\n Properties70:  {\n P: "UpAxis", "int", "Integer", "",1\n P: "UnitScaleFactor", "double", "Number", "",1\n }\n}\nObjects:  {\n${objects.join('\n')}\n}\nConnections:  {\n${links.join('\n')}\n}\n`;
  let deep = 0; // the reader goes by tabs
  return file.split('\n').map((l) => { l = l.trim(); if (l === '}') deep--; const r = '\t'.repeat(deep) + l; if (l.endsWith('{')) deep++; return r; }).join('\n');
}
