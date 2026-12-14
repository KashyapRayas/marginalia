// Reads and writes the data/ folder. One JSON file per collection, records sorted by id,
// so a diff of any change is small and readable. Every write is logged to data/changelog.jsonl.
import { readFile, writeFile, rename, appendFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLLECTIONS, emptyDb, indexDb, checkRecord, validateDb } from './schema.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DATA = join(ROOT, 'data');
const file = (c) => join(DATA, `${c}.json`);

export async function loadDb() {
  const db = emptyDb();
  for (const c of COLLECTIONS) {
    if (existsSync(file(c))) db[c] = JSON.parse(await readFile(file(c), 'utf8'));
  }
  const v = join(DATA, 'verifications.json');
  db.verifications = existsSync(v) ? JSON.parse(await readFile(v, 'utf8')) : [];
  return db;
}

async function writeCollection(c, records) {
  await mkdir(DATA, { recursive: true });
  const sorted = [...records].sort((a, b) => a.id.localeCompare(b.id));
  const tmp = `${file(c)}.tmp`;
  await writeFile(tmp, JSON.stringify(sorted, null, 2) + '\n');
  await rename(tmp, file(c));
}

async function log(entry) {
  await appendFile(join(DATA, 'changelog.jsonl'), JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\n');
}

function clean(rec) {
  const out = {};
  for (const [k, v] of Object.entries(rec)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = typeof v === 'string' ? v.trim() : v;
  }
  return out;
}

// Insert or replace one record. Refuses the write if the record itself is invalid
// or if it would introduce a new error anywhere in the database.
export async function upsert(collection, rec, { by = 'claude', previousId, note } = {}) {
  if (!COLLECTIONS.includes(collection)) throw Object.assign(new Error(`Unknown collection ${collection}`), { status: 404 });
  const db = await loadDb();
  rec = clean(rec);
  const before = validateDb(db).filter((i) => i.level === 'error').map((i) => `${i.collection}|${i.id}|${i.message}`);
  const list = db[collection].filter((r) => r.id !== (previousId || rec.id));
  const existed = list.length !== db[collection].length;
  if (previousId && previousId !== rec.id && db[collection].some((r) => r.id === rec.id)) {
    throw Object.assign(new Error('Invalid record'), { status: 422, errors: [{ field: 'id', message: `"${rec.id}" is already taken` }] });
  }
  if (!existed && db[collection].some((r) => r.id === rec.id)) {
    throw Object.assign(new Error('Invalid record'), { status: 422, errors: [{ field: 'id', message: `"${rec.id}" is already taken` }] });
  }
  list.push(rec);
  db[collection] = list;
  // Renaming an id: follow references so nothing dangles.
  if (previousId && previousId !== rec.id) renameRefs(db, collection, previousId, rec.id);

  const errors = checkRecord(collection, rec, indexDb(db));
  if (errors.length) throw Object.assign(new Error('Invalid record'), { status: 422, errors });
  const introduced = validateDb(db).filter((i) => i.level === 'error' && !before.includes(`${i.collection}|${i.id}|${i.message}`));
  if (introduced.length) {
    throw Object.assign(new Error('Invalid record'), { status: 422, errors: introduced.map((i) => ({ field: i.field, message: `${i.message}` })) });
  }
  for (const c of COLLECTIONS) await writeCollection(c, db[c]);
  await log({ by, action: existed ? 'update' : 'create', collection, id: rec.id, previousId, ...(note ? { note } : {}) });
  return rec;
}

function renameRefs(db, collection, from, to) {
  const swap = (v) => (v === from ? to : v);
  if (collection === 'works') {
    db.links.forEach((l) => { l.from = swap(l.from); l.to = swap(l.to); });
    db.movements.forEach((m) => { if (m.key_works) m.key_works = m.key_works.map(swap); });
  }
  if (collection === 'thinkers') { db.works.forEach((w) => { w.author = swap(w.author); }); db.links.forEach((l) => { l.to = swap(l.to); }); }
  if (collection === 'movements') {
    db.links.forEach((l) => { l.to = swap(l.to); });
    [...db.works, ...db.thinkers].forEach((r) => { if (r.movements) r.movements = r.movements.map(swap); });
  }
  if (collection === 'sources') {
    for (const c of COLLECTIONS) db[c].forEach((r) => (r.sources || []).forEach((s) => { s.source = swap(s.source); }));
  }
}

export async function remove(collection, id, { by = 'claude' } = {}) {
  const db = await loadDb();
  const idx = indexDb(db);
  const usedBy = [];
  if (collection === 'works') db.links.forEach((l) => { if (l.from === id || l.to === id) usedBy.push(`link ${l.id}`); });
  if (collection === 'thinkers') {
    db.works.forEach((w) => { if (w.author === id) usedBy.push(`work ${w.id}`); });
    db.links.forEach((l) => { if (l.to === id) usedBy.push(`link ${l.id}`); });
  }
  if (collection === 'movements') db.links.forEach((l) => { if (l.to === id) usedBy.push(`link ${l.id}`); });
  if (collection === 'sources') for (const c of COLLECTIONS) db[c].forEach((r) => { if ((r.sources || []).some((s) => s.source === id)) usedBy.push(`${c.replace(/s$/, '')} ${r.id}`); });
  if (usedBy.length) throw Object.assign(new Error(`Still used by ${usedBy.slice(0, 5).join(', ')}${usedBy.length > 5 ? ` and ${usedBy.length - 5} more` : ''}. Remove those first.`), { status: 409 });
  if (!idx[collection]?.has(id)) throw Object.assign(new Error('Not found'), { status: 404 });
  const rec = idx[collection].get(id);
  db[collection] = db[collection].filter((r) => r.id !== id);
  if (collection === 'works') db.movements.forEach((m) => { if (m.key_works) m.key_works = m.key_works.filter((w) => w !== id); });
  if (collection === 'movements') [...db.works, ...db.thinkers].forEach((r) => { if (r.movements) r.movements = r.movements.filter((m) => m !== id); });
  for (const c of COLLECTIONS) await writeCollection(c, db[c]);
  await log({ by, action: 'delete', collection, id, snapshot: rec });
}

export async function readChangelog(limit = 200) {
  const p = join(DATA, 'changelog.jsonl');
  if (!existsSync(p)) return [];
  const lines = (await readFile(p, 'utf8')).trim().split('\n').filter(Boolean);
  return lines.slice(-limit).reverse().map((l) => JSON.parse(l));
}

export { writeCollection };
