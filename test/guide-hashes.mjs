// Records every AI guide (AGENTS.md, CLAUDE.md) Shotline has ever shipped, so an installed copy can tell an
// untouched old guide (safe to replace with the new one) from one the person edited (left alone).
// Run after committing a change to a guide: node test/guide-hashes.mjs
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 26 });
const hash = (t) => crypto.createHash('sha256').update(t.replace(/\r\n/g, '\n')).digest('hex');
const seen = new Set();
for (const c of git('log', '--format=%H', '--all', '--', 'projects').split('\n').filter(Boolean))
  for (const f of git('ls-tree', '-r', '--name-only', c, 'projects').split('\n').filter((f) => /(AGENTS|CLAUDE)\.md$/.test(f)))
    seen.add(hash(git('show', `${c}:${f}`)));
fs.writeFileSync(new URL('../src/main/old-guides.json', import.meta.url), JSON.stringify([...seen].sort(), null, 1) + '\n');
console.log(`${seen.size} guide versions recorded`);
