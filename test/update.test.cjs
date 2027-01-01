// Checks the updater against a pretend GitHub on this computer. Downloads nothing real. Run: node test/update.test.cjs
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const u = require('../src/main/update');
let bad = 0; const ok = (what, good, more = '') => { console.log(good ? '  ok  ' : ' FAIL ', what, good ? '' : more); if (!good) bad++; };
(async () => {
  const data = crypto.randomBytes(3e6), sum = crypto.createHash('sha256').update(data).digest('hex'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shotline-update-'));
  let release = null, status = 200, mode = 'good', hits = 0;
  const srv = http.createServer((q, s) => {
    if (q.url === '/latest') { s.statusCode = status; return s.end(typeof release === 'string' ? release : JSON.stringify(release)); }
    hits++;
    if (mode === '404') { s.statusCode = 404; return s.end(); }
    if (mode === 'damaged') { const d = Buffer.from(data); d[9] ^= 1; return s.end(d); }
    if (mode === 'long') return s.end(Buffer.concat([data, data]));
    if (mode === 'cut') { s.setHeader('Content-Length', data.length); s.write(data.subarray(0, 1e6)); return setTimeout(() => s.destroy(), 50); }
    if (mode === 'stuck') { s.write(data.subarray(0, 1e6)); return; }
    s.end(data);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/`, name = 'Shotline-Setup-0.2.0.exe';
  const make = (v, more = {}) => ({ tag_name: v, body: '## New in 0.2.0\r\n\r\n- **One.** See [this](http://x) `now`.\r\n- Two\r\n\r\n## Which download\r\n- no', assets: [{ name, size: data.length, digest: `sha256:${sum}`, browser_download_url: `${base}f/${name}`, ...more }] });
  const look = (current = '0.1.9', more = {}) => u.look({ current, url: `${base}latest`, files: `${base}f/`, platform: 'win32', arch: 'x64', wait: 2000, ...more });
  ok('compares versions as numbers', u.newer('0.1.10', '0.1.9') && u.newer('1.0.0', '0.9.9') && !u.newer('0.1.9', '0.1.9') && !u.newer('0.1.8', '0.1.9') && !u.newer('junk', '0.1.9'));
  ok('names match the real release files', u.fileFor('0.1.8', 'win32', 'x64') === 'Shotline-Setup-0.1.8.exe' && u.fileFor('0.1.8', 'darwin', 'arm64') === 'Shotline-0.1.8-arm64.dmg' && u.fileFor('0.1.8', 'darwin', 'x64') === 'Shotline-0.1.8-x64.dmg' && u.fileFor('0.1.8', 'linux', 'x64') === 'Shotline-0.1.8-x86_64.AppImage' && u.fileFor('0.1.8', 'linux', 'arm64') === null);
  release = make('v0.2.0'); let r = await look();
  ok('finds a newer version, its file and its news', r.ok && r.newer && r.file && r.file.sha256 === sum && r.news.join('|') === 'One. See this now.|Two', JSON.stringify(r));
  const file = r.file;
  release = make('v0.1.9'); r = await look(); ok('same version: nothing to do', r.ok && !r.newer);
  release = make('v0.2.0', { digest: null }); r = await look(); ok('no fingerprint: not offered as a download', r.newer && !r.file);
  release = make('v0.2.0', { browser_download_url: 'https://example.com/x.exe' }); r = await look(); ok('file from another site: refused', r.newer && !r.file);
  release = make('v0.2.0', { name: 'other.dmg' }); r = await look(); ok('no file for this computer yet', r.newer && !r.file);
  release = 'not json'; r = await look(); ok('nonsense answer: a clear message', !r.ok && !!r.error);
  release = {}; status = 403; r = await look(); ok('GitHub busy: a clear message', !r.ok && /busy/.test(r.error)); status = 200;
  r = await look('0.1.9', { url: 'http://127.0.0.1:1/' }); ok('no internet: a clear message', !r.ok && /reach/.test(r.error));
  const rel = (v, more = {}) => ({ tag_name: v, assets: [{ name: `Shotline-Setup-${v.slice(1)}.exe`, size: data.length, digest: `sha256:${sum}`, browser_download_url: `${base}f/Shotline-Setup-${v.slice(1)}.exe` }], ...more });
  const backTo = async (list, current = '0.3.0') => { release = list; return u.lookBack({ current, list: `${base}latest`, files: `${base}f/`, platform: 'win32', arch: 'x64', wait: 2000 }); };
  r = await backTo([rel('v0.1.10'), rel('v0.4.0'), rel('v0.3.0'), rel('v0.2.10'), rel('v0.2.9')]); ok('going back: the version just before this one', r.ok && r.version === '0.2.10' && r.file.sha256 === sum, JSON.stringify(r));
  r = await backTo([rel('v0.2.2', { draft: true }), rel('v0.2.1', { assets: [] }), rel('v0.2.0')]); ok('going back: skips drafts and versions with no file', r.version === '0.2.0');
  r = await backTo([rel('v0.1.8'), rel('v0.1.9')], '0.1.9'); ok("going back: never to one that can't update itself", !r.ok && /no earlier/.test(r.error));
  r = await backTo({}); ok('going back: nonsense answer, a clear message', !r.ok && !!r.error); release = make('v0.2.0');
  const left = () => fs.readdirSync(dir).join();
  for (const m of ['404', 'damaged', 'long', 'cut', 'stuck']) { mode = m; const x = await u.download(file, dir, { stall: 700 }).done; ok(`${m} download: refused, nothing left behind`, !x.ok && !!x.error && left() === '', JSON.stringify([x, left()])); }
  mode = 'stuck'; let d = u.download(file, dir); setTimeout(() => d.cancel(), 300); r = await d.done; ok('cancel: stops, nothing left behind', r.cancelled && left() === '', left());
  mode = 'good'; const seen = []; r = await u.download(file, dir, { onProgress: (p) => seen.push(p) }).done;
  ok('good download: saved whole, with progress', r.ok && fs.readFileSync(r.path).equals(data) && seen.at(-1) === 1 && left() === name, JSON.stringify(r));
  hits = 0; r = await u.download(file, dir).done; ok('already downloaded: not fetched again', r.ok && hits === 0);
  srv.closeAllConnections(); srv.close(); fs.rmSync(dir, { recursive: true, force: true });
  if (process.argv.includes('--real')) { r = await u.look({ current: '0.1.0' }); ok('the real GitHub answers', r.ok && r.newer && !!r.file, JSON.stringify(r)); console.log(r.version, r.file, r.news); }
  console.log(bad ? `${bad} failed` : 'all ok'); process.exit(bad ? 1 : 0);
})();
