// The Renders library: which film a video belongs to, Approved / Needs fixing marks, one picture per video, and notes pinned to a moment.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const YAML = require('yaml');

// ---------- Names ----------
const slugOf = (film) => (film || 'film').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'film';
// "the-climb-kling_v2.mp4" belongs to The Climb. Films: [{ dir, film, current }]
function filmOf(name, films) {
  const base = slugOf(name.replace(/(_storyboard)?(_v\d+)?\.\w+$/, ''));
  return films.flatMap((p) => [...new Set([slugOf(p.film), slugOf(path.basename(p.dir))])].map((slug) => ({ ...p, slug })))
    .filter((p) => base === p.slug || base.startsWith(`${p.slug}-`)).sort((a, b) => b.slug.length - a.slug.length || (b.current ? 1 : 0) - (a.current ? 1 : 0))[0] || null;
}
// What to write under its picture: "Kling comic 1080p, version 2"
function labelOf(name, film) {
  const m = /^(.*?)(_storyboard)?(?:_v(\d+)(.*))?\.\w+$/.exec(name) || [null, name];
  let rest = m[1];
  if (film) { const words = film.slug.split('-').length; rest = rest.split(/[^a-zA-Z0-9]+/).filter(Boolean).slice(words).join(' '); } else rest = rest.replace(/[-_ ]+/g, ' ').trim();
  const v = m[3] ? `version ${m[3]}${(m[4] || '').replace(/[-_ ]+/g, ' ')}` : '';
  const text = [m[2] ? 'storyboard' : '', rest].filter(Boolean).join(' ') + (v ? `${rest || m[2] ? ', ' : ''}${v}` : '');
  return text ? text[0].toUpperCase() + text.slice(1) : film ? film.film : name;
}

// ---------- Marks and chosen pictures: Renders/.marks.json ----------
const marksFile = (dir) => path.join(dir, '.marks.json');
function readMarks(dir) { try { const m = JSON.parse(fs.readFileSync(marksFile(dir), 'utf8')); return m && typeof m === 'object' ? m : {}; } catch { return {}; } }
function writeWhole(file, text) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(`${file}.tmp`, text); fs.renameSync(`${file}.tmp`, file); }
function setMark(dir, name, patch) {
  if (fs.existsSync(marksFile(dir))) JSON.parse(fs.readFileSync(marksFile(dir), 'utf8')); // unreadable: stop, rather than wipe every mark
  const all = readMarks(dir), one = { ...all[name], ...patch };
  for (const k of Object.keys(one)) if (one[k] == null || one[k] === '') delete one[k];
  if (one.mark || one.picture != null) all[name] = one; else delete all[name];
  writeWhole(marksFile(dir), JSON.stringify(all, null, 1));
}

// ---------- One picture per video ----------
function grab(ffmpeg, args) {
  return new Promise((ok) => {
    const p = spawn(ffmpeg, ['-v', 'error', '-nostdin', '-threads', '2', ...args], { stdio: ['ignore', 'pipe', 'ignore'] }), out = [];
    p.stdout.on('data', (d) => out.push(d)); p.on('error', () => ok(Buffer.alloc(0))); p.on('close', () => ok(Buffer.concat(out)));
  });
}
// How much there is to see: contrast, color and edges. Black, white and empty frames score lowest.
function score(px, w, h) {
  if (px.length < w * h * 3) return -1;
  const n = w * h, y = new Float32Array(n); let sum = 0, col = 0, edge = 0;
  for (let i = 0; i < n; i++) { const r = px[i * 3], g = px[i * 3 + 1], b = px[i * 3 + 2]; y[i] = 0.3 * r + 0.59 * g + 0.11 * b; sum += y[i]; col += Math.max(r, g, b) - Math.min(r, g, b); }
  const mean = sum / n; let dev = 0;
  for (let i = 0; i < n; i++) { dev += (y[i] - mean) ** 2; if (i % w && i >= w) edge += Math.abs(y[i] - y[i - 1]) + Math.abs(y[i] - y[i - w]); }
  return (Math.sqrt(dev / n) + 0.35 * col / n + 1.2 * edge / n) * (mean < 14 || mean > 238 ? 0.2 : mean < 28 ? 0.7 : 1);
}
async function mainMoment(ffmpeg, file, duration) {
  const spots = [0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88]; let best = { s: -1, t: duration / 2 };
  for (const f of spots) {
    const t = duration * f, s = score(await grab(ffmpeg, ['-ss', t.toFixed(3), '-i', file, '-frames:v', '1', '-vf', 'scale=96:54', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']), 96, 54);
    if (s > best.s) best = { s, t };
  }
  return best.t;
}
const waiting = []; let working = 0; const making = new Map();
const turn = (fn) => new Promise((ok) => { waiting.push(() => fn().then(ok, () => ok(null))); next(); }); // two at a time, so a long list never slows the computer; the ones asked for last (on screen now) go first
function next() { while (working < 2 && waiting.length) { working++; waiting.pop()().finally(() => { working--; next(); }); } }
// Saved in Renders/.pictures, so each video is only looked through once. at: the moment the person picked, or null.
function pictureOf({ ffmpeg, dir, x, at, duration }) {
  const id = crypto.createHash('sha1').update(`${x.name}|`).digest('hex').slice(0, 12), key = crypto.createHash('sha1').update(`${x.size}|${Math.round(x.mtime)}|${at ?? 'auto'}`).digest('hex').slice(0, 8);
  const folder = path.join(dir, '.pictures'), out = path.join(folder, `${id}-${key}.jpg`);
  if (fs.existsSync(out)) return Promise.resolve(out);
  if (!making.has(out)) making.set(out, turn(async () => {
    const long = await duration(), t = at != null ? Math.min(at, Math.max(0, long - 0.1)) : await mainMoment(ffmpeg, x.file, long);
    const jpg = await grab(ffmpeg, ['-ss', Math.max(0, t).toFixed(3), '-i', x.file, '-frames:v', '1', '-vf', "scale='min(480,iw)':-2", '-q:v', '3', '-f', 'image2pipe', '-c:v', 'mjpeg', '-']);
    if (!jpg.length) return null;
    fs.mkdirSync(folder, { recursive: true });
    for (const f of fs.readdirSync(folder)) if (f.startsWith(`${id}-`)) fs.rmSync(path.join(folder, f), { force: true });
    fs.writeFileSync(out, jpg);
    return out;
  }).finally(() => making.delete(out)));
  return making.get(out);
}

// ---------- Notes: notes.yaml in the film's folder ----------
const HEAD = `# Notes written in Shotline, each pinned to a moment. Shotline and your AI both use this file.
# on: "preview" is scene.yaml's live preview; anything else is a video in the Renders folder. time: seconds from its start.
# AI: when a note is dealt with, set done: true and add reply: with one short line on what you changed. Leave the rest as it is.
`;
const notesFile = (dir) => path.join(dir, 'notes.yaml');
function readNotes(dir) {
  let text; try { text = fs.readFileSync(notesFile(dir), 'utf8'); } catch { return { list: [], error: null }; }
  try {
    const d = YAML.parse(text), list = d == null ? [] : d.notes == null ? [] : d.notes;
    if (!Array.isArray(list) || list.some((n) => !n || typeof n !== 'object')) throw new Error('it needs a list called "notes"');
    return { list, error: null };
  } catch (e) { return { list: [], error: `notes.yaml can't be read: ${String(e.message).split('\n')[0]}. Ask your AI to fix that file.` }; }
}
// Always starts from what is on the disk now, so an AI's edit a moment ago is never lost.
function changeNotes(dir, fn) {
  const { list, error } = readNotes(dir);
  if (error) return { ok: false, error };
  const out = fn(list) || list;
  try { writeWhole(notesFile(dir), HEAD + YAML.stringify({ notes: out }, { lineWidth: 0 })); return { ok: true }; } catch (e) { return { ok: false, error: `Couldn't save the note: ${e.message}` }; }
}
const publicNotes = (list) => list.map((n, i) => ({ id: String(n.id ?? `row${i}`), on: String(n.on || 'preview'), time: Math.max(0, Number(n.time) || 0), shot: n.shot ? String(n.shot) : '', note: String(n.note ?? ''), done: n.done === true, reply: n.reply ? String(n.reply) : '' }));
function addNote(dir, { on, time, shot, note }) {
  const text = String(note || '').trim().slice(0, 2000);
  if (!text) return { ok: false, error: 'Write something first.' };
  return changeNotes(dir, (l) => { l.push({ id: 1 + Math.max(0, ...l.map((n) => Number(n.id) || 0)), on, time: Math.round((Number(time) || 0) * 100) / 100, ...(shot ? { shot: String(shot) } : {}), note: text, done: false }); });
}
function setNote(dir, id, patch) {
  return changeNotes(dir, (l) => {
    const i = l.findIndex((n, k) => String(n.id ?? `row${k}`) === id); if (i < 0) return l;
    if (patch.remove) l.splice(i, 1); else l[i].done = !!patch.done;
    return l;
  });
}

module.exports = { slugOf, filmOf, labelOf, readMarks, setMark, pictureOf, score, readNotes, publicNotes, addNote, setNote, notesFile };
