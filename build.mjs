#!/usr/bin/env node
// Builds dist/index.html: one static, read-only file with the styles, code and data inlined.
// Opens straight from disk (file://) or from any static host. No server, no forms, no writes.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { loadDb, readChangelog, ROOT } from './lib/store.mjs';
import { validateDb } from './lib/schema.mjs';
import { outline } from './lib/verify.mjs';

const read = (p) => readFile(join(ROOT, p), 'utf8');
// Turn the ES modules into one script: drop imports, keep declarations.
const unmodule = (src) => src.replace(/^import[^;]+;\s*$/gm, '').replace(/^export (?=(async )?function|const|let|class)/gm, '');

const db = await loadDb();
const issues = validateDb(db);
const changelog = (await readChangelog(60)).map(({ at, by, action, collection, id, note }) => ({ at, by, action, collection, id, note }));
const frontier = JSON.parse(await read('data/frontier.json'));
// Chapter outlines for works with a parsed public-domain text (drives the chapter map).
const outlines = {};
for (const t of JSON.parse(await read('data/texts.json'))) {
  if (t.no_map) continue;
  try { const o = await outline(t); if (o.units.length > 3) outlines[t.work] = { ...o, text: t.id, edition: `${t.title}, tr. ${t.translator}` }; } catch { /* text not cached: no map */ }
}
const checkedAt = db.verifications.map((v) => v.ran_at).sort().pop() || '—';
const snap = { ...db, issues, changelog, frontier, outlines, meta: { built_at: new Date().toISOString().slice(0, 10), checked_at: checkedAt } };

const code = [await read('lib/schema.mjs'), await read('lib/graph.mjs'), await read('public/app.js')].map(unmodule).join('\n');
let html = await read('public/index.html');
const css = await read('public/styles.css');
html = html.replace('<link rel="stylesheet" href="/styles.css">', () => `<style>\n${css}</style>`);
html = html.replace('<script type="module" src="/app.js"></script>', () =>
  `<script id="data" type="application/json">${JSON.stringify(snap).replace(/</g, '\\u003c')}</script>\n  <script>\n(() => {\n${code}\n})();\n  </script>`);
await mkdir(join(ROOT, 'dist'), { recursive: true });
await writeFile(join(ROOT, 'dist', 'index.html'), html);
const errors = issues.filter((i) => i.level === 'error').length;
console.log(`dist/index.html · ${(html.length / 1024).toFixed(0)} KB · ${db.links.length} references · ${db.verifications.length} checks · ${errors} validator errors`);
if (errors) process.exitCode = 1;
