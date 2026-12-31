// Reads, checks and compares scene.yaml files.
const YAML = require('yaml');
const fastYaml = require('js-yaml');

const LIGHTING = ['golden-hour', 'day', 'overcast', 'blue-hour', 'night'];
const MOVES = ['static', 'push-in', 'pull-out', 'crane-up', 'crane-down', 'orbit-left', 'orbit-right',
  'pan-left', 'pan-right', 'truck-left', 'truck-right'];
const SHAPES = ['box', 'sphere', 'cylinder', 'cone', 'capsule', 'lathe', 'tube', 'mesh', 'group', 'model', 'person'];
const isNums = (v, n) => Array.isArray(v) && v.length === n && v.every((x) => typeof x === 'number' && Number.isFinite(x));
const FINISHES = ['matte', 'satin', 'glossy', 'metal', 'chrome', 'glass', 'cloth', 'skin'];
const TEXTURES = ['rock', 'concrete', 'wood', 'bark', 'fabric', 'metal', 'snow', 'grass', 'skin'];
const unit = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : null);

const isVec3 = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
// A value that can stay the same for a whole shot (0.5) or change across it ([0.2, 0.9]). Returns [from, to] or null.
const ramp = (v, min, max) => {
  const c = (n) => Math.min(max, Math.max(min, n));
  if (typeof v === 'number' && Number.isFinite(v)) return [c(v), c(v)];
  if (Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n))) return [c(v[0]), c(v[1])];
  return null;
};

// A title may be just a number, like 1917.
const title = (v) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : null);

// Parse text into a normalised scene. Returns { scene, errors, warnings }.
// Errors stop the scene from loading (the app keeps showing the last good one); warnings don't.
function parseScene(text) {
  const errors = [], warnings = [];
  let raw;
  // The quick reader is about 12 times faster on a big film. Anything it stumbles over goes to the careful one, which says what's wrong and where.
  try { raw = fastYaml.load(text, { schema: fastYaml.CORE_SCHEMA }) || {}; } catch { /* below */ }
  if (raw === undefined) try {
    const doc = YAML.parseDocument(text, { prettyErrors: true });
    if (doc.errors.length) {
      return { scene: null, errors: doc.errors.map((e) => e.message.split('\n')[0]), warnings };
    }
    raw = doc.toJS() || {};
  } catch (e) {
    return { scene: null, errors: [String(e.message || e)], warnings };
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) return { scene: null, errors: ['The file must be a set of key: value lines (film, objects, shots…).'], warnings };

  const scene = {
    film: title(raw.film) ?? 'Untitled film',
    fps: Math.round(num(raw.fps, 24)),
    aspect: num(raw.aspect, 2.39),
    lighting: LIGHTING.includes(raw.lighting) ? raw.lighting : 'golden-hour',
    windDir: isVec3(raw.wind_dir) ? raw.wind_dir : [0.3, 0, 1],
    bloom: unit(raw.bloom) ?? 0.4,
    fill: raw.fill == null ? 1 : Math.min(8, Math.max(0, num(raw.fill, 1))), // how much soft light reaches the shadows
    objects: [],
    shots: []
  };
  // How a built-in person moves: natural, unless the film asks for the way it was before (classic).
  scene.movement = 'natural';
  if (raw.movement != null) { if (['natural', 'classic'].includes(raw.movement)) scene.movement = raw.movement; else warnings.push('movement must be natural or classic.'); }
  if (raw.hide_loose != null) { if (typeof raw.hide_loose === 'boolean') scene.hideLoose = raw.hide_loose; else warnings.push('hide_loose must be true or false.'); } // no loose hair or cloth, for guide videos
  if (raw.lighting && !LIGHTING.includes(raw.lighting)) warnings.push(`Unknown lighting "${raw.lighting}". Use one of: ${LIGHTING.join(', ')}.`);
  if (scene.fps < 1 || scene.fps > 120) { warnings.push('fps should be between 1 and 120. Using 24.'); scene.fps = 24; }
  if (scene.aspect < 0.5 || scene.aspect > 4) { warnings.push('aspect should be between 0.5 and 4. Using 2.39.'); scene.aspect = 2.39; }

  const ids = new Set();
  const readObject = (o, where) => {
    if (!o || typeof o !== 'object') { warnings.push(`${where}: not an object, skipped.`); return null; }
    const shape = o.shape;
    if (!SHAPES.includes(shape)) { warnings.push(`${where}: unknown shape "${shape}". Use ${SHAPES.join(', ')}.`); return null; }
    const id = typeof o.id === 'string' ? o.id : `${shape}-${ids.size + 1}`;
    if (ids.has(id)) warnings.push(`${where}: id "${id}" is used twice.`);
    ids.add(id);
    const out = {
      id, shape,
      position: isVec3(o.position) ? o.position : [0, 0, 0],
      rotation: isVec3(o.rotation) ? o.rotation : [0, 0, 0],
      color: typeof o.color === 'string' ? o.color : '#888888',
      glow: o.glow === true ? 1 : typeof o.glow === 'number' && o.glow > 0 ? Math.min(10, o.glow) : 0
    };
    // Light cast on things nearby: light = strength, reach = how many metres it carries.
    if (o.light != null) {
      if (typeof o.light === 'number' && o.light > 0) { out.light = Math.min(5000, o.light); out.reach = Math.max(0.1, num(o.reach, 12)); }
      else if (o.light !== 0) warnings.push(`${where} (${id}): light must be a number like 20.`);
    }
    // How the surface looks.
    if (o.finish != null) { if (FINISHES.includes(o.finish)) out.finish = o.finish; else warnings.push(`${where} (${id}): unknown finish "${o.finish}". Use ${FINISHES.join(', ')}.`); }
    if (o.texture != null) { if (TEXTURES.includes(o.texture)) out.texture = o.texture; else warnings.push(`${where} (${id}): unknown texture "${o.texture}". Use ${TEXTURES.join(', ')}.`); }
    for (const k of ['roughness', 'metalness']) if (o[k] != null) { if (unit(o[k]) != null) out[k] = unit(o[k]); else warnings.push(`${where} (${id}): ${k} must be a number from 0 to 1.`); }
    if (o.position && !isVec3(o.position)) warnings.push(`${where} (${id}): position must be [x, y, z].`);
    if (shape === 'box') { out.size = isVec3(o.size) ? o.size : [1, 1, 1]; if (o.round != null) out.round = Math.max(0, num(o.round, 0)); }
    if (shape === 'capsule') { out.radius = num(o.radius, 0.3); out.height = Math.max(out.radius * 2, num(o.height, 1.8)); }
    // Sculpted shapes, and the faceted low-poly look for any rounded shape.
    if (o.facets != null) out.facets = !!o.facets;
    const defSides = shape === 'tube' ? (out.facets ? 6 : 20) : (out.facets ? 10 : 48);
    if (['lathe', 'tube', 'cone', 'sphere', 'cylinder', 'capsule'].includes(shape) && (out.facets || ['lathe', 'tube'].includes(shape) || o.sides != null)) out.sides = Math.round(Math.min(128, Math.max(3, num(o.sides, defSides))));
    if (shape === 'lathe') {
      out.profile = Array.isArray(o.profile) ? o.profile.filter((p) => isNums(p, 2)).slice(0, 400) : [];
      if (out.profile.length < 2) { warnings.push(`${where} (${id}): lathe needs profile: [[radius, height], ...] with at least two points, bottom to top.`); out.profile = [[0, 0], [0.5, 0.5], [0, 1]]; }
    }
    if (shape === 'tube') {
      out.path = Array.isArray(o.path) ? o.path.filter(isVec3).slice(0, 400) : [];
      if (out.path.length < 2) { warnings.push(`${where} (${id}): tube needs path: [[x, y, z], ...] with at least two points.`); out.path = [[0, 0, 0], [0, 1, 0]]; }
      const radii = Array.isArray(o.radius) ? o.radius : [o.radius];
      out.radii = radii.every((n) => typeof n === 'number' && n >= 0) && radii.length ? radii.slice(0, 400) : [0.1];
      if (o.radius != null && out.radii.length !== radii.length) warnings.push(`${where} (${id}): tube radius must be a number, or a list like [0.3, 0.2, 0] that changes along the path.`);
    }
    if (shape === 'mesh') {
      out.points = Array.isArray(o.points) ? o.points.filter(isVec3).slice(0, 20000) : [];
      const n = out.points.length, ok = (f) => Array.isArray(f) && (f.length === 3 || f.length === 4) && f.every((k) => Number.isInteger(k) && k >= 0 && k < n);
      out.faces = Array.isArray(o.faces) ? o.faces.filter(ok).slice(0, 40000) : [];
      if (!out.faces.length) warnings.push(`${where} (${id}): mesh needs points: [[x, y, z], ...] and faces: [[0, 1, 2], ...] that use them (counting from 0).`);
      else if (out.faces.length < o.faces.length) warnings.push(`${where} (${id}): some faces were skipped. Each lists 3 or 4 point numbers, counting from 0.`);
      if (o.facets == null) out.facets = true;
    }
    if (o.loose_part === true) out.loosePart = true; // hair or cloth that swings: left out when the film says hide_loose
    if (shape !== 'model' && o.scale != null) out.scale = isVec3(o.scale) ? o.scale : Math.max(0.0001, num(o.scale, 1));
    if (shape === 'model') {
      // A 3D model file (.glb or .gltf) inside the project folder, e.g. models/knight.glb.
      const f = typeof o.file === 'string' ? o.file.replace(/\\/g, '/') : '';
      if (!/\.(glb|gltf)$/i.test(f) || f.startsWith('/') || /^[a-z]:/i.test(f) || f.split('/').includes('..')) warnings.push(`${where} (${id}): file must be a .glb or .gltf inside the project folder, like models/knight.glb.`);
      else out.file = f;
      if (o.height != null) out.height = Math.max(0.01, num(o.height, 1.8));
      if (o.scale != null) out.scale = isVec3(o.scale) ? o.scale : Math.max(0.0001, num(o.scale, 1));
      if (typeof o.clip === 'string' || (typeof o.clip === 'number' && o.clip >= 0)) out.clip = o.clip;
      if (o.keep_origin === true) out.keepOrigin = true; // place the file by its own zero point instead of by its feet
      if (o.clip_speed != null) out.clip_speed = num(o.clip_speed, 1);
    }
    // A person who works out how to move: say what they do and when.
    if (shape === 'person') {
      out.height = Math.min(4, Math.max(0.5, num(o.height, 1.8))); out.seed = num(o.seed, 0);
      out.colors = {};
      for (const k of ['skin', 'hair', 'top', 'legs', 'boots', 'coat', 'plain']) if (typeof o[k] === 'string') out.colors[k] = o[k];
      if (o.body === 'real') { // one connected human body instead of our separate shapes
        out.body = 'real';
        if (Array.isArray(o.build)) out.build = o.build.slice(0, 45).map((v) => Math.min(4, Math.max(-4, num(v, 0))));
        if (o.face && typeof o.face === 'object') out.face = Object.fromEntries(Object.entries(o.face).map(([k, v]) => [k, Math.min(1.5, Math.max(-1, num(v, 0)))]));
      } else if (o.body != null) warnings.push(`${where} (${id}): body can only be real.`);
      out.coatLength = Math.min(0.85, Math.max(0.15, num(o.coat_length, 0.6)));
      if (o.braids) out.braids = { count: Math.round(Math.min(24, Math.max(1, num(o.braids, 9)))), length: Math.min(0.9, Math.max(0.08, num(o.braid_length, 0.34))) };
      const needs = { walk: ['to'], turn: [], step: [], punch: ['at'], kick: ['at'], block: [], dodge: [], hit: ['from'], fall: [], rise: [], look: [], guard: [], relax: [], play: [], ginga: [], cartwheel: [], heelspin: [], sweep: [], esquiva: [], armada: [], negativa: [], sit: ['seat'], off: [], over: [], sway: [], reel: [], cupfist: [], lurch: [] };
      if (o.loose === true) out.loose = true; // never puts up a guard after a hit
      out.moves = (Array.isArray(o.moves) ? o.moves : []).filter((m, i) => {
        const what = `${where} (${id}): move ${i + 1}`;
        if (!m || !needs[m.do]) { warnings.push(`${what} needs do: ${Object.keys(needs).join(', ')}.`); return false; }
        if (typeof m.t !== 'number' || !Number.isFinite(m.t)) { warnings.push(`${what} (${m.do}) needs t, the time in seconds.`); return false; }
        const bad = [...(m.who ? [] : needs[m.do]), ...['at'].filter((k) => m[k] != null && !needs[m.do].includes(k))].find((k) => !isVec3(m[k]));
        if (bad) { warnings.push(`${what} (${m.do}) needs ${bad}: [x, y, z].`); return false; }
        if (m.who != null && typeof m.who !== 'string') { warnings.push(`${what} (${m.do}): who must be another person's id.`); return false; }
        if (m.do === 'play') { // a recorded movement from the Movements folder
          const f = typeof m.file === 'string' ? m.file.trim().replace(/\.fbx$/i, '') : '';
          if (!f || /[\\/:*?"<>|]|^\.+$/.test(f)) { warnings.push(`${what} (play) needs file, the name of a movement in the Movements folder, like Fast Run.`); return false; }
          if (m.to != null && !isVec3(m.to)) { warnings.push(`${what} (play): to must be [x, y, z].`); return false; }
          const odd = ['time', 'rate', 'from', 'until', 'face', 'blend'].find((k) => m[k] != null && !Number.isFinite(m[k])) || (m.time != null && m.time <= 0 ? 'time' : null);
          if (odd) { warnings.push(`${what} (play): ${odd} must be a number.`); return false; }
          m.file = f;
        }
        if (['sit', 'off', 'over', 'armada', 'negativa'].includes(m.do) && scene.movement === 'classic') { warnings.push(`${what} (${m.do}) doesn't work with movement: classic. Take that line out of the top of the film.`); return false; }
        if (m.do === 'sit' && m.grips != null && !(Array.isArray(m.grips) && m.grips.length === 2 && m.grips.every(isVec3))) { warnings.push(`${what} (sit): grips must be two spots, left hand then right: [[x, y, z], [x, y, z]].`); return false; }
        if (m.do === 'over' && typeof m.what !== 'string') { warnings.push(`${what} (over) needs what, the id of the thing to step over.`); return false; }
        if (m.do === 'off' && m.side != null && !['left', 'right'].includes(m.side)) { warnings.push(`${what} (off): side must be left or right.`); return false; }
        if (m.do === 'turn' && !m.who && typeof m.face !== 'number') { warnings.push(`${what} (turn) needs face, the way to end up facing in degrees.`); return false; }
        return true;
      });
    }
    if (shape === 'sphere') out.radius = num(o.radius, 1);
    if (shape === 'cylinder' || shape === 'cone') { out.radius = num(o.radius, 1); out.height = num(o.height, 2); }
    if (shape === 'cylinder') out.top = num(o.top, out.radius);
    // Walking: the moving group has walk (metres per two steps); limbs inside it have swing: [back, forward] in degrees.
    if (o.walk != null) {
      if (typeof o.walk === 'number' && o.walk > 0.05) out.walk = o.walk;
      else warnings.push(`${where} (${id}): walk must be the metres covered in two steps, like 1.2.`);
    }
    if (o.swing != null) {
      if (Array.isArray(o.swing) && o.swing.length === 2 && o.swing.every((n) => typeof n === 'number' && Number.isFinite(n))) { out.swing = o.swing; out.phase = num(o.phase, 0); }
      else warnings.push(`${where} (${id}): swing must be [from, to] in degrees.`);
    }
    if (o.animate) {
      const a = o.animate;
      if (Array.isArray(a.path)) {
        const size = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? [v, v, v] : isVec3(v) && v.every((n) => n >= 0) ? v : null);
        const keys = a.path.map((k) => ({ t: num(k && k.t, NaN), at: k && isVec3(k.at) ? k.at : null, rotation: k && isVec3(k.rotation) ? k.rotation : null, scale: k ? size(k.scale) : null }))
          .filter((k) => Number.isFinite(k.t) && (k.at || k.rotation || k.scale)).sort((x, y) => x.t - y.t);
        if (keys.length) out.animate = { path: keys };
        if (keys.length < a.path.length) warnings.push(`${where} (${id}): some path points were skipped. Each needs t and at: [x, y, z] (or rotation, or scale).`);
      } else if (isVec3(a.to)) out.animate = { to: a.to, start: num(a.start, 0), end: num(a.end, 10) };
      else warnings.push(`${where} (${id}): animate needs "to: [x, y, z]" or a "path:" list.`);
    }
    if (shape === 'group') {
      out.children = (Array.isArray(o.children) ? o.children : [])
        .map((c, i) => readObject(c, `${where} › child ${i + 1}`)).filter(Boolean);
    }
    return out;
  };
  (Array.isArray(raw.objects) ? raw.objects : []).forEach((o, i) => {
    const r = readObject(o, `Object ${i + 1}`);
    if (r) scene.objects.push(r);
  });

  const shots = Array.isArray(raw.shots) ? raw.shots : [];
  if (!shots.length) errors.push('Add at least one shot under "shots:".');
  shots.forEach((s, i) => {
    const where = `Shot ${i + 1}`;
    if (!s || typeof s !== 'object') { errors.push(`${where}: not an object.`); return; }
    const shot = {
      name: title(s.name) ?? `Shot ${i + 1}`,
      length: Math.max(0.25, num(s.length, 4)),
      lens: Math.min(400, Math.max(8, num(s.lens, 35))),
      camera: isVec3(s.camera) ? s.camera : null,
      target: isVec3(s.target) ? s.target : [0, 0, 0],
      move: MOVES.includes(s.move) ? s.move : 'static',
      amount: num(s.amount, 1),
      lighting: LIGHTING.includes(s.lighting) ? s.lighting : null,
      follow: typeof s.follow === 'string' ? s.follow : null,
      snow: ramp(s.snow, 0, 1),
      rain: ramp(s.rain, 0, 1),
      wind: ramp(s.wind, 0, 1),
      visibility: ramp(s.visibility, 1, 100000),
      focus: typeof s.focus === 'string' || (typeof s.focus === 'number' && s.focus > 0) ? s.focus : null,
      blur: unit(s.blur)
    };
    // Camera work beyond the named moves: glide to another spot, aim or lens; tilt the frame; shake on impact.
    if (isVec3(s.camera_to)) shot.cameraTo = s.camera_to;
    if (isVec3(s.target_to)) shot.targetTo = s.target_to;
    if (s.lens_to != null) shot.lensTo = Math.min(400, Math.max(8, num(s.lens_to, shot.lens)));
    if (s.glide != null) { if (['smooth', 'steady'].includes(s.glide)) shot.glide = s.glide; else warnings.push(`${where}: glide must be smooth or steady.`); }
    if (s.roll != null) shot.roll = ramp(s.roll, -180, 180);
    if (s.shake != null) shot.shake = ramp(s.shake, 0, 1);
    if (s.split != null) { // a second camera for the bottom half of the frame
      const q = s.split;
      if (q && isVec3(q.camera) && isVec3(q.target)) shot.split = { camera: q.camera, target: q.target, cameraTo: isVec3(q.camera_to) ? q.camera_to : null, targetTo: isVec3(q.target_to) ? q.target_to : null, lens: Math.min(400, Math.max(8, num(q.lens, shot.lens))), lensTo: null, roll: null };
      else warnings.push(`${where}: split needs its own camera: [x, y, z] and target: [x, y, z].`);
    }
    for (const k of ['camera_to', 'target_to']) if (s[k] != null && !isVec3(s[k])) warnings.push(`${where}: ${k} must be [x, y, z].`);
    for (const k of ['roll', 'shake']) if (s[k] != null && !shot[k]) warnings.push(`${where}: ${k} must be a number or [from, to].`);
    if (s.focus != null && shot.focus == null) warnings.push(`${where}: focus must be an object id or a distance in metres.`);
    if (typeof shot.focus === 'string' && !ids.has(shot.focus)) warnings.push(`${where}: focus "${shot.focus}" doesn't match any object id.`);
    for (const k of ['snow', 'rain', 'wind', 'visibility']) if (s[k] != null && !shot[k]) warnings.push(`${where}: ${k} must be a number or [from, to].`);
    if (!shot.camera) { errors.push(`${where}: camera must be [x, y, z].`); shot.camera = [0, 10, 50]; }
    if (s.move && !MOVES.includes(s.move)) warnings.push(`${where}: unknown move "${s.move}". Use ${MOVES.join(', ')}.`);
    if (s.lighting && !LIGHTING.includes(s.lighting)) warnings.push(`${where}: unknown lighting "${s.lighting}".`);
    if (shot.follow && !ids.has(shot.follow)) warnings.push(`${where}: follow "${shot.follow}" doesn't match any object id.`);
    scene.shots.push(shot);
  });
  return { scene: errors.length ? null : scene, errors, warnings };
}

const fmt = (v) => (Array.isArray(v) ? v.length === 2 && v[0] === v[1] ? String(v[0]) : `[${v.join(', ')}]` : v == null ? 'none' : String(v));

// A short, human list of what changed between two scenes.
function describeChanges(a, b) {
  if (!a) return ['Scene loaded'];
  const out = [];
  if (a.film !== b.film) out.push(`Title → ${b.film}`);
  if (a.lighting !== b.lighting) out.push(`Lighting ${a.lighting} → ${b.lighting}`);
  if (a.aspect !== b.aspect) out.push(`Frame shape ${a.aspect} → ${b.aspect}`);
  if (a.fps !== b.fps) out.push(`fps ${a.fps} → ${b.fps}`);
  if (a.bloom !== b.bloom) out.push(`Glow ${a.bloom} → ${b.bloom}`);
  if (a.fill !== b.fill) out.push(`Soft light ${a.fill} → ${b.fill}`);
  if (fmt(a.windDir) !== fmt(b.windDir)) out.push(`Wind direction → ${fmt(b.windDir)}`);
  // One shot removed or added somewhere in the middle: say just that, instead of every shot after it "changing".
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const oneApart = (long, short) => long.findIndex((_, k) => same(long.filter((__, j) => j !== k), short));
  if (a.shots.length === b.shots.length + 1) {
    const k = oneApart(a.shots, b.shots);
    if (k >= 0) { out.push(`Removed shot ${k + 1} · ${a.shots[k].name}`); return out; }
  }
  if (b.shots.length === a.shots.length + 1) {
    const k = oneApart(b.shots, a.shots);
    if (k >= 0) { out.push(`Added shot ${k + 1} · ${b.shots[k].name}`); return out; }
  }
  const n = Math.max(a.shots.length, b.shots.length);
  for (let i = 0; i < n; i++) {
    const x = a.shots[i], y = b.shots[i];
    if (!x) { out.push(`Added shot ${i + 1} · ${y.name}`); continue; }
    if (!y) { out.push(`Removed shot ${i + 1} · ${x.name}`); continue; }
    const tag = `Shot ${i + 1}`;
    if (x.name !== y.name) out.push(`${tag} · renamed → ${y.name}`);
    if (x.length !== y.length) out.push(`${tag} · Length ${x.length}s → ${y.length}s`);
    if (x.lens !== y.lens) out.push(`${tag} · Lens ${x.lens} → ${y.lens}mm`);
    if (x.move !== y.move) out.push(`${tag} · Move ${x.move} → ${y.move}`);
    if (x.amount !== y.amount) out.push(`${tag} · Move amount ${x.amount} → ${y.amount}`);
    if (x.lighting !== y.lighting) out.push(`${tag} · Lighting ${fmt(x.lighting)} → ${fmt(y.lighting)}`);
    if (x.follow !== y.follow) out.push(`${tag} · Follows ${fmt(x.follow)} → ${fmt(y.follow)}`);
    if (x.focus !== y.focus || x.blur !== y.blur) out.push(`${tag} · Focus ${fmt(x.focus)} → ${fmt(y.focus)}${y.blur != null ? ` (blur ${y.blur})` : ''}`);
    for (const k of ['snow', 'rain', 'wind', 'visibility']) if (fmt(x[k]) !== fmt(y[k])) out.push(`${tag} · ${k[0].toUpperCase() + k.slice(1)} ${fmt(x[k])} → ${fmt(y[k])}`);
    if (fmt(x.camera) !== fmt(y.camera)) out.push(`${tag} · Camera → ${fmt(y.camera)}`);
    if (fmt(x.target) !== fmt(y.target)) out.push(`${tag} · Aim → ${fmt(y.target)}`);
    for (const [k, label] of [['cameraTo', 'Camera glides to'], ['targetTo', 'Aim glides to'], ['lensTo', 'Lens zooms to'], ['glide', 'Glide'], ['roll', 'Tilt'], ['shake', 'Shake']]) if (fmt(x[k]) !== fmt(y[k])) out.push(`${tag} · ${label} ${fmt(y[k])}`);
    if (!same(x.split, y.split)) out.push(`${tag} · Split screen ${!y.split ? 'removed' : x.split ? 'changed' : 'added'}`);
  }
  const flat = (list, acc = new Map()) => { list.forEach((o) => { acc.set(o.id, JSON.stringify({ ...o, children: undefined })); if (o.children) flat(o.children, acc); }); return acc; };
  const oa = flat(a.objects), ob = flat(b.objects);
  const added = [...ob.keys()].filter((k) => !oa.has(k));
  const removed = [...oa.keys()].filter((k) => !ob.has(k));
  const changed = [...ob.keys()].filter((k) => oa.has(k) && oa.get(k) !== ob.get(k));
  if (added.length) out.push(`Added ${added.slice(0, 3).join(', ')}${added.length > 3 ? ` +${added.length - 3} more` : ''}`);
  if (removed.length) out.push(`Removed ${removed.slice(0, 3).join(', ')}${removed.length > 3 ? ` +${removed.length - 3} more` : ''}`);
  if (changed.length) out.push(`Changed ${changed.slice(0, 3).join(', ')}${changed.length > 3 ? ` +${changed.length - 3} more` : ''}`);
  return out.length ? out : ['Formatting or comments only'];
}

// Keep one-line objects and [x, y, z] lists on one line when the app saves the file.
const SAVE = { lineWidth: 0, flowCollectionPadding: false };
function tidy(doc) {
  const shots = doc.get('shots');
  (shots && shots.items || []).forEach((shot) => {
    if (!YAML.isMap(shot)) return;
    for (const key of ['camera', 'target']) { const v = shot.get(key, true); if (YAML.isSeq(v)) v.flow = true; }
  });
  return doc.toString(SAVE);
}

// Change one value in the YAML text while keeping the person's comments and layout.
function patchText(text, path, value) {
  const doc = YAML.parseDocument(text);
  if (value === undefined || value === null) doc.deleteIn(path); else doc.setIn(path, value);
  return tidy(doc);
}

function appendShot(text, shot) {
  const doc = YAML.parseDocument(text);
  const shots = doc.get('shots');
  shots.add(doc.createNode(shot));
  return tidy(doc);
}

function deleteShot(text, index) {
  const doc = YAML.parseDocument(text);
  const shots = doc.get('shots');
  if (!shots || !shots.items || shots.items.length <= 1) throw new Error('A film needs at least one shot.');
  shots.delete(index);
  return tidy(doc);
}

module.exports = { FINISHES, TEXTURES, tidy, parseScene, describeChanges, patchText, appendShot, deleteShot, LIGHTING, MOVES };
