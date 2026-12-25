// Puts Real-ESRGAN (by Xintao Wang and contributors, see THIRD-PARTY.md) into src/vendor/real-esrgan, so the installer carries it
// and "Make it 1080p" works straight away. Only the program and the small video model Shotline uses are kept.
// Runs before an installer is built. The download is checked against a known fingerprint.
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BUILDS = {
  win32: ['windows', 'abc02804e17982a3be33675e4d471e91ea374e65b70167abc09e31acb412802d', ['realesrgan-ncnn-vulkan.exe', 'vcomp140.dll']],
  darwin: ['macos', 'e0ad05580abfeb25f8d8fb55aaf7bedf552c375b5b4d9bd3c8d59764d2cc333a', ['realesrgan-ncnn-vulkan']], // Apple chip and Intel in one
  linux: ['ubuntu', 'e5aa6eb131234b87c0c51f82b89390f5e3e642b7b70f2b9bbe95b6a285a40c96', ['realesrgan-ncnn-vulkan']]
};
const build = BUILDS[process.platform];
if (!build) { console.log(`No Real-ESRGAN for ${process.platform}; the app will offer to find one.`); process.exit(0); }
const [name, sha, programs] = build;
const to = fileURLToPath(new URL('../src/vendor/real-esrgan/', import.meta.url)), stamp = path.join(to, 'from.txt');
if (fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8').includes(sha)) { console.log('Real-ESRGAN is already here.'); process.exit(0); }

const url = `https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesrgan-ncnn-vulkan-20220424-${name}.zip`;
const res = await fetch(url);
if (!res.ok) throw new Error(`Couldn't download Real-ESRGAN (${res.status}).`);
const zip = Buffer.from(await res.arrayBuffer());
if (crypto.createHash('sha256').update(zip).digest('hex') !== sha) throw new Error("The Real-ESRGAN download isn't the file Shotline expects. Stopping.");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'real-esrgan-'));
try {
  fs.writeFileSync(path.join(tmp, 'a.zip'), zip);
  if (process.platform === 'win32') execFileSync(path.join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-xf', 'a.zip'], { cwd: tmp });
  else execFileSync('unzip', ['-q', 'a.zip'], { cwd: tmp });
  fs.rmSync(to, { recursive: true, force: true }); fs.mkdirSync(path.join(to, 'models'), { recursive: true });
  for (const f of programs) { fs.copyFileSync(path.join(tmp, f), path.join(to, f)); fs.chmodSync(path.join(to, f), 0o755); }
  for (const f of fs.readdirSync(path.join(tmp, 'models'))) if (f.startsWith('realesr-animevideov3-')) fs.copyFileSync(path.join(tmp, 'models', f), path.join(to, 'models', f));
  fs.writeFileSync(stamp, `${url}\nsha256 ${sha}\nReal-ESRGAN by Xintao Wang and contributors. Licenses: see the licenses folder and THIRD-PARTY.md.\n`);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
console.log('Real-ESRGAN added to src/vendor/real-esrgan');
