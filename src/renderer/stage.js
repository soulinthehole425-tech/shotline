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
const SNOW_MAX = 26000, SNOW_BOX = 36;
const STORM = new THREE.Color('#b7bfc9'); // storm air: a little darker than the flakes, so the snow reads

export function setupRenderer(renderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
    const r = rng(7);
    this.flakes = new Float32Array(SNOW_MAX * 5); // start x, y, z, fall speed, sway phase
    for (let i = 0; i < SNOW_MAX; i++) { const o = i * 5; this.flakes[o] = r() * SNOW_BOX; this.flakes[o + 1] = r() * SNOW_BOX; this.flakes[o + 2] = r() * SNOW_BOX; this.flakes[o + 3] = 1.4 + r() * 1.6; this.flakes[o + 4] = r() * 6.28; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SNOW_MAX * 3), 3));
    const dot = document.createElement('canvas'); dot.width = dot.height = 32;
    const g = dot.getContext('2d'), grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.45, 'rgba(255,255,255,0.8)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 32, 32);
    this.snow = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.13, map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false, color: '#ffffff' }));
    this.snow.frustumCulled = false;
    this.scene.add(this.snow);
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
    this.animated = []; this.byId.clear();
    const make = (o, parent) => {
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
      (o.children || []).forEach((c) => make(c, node));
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
    this.updateSnow(camera.position, t, w);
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

  updateSnow(cam, t, w) {
    const count = Math.round(SNOW_MAX * clamp01(w.snow));
    this.snow.visible = count > 0;
    if (!count) return;
    const d = this.data.windDir || [0.3, 0, 1], len = Math.hypot(d[0], d[2]) || 1;
    const push = w.wind * 16, wx = (d[0] / len) * push, wz = (d[2] / len) * push;
    const arr = this.snow.geometry.attributes.position.array, f = this.flakes, B = SNOW_BOX, h = B / 2;
    const wrap = (v, c) => { const r = (((v - c + h) % B) + B) % B; return c - h + r; };
    for (let i = 0; i < count; i++) {
      const o = i * 5, fall = f[o + 3], sway = Math.sin(t * 1.3 + f[o + 4]) * 0.6;
      arr[i * 3] = wrap(f[o] + wx * t + sway, cam.x);
      arr[i * 3 + 1] = wrap(f[o + 1] - fall * (1 + w.wind) * t, cam.y);
      arr[i * 3 + 2] = wrap(f[o + 2] + wz * t + sway * 0.5, cam.z);
    }
    this.snow.geometry.attributes.position.needsUpdate = true;
    this.snow.geometry.setDrawRange(0, count);
  }

  draw(renderer, camera) {
    renderer.toneMappingExposure = this.exposure || 1;
    renderer.render(this.scene, camera);
  }
}

export { THREE };
