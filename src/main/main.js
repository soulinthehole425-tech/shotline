// Shotline main process: window, project folder, scene.yaml watching, saving, and MP4 export.
const { app, BrowserWindow, ipcMain, dialog, shell, protocol, net, nativeTheme, powerSaveBlocker, powerMonitor, screen } = require('electron');
const { Worker } = require('worker_threads');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');
const os = require('os');
const { Readable } = require('stream');
const { parseScene, describeChanges, patchText, appendShot, deleteShot } = require('./scene');
const { scenesOf, saveScenes } = require('./render-scenes');
const upscale = require('./upscale');
const check = require('./check');
const update = require('./update');
const library = require('./library');

const ROOT = path.join(__dirname, '..', '..');
const SMOKE = process.argv.includes('--smoke');
// --render --project=<folder> [--width=1920] [--seconds=N]: export that project's MP4 with no visible window, then quit.
// --storyboard --project=<folder>: make that project's storyboard sheet (PDF + PNG) the same way.
const STORYBOARD = process.argv.includes('--storyboard');
const RENDER = process.argv.includes('--render') || STORYBOARD;
const HIDDEN = SMOKE || RENDER;
const argVal = (name, argv = process.argv) => { const a = argv.find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3).replace(/^"|"$/g, '') : null; };
// Where films and renders live. Running from the source folder: projects/ here and Renders/ beside it.
// Installed on another PC: Documents/Shotline/Projects and Documents/Shotline/Renders, seeded on first run
// with the sample films that ship inside the app.
const PACKAGED = app.isPackaged;
const homeDir = () => process.env.SHOTLINE_HOME || (PACKAGED ? path.join(app.getPath('documents'), 'Shotline') : path.dirname(ROOT));
const projectsDir = () => (PACKAGED ? path.join(homeDir(), 'Projects') : path.join(ROOT, 'projects'));
// Recorded movements the user has downloaded. Kept out of the app's own folder so they are never shared with it.
const movementsDir = () => (PACKAGED ? path.join(homeDir(), 'Movements') : path.join(ROOT, '..', 'Movements'));
function findMovement(name) {
  let list = []; try { list = fs.readdirSync(movementsDir()); } catch { /* no folder yet */ }
  const plain = (v) => v.toLowerCase().replace(/\.fbx$/, '').replace(/[^a-z0-9]+/g, ' ').trim(), hit = list.find((f) => /\.fbx$/i.test(f) && plain(f) === plain(name));
  return hit ? path.join(movementsDir(), hit) : null;
}
const sampleDir = () => path.join(projectsDir(), 'last-train-north');
function seedProjects() {
  if (!PACKAGED) return;
  const from = path.join(ROOT, 'projects');
  let names = [];
  try { names = fs.readdirSync(from, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name); } catch { return; }
  for (const name of names) {
    const to = path.join(projectsDir(), name);
    try {
      if (!fs.existsSync(to)) { fs.cpSync(path.join(from, name), to, { recursive: true }); continue; }
      // Never overwrite a film you've edited; only add the 3D models that older installers left out.
      const models = path.join(from, name, 'models');
      if (fs.existsSync(models) && !fs.existsSync(path.join(to, 'models'))) fs.cpSync(models, path.join(to, 'models'), { recursive: true });
    } catch { /* leave it; the app falls back to another film */ }
  }
  refreshGuides(from);
}

// Every film folder's AI guide (AGENTS.md, CLAUDE.md) that is an untouched copy of an older Shotline's is swapped
// for this version's, so the AI learns new features after an update. A guide the person changed is left alone.
function refreshGuides(from) {
  let old;
  try { old = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'old-guides.json'), 'utf8'))); } catch { return; }
  const hash = (t) => require('crypto').createHash('sha256').update(t.replace(/\r\n/g, '\n')).digest('hex');
  const fresh = {};
  for (const f of ['AGENTS.md', 'CLAUDE.md']) { try { fresh[f] = fs.readFileSync(path.join(from, 'the-climb', f), 'utf8'); } catch { /* not shipped */ } }
  let dirs = [];
  try { dirs = fs.readdirSync(projectsDir(), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(projectsDir(), d.name)); } catch { return; }
  for (const dir of dirs) for (const [f, text] of Object.entries(fresh)) {
    const file = path.join(dir, f);
    try {
      const cur = fs.readFileSync(file, 'utf8');
      if (hash(cur) !== hash(text) && old.has(hash(cur))) fs.writeFileSync(file, text);
    } catch { /* no guide here: not one of ours to add */ }
  }
}

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

let win = null;
let settings = { theme: 'auto', location: null, lastProject: null };
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
function loadSettings() {
  try { settings = { ...settings, ...JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) }; } catch { /* first run */ }
}
function saveSettings(patch) {
  settings = { ...settings, ...patch };
  try {
    let disk = {};
    try { disk = JSON.parse(fs.readFileSync(settingsFile(), 'utf8')); } catch { /* first run */ }
    fs.mkdirSync(path.dirname(settingsFile()), { recursive: true });
    fs.writeFileSync(settingsFile(), JSON.stringify({ ...disk, ...patch }, null, 2));
  } catch (e) { console.error(e); }
}

// ---------- Project + watching ----------
const project = { dir: null, file: null, text: '', scene: null, watcher: null, timer: null, lastAppWrite: null, history: [], nextId: 1, exportWatcher: null, exportTimer: null };

function send(channel, payload) { if (win && !win.isDestroyed()) win.webContents.send(channel, payload); }

function addHistory(source, changes, prevText) {
  const entry = { id: project.nextId++, time: Date.now(), source, changes, prevText };
  project.history.unshift(entry);
  project.history = project.history.slice(0, 60);
  return entry;
}

function publicHistory() { return project.history.map(({ prevText, ...rest }, i) => ({ ...rest, canUndo: prevText != null, newer: i })); }

const savedAt = (file) => { try { return fs.statSync(file).mtimeMs; } catch { return Date.now(); } };
// ready: a film that was already read in the background (see openFilm), so it isn't read twice.
function readScene(initial, ready) {
  let text;
  try { text = ready ? ready.text : fs.readFileSync(project.file, 'utf8'); } catch (e) { send('scene:update', { errors: [`Can't read scene.yaml: ${e.message}`] }); return; }
  if (!initial && text === project.text) return;
  const prevText = project.goodText, prevScene = project.scene; // undo goes back to a version that worked, never to a broken one
  const known = recent.get(project.file);
  const { scene, errors, warnings: said } = ready ? ready.parsed : known && known.text === text ? known.parsed : parseScene(text), warnings = said.slice();
  remember(project.file, text, { scene, errors, warnings: said });
  if (scene) linkModels(scene.objects, warnings);
  const fromApp = project.lastAppWrite !== null && text === project.lastAppWrite;
  project.lastAppWrite = null;
  project.text = text;
  let entry = null;
  if (scene) {
    if (!initial) {
      const source = fromApp ? (project.pendingLabel || 'Shotline') : 'AI or editor';
      entry = addHistory(source, describeChanges(prevScene, scene), prevText);
    }
    project.scene = scene; project.goodText = text;
  }
  project.pendingLabel = null;
  send('scene:update', { scene: project.scene, errors, warnings, history: publicHistory(), changedAt: initial ? savedAt(project.file) : Date.now(), fresh: entry ? entry.id : null, file: project.file,
    ...(ready && initial ? { switched: true, exports: listExports() } : {}) });
}

// Films read a moment ago, so going back to one is instant. Only a few, as a big one takes a lot of memory.
const recent = new Map();
function remember(file, text, parsed) {
  recent.delete(file); recent.set(file, { text, parsed });
  let size = 0;
  for (const [f, x] of [...recent].reverse()) { size += x.text.length; if (f !== file && size > 30e6) recent.delete(f); }
  while (recent.size > 6) recent.delete(recent.keys().next().value);
}
function parseAside(text) { // reads a film without holding up the window; stop() gives null
  let stop;
  const done = new Promise((ok, no) => {
    const w = new Worker(path.join(__dirname, 'parse-worker.js'), { workerData: text });
    stop = () => { ok(null); w.terminate(); };
    w.once('message', ok); w.once('error', no); w.once('exit', () => no(new Error('reading it stopped early')));
  });
  return { stop, done };
}
// The open film was saved, by an AI or an editor. A small one is read at once; a big one aside, so the window never freezes.
async function readChange() {
  const file = project.file;
  try {
    const text = await fs.promises.readFile(file, 'utf8');
    if (project.file !== file || text === project.text) return;
    if (text.length < 200000) { readScene(false); return; }
    const parsed = await parseAside(text).done;
    if (project.file !== file || text === project.text) return; // another film, or it was read meanwhile
    if (await fs.promises.readFile(file, 'utf8') !== text) return; // saved again: that save has its own turn
    readScene(false, { text, parsed });
  } catch { if (project.file === file) readScene(false); } // says what's wrong
}
// Opens another film in the same window. It is read in the background first, and the film on screen stays until the new one is ready.
let opening = null;
async function openFilm(dir) {
  if (opening) { const o = opening; opening = null; o.stop(); }
  const file = path.join(dir, 'scene.yaml');
  if (!fs.existsSync(file)) return { ok: false, error: 'That folder has no scene.yaml.' };
  if (dir === project.dir && project.loaded) return { ok: true, same: true };
  const me = opening = { stop() {} };
  let text, parsed;
  try {
    text = await fs.promises.readFile(file, 'utf8');
    const known = recent.get(file);
    if (known && known.text === text) parsed = known.parsed;
    else if (opening === me) { const r = parseAside(text); me.stop = r.stop; parsed = await r.done; }
  } catch (e) { if (opening === me) { opening = null; return { ok: false, error: `Couldn't open that film: ${e.message}` }; } }
  if (opening !== me) return { ok: false, replaced: true }; // another film was picked meanwhile
  opening = null;
  if (job) return { ok: false, error: 'An export is running. Wait for it to finish, or cancel it, then open the other film.' };
  return openProject(dir, { text, parsed });
}

// Model files are read from the project folder. The address carries the file's date, so a replaced file is loaded again.
function linkModels(list, warnings) {
  for (const o of list) {
    if (o.children) linkModels(o.children, warnings);
    for (const m of o.shape === 'person' ? o.moves : []) {
      if (m.do !== 'play') continue;
      const f = findMovement(m.file);
      delete m.problem;
      if (f) m.url = `app://shotline/__movement/${encodeURIComponent(path.basename(f))}?v=${Math.round(fs.statSync(f).mtimeMs)}`;
      else m.problem = `can't find "${m.file}.fbx" in ${path.resolve(movementsDir())}. Download it from mixamo.com and put it there.`;
    }
    if (o.shape !== 'model' || !o.file) continue;
    const full = path.resolve(project.dir, o.file);
    let st = null;
    try { if (full.startsWith(path.resolve(project.dir) + path.sep)) st = fs.statSync(full); } catch { /* missing */ }
    if (st && st.isFile()) o.url = `app://shotline/__project/${o.file.split('/').map(encodeURIComponent).join('/')}?v=${Math.round(st.mtimeMs)}`;
    else warnings.push(`${o.id}: can't find ${o.file} in the project folder. A pink stand-in shows where it goes.`);
  }
}

function openProject(dir, ready) {
  const file = path.join(dir, 'scene.yaml');
  if (!fs.existsSync(file)) return { ok: false, error: 'That folder has no scene.yaml.' };
  clearTimeout(project.timer); clearTimeout(project.exportTimer); // nothing left over from the previous film
  if (project.watcher) project.watcher.close();
  if (project.exportWatcher) { project.exportWatcher.close(); project.exportWatcher = null; }
  Object.assign(project, { dir, file, loaded: true, text: '', goodText: null, scene: null, history: [], lastAppWrite: null });
  readScene(true, ready);
  project.watcher = fs.watch(dir, (evt, name) => {
    if (name && name.toLowerCase() === 'notes.yaml') { clearTimeout(project.notesTimer); project.notesTimer = setTimeout(() => send('notes:update'), 150); return; }
    if (name && name.toLowerCase() !== 'scene.yaml') return;
    clearTimeout(project.timer);
    project.timer = setTimeout(readChange, 120); // editors often save in several steps
  });
  project.watcher.on('error', (e) => send('scene:update', { errors: [`Stopped watching the project folder: ${e.message}`] }));
  if (!HIDDEN) saveSettings({ lastProject: dir });
  if (!RENDER) watchExports();
  return { ok: true };
}

function writeScene(text, label) {
  project.lastAppWrite = text;
  project.pendingLabel = label;
  fs.writeFileSync(project.file, text);
  clearTimeout(project.timer);
  project.timer = setTimeout(() => readScene(false), 60);
}

// ---------- Export ----------
let job = null;
const { slugOf } = library;
// Every film's videos and storyboards go into one shared folder (Renders, see homeDir),
// named after the film. The Renders tab lists all of them, newest first.
const rendersDir = () => (SMOKE ? path.join(ROOT, 'smoke-output', 'renders') : (settings.rendersDir || path.join(homeDir(), 'Renders')));
const filmSlug = () => slugOf((project.scene && project.scene.film) || path.basename(project.dir || ''));
function nextExportPath(film, kind = '', ext = 'mp4') {
  const dir = rendersDir();
  fs.mkdirSync(dir, { recursive: true });
  const base = slugOf(film) + kind;
  return freeName(dir, base, ext);
}
// The next free _v number. For a video, its .part file is made right here, which claims the name:
// another Shotline exporting at the same moment (an AI's render, say) then takes the next one.
function freeName(dir, base, ext) {
  for (let n = 1; ; n++) {
    const f = path.join(dir, `${base}_v${n}.${ext}`);
    if (fs.existsSync(f)) continue;
    if (ext !== 'mp4') return f;
    try { fs.closeSync(fs.openSync(`${f}.part`, 'wx')); } catch (e) { if (e.code === 'EEXIST') continue; throw e; }
    if (!fs.existsSync(f)) return f;
    fs.rmSync(`${f}.part`, { force: true }); // finished by the other one in between
  }
}
// The picture shown for a storyboard PDF: its own PNG (single page) or page 1.
const sheetPreview = (dir, pdf) => [pdf.replace(/\.pdf$/i, '.png'), pdf.replace(/\.pdf$/i, '_p1.png')].find((f) => fs.existsSync(path.join(dir, f))) || null;
const isRender = (f) => /^[^.].*\.mp4$/i.test(f) || /_storyboard_v\d+\.pdf$/i.test(f);
function exportOf(dir, f, films, marks) {
  let st; try { st = fs.statSync(path.join(dir, f)); } catch { return null; } // deleted or renamed this very moment
  const kind = /\.pdf$/i.test(f) ? 'storyboard' : 'video';
  const film = library.filmOf(f, films), m = marks[f] || {};
  return { name: f, file: path.join(dir, f), mtime: st.mtimeMs, size: st.size, kind, preview: kind === 'storyboard' ? sheetPreview(dir, f) : null,
    film: film ? film.film : null, dir: film ? film.dir : null, mine: !!(film && film.current), label: library.labelOf(f, film),
    mark: ['ok', 'fix'].includes(m.mark) && (!m.size || m.size === st.size) ? m.mark : '', picture: Number.isFinite(m.picture) ? m.picture : null }; // a replaced video has to be judged again
}
function listExports() {
  const dir = rendersDir();
  if (!fs.existsSync(dir)) return [];
  const films = listProjects(), marks = library.readMarks(dir);
  return fs.readdirSync(dir).filter(isRender).map((f) => exportOf(dir, f, films, marks)).filter(Boolean)
    .sort((a, b) => b.mtime - a.mtime).slice(0, 300);
}
// One render, without going through the whole folder: a playing video and every small picture ask for theirs.
const renderNamed = (name) => (typeof name === 'string' && name === path.basename(name) && isRender(name) ? exportOf(rendersDir(), name, listProjects(), library.readMarks(rendersDir())) : null);
const videoNamed = (name) => { const x = renderNamed(name); return x && x.kind === 'video' ? x : null; };
function watchExports() {
  const dir = rendersDir();
  try { fs.mkdirSync(dir, { recursive: true }); } catch { return; }
  const known = new Set(listExports().map((x) => x.name));
  const w = fs.watch(dir, () => {
    clearTimeout(project.exportTimer);
    // FFmpeg keeps writing until it's done; wait for the folder to go quiet before calling it finished.
    project.exportTimer = setTimeout(() => {
      const list = listExports();
      const fresh = list.find((x) => !known.has(x.name) && !(job && job.file === x.file));
      list.forEach((x) => known.add(x.name));
      send('exports:update', { exports: list, fresh: fresh ? fresh.name : null });
    }, 1500);
  });
  w.on('error', () => {});
  project.exportWatcher = w;
}
// Send a render to the preview. Videos ask for pieces of the file (that's how jumping to a point works), so answer with just that piece.
const MIME = { '.mp4': 'video/mp4', '.png': 'image/png', '.pdf': 'application/pdf', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ktx2': 'image/ktx2' };
function serveFile(file, range, keep) { // keep: the address changes when the picture does, so it can be kept
  const size = fs.statSync(file).size, m = /^bytes=(\d*)-(\d*)$/.exec(range || '');
  const headers = { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', ...(keep ? { 'Cache-Control': 'max-age=31536000, immutable' } : {}) };
  let start = 0, end = size - 1, status = 200;
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(end, Number(m[2])); }
    else start = Math.max(0, size - Number(m[2]));
    if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    status = 206; headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length'] = String(size ? end - start + 1 : 0);
  if (!size) return new Response(null, { status: 200, headers });
  return new Response(Readable.toWeb(fs.createReadStream(file, { start, end })), { status, headers });
}
// Film projects Shotline knows about: every folder with a scene.yaml in projects/, plus the open one.
const filmNames = new Map(); // scene.yaml is only read again when it changes
// The name sits at the top, so a big film isn't read to its end just for that.
function startOf(file) { const h = fs.openSync(file, 'r'); try { const b = Buffer.alloc(16384); return b.toString('utf8', 0, fs.readSync(h, b, 0, b.length, 0)); } finally { fs.closeSync(h); } }
function listProjects() {
  const base = projectsDir();
  let dirs = [];
  try { dirs = fs.readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(base, d.name)); } catch { /* none */ }
  for (const d of [project.dir, SMOKE && project.originalFile && path.dirname(project.originalFile)]) if (d && !dirs.includes(d)) dirs.push(d);
  return dirs.filter((d) => fs.existsSync(path.join(d, 'scene.yaml'))).map((d) => {
    const file = path.join(d, 'scene.yaml'); let film = path.basename(d), at = 0;
    try { at = fs.statSync(file).mtimeMs; } catch { /* just deleted */ }
    const known = filmNames.get(d); if (known && known.at === at) return { dir: d, film: known.film, at, current: d === project.dir };
    try { const m = /^film:[ \t]*(\S.*)\n/m.exec(startOf(file)) || /^film:\s*(.+)$/m.exec(fs.readFileSync(file, 'utf8')); if (m) film = m[1].replace(/\s+#.*$/, '').replace(/^["']|["']$/g, ''); } catch { /* keep folder name */ }
    filmNames.set(d, { at, film });
    return { dir: d, film, at, current: d === project.dir };
  }).sort((a, b) => b.at - a.at); // the ones worked on last come first
}

const filmOfRender = (name) => library.filmOf(name, listProjects());

function ffmpegPath() {
  // When packaged, the binary sits outside the asar archive.
  return require('ffmpeg-static').replace('app.asar', 'app.asar.unpacked');
}

// ---------- IPC ----------
ipcMain.handle('app:init', () => ({
  settings, engine: 2, smoke: SMOKE, version: app.getVersion(),
  project: { dir: project.dir, file: project.file },
  opening: !project.loaded, scene: project.scene, history: publicHistory(), exports: listExports(),
  ...(project.scene || !project.loaded ? {} : parseScene(project.text))
}));
// Every change the app makes goes through here, so a broken or locked file gives a clear message instead of failing silently.
function safeWrite(make, label) {
  readScene(false); // pick up an edit saved a moment ago, so this change never overwrites it
  if (recent.get(project.file)?.parsed.errors.length) return { ok: false, error: "scene.yaml has a mistake in it, so Shotline can't change it yet. Fix the error shown above first (or ask your AI to)." };
  try { writeScene(make(), label); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
}
ipcMain.handle('scene:patch', (_e, { path: p, value, label }) => safeWrite(() => patchText(project.text, p, value), label || 'Shotline'));
ipcMain.handle('scene:addShot', (_e, shot) => safeWrite(() => appendShot(project.text, shot), 'Shotline'));
ipcMain.handle('scene:deleteShot', (_e, index) => safeWrite(() => deleteShot(project.text, index), 'Shotline'));
ipcMain.handle('scene:undo', (_e, id) => {
  readScene(false); // list an edit saved a moment ago first, so it can be brought back too
  const entry = project.history.find((h) => h.id === id);
  if (!entry || entry.prevText == null) return { ok: false, error: 'That change can no longer be undone.' };
  try { writeScene(entry.prevText, 'Undo'); } catch (e) { return { ok: false, error: e.message }; }
  entry.prevText = null;
  return { ok: true };
});
ipcMain.handle('project:open', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Open a Shotline project folder', properties: ['openDirectory'] });
  if (r.canceled || !r.filePaths[0]) return { ok: false };
  const res = await openFilm(r.filePaths[0]);
  if (!res.ok && !res.replaced) dialog.showMessageBox(win, { type: 'warning', message: res.error, detail: 'Pick a folder that has a scene.yaml file in it.' });
  return res;
});
ipcMain.handle('app:releases', () => { shell.openExternal(update.PAGE); });

// ---------- Updates from GitHub ----------
// Installed copies look when they open and every few hours after, and show a notice. Nothing is downloaded or installed until you click Update.
const upd = { step: 'idle', version: null, news: [], size: 0, progress: 0, error: null, checkedAt: 0, back: false, skip: null, source: !PACKAGED && !SMOKE, platform: process.platform };
let updFile = null, updJob = null, updPath = null, updFake = null; // updFake: the self-test's pretend GitHub
const sendUpd = () => { if (win && !win.isDestroyed()) win.webContents.send('update:update', upd); };
const setUpd = (patch) => { Object.assign(upd, patch); sendUpd(); return upd; };
// Windows runs the installer for you, so it can go in the temporary folder. On Mac and Linux you open it yourself.
const updDir = () => (SMOKE ? path.join(ROOT, 'smoke-output', 'update') : process.platform === 'win32' ? path.join(app.getPath('temp'), 'shotline-update') : app.getPath('downloads'));
async function lookForUpdate(quiet) {
  if (['looking', 'downloading', 'ready', 'installing'].includes(upd.step) || (quiet && upd.back)) return upd;
  const before = upd.step; upd.skip = settings.skipUpdate || null; if (!quiet) setUpd({ step: 'looking', back: false, error: null });
  const r = await update.look({ current: app.getVersion(), fetch: (u, o) => net.fetch(u, o), ...(updFake || {}) });
  if (quiet && (!r.ok || upd.step !== before)) return upd; // no internet, or you clicked something meanwhile
  if (!r.ok) return setUpd({ step: 'failed', error: r.error });
  updFile = r.file || null;
  return setUpd({ step: r.newer ? 'found' : 'newest', version: r.version, news: r.news || [], size: updFile ? updFile.size : 0, checkedAt: Date.now() });
}
ipcMain.handle('update:get', () => upd);
ipcMain.handle('update:look', () => lookForUpdate(false));
// Going back: finds the version before this one. The download and the checks are the same as for an update.
ipcMain.handle('update:back', async () => {
  if (upd.source || updJob || ['looking', 'downloading', 'installing'].includes(upd.step)) return upd;
  setUpd({ step: 'looking', back: true, error: null });
  const r = await update.lookBack({ current: app.getVersion(), fetch: (u, o) => net.fetch(u, o), ...(updFake || {}) });
  if (!r.ok) return setUpd({ step: 'failed', back: false, error: r.error });
  updFile = r.file;
  return setUpd({ step: 'back', version: r.version, news: [], size: r.file.size, progress: 0 });
});
// You didn't like this version: its installer goes in the Recycle Bin, and its notice stays away until something newer is out.
// On Windows the older installer takes this version off the PC itself. On Linux this version is one file, so that goes in the bin too.
async function clearOut() {
  const now = app.getVersion(), old = [path.join(updDir(), update.fileFor(now) || 'none')];
  if (process.platform === 'linux' && process.env.APPIMAGE) old.push(process.env.APPIMAGE);
  if (SMOKE) settings.skipUpdate = now; else saveSettings({ skipUpdate: now }); // the self-test leaves your own settings and bin alone
  for (const f of old) if (f !== updPath && fs.existsSync(f)) await (SMOKE ? fs.promises.rm(f) : shell.trashItem(f)).catch(() => {});
}
ipcMain.handle('update:download', async () => {
  if (updJob || !updFile || upd.source) return upd;
  let shown = 0;
  setUpd({ step: 'downloading', progress: 0, error: null });
  updJob = update.download(updFile, updDir(), { fetch: (u, o) => net.fetch(u, o), onProgress: (p) => { upd.progress = p; if (Date.now() - shown > 250) { shown = Date.now(); sendUpd(); } } });
  const r = await updJob.done; updJob = null;
  if (!r.ok) return setUpd({ step: upd.back ? 'back' : 'found', progress: 0, error: r.cancelled ? null : r.error });
  updPath = r.path;
  return setUpd({ step: 'ready', progress: 1 });
});
ipcMain.handle('update:cancel', () => { if (updJob) updJob.cancel(); });
ipcMain.handle('update:install', async () => {
  if (upd.step !== 'ready' || !updPath) return upd;
  if (job || up || chk.job) return setUpd({ error: 'Shotline is still working on a video or pictures. Let it finish, then try again.' });
  setUpd({ step: 'installing', error: null });
  // The file has been sitting on the disk since it was downloaded, so its fingerprint is checked once more.
  let same = false; try { same = await update.hashOf(updPath) === updFile.sha256; } catch { /* it was moved or deleted */ }
  if (!same) { updPath = null; return setUpd({ step: upd.back ? 'back' : 'found', error: 'The downloaded file is missing or changed. Download it again.' }); }
  if (SMOKE) { if (upd.back) await clearOut(); return setUpd({ step: 'ready', tried: true }); }
  try {
    if (process.platform === 'win32') {
      const p = spawn(updPath, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' });
      await new Promise((ok, no) => { p.once('spawn', ok); p.once('error', no); });
      p.unref();
    } else if (process.platform === 'darwin') {
      const e = await shell.openPath(updPath); if (e) throw new Error(e);
    } else { fs.chmodSync(updPath, 0o755); shell.showItemInFolder(updPath); }
  } catch (e) { return setUpd({ step: 'ready', error: `Couldn't start the update: ${e.message}` }); }
  if (upd.back) await clearOut();
  setTimeout(() => app.quit(), 400);
  return upd;
});
ipcMain.handle('project:reveal', () => shell.openPath(project.dir));
// The window opens first, filled in; then it asks for the film it was on last time.
ipcMain.handle('project:start', async () => {
  const r = await openFilm(project.dir);
  return r.ok || r.replaced || project.loaded ? r : openFilm(sampleDir());
});
ipcMain.handle('project:list', () => listProjects());
ipcMain.handle('project:switch', (_e, dir) => {
  if (!listProjects().some((p) => p.dir === dir)) return { ok: false, error: 'Unknown project.' };
  return openFilm(dir);
});
const isExport = (file) => typeof file === 'string' && path.dirname(file) === path.resolve(rendersDir()) && isRender(path.basename(file)) && fs.existsSync(file);
// Storyboard sheet: the page pictures come from the editor; save them as PNG and print them into one PDF.
ipcMain.handle('storyboard:save', async (_e, { film, pages }) => {
  if (!project.dir || !Array.isArray(pages) || !pages.length || pages.some((p) => typeof p !== 'string' || !p.startsWith('data:image/png;base64,'))) return { ok: false, error: 'Nothing to save.' };
  const pdf = nextExportPath(film, '_storyboard', 'pdf');
  fs.mkdirSync(path.dirname(pdf), { recursive: true });
  const pngs = pages.map((_, i) => pdf.replace(/\.pdf$/, pages.length === 1 ? '.png' : `_p${i + 1}.png`));
  let printer = null, tmp = null;
  try {
    pages.forEach((p, i) => fs.writeFileSync(pngs[i], Buffer.from(p.split(',')[1], 'base64')));
    tmp = path.join(os.tmpdir(), `shotline-storyboard-${process.pid}-${Date.now()}.html`);
    fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><style>@page{size:A4 landscape;margin:0}html,body{margin:0;background:#fff}
      img{display:block;width:297mm;height:210mm;object-fit:contain;break-after:page}img:last-child{break-after:auto}</style>
      ${pngs.map((f) => `<img src="${pathToFileURL(f)}">`).join('')}`);
    printer = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } });
    await printer.loadFile(tmp);
    const data = await printer.webContents.printToPDF({ landscape: true, pageSize: 'A4', printBackground: true, preferCSSPageSize: true, margins: { marginType: 'none' } });
    fs.writeFileSync(pdf, data);
    return { ok: true, file: pdf, pngs, exports: listExports() };
  } catch (e) {
    return { ok: false, error: `Couldn't save the storyboard: ${e.message}` };
  } finally {
    if (printer && !printer.isDestroyed()) printer.destroy();
    if (tmp) fs.rm(tmp, { force: true }, () => {});
  }
});
// The scenes inside a finished video, so the timeline can follow it.
ipcMain.handle('render:scenes', async (_e, name) => {
  const x = renderNamed(name);
  if (!x) return null;
  const film = filmOfRender(name), about = film ? { film: film.film, dir: film.dir, current: film.current } : null;
  if (x.kind === 'storyboard') return { about };
  // Only a video that was never measured needs the film's shots, for their names.
  const found = await scenesOf(ffmpegPath(), x.file, async () => {
    if (!film) return null;
    try {
      const file = path.join(film.dir, 'scene.yaml'), known = recent.get(file), text = known ? null : await fs.promises.readFile(file, 'utf8');
      const { scene } = known ? known.parsed : await parseAside(text).done;
      return scene && { film: film.film, shots: scene.shots };
    } catch { return null; }
  });
  return { about, shots: found ? found.shots.map((s) => ({ name: String(s.name || ''), length: Number(s.length) })) : [] };
});
// Notes belong to the film. A video that isn't named after any film keeps its notes beside the videos.
const notesDir = (name) => { if (!name) return project.dir; const x = renderNamed(name); return x ? x.dir || rendersDir() : null; };
ipcMain.handle('notes:get', (_e, name) => { const dir = notesDir(name); if (!dir) return { list: [], error: null }; const r = library.readNotes(dir); return { list: library.publicNotes(r.list), error: r.error, file: library.notesFile(dir) }; });
ipcMain.handle('notes:add', (_e, { name, time, shot, note } = {}) => { const dir = notesDir(name); return dir ? library.addNote(dir, { on: name || 'preview', time, shot, note }) : { ok: false, error: 'That video is gone.' }; });
ipcMain.handle('notes:set', (_e, { name, id, done, remove } = {}) => { const dir = notesDir(name); return dir ? library.setNote(dir, String(id), { done, remove }) : { ok: false, error: 'That video is gone.' }; });
ipcMain.handle('render:mark', (_e, { name, mark, picture } = {}) => {
  const x = renderNamed(name); if (!x) return { ok: false, error: 'That video is gone.' };
  try { library.setMark(rendersDir(), name, mark !== undefined ? { mark: ['ok', 'fix'].includes(mark) ? mark : '', size: mark ? x.size : null } : { picture: Number.isFinite(picture) ? Math.round(picture * 1000) / 1000 : null }); }
  catch (e) { return { ok: false, error: `Couldn't save that: ${e.message}` }; }
  return { ok: true, exports: listExports() };
});
ipcMain.handle('file:reveal', (_e, file) => { if (isExport(file)) shell.showItemInFolder(file); });
ipcMain.handle('file:open', (_e, file) => (isExport(file) ? shell.openPath(file) : 'Not an export of this project.'));
ipcMain.handle('settings:set', (_e, patch) => { saveSettings(patch); return settings; });

// An export belongs to the page that started it. If that page crashes,
// stop FFmpeg and throw the half-made file away, or every later export would be refused as "already running".
function dropJob() {
  if (!job) return;
  const j = job; job = null;
  try { j.proc.kill(); } catch { /* already gone */ }
  j.proc.once('close', () => fs.rm(j.part, { force: true }, () => {}));
  if (j.proc.exitCode !== null || j.proc.signalCode !== null) fs.rm(j.part, { force: true }, () => {});
}
ipcMain.handle('export:start', (_e, { width, height, fps, film, topDown, shots }) => {
  if (job) return { ok: false, error: 'An export is already running.' };
  if (up) return { ok: false, error: 'A video is being made 1080p. Wait for it to finish, or cancel it, then export.' };
  const file = SMOKE ? path.join(ROOT, 'smoke-output', 'smoke.mp4') : nextExportPath(film);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // FFmpeg writes to a .part file that gets its real name when finished, so a half-made video never shows up as a render.
  const part = `${file}.part`;
  const args = ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', String(fps), '-i', '-',
    '-vf', topDown ? 'format=yuv420p' : 'vflip,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-movflags', '+faststart', '-f', 'mp4', part];
  const proc = spawn(ffmpegPath(), args, { stdio: ['pipe', 'ignore', 'pipe'] });
  job = { proc, file, part, film, shots, log: '', frames: 0, failed: null };
  proc.stderr.on('data', (d) => { job && (job.log = (job.log + d.toString()).slice(-4000)); });
  proc.on('error', (err) => { if (job) job.failed = err.message; });
  proc.on('close', (code) => { if (job && job.proc === proc && code !== 0) job.failed = job.failed || `FFmpeg stopped (code ${code}).`; });
  proc.stdin.on('error', (err) => { if (job) job.failed = err.message; });
  return { ok: true, file };
});
ipcMain.handle('export:frame', async (_e, data) => {
  if (!job || job.failed) return { ok: false, error: job ? job.failed : 'No export running.' };
  const buf = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  const j = job;
  if (!j.proc.stdin.write(buf)) {
    await new Promise((r) => {
      const done = () => { j.proc.stdin.off('drain', done); j.proc.off('close', done); r(); };
      j.proc.stdin.once('drain', done); j.proc.once('close', done);
    });
    if (j.failed || j.proc.exitCode !== null) return { ok: false, error: j.failed || 'FFmpeg stopped unexpectedly.' };
  }
  j.frames++;
  return { ok: true };
});
ipcMain.handle('export:finish', async (_e, { cancel } = {}) => {
  if (!job) return { ok: false };
  const j = job; job = null;
  const closed = j.proc.exitCode !== null || j.proc.signalCode !== null ? Promise.resolve(j.proc.exitCode) : new Promise((r) => j.proc.once('close', r));
  if (cancel) { j.proc.kill(); await closed; try { fs.unlinkSync(j.part); } catch { /* not written yet */ } return { ok: false, cancelled: true }; }
  j.proc.stdin.end();
  const code = await closed;
  let ok = code === 0 && !j.failed;
  if (ok) { try { fs.renameSync(j.part, j.file); if (j.shots && !SMOKE) saveScenes(j.file, j.film, j.shots); } catch (e) { ok = false; j.failed = `Couldn't save the video: ${e.message}`; } }
  if (!ok) { try { fs.unlinkSync(j.part); } catch { /* nothing to tidy */ } }
  return { ok, file: j.file, frames: j.frames, error: ok ? null : (j.failed || j.log.split('\n').filter(Boolean).slice(-3).join(' ')), exports: listExports() };
});

// ---------- Make it 1080p ----------
// Runs here, not in the page, so switching films doesn't stop it.
let up = null; // { job, state } while a video is being sharpened
let upLast = null; // how the last one ended
const upTool = () => upscale.findTool([settings.upscalerDir, path.join(ROOT, 'src', 'vendor', 'real-esrgan'), path.join(homeDir(), 'Tools', 'Real-ESRGAN')]); // your own choice, the one inside Shotline, then the Tools folder
const onBattery = () => { try { return powerMonitor.isOnBatteryPower(); } catch { return false; } };
const isServed = (name) => (/\.png$/i.test(name) ? fs.existsSync(path.join(rendersDir(), name.replace(/(_p1)?\.png$/i, '.pdf'))) && /_storyboard_v\d+(_p1)?\.png$/i.test(name) : isRender(name));
const upInfo = new Map(); // each video's size and length, kept in Renders/.pictures so opening Shotline doesn't look through all of them again
const sizesFile = () => path.join(rendersDir(), '.pictures', 'sizes.json');
let sizesRead = false;
function readSizes() { if (sizesRead) return; sizesRead = true; try { for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(sizesFile(), 'utf8')))) if (v && v.duration > 0) upInfo.set(k, v); } catch { /* none yet */ } }
const sizeKey = (x) => `${x.name}|${x.mtime}|${x.size}`;
function nextBigPath(name, part) {
  const base = `${name.replace(/\.mp4$/i, '').replace(/_v\d+$/, '')}-1080p${part ? '-part' : ''}`;
  return freeName(rendersDir(), base, 'mp4');
}
const upState = () => ({ running: up ? up.state : null, last: upLast });
ipcMain.handle('upscale:get', () => upState());
async function sizeOf(x) {
  readSizes(); const key = sizeKey(x);
  if (!upInfo.has(key)) { const i = await upscale.probe(ffmpegPath(), x.file), p = upscale.plan(i); upInfo.set(key, { w: i.w, h: i.h, duration: i.duration, fps: i.rate.split('/').reduce((a, b) => a / b), width: p.width, height: p.height, big: p.k < 1.05 }); }
  return upInfo.get(key);
}
// The size tag on each video in the Renders list. Wide films count by their width, so 976x416 is still 480p.
ipcMain.handle('upscale:sizes', async () => {
  const all = listExports().filter((x) => x.kind === 'video'), left = all.slice(), tags = {}, seconds = {};
  readSizes(); const known = upInfo.size;
  await Promise.all([0, 1].map(async () => {
    for (let x = left.shift(); x; x = left.shift()) {
      try { const i = await sizeOf(x), long = Math.max(i.w, i.h); seconds[x.name] = i.duration; tags[x.name] = long >= 3000 ? '4K' : i.big ? '1080p' : long > 1000 ? '720p' : '480p'; } catch { /* no tag for a video that can't be read */ }
    }
  }));
  if (upInfo.size !== known) { try { fs.mkdirSync(path.dirname(sizesFile()), { recursive: true }); fs.writeFileSync(sizesFile(), JSON.stringify(Object.fromEntries(all.map((x) => [sizeKey(x), upInfo.get(sizeKey(x))]).filter(([, v]) => v)))); } catch { /* looked up again next time */ } }
  return { tags, seconds };
});
ipcMain.handle('upscale:info', async (_e, name) => {
  const x = videoNamed(name);
  if (!x) return null;
  let i;
  try { i = await sizeOf(x); } catch (e) { return { error: e.message }; }
  return { ...i, tool: !!upTool(), battery: onBattery(), pace: settings.upscalePace || null };
});
ipcMain.handle('upscale:start', (_e, { name, from, to } = {}) => {
  const x = videoNamed(name), tool = upTool();
  if (up) return { ok: false, error: 'A video is already being made 1080p.' };
  if (chk.job) return { ok: false, error: 'Wait for the picture check to finish first. Both need the graphics card.' };
  if (job) return { ok: false, error: 'Wait for the export to finish first.' };
  if (!x) return { ok: false, error: "That video isn't in the Renders folder any more." };
  if (!tool) return { ok: false, error: 'Shotline needs the free Real-ESRGAN program for this.' };
  const part = Number.isFinite(from) && Number.isFinite(to), length = part ? to - from : 0;
  if (part && !(from >= 0 && length >= 0.1)) return { ok: false, error: 'The end has to come after the start.' };
  const out = nextBigPath(name, part), began = Date.now(), awake = powerSaveBlocker.start('prevent-display-sleep'); // idle sleep would pause it
  upLast = null;
  const mine = up = { state: { name, stage: 'Getting ready', pct: 0 } };
  mine.job = upscale.start({ ffmpeg: ffmpegPath(), tool, file: x.file, out, from: part ? from : 0, length, onProgress: (p) => { mine.state = { name, ...p, battery: onBattery() }; send('upscale:update', upState()); } });
  mine.job.done.then(async (r) => {
    powerSaveBlocker.stop(awake);
    if (r.ok) {
      const seconds = (Date.now() - began) / 1000;
      if (!SMOKE && !onBattery() && r.unique > 100) saveSettings({ upscalePace: seconds / r.unique });
      if (!part) { try { const s = await scenesOf(ffmpegPath(), x.file, async () => null); if (s) saveScenes(out, s.film, s.shots); } catch { /* it can be measured later */ } }
      upLast = { ok: true, name: r.name, from: name, seconds, card: r.card, note: r.note };
    } else upLast = { ...r, from: name };
    up = null;
    send('upscale:update', upState());
  });
  return { ok: true };
});
ipcMain.handle('upscale:cancel', () => { if (up) up.job.cancel(); });
ipcMain.handle('upscale:sample', async (_e, { name, at }) => {
  const x = videoNamed(name), tool = upTool();
  if (up) return { ok: false, error: 'Wait for the video being made 1080p first.' };
  if (!x || !tool) return { ok: false, error: x ? 'Shotline needs the free Real-ESRGAN program for this.' : 'That video is gone.' };
  try { return await upscale.sample({ ffmpeg: ffmpegPath(), tool, file: x.file, at }); } catch (e) { return { ok: false, error: e.message }; }
});
ipcMain.handle('upscale:folder', async (_e, what) => {
  if (what === 'credit') { shell.openExternal('https://github.com/xinntao/Real-ESRGAN'); return null; }
  if (what === 'get') { shell.openExternal('https://github.com/xinntao/Real-ESRGAN/releases/tag/v0.2.5.0'); return null; }
  const r = await dialog.showOpenDialog(win, { title: 'Choose the Real-ESRGAN folder', properties: ['openDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  if (!upscale.findTool([r.filePaths[0]])) return { ok: false, error: "Real-ESRGAN isn't in that folder. Choose the folder you unzipped it into." };
  saveSettings({ upscalerDir: r.filePaths[0] });
  return { ok: true };
});
// ---------- Check my pictures ----------
const chk = { list: [], job: null, progress: null, last: null, next: 1 };
const chkState = () => ({ characters: Object.entries(check.CHARACTERS).map(([id, c]) => ({ id, name: c.name })), list: chk.list.map(({ id, name, thumb, result }) => ({ id, name, thumb, result })), running: chk.job ? chk.progress : null, last: chk.last });
const sendChk = () => send('check:update', chkState());
async function jpegOf(file, width, mirror) { // never enlarges, and reads PNG, JPG and WebP alike
  const { out } = await upscale.run(ffmpegPath(), ['-v', 'error', '-nostdin', '-i', file, '-frames:v', '1', '-vf', `scale='min(${width},iw)':-2${mirror ? ',hflip' : ''}`, '-q:v', '2', '-f', 'image2pipe', '-c:v', 'mjpeg', '-'], { binary: true });
  if (!out.length) throw new Error(`${path.basename(file)} can't be read as a picture.`);
  return out.toString('base64');
}
async function addPictures(files) {
  const failed = [];
  const fresh = await Promise.all(files.filter((f) => !chk.list.some((x) => x.file === f)).map(async (file) => {
    try { return { file, name: path.basename(file), thumb: `data:image/jpeg;base64,${await jpegOf(file, 200)}`, result: null }; } catch { failed.push(path.basename(file)); return null; }
  }));
  for (const x of fresh) if (x) chk.list.push({ id: chk.next++, ...x });
  chk.last = failed.length ? { ok: false, error: `Couldn't read ${failed.join(', ')}.` } : null;
  sendChk();
}
ipcMain.handle('check:get', () => chkState());
ipcMain.handle('check:choose', async () => {
  if (chk.job) return;
  const r = await dialog.showOpenDialog(win, { title: 'Choose pictures to check', defaultPath: settings.checkDir || app.getPath('downloads'), filters: [{ name: 'Pictures', extensions: ['png', 'jpg', 'jpeg', 'webp'] }], properties: ['openFile', 'multiSelections'] });
  if (r.canceled || !r.filePaths.length) return;
  saveSettings({ checkDir: path.dirname(r.filePaths[0]) });
  await addPictures(r.filePaths);
});
ipcMain.handle('check:remove', (_e, id) => { if (chk.job) return; chk.list = id ? chk.list.filter((x) => x.id !== id) : []; chk.last = null; sendChk(); });
ipcMain.handle('check:picture', async (_e, id) => {
  const x = chk.list.find((y) => y.id === id);
  try { return x ? `data:image/jpeg;base64,${await jpegOf(x.file, 1920)}` : null; } catch { return null; }
});
ipcMain.handle('check:help', (_e, what) => { shell.openExternal(what === 'model' ? 'https://ollama.com/library/qwen3.8' : 'https://ollama.com/download'); });
ipcMain.handle('check:start', (_e, { who, people, anyway } = {}) => {
  who = (who || []).filter((w) => check.CHARACTERS[w]);
  if (chk.job || !chk.list.length) return { ok: false };
  if (up) return { ok: false, error: 'Wait for the video being made 1080p first. Both need the graphics card.' };
  if (job) return { ok: false, error: 'Wait for the export to finish first.' };
  const awake = powerSaveBlocker.start('prevent-app-suspension');
  chk.last = null; chk.progress = { stage: 'Opening the AI', done: 0, total: chk.list.length };
  for (const x of chk.list) x.result = null;
  chk.job = check.start({
    host: SMOKE ? process.env.SHOTLINE_TEST_AI : undefined, who, people: people > 0 ? people : 0, anyway: !!anyway,
    pictures: chk.list.map((x) => ({ id: x.id, jpeg: (mirror) => jpegOf(x.file, 1024, mirror) })),
    onProgress: (p) => { chk.progress = { ...p, total: chk.list.length }; sendChk(); },
    onResult: (id, r) => { const x = chk.list.find((y) => y.id === id); if (x) x.result = { verdict: r.verdict, bad: r.bad, notes: r.notes, people: r.people, shows: r.shows }; sendChk(); }
  });
  sendChk();
  chk.job.done.then((r) => { powerSaveBlocker.stop(awake); chk.job = null; chk.last = r; sendChk(); });
  return { ok: true };
});
ipcMain.handle('check:cancel', () => { if (chk.job) chk.job.cancel(); });
// Bring a video from anywhere (a Kling download, say) into Renders. The original stays where it is.
ipcMain.handle('video:add', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Add a video to Renders', defaultPath: app.getPath('downloads'), filters: [{ name: 'MP4 videos', extensions: ['mp4'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  const src = r.filePaths[0], dir = rendersDir();
  if (path.resolve(path.dirname(src)) === path.resolve(dir)) return { ok: true, name: path.basename(src), exports: listExports() };
  const stem = path.basename(src).replace(/\.mp4$/i, '');
  let name = `${stem}.mp4`;
  for (let n = 2; fs.existsSync(path.join(dir, name)); n++) name = `${stem}_v${n}.mp4`;
  const part = path.join(dir, `${name}.part`);
  try { await fs.promises.copyFile(src, part); fs.renameSync(part, path.join(dir, name)); return { ok: true, name, exports: listExports() }; }
  catch (e) { fs.rm(part, { force: true }, () => {}); return { ok: false, error: `Couldn't add the video: ${e.message}` }; }
});
// Closing Shotline stops FFmpeg and the graphics card first and clears their half-made files, then quits.
let leaving = false;
app.on('before-quit', (e) => {
  if (chk.job) chk.job.quit();
  if (leaving || (!up && !job && !updJob)) return;
  leaving = true; e.preventDefault();
  const ends = [];
  if (updJob) { updJob.cancel(); ends.push(updJob.done); }
  if (up) { up.job.cancel(); ends.push(up.job.done); }
  if (job) { const j = job; ends.push(new Promise((r) => { if (j.proc.exitCode !== null || j.proc.signalCode !== null) r(); else j.proc.once('close', r); }).then(() => fs.promises.rm(j.part, { force: true, maxRetries: 8, retryDelay: 100 }))); dropJob(); }
  Promise.race([Promise.allSettled(ends), new Promise((r) => setTimeout(r, 8000))]).then(() => app.quit());
});

// ---------- Smoke test (npm run smoke) ----------
ipcMain.handle('smoke:capture', async (_e, name) => {
  const img = await win.webContents.capturePage();
  const out = path.join(ROOT, 'smoke-output', `${name}.png`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, img.toPNG());
  return out;
});
ipcMain.handle('smoke:clickFull', () => { // full screen only opens for a real click, so the test clicks as a person would
  if (!SMOKE) return;
  win.setIgnoreMouseEvents(true); // the invisible test window must not catch the user's own clicks
  return win.webContents.executeJavaScript(`document.querySelector('.transport [data-a="full"]').click()`, true);
});
ipcMain.handle('smoke:writePng', (_e, { name, dataUrl }) => {
  const out = path.join(ROOT, 'smoke-output', `${name}.png`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(dataUrl.split(',')[1], 'base64'));
  return out;
});
ipcMain.handle('smoke:fakeRender', () => {
  // Pretend another Shotline process just finished a render into this project.
  const name = `${filmSlug()}_v90.mp4`;
  // A different shape from the film, so the test sees whether the preview follows the video.
  require('child_process').execFileSync(ffmpegPath(), ['-v', 'error', '-y', '-i', path.join(ROOT, 'smoke-output', 'smoke.mp4'), '-vf', 'crop=trunc(ih*16/9/2)*2:ih', path.join(rendersDir(), name)]);
  return name;
});
ipcMain.handle('smoke:check', async (_e, replies) => { // a stand-in AI with set answers, so the test needs no 18 GB download
  if (!SMOKE) return;
  const srv = require('http').createServer((q, r) => { q.resume(); q.on('end', () => {
    const body = q.url === '/api/tags' ? { models: [{ name: 'qwen3.8:27b' }] } : q.url === '/api/chat' ? { message: { content: replies.shift() } } : q.url === '/api/ps' ? { models: [{ name: 'someone-chatting' }] } : { version: 'test' };
    setTimeout(() => { r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(body)); }, q.url === '/api/chat' ? 250 : 0);
  }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  srv.unref(); process.env.SHOTLINE_TEST_AI = `http://127.0.0.1:${srv.address().port}`;
  const dir = path.join(ROOT, 'smoke-output', 'check'); fs.mkdirSync(dir, { recursive: true });
  const files = ['red', 'green', 'blue'].map((c) => path.join(dir, `a rather long picture name, shot ${c}.png`));
  files.forEach((f, i) => require('child_process').execFileSync(ffmpegPath(), ['-v', 'error', '-y', '-f', 'lavfi', '-i', `testsrc=s=640x360:n=1,hue=h=${i * 90}`, '-frames:v', '1', f]));
  await addPictures(files);
});
ipcMain.handle('smoke:update', async (_e, after) => { // a pretend GitHub with a newer version, so the test downloads nothing real
  if (!SMOKE) return null;
  if (after) { const left = { installer: fs.existsSync(path.join(updDir(), update.fileFor(app.getVersion()) || 'none')), skip: settings.skipUpdate }; settings.skipUpdate = null; return left; }
  if (['ready', 'found'].includes(upd.step)) Object.assign(upd, { step: 'idle', tried: false });
  const crypto = require('crypto'), data = crypto.randomBytes(4e6), name = update.fileFor('99.0.0') || 'none';
  const srv = require('http').createServer((q, s) => {
    const old = update.fileFor('0.0.9') || 'none';
    if (q.url === '/list') return s.end(JSON.stringify([{ tag_name: 'v0.0.9', assets: [{ name: old, size: data.length, digest: `sha256:${crypto.createHash('sha256').update(data).digest('hex')}`, browser_download_url: `${base}f/${old}` }] }]));
    if (q.url === '/latest') return s.end(JSON.stringify({ tag_name: 'v99.0.0', body: '## New in 99.0.0\n\n- **A test update.** Not a real one.\n', assets: [{ name, size: data.length, digest: `sha256:${crypto.createHash('sha256').update(data).digest('hex')}`, browser_download_url: `${base}f/${name}` }] }));
    let i = 0; const t = setInterval(() => { if (i >= data.length || s.destroyed) { clearInterval(t); s.end(); return; } s.write(data.subarray(i, i += 4e5)); }, 120);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/`;
  fs.rmSync(updDir(), { recursive: true, force: true });
  updFake = { url: `${base}latest`, list: `${base}list`, oldest: '0.0.1', files: `${base}f/` };
  fs.mkdirSync(updDir(), { recursive: true }); fs.writeFileSync(path.join(updDir(), update.fileFor(app.getVersion()) || 'none'), 'a pretend old installer');
});
ipcMain.handle('smoke:write', (_e, text) => { if (!SMOKE) return null; const was = fs.readFileSync(project.file, 'utf8'); if (text != null) fs.writeFileSync(project.file, text); return was; });
ipcMain.handle('smoke:notes', (_e, text) => { if (!SMOKE) return null; const f = library.notesFile(project.dir); if (text != null) fs.writeFileSync(f, text); try { return fs.readFileSync(f, 'utf8'); } catch { return null; } });
ipcMain.handle('smoke:touchScene', () => {
  // Simulate an AI edit: change the lens of shot 2 from outside the app.
  const text = project.text.replace(/lens: 50\b/, 'lens: 85');
  fs.writeFileSync(project.file, text);
  return true;
});
ipcMain.handle('render:done', (_e, res) => {
  process.stdout.write(JSON.stringify(res) + '\n');
  setTimeout(() => app.exit(res && res.ok ? 0 : 1), 200);
  return true;
});
ipcMain.handle('smoke:done', (_e, report) => {
  const out = path.join(ROOT, 'smoke-output', 'report.json');
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
  // Put the sample back the way it was.
  if (project.originalText) fs.writeFileSync(project.originalFile, project.originalText);
  setTimeout(() => app.quit(), 200);
  return true;
});

// ---------- Window ----------
// The size and place Shotline opens at: my-window.json in the Shotline folder (beside Renders) if there is one, or the usual size.
// It always fits on a screen that is there.
function openingBounds() {
  const usual = { width: 1440, height: 900 };
  let w = null;
  try { w = JSON.parse(fs.readFileSync(path.join(homeDir(), 'my-window.json'), 'utf8')); } catch { /* none: the usual size */ }
  if (HIDDEN || !w || ![w.x, w.y, w.width, w.height].every(Number.isFinite)) return usual;
  const area = screen.getDisplayMatching(w).workArea, fit = (n, min, max) => Math.round(Math.max(min, Math.min(n, max)));
  const width = fit(w.width, 1100, area.width), height = fit(w.height, 700, area.height);
  return { width, height, x: fit(w.x, area.x, area.x + area.width - width), y: fit(w.y, area.y, area.y + area.height - height) };
}
function createWindow() {
  win = new BrowserWindow({
    ...openingBounds(), minWidth: 1100, minHeight: 700, show: false,
    title: 'Shotline', backgroundColor: (settings.theme === 'dark' || (settings.theme !== 'light' && nativeTheme.shouldUseDarkColors)) ? '#0F1012' : '#F6F6F5',
    autoHideMenuBar: true,
    skipTaskbar: HIDDEN, focusable: !HIDDEN,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: !HIDDEN }
  });
  const q = SMOKE ? `?smoke=1${process.argv.includes('--bench') ? '&bench=1' : ''}`
    : RENDER ? `?render=1&width=${Number(argVal('width')) || 1920}&seconds=${Number(argVal('seconds')) || 0}&info=${argVal('info') === '0' ? 0 : 1}${STORYBOARD ? '&storyboard=1' : ''}` : ['dark', 'light'].includes(settings.theme) ? `?theme=${settings.theme}` : '';
  win.loadURL('app://shotline/src/renderer/index.html' + q);
  if (!HIDDEN) win.once('ready-to-show', () => win.show());
  else win.once('ready-to-show', () => { win.setOpacity(0); win.showInactive(); }); // invisible, but it still paints for screenshots
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.on('render-process-gone', dropJob);
}

// One Shotline window: opening it again (or with --project=<folder>) switches the open window to that project.
const PRIMARY = HIDDEN || app.requestSingleInstanceLock();
if (!PRIMARY) app.quit();
app.on('second-instance', (_e, argv) => {
  if (!win) return;
  const dir = argVal('project', argv);
  if (dir && job) dialog.showMessageBox(win, { type: 'info', message: 'An export is running.', detail: 'Wait for it to finish, or cancel it, then open the other film.' });
  else if (dir) openFilm(path.resolve(dir));
  if (win.isMinimized()) win.restore();
  win.focus();
});

app.whenReady().then(() => {
  if (!PRIMARY) return;
  protocol.handle('app', (req) => {
    const rel = decodeURIComponent(new URL(req.url).pathname);
    if (rel.startsWith('/__project/') && project.dir) { // model files (and their textures) from the open film's folder
      const base = path.resolve(project.dir), file = path.resolve(base, rel.slice('/__project/'.length));
      if (!file.startsWith(base + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return new Response('Not found', { status: 404 });
      return serveFile(file, req.headers.get('range'));
    }
    if (rel.startsWith('/__movement/')) {
      const file = path.join(movementsDir(), path.basename(rel));
      if (!/\.fbx$/i.test(file) || !fs.existsSync(file)) return new Response('Not found', { status: 404 });
      return serveFile(file, null);
    }
    if (rel.startsWith('/__picture/')) { // the small picture that stands for a video
      const x = videoNamed(path.basename(rel));
      if (!x) return new Response('Not found', { status: 404 });
      return library.pictureOf({ ffmpeg: ffmpegPath(), dir: rendersDir(), x, at: x.picture, duration: async () => (await sizeOf(x)).duration })
        .then((f) => (f ? serveFile(f, null, true) : new Response('No picture', { status: 404 }))).catch(() => new Response('No picture', { status: 404 }));
    }
    if (rel.startsWith('/__exports/')) {
      const name = path.basename(rel);
      const file = path.join(rendersDir(), name);
      if (!isServed(name) || !fs.existsSync(file)) return new Response('Not found', { status: 404 });
      return serveFile(file, req.headers.get('range'));
    }
    const full = path.normalize(path.join(ROOT, rel));
    if (!full.startsWith(ROOT + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(full).toString());
  });
  loadSettings();
  seedProjects();
  // The self-test works on its own fresh copy of the sample, never on your projects.
  if (SMOKE) { const dir = path.join(ROOT, 'smoke-output', 'project'); fs.rmSync(path.join(ROOT, 'smoke-output', 'report.json'), { force: true }); fs.rmSync(path.join(ROOT, 'smoke-output', 'renders'), { recursive: true, force: true }); fs.rmSync(path.join(dir, 'notes.yaml'), { force: true }); fs.mkdirSync(dir, { recursive: true }); fs.cpSync(path.join(ROOT, 'test', 'sample'), dir, { recursive: true }); process.argv.push(`--project=${dir}`); }
  const asked = argVal('project');
  const start = asked ? path.resolve(asked)
    : (!SMOKE && settings.lastProject && fs.existsSync(path.join(settings.lastProject, 'scene.yaml'))) ? settings.lastProject : sampleDir();
  if (!HIDDEN) {
    const dir = fs.existsSync(path.join(start, 'scene.yaml')) ? start : sampleDir();
    Object.assign(project, { dir, file: path.join(dir, 'scene.yaml'), loaded: false });
  }
  const opened = HIDDEN ? openProject(start) : { ok: true };
  if (RENDER && !opened.ok) { process.stdout.write(JSON.stringify({ ok: false, error: opened.error }) + '\n'); app.exit(1); return; }
  if (!opened.ok) openProject(sampleDir());
  if (RENDER) { // give up only when nothing has moved for 10 minutes; a long 4K film may need far more than that in all
    let seen = -1, since = Date.now();
    setInterval(() => {
      const now = job ? job.frames : -2;
      if (now !== seen) { seen = now; since = Date.now(); return; }
      if (Date.now() - since < 10 * 60000) return;
      process.stdout.write(JSON.stringify({ ok: false, error: 'Render stopped: nothing happened for 10 minutes.' }) + '\n'); app.exit(1);
    }, 5000);
  }
  if (SMOKE) {
    project.originalText = project.text; project.originalFile = project.file; // the test opens another film too: only its own copy is ever written back
    setTimeout(() => { console.error('Smoke test timed out'); if (project.originalText) fs.writeFileSync(project.originalFile, project.originalText); app.exit(1); }, 240000); // longer than it needs, for when the graphics card is busy
  }
  createWindow();
  if (PACKAGED && !HIDDEN) {
    setTimeout(() => lookForUpdate(true), 4000);
    setInterval(() => lookForUpdate(true), 4 * 3600000);
    if (process.platform === 'win32') setTimeout(() => { if (!updJob && !updPath) fs.rm(updDir(), { recursive: true, force: true }, () => {}); }, 60000); // the last update's installer
  }
});

app.on('window-all-closed', () => app.quit());
