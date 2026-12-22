// Writes test/sample/models/spinner.glb: a small lantern-like block with one animation, "Spin" (one turn every 2 s).
// Used by the self-test to check model loading and animation. Run: node test/make-test-model.mjs
import fs from 'node:fs';
const pos = [], nrm = [], idx = [];
const face = (n, u, v) => { const b = pos.length / 3; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let k = 0; k < 3; k++) { pos.push((n[k] + u[k] * a + v[k] * c) * [0.3, 0.5, 0.3][k]); nrm.push(n[k]); } } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
face([1, 0, 0], [0, 0, -1], [0, 1, 0]); face([-1, 0, 0], [0, 0, 1], [0, 1, 0]); face([0, 1, 0], [1, 0, 0], [0, 0, -1]);
face([0, -1, 0], [1, 0, 0], [0, 0, 1]); face([0, 0, 1], [1, 0, 0], [0, 1, 0]); face([0, 0, -1], [-1, 0, 0], [0, 1, 0]);
const times = [0, 0.5, 1, 1.5, 2], quats = times.flatMap((t) => { const a = Math.PI * t / 2; return [0, Math.sin(a), 0, Math.cos(a)]; });
const parts = [new Float32Array(pos), new Float32Array(nrm), new Uint16Array(idx), new Float32Array(times), new Float32Array(quats)];
let off = 0; const views = parts.map((p) => { const v = { buffer: 0, byteOffset: off, byteLength: p.byteLength }; off += Math.ceil(p.byteLength / 4) * 4; return v; });
const bin = Buffer.alloc(off); parts.forEach((p, i) => Buffer.from(p.buffer).copy(bin, views[i].byteOffset));
const json = {
  asset: { version: '2.0', generator: 'Shotline test' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'spinner', mesh: 0 }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0 }] }],
  materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.85, 0.6, 0.2, 1], metallicFactor: 0.6, roughnessFactor: 0.35 } }],
  buffers: [{ byteLength: off }], bufferViews: views,
  accessors: [
    { bufferView: 0, componentType: 5126, count: pos.length / 3, type: 'VEC3', min: [-0.3, -0.5, -0.3], max: [0.3, 0.5, 0.3] },
    { bufferView: 1, componentType: 5126, count: nrm.length / 3, type: 'VEC3' },
    { bufferView: 2, componentType: 5123, count: idx.length, type: 'SCALAR' },
    { bufferView: 3, componentType: 5126, count: times.length, type: 'SCALAR', min: [0], max: [2] },
    { bufferView: 4, componentType: 5126, count: times.length, type: 'VEC4' }],
  animations: [{ name: 'Spin', samplers: [{ input: 3, output: 4, interpolation: 'LINEAR' }], channels: [{ sampler: 0, target: { node: 0, path: 'rotation' } }] }]
};
let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
const chunk = (b, type) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(type, 4); return Buffer.concat([h, b]); };
fs.writeFileSync(new URL('./sample/models/spinner.glb', import.meta.url), Buffer.concat([head, chunk(js, 0x4E4F534A), chunk(bin, 0x004E4942)]));
console.log('wrote spinner.glb');
