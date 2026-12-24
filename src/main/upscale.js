// Make it 1080p: sharpens a finished video to 1080p on this computer, for free, with Real-ESRGAN.
// The video is split into small pictures, the graphics card enlarges them, and FFmpeg joins them with the original sound.
// Pictures are joined and thrown away as they come, and a picture that repeats the one before is only enlarged once.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const EXE = process.platform === 'win32' ? 'realesrgan-ncnn-vulkan.exe' : 'realesrgan-ncnn-vulkan';
const MODEL = 'realesr-animevideov3';
const TARGET = 1080;
const SAME = 2;         // two pictures count as the same when no dot differs by more than this (out of 255)
const STALL_MS = 60000; // a graphics card that finishes nothing for this long has stopped answering

const findTool = (dirs) => dirs.filter(Boolean).map((d) => path.join(d, EXE)).find((f) => fs.existsSync(f)) || null;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const even = (n) => Math.max(2, Math.round(n / 2) * 2);

function run(cmd, args, { cwd, onSpawn, binary } = {}) {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    if (onSpawn) onSpawn(p);
    const out = []; let err = '';
    p.stdout.on('data', (d) => out.push(d));
    p.stderr.on('data', (d) => { err = (err + d).slice(-20000); });
    p.on('error', (e) => resolve({ code: -1, out: binary ? Buffer.alloc(0) : '', err: e.message }));
    p.on('close', (code) => { const b = Buffer.concat(out); resolve({ code, out: binary ? b : b.toString(), err }); });
  });
}

// Width and height out of a PNG's header.
const pngSize = (b) => (b.length > 24 && b.readUInt32BE(12) === 0x49484452 ? { w: b.readUInt32BE(16), h: b.readUInt32BE(20) } : null);
const RATES = { 23.98: '24000/1001', 29.97: '30000/1001', 59.94: '60000/1001', 47.95: '48000/1001', 119.88: '120000/1001' };

async function probe(ffmpeg, file) {
  const { err } = await run(ffmpeg, ['-hide_banner', '-nostdin', '-i', file]);
  const v = /Stream #.*Video: .*/.exec(err), d = /Duration: (\d+):(\d+):([\d.]+)/.exec(err);
  if (!v || !d) throw new Error("This file can't be read as a video.");
  const fps = /([\d.]+) fps/.exec(v[0]), a = /Stream #.*Audio: (\w+)/.exec(err);
  // One real picture gives the true shape, even for a phone video that is stored sideways.
  const one = await run(ffmpeg, ['-v', 'error', '-nostdin', '-i', file, '-frames:v', '1', '-vf', 'scale=iw*sar:ih,setsar=1', '-f', 'image2pipe', '-c:v', 'png', '-'], { binary: true });
  const size = pngSize(one.out);
  if (!size) throw new Error("This video's pictures can't be read.");
  return { ...size, duration: d[1] * 3600 + d[2] * 60 + Number(d[3]), rate: (fps && (RATES[fps[1]] || fps[1])) || '24', audio: a ? a[1] : null };
}

// The shorter side becomes 1080; extra-wide films go to 1920 across, like Shotline's own exports.
function plan({ w, h }) {
  const k = Math.min(TARGET / Math.min(w, h), 1920 / Math.max(w, h));
  // A nearly 16:9 video (Kling's 848x480) keeps its full 1080 rather than losing a few lines.
  const wide = Math.max(w, h) / Math.min(w, h), kk = wide < 1.8 ? TARGET / Math.min(w, h) : k;
  return { width: even(w * kk), height: even(h * kk), k: kk, scale: Math.min(4, Math.max(2, Math.ceil(kk - 0.05))) };
}

// Which graphics cards the enlarger can use, best first. It lists them whenever it runs.
const rank = (n) => (/llvmpipe|swiftshader|basic render/i.test(n) ? 9 : /nvidia|geforce|rtx|quadro/i.test(n) ? 0 : /radeon (rx|pro)|\barc\b/i.test(n) ? 1 : /apple/i.test(n) ? 1 : 3);
function readCards(text) {
  const seen = new Map();
  for (const m of text.matchAll(/^\[(\d+) (.+?)\]\s+queueC/gm)) seen.set(Number(m[1]), m[2]);
  return [...seen].map(([id, name]) => ({ id, name })).sort((a, b) => rank(a.name) - rank(b.name) || a.id - b.id);
}
async function cards(tool, ffmpeg, dir) {
  const inp = path.join(dir, 'tiny.png'), out = path.join(dir, 'tiny-big.png');
  await run(ffmpeg, ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=gray:s=32x32', '-frames:v', '1', inp]);
  const { err } = await run(tool, ['-i', inp, '-o', out, '-n', MODEL, '-s', '2'], { cwd: path.dirname(tool) });
  return readCards(err);
}

const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'shotline-1080p-'));
const tidy = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 });

// Colours: say exactly which formula each step uses, or the picture shifts slightly in tint.
const colorIn = (h) => `in_color_matrix=${h >= 720 ? 'bt709' : 'auto'}`;

// One picture, before and after, to judge whether the whole video is worth running.
async function sample({ ffmpeg, tool, file, at }) {
  const dir = tempDir();
  try {
    const info = await probe(ffmpeg, file), p = plan(info);
    if (p.k < 1.05) return { ok: false, error: 'This video is already 1080p or bigger.' };
    const a = path.join(dir, 'a.png'), b = path.join(dir, 'b.png');
    await run(ffmpeg, ['-v', 'error', '-nostdin', '-ss', String(Math.max(0, Math.min(info.duration - 0.2, at || 0))), '-i', file, '-frames:v', '1', '-vf', 'scale=iw*sar:ih,setsar=1', a]);
    const list = await cards(tool, ffmpeg, dir);
    if (!list.length) return { ok: false, error: NO_CARD };
    for (const c of list) {
      const r = await run(tool, ['-i', a, '-o', b, '-n', MODEL, '-s', String(p.scale), '-g', String(c.id)], { cwd: path.dirname(tool) });
      if (r.code === 0 && fs.existsSync(b)) {
        const big = async (src) => (await run(ffmpeg, ['-v', 'error', '-i', src, '-vf', `scale=${p.width}:${p.height}:flags=bicubic`, '-q:v', '2', '-f', 'image2pipe', '-c:v', 'mjpeg', '-'], { binary: true })).out.toString('base64');
        const [before, after] = await Promise.all([big(a), big(b)]);
        return { ok: true, before: `data:image/jpeg;base64,${before}`, after: `data:image/jpeg;base64,${after}`, card: c.name, width: p.width, height: p.height };
      }
    }
    return { ok: false, error: NO_CARD };
  } finally { tidy(dir); }
}
const NO_CARD = "No graphics card on this computer could run the enlarger. Updating the graphics driver often fixes that.";

// Split the video into pictures and list which picture each frame shows.
function split(ffmpeg, file, info, dir, from, length, job) {
  return new Promise((resolve, reject) => {
    const w = info.w - (info.w % 2), h = info.h - (info.h % 2), bytes = (w * h * 3) / 2;
    const cut = length ? ['-ss', String(from), '-t', String(length)] : [];
    const p = spawn(ffmpeg, ['-v', 'error', '-nostdin', ...cut, '-i', file, '-filter_complex',
      `[0:v]fps=${info.rate},scale=iw*sar:ih:${colorIn(info.h)},setsar=1,split[a][b];[b]scale=${w}:${h},format=yuv420p[c]`,
      '-map', '[a]', '-pix_fmt', 'rgb24', '-compression_level', '1', path.join(dir, '%06d.png'),
      '-map', '[c]', '-f', 'rawvideo', '-'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    job.kids.add(p);
    const order = []; let kept = null, buf = Buffer.alloc(bytes), have = 0, n = 0, err = '';
    p.stdout.on('data', (d) => {
      let at = 0;
      while (at < d.length) {
        const take = Math.min(bytes - have, d.length - at);
        d.copy(buf, have, at, at + take); have += take; at += take;
        if (have < bytes) break;
        have = 0; n++;
        let same = !!kept;
        if (kept) for (let i = 0; i < bytes; i++) { const q = buf[i] - kept[i]; if (q > SAME || q < -SAME) { same = false; break; } }
        if (same) order.push(order[order.length - 1]);
        else { order.push(n); const old = kept; kept = buf; buf = old || Buffer.alloc(bytes); }
      }
    });
    p.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
    p.on('error', reject);
    p.on('close', (code) => { job.kids.delete(p); if (code !== 0 && !job.cancelled) reject(new Error(`Couldn't split the video into pictures. ${err.trim().split('\n').pop()}`)); else resolve(order); });
  });
}

// Windows (or a virus scanner) can hold a file for a moment. A picture that can't go yet goes with the folder at the end.
const drop = (f) => { try { fs.unlinkSync(f); } catch { /* later */ } };
const nameOf = (n, ext) => `${String(n).padStart(6, '0')}.${ext}`;
// A JPG is finished once its end mark is written.
function readDone(file) {
  try { const b = fs.readFileSync(file); return b.length > 4 && b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9 ? b : null; } catch { return null; }
}

function start({ ffmpeg, tool, file, out, from = 0, length = 0, onProgress = () => {} }) {
  const job = { kids: new Set(), cancelled: false };
  job.cancel = () => { job.cancelled = true; for (const k of job.kids) { try { k.kill(); } catch { /* gone */ } } };
  const part = `${out}.part`;
  job.done = (async () => {
    const dir = tempDir(), small = path.join(dir, 'in'), big = path.join(dir, 'out');
    try {
      fs.mkdirSync(small); fs.mkdirSync(big);
      onProgress({ stage: 'Getting ready', pct: 0 });
      const info = await probe(ffmpeg, file), p = plan(info);
      if (p.k < 1.05) throw new Error('This video is already 1080p or bigger.');
      const list = await cards(tool, ffmpeg, dir);
      if (!list.length) throw new Error(NO_CARD);
      if (job.cancelled) return { ok: false, cancelled: true };
      onProgress({ stage: 'Reading the video', pct: 0, card: list[0].name });
      const order = await split(ffmpeg, file, info, small, from, length, job);
      if (job.cancelled) return { ok: false, cancelled: true };
      if (!order.length) throw new Error('There are no pictures in that part of the video.');
      const unique = new Set(order);
      for (const f of fs.readdirSync(small)) if (!unique.has(parseInt(f, 10))) fs.rmSync(path.join(small, f), { force: true, maxRetries: 8, retryDelay: 100 });

      // FFmpeg joins the big pictures as they arrive, with the original sound.
      const cut = length ? ['-ss', String(from), '-t', String(length)] : [];
      const enc = spawn(ffmpeg, ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', info.rate, '-i', '-', ...cut, '-i', file,
        '-map', '0:v', '-map', '1:a?', '-vf', `scale=${p.width}:${p.height}:flags=lanczos:in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1`,
        '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
        ...(info.audio === 'aac' && !length ? ['-c:a', 'copy'] : ['-c:a', 'aac', '-b:a', '192k']), '-movflags', '+faststart', '-f', 'mp4', part], { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
      job.kids.add(enc);
      let encErr = '', encCode = null;
      enc.stderr.on('data', (d) => { encErr = (encErr + d).slice(-2000); });
      enc.stdin.on('error', () => {});
      const encClosed = new Promise((r) => { enc.on('close', (c) => { encCode = c == null ? -1 : c; job.kids.delete(enc); r(); }); enc.on('error', (e) => { encErr = e.message; encCode = -1; r(); }); });

      // The graphics card works through the folder. If it stops, the next card carries on with what's left.
      let fed = 0, began = 0, startedAt = 0, buf = null, shown = -1;
      let card = null, gpu = null, gpuDone = true, lastNew = Date.now(), tries = list.slice(), note = null;
      const nextCard = () => {
        card = tries.shift(); if (!card) return false;
        for (const f of fs.readdirSync(small)) if (parseInt(f, 10) <= shown || readDone(path.join(big, f.replace('.png', '.jpg')))) drop(path.join(small, f));
        gpuDone = false; lastNew = Date.now();
        const g = gpu = spawn(tool, ['-i', small, '-o', big, '-n', MODEL, '-s', String(p.scale), '-f', 'jpg', '-g', String(card.id), '-j', '2:2:4'], { cwd: path.dirname(tool), stdio: 'ignore', windowsHide: true });
        job.kids.add(g);
        const end = () => { job.kids.delete(g); if (gpu === g) gpuDone = true; };
        g.on('close', end); g.on('error', end);
        return true;
      };
      const total = unique.size;
      nextCard();
      for (let i = 0; i < order.length; i++) {
        const id = order[i];
        if (id !== shown) {
          const f = path.join(big, nameOf(id, 'jpg'));
          for (;;) {
            if (job.cancelled) return { ok: false, cancelled: true };
            if (encCode !== null) throw new Error(`FFmpeg stopped. ${encErr.trim().split('\n').pop()}`);
            const over = gpuDone; // looked at before the file, so a picture saved in between isn't missed
            buf = readDone(f); if (buf) break;
            const stalled = Date.now() - lastNew > STALL_MS;
            if (over || stalled) {
              if (!over) { const g = gpu; const gone = new Promise((r) => g.once('close', r)); g.kill(); await Promise.race([gone, wait(5000)]); }
              const failed = card.name;
              if (!nextCard()) throw new Error(`${failed} stopped answering, and there's no other graphics card to finish with.`);
              note = `${failed} stopped answering, so ${card.name} is finishing it.`;
              began = 0;
            }
            await wait(40);
          }
          drop(f); drop(path.join(small, nameOf(id, 'png')));
          lastNew = Date.now(); shown = id; fed++;
          if (!began) { began = fed; startedAt = Date.now(); }
          const did = fed - began, left = did >= 8 ? ((Date.now() - startedAt) / did) * (total - fed) / 1000 : null;
          onProgress({ stage: 'Sharpening', pct: Math.min(99, (fed / total) * 100), left, done: fed, total, card: card.name, note });
        }
        if (!enc.stdin.write(buf)) await Promise.race([new Promise((r) => enc.stdin.once('drain', r)), encClosed]);
      }
      onProgress({ stage: 'Adding the sound', pct: 99, left: null, card: card.name, note });
      enc.stdin.end(); await encClosed;
      if (job.cancelled) return { ok: false, cancelled: true };
      if (encCode !== 0) throw new Error(`Couldn't save the video. ${encErr.trim().split('\n').pop()}`);
      if (fs.existsSync(out)) throw new Error('A video with that name appeared while this one was being made.');
      fs.renameSync(part, out);
      return { ok: true, file: out, name: path.basename(out), frames: order.length, unique: total, card: card.name, note, width: p.width, height: p.height };
    } catch (e) {
      return job.cancelled ? { ok: false, cancelled: true } : { ok: false, error: e.message };
    } finally {
      const left = [...job.kids].map((k) => new Promise((r) => { k.once('close', r); try { k.kill(); } catch { r(); } }));
      await Promise.race([Promise.all(left), wait(4000)]);
      try { fs.rmSync(part, { force: true, maxRetries: 8, retryDelay: 150 }); } catch { /* still held; it is never shown as a render */ }
      try { tidy(dir); } catch { /* the computer clears its temporary folder */ }
    }
  })();
  return job;
}

module.exports = { run, findTool, probe, plan, sample, start, readCards };
