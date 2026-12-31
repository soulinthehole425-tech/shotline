// Builds the 3D scene from scene.yaml data, moves the camera for each shot, and draws frames.
import * as THREE from 'three';
import { JOINTS, FINGERS, RATE, pieces, bakeAll } from './person.js';
import { bakeAll as classicBake } from './classic/person.js';
import { spaceOf } from './solids.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadBody, buildBody, poseBody } from './body.js';
import { loadMovement } from './movement-file.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneModel } from 'three/addons/utils/SkeletonUtils.js';

export const PRESETS = {
  'golden-hour': { sky: '#d98a55', horizon: '#f0b67c', fogNear: 160, fogFar: 1100, sun: '#ffbf80', sunI: 3.2, sunDir: [-0.75, 0.2, -0.4], disc: '#ffe2b0', discR: 70, hemiSky: '#ffd9b0', hemiGround: '#6a4434', hemiI: 1.6, exposure: 1.15 },
  'day': { sky: '#6fa8dc', horizon: '#cfe3f3', fogNear: 300, fogFar: 1800, sun: '#fff6e8', sunI: 3.2, sunDir: [0.35, 0.8, 0.45], disc: '#ffffff', discR: 40, hemiSky: '#cfe6ff', hemiGround: '#5a4a3a', hemiI: 1.0, exposure: 1.0 },
  'overcast': { sky: '#8f979e', horizon: '#b6bcc0', fogNear: 120, fogFar: 900, sun: '#e8ecef', sunI: 0.6, sunDir: [0.2, 1, 0.3], disc: '#c9cdd0', discR: 0, hemiSky: '#d4d9dc', hemiGround: '#4a4a48', hemiI: 1.7, exposure: 1.0 },
  'blue-hour': { sky: '#22325e', horizon: '#5a6b9a', fogNear: 140, fogFar: 1000, sun: '#9fb2ff', sunI: 0.6, sunDir: [0.6, 0.08, -0.8], disc: '#c7d2ff', discR: 0, hemiSky: '#6b7fb8', hemiGround: '#1c1f2e', hemiI: 0.75, exposure: 1.05 },
  'night': { sky: '#060b18', horizon: '#14203a', fogNear: 90, fogFar: 800, sun: '#8ea6ff', sunI: 0.4, sunDir: [-0.35, 0.5, -0.8], disc: '#e3e8f5', discR: 18, hemiSky: '#26355e', hemiGround: '#05070c', hemiI: 0.35, exposure: 1.1 }
};

export const MOVES = ['static', 'push-in', 'pull-out', 'crane-up', 'crane-down', 'orbit-left', 'orbit-right', 'pan-left', 'pan-right', 'truck-left', 'truck-right'];

const ease = (p) => p * p * (3 - 2 * p);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const UP = new THREE.Vector3(0, 1, 0);
const lerp = (a, b, k) => a + (b - a) * k;
// A shot value that may change across the shot: [from, to] at progress p (0..1).
const across = (r, p, d) => (r ? lerp(r[0], r[1], p) : d);
// Repeatable "random" numbers, so every preview and export of a film looks the same.
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Smooth wobble for wind-shaken cameras.
const wobble = (t, s) => Math.sin(t * 13.1 + s) * 0.5 + Math.sin(t * 7.3 + s * 2.1) * 0.3 + Math.sin(t * 23.7 + s * 3.7) * 0.2;
const SNOW_MAX = 40000, SNOW_BOX = 28;
const WIND_SPEED = 16; // metres per second at wind: 1
const JUMP = 8; // moving faster than this (m/s) is a cut in position, not walking
const RAIN_AIR = new THREE.Color('#4c5662'); // rain air: dark slate, so the drops read light against it
const STORM = new THREE.Color('#b7bfc9'); // storm air: a little darker than the flakes, so the snow reads

// live: the on-screen preview, which must keep up with playback. It works out shading and glow at lower detail;
// exports, thumbnails and storyboards get full detail.
export function setupRenderer(renderer, live = false) {
  renderer.shotlineLive = live;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

// ---------- Surfaces ----------
// How a surface reacts to light. Anything not matte also picks up reflections of the sky.
const FINISH = {
  matte: { roughness: 0.88, metalness: 0 },
  satin: { roughness: 0.5, metalness: 0 },
  glossy: { roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 },
  metal: { roughness: 0.32, metalness: 1 },
  chrome: { roughness: 0.06, metalness: 1 },
  glass: { roughness: 0.04, metalness: 0, transmission: 1, thickness: 0.4, ior: 1.5 },
  cloth: { roughness: 0.95, metalness: 0, sheen: 1, sheenRoughness: 0.6 },
  skin: { roughness: 0.55, metalness: 0, sheen: 0.25, sheenRoughness: 0.5 }
};
// Surface detail drawn by code, no image files: bumps, a little colour variation and rough/smooth patches.
// tile: metres one repeat covers; bump: depth; vary: how much the colour varies.
const PATTERN = {
  rock: { tile: 4, bump: 3, vary: 0.4 }, concrete: { tile: 1.5, bump: 0.5, vary: 0.16 }, wood: { tile: 1.2, bump: 0.8, vary: 0.28 },
  bark: { tile: 1.5, bump: 4, vary: 0.45 }, fabric: { tile: 0.3, bump: 0.8, vary: 0.15 }, metal: { tile: 0.8, bump: 0.15, vary: 0.1 },
  snow: { tile: 3, bump: 0.6, vary: 0.06 }, grass: { tile: 1, bump: 1.5, vary: 0.35 }, skin: { tile: 0.3, bump: 0.1, vary: 0.05 }
};
const patterns = new Map();
function pattern(kind) {
  if (patterns.has(kind)) return patterns.get(kind);
  const N = 256, r = rng(kind.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  // Value noise that wraps around, so the pattern tiles without seams. cx, cy: cells across and down.
  const layer = (cx, cy = cx) => {
    const g = Array.from({ length: cx * cy }, r), at = (i, j) => g[(j % cy) * cx + (i % cx)];
    return (x, y) => {
      const fx = x / N * cx, fy = y / N * cy, ix = Math.floor(fx), iy = Math.floor(fy), sx = ease(fx - ix), sy = ease(fy - iy);
      return lerp(lerp(at(ix, iy), at(ix + 1, iy), sx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), sx), sy);
    };
  };
  const fbm = (octs) => { const ls = octs.map(([cx, cy, w]) => [layer(cx, cy), w]), sum = octs.reduce((a, o) => a + o[2], 0); return (x, y) => ls.reduce((a, [l, w]) => a + l(x, y) * w, 0) / sum; };
  let f;
  if (kind === 'rock') { const n = fbm([[4, 4, 1], [8, 8, 0.6], [16, 16, 0.35], [32, 32, 0.2], [64, 64, 0.12]]); f = (x, y) => Math.pow(n(x, y), 1.4) * 1.3; }
  else if (kind === 'concrete') { const n = fbm([[8, 8, 0.5], [64, 64, 1], [128, 128, 0.7]]); f = n; }
  else if (kind === 'wood') { const n = fbm([[2, 4, 1], [4, 8, 0.5]]), g = layer(6, 128); f = (x, y) => 0.6 * (0.5 + 0.5 * Math.sin((y / N * 7 + n(x, y) * 2.5) * Math.PI * 2)) + 0.4 * g(x, y); }
  else if (kind === 'bark') { const n = fbm([[12, 2, 1], [24, 4, 0.6], [48, 8, 0.3]]); f = (x, y) => Math.pow(n(x, y), 1.8) * 1.6; }
  else if (kind === 'fabric') { const n = layer(64), k = 32 / N; f = (x, y) => { const over = (Math.floor(x * k) + Math.floor(y * k)) % 2, a = Math.abs(Math.sin(Math.PI * x * k)), b = Math.abs(Math.sin(Math.PI * y * k)); return 0.75 * (over ? a : b) + 0.25 * n(x, y); }; }
  else if (kind === 'metal') { const n = fbm([[2, 128, 1], [4, 256, 0.6], [8, 8, 0.4]]); f = n; }
  else if (kind === 'snow') { const n = fbm([[8, 8, 1], [32, 32, 0.4]]), s = layer(256); f = (x, y) => n(x, y) * 0.85 + (s(x, y) > 0.93 ? 0.3 : 0); }
  else if (kind === 'grass') { const n = fbm([[64, 16, 1], [128, 32, 0.8], [8, 8, 0.5]]); f = n; }
  else { const n = fbm([[32, 32, 1], [128, 128, 0.5]]); f = n; }
  const bump = document.createElement('canvas'), tint = document.createElement('canvas');
  bump.width = bump.height = tint.width = tint.height = N;
  const bi = bump.getContext('2d').createImageData(N, N), ti = tint.getContext('2d').createImageData(N, N), vary = PATTERN[kind].vary;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = clamp01(f(x, y)), i = (y * N + x) * 4, c = Math.round(255 * (1 - vary * (1 - v)));
    bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = Math.round(v * 255); bi.data[i + 3] = 255;
    ti.data[i] = ti.data[i + 1] = ti.data[i + 2] = c; ti.data[i + 3] = 255;
  }
  bump.getContext('2d').putImageData(bi, 0, 0); tint.getContext('2d').putImageData(ti, 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const out = { bump: tex(bump, false), tint: tex(tint, true) };
  patterns.set(kind, out);
  return out;
}

// ---------- Sculpted shapes ----------
// lathe: an outline [[radius, height], ...] from bottom to top, spun round the upright axis (bodies, heads, vases, trunks).
// A few points are enough: the outline is drawn as a smooth curve through them, unless facets: true keeps the corners.
function latheGeo(o) {
  const pts = o.profile.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y));
  // A smooth curve through the points that never rises above the outline's top or dips below its bottom
  // (a plain spline can bulge past them: a mountain's top pushing up through whatever stands on it).
  const lo = Math.min(...pts.map((p) => p.y)), hi = Math.max(...pts.map((p) => p.y));
  const line = o.facets ? pts : new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, p.y, 0)), false, 'centripetal')
    .getPoints(Math.min(160, pts.length * 12)).map((p) => new THREE.Vector2(Math.max(0, p.x), THREE.MathUtils.clamp(p.y, lo, hi)));
  return new THREE.LatheGeometry(line, o.sides);
}
// tube: a smooth line through points [[x, y, z], ...] with a thickness that can change along it (tails, tentacles, horns, limbs, cables).
function tubeGeo(o) {
  const curve = new THREE.CatmullRomCurve3(o.path.map(V), false, 'centripetal');
  const segs = o.facets ? Math.max(4, o.path.length * 3) : Math.min(256, Math.max(32, o.path.length * 16)), sides = o.sides;
  const fr = curve.computeFrenetFrames(segs, false), r = o.radii;
  const radiusAt = (u) => { if (r.length === 1) return r[0]; const f = u * (r.length - 1), i = Math.min(r.length - 2, Math.floor(f)); return lerp(r[i], r[i + 1], ease(f - i)); };
  const pos = [], uv = [], idx = [], ring = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, p = curve.getPointAt(u), R = radiusAt(u);
    ring.push(p);
    for (let j = 0; j < sides; j++) {
      const a = j / sides * Math.PI * 2, n = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
      pos.push(p.x + n.x * R, p.y + n.y * R, p.z + n.z * R); uv.push(u, j / sides);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides;
    idx.push(a, b, c, b, d, c);
  }
  // Close both ends (separate points, so the edge stays crisp).
  for (const [i, dir] of [[0, 1], [segs, -1]]) {
    const c = pos.length / 3; pos.push(ring[i].x, ring[i].y, ring[i].z); uv.push(i / segs, 0.5);
    const first = pos.length / 3;
    for (let j = 0; j < sides; j++) { const k = (i * sides + j) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2]); uv.push(i / segs, j / sides); }
    for (let j = 0; j < sides; j++) { const a = first + j, b = first + (j + 1) % sides; if (dir > 0) idx.push(c, b, a); else idx.push(c, a, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// mesh: corner points [[x, y, z], ...] and faces listing which points join, as triangles [a, b, c] or four-sided [a, b, c, d].
function meshGeo(o) {
  const g = new THREE.BufferGeometry(), idx = [];
  for (const f of o.faces) { idx.push(f[0], f[1], f[2]); if (f.length === 4) idx.push(f[0], f[2], f[3]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.points.flat(), 3));
  g.setIndex(idx);
  g.computeBoundingBox();
  const b = g.boundingBox, s = b.getSize(new THREE.Vector3()), big = Math.max(s.x, s.y, s.z) || 1; // a flat projection, so textures still land
  g.setAttribute('uv', new THREE.Float32BufferAttribute(o.points.flatMap(([x, y, z]) => [(x - b.min.x + (z - b.min.z) * 0.5) / big, (y - b.min.y) / big]), 2));
  g.computeVertexNormals();
  return g;
}
const SCULPTED = new Set(['lathe', 'tube', 'mesh']);

function material(o, geo) {
  if (o.glow) return new THREE.MeshBasicMaterial({ color: new THREE.Color(o.color).multiplyScalar(2.4 * o.glow) }); // bright enough to bloom
  const f = { ...(FINISH[o.finish] || FINISH.matte) };
  if (o.roughness != null) f.roughness = o.roughness;
  if (o.metalness != null) f.metalness = o.metalness;
  const physical = f.clearcoat || f.transmission || f.sheen;
  if (f.sheen) f.sheenColor = new THREE.Color(o.color).lerp(new THREE.Color('#ffffff'), 0.5);
  const m = physical ? new THREE.MeshPhysicalMaterial({ color: o.color, ...f }) : new THREE.MeshStandardMaterial({ color: o.color, ...f });
  if (o.texture && PATTERN[o.texture]) {
    geo.computeBoundingBox();
    const pt = PATTERN[o.texture], src = pattern(o.texture), big = Math.max(1e-3, ...geo.boundingBox.getSize(new THREE.Vector3()).toArray());
    const reps = Math.max(1, Math.round(big / pt.tile));
    const use = (t) => { const c = t.clone(); c.repeat.set(reps, reps); return c; };
    m.map = use(src.tint); m.bumpMap = use(src.bump); m.bumpScale = pt.bump; m.roughnessMap = m.map;
  }
  if (o.facets) m.flatShading = true; // the low-poly look: every face lit on its own
  if (SCULPTED.has(o.shape)) m.side = THREE.DoubleSide; // an open outline or hand-made faces look right from both sides
  return m;
}

// ---------- Models (glTF / GLB files in the project folder) ----------
const gltf = new GLTFLoader();
const draco = new DRACOLoader();
draco.setDecoderPath(new URL('../vendor/three-addons/libs/draco/gltf/', import.meta.url).href);
gltf.setDRACOLoader(draco); gltf.setMeshoptDecoder(MeshoptDecoder);
const modelFiles = new Map(); // url (with the file's date) -> loading
const loadModel = (url) => { if (!modelFiles.has(url)) modelFiles.set(url, gltf.loadAsync(url)); return modelFiles.get(url); };

// ---------- Finishing: soft contact shadows, glow, depth of field ----------
const FX = 1; // sky, sun and snow are drawn, but left out of shadowing and focus
const pipes = new WeakMap(); // one set of effects per drawing surface
// A light almost touching a shiny surface can blow a pixel up to infinity, and the glow pass then spreads it over the whole
// frame as black. This keeps every pixel to a sane brightness first.
const SANE = { uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; float f(float x) { return x >= 0.0 ? min(x, 40.0) : 0.0; } void main() { vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(f(c.r), f(c.g), f(c.b), 1.0); }' };
function pipeFor(renderer, scene) {
  let p = pipes.get(renderer);
  if (p) return p;
  const live = renderer.shotlineLive;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: live ? 2 : 4 }));
  const solids = new THREE.PerspectiveCamera(); // the camera, seeing only solid things
  const render = new RenderPass(scene, solids);
  const ao = new GTAOPass(scene, solids, 1, 1);
  ao.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1, thickness: 1.5, distanceFallOff: 1, scale: 1.1, samples: live ? 8 : 16 });
  if (live) { const full = ao.setSize.bind(ao); ao.setSize = (w, h) => full(Math.ceil(w / 2), Math.ceil(h / 2)); } // shading at half size: soft anyway
  ao.blendIntensity = 0.9;
  const dof = new BokehPass(scene, solids, { focus: 10, aperture: 0.0002, maxblur: 0.01 });
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.5, 2.2);
  [render, ao, new ShaderPass(SANE), dof, bloom, new OutputPass()].forEach((x) => composer.addPass(x));
  p = { composer, render, ao, dof, bloom, solids, pmrem: new THREE.PMREMGenerator(renderer), env: new Map(), w: 0, h: 0 };
  pipes.set(renderer, p);
  return p;
}
const SIZE = new THREE.Vector2(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion();

// Where a path puts something at film time t. Positions move at a steady speed between points; turns ease.
function samplePath(keys, prop, t, eased) {
  let prev = null;
  for (const k of keys) {
    if (!k[prop]) continue;
    if (k.t >= t) {
      if (!prev) return k[prop];
      const span = k.t - prev.t, q = span > 0 ? (t - prev.t) / span : 1, e = eased ? ease(q) : q;
      return [0, 1, 2].map((i) => lerp(prev[prop][i], k[prop][i], e));
    }
    prev = k;
  }
  return prev ? prev[prop] : null;
}

// How far something on a path has walked by time t, in metres. Jumps don't count as steps.
function walked(a, t) {
  if (!a.path) {
    const d = a.from.distanceTo(a.to), span = a.end - a.start;
    return span > 0 && d / span <= JUMP ? d * clamp01((t - a.start) / span) : 0;
  }
  let sum = 0, prev = null;
  for (const k of a.path) {
    if (!k.at) continue;
    if (prev && t > prev.t) {
      const d = Math.hypot(k.at[0] - prev.at[0], k.at[1] - prev.at[1], k.at[2] - prev.at[2]), span = k.t - prev.t;
      if (span > 0 && d / span <= JUMP) sum += d * clamp01((t - prev.t) / span);
    }
    prev = k;
  }
  return sum;
}

const SNOW_VERT = `
attribute vec3 flake; attribute vec2 misc;
uniform vec3 cam, drift, vel; uniform float time, fallT, windK, box, shutter, vis, px, fallK, thin, swayK;
varying vec2 vQ; varying float vA, vCap;
void main() {
  float sway = sin(time * 1.3 + misc.y) * 0.6 * (1.0 - 0.7 * windK) * swayK;
  vec3 p = flake + drift + vec3(sway, -misc.x * fallT * fallK, sway * 0.5);
  p = mod(p - cam + box * 0.5, box) - box * 0.5 + cam;
  vec3 v = vel - vec3(0.0, misc.x * (1.0 + windK) * fallK, 0.0);
  vec4 a = viewMatrix * vec4(p, 1.0), b = viewMatrix * vec4(p - v * shutter, 1.0);
  float d = length(a.xyz);
  vQ = position.xy; vA = 0.0; vCap = 1.0;
  if (a.z > -0.4 || b.z > -0.4) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec4 ca = projectionMatrix * a, cb = projectionMatrix * b;
  float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
  vec2 k = vec2(aspect, 1.0), na = ca.xy / ca.w * k, nb = cb.xy / cb.w * k, dir = na - nb;
  float len = length(dir); dir = len > 1e-5 ? dir / len : vec2(0.0, 1.0);
  float r = (0.012 + 0.014 * fract(misc.y * 7.0)) * thin * projectionMatrix[1][1] / -a.z;
  float rr = max(r, px * 1.1); // never thinner than about a pixel; fade instead
  vec2 at = mix(nb - dir * rr, na + dir * rr, position.y * 0.5 + 0.5) + vec2(-dir.y, dir.x) * position.x * rr;
  gl_Position = vec4(at / k * ca.w, ca.z, ca.w);
  vCap = rr / (len * 0.5 + rr); // rounded ends: a still flake is a dot, a fast one a streak
  vA = min(1.0, r / rr) * smoothstep(0.5, 1.6, d) * (1.0 - smoothstep(box * 0.35, box * 0.5, d)) * exp(-d / (vis * 0.9));
}`;
const SNOW_FRAG = `
uniform vec3 tint; uniform float alpha; varying vec2 vQ; varying float vA, vCap;
void main() {
  float a = alpha * vA * (1.0 - smoothstep(0.2, 1.0, length(vec2(vQ.x, max(0.0, (abs(vQ.y) - 1.0 + vCap) / vCap)))));
  if (a < 0.01) discard;
  gl_FragColor = vec4(tint, a);
  #include <colorspace_fragment>
}`;
// Sheets of blown snow sweeping across the frame in strong wind.
const GUST_FRAG = `
uniform vec3 tint; uniform vec2 dir; uniform float aspect, moved, strength; varying vec2 vQ;
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 q = vQ * vec2(aspect, 1.0);
  float a = dot(q, dir), b = dot(q, vec2(-dir.y, dir.x));
  float n = noise(vec2(a * 0.9 - moved * 0.16, b * 2.2)) * 0.6 + noise(vec2(a * 2.0 - moved * 0.34, b * 6.0) + 17.0) * 0.4;
  gl_FragColor = vec4(tint, strength * smoothstep(0.35, 0.8, n));
  #include <colorspace_fragment>
}`;

export class Stage {
  constructor() {
    this.scene = new THREE.Scene();
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.animated = [];
    this.byId = new Map();
    this.lightingName = null;

    this.hemi = new THREE.HemisphereLight();
    this.sun = new THREE.DirectionalLight();
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -320, right: 320, top: 320, bottom: -320, near: 1, far: 2400 });
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.radius = 3;
    this.scene.add(this.hemi, this.sun, this.sun.target);

    // Sky dome with a horizon-to-top gradient, and a sun or moon disc.
    const skyGeo = new THREE.SphereGeometry(4000, 32, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 horizon; varying vec3 vP; void main(){ float h = clamp(vP.y * 2.2, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, pow(h, 0.7)), 1.0);\n#include <colorspace_fragment>\n}'
    });
    this.sky = new THREE.Mesh(skyGeo, this.skyMat);
    this.disc = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshBasicMaterial({ fog: false, toneMapped: false }));
    this.scene.add(this.sky, this.disc);
    this.sky.layers.set(FX); this.disc.layers.set(FX);
    this.gen = 0; this.ready = Promise.resolve(); this.problems = []; this.mixers = []; this.lamps = [];

    // Snow: flakes in a box that travels with the camera. Each flake's place is worked out from film time,
    // so scrubbing, previews and exports always show the same snowfall.
    const r = rng(7), start = new Float32Array(SNOW_MAX * 3), misc = new Float32Array(SNOW_MAX * 2); // misc: fall speed, sway phase
    for (let i = 0; i < SNOW_MAX; i++) { for (let k = 0; k < 3; k++) start[i * 3 + k] = r() * SNOW_BOX; misc[i * 2] = 1.4 + r() * 1.6; misc[i * 2 + 1] = r() * 6.28; }
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.setAttribute('flake', new THREE.InstancedBufferAttribute(start, 3));
    geo.setAttribute('misc', new THREE.InstancedBufferAttribute(misc, 2));
    const u = (value) => ({ value });
    this.snow = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: SNOW_VERT, fragmentShader: SNOW_FRAG,
      uniforms: { cam: u(new THREE.Vector3()), drift: u(new THREE.Vector3()), vel: u(new THREE.Vector3()), tint: u(new THREE.Color()), time: u(0), fallT: u(0), windK: u(0), box: u(SNOW_BOX), shutter: u(1 / 60), vis: u(1000), px: u(1 / 500), fallK: u(1), thin: u(1), swayK: u(1), alpha: u(1) }
    }));
    // Rain: the same drops, falling about nine times faster, thin and streaked, with no flutter.
    const rgeo = new THREE.InstancedBufferGeometry();
    for (const k of ['position', 'flake', 'misc']) rgeo.setAttribute(k, geo.getAttribute(k));
    rgeo.setIndex(geo.getIndex());
    const rmat = this.snow.material.clone();
    Object.assign(rmat.uniforms, { fallK: u(9), thin: u(0.3), swayK: u(0), shutter: u(1 / 24), alpha: u(0.55) });
    this.rain = new THREE.Mesh(rgeo, rmat);
    this.rain.frustumCulled = false; this.rain.renderOrder = 5; this.rain.layers.set(FX);
    this.scene.add(this.rain);
    this.gust = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, fragmentShader: GUST_FRAG,
      vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      uniforms: { tint: u(new THREE.Color()), dir: u(new THREE.Vector2(1, 0)), aspect: u(1), moved: u(0), strength: u(0) }
    }));
    this.snow.frustumCulled = this.gust.frustumCulled = false;
    this.snow.renderOrder = 5; this.gust.renderOrder = 6;
    this.snow.layers.set(FX); this.gust.layers.set(FX);
    this.scene.add(this.snow, this.gust);
    this.fogColor = new THREE.Color(); this.tmpA = new THREE.Color(); this.tmpB = new THREE.Color();
  }

  setLighting(name) {
    const p = PRESETS[name] || PRESETS['golden-hour'];
    if (this.lightingName === name) return p;
    this.lightingName = name;
    this.skyMat.uniforms.top.value.set(p.sky);
    this.skyMat.uniforms.horizon.value.set(p.horizon);
    this.scene.fog = new THREE.Fog(p.horizon, p.fogNear, p.fogFar);
    this.scene.background = new THREE.Color(p.horizon);
    this.hemi.color.set(p.hemiSky); this.hemi.groundColor.set(p.hemiGround); this.hemi.intensity = (p.hemiI * 0.6) * (this.data && this.data.fill != null ? this.data.fill : 1); // the rest comes from the sky's reflections
    this.sun.color.set(p.sun); this.sun.intensity = p.sunI;
    const d = V(p.sunDir).normalize();
    this.sunDir = d;
    this.sun.position.copy(d.clone().multiplyScalar(900));
    this.disc.position.copy(d.clone().multiplyScalar(3500));
    this.disc.scale.setScalar(p.discR || 0.001);
    this.disc.visible = p.discR > 0;
    this.disc.material.color.set(p.disc).multiplyScalar(3); // bright enough to glow
    this.exposure = p.exposure;
    return p;
  }

  build(data) {
    this.root.traverse((o) => {
      if (o.userData.shared) return; // a model's parts belong to the loaded file, used again next time
      if (o.geometry) o.geometry.dispose();
      if (o.material) { for (const k of ['map', 'bumpMap']) if (o.material[k]) o.material[k].dispose(); o.material.dispose(); }
    });
    this.root.clear();
    for (const l of this.lamps) { this.scene.remove(l.lamp); l.lamp.dispose(); }
    this.lamps = [];
    this.animated = []; this.limbs = []; this.mixers = []; this.people = []; this.byId.clear();
    const film = data.shots.reduce((s, x) => s + x.length, 0), cast = [];
    this.problems = []; const gen = ++this.gen, pending = [];
    const bare = data.hideLoose === true || this.hideLoose === true; // guide videos for a video AI: loose hair and cloth come out stiff there
    const make = (o, parent, walker = null) => {
      if (bare && o.loosePart) return;
      let node;
      if (o.shape === 'group' || o.shape === 'model' || o.shape === 'person') node = new THREE.Group();
      else {
        let geo;
        if (o.shape === 'box') geo = o.round > 0 ? new RoundedBoxGeometry(...o.size, 3, Math.min(o.round, Math.min(...o.size) / 2)) : new THREE.BoxGeometry(...o.size);
        else if (o.shape === 'capsule') geo = new THREE.CapsuleGeometry(o.radius, Math.max(0, o.height - 2 * o.radius), o.sides ? Math.max(1, Math.round(o.sides / 4)) : 8, o.sides || 32);
        else if (o.shape === 'sphere') geo = new THREE.SphereGeometry(o.radius, o.sides || 48, Math.max(2, Math.round((o.sides || 48) / 2)));
        else if (o.shape === 'cylinder') geo = new THREE.CylinderGeometry(o.top ?? o.radius, o.radius, o.height, o.sides || Math.max(32, Math.min(96, Math.round(o.radius))));
        else if (o.shape === 'cone') geo = new THREE.ConeGeometry(o.radius, o.height, o.sides || 48);
        else if (o.shape === 'lathe') geo = latheGeo(o);
        else if (o.shape === 'tube') geo = tubeGeo(o);
        else if (o.shape === 'mesh') geo = meshGeo(o);
        node = new THREE.Mesh(geo, material(o, geo));
        node.castShadow = !o.glow; node.receiveShadow = !o.glow;
      }
      node.position.set(...o.position);
      node.rotation.set(...o.rotation.map((r) => r * Math.PI / 180));
      if (o.scale && o.shape !== 'model') Array.isArray(o.scale) ? node.scale.set(...o.scale) : node.scale.setScalar(o.scale); // a model scales its file instead
      node.name = o.id;
      this.byId.set(o.id, node);
      if (o.animate && o.animate.path) this.animated.push({ node, path: o.animate.path, rest: o.rotation });
      else if (o.animate) this.animated.push({ node, from: V(o.position), to: V(o.animate.to), start: o.animate.start, end: o.animate.end });
      if (o.walk && o.animate) walker = { move: this.animated[this.animated.length - 1], stride: o.walk };
      if (o.swing && walker) this.limbs.push({ node, walker, rest: o.rotation[0], swing: o.swing, phase: o.phase });
      if (o.light) { // lights up what's around it; kept outside the object so it can fade to nothing without being removed
        const lamp = new THREE.PointLight(o.color, 0, o.reach, 2);
        this.scene.add(lamp); this.lamps.push({ node, lamp, power: o.light });
      }
      if (o.shape === 'person') cast.push([node, o]);
      if (o.shape === 'model') pending.push(this.placeModel(node, o, walker, gen));
      (o.children || []).forEach((c) => make(c, node, walker));
      parent.add(node);
    };
    data.objects.forEach((o) => make(o, this.root));
    if (cast.length) {
      // Where the camera is, so a bent leg can be checked the way the shot sees it.
      const lens = new THREE.PerspectiveCamera(), eyes = new Map(), eye = (t) => { const k = Math.round(t * 30); if (!eyes.has(k)) { const s = this.shotAt(k / 30); this.frameShot(lens, data.shots[s.index], s.local, data.aspect, k / 30, 0); eyes.set(k, lens.position.toArray()); } return eyes.get(k); };
      this.data = data; this.root.updateMatrixWorld(true);
      const people = () => cast.map(([, o]) => ({ ...o, coat: !!o.colors.coat && !bare, braids: bare ? null : o.braids })), bake = () => (data.movement === 'classic' ? classicBake(people(), film) : bakeAll(people(), film, spaceOf(data.objects, eye)));
      const place = () => bake().forEach((b, i) => { this.placePerson(cast[i][0], cast[i][1], b, make); b.notes.forEach((n) => this.problems.push(`${cast[i][1].id}: ${n}`)); (b.check || []).forEach((c) => this.problems.push(`Movement check, ${cast[i][1].id} at ${c.t.toFixed(1)} s: ${c.say}`)); });
      const recorded = cast.flatMap(([, o]) => o.moves.filter((m) => m.url).map((m) => [o.id, m]));
      const skins = cast.filter(([, o]) => o.body === 'real').slice(0, 1).map(([, o]) => loadBody().then((d) => { this.body = d; }, (e) => { this.problems.push(`${o.id}: couldn't use the real body (${e.message || e}).`); }));
      if (!recorded.length && !skins.length) place();
      else pending.push(Promise.all(skins.concat(recorded.map(([, m]) => loadMovement(m.url).then((c) => { m.clip = c; }, (e) => { m.problem = `couldn't use ${m.file}: ${e.message || e}.`; })))).then(() => { if (this.gen === gen) { place(); this.update(this.lastT || 0); this.version++; } }));
    }
    this.data = data;
    this.lightingName = null;
    this.ready = Promise.all(pending).then(() => {});
    this.version = (this.version || 0) + 1;
  }

  // Loads a model file into its group: scaled to height, standing with its feet on the group's position.
  async placeModel(node, o, walker, gen) {
    let g = null;
    try { if (o.url) g = await loadModel(o.url); } catch (e) { this.problems.push(`${o.id}: couldn't read ${o.file} (${e.message || e}).`); }
    if (this.gen !== gen) return;
    if (!g) { // a stand-in the same size, so the shot can still be framed
      const h = o.height || 1.8, box = new THREE.Mesh(new THREE.BoxGeometry(h * 0.35, h, h * 0.35), new THREE.MeshStandardMaterial({ color: '#d0399a', roughness: 0.6 }));
      box.position.y = h / 2; box.castShadow = true; node.add(box);
      return;
    }
    const m = cloneModel(g.scene);
    m.traverse((c) => { if (c.isMesh) { c.castShadow = c.receiveShadow = true; c.userData.shared = true; if (c.isSkinnedMesh) c.frustumCulled = false; } // a jointed body can travel far from where it was loaded
      });
    const size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
    if (o.height) m.scale.multiplyScalar(o.height / Math.max(1e-6, size.y));
    if (o.scale) Array.isArray(o.scale) ? m.scale.multiply(V(o.scale)) : m.scale.multiplyScalar(o.scale);
    m.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(m);
    if (!o.keepOrigin) { m.position.x -= (b.min.x + b.max.x) / 2; m.position.y -= b.min.y; m.position.z -= (b.min.z + b.max.z) / 2; }
    node.add(m);
    if (o.clip != null) {
      const list = g.animations || [];
      const clip = typeof o.clip === 'number' ? list[o.clip] : list.find((a) => a.name.toLowerCase() === String(o.clip).toLowerCase());
      if (!clip) this.problems.push(`${o.id}: ${o.file} has no animation "${o.clip}".${list.length ? ` It has: ${list.map((a) => a.name).join(', ')}.` : ' It has none.'}`);
      else { const mixer = new THREE.AnimationMixer(m); mixer.clipAction(clip).play(); this.mixers.push({ mixer, clip, walker, speed: o.clip_speed || 1 }); }
    }
    this.update(this.lastT || 0);
    this.version++; // the picture changed
  }

  // A person: every joint is a group, and their movement is worked out here once for the whole film.
  placePerson(node, o, b, make) {
    const c = o.colors, coat = c.coat, look = c.plain ? { ...Object.fromEntries(['skin', 'hair', 'top', 'sleeve', 'legs', 'boots', 'sole', 'belt'].map((k) => [k, c.plain])), plain: true } : { skin: c.skin || '#7a4b30', hair: c.hair || '#17110e', top: coat || c.top || '#b5673a', shirt: coat ? c.top || '#d9d3c6' : null, sleeve: coat || c.top || '#b5673a', legs: c.legs || '#3b3f47', boots: c.boots || '#1d1c1c', sole: '#111111', belt: coat || '#1a1716' };
    node.position.set(0, 0, 0); node.rotation.set(0, 0, 0); // their moves already say where they are
    const joints = JOINTS.map((n) => { const g = new THREE.Group(); g.name = `${o.id}-${n}`; g.scale.setScalar(o.height / 1.8); node.add(g); return g; });
    if (o.body !== 'real') pieces(look).forEach((p, i) => make({ sides: 36, glow: 0, ...p, ...(c.plain ? { color: c.plain } : {}), id: `${o.id}-piece-${i}` }, joints[JOINTS.indexOf(p.on)]));
    const fingers = o.body === 'real' ? [] : [0, 1].map((h) => FINGERS.map((f, i) => {
      const hand = joints[JOINTS.indexOf(h ? 'hand-r' : 'hand-l')], base = new THREE.Group(), tip = new THREE.Group();
      base.position.set(0, -0.078 + Math.abs(i - 1.3) * 0.003, f.z); tip.position.y = -f.l; hand.add(base); base.add(tip);
      for (const [g, l, r] of [[base, f.l, f.r], [tip, f.l * 0.92, f.r * 0.9]]) make({ id: `${o.id}-finger-${h}${i}${g === tip ? 'b' : 'a'}`, shape: 'capsule', position: [0, -l / 2, 0], rotation: [0, 0, 0], color: look.skin, finish: 'skin', glow: 0, radius: r, height: l + r * 1.6, sides: 12 }, g);
      return { base, tip, side: h ? -1 : 1, lag: i * 0.06 };
    }));
    const who = { b, joints, fingers, size: o.height / 1.8 };
    const live = (points, index, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points * 3), 3)); g.setIndex(index); const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; node.add(mesh); return mesh; };
    if (b.coat) who.coat = live(b.coat.points, b.coat.index, (() => { const m = material({ shape: 'mesh', color: coat, finish: 'cloth' }); m.side = THREE.DoubleSide; return m; })());
    if (b.braids) { // each braid is a round, slightly beaded tube through its hanging points
      const { count, rows } = b.braids, rings = rows * 5 + 1, n = 7, index = [];
      for (let k = 0; k < count; k++) for (let r = 0; r < rings - 1; r++) for (let i = 0; i < n; i++) { const o0 = k * rings * n, a = o0 + r * n + i, d = o0 + r * n + (i + 1) % n; index.push(a, d, a + n, d, d + n, a + n); }
      who.braids = live(count * rings * n, index, new THREE.MeshStandardMaterial({ color: look.hair, roughness: 0.8 })); who.ring = { rings, n };
    }
    this.people.push(who);
    if (o.body === 'real' && this.body) { who.skin = buildBody(this.body, { build: o.build, face: o.face, wear: c.plain ? { skin: c.skin || '#7a4b30', hair: c.hair || '#17110e', top: c.plain, legs: c.legs || '#2b2f38', boots: c.boots || '#e6e2da' } : look }, (() => { const m = material({ shape: 'mesh', color: '#ffffff', finish: 'matte' }); m.vertexColors = true; return m; })()); node.add(who.skin); }
  }

  movePeople(t) {
    for (const w of this.people) {
      const { b } = w, f = Math.min(b.frames - 1.001, Math.max(0, t * RATE)), i = Math.floor(f), q = f - i, n = JOINTS.length * 7;
      w.joints.forEach((g, j) => {
        const a = i * n + j * 7, c = a + n;
        g.position.set(lerp(b.pose[a], b.pose[c], q), lerp(b.pose[a + 1], b.pose[c + 1], q), lerp(b.pose[a + 2], b.pose[c + 2], q));
        QA.fromArray(b.pose, a + 3); QB.fromArray(b.pose, c + 3); g.quaternion.slerpQuaternions(QA, QB, q);
      });
      w.fingers.forEach((hand, h) => { const k = lerp(b.curl[i * 2 + h], b.curl[i * 2 + 2 + h], q); for (const x of hand) { const u = clamp01(k + x.lag * (1 - k)); x.base.rotation.z = -x.side * u * 1.5; x.tip.rotation.z = -x.side * u * 1.75; } });
      if (w.skin) poseBody(this.body, w.skin, (n) => { const g = w.joints[JOINTS.indexOf(n)]; return { p: g.position, q: g.quaternion }; }, w.size, [0, 1].map((h) => lerp(b.curl[i * 2 + h], b.curl[i * 2 + 2 + h], q)));
      if (w.coat) {
        const p = w.coat.geometry.attributes.position, d = b.coat.data, m = p.array.length;
        for (let k = 0; k < m; k++) p.array[k] = lerp(d[i * m + k], d[i * m + m + k], q);
        p.needsUpdate = true; w.coat.geometry.computeVertexNormals();
      }
      if (w.braids) {
        const { data, count, rows, radius } = b.braids, { rings, n: sides } = w.ring, p = w.braids.geometry.attributes.position, m = count * (rows + 1) * 3; let v = 0;
        for (let k = 0; k < count; k++) {
          const pts = []; for (let r = 0; r <= rows; r++) { const a = i * m + (k * (rows + 1) + r) * 3; pts.push(new THREE.Vector3(lerp(data[a], data[a + m], q), lerp(data[a + 1], data[a + 1 + m], q), lerp(data[a + 2], data[a + 2 + m], q))); }
          const line = new THREE.CatmullRomCurve3(pts), side = new THREE.Vector3(1, 0, 0);
          for (let r = 0; r < rings; r++) {
            const u = r / (rings - 1), c = line.getPoint(u), d = line.getTangent(u); side.addScaledVector(d, -side.dot(d)).normalize(); const up = d.clone().cross(side);
            const R = radius * (1 - 0.35 * u) * (r % 2 ? 1.12 : 0.92) * (r === rings - 1 ? 0.15 : 1);
            for (let s = 0; s < sides; s++) { const a = s / sides * Math.PI * 2; p.array[v++] = c.x + (side.x * Math.cos(a) + up.x * Math.sin(a)) * R; p.array[v++] = c.y + (side.y * Math.cos(a) + up.y * Math.sin(a)) * R; p.array[v++] = c.z + (side.z * Math.cos(a) + up.z * Math.sin(a)) * R; }
          }
        }
        p.needsUpdate = true; w.braids.geometry.computeVertexNormals();
      }
    }
  }

  // Move animated objects to film time t (seconds).
  update(t) {
    this.lastT = t;
    for (const a of this.animated) {
      if (a.path) {
        const at = samplePath(a.path, 'at', t, false), rot = samplePath(a.path, 'rotation', t, true), sc = samplePath(a.path, 'scale', t, true);
        if (at) a.node.position.set(at[0], at[1], at[2]);
        if (sc) { a.node.scale.set(sc[0], sc[1], sc[2]); a.node.visible = Math.max(...sc) > 1e-3; } // grown from nothing, or shrunk away
        if (rot) a.node.rotation.set(rot[0] * Math.PI / 180, rot[1] * Math.PI / 180, rot[2] * Math.PI / 180);
        continue;
      }
      const p = a.end > a.start ? clamp01((t - a.start) / (a.end - a.start)) : 1;
      a.node.position.lerpVectors(a.from, a.to, p);
    }
    this.movePeople(t);
    // Limbs swing with the distance walked, so feet keep pace with the ground and settle when the walker stops.
    for (const l of this.limbs) {
      const m = l.walker.move, speed = (walked(m, t + 0.2) - walked(m, t - 0.2)) / 0.4;
      const [lo, hi] = l.swing, s = Math.sin((walked(m, t) / l.walker.stride + l.phase) * Math.PI * 2);
      l.node.rotation.x = lerp(l.rest, (lo + hi) / 2 + (hi - lo) / 2 * s, clamp01(speed / 0.5)) * Math.PI / 180;
    }
    // A model's own animation runs with film time; inside a walking group, one loop of it is two steps.
    for (const m of this.mixers) m.mixer.setTime(m.walker ? walked(m.walker.move, t) / m.walker.stride * m.clip.duration : t * m.speed);
    this.root.updateMatrixWorld(true);
    // A light sits on its object and grows and fades with the object's size.
    for (const l of this.lamps) {
      l.lamp.position.setFromMatrixPosition(l.node.matrixWorld);
      l.lamp.intensity = l.power * Math.min(1, l.node.matrixWorld.getMaxScaleOnAxis());
    }
  }

  // Which shot is on screen at film time t.
  shotAt(t) {
    let start = 0;
    const shots = this.data.shots;
    for (let i = 0; i < shots.length; i++) {
      if (t < start + shots[i].length || i === shots.length - 1) return { index: i, local: Math.min(t - start, shots[i].length), start };
      start += shots[i].length;
    }
    return { index: 0, local: 0, start: 0 };
  }

  // Place the camera for a shot at its local time.
  frameShot(camera, shot, local, aspect, t = 0, wind = 0) {
    let pos = V(shot.camera), tgt = V(shot.target);
    const run = clamp01(local / shot.length), glide = shot.glide === 'steady' ? run : ease(run);
    if (shot.cameraTo) pos.lerp(V(shot.cameraTo), glide);
    if (shot.targetTo) tgt.lerp(V(shot.targetTo), glide);
    if (shot.follow && this.byId.has(shot.follow)) {
      const w = new THREE.Vector3(); this.byId.get(shot.follow).getWorldPosition(w);
      pos.add(w); tgt.add(w);
    }
    if (pos.distanceTo(tgt) < 0.01) tgt.z -= 1; // camera on its own aim point: look ahead instead of drawing nothing
    const p = ease(clamp01(local / shot.length)), a = shot.amount;
    const d = pos.distanceTo(tgt);
    switch (shot.move) {
      case 'push-in': pos.lerp(tgt, Math.min(0.85, 0.35 * a * p)); break;
      case 'pull-out': pos.sub(tgt).multiplyScalar(1 + 0.5 * a * p).add(tgt); break;
      case 'crane-up': pos.y += d * 0.3 * a * p; break;
      case 'crane-down': pos.y += d * 0.3 * a * (1 - p); break;
      case 'orbit-left': case 'orbit-right': {
        const ang = (shot.move === 'orbit-left' ? -1 : 1) * 0.7 * a * (p - 0.5);
        pos.sub(tgt).applyAxisAngle(UP, ang).add(tgt); break;
      }
      case 'pan-left': case 'pan-right': {
        const ang = (shot.move === 'pan-left' ? 1 : -1) * 0.45 * a * (p - 0.5);
        tgt.sub(pos).applyAxisAngle(UP, ang).add(pos); break;
      }
      case 'truck-left': case 'truck-right': {
        const side = new THREE.Vector3().subVectors(tgt, pos).cross(UP).normalize();
        const off = side.multiplyScalar((shot.move === 'truck-left' ? -1 : 1) * d * 0.3 * a * (p - 0.5));
        pos.add(off); tgt.add(off); break;
      }
      default: break;
    }
    const shake = across(shot.shake, run, 0);
    if (shake > 0) { // an impact or a hand-held camera: quick jolts, the same every time the film is drawn
      const k = shake * pos.distanceTo(tgt) * 0.03, w = (n) => wobble(t * 1.7, n), side = new THREE.Vector3().subVectors(tgt, pos).cross(UP).normalize();
      pos.addScaledVector(side, k * w(5)).y += k * w(6);
      tgt.addScaledVector(side, k * w(7)).y += k * w(8);
    }
    if (wind > 0) {
      // Wind shakes the camera: a small jitter in position and a slight wobble in aim.
      const dist = pos.distanceTo(tgt), side = new THREE.Vector3().subVectors(tgt, pos).cross(UP).normalize();
      pos.addScaledVector(side, wind * 0.04 * wobble(t, 1)).y += wind * 0.03 * wobble(t, 2);
      tgt.addScaledVector(side, wind * 0.012 * dist * wobble(t, 3)).y += wind * 0.01 * dist * wobble(t, 4);
    }
    const hfov = 2 * Math.atan(36 / (2 * lerp(shot.lens, shot.lensTo ?? shot.lens, glide)));
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov / 2) / aspect));
    camera.aspect = aspect;
    camera.near = 0.12; camera.far = 9000;
    camera.layers.enable(FX);
    camera.position.copy(pos);
    camera.lookAt(tgt);
    if (shot.roll) camera.rotateZ(THREE.MathUtils.degToRad(lerp(shot.roll[0], shot.roll[1], glide)));
    this.aim = tgt; this.aimDist = pos.distanceTo(tgt);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  // Everything needed to draw film time t: objects, lighting and camera.
  pose(camera, t, aspect) {
    const at = this.shotAt(t);
    const shot = this.data.shots[at.index];
    const preset = this.setLighting(shot.lighting || this.data.lighting);
    const p = clamp01(at.local / shot.length);
    const w = { snow: across(shot.snow, p, 0), rain: across(shot.rain, p, 0), wind: across(shot.wind, p, 0), vis: across(shot.visibility, p, null) };
    this.update(t);
    this.frameShot(camera, shot, at.local, aspect, t, w.wind);
    this.shot = shot; this.camera = camera; this.framing = { local: at.local, aspect, t, wind: w.wind };
    this.fitShadow();
    this.sky.position.copy(camera.position);
    this.weather(preset, w);
    this.updateSnow(camera, t, w, aspect);
    return at;
  }

  // Shadows are sharpest when the sun's shadow map only covers what's in view, so it follows the camera's aim.
  fitShadow() {
    const ext = Math.pow(1.25, Math.ceil(Math.log(THREE.MathUtils.clamp(this.aimDist * 1.4, 10, 320)) / Math.log(1.25))); // in steps, so it doesn't shimmer
    const c = this.sun.shadow.camera, step = (2 * ext) / this.sun.shadow.mapSize.x;
    if (c.right !== ext) { c.left = c.bottom = -ext; c.right = c.top = ext; c.updateProjectionMatrix(); }
    const a = this.aim.clone().divideScalar(step).round().multiplyScalar(step);
    this.sun.target.position.copy(a);
    this.sun.position.copy(a).addScaledVector(this.sunDir, 900);
    this.sun.shadow.normalBias = step * 1.5;
    this.sun.target.updateMatrixWorld();
  }

  // The sky, as reflected in shiny things: made once per lighting and drawing surface.
  envMap(p) {
    const name = this.lightingName;
    if (p.env.has(name)) return p.env.get(name);
    const pr = PRESETS[name] || PRESETS['golden-hour'], es = new THREE.Scene();
    const sky = this.skyMat.clone();
    sky.uniforms.top.value = new THREE.Color(pr.sky); sky.uniforms.horizon.value = new THREE.Color(pr.horizon);
    es.add(new THREE.Mesh(this.sky.geometry, sky));
    const ground = new THREE.Mesh(new THREE.CircleGeometry(4000, 24), new THREE.MeshBasicMaterial({ color: pr.hemiGround }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -20; es.add(ground);
    if (pr.discR) { const d = new THREE.Mesh(this.disc.geometry, new THREE.MeshBasicMaterial({ color: new THREE.Color(pr.disc).multiplyScalar(6) })); d.position.copy(V(pr.sunDir).normalize().multiplyScalar(3000)); d.scale.setScalar(pr.discR * 2.5); es.add(d); }
    const tex = p.pmrem.fromScene(es, 0.02, 1, 9000).texture;
    es.traverse((o) => { if (o.material) o.material.dispose(); });
    ground.geometry.dispose();
    p.env.set(name, tex);
    return tex;
  }

  // Snow thickens the air: fog closes in, colours wash toward storm white, the sun dims and hides.
  weather(p, w) {
    const vis = w.vis ?? p.fogFar;
    const haze = clamp01(1 - vis / p.fogFar), white = clamp01(w.snow * 1.1), wet = clamp01(w.rain * 1.2);
    this.fogColor.set(p.horizon).lerp(STORM, white * (this.lightingName === 'night' ? 0.35 : 1));
    this.fogColor.lerp(this.tmpA.copy(RAIN_AIR).multiplyScalar(this.lightingName === 'night' ? 0.35 : 1), wet * 0.75); // rain greys and darkens the air
    this.scene.fog.color.copy(this.fogColor);
    this.scene.fog.near = Math.min(p.fogNear, vis * 0.06);
    this.scene.fog.far = vis;
    this.scene.background.copy(this.fogColor);
    const k = Math.max(haze, white * 0.65, wet * 0.7);
    this.skyMat.uniforms.top.value.copy(this.tmpA.set(p.sky).lerp(this.fogColor, k));
    this.skyMat.uniforms.horizon.value.copy(this.tmpB.set(p.horizon).lerp(this.fogColor, Math.max(haze, white * 0.8, wet * 0.85)));
    this.disc.visible = p.discR > 0 && k < 0.35;
    this.sun.intensity = p.sunI * (1 - 0.6 * white) * (1 - 0.65 * wet);
  }

  // Wind added up over film time, so snow keeps moving smoothly while the wind rises or drops.
  windSum(t) {
    let sum = 0, start = 0;
    for (const s of this.data.shots) {
      const q = clamp01((t - start) / s.length);
      if (s.wind) sum += s.length * (s.wind[0] * q + (s.wind[1] - s.wind[0]) * q * q / 2);
      start += s.length;
      if (t < start) break;
    }
    return sum;
  }

  updateSnow(camera, t, w, aspect) {
    const count = Math.round(SNOW_MAX * clamp01(w.snow)), drops = Math.round(SNOW_MAX * 0.7 * clamp01(w.rain));
    this.snow.visible = count > 0; this.rain.visible = drops > 0;
    const power = clamp01((w.snow * w.wind - 0.2) / 0.6);
    this.gust.visible = power > 0 && count > 0;
    if (!count && !drops) return;
    const d = this.data.windDir || [0.3, 0, 1], len = Math.hypot(d[0], d[2]) || 1, sum = this.windSum(t);
    const dim = { night: 0.5, 'blue-hour': 0.7 }[this.lightingName] || 1;
    if (drops) {
      const r = this.rain.material.uniforms;
      r.cam.value.copy(camera.position);
      r.vel.value.set(d[0] / len, 0, d[2] / len).multiplyScalar(WIND_SPEED * w.wind);
      r.drift.value.set(d[0] / len, 0, d[2] / len).multiplyScalar(WIND_SPEED * sum);
      r.time.value = t; r.fallT.value = t + sum; r.windK.value = w.wind; r.vis.value = w.vis ?? 1000;
      r.tint.value.set('#c9d3de').multiplyScalar(dim);
      this.rain.geometry.instanceCount = drops;
    }
    if (!count) return;
    const u = this.snow.material.uniforms;
    u.cam.value.copy(camera.position);
    u.vel.value.set(d[0] / len, 0, d[2] / len).multiplyScalar(WIND_SPEED * w.wind);
    u.drift.value.set(d[0] / len, 0, d[2] / len).multiplyScalar(WIND_SPEED * sum);
    u.time.value = t; u.fallT.value = t + sum; u.windK.value = w.wind; u.vis.value = w.vis ?? 1000;
    u.tint.value.setScalar(dim);
    this.snow.geometry.instanceCount = count;
    const g = this.gust.material.uniforms, v = u.vel.value.clone().transformDirection(camera.matrixWorldInverse);
    const l = Math.hypot(v.x, v.y);
    g.dir.value.set(l > 0.05 ? v.x / l : 1, l > 0.05 ? v.y / l : 0);
    g.aspect.value = aspect; g.moved.value = WIND_SPEED * sum; g.strength.value = power * 0.5;
    g.tint.value.set('#eef1f4').multiplyScalar(dim);
  }

  // fast: skip the finishing effects (used while the live preview plays, so it keeps up).
  draw(renderer, camera, fast = false) {
    const split = this.shot && this.shot.split;
    if (!split) { this.drawView(renderer, camera, fast); return; }
    // Split screen: the shot's own camera fills the top half, the second one the bottom, with a thin black bar between.
    const f = this.framing, full = renderer.getSize(new THREE.Vector2()), bar = Math.max(1, full.y * 0.006), h = (full.y - bar) / 2;
    renderer.setRenderTarget(null); renderer.setScissorTest(false); renderer.setClearColor(0x000000, 1); renderer.clear();
    const view = (shot, y) => {
      this.frameShot(camera, shot, f.local, full.x / h, f.t, f.wind); this.fitShadow();
      renderer.setViewport(0, y, full.x, h); renderer.setScissor(0, y, full.x, h); renderer.setScissorTest(true);
      this.drawView(renderer, camera, fast, h / full.y);
    };
    view(this.shot, h + bar); view({ ...this.shot, ...split }, 0);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, full.x, full.y); renderer.setScissor(0, 0, full.x, full.y);
  }

  // Gets the graphics card ready for this film without stopping the window. A film with many lamps can need half a minute the first time.
  async warm(renderer, camera, fast = false) {
    const p = pipeFor(renderer, this.scene), gen = this.gen;
    for (const to of fast ? [p.composer.readBuffer, null] : [p.composer.readBuffer]) {
      if (this.gen !== gen) return;
      this.scene.environment = this.envMap(p);
      renderer.setRenderTarget(to);
      let done; try { done = renderer.compileAsync(this.scene, camera); } finally { renderer.setRenderTarget(null); }
      await done;
    }
  }

  drawView(renderer, camera, fast, part = 1) {
    renderer.toneMappingExposure = this.exposure || 1;
    this.snow.material.uniforms.px.value = this.rain.material.uniforms.px.value = 1 / Math.max(1, renderer.domElement.height);
    const p = pipeFor(renderer, this.scene);
    this.scene.environment = this.envMap(p);
    this.scene.environmentIntensity = 0.55 * (this.data && this.data.fill != null ? this.data.fill : 1);
    if (fast) { renderer.setRenderTarget(null); renderer.render(this.scene, camera); return; }
    renderer.getDrawingBufferSize(SIZE); SIZE.y = Math.max(1, Math.round(SIZE.y * part));
    if (SIZE.x !== p.w || SIZE.y !== p.h) { p.w = SIZE.x; p.h = SIZE.y; p.composer.setPixelRatio(1); p.composer.setSize(p.w, p.h); }
    p.render.scene = p.ao.scene = p.dof.scene = this.scene;
    p.render.camera = camera;
    p.solids.copy(camera, false); p.solids.layers.set(0);
    // Focus: a shot can name an object (or a distance in metres) to keep sharp; the rest blurs with distance from it.
    const shot = this.shot, f = shot && shot.focus;
    let dist = typeof f === 'number' ? f : null;
    if (typeof f === 'string' && this.byId.has(f)) dist = this.byId.get(f).getWorldPosition(new THREE.Vector3()).distanceTo(camera.position);
    p.dof.enabled = dist != null;
    if (p.dof.enabled) {
      const u = p.dof.uniforms, blur = shot.blur ?? 0.5, max = 0.003 + 0.012 * blur;
      u.focus.value = dist; u.maxblur.value = max; u.aperture.value = max / Math.max(0.5, dist) * (shot.lens / 50);
      u.nearClip.value = camera.near; u.farClip.value = camera.far;
    }
    p.bloom.strength = (this.data && this.data.bloom != null ? this.data.bloom : 0.4) * 1.1;
    p.composer.render();
  }
}

export { THREE };
