// Shotline editor screen.
import { Stage, PRESETS, MOVES, setupRenderer, THREE } from './stage.js';
import { isNightNow, approxLocation, clock } from './sun.js';

const api = window.shotline;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SMOKE = new URLSearchParams(location.search).has('smoke');
const LENSES = [18, 24, 35, 50, 85, 135];
const LIGHT_LABEL = { 'golden-hour': 'Golden hour', day: 'Day', overcast: 'Overcast', 'blue-hour': 'Blue hour', night: 'Night' };
const MOVE_LABEL = { static: 'Static', 'push-in': 'Push in', 'pull-out': 'Pull out', 'crane-up': 'Crane up', 'crane-down': 'Crane down', 'orbit-left': 'Orbit left', 'orbit-right': 'Orbit right', 'pan-left': 'Pan left', 'pan-right': 'Pan right', 'truck-left': 'Truck left', 'truck-right': 'Truck right' };

const sv = (body, size = 15, extra = '') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${body}</svg>`;
const ICON = {
  full: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  cam: sv('<rect x="2.5" y="6" width="13" height="12" rx="2"/><path d="M15.5 10.5l6-3.5v10l-6-3.5z"/>', 15),
  camSm: sv('<rect x="2.5" y="6" width="13" height="12" rx="2"/><path d="M15.5 10.5l6-3.5v10l-6-3.5z"/>', 11),
  folder: sv('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  reveal: sv('<path d="M14 4h6v6M20 4l-8 8M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>'),
  sun: sv('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', 13),
  moon: sv('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>', 13),
  auto: sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 13),
  pin: sv('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
  grid: sv('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 5v14M15 5v14M3 10h18M3 14h18"/>'),
  prev: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 5L8 12l10 7zM5 5h2.5v14H5z"/></svg>',
  next: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5l10 7-10 7zM16.5 5H19v14h-2.5z"/></svg>',
  play: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>',
  pause: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  music: sv('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', 12),
  wave: sv('<path d="M3 12h3l3-7 4 14 3-7h5"/>', 12),
  film: sv('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>', 14)
};

const state = {
  scene: null, errors: [], warnings: [], history: [], exports: [], file: '', dir: '',
  sel: 0, t: 0, playing: false, tab: 'changes', guides: true,
  settings: { theme: 'auto', location: null }, themeOverride: null, mode: 'light', autoNote: '',
  changedAt: null, flashUntil: 0, freshId: null, pop: null, upd: { step: 'idle', news: [], size: 0, progress: 0 }, thumbs: [], projects: [],
  playing_render: null, viewing: null, video: null, // video: the open render's own scenes { name, shots, total, thumbs, sel, about }
  newRender: null, newRenderUntil: 0,
  exp: { active: false, frame: 0, total: 0, res: '1080p', status: 'Ready', error: null, preview: null, file: null },
  board: { active: false, status: '', error: null, file: null },
  up: { info: {}, sizes: {}, sizedFor: '', part: false, from: 0, to: 0, forName: null, running: null, last: null, sampling: false, error: null },
  check: { characters: [], list: [], running: null, last: null, who: new Set(), people: 0, error: null }
};
const shotInfoOn = () => state.settings.shotInfo !== false;

// ---------- 3D preview ----------
const canvas = $('view');
const renderer = setupRenderer(new THREE.WebGLRenderer({ canvas, antialias: true }), true);
renderer.setPixelRatio(Math.min(1.25, window.devicePixelRatio || 1)); // sharper costs speed: 1.75 drops playback to about 28 fps
const stage = new Stage();
const camera = new THREE.PerspectiveCamera(40, 2.39, 0.3, 9000);

const totalLength = () => (state.scene ? state.scene.shots.reduce((a, s) => a + s.length, 0) : 0);
const shotStart = (i) => state.scene.shots.slice(0, i).reduce((a, s) => a + s.length, 0);
const secs = (n) => Math.round(n * 100) / 100; // adding up lengths like 4.1 leaves tails such as 12.299999999999999
const aspect = () => (state.scene ? state.scene.aspect : 2.39);
const tc = (sec) => { const s = Math.floor(sec + 1e-6), fps = state.scene ? state.scene.fps : 24; return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}.${String(Math.min(fps - 1, Math.floor((sec - s) * fps))).padStart(2, '0')}`; };
const ago = (ms) => { if (!ms) return 'waiting'; const s = Math.round((Date.now() - ms) / 1000); if (s < 5) return 'just now'; if (s < 60) return `${s}s ago`; const m = Math.round(s / 60); if (m < 60) return `${m} min ago`; return `${Math.round(m / 60)} h ago`; };

// The big preview takes the shape of what it shows: the open video, or else the film.
const viewAspect = () => { const v = state.viewing && $('renderVideo'), p = state.viewing && $('checkPicture'); return v && v.videoWidth ? v.videoWidth / v.videoHeight : p && p.naturalWidth ? p.naturalWidth / p.naturalHeight : aspect(); };
function layoutViewport() {
  const wrap = $('viewportWrap'), cs = getComputedStyle(wrap);
  const aw = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const ah = wrap.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  if (aw <= 0 || ah <= 0) return;
  const shape = viewAspect();
  let w = aw, h = w / shape;
  if (h > ah) { h = ah; w = h * shape; }
  const vp = $('viewport');
  vp.style.width = `${Math.floor(w)}px`; vp.style.height = `${Math.floor(h)}px`;
  const k = Math.min(1, 1920 / w); // on a very large screen, draw at 1920 wide and stretch, so playback stays smooth
  renderer.setSize(Math.floor(w * k), Math.floor(h * k), false);
}
new ResizeObserver(layoutViewport).observe($('viewportWrap'));

// Full screen: only the picture (the film preview or an open video) on a black background. Esc or F leaves it.
const isFull = () => document.fullscreenElement === $('viewportWrap');
async function toggleFull() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (state.scene) { state.pop = null; renderPopover(); await $('viewportWrap').requestFullscreen(); }
  } catch (e) { console.warn(`Full screen didn't open: ${e.message}`); }
}
let restTimer = 0;
function wakeCursor() { // the mouse pointer and labels fade away when the mouse rests
  $('viewportWrap').classList.remove('resting'); clearTimeout(restTimer);
  if (isFull()) restTimer = setTimeout(() => $('viewportWrap').classList.add('resting'), 1800);
}
document.addEventListener('fullscreenchange', () => { layoutViewport(); wakeCursor(); if (document.activeElement) document.activeElement.blur(); });
$('viewportWrap').addEventListener('pointermove', wakeCursor);
$('viewportWrap').addEventListener('dblclick', (ev) => { if (!ev.target.closest('.render-view, .render-overlay')) toggleFull(); });
const FULL_BTN = () => `<button class="tbtn" data-a="full" title="Full screen (F)" aria-label="Full screen (F)">${ICON.full}</button>`;

// While playing, frames are drawn quickly; a paused frame gets the full finish, once (no need to redraw a still picture).
let shown = '';
function drawFrame() {
  if (!state.scene) return;
  const at = stage.pose(camera, state.t, aspect());
  const key = `${state.t}|${stage.version}|${canvas.width}x${canvas.height}`;
  if (state.playing) { stage.draw(renderer, camera, true); shown = ''; }
  else if (key !== shown) { stage.draw(renderer, camera); shown = key; }
  return at;
}

let lastNow = performance.now();
function tick(now) {
  const dt = Math.min(0.1, (now - lastNow) / 1000); lastNow = now;
  if (state.scene && !state.exp.active && !state.viewing) {
    if (state.playing) {
      state.t += dt;
      if (state.t >= totalLength()) { state.t = 0; state.playing = false; renderTransport(); }
    }
    const at = drawFrame();
    if (at && at.index !== state.sel) { state.sel = at.index; if (state.tab === 'shot') renderSide(); renderTimeline(); }
    updateTime();
  } else if (state.video) updateVideoTime();
  requestAnimationFrame(tick);
}

function updateTime() {
  const tcEl = $('tc'); if (tcEl) tcEl.textContent = tc(state.t);
  const sh = state.scene && state.scene.shots[state.sel];
  if (sh) $('shotChip').textContent = `Shot ${state.sel + 1} · ${sh.lens}mm · ${MOVE_LABEL[sh.move]}${sh.follow ? ` · follows ${sh.follow}` : ''}`;
  const ph = $('playhead'), thumb = document.querySelector(`.thumb[data-i="${state.sel}"]`);
  if (ph && thumb && sh) {
    const local = Math.max(0, Math.min(sh.length, state.t - shotStart(state.sel)));
    ph.style.left = `${thumb.parentElement.offsetLeft + (local / sh.length) * thumb.offsetWidth}px`;
  }
}

// ---------- The open video's own scenes ----------
// While a video is open the timeline belongs to it: its scenes, its pictures, its time. The film's shots come back when it closes.
const videoEl = () => (state.video ? $('renderVideo') : null);
const videoStart = (i) => state.video.shots.slice(0, i).reduce((a, s) => a + s.length, 0);
function videoSceneAt(t) { let a = 0; const l = state.video.shots; for (let i = 0; i < l.length; i++) { a += l[i].length; if (t < a - 0.02) return i; } return Math.max(0, l.length - 1); }
const videoThumbs = new Map(); // pictures already made, by video and date
async function openVideoScenes(x) {
  const v = state.video = { name: x.name, shots: [], total: 0, thumbs: [], sel: 0, about: null, loading: true };
  renderTimeline(); renderTransport();
  const r = await api.call('render:scenes', x.name).catch(() => null);
  if (state.video !== v) return; // another one was opened meanwhile
  v.loading = false; v.about = r && r.about;
  v.shots = (r && r.shots) || [];
  v.total = v.shots.reduce((a, s) => a + s.length, 0);
  const key = `${x.name}|${x.mtime}`;
  v.thumbs = videoThumbs.get(key) || [];
  renderTimeline(); renderTransport();
  if (!v.shots.length || v.thumbs.length === v.shots.length) return;
  const src = document.createElement('video'), can = document.createElement('canvas');
  src.muted = true; src.preload = 'auto'; src.src = renderUrl(x);
  const until = (ev) => new Promise((ok) => { src.addEventListener(ev, () => ok(true), { once: true }); setTimeout(() => ok(false), 4000); });
  if (src.readyState >= 1 || await until('loadedmetadata')) {
    can.width = 320; can.height = Math.max(2, Math.round(320 * src.videoHeight / src.videoWidth)) || 180;
    for (let i = 0; i < v.shots.length && state.video === v; i++) {
      const at = videoStart(i) + v.shots[i].length / 2;
      // "seeked" can fire while the old picture is still up, so wait for the frame that really belongs to this time.
      const right = new Promise((ok) => {
        let done = false;
        const end = (r) => { done = true; ok(r); };
        const check = (_n, m) => { if (done) return; if (Math.abs(m.mediaTime - at) < 0.06) end(true); else src.requestVideoFrameCallback(check); };
        src.requestVideoFrameCallback(check);
        // No notice came: once the jump has finished and had time to settle, the picture is right anyway.
        const t0 = performance.now(), poll = () => { if (done) return; const ms = performance.now() - t0; if (ms > 500 && !src.seeking && src.readyState >= 2) end(true); else if (ms > 5000) end(false); else setTimeout(poll, 100); };
        setTimeout(poll, 500);
      });
      src.currentTime = at;
      if (!await right) continue;
      can.getContext('2d').drawImage(src, 0, 0, can.width, can.height);
      v.thumbs[i] = can.toDataURL('image/jpeg', 0.8);
      const el = document.querySelector(`.thumb[data-a="scene"][data-i="${i}"]`);
      if (el) el.style.backgroundImage = `url(${v.thumbs[i]})`;
    }
    if (state.video === v && v.thumbs.filter(Boolean).length === v.shots.length) videoThumbs.set(key, v.thumbs);
  }
  src.removeAttribute('src'); src.load();
}
function seekVideo(t) {
  const vid = videoEl(); if (!vid) return;
  vid.currentTime = Math.max(0, Math.min((vid.duration || state.video.total) - 0.05, t));
  updateVideoTime();
}
function goToScene(i) { const v = state.video; if (v && v.shots.length) seekVideo(videoStart(Math.max(0, Math.min(v.shots.length - 1, i))) + 0.03); }
function toggleVideo() { const vid = videoEl(); if (!vid) return; if (vid.paused) vid.play().catch(() => {}); else vid.pause(); }
function updateVideoTime() {
  const v = state.video, vid = videoEl(); if (!v || !vid) return;
  const t = vid.currentTime, el = $('tc'); if (el) el.textContent = tc(t);
  if (!v.shots.length) return;
  const i = videoSceneAt(t);
  if (i !== v.sel) { v.sel = i; document.querySelectorAll('.thumb[data-a="scene"]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === i))); }
  const ph = $('playhead'), th = document.querySelector(`.thumb[data-i="${i}"]`);
  if (ph && th) ph.style.left = `${th.parentElement.offsetLeft + Math.max(0, Math.min(1, (t - videoStart(i)) / v.shots[i].length)) * th.offsetWidth}px`;
}

// ---------- Shot thumbnails ----------
let thumbRenderer = null, thumbTimer = null;
function scheduleThumbs() { clearTimeout(thumbTimer); thumbTimer = setTimeout(makeThumbs, 250); }
async function makeThumbs() {
  if (!state.scene) return;
  // Never draw thumbnails while an export is reading frames back from the graphics card: it can corrupt them.
  if (state.exp.active || new URLSearchParams(location.search).has('render')) { if (state.exp.active) scheduleThumbs(); return; }
  const built = state.scene;
  await stage.ready; // models still loading would be missing from the pictures
  if (state.scene !== built) return;
  const w = 320, h = Math.round(320 / aspect());
  if (!thumbRenderer) { thumbRenderer = setupRenderer(new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })); thumbRenderer.setPixelRatio(1); thumbRenderer.shadowMap.enabled = false; }
  thumbRenderer.setSize(w, h, false);
  const cam = new THREE.PerspectiveCamera();
  state.thumbs = state.scene.shots.map((s, i) => {
    stage.pose(cam, shotStart(i) + s.length / 2, aspect());
    stage.draw(thumbRenderer, cam);
    return thumbRenderer.domElement.toDataURL('image/jpeg', 0.8);
  });
  renderTimeline();
}

// ---------- Theme ----------
function applyTheme() {
  const loc = state.settings.location || approxLocation();
  const { night, sun } = isNightNow(loc);
  const choice = state.themeOverride || state.settings.theme || 'auto';
  state.mode = choice === 'auto' ? (night ? 'dark' : 'light') : choice;
  document.documentElement.dataset.theme = state.mode;
  state.sun = sun; state.locApprox = !state.settings.location;
  state.autoNote = choice !== 'auto' ? '' : sun.polar === 'night' ? 'Polar night · dark all day'
    : sun.polar === 'day' ? 'Midnight sun · light all day'
    : (night ? `Light at sunrise · ${clock(sun.rise)}` : `Dark at sunset · ${clock(sun.set)}`) + (state.locApprox ? ' (approx.)' : '');
}

// ---------- Rendering the panels ----------
// What the big preview is showing: a video, storyboard or picture that was clicked, or null for the film itself.
function viewed() {
  if (!state.viewing) return null;
  if (state.viewing.startsWith('check:')) { const p = state.check.list.find((x) => `check:${x.id}` === state.viewing); return p ? { name: p.name, kind: 'Picture' } : null; }
  const x = state.exports.find((e) => e.name === state.viewing);
  return { name: state.viewing, kind: x && x.kind === 'storyboard' ? 'Storyboard' : 'Video', at: x && x.mtime };
}
const updNew = () => ['found', 'downloading', 'ready', 'installing'].includes(state.upd.step);
function updateBox() {
  const u = state.upd, err = u.error ? `<div class="notice err" role="alert">${esc(u.error)}</div>` : '', page = '<button class="credit" data-a="releases">See it on GitHub</button>';
  const own = u.source ? '<span class="muted" style="line-height:1.5">This copy runs straight from Shotline\'s own folder, so it is updated there and not by an installer.</span>' : '';
  const news = updNew() && u.news.length ? `<b style="font-size:12.5px">What's new</b><ul class="upd-news">${u.news.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : '';
  const how = u.platform === 'win32' ? 'Shotline closes, updates and opens again. Your films and videos stay as they are.'
    : u.platform === 'darwin' ? 'Shotline closes and the new one opens in a window. Drag it onto Applications and choose Replace. Your films stay as they are.'
      : 'Shotline closes and shows you the new file. Open that one from now on. Your films stay as they are.';
  if (u.step === 'looking') return '<span class="muted" role="status">Looking on GitHub…</span>';
  if (u.step === 'downloading') return `<span role="status">Downloading Shotline ${esc(u.version)}</span><div class="bar"><div id="updBar" style="width:${Math.round(u.progress * 100)}%"></div></div>
    <span class="muted mono" id="updText">${updText()}</span><button class="btn" data-a="upd-cancel" style="justify-content:center">Cancel</button>`;
  if (u.step === 'ready' || u.step === 'installing') return `<span role="status">Shotline ${esc(u.version)} is downloaded and checked.</span>${err}<span class="muted" style="line-height:1.5">${how}</span>
    <button class="btn primary" data-a="upd-install" style="justify-content:center" ${u.step === 'installing' ? 'disabled' : ''}>${u.step === 'installing' ? 'Starting…' : u.platform === 'win32' ? 'Update and reopen' : 'Close and update'}</button>`;
  if (u.step === 'found') return `<span role="status">Shotline ${esc(u.version)} is out. You have ${esc(state.version)}.</span>${err}${news}${own}
    ${own ? '' : u.size ? `<button class="btn primary" data-a="upd-get" style="justify-content:center">Download update · ${Math.round(u.size / 1048576)} MB</button>` : '<span class="muted" style="line-height:1.5">The file for your computer isn\'t ready yet. Try again a little later.</span>'}${page}`;
  return `<span role="status">${u.step === 'newest' ? `You have the newest Shotline, ${esc(state.version)}.` : `You have Shotline ${esc(state.version)}.`}</span>${err}
    <button class="btn" data-a="upd-look" style="justify-content:center">Look for updates</button>${page}`;
}
const updText = () => `${Math.round(state.upd.progress * 100)}% of ${Math.round(state.upd.size / 1048576)} MB`;
function receiveUpdate(u) {
  const was = state.upd.step; state.upd = u;
  if (u.step === 'downloading' && was === 'downloading' && $('updBar')) { $('updBar').style.width = `${Math.round(u.progress * 100)}%`; $('updText').textContent = updText(); return; } // leaves Cancel clickable
  renderHeader(); if (state.pop === 'update') renderPopover();
}
function renderHeader() {
  const seen = viewed(), film = state.scene ? state.scene.film : 'Shotline';
  const sc = state.scene, flash = Date.now() < state.flashUntil, bad = state.errors.length > 0;
  const choice = state.settings.theme || 'auto';
  const expLabel = state.exp.active ? `Exporting ${Math.round(state.exp.frame / Math.max(1, state.exp.total) * 100)}%` : 'Export';
  $('header').innerHTML = `
    <div class="logo" aria-hidden="true">${ICON.cam}</div>
    <button class="title-btn" data-a="pop" data-v="projects" aria-expanded="${state.pop === 'projects'}" title="${esc(seen ? `${seen.name}. Click to switch film` : 'Switch film')}"><span class="title-name">${esc(seen ? seen.name.replace(/\.\w{2,4}$/, '') : film)}</span><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
    <div class="live ${flash ? 'flash' : ''} ${bad ? 'bad' : ''}" role="status" title="${esc(state.file)}">
      <span class="dot" aria-hidden="true"></span><span>${bad ? 'Error' : seen ? seen.kind : 'Live'}</span>
      <span class="muted">${bad ? 'scene.yaml · fix needed' : seen ? (seen.at ? `saved ${ago(seen.at)}` : 'from Check') : `scene.yaml · updated ${ago(state.changedAt)}`}</span>
    </div>
    <button class="btn icon" data-a="open" title="Open another project folder" aria-label="Open another project folder">${ICON.folder}</button>
    <button class="btn icon" data-a="reveal" title="Show this project's folder" aria-label="Show this project's folder">${ICON.reveal}</button>
    <div class="spacer"></div>
    ${state.version ? `${updNew() ? `<button class="btn small" id="verBtn" data-a="pop" data-v="update" aria-expanded="${state.pop === 'update'}" title="Shotline ${esc(state.upd.version)} is out. You have ${esc(state.version)}">Update to v${esc(state.upd.version)}</button>` : `<button class="credit mono" id="verBtn" data-a="pop" data-v="update" aria-expanded="${state.pop === 'update'}" title="Shotline ${esc(state.version)}. Click to look for an update">v${esc(state.version)}</button>`}` : ''}
    ${state.autoNote ? `<span class="muted" style="font-size:11.5px">${esc(state.autoNote)}</span>` : ''}
    <div class="seg" role="group" aria-label="Appearance">
      ${[['light', 'Light', ICON.sun], ['dark', 'Dark', ICON.moon], ['auto', 'Auto', ICON.auto]].map(([v, l, i]) =>
        `<button data-a="theme" data-v="${v}" aria-pressed="${choice === v}">${i}${l}</button>`).join('')}
    </div>
    <button class="btn icon" data-a="pop" data-v="location" title="Location for Auto theme" aria-label="Location for Auto theme">${ICON.pin}</button>
    <button class="btn primary" data-a="pop" data-v="export" id="exportBtn" aria-expanded="${state.pop === 'export'}">${expLabel}</button>`;
}

function renderSide() {
  const tabs = `<div class="seg wide" role="tablist" aria-label="Side panel">
    <button role="tab" data-a="tab" data-v="changes" aria-selected="${state.tab === 'changes'}">Changes</button>
    <button role="tab" data-a="tab" data-v="shot" aria-selected="${state.tab === 'shot'}">Shot</button>
    <button role="tab" data-a="tab" data-v="renders" aria-selected="${state.tab === 'renders'}">Renders${Date.now() < state.newRenderUntil ? '<span class="new-dot" aria-label="new"></span>' : state.exports.length ? ` <span class="muted">${state.exports.length}</span>` : ''}</button>
    <button role="tab" data-a="tab" data-v="check" aria-selected="${state.tab === 'check'}">Check</button></div>`;
  let body = '';
  if (state.tab === 'changes') {
    const fresh = Date.now() < state.flashUntil ? state.freshId : null;
    body = `<p class="hint">Chat with Claude Code or Codex in their own window and ask them to edit <b>scene.yaml</b>. Each saved change shows up here and in the preview.</p>` +
      (state.history.length ? state.history.map((h) => `
        <div class="change ${h.id === fresh ? 'fresh' : ''}">
          <div class="change-head"><b>${esc(h.source)}</b><span class="muted">${ago(h.time)}</span><span class="spacer"></span>
            ${h.canUndo ? (h.newer ? `<button class="btn small" data-a="undo" data-id="${h.id}" title="Puts scene.yaml back to how it was before this change. The ${h.newer} newer change${h.newer > 1 ? 's' : ''} above will be undone too.">Undo back to here</button>`
              : `<button class="btn small" data-a="undo" data-id="${h.id}">Undo</button>`) : ''}</div>
          <ul>${h.changes.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
        </div>`).join('')
        : `<div class="empty">No changes yet.<br>Try asking your AI: “In scene.yaml, make shot 2 a slow orbit at 85mm.”</div>`);
  } else if (state.tab === 'renders') {
    const list = state.exports;
    loadSizes();
    const cur = list.find((x) => x.name === state.playing_render) || list[0];
    const board = cur && cur.kind === 'storyboard';
    body = !list.length
      ? `<div class="empty">No renders yet.<br>Click <b>Export</b>, or ask your AI to render the film or make a storyboard. Each one appears here.</div><button class="btn" data-a="add-video">Add a video…</button>`
      : `<div class="player">
          <div class="player-meta"><b class="mono">${esc(cur.name)}</b><span class="muted">${board ? 'Storyboard · ' : ''}${ago(cur.mtime)} · ${(cur.size / 1e6).toFixed(1)} MB</span></div>
          <div style="display:flex;gap:6px">
            <button class="btn small" data-a="open-file" data-f="${esc(cur.file)}">${board ? 'Open PDF' : 'Open in video player'}</button>
            <button class="btn small" data-a="reveal-file" data-f="${esc(cur.file)}">Show in folder</button></div>
        </div>
        ${board ? '' : upscaleCard(cur)}
        <div class="section" style="display:flex;align-items:center">All renders<span class="spacer"></span><button class="btn small" data-a="add-video" title="Copy a video from your computer into Renders">Add a video…</button></div>
        ${list.map((x) => `<button class="render-row ${x.name === cur.name ? 'on' : ''} ${x.name === state.viewing ? 'viewing' : ''} ${x.name === state.newRender && Date.now() < state.newRenderUntil ? 'fresh' : ''}" data-a="play-render" data-v="${esc(x.name)}" aria-pressed="${x.name === cur.name}">
          ${x.kind === 'storyboard' ? ICON.grid : ICON.film}<span class="name mono" title="${esc(x.name)}">${esc(x.name)}</span>${state.up.sizes[x.name] ? `<span class="tag">${state.up.sizes[x.name]}</span>` : ''}<span class="muted">${ago(x.mtime)}</span></button>`).join('')}`;
  } else if (state.tab === 'check') {
    body = checkPanel();
  } else if (state.scene) {
    const i = state.sel, s = state.scene.shots[i];
    const pills = (list, key, cur, label = (v) => v) => list.map((v) =>
      `<button class="pill" data-a="set" data-k="${key}" data-v="${esc(v)}" aria-pressed="${String(cur) === String(v)}">${esc(label(v))}</button>`).join('');
    body = `
      <div><div class="muted" style="font-size:12px">Shot ${i + 1} of ${state.scene.shots.length}</div><div style="font-size:14px;font-weight:600">${esc(s.name)}</div></div>
      <div class="section">Camera</div>
      <div class="field"><span class="label">Lens (mm)</span><div class="grid six">${pills(LENSES, 'lens', s.lens)}</div>
        ${LENSES.includes(s.lens) ? '' : `<span class="muted" style="font-size:11.5px">Currently ${s.lens}mm</span>`}</div>
      <div class="field"><span class="label">Move</span><div class="grid three">${pills(MOVES, 'move', s.move, (v) => MOVE_LABEL[v])}</div></div>
      <div class="field-row"><span class="label">Move strength</span><div class="stepper">
        <button data-a="step" data-k="amount" data-v="-0.25" aria-label="Weaker move">−</button><span class="mono">${s.amount}×</span>
        <button data-a="step" data-k="amount" data-v="0.25" aria-label="Stronger move">+</button></div></div>
      <div class="field-row"><span class="label">Length</span><div class="stepper">
        <button data-a="step" data-k="length" data-v="-0.5" aria-label="Shorter">−</button><span class="mono">${s.length}s</span>
        <button data-a="step" data-k="length" data-v="0.5" aria-label="Longer">+</button></div></div>
      <button class="btn" data-a="delete-shot" data-i="${i}" ${state.scene.shots.length > 1 ? '' : 'disabled title="A film needs at least one shot"'}>Delete this shot</button>
      <div class="coords mono">camera ${esc(JSON.stringify(s.camera))}<br>aim ${esc(JSON.stringify(s.target))}${s.follow ? `<br>follows ${esc(s.follow)}` : ''}</div>
      <div class="section">Look</div>
      <div class="field"><span class="label">Lighting</span><div class="grid three">
        <button class="pill" data-a="light" data-v="" aria-pressed="${!s.lighting}" title="Use the film's lighting">Film default</button>
        ${Object.keys(PRESETS).map((v) => `<button class="pill" data-a="light" data-v="${v}" aria-pressed="${s.lighting === v}">${LIGHT_LABEL[v]}</button>`).join('')}
      </div></div>
      <div class="section">Make it real</div>
      <div class="card"><div style="display:flex;align-items:center;gap:8px"><b>Enhance with Kling</b><span class="tag">Next version</span></div>
        <span class="muted" style="font-size:12px;line-height:1.5">Will send this shot's preview clip to Kling as a guide and bring back a realistic version. Needs a Kling account and API key.</span>
        <button class="btn primary" disabled>Enhance shot ${i + 1}</button></div>`;
  }
  $('side').innerHTML = tabs + `<div class="side-body">${body}</div>`;
}

// ---------- Make it 1080p ----------
const mins = (s) => (s < 55 ? `${Math.max(5, Math.ceil(s / 5) * 5)} seconds` : s < 90 ? '1 minute' : `${Math.round(s / 60)} minutes`);
function upscaleCard(x) {
  const u = state.up, i = u.info[x.name], r = u.running;
  if (u.forName !== x.name) { u.forName = x.name; u.part = false; u.from = 0; u.to = 0; u.error = null; }
  if (!i) { loadUpInfo(x.name); return ''; }
  const head = '<div style="display:flex;align-items:center;gap:8px"><b>Make it 1080p</b><span class="tag">Free</span></div>';
  if (r) return `<div class="card">${head}<div id="upRun">${upRunning(r)}</div><button class="btn" data-a="up-cancel">Cancel</button></div>`;
  if (i.error) return '';
  const last = u.last && (u.last.name === x.name || u.last.from === x.name) ? u.last : null;
  const ended = last && last.ok ? `<div class="notice ok">${last.name === x.name ? 'Done' : 'Saved a 1080p copy'} in ${mins(last.seconds)}.${last.note ? ` ${esc(last.note)}` : ''}</div>`
    : last && last.error ? `<div class="notice err" role="alert">${esc(last.error)}</div>` : '';
  if (i.big) return `<div class="card">${head}${ended}<span style="font-size:12.5px;line-height:1.5">This one is already full size (${i.w}×${i.h}). Pick a video marked <b>480p</b> or <b>720p</b> in the list below, or add one.</span>
    <button class="btn" data-a="add-video">Add a video…</button></div>`;
  if (!i.tool) return `<div class="card">${head}<span class="muted" style="font-size:12px;line-height:1.5">This uses Real-ESRGAN, a free program. Download it, unzip it, then show Shotline the folder.</span>
    ${u.error ? `<div class="notice err" role="alert">${esc(u.error)}</div>` : ''}
    <div style="display:flex;gap:6px"><button class="btn small" data-a="up-get">Get it</button><button class="btn small" data-a="up-folder">Choose its folder…</button></div></div>`;
  const span = u.part ? Math.max(0, u.to - u.from) : i.duration;
  return `<div class="card">${head}
    <span class="muted" style="font-size:12px;line-height:1.5">Sharpens ${i.w}×${i.h} to ${i.width}×${i.height} on this computer. It can't fix faces or hands that are already wrong.</span>
    <div class="seg wide" role="group" aria-label="How much of the video">
      <button data-a="up-part" data-v="" aria-pressed="${!u.part}">Whole video</button><button data-a="up-part" data-v="1" aria-pressed="${u.part}">Just a part</button></div>
    ${u.part ? `<div style="display:flex;align-items:end;gap:6px">
      ${[['from', 'From'], ['to', 'To']].map(([k, l]) => `<label style="display:flex;flex-direction:column;gap:3px;font-size:12px;width:66px">${l} (sec)<input class="num" id="up-${k}" type="number" min="0" max="${i.duration.toFixed(2)}" step="0.5" value="${u[k]}"></label>`).join('')}
      <button class="btn small" data-a="up-scene" title="Use the scene the video is on now">This scene</button></div>` : ''}
    ${i.battery ? '<div class="notice warn">Plug in the charger first. On battery this takes several times longer.</div>' : ''}
    ${ended}${u.error ? `<div class="notice err" role="alert">${esc(u.error)}</div>` : ''}
    <button class="btn primary" data-a="up-start">Make it 1080p</button>
    <button class="btn" data-a="up-sample" ${u.sampling ? 'disabled' : ''}>${u.sampling ? 'Making one picture…' : 'Compare one picture first'}</button>
    <span class="muted" id="upGuess" style="font-size:11.5px">${upGuess(i, span)}</span>
    <button class="credit" data-a="up-credit" title="Open the Real-ESRGAN page">Sharpening by Real-ESRGAN · Xintao Wang and contributors</button></div>`;
}
const upGuess = (i, span) => (i.pace && !i.battery && span > 0 ? `Takes about ${mins(i.pace * span * (i.fps || 24))}. Saved as a new video; this one isn't changed.` : "Saved as a new video; this one isn't changed.");
function upRunning(r) {
  const pct = Math.floor(r.pct || 0);
  return `<div style="display:flex;justify-content:space-between;font-size:12px"><span>${esc(r.stage)}</span><b class="mono">${pct}%</b></div>
    <div class="bar" role="progressbar" aria-label="Make it 1080p" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><div style="width:${pct}%"></div></div>
    <span class="muted" style="font-size:11.5px">${r.left != null ? `About ${mins(r.left)} left` : r.stage === 'Sharpening' ? 'Working out the time…' : ''}${r.card ? `${r.left != null || r.stage === 'Sharpening' ? ' · ' : ''}${esc(r.card.replace(/ with Max-Q Design|NVIDIA GeForce |\(R\)/g, ''))}` : ''}</span>
    <span class="muted mono" style="font-size:11.5px;overflow:hidden;text-overflow:ellipsis">${esc(r.name)}</span>
    ${r.battery ? '<div class="notice warn">On battery this is several times slower. Plug in the charger.</div>' : ''}
    ${r.note ? `<div class="notice warn">${esc(r.note)}</div>` : ''}`;
}
async function loadSizes() { // only asks again when the list of videos changes
  const u = state.up, key = state.exports.map((x) => `${x.name}|${x.mtime}`).join();
  if (u.sizedFor === key) return;
  u.sizedFor = key;
  const s = await api.call('upscale:sizes').catch(() => null);
  if (s && u.sizedFor === key) { u.sizes = s; if (state.tab === 'renders' && !(document.activeElement && document.activeElement.closest('.num'))) renderSide(); }
}
async function loadUpInfo(name) {
  const u = state.up;
  if (u.loading === name) return;
  u.loading = name;
  const i = await api.call('upscale:info', name).catch(() => null);
  if (u.loading === name) u.loading = null;
  u.info[name] = i || { error: 'gone' };
  if (state.tab === 'renders') renderSide();
}
function receiveUpscale(d) {
  const u = state.up, was = !!u.running;
  u.running = d.running; u.last = d.last;
  if (d.running && was && $('upRun')) { $('upRun').innerHTML = upRunning(d.running); return; }
  if (!d.running) u.info = {}; // charger, speed and program may have changed
  if (state.tab === 'renders') renderSide();
}
api.onUpscale(receiveUpscale);
async function startUpscale() {
  const u = state.up, i = u.info[u.forName]; if (!i || u.running) return;
  u.error = null;
  if (u.part && !(u.from >= 0 && u.to > u.from && u.from < i.duration)) { u.error = 'The end has to come after the start.'; return renderSide(); }
  const r = await api.call('upscale:start', { name: u.forName, ...(u.part ? { from: u.from, to: Math.min(u.to, i.duration) } : {}) }).catch((e) => ({ ok: false, error: `Couldn't start: ${e.message}` }));
  if (!r.ok) u.error = r.error; else u.running = u.running || { name: u.forName, stage: 'Getting ready', pct: 0 };
  renderSide();
}
async function sampleUpscale() {
  const u = state.up, name = u.forName;
  if (state.viewing !== name) showInViewport(name, false);
  const vid = $('renderVideo'); if (vid) vid.pause();
  u.sampling = true; u.error = null; renderSide();
  const r = await api.call('upscale:sample', { name, at: vid ? vid.currentTime : 0 }).catch((e) => ({ ok: false, error: e.message }));
  u.sampling = false;
  if (!r.ok) u.error = r.error;
  else if (state.viewing === name) {
    const el = $('renderView'), old = el.querySelector('.rv-compare'); if (old) old.remove();
    el.insertAdjacentHTML('beforeend', `<div class="rv-compare" style="--cut:50%"><img alt="Before" src="${r.before}"><img class="after" alt="After" src="${r.after}"><i></i>
      <span class="l">Before</span><span class="r">After</span>
      <input type="range" min="0" max="100" value="50" aria-label="Slide between before and after"><button class="rv-back" data-a="up-close">Close comparison</button></div>`);
  }
  renderSide();
}
document.addEventListener('input', (ev) => {
  if (ev.target.closest('.rv-compare')) ev.target.parentElement.style.setProperty('--cut', `${ev.target.value}%`);
  const k = { 'up-from': 'from', 'up-to': 'to' }[ev.target.id];
  if (k) { const u = state.up, i = u.info[u.forName]; u[k] = parseFloat(ev.target.value) || 0; if (i && $('upGuess')) $('upGuess').textContent = upGuess(i, Math.max(0, u.to - u.from)); }
});
function useScene() { // the scene the video is on, as the part to sharpen
  const u = state.up, v = state.video, vid = videoEl(), i = u.info[u.forName];
  if (v && vid && v.name === u.forName && v.shots.length) { const n = videoSceneAt(vid.currentTime); u.from = Math.round(videoStart(n) * 100) / 100; u.to = Math.round((videoStart(n) + v.shots[n].length) * 100) / 100; }
  else { u.from = 0; u.to = Math.min(5, Math.floor(i.duration * 100) / 100); }
}

// ---------- Check my pictures ----------
const VERDICT = { good: 'Looks right', bad: 'Fix this', unsure: 'Look yourself' };
function checkPanel() {
  const c = state.check, r = c.running, n = c.list.length, off = r ? 'disabled' : '';
  const who = c.who;
  const seen = c.list.filter((x) => x.result), bad = seen.filter((x) => x.result.verdict === 'bad').length, unsure = seen.filter((x) => x.result.verdict === 'unsure').length;
  const sum = !r && c.last && c.last.ok && seen.length ? `<div class="notice ${bad ? 'err' : unsure ? 'warn' : 'ok'}" role="status">${bad ? `<b>${bad} of ${seen.length}</b> ${bad === 1 ? 'needs' : 'need'} fixing before you animate ${bad === 1 ? 'it' : 'them'}.` : unsure ? `No mistakes found. ${unsure} ${unsure === 1 ? 'needs' : 'need'} your eye.` : 'No mistakes found.'} It can miss things, so give each one a quick look too.</div>` : '';
  const err = c.error || (c.last && c.last.error);
  const help = c.last && c.last.missing ? `<button class="btn small" data-a="chk-help" data-v="${c.last.missing}">${c.last.missing === 'model' ? 'See Qwen 3.8' : 'Get Ollama'}</button>` : c.last && c.last.busy ? '<button class="btn small" data-a="chk-start" data-v="anyway">Check anyway</button>' : '';
  return `<div class="card"><div style="display:flex;align-items:center;gap:8px"><b>Check my pictures</b><span class="tag">Free</span></div>
      <span class="muted" style="font-size:12px;line-height:1.5">An AI on this computer looks at each picture for extra or missing body parts and people, before you pay to animate.</span>
      <div class="field"><span class="label">Is Menace or Mara in all of them?</span><div class="grid three">${c.characters.map((x) => `<button class="pill" data-a="chk-who" data-v="${x.id}" aria-pressed="${who.has(x.id)}" ${off}>${who.has(x.id) ? '✓ ' : ''}${esc(x.name)}</button>`).join('')}</div>
        <span class="muted" style="font-size:11.5px;line-height:1.45">${who.size ? `Also checks ${c.characters.filter((x) => who.has(x.id)).map((x) => ({ menace: "Menace's metal arm", mara: "Mara's right hand" }[x.id])).join(' and ')}.` : 'Tap a name to turn on their own rules. Leave both off for anyone else.'}</span></div>
      <div class="field-row"><span class="label">People in each</span><div class="stepper">
        <button data-a="chk-people" data-v="-1" aria-label="Fewer people" ${off}>−</button><span class="mono">${c.people || 'Any'}</span><button data-a="chk-people" data-v="1" aria-label="More people" ${off}>+</button></div></div>
      ${r ? `<div id="chkRun">${checkRunning(r)}</div><button class="btn" data-a="chk-cancel">Cancel</button>`
        : `<button class="btn ${n ? '' : 'primary'}" data-a="chk-choose">${n ? 'Add more pictures…' : 'Choose pictures…'}</button>
      ${n ? `<button class="btn primary" data-a="chk-start" >Check ${n === 1 ? 'this picture' : `these ${n} pictures`}</button>` : ''}`}
      ${err ? `<div class="notice err" role="alert">${esc(err)}</div>${help}` : ''}</div>
    ${sum}
    ${n ? `<div class="section" style="display:flex;align-items:center">Pictures<span class="spacer"></span>${r ? '' : '<button class="btn small" data-a="chk-clear">Clear list</button>'}</div>` : ''}
    ${c.list.map((x) => { const v = x.result; return `<button class="chk-row ${v ? v.verdict : ''} ${state.viewing === `check:${x.id}` ? 'on' : ''}" data-a="chk-view" data-v="${x.id}">
      <img alt="" src="${x.thumb}"><span class="chk-text"><span class="name mono" title="${esc(x.name)}">${esc(x.name)}</span>
      ${v ? `<b>${VERDICT[v.verdict]}</b>${v.shows ? `<span class="muted">${v.people} ${v.people === 1 ? 'person' : 'people'} · ${esc(v.shows)}</span>` : ''}${v.bad.concat(v.notes).map((t) => `<span>${esc(t)}</span>`).join('')}` : `<span class="muted">${r ? 'Waiting' : 'Not checked yet'}</span>`}</span></button>`; }).join('')}`;
}
function checkRunning(r) {
  const pct = Math.round(100 * r.done / Math.max(1, r.total));
  return `<div style="display:flex;justify-content:space-between;font-size:12px"><span>${esc(r.stage)} · ${Math.min(r.done + 1, r.total)} of ${r.total}</span><b class="mono">${pct}%</b></div>
    <div class="bar" role="progressbar" aria-label="Check my pictures" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><div style="width:${pct}%"></div></div>
    <span class="muted" style="font-size:11.5px">${r.left != null ? `About ${mins(r.left)} left` : 'The first picture takes longest.'}${r.model ? ` · ${esc(r.model.split(':')[0].replace(/^qwen/, 'Qwen '))}` : ''}</span>`;
}
function receiveCheck(d) {
  const c = state.check, box = $('side').querySelector('.side-body'), top = box ? box.scrollTop : 0;
  Object.assign(c, d); c.error = null;
  if (state.viewing && state.viewing.startsWith('check:') && !c.list.some((x) => `check:${x.id}` === state.viewing)) closeViewport();
  if (state.tab === 'check') { renderSide(); const b = $('side').querySelector('.side-body'); if (b) b.scrollTop = top; }
}
api.onCheck(receiveCheck);
api.call('check:get').then(receiveCheck).catch(() => {});
async function showPicture(id) {
  const x = state.check.list.find((y) => y.id === id), key = `check:${id}`;
  if (!x) return;
  const src = await api.call('check:picture', id);
  if (!src) { state.check.error = `${x.name} can't be opened. It may have been moved.`; return renderSide(); }
  closeViewport();
  state.viewing = key; state.playing = false; state.video = null; state.boardOf = null;
  $('renderView').innerHTML = `<img id="checkPicture" alt="${esc(x.name)}" src="${src}"><div class="rv-bar"><span class="rv-name mono">${esc(x.name)}</span><button class="rv-back" data-a="close-view">Back to live preview</button></div>`;
  $('renderView').hidden = false; $('viewChip').hidden = true;
  $('checkPicture').addEventListener('load', layoutViewport);
  renderHeader();
  renderTransport(); renderTimeline(); renderSide();
}

const renderUrl = (x) => `app://shotline/__exports/${encodeURIComponent(x.kind === 'storyboard' ? x.preview || '' : x.name)}?v=${Math.round(x.mtime)}`;
// A render opened from the Renders list plays (or a storyboard shows) in the big preview, over the live view.
function showInViewport(name, autoplay = true) {
  const x = state.exports.find((e) => e.name === name);
  if (!x) return closeViewport();
  state.viewing = name; state.playing = false;
  const board = x.kind === 'storyboard';
  const src = renderUrl(x);
  const el = $('renderView');
  el.innerHTML = (board ? (x.preview ? `<img alt="Storyboard ${esc(x.name)}" src="${src}">` : '<div class="empty" style="margin:auto;color:#fff">No picture for this storyboard.</div>')
      : `<video id="renderVideo" controls ${autoplay ? 'autoplay' : ''} preload="metadata" src="${src}"></video>`) +
    `<div class="rv-bar"><span class="rv-name mono">${esc(x.name)}</span><button class="rv-back" data-a="close-view">Back to live preview</button></div>`;
  el.hidden = false;
  const vid = $('renderVideo');
  if (vid) vid.addEventListener('error', () => {
    if (state.viewing !== name || el.querySelector('.rv-error')) return;
    el.insertAdjacentHTML('beforeend', '<div class="rv-error" role="alert">This video can\'t be played here. It may still be saving: wait a moment and click it again, or use “Open in video player”.</div>');
  });
  if (vid) vid.addEventListener('loadedmetadata', layoutViewport);
  layoutViewport();
  renderHeader();
  $('viewChip').hidden = true;
  if (vid) for (const e of ['play', 'pause', 'ended']) vid.addEventListener(e, () => { if (state.viewing === name) renderTransport(); });
  state.boardOf = null;
  if (board) {
    state.video = null; renderTransport(); renderTimeline();
    api.call('render:scenes', name).then((r) => { if (state.viewing === name && r && r.about && !r.about.current) { state.boardOf = r.about; renderTimeline(); } }).catch(() => {});
  }
  else openVideoScenes(x);
}
function closeViewport() {
  if (!state.viewing) return;
  const vid = $('renderVideo');
  if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); }
  state.viewing = null; state.video = null; state.boardOf = null;
  $('renderView').hidden = true; $('renderView').innerHTML = '';
  $('viewChip').hidden = false;
  layoutViewport();
  renderHeader();
  renderTransport(); renderTimeline();
  if (state.tab === 'renders' || state.tab === 'check') renderSide();
}

function renderNotices() {
  const errs = state.errors.map((e) => `<div class="notice err" role="alert"><b>scene.yaml can't be loaded:</b> ${esc(e)}${state.scene ? ' Showing the last version that worked.' : ''}</div>`);
  const warns = state.warnings.slice(0, 3).map((w) => `<div class="notice warn"><b>Check:</b> ${esc(w)}</div>`);
  $('notices').innerHTML = errs.concat(warns).join('');
}

function renderTransport() {
  const sc = state.scene;
  if (state.video) {
    const v = state.video, vid = videoEl(), on = vid && !vid.paused && !vid.ended;
    $('transport').innerHTML = `
    <div class="side-l"><button class="btn small" data-a="close-view">${ICON.prev} Back to ${esc(sc ? sc.film : 'the film')}</button></div>
    <button class="tbtn" data-a="v-prev" aria-label="Previous scene">${ICON.prev}</button>
    <button class="tbtn play" data-a="v-play" aria-label="${on ? 'Pause' : 'Play'} (Space)">${on ? ICON.pause : ICON.play}</button>
    <button class="tbtn" data-a="v-next" aria-label="Next scene">${ICON.next}</button>
    <span class="mono" id="tc" style="font-size:12px;margin-left:6px">${tc(vid ? vid.currentTime : 0)}</span>
    <span class="mono muted" style="font-size:12px">/ ${tc(v.total)}</span>
    <div class="side-r"><span class="muted" style="font-size:12px">${v.loading ? 'Finding the scenes…' : `${v.shots.length} scene${v.shots.length === 1 ? '' : 's'} · ${Math.round(v.total * 10) / 10}s`}</span>${FULL_BTN()}</div>`;
    return;
  }
  $('transport').innerHTML = `
    <div class="side-l">
      <button class="tbtn ${state.guides ? 'on' : ''}" data-a="guides" aria-pressed="${state.guides}" title="Framing guides" aria-label="Framing guides">${ICON.grid}</button>
      <span class="muted" style="font-size:12px">${sc ? `${sc.aspect}:1 · ${sc.fps} fps` : ''}</span>
    </div>
    <button class="tbtn" data-a="prev" aria-label="Previous shot">${ICON.prev}</button>
    <button class="tbtn play" data-a="play" aria-label="${state.playing ? 'Pause' : 'Play'} (Space)">${state.playing ? ICON.pause : ICON.play}</button>
    <button class="tbtn" data-a="next" aria-label="Next shot">${ICON.next}</button>
    <span class="mono" id="tc" style="font-size:12px;margin-left:6px">${tc(state.t)}</span>
    <span class="mono muted" style="font-size:12px">/ ${tc(totalLength())}</span>
    <div class="side-r"><span class="muted" style="font-size:12px">${sc ? `${sc.shots.length} shot${sc.shots.length === 1 ? '' : 's'} · ${secs(totalLength())}s` : ''}</span>${FULL_BTN()}</div>`;
  $('guides').hidden = !state.guides;
}

function renderVideoTimeline() {
  const v = state.video;
  if (!v.shots.length) {
    $('timeline').innerHTML = `<div class="tracks"><div class="empty timeline-note">${v.loading ? `Finding the scenes in ${esc(v.name)}…` : `Couldn't read the scenes in ${esc(v.name)}. The video still plays above.`}</div></div>`;
    return;
  }
  const total = v.total, step = total > 40 ? 10 : total > 12 ? 5 : 1, ticks = [];
  for (let k = 0; k <= total + 1e-6; k += step) ticks.push(`<span class="mono" style="left:${(k / total) * 100}%">${tc(k).slice(0, 5)}</span>`);
  $('timeline').innerHTML = `
    <div class="tracks" id="tracks">
      <div class="ruler" data-a="seek">${ticks.join('')}</div>
      <div class="row">${v.shots.map((s, i) => `<div style="flex:${s.length} 1 0">${s.length / total < 0.055 ? '' : `<span class="move-pill mono">${tc(videoStart(i)).slice(0, 5)}</span>`}</div>`).join('')}</div>
      <div class="row">${v.shots.map((s, i) => `<div class="thumb-wrap" style="flex:${s.length} 1 0">
        <button class="thumb" data-a="scene" data-i="${i}" aria-pressed="${i === v.sel}" title="${i + 1} · ${esc(s.name)}" aria-label="Scene ${i + 1}, ${esc(s.name)}, ${Math.round(s.length * 10) / 10} seconds"
          style="width:100%;${v.thumbs[i] ? `background-image:url(${v.thumbs[i]})` : ''}"><span${s.length / total < 0.055 ? ' class="tight"' : ''}>${/^Scene \d+$/.test(s.name) || s.length / total < 0.055 ? i + 1 : `${i + 1} · ${esc(s.name)}`}</span></button></div>`).join('')}</div>
      <div class="lane fill">Scenes in ${esc(v.name)} · click one to jump to it</div>
      <div class="playhead" id="playhead"></div>
    </div>`;
  updateVideoTime();
}

function renderTimeline() {
  if (state.video) return renderVideoTimeline();
  if (state.boardOf) { // a storyboard of another film: don't show this film's shots under it
    $('timeline').innerHTML = `<div class="tracks"><div class="empty timeline-note"><span>This storyboard belongs to <b>${esc(state.boardOf.film)}</b>.<br><button class="btn small" style="margin-top:10px" data-a="switch-project" data-f="${esc(state.boardOf.dir)}">Open ${esc(state.boardOf.film)}</button></span></div></div>`;
    return;
  }
  const sc = state.scene; if (!sc) { $('timeline').innerHTML = ''; return; }
  const total = totalLength(), step = total > 40 ? 10 : total > 12 ? 5 : 1;
  const ticks = []; for (let k = 0; k <= total + 1e-6; k += step) ticks.push(`<span class="mono" style="left:${(k / total) * 100}%">${tc(k).slice(0, 5)}</span>`);
  $('timeline').innerHTML = `
    <div class="tracks" id="tracks">
      <div class="ruler" data-a="seek">${ticks.join('')}</div>
      <div class="row">${sc.shots.map((s) => `<div style="flex:${s.length} 1 0"><span class="move-pill">${ICON.camSm}${esc(MOVE_LABEL[s.move])} · ${s.lens}mm</span></div>`).join('')}</div>
      <div class="row">${sc.shots.map((s, i) => `<div class="thumb-wrap" style="flex:${s.length} 1 0">
        <button class="thumb" data-a="shot" data-i="${i}" aria-pressed="${i === state.sel}" aria-label="Shot ${i + 1}, ${esc(s.name)}, ${s.length} seconds"
          style="width:100%;${state.thumbs[i] ? `background-image:url(${state.thumbs[i]})` : ''}"><span>${i + 1} · ${esc(s.name)}</span></button>
        ${sc.shots.length > 1 ? `<button class="thumb-del" data-a="delete-shot" data-i="${i}" aria-label="Delete shot ${i + 1}, ${esc(s.name)}" title="Delete shot">×</button>` : ''}</div>`).join('')}</div>
      <div class="lane fill">Voiceover · coming later</div>
      <div class="lane">${ICON.music} Music · coming later</div>
      <div class="lane">${ICON.wave} Sound effects · coming later</div>
      <div class="playhead" id="playhead"></div>
    </div>
    <button class="add-shot" data-a="add-shot" aria-label="Add a shot after the last one" title="Add shot">+</button>`;
  updateTime();
}

function renderPopover() {
  const pop = $('popover');
  if (!state.pop) { pop.hidden = true; return; }
  const btn = state.pop === 'export' ? $('exportBtn') : state.pop === 'update' ? $('verBtn') : document.querySelector('[data-v="location"]');
  if (btn) { const r = btn.getBoundingClientRect(); pop.style.top = `${r.bottom + 8}px`; pop.style.right = `${Math.max(8, window.innerWidth - r.right)}px`; }
  if (state.pop === 'projects') {
    const r = document.querySelector('.title-btn').getBoundingClientRect();
    pop.style.top = `${r.bottom + 8}px`; pop.style.right = 'auto'; pop.style.left = `${r.left}px`;
    pop.innerHTML = `<div class="pop-head">Films<button class="btn icon small" data-a="pop" data-v="" aria-label="Close">×</button></div>
      ${state.projects.map((p) => `<button class="render-row ${p.current ? 'on' : ''}" data-a="switch-project" data-f="${esc(p.dir)}" aria-pressed="${p.current}">${ICON.film}<span class="name">${esc(p.film)}</span>${p.current ? '<span class="muted">open</span>' : ''}</button>`).join('')}
      <button class="btn" data-a="open">Open another folder…</button>`;
    pop.hidden = false;
    return;
  }
  pop.style.left = 'auto';
  if (state.pop === 'update') {
    pop.innerHTML = `<div class="pop-head">Updates<button class="btn icon small" data-a="pop" data-v="" aria-label="Close">×</button></div>${updateBox()}`;
    pop.hidden = false; return;
  }
  if (state.pop === 'export') {
    const e = state.exp, sc = state.scene;
    const dims = (w) => (sc ? `${w}×${Math.round(w / sc.aspect / 2) * 2}` : '');
    const pct = e.total ? Math.round(e.frame / e.total * 100) : 0;
    const eta = e.active && e.frame > 4 ? Math.round(((performance.now() - e.started) / e.frame) * (e.total - e.frame) / 1000) : null;
    pop.innerHTML = `
      <div class="pop-head">Export MP4<button class="btn icon small" data-a="pop" data-v="" aria-label="Close">×</button></div>
      <div class="seg wide" role="group" aria-label="Resolution">
        ${[['1080p', 1920], ['4K', 3840]].map(([l, w]) => `<button data-a="res" data-v="${l}" aria-pressed="${e.res === l}" ${e.active ? 'disabled' : ''}>${l} <span class="muted">${dims(w)}</span></button>`).join('')}
      </div>
      <label class="check"><input type="checkbox" data-a="shot-info" ${shotInfoOn() ? 'checked' : ''} ${e.active ? 'disabled' : ''}>
        <span>Shot info on the video<span class="muted">Shot number and name, lens, move and timecode in the corners</span></span></label>
      ${e.active || e.file || e.error ? `
      <div style="display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;font-size:12px"><span>${esc(e.status)}</span><span class="mono muted">${e.total ? `frame ${e.frame} / ${e.total}` : ''}</span></div>
        <div class="bar"><div style="width:${pct}%"></div></div>
        <span class="muted" style="font-size:11.5px">${eta != null ? `About ${eta}s left` : ''}</span>
      </div>` : ''}
      ${e.active && e.preview ? `<img class="preview-img" src="${e.preview}" alt="Frame being rendered">` : ''}
      ${e.error ? `<div class="notice err">${esc(e.error)}</div>` : ''}
      ${e.active ? `<button class="btn" data-a="cancel-export">Cancel</button>`
        : `<button class="btn primary" data-a="start-export" ${state.scene ? '' : 'disabled'}>Render ${e.res} MP4 · ${secs(totalLength())}s</button>`}
      <div class="pop-sub">
        <span style="font-weight:600;font-size:13px">Storyboard sheet</span>
        <span class="hint" style="margin:0">A printable page with a picture of every shot, plus its timing, lens, move and weather. Saved as PDF and PNG.</span>
        ${state.board.error ? `<div class="notice err">${esc(state.board.error)}</div>` : state.board.status ? `<span class="muted" style="font-size:12px">${esc(state.board.status)}</span>` : ''}
        <button class="btn" data-a="make-board" ${!state.scene || state.board.active || e.active ? 'disabled' : ''}>${state.board.active ? 'Making storyboard…' : 'Make storyboard'}</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;padding-top:10px;border-top:1px solid var(--border-soft)">
        <span class="muted" style="font-size:12px">Saved in the Renders folder</span>
        ${state.exports.length ? state.exports.map((x) => `<div class="export-row">${x.kind === 'storyboard' ? ICON.grid : ICON.film}<span class="name mono" title="${esc(x.file)}">${esc(x.name)}</span>
          <span class="muted">${(x.size / 1e6).toFixed(1)} MB</span>
          <button class="btn small" data-a="open-file" data-f="${esc(x.file)}">${x.kind === 'storyboard' ? 'Open' : 'Play'}</button>
          <button class="btn small" data-a="reveal-file" data-f="${esc(x.file)}">Show</button></div>`).join('')
        : '<span class="muted" style="font-size:12px">None yet.</span>'}
      </div>`;
  } else {
    const loc = state.settings.location, sun = state.sun;
    pop.innerHTML = `
      <div class="pop-head">Auto theme<button class="btn icon small" data-a="pop" data-v="" aria-label="Close">×</button></div>
      <p class="hint" style="margin:0">Auto turns dark at sunset and light at sunrise where you are. ${loc ? '' : 'Right now it estimates your area from your time zone.'}</p>
      ${sun && !sun.polar ? `<div style="font-size:12.5px">Today: sunrise <b>${clock(sun.rise)}</b> · sunset <b>${clock(sun.set)}</b>${loc ? '' : ' <span class="muted">(approx.)</span>'}</div>` : ''}
      <div style="display:flex;gap:8px">
        <label style="flex:1;display:flex;flex-direction:column;gap:4px;font-size:12px">Latitude<input class="input mono" id="latIn" inputmode="decimal" placeholder="51.51" value="${loc ? loc.lat : ''}"></label>
        <label style="flex:1;display:flex;flex-direction:column;gap:4px;font-size:12px">Longitude<input class="input mono" id="lngIn" inputmode="decimal" placeholder="-0.13" value="${loc ? loc.lng : ''}"></label>
      </div>
      <span class="muted" style="font-size:11.5px">Tip: search your city plus “latitude longitude”. West and south are negative.</span>
      <div id="locErr"></div>
      <div style="display:flex;gap:8px"><button class="btn primary" data-a="save-loc">Save</button><button class="btn" data-a="clear-loc">Use time zone estimate</button></div>`;
  }
  pop.hidden = false;
}

function renderAll() { applyTheme(); renderHeader(); renderSide(); renderNotices(); renderTransport(); renderTimeline(); renderPopover(); }

// ---------- Actions ----------
// Opening another film reloads the page, which would stop an export or storyboard half-way.
function busy() {
  if (!state.exp.active && !state.board.active) return false;
  state.warnings = [`Wait for the ${state.exp.active ? 'export' : 'storyboard'} to finish (or cancel it) before opening another film.`];
  state.pop = null; renderPopover(); renderNotices();
  return true;
}
function showProblem(r) { if (r && r.ok === false && r.error) { state.warnings = [r.error]; renderNotices(); } return r; }
const patch = (k, value, label) => api.call('scene:patch', { path: ['shots', state.sel, k], value, label }).then(showProblem);
function selectShot(i) {
  if (!state.scene) return;
  closeViewport();
  state.sel = Math.max(0, Math.min(state.scene.shots.length - 1, i));
  state.t = shotStart(state.sel);
  renderSide(); renderTimeline();
}
// Removes a shot from scene.yaml. It lands in the Changes list, so Undo brings it back.
async function deleteShot(i) {
  if (!state.scene || state.scene.shots.length <= 1) return;
  state.playing = false;
  if (state.sel >= i && state.sel > 0) state.sel--;
  showProblem(await api.call('scene:deleteShot', i));
}
function seekFromX(clientX) {
  if (state.video) {
    const list = [...document.querySelectorAll('.thumb[data-a="scene"]')];
    const th = list.find((b) => clientX <= b.getBoundingClientRect().right + 2) || list[list.length - 1];
    if (!th) return;
    const r = th.getBoundingClientRect(), i = +th.dataset.i;
    return seekVideo(videoStart(i) + Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * state.video.shots[i].length * 0.999);
  }
  closeViewport();
  const thumbs = [...document.querySelectorAll('.thumb')];
  for (const th of thumbs) {
    const r = th.getBoundingClientRect();
    if (clientX <= r.right + 2 || th === thumbs[thumbs.length - 1]) {
      const i = +th.dataset.i, s = state.scene.shots[i];
      state.t = shotStart(i) + Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * s.length * 0.999;
      if (state.sel !== i) { state.sel = i; renderSide(); renderTimeline(); }
      return;
    }
  }
}

document.addEventListener('click', async (ev) => {
  const el = ev.target.closest('[data-a]'); if (!el) {
    if (state.pop && !ev.target.closest('#popover')) { state.pop = null; renderPopover(); renderHeader(); }
    return;
  }
  const a = el.dataset.a, v = el.dataset.v;
  const sc = state.scene, s = sc && sc.shots[state.sel];
  switch (a) {
    case 'tab': if (v === 'shot') closeViewport(); state.tab = v; renderSide(); break; // the Shot tab edits the film, so show the film
    case 'theme': state.settings = await api.call('settings:set', { theme: v }); renderAll(); break;
    case 'pop': state.pop = state.pop === v || !v ? null : v; if (state.pop === 'projects') state.projects = await api.call('project:list'); renderHeader(); renderPopover(); if (state.pop === 'update' && ['idle', 'newest', 'failed'].includes(state.upd.step)) api.call('update:look'); break;
    case 'switch-project': if (busy()) break; closeViewport(); if (!el.classList.contains('on')) await api.call('project:switch', el.dataset.f); state.pop = null; renderPopover(); break;
    case 'play-render': state.playing_render = v; showInViewport(v); renderSide(); break;
    case 'close-view': closeViewport(); break;
    case 'scene': goToScene(+el.dataset.i); break;
    case 'v-play': toggleVideo(); break;
    case 'v-prev': { const cv = state.video, vid = videoEl(); if (cv && vid && cv.shots.length) { const i = videoSceneAt(vid.currentTime); goToScene(vid.currentTime - videoStart(i) > 0.7 ? i : i - 1); } break; }
    case 'v-next': if (state.video && videoEl()) goToScene(videoSceneAt(videoEl().currentTime) + 1); break;
    case 'open': if (busy()) break; state.pop = null; renderPopover(); await api.call('project:open'); break;
    case 'reveal': api.call('project:reveal'); break;
    case 'undo': showProblem(await api.call('scene:undo', +el.dataset.id)); break;
    case 'full': await toggleFull(); break;
    case 'guides': state.guides = !state.guides; renderTransport(); break;
    case 'play': closeViewport(); state.playing = !state.playing; if (state.playing && state.t >= totalLength() - 0.05) state.t = 0; renderTransport(); break;
    case 'prev': state.playing = false; selectShot(state.sel - (state.t - shotStart(state.sel) > 0.5 ? 0 : 1)); renderTransport(); break;
    case 'next': state.playing = false; selectShot(state.sel + 1); renderTransport(); break;
    case 'shot': state.playing = false; selectShot(+el.dataset.i); renderTransport(); break;
    case 'set': if (s) patch(el.dataset.k, el.dataset.k === 'lens' ? +v : v); break;
    case 'step': if (s) { const k = el.dataset.k, min = k === 'length' ? 0.5 : 0.25; const to = Math.max(Math.min(min, s[k]), Math.round((s[k] + +v) * 100) / 100); if (to !== s[k]) patch(k, to); } break;
    case 'light': if (s) patch('lighting', v || null); break;
    case 'add-shot': if (s) api.call('scene:addShot', { name: `Shot ${sc.shots.length + 1}`, length: 3, lens: s.lens, camera: s.camera, target: s.target, move: 'static', ...(s.follow ? { follow: s.follow } : {}) }).then(showProblem); break;
    case 'delete-shot': deleteShot(+el.dataset.i); break;
    case 'res': state.exp.res = v; renderPopover(); break;
    case 'start-export': startExport(); break;
    case 'shot-info': state.settings = await api.call('settings:set', { shotInfo: el.checked }); renderPopover(); break;
    case 'make-board': makeStoryboard(); break;
    case 'cancel-export': exportCancel = true; break;
    case 'chk-who': { const w = state.check.who; if (w.has(v)) w.delete(v); else w.add(v); renderSide(); break; }
    case 'chk-people': state.check.people = Math.max(0, Math.min(12, state.check.people + +v)); renderSide(); break;
    case 'chk-choose': api.call('check:choose'); break;
    case 'chk-clear': api.call('check:remove'); break;
    case 'chk-start': { const c = state.check, r = await api.call('check:start', { who: [...c.who], people: c.people, anyway: v === 'anyway' }); if (!r.ok && r.error) { c.error = r.error; renderSide(); } break; }
    case 'chk-cancel': el.disabled = true; el.textContent = 'Stopping…'; api.call('check:cancel'); break;
    case 'chk-view': showPicture(+v); break;
    case 'chk-help': api.call('check:help', v); break;
    case 'up-start': startUpscale(); break;
    case 'up-cancel': el.disabled = true; el.textContent = 'Stopping…'; api.call('upscale:cancel'); break;
    case 'up-sample': sampleUpscale(); break;
    case 'up-close': { const c = document.querySelector('.rv-compare'); if (c) c.remove(); break; }
    case 'up-part': state.up.part = !!v; if (v && !(state.up.to > state.up.from)) useScene(); renderSide(); break;
    case 'up-scene': useScene(); renderSide(); break;
    case 'upd-look': api.call('update:look'); break;
    case 'upd-get': api.call('update:download'); break;
    case 'upd-cancel': el.disabled = true; el.textContent = 'Stopping…'; api.call('update:cancel'); break;
    case 'upd-install': api.call('update:install'); break;
    case 'releases': api.call('app:releases'); break;
    case 'up-credit': api.call('upscale:folder', 'credit'); break;
    case 'up-get': api.call('upscale:folder', 'get'); break;
    case 'up-folder': { const r = await api.call('upscale:folder', 'choose'); if (r) { state.up.error = r.ok ? null : r.error; if (r.ok) state.up.info = {}; renderSide(); } break; }
    case 'add-video': { const r = await api.call('video:add'); if (!r) break; if (!r.ok) { showProblem(r); break; } state.exports = r.exports; showNewRender(r.name); renderSide(); break; }
    case 'open-file': api.call('file:open', el.dataset.f); break;
    case 'reveal-file': api.call('file:reveal', el.dataset.f); break;
    case 'save-loc': {
      const lat = parseFloat($('latIn').value), lng = parseFloat($('lngIn').value);
      if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) { $('locErr').innerHTML = '<div class="notice err">Latitude must be −90 to 90 and longitude −180 to 180.</div>'; break; }
      state.settings = await api.call('settings:set', { location: { lat, lng } }); renderAll(); break;
    }
    case 'clear-loc': state.settings = await api.call('settings:set', { location: null }); renderAll(); break;
  }
});

document.addEventListener('pointerdown', (ev) => {
  if (!ev.target.closest('[data-a="seek"]') || !state.scene) return;
  if (!state.video) { state.playing = false; renderTransport(); }
  seekFromX(ev.clientX);
  const move = (e) => seekFromX(e.clientX);
  const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
});

document.addEventListener('keydown', (ev) => {
  const wantsFull = ev.key.toLowerCase() === 'f' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.repeat;
  if (ev.target.closest(`input, textarea, select${wantsFull ? '' : ', video'}`) || !state.scene) return;
  if (wantsFull) { ev.preventDefault(); toggleFull(); return; }
  if (ev.key === 'Escape' && document.fullscreenElement) { document.exitFullscreen(); return; }
  if (ev.key === 'Delete' && document.fullscreenElement) return; // never delete a shot that can't be seen in the timeline
  const frame = 1 / state.scene.fps;
  // While a render is open, the keys control that video, never the film behind it.
  if (state.viewing && !state.pop && ev.key !== 'Escape') {
    const vid = $('renderVideo');
    if (ev.code === 'Space') { ev.preventDefault(); if (vid) { if (vid.paused) vid.play().catch(() => {}); else vid.pause(); } }
    else if (vid && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { vid.pause(); vid.currentTime = Math.max(0, vid.currentTime + (ev.key === 'ArrowRight' ? frame : -frame)); }
    else if (vid && ev.key === 'Home') vid.currentTime = 0;
    return;
  }
  if (ev.code === 'Space') { ev.preventDefault(); state.playing = !state.playing; renderTransport(); }
  else if (ev.key === 'ArrowRight') { state.playing = false; state.t = Math.min(totalLength() - frame, state.t + frame); renderTransport(); }
  else if (ev.key === 'ArrowLeft') { state.playing = false; state.t = Math.max(0, state.t - frame); renderTransport(); }
  else if (ev.key === 'Home') { state.t = 0; renderTransport(); }
  else if (ev.key === 'Delete') { if (!ev.repeat) deleteShot(state.sel); } // holding the key down removes one shot, not the whole film
  else if (ev.key === 'Escape' && state.pop) { state.pop = null; renderAll(); }
  else if (ev.key === 'Escape' && state.viewing) closeViewport();
});
window.addEventListener('resize', () => { renderPopover(); if (state.video) updateVideoTime(); else updateTime(); });

// ---------- Export ----------
let exportCancel = false;
const nextPaint = () => new Promise((r) => requestAnimationFrame(() => r()));
async function startExport(widthOverride, maxSeconds, infoOverride, loseAt = -1) { // loseAt: only for the self-test
  const sc = state.scene; if (!sc || state.exp.active) return null;
  const info = infoOverride ?? shotInfoOn();
  const width = widthOverride || (state.exp.res === '4K' ? 3840 : 1920);
  const height = Math.round(width / sc.aspect / 2) * 2;
  const seconds = maxSeconds ? Math.min(maxSeconds, totalLength()) : totalLength();
  const frames = Math.max(1, Math.round(seconds * sc.fps));
  exportCancel = false;
  state.playing = false;
  Object.assign(state.exp, { active: true, frame: 0, total: frames, status: 'Starting FFmpeg…', error: null, preview: null, file: null, started: performance.now() });
  renderHeader(); renderPopover(); renderTransport();
  // With shot info, each frame is copied onto a 2D canvas, labelled, and read back top-down.
  const start = await api.call('export:start', { width, height, fps: sc.fps, film: sc.film, topDown: info,
    shots: maxSeconds ? null : sc.shots.map((s) => ({ name: s.name, length: s.length })) }).catch((e) => ({ ok: false, error: `Couldn't start the export: ${e.message}` }));
  if (!start.ok) { Object.assign(state.exp, { active: false, error: start.error, status: 'Failed' }); renderAll(); return start; }
  const buf = new Uint8Array(width * height * 4), cam = new THREE.PerspectiveCamera();
  let can, er, gl, es, restarts = 0;
  const setUp = async () => {
    can = document.createElement('canvas');
    er = setupRenderer(new THREE.WebGLRenderer({ canvas: can, antialias: true, preserveDrawingBuffer: true }));
    er.setPixelRatio(1); er.setSize(width, height, false);
    gl = er.getContext(); es = new Stage(); es.build(sc);
    await es.ready;
  };
  let error = null;
  try {
  await setUp();
  const oc = info ? Object.assign(document.createElement('canvas'), { width, height }) : null;
  const octx = oc && oc.getContext('2d', { willReadFrequently: true });
  state.exp.status = `Rendering ${width}×${height}`;
  for (let f = 0; f < frames && !exportCancel; f++) {
    const at = es.pose(cam, f / sc.fps, sc.aspect);
    es.draw(er, cam);
    let frame = buf;
    if (octx) {
      octx.drawImage(can, 0, 0);
      drawShotInfo(octx, width, height, sc, at, f / sc.fps);
      const img = octx.getImageData(0, 0, width, height);
      frame = new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.byteLength);
    } else gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    if (f === loseAt && !restarts) er.forceContextLoss();
    // The graphics card can drop out mid-export. Without this check the last good frame would be saved over and over.
    if (gl.isContextLost()) {
      if (++restarts > 5) { error = 'The graphics card stopped responding. Close other heavy programs and export again.'; break; }
      state.exp.status = 'Restarting the graphics…'; renderPopover();
      try { es.build({ objects: [], shots: sc.shots }); er.dispose(); await new Promise((r) => setTimeout(r, 1000)); await setUp(); } catch { error = 'The graphics card stopped responding. Restart Shotline and export again.'; break; }
      f--; continue;
    }
    const w = await api.call('export:frame', frame);
    if (!w.ok) { error = w.error || 'FFmpeg stopped.'; break; }
    state.exp.frame = f + 1;
    if (f % 12 === 0 || f === frames - 1) {
      state.exp.status = `Rendering shot ${at.index + 1} of ${sc.shots.length}`;
      state.exp.preview = (oc || can).toDataURL('image/jpeg', 0.6);
      renderHeader(); if (state.pop === 'export') renderPopover();
      await nextPaint();
    }
  }
  } catch (e) { error = `The export stopped: ${e.message || e}`; } // without this it would stay "Exporting" until a restart
  state.exp.status = exportCancel ? 'Cancelled' : error ? 'Failed' : 'Encoding…';
  renderPopover();
  const res = await api.call('export:finish', { cancel: exportCancel || !!error });
  try { es.build({ objects: [], shots: sc.shots }); er.dispose(); er.forceContextLoss(); } catch { /* it never got that far */ }
  if (restarts) res.restarts = restarts;
  Object.assign(state.exp, { active: false, preview: null, file: res.file || null,
    status: res.ok ? `Saved ${res.file.split(/[\\/]/).pop()}` : exportCancel ? 'Cancelled' : 'Failed',
    error: res.ok || exportCancel ? null : (error || res.error || 'Export failed.') });
  if (res.exports) state.exports = res.exports;
  if (res.ok && !SMOKE) showNewRender(res.file.split(/[\\/]/).pop());
  renderAll();
  return res;
}

// ---------- Shot info drawn on exported frames ----------
const pad2 = (n) => String(n).padStart(2, '0');
const timecode = (sec, fps) => { const r = Math.max(1, Math.round(fps)), f = Math.round(sec * r), s = Math.floor(f / r); return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}:${pad2(f % r)}`; };
const FONT = '"Segoe UI", system-ui, sans-serif', MONO = 'Consolas, "Cascadia Mono", ui-monospace, monospace';
function drawShotInfo(ctx, w, h, sc, at, t) {
  const s = sc.shots[at.index], u = Math.max(11, Math.round(Math.min(h, w * 0.6) / 34));
  const px = Math.round(u * 0.6), py = Math.round(u * 0.32), m = Math.round(u * 0.8), bh = u + py * 2;
  const plate = (text, x, y, right, font) => {
    ctx.font = font;
    const bw = Math.min(w / 2 - m * 1.5, ctx.measureText(text).width + px * 2), bx = right ? x - bw : x;
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.roundRect(bx, y, bw, bh, u * 0.3); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.rect(bx, y, bw - px * 0.5, bh); ctx.clip();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(text, bx + px, y + bh / 2 + u * 0.04);
    ctx.restore();
  };
  plate(`SHOT ${at.index + 1}/${sc.shots.length} · ${s.name}`, m, m, false, `600 ${u}px ${FONT}`);
  plate(sc.film, w - m, m, true, `500 ${u}px ${FONT}`);
  plate(`${s.lens}mm · ${MOVE_LABEL[s.move] || s.move}`, m, h - m - bh, false, `500 ${u}px ${FONT}`);
  plate(timecode(t, sc.fps), w - m, h - m - bh, true, `500 ${u}px ${MONO}`);
}

// ---------- Storyboard sheet ----------
const mmss = (sec) => `${Math.floor(sec / 60)}:${pad2(Math.floor(sec % 60))}`;
function weatherText(s) {
  const lvl = (v) => (v >= 0.7 ? 'heavy' : v >= 0.35 ? 'steady' : 'light');
  const out = [];
  if (s.snow && Math.max(...s.snow) > 0) out.push(lvl(s.snow[0]) === lvl(s.snow[1]) ? `${lvl(Math.max(...s.snow))} snow` : `snow ${lvl(s.snow[0])} → ${lvl(s.snow[1])}`);
  if (s.rain && Math.max(...s.rain) > 0) out.push(lvl(s.rain[0]) === lvl(s.rain[1]) ? `${lvl(Math.max(...s.rain))} rain` : `rain ${lvl(s.rain[0])} → ${lvl(s.rain[1])}`);
  if (s.wind && Math.max(...s.wind) > 0) out.push(`${Math.max(...s.wind) >= 0.6 ? 'strong' : 'light'} wind`);
  if (s.visibility) out.push(`see ${s.visibility[0] === s.visibility[1] ? s.visibility[0] : `${s.visibility[0]} → ${s.visibility[1]}`} m`);
  const t = out.join(' · ');
  return t && t[0].toUpperCase() + t.slice(1);
}
function fitText(g, text, max) {
  if (g.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t + '…';
}
async function makeStoryboard() {
  const sc = state.scene;
  if (!sc || state.board.active || state.exp.active) return null;
  state.board = { active: true, status: 'Drawing each shot…', error: null, file: null };
  renderPopover();
  // A4 landscape at 300 dpi. Pictures sit in a grid sized to the film's frame shape.
  const PW = 3508, PH = 2480, M = 150, HEAD = 250, GX = 60, GY = 70, TXT = 250;
  // Bigger pictures by default; one more column when that saves a page.
  const fit = (cols) => {
    const cw = Math.floor((PW - 2 * M - GX * (cols - 1)) / cols), ih = Math.round(cw / sc.aspect);
    const rows = Math.max(1, Math.floor((PH - M - HEAD - M + GY) / (ih + TXT + GY)));
    return { cols, cw, ih, per: cols * rows, pageCount: Math.ceil(sc.shots.length / (cols * rows)) };
  };
  const base = sc.aspect >= 1.6 ? 3 : sc.aspect >= 1.1 ? 4 : 6, wide = fit(base + 1);
  const { cols, cw, ih, per, pageCount } = wide.pageCount < fit(base).pageCount ? wide : fit(base);
  const can = document.createElement('canvas');
  const er = setupRenderer(new THREE.WebGLRenderer({ canvas: can, antialias: true, preserveDrawingBuffer: true }));
  er.setPixelRatio(1); er.setSize(cw, ih, false);
  const es = new Stage(); es.build(sc);
  const cam = new THREE.PerspectiveCamera();
  const pics = [], starts = [];
  let res;
  try {
    await es.ready;
    let t0 = 0;
    for (const s of sc.shots) {
      starts.push(t0);
      es.pose(cam, t0 + s.length / 2, sc.aspect); es.draw(er, cam);
      pics.push(await createImageBitmap(can));
      t0 += s.length;
    }
    const total = t0, today = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
    const pages = [];
    for (let p = 0; p < pageCount; p++) {
      const pc = Object.assign(document.createElement('canvas'), { width: PW, height: PH }), g = pc.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, PW, PH);
      g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      g.fillStyle = '#111'; g.font = `600 80px ${FONT}`; g.fillText(fitText(g, sc.film, PW - 2 * M - 700), M, M + 72);
      g.fillStyle = '#666'; g.font = `400 40px ${FONT}`;
      g.fillText(`Storyboard · ${sc.shots.length} shot${sc.shots.length === 1 ? '' : 's'} · ${mmss(total)} · ${sc.aspect}:1 · ${sc.fps} fps`, M, M + 140);
      g.textAlign = 'right';
      g.fillText(today, PW - M, M + 72);
      if (pageCount > 1) g.fillText(`Page ${p + 1} of ${pageCount}`, PW - M, M + 140);
      g.fillStyle = '#e2e2e2'; g.fillRect(M, M + 185, PW - 2 * M, 3);
      for (let j = 0; j < per; j++) {
        const i = p * per + j; if (i >= sc.shots.length) break;
        const s = sc.shots[i], x = M + (j % cols) * (cw + GX), y = M + HEAD + Math.floor(j / cols) * (ih + TXT + GY);
        g.drawImage(pics[i], x, y, cw, ih);
        g.strokeStyle = '#cfcfcf'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, cw - 3, ih - 3);
        const ty = y + ih + 30;
        g.fillStyle = '#111'; g.beginPath(); g.roundRect(x, ty, 76, 58, 12); g.fill();
        g.fillStyle = '#fff'; g.font = `600 36px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), x + 38, ty + 31);
        g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillStyle = '#111'; g.font = `600 42px ${FONT}`; g.fillText(fitText(g, s.name, cw - 100), x + 96, ty + 45);
        g.fillStyle = '#555'; g.font = `400 33px ${FONT}`;
        const lines = [
          `${mmss(starts[i])} – ${mmss(starts[i] + s.length)} · ${s.length}s`,
          `${s.lens}mm · ${MOVE_LABEL[s.move] || s.move}${s.amount !== 1 ? ` ×${s.amount}` : ''} · ${LIGHT_LABEL[s.lighting || sc.lighting] || ''}`,
          weatherText(s)
        ].filter(Boolean);
        lines.forEach((l, k) => g.fillText(fitText(g, l, cw), x, ty + 108 + k * 46));
      }
      pages.push(pc.toDataURL('image/png'));
      state.board.status = `Saving page ${p + 1} of ${pageCount}…`; renderPopover();
    }
    res = await api.call('storyboard:save', { film: sc.film, pages });
  } catch (e) {
    res = { ok: false, error: String(e && e.message || e) };
  } finally {
    pics.forEach((b) => b.close());
    es.build({ objects: [], shots: sc.shots }); er.dispose(); er.forceContextLoss();
  }
  state.board = { active: false, file: res.ok ? res.file : null, error: res.ok ? null : (res.error || 'Storyboard failed.'),
    status: res.ok ? `Saved ${res.file.split(/[\\/]/).pop()}` : '' };
  if (res.exports) state.exports = res.exports;
  if (res.ok) showNewRender(res.file.split(/[\\/]/).pop());
  renderAll();
  return res;
}

// ---------- Live updates from scene.yaml ----------
function receive(d) {
  if (d.errors) state.errors = d.errors;
  state.warnings = d.warnings || [];
  if (d.history) state.history = d.history;
  if (d.file) { state.file = d.file; }
  if (d.scene) {
    state.scene = d.scene;
    stage.build(d.scene);
    const built = stage.gen; // a model that can't be read says so under the preview
    stage.ready.then(() => { if (stage.gen === built && stage.problems.length) { state.warnings = state.warnings.concat(stage.problems); renderNotices(); } });
    state.sel = Math.min(state.sel, d.scene.shots.length - 1);
    state.t = Math.min(state.t, totalLength() - 0.001);
    if (d.fresh && !state.playing) { const at = stage.shotAt(state.t); state.sel = at.index; }
    scheduleThumbs();
  }
  if (d.changedAt) state.changedAt = d.changedAt;
  // A new edit shows in the live preview straight away, unless a video is playing.
  if (d.fresh && state.viewing) { const vid = $('renderVideo'); if (!vid || vid.paused || vid.ended) closeViewport(); }
  if (d.fresh) { state.freshId = d.fresh; state.flashUntil = Date.now() + 2000; setTimeout(() => { renderHeader(); renderSide(); }, 2100); }
  renderAll();
  layoutViewport();
}
api.onSceneUpdate(receive);

// A finished render (from Export, or one your AI made with Shotline's render command) opens in the Renders tab.
function showNewRender(name) {
  state.newRender = name; state.playing_render = name; state.newRenderUntil = Date.now() + 8000;
  state.tab = 'renders';
  showInViewport(name, false); // ready in the big preview; press play on it
  setTimeout(() => renderSide(), 8100);
}
api.onExportsUpdate((d) => {
  state.exports = d.exports || [];
  if (d.fresh && !state.exp.active) showNewRender(d.fresh);
  renderSide();
  if (state.pop === 'export') renderPopover();
});

async function init() {
  const d = await api.call('app:init');
  state.settings = d.settings; state.version = d.version;
  state.exports = d.exports || [];
  api.call('upscale:get').then(receiveUpscale);
  api.onUpdate(receiveUpdate); api.call('update:get').then(receiveUpdate);
  state.file = d.project.file;
  receive({ scene: d.scene, errors: d.errors || [], warnings: d.warnings || [], history: d.history, changedAt: Date.now() });
  setInterval(() => { applyTheme(); renderHeader(); if (state.tab === 'changes') renderSide(); }, 15000);
  requestAnimationFrame(tick);
  if (SMOKE) smoke();
  else if (new URLSearchParams(location.search).has('render')) renderOnly();
}

// Headless export (shotline --render --project=<folder>): render the MP4, report, quit.
async function renderOnly() {
  const q = new URLSearchParams(location.search);
  await waitFor(() => state.scene || state.errors.length, 15000);
  if (!state.scene) { await api.call('render:done', { ok: false, error: state.errors.join(' ') || 'Scene did not load' }); return; }
  const t0 = performance.now();
  const res = q.has('storyboard') ? await makeStoryboard()
    : await startExport(Number(q.get('width')) || 1920, Number(q.get('seconds')) || 0, q.get('info') !== '0');
  await api.call('render:done', { ...(res || { ok: false }), exports: undefined, warnings: state.warnings, renderSeconds: Math.round((performance.now() - t0) / 100) / 10 });
}

// ---------- Smoke test: npm run smoke ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, ms) { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await sleep(50); } return true; }
async function smoke() {
  const report = { ok: true, steps: [] };
  const step = (name, value, ok = true) => { report.steps.push({ name, ok, value }); if (!ok) report.ok = false; };
  if (new URLSearchParams(location.search).has('bench')) {
    // Time a full-length 1080p export.
    await waitFor(() => state.scene, 10000); await sleep(500);
    const t0 = performance.now();
    const res = await startExport(1920);
    step('full 1080p export', { seconds: Math.round((performance.now() - t0) / 100) / 10, filmSeconds: totalLength(), frames: res && res.frames, ok: res && res.ok }, !!(res && res.ok));
    await api.call('smoke:done', report);
    return;
  }
  try {
    step('scene loaded', !!state.scene, !!state.scene);
    // A model file from the project folder loads, stands at its height and plays its animation with film time.
    await stage.ready;
    const lantern = stage.byId.get('lantern'), inner = lantern && lantern.children[0];
    const turn = (t) => { stage.update(t); return inner ? inner.getObjectByName('spinner').quaternion.y : null; };
    const size = inner ? new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3()).y : 0, q0 = turn(0), q1 = turn(1);
    // Sculpted shapes build real surfaces: the right size, no broken numbers.
    const built = ['water-tower', 'pennant', 'cable'].map((id) => { const m = stage.byId.get(id), g = m && m.geometry; if (!g) return { id, missing: true };
      g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()), p = g.attributes.position.array;
      return { id, points: p.length / 3, size: s.toArray().map((v) => Math.round(v * 10) / 10), finite: p.every(Number.isFinite), flat: !!m.material.flatShading }; });
    step('sculpted shapes', built, built.every((b) => !b.missing && b.finite && b.points >= 3) && Math.abs(built[0].size[1] - 9) < 0.3 && Math.abs(built[1].size[0] - 3) < 0.01 && built[1].flat && built[2].flat && built[2].size[0] > 39);
    step('model loads and animates', { problems: stage.problems, height: Math.round(size * 100) / 100, q0, q1 }, !stage.problems.length && Math.abs(size - 1.2) < 0.02 && Math.abs(q1 - q0) > 0.5);
    step('shows its version', $('verBtn').textContent, $('verBtn').textContent === `v${state.version}` && /^\d+\.\d+\.\d+$/.test(state.version));
    // Updates: finds one, downloads it, can be cancelled, and checks the file before using it. The pretend GitHub is on this computer.
    { await api.call('smoke:update'); $('verBtn').click();
    const found = await waitFor(() => state.upd.step === 'found', 8000); await sleep(100);
    const offer = $('popover').textContent, head = $('verBtn').textContent; await api.call('smoke:capture', 'ui-update-found');
    const tap = (a) => { const b = $('popover').querySelector(`[data-a="${a}"]`); if (b) b.click(); return !!b; };
    tap('upd-get'); await waitFor(() => state.upd.progress > 0.2, 5000); await api.call('smoke:capture', 'ui-update-running');
    const half = state.upd.progress; tap('upd-cancel'); const stopped = await waitFor(() => state.upd.step === 'found', 5000);
    tap('upd-get'); const got = await waitFor(() => state.upd.step === 'ready', 10000); await sleep(100);
    const last = $('popover').textContent; await api.call('smoke:capture', 'ui-update-ready'); const after = await api.call('update:install');
    step('finds, downloads and checks an update', { head, offer: offer.slice(0, 160), half, last: last.slice(0, 160), after: after.step, error: after.error }, found && head === 'Update to v99.0.0' && /A test update/.test(offer) && half > 0.2 && half < 1 && stopped && got && /downloaded and checked/.test(last) && after.step === 'ready' && !after.error); }
    state.pop = null; renderAll();
    await makeThumbs(); step('thumbnails', state.thumbs.length, state.thumbs.length === state.scene.shots.length);
    state.themeOverride = 'light'; selectShot(0); state.t = 2.5; renderAll(); await sleep(500);
    step('ui light', await api.call('smoke:capture', 'ui-light'));
    // A full-size frame from shot 2 and shot 3
    for (const [i, name] of [[1, 'frame-shot2'], [2, 'frame-shot3']]) {
      const can = document.createElement('canvas');
      const er = setupRenderer(new THREE.WebGLRenderer({ canvas: can, antialias: true, preserveDrawingBuffer: true }));
      er.setPixelRatio(1); er.setSize(1280, Math.round(1280 / aspect()), false);
      const cam = new THREE.PerspectiveCamera();
      stage.pose(cam, shotStart(i) + state.scene.shots[i].length * 0.6, aspect()); stage.draw(er, cam);
      step(name, await api.call('smoke:writePng', { name, dataUrl: can.toDataURL('image/png') }));
      er.dispose(); er.forceContextLoss();
    }
    // Simulate an AI editing scene.yaml from outside the app
    const before = state.history.length;
    await api.call('smoke:touchScene');
    const seen = await waitFor(() => state.history.length > before, 5000);
    step('outside edit picked up', seen ? state.history[0].changes : 'not seen', seen && state.scene.shots[1].lens === 85);
    await sleep(300);
    step('ui after edit', await api.call('smoke:capture', 'ui-after-edit'));
    // Delete the middle shot, check the history says so, then Undo it.
    const n = state.scene.shots.length, name2 = state.scene.shots[1].name, h0 = state.history.length;
    await deleteShot(1);
    const gone = await waitFor(() => state.scene.shots.length === n - 1 && state.history.length > h0, 5000);
    step('delete shot', gone ? state.history[0].changes : 'not seen', gone && state.history[0].changes[0] === `Removed shot 2 · ${name2}`);
    await sleep(300);
    step('ui after delete', await api.call('smoke:capture', 'ui-after-delete'));
    await api.call('scene:undo', state.history[0].id);
    const back = await waitFor(() => state.scene.shots.length === n && state.scene.shots[1].name === name2, 5000);
    step('undo delete', back);
    state.themeOverride = 'dark'; state.tab = 'shot'; selectShot(2); state.t = shotStart(2) + 3; renderAll(); await sleep(500);
    step('ui dark', await api.call('smoke:capture', 'ui-dark'));
    state.pop = 'export'; renderAll(); await sleep(200);
    const res = await startExport(640, 2, true);
    step('mp4 export with shot info', res, !!(res && res.ok));
    const lost = await startExport(320, 1, false, 10);
    step('export survives a graphics restart', { ok: lost && lost.ok, restarts: lost && lost.restarts, frame: state.exp.frame, total: state.exp.total }, !!(lost && lost.ok && lost.restarts === 1 && state.exp.frame === state.exp.total));
    // A render finished outside the app should open in the Renders tab and play.
    state.pop = null; renderAll();
    const fakeName = await api.call('smoke:fakeRender');
    const shown = await waitFor(() => state.tab === 'renders' && state.viewing === fakeName && state.exports.some((x) => x.name === fakeName), 8000);
    const vid = $('renderVideo');
    const loaded = shown && vid && await new Promise((r) => { if (vid.readyState >= 1) return r(true); vid.onloadedmetadata = () => r(true); vid.onerror = () => r(false); setTimeout(() => r(false), 5000); });
    step('new render shown in Renders tab', { shown, loaded, size: vid ? `${vid.videoWidth}x${vid.videoHeight}` : null }, !!(shown && loaded && vid.videoWidth > 0));
    const nameUp = () => $('header').querySelector('.title-name').textContent;
    step('top name follows the video', nameUp(), nameUp() === fakeName.replace(/\.mp4$/, ''));
    const vb = $('viewport').getBoundingClientRect();
    step('preview takes the shape of the video', { box: vb.width / vb.height, video: vid.videoWidth / vid.videoHeight }, Math.abs(vb.width / vb.height - vid.videoWidth / vid.videoHeight) < 0.03);
    if (vid) { vid.currentTime = 1; await sleep(600); }
    step('jump within a video', vid && vid.currentTime, !!vid && Math.abs(vid.currentTime - 1) < 0.3);
    // What's on top in the middle of the big preview?
    const onTop = () => { const b = $('viewport').getBoundingClientRect(), e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return e && e.id; };
    const over = onTop();
    const shots0 = state.scene.shots.length;
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true })); await sleep(400);
    step('Delete key ignored while watching', state.scene.shots.length, state.scene.shots.length === shots0);
    // The bottom row must belong to the open video, and clicking a scene must move that video.
    const sceneList = await waitFor(() => state.video && state.video.shots.length > 0, 10000);
    const thumbsIn = await waitFor(() => state.video && state.video.thumbs.filter(Boolean).length === state.video.shots.length, 10000);
    const filmShots = document.querySelectorAll('.thumb[data-a="shot"]').length, last = document.querySelectorAll('.thumb[data-a="scene"]');
    const target = last.length ? videoStart(last.length - 1) : -1;
    if (last.length) last[last.length - 1].click(); await sleep(400);
    step('bottom row follows the video', { sceneList, thumbsIn, filmShots, scenes: last.length, target, at: vid.currentTime }, sceneList && thumbsIn && filmShots === 0 && last.length > 0 && vid.currentTime >= target - 0.05 && vid.currentTime < target + 1.5);
    document.querySelector('.transport [data-a="close-view"]').click(); await sleep(200);
    step('film shots come back', document.querySelectorAll('.thumb[data-a="shot"]').length, document.querySelectorAll('.thumb[data-a="shot"]').length === state.scene.shots.length);
    document.querySelector('.thumb[data-i="0"]').click(); await sleep(200);
    const live = onTop();
    document.querySelector(`[data-a="play-render"][data-v="${fakeName}"]`).click(); await sleep(600);
    step('click a shot, then a video', { over, live, again: onTop() }, over === 'renderVideo' && live === 'view' && onTop() === 'renderVideo');
    // Full screen fills the display with the video, then with the film, and comes back.
    const full = async () => { await api.call('smoke:clickFull'); await sleep(900); const b = $('viewport').getBoundingClientRect(); return { on: isFull(), w: Math.round(b.width), h: Math.round(b.height), sw: innerWidth, sh: innerHeight }; };
    const fits = (f) => f.on && (Math.abs(f.w - f.sw) <= 2 || Math.abs(f.h - f.sh) <= 2);
    const f1 = await full(), top1 = onTop(), back1 = await full();
    step('full screen for a video', { f1, top1, back1 }, fits(f1) && top1 === 'renderVideo' && !back1.on);
    closeViewport(); await sleep(200);
    const f2 = await full(), top2 = onTop(), back2 = await full();
    step('full screen for the film', { f2, top2, back2 }, fits(f2) && top2 === 'view' && !back2.on && back2.w < f2.w);
    document.querySelector(`[data-a="play-render"][data-v="${fakeName}"]`).click(); await sleep(600);
    step('ui renders', await api.call('smoke:capture', 'ui-renders'));
    // Make it 1080p: compare one picture, then sharpen a second of the video. Skipped where Real-ESRGAN isn't installed.
    await waitFor(() => state.up.info[fakeName], 8000);
    if (state.up.info[fakeName] && state.up.info[fakeName].tool) {
      document.querySelector('[data-a="up-sample"]').click();
      const cmp = await waitFor(() => document.querySelector('.rv-compare'), 25000); await sleep(300);
      step('1080p comparison', { cmp: !!cmp, error: state.up.error }, !!cmp);
      await api.call('smoke:capture', 'ui-1080p-compare');
      if (cmp) document.querySelector('[data-a="up-close"]').click();
      document.querySelector('[data-a="up-part"][data-v="1"]').click();
      for (const [id, val] of [['up-from', 0.25], ['up-to', 0.75]]) { $(id).value = val; $(id).dispatchEvent(new Event('input', { bubbles: true })); }
      document.querySelector('[data-a="up-start"]').click();
      const ran = await waitFor(() => state.up.running && state.up.running.pct > 0 && $('upRun'), 25000);
      await api.call('smoke:capture', 'ui-1080p-running');
      const finished = await waitFor(() => !state.up.running && state.up.last, 30000), res1 = state.up.last;
      const opened = finished && res1.ok && await waitFor(() => state.viewing === res1.name && $('renderVideo').videoHeight > 0, 8000), big = $('renderVideo');
      step('make it 1080p', { ran, res1, size: big && `${big.videoWidth}x${big.videoHeight}`, length: big && big.duration }, !!(ran && opened && Math.min(big.videoWidth, big.videoHeight) >= 1060 && Math.abs(big.duration - 0.5) < 0.1));
      const tags = await waitFor(() => [...document.querySelectorAll('.render-row .tag')].map((t) => t.textContent).includes('1080p'), 8000);
      step('videos show their size, and a full-size one says so', { tags, sizes: state.up.sizes }, !!(tags && state.up.sizes[fakeName] === '480p' && await waitFor(() => document.querySelector('.card [data-a="add-video"]'), 5000)));
      step('a long name keeps the side panel its width', $('side').offsetWidth, $('side').offsetWidth <= 300);
      await sleep(300); await api.call('smoke:capture', 'ui-1080p-done');
    }
    {
    // The Changes list names camera work, and Undo after a broken edit goes back to a version that works.
    const good = await api.call('smoke:write'), before = state.history.length;
    await api.call('smoke:write', good.replace(/^( *)lens: \d+.*$/m, '$&\n$1camera_to: [1, 2, 30]\n$1shake: 0.4'));
    await waitFor(() => state.history.length > before, 4000); const told = state.history[0].changes;
    await api.call('smoke:write', 'film: [broken'); await waitFor(() => state.errors.length, 4000); const broke = state.errors.length > 0;
    await api.call('smoke:write', good); await waitFor(() => !state.errors.length, 4000);
    await api.call('scene:undo', state.history[0].id); await waitFor(() => state.scene.shots.some((x) => x.cameraTo), 4000);
    step('changes name camera work; undo skips a broken version', { told, broke, errors: state.errors }, told.some((x) => /glides to/.test(x)) && told.some((x) => /Shake/.test(x)) && broke && !state.errors.length && state.scene.shots.some((x) => x.cameraTo));
    await api.call('smoke:write', good); await waitFor(() => !state.scene.shots.some((x) => x.cameraTo), 4000);
    // An export that trips over something says so, and the next one works.
    const realPose = Stage.prototype.pose; Stage.prototype.pose = function (c, t, a) { if (t > 0.1 && c.isPerspectiveCamera && state.exp.active) throw new Error('test'); return realPose.call(this, c, t, a); };
    const tripped = await startExport(320, 0.5); Stage.prototype.pose = realPose;
    const after = await startExport(320, 0.25);
    step('an export that fails ends properly', { tripped: tripped && tripped.ok, active: state.exp.active, after: after && after.ok }, !!(tripped && !tripped.ok && after && after.ok && !state.exp.active));
    }
    // Check my pictures, with a stand-in AI: one good picture, one with a wrong arm and an extra person, one answer that makes no sense.
    closeViewport();
    document.querySelector('[data-a="tab"][data-v="check"]').click();
const whole = (n, legs, mistake) => `people=${n} arms=2 legs=${legs} fingers=5 shows=Two people in a street. mistake=${mistake}`;
    await api.call('smoke:check', [whole(2, 2, 'none'), whole(3, 4, 'The man has two extra legs'), whole(3, 4, 'The man has two extra legs'), 'I am not sure', // nobody picked: the picture itself
      whole(2, 2, 'none'), '2 RIGHT 1 METAL L FRONT 3 X', whole(2, 2, 'none'), '2 LEFT 1 METAL R FRONT 5 X', '2 RIGHT 1 METAL L FRONT X 5', whole(2, 3, 'none'), whole(2, 2, 'none'), '2 RIGHT 1 METAL L FRONT 3 X']);
    await waitFor(() => document.querySelector('[data-a="chk-start"]'), 5000);
    step('nobody is picked to start with', state.check.who.size === 0 && !document.querySelector('[data-a="chk-who"][aria-pressed="true"]'));
    for (let i = 0; i < 2; i++) document.querySelector('[data-a="chk-people"][data-v="1"]').click();
    document.querySelector('[data-a="chk-start"]').click();
    const asked = await waitFor(() => document.querySelector('[data-a="chk-start"][data-v="anyway"]'), 8000);
    step('asks before interrupting a chat', { asked, last: state.check.last }, !!(asked && state.check.list.every((x) => !x.result)));
    document.querySelector('[data-a="chk-start"][data-v="anyway"]').click();
    const saw = await waitFor(() => $('chkRun') && state.check.running && state.check.running.done > 0, 8000);
    await api.call('smoke:capture', 'ui-check-running');
    await waitFor(() => !state.check.running && state.check.last, 10000);
    const verdicts = state.check.list.map((x) => x.result && x.result.verdict).join(), found = state.check.list[1].result.bad;
    step('check pictures', { saw: !!saw, verdicts, found, last: state.check.last }, !!saw && verdicts === 'good,bad,unsure' && found.length === 3);
    await api.call('smoke:capture', 'ui-check-any');
    for (const id of ['menace', 'mara']) document.querySelector(`[data-a="chk-who"][data-v="${id}"]`).click();
    const ticks = [...document.querySelectorAll('[data-a="chk-who"]')].map((x) => x.textContent).join();
    document.querySelector('[data-a="chk-start"]').click(); await waitFor(() => document.querySelector('[data-a="chk-start"][data-v="anyway"]'), 8000);
    document.querySelector('[data-a="chk-start"][data-v="anyway"]').click(); await waitFor(() => state.check.running, 3000);
    await waitFor(() => !state.check.running && state.check.last, 12000);
    const cast = state.check.list.map((x) => x.result);
    step('Menace and Mara rules, when picked', { ticks, cast }, ticks === '✓ Menace,✓ Mara' && cast.map((x) => x.verdict).join() === 'good,bad,unsure' && cast[1].bad.length === 2);
    closeViewport(); step('top name goes back to the film', $('header').querySelector('.title-name').textContent, $('header').querySelector('.title-name').textContent === state.scene.film);
    document.querySelectorAll('[data-a="chk-view"]')[1].click();
    const pic = await waitFor(() => $('checkPicture') && $('checkPicture').naturalWidth > 0, 5000); await sleep(300);
    step('a checked picture opens, and the panel keeps its width', { pic, width: $('side').offsetWidth }, !!pic && $('side').offsetWidth <= 300);
    await api.call('smoke:capture', 'ui-check-done');
    document.querySelector('[data-a="chk-clear"]').click();
    step('clearing the list closes the picture', await waitFor(() => !state.check.list.length && !state.viewing, 5000));
    // Storyboard sheet: PDF + PNG saved, listed, and shown in the Renders tab.
    state.pop = 'export'; renderAll();
    const sb = await makeStoryboard();
    const listed = await waitFor(() => state.exports.some((x) => x.kind === 'storyboard' && x.preview), 5000);
    step('storyboard', { ok: sb && sb.ok, file: sb && sb.file, pngs: sb && sb.pngs, listed }, !!(sb && sb.ok && listed));
    state.pop = null; renderAll(); await sleep(600);
    step('ui storyboard', await api.call('smoke:capture', 'ui-storyboard'));
  } catch (e) {
    step('exception', String(e && e.stack || e), false);
  }
  await api.call('smoke:done', report);
}

init();
