#!/usr/bin/env node
// Command-line tools for the catalog. Run `node cli.mjs help`.
import { readFile } from 'node:fs/promises';
import { loadDb, upsert, remove } from './lib/store.mjs';
import { validateDb, indexDb, deriveStatus, COLLECTIONS } from './lib/schema.mjs';
import { readingPath } from './lib/graph.mjs';
import { runChecks } from './lib/verify.mjs';

const [cmd, ...args] = process.argv.slice(2);
const flag = (f) => args.includes(f);
const pos = args.filter((a) => !a.startsWith('--'));
const c = { red: (s) => `\x1b[31m${s}\x1b[0m`, yellow: (s) => `\x1b[33m${s}\x1b[0m`, dim: (s) => `\x1b[2m${s}\x1b[0m`, green: (s) => `\x1b[32m${s}\x1b[0m`, bold: (s) => `\x1b[1m${s}\x1b[0m` };

const HELP = `
Marginalia — catalog tools

  node cli.mjs validate [--urls] [--wikidata] [--strict]
      Check every record. --urls checks each source URL responds.
      --wikidata compares birth, death and publication years with Wikidata.
      --strict exits non-zero on warnings too.

  node cli.mjs wikidata-find [thinkers|works] [--apply]
      Suggest Wikidata ids for records that have none. --apply pins a thinker only
      when the hit is a person whose description or birth and death dates give the same years.

  node cli.mjs verify [link-id]
      Run the passage and source checks in data/checks.json; writes data/verifications.json.

  node cli.mjs read-before <work-id>
      The reading path for a work: what to read first, and why.

  node cli.mjs add <collection> <file.json | ->
      Add or replace records (one object or an array) from a file or stdin.
      Collections: ${COLLECTIONS.join(', ')}


  node cli.mjs delete <collection> <id>
  node cli.mjs stats
`;

async function validate() {
  const db = await loadDb();
  const issues = validateDb(db);
  if (flag('--urls')) issues.push(...(await checkUrls(db)));
  if (flag('--wikidata')) issues.push(...(await checkWikidata(db)));
  const by = { error: [], warning: [], info: [] };
  issues.forEach((i) => by[i.level].push(i));
  for (const level of ['error', 'warning', 'info']) {
    if (!by[level].length || (level === 'info' && !flag('--verbose'))) continue;
    const paint = level === 'error' ? c.red : level === 'warning' ? c.yellow : c.dim;
    console.log(paint(c.bold(`\n${level.toUpperCase()}S (${by[level].length})`)));
    for (const i of by[level]) console.log(`  ${paint('•')} ${i.collection}/${c.bold(i.id)} ${c.dim(i.field)}  ${i.message}`);
  }
  const idx = indexDb(db);
  const counts = {};
  db.links.forEach((l) => { const s = deriveStatus(l, idx); counts[s] = (counts[s] || 0) + 1; });
  console.log(`\n${COLLECTIONS.map((k) => `${db[k].length} ${k}`).join(' · ')}`);
  console.log(`links by status: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
  console.log(`${by.error.length ? c.red(`${by.error.length} errors`) : c.green('0 errors')} · ${by.warning.length} warnings · ${by.info.length} notes${flag('--verbose') ? '' : ' (show with --verbose)'}`);
  if (by.error.length || (flag('--strict') && by.warning.length)) process.exit(1);
}

async function checkUrls(db) {
  const out = [];
  const urls = db.sources.filter((s) => s.url);
  await Promise.all(urls.map(async (s) => {
    try {
      let r = await fetch(s.url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(12000) });
      if (r.status === 405 || r.status === 403) r = await fetch(s.url, { redirect: 'follow', signal: AbortSignal.timeout(12000) });
      if ([401, 403, 429].includes(r.status)) out.push({ level: 'info', collection: 'sources', id: s.id, field: 'url', message: `Site refuses automated checks (${r.status}); open it in a browser to confirm` });
      else if (!r.ok) out.push({ level: 'error', collection: 'sources', id: s.id, field: 'url', message: `URL returned ${r.status}` });
    } catch (e) {
      out.push({ level: 'warning', collection: 'sources', id: s.id, field: 'url', message: `URL unreachable (${e.cause?.code || e.name})` });
    }
  }));
  console.log(c.dim(`checked ${urls.length} URLs`));
  return out;
}

// Wikidata answers a burst of requests with 429 or an HTML "too many requests" page: back off and retry.
async function wikidataJson(url) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const r = await fetch(url, { headers: { 'User-Agent': 'marginalia/1.0 (catalog validator)' } });
    if (r.status !== 429 && (r.headers.get('content-type') || '').includes('json')) return r.json();
    await new Promise((ok) => setTimeout(ok, 10000 * (attempt + 1)));
  }
  throw new Error('Wikidata is rate-limiting; try again in a few minutes');
}

async function wikidataEntities(ids) {
  const res = {};
  for (let i = 0; i < ids.length; i += 40) {
    const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.slice(i, i + 40).join('|')}&props=claims|labels&languages=en&format=json`;
    Object.assign(res, (await wikidataJson(url)).entities);
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  return res;
}
// Every date Wikidata states for a property, with the span its precision covers:
// 0 for a year (or finer), 10 for a decade, 100 for a century. Coarser dates are skipped.
const wdDates = (claims) => (claims || []).map((cl) => cl.mainsnak?.datavalue?.value).filter((v) => v?.time)
  .map((v) => ({ y: parseInt(v.time.slice(0, v.time.indexOf('-', 1)), 10), span: v.precision >= 9 ? 0 : v.precision === 8 ? 10 : v.precision === 7 ? 100 : -1 }))
  .filter((d) => d.span >= 0);

async function checkWikidata(db) {
  const out = [];
  const recs = [...db.thinkers.map((r) => ['thinkers', r]), ...db.works.map((r) => ['works', r])].filter(([, r]) => r.wikidata);
  const ents = await wikidataEntities(recs.map(([, r]) => r.wikidata));
  for (const [col, r] of recs) {
    const e = ents[r.wikidata];
    const label = e?.labels?.en?.value;
    if (!e || e.missing !== undefined) { out.push({ level: 'error', collection: col, id: r.id, field: 'wikidata', message: `${r.wikidata} not found on Wikidata` }); continue; }
    const norm = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
    const mine = norm(col === 'thinkers' ? r.name : r.title);
    if (label && !norm(label).some((w) => mine.includes(w))) out.push({ level: 'error', collection: col, id: r.id, field: 'wikidata', message: `${r.wikidata} is "${label}", which does not look like this record` });
    const pairs = col === 'thinkers' ? [['born', 'P569'], ['died', 'P570']] : [['year', 'P577'], ['year', 'P571']];
    let compared = false;
    for (const [field, prop] of pairs) {
      const ds = wdDates(e?.claims?.[prop]);
      if (!ds.length || r[field] == null || compared) continue;
      compared = true;
      // Agrees if any stated date is within its precision: a year (Julian/Gregorian and serialization
      // dates can differ by one), a decade or a century.
      if (!ds.some((d) => Math.abs(d.y - r[field]) <= Math.max(d.span, 1))) out.push({ level: 'warning', collection: col, id: r.id, field, message: `Wikidata (${label}) says ${[...new Set(ds.map((d) => d.y))].join(' or ')}, catalog says ${r[field]}` });
    }
  }
  console.log(c.dim(`compared ${recs.length} records with Wikidata`));
  return out;
}

async function wikidataFind() {
  // Suggests Wikidata ids. With --apply, pins a thinker only when the hit's description
  // carries the same birth and death years as the catalog, so a wrong match cannot slip in.
  const db = await loadDb();
  const which = pos[0] || 'thinkers';
  const recs = db[which].filter((r) => !r.wikidata);
  let pinned = 0;
  for (const r of recs) {
    const q = which === 'thinkers' ? r.name : r.title;
    const url = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(q)}&language=en&limit=7&format=json`;
    let j;
    for (let attempt = 0; attempt < 4 && !j; attempt++) {
      try {
        const res = await fetch(url, { headers: { 'User-Agent': 'marginalia/1.0 (catalog validator)' } });
        if (res.status === 429 || !(res.headers.get('content-type') || '').includes('json')) { await new Promise((ok) => setTimeout(ok, 5000 * (attempt + 1))); continue; }
        j = await res.json();
      } catch (e) { console.log(c.red(`  ${r.id}: lookup failed (${e.cause?.code || e.message})`)); break; }
    }
    if (!j) { console.log(c.red(`  ${r.id}: Wikidata is rate-limiting; try again later`)); continue; }
    await new Promise((ok) => setTimeout(ok, 1200));
    console.log(`${c.bold(r.id)}  ${c.dim(q)}`);
    for (const hit of j.search || []) console.log(`   ${hit.id}  ${hit.label} — ${c.dim(hit.description || '')}`);
    if (flag('--apply') && which === 'thinkers') {
      const yrs = (d) => (d.match(/\d{2,4}/g) || []).map(Number);
      // Only a person can be pinned: a portrait or an article about them can carry the same years
      // in its description, so every hit must be an instance of human (P31 = Q5).
      const ids = (j.search || []).map((h) => h.id).join('|');
      const ent = ids ? await wikidataJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids}&props=claims&format=json`) : {};
      const human = (h) => (ent.entities?.[h.id]?.claims?.P31 || []).some((cl) => cl.mainsnak?.datavalue?.value?.id === 'Q5');
      let hit = (j.search || []).find((h) => { const y = yrs(h.description || ''); return human(h) && y.includes(r.born) && (r.died == null || y.includes(r.died)); });
      // Ancient figures carry "5th-century BCE" in the description: fall back to the birth and death
      // claims (P569, P570), matched within the precision Wikidata gives (year, decade or century).
      if (!hit && j.search?.length) {
        // A year claim must match exactly; a decade or century claim, to within that span.
        const fits = (claims, want) => want == null || wdDates(claims).some((d) => Math.abs(d.y - want) <= d.span);
        hit = j.search.find((h) => { const e = ent.entities?.[h.id]; return e && human(h) && fits(e.claims.P569, r.born) && fits(e.claims.P570, r.died); });
        if (hit) console.log(c.dim(`   matched on birth/death claims, within Wikidata's stated precision`));
      }
      if (hit) { await upsert('thinkers', { ...r, wikidata: hit.id }, { by: 'wikidata-find' }); pinned++; console.log(c.green(`   pinned ${hit.id}`)); }
      else console.log(c.yellow('   no hit with matching years; pin by hand'));
    }
  }
  if (flag('--apply')) console.log(`\npinned ${pinned} of ${recs.length}`);
}

async function readBefore() {
  const db = await loadDb();
  const idx = indexDb(db);
  const w = idx.works.get(pos[0]);
  if (!w) { console.error(c.red(`No work "${pos[0]}". Try: ${db.works.slice(0, 5).map((x) => x.id).join(', ')}`)); process.exit(1); }
  console.log(c.bold(`\nRead before ${w.title} (${w.year})\n`));
  const path = readingPath(db, idx, w.id);
  for (const tier of ['essential', 'helpful', 'background']) {
    const items = path.filter((p) => p.tier === tier).sort((a, b) => a.year - b.year);
    if (!items.length) continue;
    console.log(c.bold(`  ${tier}`));
    for (const p of items) {
      const name = p.kind === 'works' ? `${p.rec.title} — ${idx.thinkers.get(p.rec.author)?.name}` : p.kind === 'movements' ? `${p.rec.name} (movement)` : p.rec.name;
      console.log(`    ${String(p.year).padStart(5)}  ${name}  ${c.dim(`score ${p.score.toFixed(2)} · ${[...new Set(p.via.map((v) => v.status))].join('/')}`)}`);
    }
  }
}

async function add() {
  const [collection, src] = pos;
  const text = src === '-' || !src ? await new Promise((res) => { let s = ''; process.stdin.on('data', (d) => (s += d)); process.stdin.on('end', () => res(s)); }) : await readFile(src, 'utf8');
  const items = [].concat(JSON.parse(text));
  for (const rec of items) {
    try { await upsert(collection, rec, { by: process.env.MARGINALIA_AUTHOR || process.env.WEBLINE_AUTHOR || 'cli' }); console.log(c.green(`✓ ${collection}/${rec.id}`)); }
    catch (e) { console.log(c.red(`✗ ${collection}/${rec.id}: ${e.message}`)); (e.errors || []).forEach((er) => console.log(`    ${er.field}: ${er.message}`)); process.exitCode = 1; }
  }
}


async function stats() {
  const db = await loadDb();
  const idx = indexDb(db);
  const inbound = new Map();
  db.links.forEach((l) => inbound.set(l.to, (inbound.get(l.to) || 0) + 1));
  console.log(c.bold('Most referenced'));
  [...inbound.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(([id, n]) => {
    const t = idx.any(id);
    console.log(`  ${String(n).padStart(3)}  ${t?.rec.title || t?.rec.name || t?.rec?.name || id}`);
  });
}

async function verify() {
  const results = await runChecks({ only: pos[0] });
  const paint = { confirmed: c.green, corroborated: c.green, elsewhere: c.yellow, partial: c.yellow, not_found: c.red, error: c.red };
  for (const r of results.filter((x) => !pos[0] || x.link === pos[0])) {
    console.log(`${paint[r.outcome](r.outcome.padEnd(12))} ${c.bold(r.link)} ${c.dim(r.kind)}${r.expected ? c.dim(` expected ${r.expected}`) : ''}`);
    if (r.error) console.log(`             ${c.red(r.error)}`);
    for (const f of r.found.slice(0, r.outcome === 'elsewhere' ? 3 : 1)) console.log(`             ${c.dim(f.locator)} — ${f.excerpt.slice(0, 140)}`);
  }
  const tally = {}; results.forEach((r) => (tally[r.outcome] = (tally[r.outcome] || 0) + 1));
  console.log(`\n${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
}

const cmds = { validate, verify, 'wikidata-find': wikidataFind, 'read-before': readBefore, add, stats,
  delete: async () => { await remove(pos[0], pos[1], { by: 'cli' }); console.log(c.green(`✓ deleted ${pos[0]}/${pos[1]}`)); } };
if (!cmds[cmd]) console.log(HELP);
else cmds[cmd]().catch((e) => { console.error(c.red(e.message)); process.exit(1); });
