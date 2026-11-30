import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const banned = [
  /1[3-9]\d{9}/,
  new RegExp('(^|[^\\w.+-: \\/])[\\w.+-]+@[\\w.-]+\\.[A-Za-z]{2,}\\b'),
  new RegExp('(^|[^A-Za-z0-9])[A-Za-z]:[\\\\\\/](?!Users\\\\<you>)'),
  new RegExp('\\/Users\\/(?!<you>)[^\\/]+'),
];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name === '.git' || name === 'node_modules' || name === 'lib') continue;
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(ts|tsx|mjs|js|json|md|yml)$/.test(name)) out.push(p);
  }
  return out;
}

let failures = 0;
for (const file of walk(root)) {
  const text = readFileSync(file, 'utf8');
  for (const re of banned) {
    if (re.test(text)) {
      console.error(`possible PII in ${file}: ${re}`);
      failures += 1;
    }
  }
}
if (failures > 0) process.exit(1);
console.log('PII scan passed.');
