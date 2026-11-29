// Weekly source watcher. Fetches every official source TradePath relies on,
// fingerprints its text, and reports which ones changed since last run.
// Usage: node check-sources.mjs            -> prints changes, exit 0
//        node check-sources.mjs --update   -> also rewrites source-hashes.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCES } from './src/data.js';

const root = dirname(fileURLToPath(import.meta.url));
const file = join(root, 'source-hashes.json');
const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const update = process.argv.includes('--update');

function normalize(body, type) {
  if (type.includes('pdf')) return body; // raw bytes
  return body.toString('utf8')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const next = {};
const changed = [];
const failed = [];
for (const [key, s] of Object.entries(SOURCES)) {
  try {
    const res = await fetch(s.url, { headers: { 'User-Agent': 'TradePath source checker' }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const buf = Buffer.from(await res.arrayBuffer());
    const hash = createHash('sha256').update(normalize(buf, res.headers.get('content-type') || '')).digest('hex').slice(0, 16);
    next[key] = hash;
    if (old[key] && old[key] !== hash) changed.push(key);
  } catch (e) {
    next[key] = old[key];
    failed.push(`${key} (${e.message})`);
  }
}

const lines = [];
if (changed.length) lines.push('Changed since last check:', ...changed.map((k) => `- [ ] ${SOURCES[k].label} — ${SOURCES[k].url}`));
if (failed.length) lines.push('', 'Could not fetch:', ...failed.map((f) => `- ${f}`));
console.log(lines.length ? lines.join('\n') : 'No changes.');
if (update) writeFileSync(file, JSON.stringify(next, null, 2) + '\n');
if (process.env.GITHUB_OUTPUT) {
  writeFileSync(process.env.GITHUB_OUTPUT, `changed=${changed.length}\n`, { flag: 'a' });
  writeFileSync(join(root, '.source-report.md'), lines.join('\n') + '\n');
}
