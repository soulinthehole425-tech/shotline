// Builds the 3D scene from scene.yaml data, moves the camera for each shot, and draws frames.
import * as THREE from '../../node_modules/three/build/three.module.js';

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
const STORM = new THREE.Color('#b7bfc9'); // storm air: a little darker than the flakes, so the snow reads

export function setupRenderer(renderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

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
uniform vec3 cam, drift, vel; uniform float time, fallT, windK, box, shutter, vis, px;
varying vec2 vQ; varying float vA, vCap;
void main() {
  float sway = sin(time * 1.3 + misc.y) * 0.6 * (1.0 - 0.7 * windK);
  vec3 p = flake + drift + vec3(sway, -misc.x * fallT, sway * 0.5);
  p = mod(p - cam + box * 0.5, box) - box * 0.5 + cam;
  vec3 v = vel - vec3(0.0, misc.x * (1.0 + windK), 0.0);
  vec4 a = viewMatrix * vec4(p, 1.0), b = viewMatrix * vec4(p - v * shutter, 1.0);
  float d = length(a.xyz);
  vQ = position.xy; vA = 0.0; vCap = 1.0;
  if (a.z > -0.4 || b.z > -0.4) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec4 ca = projectionMatrix * a, cb = projectionMatrix * b;
  float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
  vec2 k = vec2(aspect, 1.0), na = ca.xy / ca.w * k, nb = cb.xy / cb.w * k, dir = na - nb;
  float len = length(dir); dir = len > 1e-5 ? dir / len : vec2(0.0, 1.0);
  float r = (0.012 + 0.014 * fract(misc.y * 7.0)) * projectionMatrix[1][1] / -a.z;
  float rr = max(r, px * 1.1); // never thinner than about a pixel; fade instead
  vec2 at = mix(nb - dir * rr, na + dir * rr, position.y * 0.5 + 0.5) + vec2(-dir.y, dir.x) * position.x * rr;
  gl_Position = vec4(at / k * ca.w, ca.z, ca.w);
  vCap = rr / (len * 0.5 + rr); // rounded ends: a still flake is a dot, a fast one a streak
  vA = min(1.0, r / rr) * smoothstep(0.5, 1.6, d) * (1.0 - smoothstep(box * 0.35, box * 0.5, d)) * exp(-d / (vis * 0.9));
}`;
const SNOW_FRAG = `
uniform vec3 tint; varying vec2 vQ; varying float vA, vCap;
void main() {
  float a = vA * (1.0 - smoothstep(0.2, 1.0, length(vec2(vQ.x, max(0.0, (abs(vQ.y) - 1.0 + vCap) / vCap)))));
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
    this.sun.shadow.bias = -0.0004;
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
      uniforms: { cam: u(new THREE.Vector3()), drift: u(new THREE.Vector3()), vel: u(new THREE.Vector3()), tint: u(new THREE.Color()), time: u(0), fallT: u(0), windK: u(0), box: u(SNOW_BOX), shutter: u(1 / 60), vis: u(1000), px: u(1 / 500) }
    }));
    this.gust = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, fragmentShader: GUST_FRAG,
      vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      uniforms: { tint: u(new THREE.Color()), dir: u(new THREE.Vector2(1, 0)), aspect: u(1), moved: u(0), strength: u(0) }
    }));
    this.snow.frustumCulled = this.gust.frustumCulled = false;
    this.snow.renderOrder = 5; this.gust.renderOrder = 6;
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
    this.hemi.color.set(p.hemiSky); this.hemi.groundColor.set(p.hemiGround); this.hemi.intensity = p.hemiI;
    this.sun.color.set(p.sun); this.sun.intensity = p.sunI;
    const d = V(p.sunDir).normalize();
    this.sun.position.copy(d.clone().multiplyScalar(900));
    this.disc.position.copy(d.clone().multiplyScalar(3500));
    this.disc.scale.setScalar(p.discR || 0.001);
    this.disc.visible = p.discR > 0;
    this.disc.material.color.set(p.disc);
    this.exposure = p.exposure;
    return p;
  }

  build(data) {
    this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    this.root.clear();
    this.animated = []; this.limbs = []; this.byId.clear();
    const make = (o, parent, walker = null) => {
      let node;
      if (o.shape === 'group') node = new THREE.Group();
      else {
        let geo;
        if (o.shape === 'box') geo = new THREE.BoxGeometry(...o.size);
        else if (o.shape === 'sphere') geo = new THREE.SphereGeometry(o.radius, 48, 24);
        else if (o.shape === 'cylinder') geo = new THREE.CylinderGeometry(o.top ?? o.radius, o.radius, o.height, Math.max(32, Math.min(96, Math.round(o.radius))));
        else if (o.shape === 'cone') geo = new THREE.ConeGeometry(o.radius, o.height, 48);
        const mat = o.glow ? new THREE.MeshBasicMaterial({ color: o.color, toneMapped: false })
          : new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.92, metalness: 0.02 });
        node = new THREE.Mesh(geo, mat);
        node.castShadow = !o.glow; node.receiveShadow = !o.glow;
      }
      node.position.set(...o.position);
      node.rotation.set(...o.rotation.map((r) => r * Math.PI / 180));
      node.name = o.id;
      this.byId.set(o.id, node);
      if (o.animate && o.animate.path) this.animated.push({ node, path: o.animate.path, rest: o.rotation });
      else if (o.animate) this.animated.push({ node, from: V(o.position), to: V(o.animate.to), start: o.animate.start, end: o.animate.end });
      if (o.walk && o.animate) walker = { move: this.animated[this.animated.length - 1], stride: o.walk };
      if (o.swing && walker) this.limbs.push({ node, walker, rest: o.rotation[0], swing: o.swing, phase: o.phase });
      (o.children || []).forEach((c) => make(c, node, walker));
      parent.add(node);
    };
    data.objects.forEach((o) => make(o, this.root));
    this.data = data;
    this.lightingName = null;
  }

  // Move animated objects to film time t (seconds).
  update(t) {
    for (const a of this.animated) {
      if (a.path) {
        const at = samplePath(a.path, 'at', t, false), rot = samplePath(a.path, 'rotation', t, true);
        if (at) a.node.position.set(at[0], at[1], at[2]);
        if (rot) a.node.rotation.set(rot[0] * Math.PI / 180, rot[1] * Math.PI / 180, rot[2] * Math.PI / 180);
        continue;
      }
      const p = a.end > a.start ? clamp01((t - a.start) / (a.end - a.start)) : 1;
      a.node.position.lerpVectors(a.from, a.to, p);
    }
    // Limbs swing with the distance walked, so feet keep pace with the ground and settle when the walker stops.
    for (const l of this.limbs) {
      const m = l.walker.move, speed = (walked(m, t + 0.2) - walked(m, t - 0.2)) / 0.4;
      const [lo, hi] = l.swing, s = Math.sin((walked(m, t) / l.walker.stride + l.phase) * Math.PI * 2);
      l.node.rotation.x = lerp(l.rest, (lo + hi) / 2 + (hi - lo) / 2 * s, clamp01(speed / 0.5)) * Math.PI / 180;
    }
    this.root.updateMatrixWorld(true);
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
    if (wind > 0) {
      // Wind shakes the camera: a small jitter in position and a slight wobble in aim.
      const dist = pos.distanceTo(tgt), side = new THREE.Vector3().subVectors(tgt, pos).cross(UP).normalize();
      pos.addScaledVector(side, wind * 0.04 * wobble(t, 1)).y += wind * 0.03 * wobble(t, 2);
      tgt.addScaledVector(side, wind * 0.012 * dist * wobble(t, 3)).y += wind * 0.01 * dist * wobble(t, 4);
    }
    const hfov = 2 * Math.atan(36 / (2 * shot.lens));
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov / 2) / aspect));
    camera.aspect = aspect;
    camera.near = 0.3; camera.far = 9000;
    camera.position.copy(pos);
    camera.lookAt(tgt);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  // Everything needed to draw film time t: objects, lighting and camera.
  pose(camera, t, aspect) {
    const at = this.shotAt(t);
    const shot = this.data.shots[at.index];
    const preset = this.setLighting(shot.lighting || this.data.lighting);
    const p = clamp01(at.local / shot.length);
    const w = { snow: across(shot.snow, p, 0), wind: across(shot.wind, p, 0), vis: across(shot.visibility, p, null) };
    this.update(t);
    this.frameShot(camera, shot, at.local, aspect, t, w.wind);
    this.sky.position.copy(camera.position);
    this.weather(preset, w);
    this.updateSnow(camera, t, w, aspect);
    return at;
  }

  // Snow thickens the air: fog closes in, colours wash toward storm white, the sun dims and hides.
  weather(p, w) {
    const vis = w.vis ?? p.fogFar;
    const haze = clamp01(1 - vis / p.fogFar), white = clamp01(w.snow * 1.1);
    this.fogColor.set(p.horizon).lerp(STORM, white * (this.lightingName === 'night' ? 0.35 : 1));
    this.scene.fog.color.copy(this.fogColor);
    this.scene.fog.near = Math.min(p.fogNear, vis * 0.06);
    this.scene.fog.far = vis;
    this.scene.background.copy(this.fogColor);
    const k = Math.max(haze, white * 0.65);
    this.skyMat.uniforms.top.value.copy(this.tmpA.set(p.sky).lerp(this.fogColor, k));
    this.skyMat.uniforms.horizon.value.copy(this.tmpB.set(p.horizon).lerp(this.fogColor, Math.max(haze, white * 0.8)));
    this.disc.visible = p.discR > 0 && k < 0.35;
    this.sun.intensity = p.sunI * (1 - 0.6 * white);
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
    const count = Math.round(SNOW_MAX * clamp01(w.snow));
    this.snow.visible = count > 0;
    const power = clamp01((w.snow * w.wind - 0.2) / 0.6);
    this.gust.visible = power > 0;
    if (!count) return;
    const d = this.data.windDir || [0.3, 0, 1], len = Math.hypot(d[0], d[2]) || 1, sum = this.windSum(t);
    const u = this.snow.material.uniforms, dim = { night: 0.5, 'blue-hour': 0.7 }[this.lightingName] || 1;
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

  draw(renderer, camera) {
    renderer.toneMappingExposure = this.exposure || 1;
    this.snow.material.uniforms.px.value = 1 / Math.max(1, renderer.domElement.height);
    renderer.render(this.scene, camera);
  }
}

export { THREE };
