// Looks for a newer Shotline on GitHub and downloads its installer, so nobody has to visit the page.
// The download is only kept if its fingerprint (SHA-256) matches the one GitHub lists for that file.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REPO = 'soulinthehole425-tech/shotline';
const LATEST = `https://api.github.com/repos/${REPO}/releases/latest`;
const LIST = `https://api.github.com/repos/${REPO}/releases?per_page=50`;
const FILES = `https://github.com/${REPO}/releases/download/`;
const PAGE = `https://github.com/${REPO}/releases/latest`;

const NONSENSE = "GitHub's answer didn't make sense. Try again later.";

const parts = (v) => { const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(v || '').trim()); return m ? m.slice(1).map(Number) : null; };
function newer(a, b) {
  const x = parts(a), y = parts(b);
  if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}
// The installer for this computer, by the names our releases use.
function fileFor(version, platform = process.platform, arch = process.arch) {
  if (platform === 'win32') return `Shotline-Setup-${version}.exe`;
  if (platform === 'darwin') return `Shotline-${version}-${arch === 'arm64' ? 'arm64' : 'x64'}.dmg`;
  if (platform === 'linux' && arch === 'x64') return `Shotline-${version}-x86_64.AppImage`;
  return null;
}
// The "New in" bullets from the release notes, as plain text.
function newsOf(body) {
  const m = /^##\s*New in[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/m.exec(String(body || '').replace(/\r/g, ''));
  if (!m) return [];
  return m[1].split('\n').filter((l) => /^\s*[-*]\s/.test(l)).slice(0, 8)
    .map((l) => l.replace(/^\s*[-*]\s+/, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*|`/g, '').trim().slice(0, 300));
}

// Asks GitHub. Gives { d } or { error }.
async function ask(fetch, url, wait) {
  let r;
  try { r = await fetch(url, { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(wait) }); }
  catch { return { error: "Couldn't reach GitHub. Check your internet and try again." }; }
  if (r.status === 403 || r.status === 429) return { error: 'GitHub is busy right now. Try again in an hour.' };
  if (!r.ok) return { error: `GitHub answered with an error (${r.status}). Try again later.` };
  try { return { d: await r.json() }; } catch { return { error: NONSENSE }; }
}
// This computer's installer in a release, if GitHub lists its fingerprint.
function pick(d, version, files, platform, arch) {
  const name = fileFor(version, platform, arch), a = (d.assets || []).find((x) => x.name === name), sum = a && /^sha256:([0-9a-f]{64})$/i.exec(a.digest || '');
  return a && sum && a.size > 0 && String(a.browser_download_url).startsWith(files) ? { name, size: a.size, sha256: sum[1].toLowerCase(), url: a.browser_download_url } : null;
}
async function look({ current, fetch = globalThis.fetch, url = LATEST, files = FILES, platform, arch, wait = 15000 }) {
  const { d, error } = await ask(fetch, url, wait);
  if (error) return { ok: false, error };
  const p = parts(d && d.tag_name);
  if (!p) return { ok: false, error: NONSENSE };
  const version = p.join('.');
  if (!newer(version, current)) return { ok: true, newer: false, version };
  return { ok: true, newer: true, version, news: newsOf(d.body), file: pick(d, version, files, platform, arch) };
}
// The version before this one. Nothing older than the first that could update itself, or there'd be no button to come forward again.
async function lookBack({ current, fetch = globalThis.fetch, list = LIST, files = FILES, oldest = '0.1.9', platform, arch, wait = 15000 }) {
  const { d, error } = await ask(fetch, list, wait);
  if (error) return { ok: false, error };
  if (!Array.isArray(d)) return { ok: false, error: NONSENSE };
  const all = d.filter((x) => x && !x.draft && !x.prerelease && parts(x.tag_name)).map((x) => ({ version: parts(x.tag_name).join('.'), x }))
    .filter((e) => newer(current, e.version) && !newer(oldest, e.version)).sort((a, b) => (newer(a.version, b.version) ? -1 : 1));
  for (const { version, x } of all) { const file = pick(x, version, files, platform, arch); if (file) return { ok: true, version, file }; }
  return { ok: false, error: "There's no earlier version to go back to." };
}

const hashOf = (f) => new Promise((ok, no) => { const h = crypto.createHash('sha256'); fs.createReadStream(f).on('data', (c) => h.update(c)).on('end', () => ok(h.digest('hex'))).on('error', no); });

// Starts the download. Returns { cancel, done }; done gives { ok, path } or { ok: false, cancelled, error }.
function download(file, dir, { fetch = globalThis.fetch, onProgress = () => {}, stall = 45000 } = {}) {
  const ctl = new AbortController(), to = path.join(dir, path.basename(file.name)), part = `${to}.part`;
  let cancelled = false, stuck = false, timer = null;
  const alive = () => { clearTimeout(timer); timer = setTimeout(() => { stuck = true; ctl.abort(); }, stall); };
  const run = async () => {
    let out = null;
    try {
      fs.mkdirSync(dir, { recursive: true });
      if (fs.existsSync(to) && fs.statSync(to).size === file.size && await hashOf(to) === file.sha256) return { ok: true, path: to }; // got it earlier
      if (cancelled) return { ok: false, cancelled: true };
      alive();
      const r = await fetch(file.url, { signal: ctl.signal });
      if (!r.ok || !r.body) return { ok: false, error: `GitHub couldn't send the file (${r.status}). Try again later.` };
      const hash = crypto.createHash('sha256'); let got = 0;
      out = await fs.promises.open(part, 'w');
      for await (const chunk of r.body) {
        alive(); got += chunk.length;
        if (got > file.size) break;
        hash.update(chunk); await out.writeFile(chunk); onProgress(got / file.size);
      }
      await out.close(); out = null;
      if (cancelled) return { ok: false, cancelled: true };
      if (got !== file.size || hash.digest('hex') !== file.sha256) return { ok: false, error: "The download arrived damaged, so Shotline threw it away. Try again." };
      fs.rmSync(to, { force: true }); fs.renameSync(part, to);
      return { ok: true, path: to };
    } catch (e) {
      if (cancelled) return { ok: false, cancelled: true };
      if (e.code === 'ENOSPC') return { ok: false, error: "There isn't enough free space for the update." };
      return { ok: false, error: stuck ? 'The download stopped moving. Check your internet and try again.' : e.code && /^E(ACCES|PERM|BUSY)$/.test(e.code) ? `Couldn't save the update: ${e.message}` : 'The download was cut off. Check your internet and try again.' };
    } finally {
      clearTimeout(timer);
      if (out) await out.close().catch(() => {});
      fs.rmSync(part, { force: true, maxRetries: 5, retryDelay: 100 });
    }
  };
  return { cancel: () => { cancelled = true; ctl.abort(); }, done: run() };
}

module.exports = { look, lookBack, download, newer, fileFor, newsOf, hashOf, PAGE };
