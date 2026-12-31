// Works out which scenes are inside a finished video, whoever made it (Shotline, Kling, another app).
// 1. A saved list: Shotline writes one with every export, into Renders/.scenes/<video>.json.
// 2. Otherwise it measures where the picture cuts. If those cuts line up with one of your films, the scenes get that film's shot names.
// The answer is saved, so each video is only measured once.
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const sidecar = (file) => path.join(path.dirname(file), '.scenes', `${path.basename(file)}.json`);

function save(file, data) {
  try {
    fs.mkdirSync(path.dirname(sidecar(file)), { recursive: true });
    fs.writeFileSync(sidecar(file), JSON.stringify(data, null, 1));
  } catch { /* only a saved copy; it can be measured again */ }
}

function load(file) {
  try {
    const d = JSON.parse(fs.readFileSync(sidecar(file), 'utf8'));
    if (!Array.isArray(d.shots) || !d.shots.length || !d.shots.every((s) => s.length > 0)) return null;
    return d.size === fs.statSync(file).size ? d : null; // the video was replaced: measure the new one
  } catch { return null; }
}

// How much each frame differs from the one before, 0 to 1.
function measure(ffmpeg, file) {
  return new Promise((resolve) => {
    const p = spawn(ffmpeg, ['-hide_banner', '-nostdin', '-i', file, '-an', '-vf', "scale=160:-2,select='gte(scene,0)',metadata=print:file=-", '-f', 'null', '-'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err = (err + d).slice(0, 8000); });
    p.on('error', () => resolve({ frames: [], duration: 0 }));
    p.on('close', () => {
      const frames = [];
      let t = null;
      for (const line of out.split('\n')) {
        const a = /pts_time:([\d.]+)/.exec(line), b = /scene_score=([\d.]+)/.exec(line);
        if (a) t = Number(a[1]);
        if (b && t !== null) { frames.push([t, Number(b[1])]); t = null; }
      }
      const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(err);
      resolve({ frames, duration: d ? d[1] * 3600 + d[2] * 60 + Number(d[3]) : frames.length ? frames[frames.length - 1][0] : 0 });
    });
  });
}

// A cut is one frame that jumps far more than its neighbours; fast movement raises them all together.
function findCuts(frames, duration) {
  const cuts = [];
  for (let i = 1; i < frames.length; i++) {
    const [t, s] = frames[i];
    if (s < 0.04 || t < 0.4 || t > duration - 0.4) continue;
    const near = [];
    for (let k = -6; k <= 6; k++) if (k && frames[i + k]) near.push(frames[i + k][1]);
    near.sort((a, b) => b - a);
    if (s >= (near[0] || 0) && s > (near[1] || 0) * 2.2 + 0.02 && (!cuts.length || t - cuts[cuts.length - 1] > 0.3)) cuts.push(t);
  }
  return cuts;
}

// Do the cuts sit where this film's shots change? A version with its start trimmed off still counts.
function matchFilm(cuts, duration, shots) {
  const starts = [];
  let total = 0;
  for (const s of shots) { starts.push(total); total += s.length; }
  if (shots.length < 2 || !cuts.length) return null;
  let best = null;
  for (const off of [0, ...starts.slice(1).flatMap((b) => cuts.map((c) => c - b)).filter((o) => o < 0 && o > -5)]) {
    const inside = starts.slice(1).map((b) => b + off).filter((b) => b > 0.3 && b < duration - 0.3);
    if (inside.length < 1 || Math.abs(total + off - duration) > 6) continue;
    const hit = inside.filter((b) => cuts.some((c) => Math.abs(c - b) < 0.2)).length;
    if (hit >= Math.max(1, Math.ceil(inside.length * 0.75)) && (!best || hit > best.hit)) best = { hit, off };
  }
  if (!best) return null;
  const out = [];
  shots.forEach((s, i) => {
    const from = Math.max(0, starts[i] + best.off), to = i === shots.length - 1 ? duration : Math.min(duration, starts[i] + s.length + best.off);
    if (to - from > 0.05) out.push({ name: s.name, length: to - from });
  });
  return out;
}

const busy = new Map();
// filmOf: gives { film, shots } of the project this video is named after, or null. Only asked when the video has to be measured.
function scenesOf(ffmpeg, file, filmOf) {
  const saved = load(file);
  if (saved) return Promise.resolve(saved);
  if (!busy.has(file)) {
    busy.set(file, (async () => {
      const size = fs.statSync(file).size;
      const { frames, duration } = await measure(ffmpeg, file);
      if (!(duration > 0)) return null;
      const cuts = findCuts(frames, duration);
      const film = cuts.length ? await filmOf() : null, named = film && matchFilm(cuts, duration, film.shots);
      const marks = [0, ...cuts, duration];
      const data = { size, film: named ? film.film : null, shots: named || marks.slice(1).map((t, i) => ({ name: `Scene ${i + 1}`, length: t - marks[i] })) };
      save(file, data);
      return data;
    })().catch(() => null).finally(() => busy.delete(file)));
  }
  return busy.get(file);
}

module.exports = { scenesOf, saveScenes: (file, film, shots) => save(file, { size: fs.statSync(file).size, film, shots }), findCuts, matchFilm };
