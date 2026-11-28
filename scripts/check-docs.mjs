// Checks that every image, relative link and #anchor in the Markdown files
// resolves, and that every [[Wiki Link]] has a page in docs/wiki.
// Usage: node scripts/check-docs.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = 'https://github.com/CodeNKoffee/khor/raw/main/';
const WIKI_URL = 'https://github.com/CodeNKoffee/khor/wiki/';
let problems = 0;
const fail = (file, msg) => { problems++; console.log(`✗ ${path.relative(ROOT, file)}: ${msg}`); };

// GitHub-style heading slugs.
const slug = (h) => h.trim().toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
const anchorsOf = (md) => new Set([...md.matchAll(/^#{1,6}\s+(.+)$/gm)].map(m => slug(m[1])));

const files = ['README.md', 'CONTRIBUTING.md', 'CHANGELOG.md', 'SECURITY.md', 'CODE_OF_CONDUCT.md', '.github/PULL_REQUEST_TEMPLATE.md']
  .map(f => path.join(ROOT, f));
const wikiDir = path.join(ROOT, 'docs/wiki');
const wikiFiles = fs.readdirSync(wikiDir).filter(f => f.endsWith('.md')).map(f => path.join(wikiDir, f));
const wikiPages = new Set(wikiFiles.map(f => path.basename(f, '.md')));

for (const file of [...files, ...wikiFiles]) {
  const md = fs.readFileSync(file, 'utf8');
  const own = anchorsOf(md);
  const targets = [
    ...[...md.matchAll(/!?\[[^\]]*\]\(([^)\s]+)\)/g)].map(m => m[1]),
    ...[...md.matchAll(/(?:src|srcset|href)="([^"]+)"/g)].map(m => m[1]),
  ];
  for (const t of targets) {
    if (t.startsWith(RAW)) {
      if (!fs.existsSync(path.join(ROOT, t.slice(RAW.length)))) fail(file, `missing ${t}`);
    } else if (t.startsWith(WIKI_URL)) {
      const page = t.slice(WIKI_URL.length).split('#')[0];
      if (page && !wikiPages.has(page)) fail(file, `no wiki page for ${t}`);
    } else if (t.startsWith('#')) {
      if (!own.has(t.slice(1))) fail(file, `no heading for ${t}`);
    } else if (!/^(https?:|mailto:)/.test(t)) {
      const p = path.join(path.dirname(file), t.split('#')[0]);
      if (!fs.existsSync(p)) fail(file, `missing ${t}`);
    }
  }
  for (const m of md.matchAll(/\[\[([^\]]+)\]\]/g)) {
    if (!wikiPages.has(m[1].trim().replace(/ /g, '-'))) fail(file, `no wiki page for [[${m[1]}]]`);
  }
}

console.log(problems ? `\n${problems} problem(s).` : '✓ All links, images, anchors and wiki pages resolve.');
process.exit(problems ? 1 : 0);
