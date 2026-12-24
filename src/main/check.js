// Check my pictures: a free AI on this computer (Ollama) looks at each picture for the mistakes Kling makes most,
// such as a metal arm on the wrong side, an extra person or too many fingers.
// The AI only says what it sees, in a few letters. Working out the character's own left and right is done here, because AIs get that wrong.
const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const HOST = 'http://127.0.0.1:11434';
// Best first, from tests on Shotline's own pictures. Qwen 4 35B is about three times faster (9 seconds a picture on a 6 GB card)
// but miscounts Mara's fingers and raised a false alarm, so Qwen 3.8 goes first.
const MODELS = [/^qwen3\.8:27b$/, /^qwen3\.8:27b/, /^qwen4:35b/];
const STALL_MS = 240000;
const OTHER = { L: 'R', R: 'L' };

const CHARACTERS = {
  menace: {
    name: 'Menace', look: 'the man with short dark hair',
    ask: [
      ['facing', "Which way is his body turned? C = we see his front. B = we see his back, even over his shoulder. L = side view, turned toward the left edge of the picture. R = side view, turned toward the right edge. T = we look straight down on him from above.", /^[CBLRT]$/],
      ['metal', 'How many of his arms can you see that are robotic metal? 0, 1 or 2.', /^[0-2]$/],
      ['near', "One of his arms or shoulders is nearest to the camera. Is that one robotic metal, or bare human skin? METAL or SKIN. X if you can't tell.", /^(METAL|SKIN|X)$/],
      ['side', 'Is his metal arm on the left or right side of his body as we see it in the picture? L or R. X if none.', /^[LRX]$/]
    ],
    judge(a) {
      if (a.metal === '2') return { bad: 'Both of his arms look metal. Only his right arm should be.' };
      if (a.facing === 'T') return { note: 'Seen from above, so check yourself that the metal arm is his right one.' };
      const own = a.facing === 'L' || a.facing === 'R'
        ? (a.near === 'METAL' ? a.facing : a.near === 'SKIN' ? OTHER[a.facing] : null) // side on, the near arm is on the side he faces
        : a.metal === '0' ? 'none' : a.facing === 'B' ? a.side : OTHER[a.side];
      if (own === 'none') return { note: 'No metal arm in view. That is right only if his right arm is hidden.' };
      if (own === 'L') return { bad: a.metal === '0' ? 'His near arm is his right one, and it looks like bare skin. It should be metal.' : 'The metal arm looks like his left one. It should be his right.' };
      return own === 'R' ? {} : { note: "Couldn't tell which arm is metal. Have a look yourself." };
    }
  },
  mara: {
    name: 'Mara', look: 'the woman with dark braids',
    ask: [
      ['facing', 'Which way is her body turned? C = we see her front. B = we see her back. L = side view, turned toward the left edge of the picture. R = side view, turned toward the right edge. T = we look straight down on her from above.', /^[CBLRT]$/],
      ['handL', 'Her hand nearer the LEFT edge of the picture: count its digits one by one, thumb included. X if it is hidden, blurry or a fist.', /^([0-9]|X)$/],
      ['handR', 'Her hand nearer the RIGHT edge of the picture: count its digits the same way. X if it is hidden, blurry or a fist.', /^([0-9]|X)$/]
    ],
    judge(a) {
      const n = { L: a.handL === 'X' ? 0 : +a.handL, R: a.handR === 'X' ? 0 : +a.handR };
      if (n.L > 5 || n.R > 5) return { bad: `One of her hands looks like it has ${Math.max(n.L, n.R)} digits.` };
      if (!n.L && !n.R) return {};
      if (/[LRT]/.test(a.facing)) return { note: 'From this angle Shotline can\'t tell her hands apart, so check her right hand yourself: thumb and two fingers only.' };
      const right = a.facing === 'C' ? n.L : n.R;
      return right > 3 ? { bad: `Her right hand looks like it has ${right} digits. It should have 3: thumb, index and middle.` } : {};
    }
  }
};

function question(who) {
  const lines = ['Answer these about the picture. Only report what you can see.', '1. How many people or bodies are there, counting anyone lying down or partly hidden? A number.'];
  const keys = [['people', /^\d+$/]];
  for (const id of who) {
    const c = CHARACTERS[id];
    lines.push(`Now only ${c.look}:`);
    for (const [key, text, ok] of c.ask) { keys.push([`${id}.${key}`, ok]); lines.push(`${keys.length}. ${text}`); }
  }
  lines.push(keys.length > 1 ? `Reply with only the ${keys.length} answers on one line, separated by spaces.` : 'Reply with only the number.');
  // The AI can only answer in this exact pattern, so it never drifts into a paragraph.
  const pattern = `^${keys.map(([, ok]) => ok.source.replace(/^\^|\$$/g, '').replace('\\d+', '[0-9]{1,2}')).join(' ')}$`;
  return { text: lines.join('\n'), keys, format: { type: 'string', pattern } };
}

// The answer is one short line, "2 C 1 S L". Anything else counts as "couldn't tell", never as a pass.
function readAnswer(reply, keys) {
  const parts = String(reply).replace(/"/g, ' ').trim().toUpperCase().replace(/[,;]+/g, ' ').replace(/\b\d+[.:)]\s*/g, '').split(/\s+/);
  if (parts.length !== keys.length || parts.some((p, i) => !keys[i][1].test(p))) return null;
  return Object.fromEntries(keys.map(([k], i) => [k, parts[i]]));
}

// The same answers for the picture seen in a mirror.
const mirrored = (a) => a && Object.fromEntries(Object.entries(a).map(([k, v]) => [k.replace(/hand([LR])$/, (_m, s) => `hand${OTHER[s]}`), /\.(facing|side)$/.test(k) ? OTHER[v] || v : v]));
// Two looks that both find a mistake count. A mistake only one of them saw becomes "look yourself".
function settle(one, two) {
  if (two.verdict === 'bad') return one;
  return { verdict: 'unsure', bad: [], notes: one.bad.map((t) => `Two looks disagreed on this: ${t}`).concat(one.notes) };
}

function judge(who, people, a) {
  if (!a) return { verdict: 'unsure', bad: [], notes: ["The AI's answer didn't make sense. Have a look at this one yourself."] };
  const bad = [], notes = [], count = +a.people;
  if (people && count !== people) bad.push(`Counted ${count} ${count === 1 ? 'person' : 'people'}. You said ${people}.`);
  for (const id of who) {
    const c = CHARACTERS[id], r = c.judge(Object.fromEntries(c.ask.map(([k]) => [k, a[`${id}.${k}`]])));
    if (r.bad) bad.push(`${c.name}: ${r.bad}`);
    if (r.note) notes.push(`${c.name}: ${r.note}`);
  }
  return { verdict: bad.length ? 'bad' : notes.length ? 'unsure' : 'good', bad, notes };
}

function call(host, route, body, { signal, timeout = STALL_MS } = {}) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request(host + route, { method: data ? 'POST' : 'GET', signal, timeout, headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {} }, (res) => {
      const out = [];
      res.on('data', (d) => out.push(d));
      res.on('error', reject);
      res.on('end', () => {
        let j = null; try { j = JSON.parse(Buffer.concat(out).toString()); } catch { /* handled below */ }
        if (res.statusCode === 200 && j) resolve(j); else reject(new Error((j && j.error) || `The AI answered with error ${res.statusCode}.`));
      });
    });
    req.on('timeout', () => req.destroy(new Error('The AI stopped answering.')));
    req.on('error', reject);
    req.end(data || undefined);
  });
}

function findOllama() {
  const exe = process.platform === 'win32' ? 'ollama.exe' : 'ollama';
  const dirs = [...(process.env.PATH || '').split(path.delimiter), process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs', 'Ollama'), '/usr/local/bin', '/opt/homebrew/bin', '/Applications/Ollama.app/Contents/Resources'];
  return dirs.filter(Boolean).map((d) => path.join(d, exe)).find((f) => fs.existsSync(f)) || null;
}
const up = (host) => call(host, '/api/version', null, { timeout: 2000 }).then(() => true, () => false);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Uses Ollama if it is already open. Otherwise starts it, and stop() closes only what was started here.
async function connect(host = HOST) {
  if (await up(host)) return { ok: true, stop() {} };
  const exe = findOllama();
  if (!exe) return { ok: false, missing: 'ollama', error: 'Shotline needs Ollama, the free program that runs AIs on your computer.' };
  const p = spawn(exe, ['serve'], { stdio: 'ignore', windowsHide: true, env: { ...process.env, OLLAMA_NOPRUNE: '1' } }); // never clears a half-finished download
  let gone = false; p.on('error', () => { gone = true; }); p.on('exit', () => { gone = true; });
  const stop = () => {
    if (gone) return; gone = true;
    if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(p.pid), '/T', '/F'], { windowsHide: true }); else p.kill();
  };
  for (let i = 0; i < 40 && !gone; i++) { if (await up(host)) return { ok: true, stop }; await wait(500); }
  if (await up(host)) return { ok: true, stop() {} }; // someone else opened it at the same moment
  stop();
  return { ok: false, error: "Ollama didn't start. Open it yourself, then try again." };
}
// The AIs Ollama has open right now, which means someone may be chatting with one.
const loaded = async (host = HOST) => ((await call(host, '/api/ps', null, { timeout: 5000 }).catch(() => ({}))).models || []).map((m) => m.name);
async function pickModel(host = HOST) {
  const names = ((await call(host, '/api/tags', null, { timeout: 15000 })).models || []).map((m) => m.name);
  for (const want of MODELS) { const hit = names.find((n) => want.test(n)); if (hit) return hit; }
  return null;
}

// pictures: [{ id, jpeg }] where jpeg(mirror) gives the picture as base64, flipped left to right if asked. Results arrive one by one through onResult.
function start({ host = HOST, pictures, who, people, anyway, onProgress, onResult }) {
  const stop = new AbortController(), q = question(who);
  let link = null;
  const work = async () => {
    onProgress({ stage: 'Opening the AI', done: 0 });
    link = await connect(host);
    if (stop.signal.aborted && link.ok) { link.stop(); return { ok: false, cancelled: true }; }
    if (!link.ok) return link;
    let model = null, theirs = [];
    try {
      theirs = await loaded(host);
      if (theirs.length && !anyway) return { ok: false, busy: theirs[0], error: `Ollama has ${theirs[0]} open. If you are chatting with it, checking will interrupt the chat.` };
      model = await pickModel(host);
      if (!model) return { ok: false, missing: 'model', error: 'Ollama has no picture-reading AI that Shotline has tested. Qwen 3.8 27B (18 GB) works well.' };
      const times = [];
      for (let i = 0; i < pictures.length; i++) {
        if (stop.signal.aborted) break;
        const pace = times.length > 1 ? times.slice(1).reduce((s, x) => s + x, 0) / (times.length - 1) : null; // the first one includes loading the AI
        onProgress({ stage: i ? 'Checking' : 'Loading the AI and checking', done: i, model, left: pace ? pace * (pictures.length - i) : null });
        const t = Date.now();
        const look = async (mirror) => { const r = await call(host, '/api/chat', { model, stream: false, think: false, keep_alive: '5m', format: q.format, options: { temperature: 0, num_predict: 40, num_ctx: 2048 }, messages: [{ role: 'user', content: q.text, images: [await pictures[i].jpeg(mirror)] }] }, { signal: stop.signal });
          const a = readAnswer(r.message && r.message.content, q.keys); return { ...judge(who, people, mirror ? mirrored(a) : a), saw: a }; };
        let found = await look(false);
        if (found.verdict === 'bad') found = { ...settle(found, await look(true)), saw: found.saw };
        times.push((Date.now() - t) / 1000);
        onResult(pictures[i].id, found);
      }
      return stop.signal.aborted ? { ok: false, cancelled: true } : { ok: true, model };
    } finally {
      if (model && !theirs.includes(model)) await call(host, '/api/generate', { model, keep_alive: 0 }, { timeout: 8000 }).catch(() => {}); // give the memory back
      link.stop();
    }
  };
  const done = work().catch((e) => (stop.signal.aborted ? { ok: false, cancelled: true } : { ok: false, error: e.message }));
  return { done, cancel: () => stop.abort(), quit: () => { stop.abort(); if (link && link.ok) link.stop(); } }; // quit: the app is closing, so don't wait
}

module.exports = { CHARACTERS, question, readAnswer, judge, mirrored, settle, start };
