// Automated, reproducible verification.
//
// Two kinds of check, both declared in data/checks.json and run by `node cli.mjs verify`:
//
//   text  Download a public-domain edition of the citing work (Project Gutenberg), split it into
//         parts/books/chapters/letters, and look for the passage (every listed pattern inside one
//         paragraph window). Passes only if the passage sits where the reference says it does.
//
//   web   Fetch an online scholarly or reference page and look for the claim's key terms close
//         together. Confirms that the cited authority really says it; it is not a passage check.
//
// Results, with excerpts and the place each match was actually found, go to data/verifications.json.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, DATA } from './store.mjs';

const CACHE = join(ROOT, '.cache', 'texts');
const UA = { 'User-Agent': 'marginalia/1.0 (reference checker)' };

const WORDS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN'];
const ORDINALS = ['FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'EIGHTH', 'NINTH', 'TENTH'];
export const roman = (s) => {
  if (/^\d+$/.test(s)) return Number(s);
  if (WORDS.includes(s.toUpperCase())) return WORDS.indexOf(s.toUpperCase()) + 1; // "PART EIGHT", "BOOK ONE"
  if (ORDINALS.includes(s.toUpperCase())) return ORDINALS.indexOf(s.toUpperCase()) + 1; // "FIRST BOOK"
  const v = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  let n = 0;
  for (let i = 0; i < s.length; i++) { const a = v[s[i]], b = v[s[i + 1]] || 0; n += a < b ? -a : a; }
  return n;
};

async function getText(t) {
  const file = join(CACHE, `${t.id}.txt`);
  if (existsSync(file)) return readFile(file, 'utf8');
  await mkdir(CACHE, { recursive: true });
  const r = await fetch(t.url, { headers: UA });
  if (!r.ok) throw new Error(`${t.url} returned ${r.status}`);
  const body = await r.text();
  await writeFile(file, body);
  return body;
}

// Split a text into paragraphs, each tagged with its place in the work's structure.
export function structure(raw, t) {
  const lines = raw.replace(/\r/g, '').split('\n');
  const findNth = (re, nth = 1, from = 0) => {
    let seen = 0;
    for (let i = from; i < lines.length; i++) if (new RegExp(re).test(lines[i]) && ++seen === nth) return i;
    return -1;
  };
  // A heading the edition leaves out (pg38427 prints § 25 with no "§ 25." mark): `insert` puts the
  // mark back in front of the line that opens the section, so the parser reads it like any other.
  for (const f of t.insert || []) {
    const i = findNth(f.re, f.nth ?? 1, 0);
    if (i < 0) throw new Error(`${t.id}: insert anchor ${f.re} not found`);
    lines[i] = f.text + lines[i].trimStart();
  }
  const start = t.start ? findNth(t.start.re, t.start.nth, 0) : 0;
  const end = t.end ? findNth(t.end.re, t.end.nth, start + 1) : -1;
  if (start < 0) throw new Error(`${t.id}: start anchor not found`);
  const levels = t.levels.map((l) => ({ ...l, rx: new RegExp(l.re) }));
  const cur = { ...(t.start_where || {}) }; // e.g. a first chapter printed without a heading
  const paras = [];
  let buf = [], at = null;
  const flush = () => { if (buf.length) paras.push({ where: { ...at }, text: buf.join(' ').replace(/\s+/g, ' ').trim() }); buf = []; };
  // Front matter (epigraphs, dedications) between the title page and the body.
  const front = lines.slice(t.front_from ? findNth(t.front_from.re, t.front_from.nth) : 0, start).join('\n').split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
  front.forEach((text) => paras.push({ where: { front: true }, text }));
  for (let i = start; i < (end < 0 ? lines.length : end); i++) {
    const line = lines[i].trim();
    if (/^\*\*\* END OF (THE|THIS) PROJECT GUTENBERG/.test(line)) break;
    const li = levels.findIndex((l) => l.rx.test(line));
    if (li >= 0) {
      flush();
      const m = line.match(levels[li].rx);
      cur[levels[li].name] = levels[li].label ? m[1] : roman(m[1]);
      for (const l of levels.slice(li + 1)) delete cur[l.name];
      // A level with `rest` keeps the text printed after its heading on the same line,
      // as in numbered aphorisms ("76. Under peaceful conditions..."), which would otherwise be lost.
      const rest = levels[li].rest ? line.slice(m[0].length).trim() : '';
      if (rest) { at = { ...cur }; buf.push(rest); }
      continue;
    }
    if (!line) { flush(); continue; }
    if (!buf.length) at = { ...cur };
    buf.push(line);
  }
  flush();
  return paras;
}

const toRoman = (n) => { const m = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; };
const titleCase = (s) => s.toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(A|An|And|In|Of|The|With|To|On)\b/g, (w, _, i) => (i ? w.toLowerCase() : w));
// How each structural level is written in a locator. A level may set `prefix` and `roman`.
const DEFAULTS = { part: { prefix: 'Part ', roman: true }, book: { prefix: 'Book ', roman: true }, chapter: { prefix: 'ch. ' }, section: { prefix: '§' }, sub: { prefix: '.' }, letter: { prefix: 'letter of ' } };
export function describe(where, t) {
  if (where.front) return 'Front matter (epigraph or dedication)';
  const bits = [];
  for (const l of t.levels) {
    const v = where[l.name];
    if (v == null) continue;
    const d = { ...DEFAULTS[l.name], ...l };
    if (l.label) { bits.push(t.aliases?.[v] ?? (l.name === 'chapter' ? `"${titleCase(v.replace(/\.$/, ''))}"` : `${d.prefix}${v}`)); continue; }
    const txt = `${d.prefix}${d.roman ? toRoman(v) : v}`;
    if (l.name === 'sub' && bits.length) bits[bits.length - 1] += txt; else bits.push(txt);
  }
  return bits.join(', ') || 'Whole text';
}

function matches(where, expect) {
  if (!expect) return true;
  if (expect.front) return !!where.front;
  return Object.entries(expect).every(([k, v]) => {
    const w = where[k];
    if (w == null) return false;
    if (Array.isArray(v)) return v.includes(w);
    if (typeof v === 'string') return String(w).toUpperCase().startsWith(v.toUpperCase());
    return w === v;
  });
}

// Short excerpt around the first pattern, so the evidence can be read in the app.
function excerpt(text, rx, words = 40) {
  const m = text.match(rx);
  if (!m) return text.split(' ').slice(0, words).join(' ');
  const before = text.slice(0, m.index).split(' ');
  const after = text.slice(m.index).split(' ');
  const pre = before.slice(Math.max(0, before.length - 15));
  const out = [...pre, ...after.slice(0, words - pre.length)].join(' ').trim();
  return `${before.length > 15 ? '… ' : ''}${out}${after.length > words - pre.length ? ' …' : ''}`;
}

function htmlToText(h) {
  return h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#8217;|&rsquo;/g, '’').replace(/&#8220;|&#8221;|&ldquo;|&rdquo;|&quot;/g, '"').replace(/&#\d+;/g, ' ').replace(/\s+/g, ' ');
}

export async function runChecks({ only } = {}) {
  const texts = JSON.parse(await readFile(join(DATA, 'texts.json'), 'utf8'));
  const checks = JSON.parse(await readFile(join(DATA, 'checks.json'), 'utf8'));
  const prevPath = join(DATA, 'verifications.json');
  const prev = existsSync(prevPath) ? JSON.parse(await readFile(prevPath, 'utf8')) : [];
  const parsed = new Map();
  const pages = new Map();
  const results = [];
  for (const [i, c] of checks.entries()) {
    if (only && c.link !== only) { const old = prev.find((p) => p.link === c.link && JSON.stringify(p.patterns) === JSON.stringify(c.all)); if (old) results.push({ ...old, check: i }); continue; }
    const rxs = c.all.map((p) => new RegExp(p, 'i'));
    const base = { check: i, link: c.link, kind: c.kind, patterns: c.all, expected: c.expect_label || null, ran_at: new Date().toISOString().slice(0, 10), by: 'claude (automated)' };
    try {
      if (c.kind === 'text') {
        const t = texts.find((x) => x.id === c.text);
        if (!t) throw new Error(`no text ${c.text}`);
        if (!parsed.has(t.id)) parsed.set(t.id, structure(await getText(t), t));
        const paras = parsed.get(t.id);
        // A window of the paragraph plus its neighbours, so a passage split across paragraphs still counts.
        const hits = [];
        for (let p = 0; p < paras.length; p++) {
          const win = [paras[p - 2], paras[p - 1], paras[p], paras[p + 1], paras[p + 2]].filter((x) => x && JSON.stringify(x.where) === JSON.stringify(paras[p].where)).map((x) => x.text).join(' ');
          if (rxs[0].test(paras[p].text) && rxs.every((rx) => rx.test(win))) hits.push({ where: paras[p].where, locator: describe(paras[p].where, t), excerpt: excerpt(paras[p].text, rxs[0]) });
        }
        const inPlace = hits.filter((h) => matches(h.where, c.expect));
        results.push({ ...base, text: t.id, source_url: t.page, edition: `${t.title}, tr. ${t.translator} (Project Gutenberg #${t.id.slice(2)})`,
          outcome: inPlace.length ? 'confirmed' : hits.length ? 'elsewhere' : 'not_found',
          found: (inPlace.length ? inPlace : hits).slice(0, 3).map(({ locator, excerpt: ex, where }) => ({ locator, excerpt: ex, where })), total_hits: hits.length, ...(c.note ? { note: c.note } : {}) });
      } else {
        if (!pages.has(c.url)) {
          const r = await fetch(c.url, { headers: UA });
          if (!r.ok) throw new Error(`${c.url} returned ${r.status}`);
          pages.set(c.url, htmlToText(await r.text()));
        }
        const page = pages.get(c.url);
        let found = null;
        for (const m of page.matchAll(new RegExp(rxs[0].source, 'gi'))) {
          const win = page.slice(Math.max(0, m.index - (c.window ?? 400)), m.index + (c.window ?? 400));
          if (rxs.every((rx) => rx.test(win))) { found = excerpt(win, rxs[rxs.length - 1], 45); break; }
        }
        results.push({ ...base, source: c.source, source_url: c.url, outcome: found ? (c.partial ? 'partial' : 'corroborated') : 'not_found', ...(c.note ? { note: c.note } : {}), found: found ? [{ locator: c.where || 'Online page', excerpt: found }] : [] });
      }
    } catch (e) {
      results.push({ ...base, outcome: 'error', error: e.message, found: [] });
    }
  }
  await writeFile(prevPath, JSON.stringify(results, null, 2) + '\n');
  return results;
}

// Outline of a text for the chapter map: ordered units (chapters, letters, sections) with their
// share of the text, grouped by the level above (part or book). Uses the same parser as the checks.
export async function outline(t) {
  const paras = structure(await getText(t), t).filter((p) => !p.where.front);
  const names = t.levels.map((l) => l.name);
  const group = t.map?.group ?? (names.length > 1 ? names[0] : null);
  const unit = t.map?.unit ?? (names.length > 1 ? names[1] : names[0]);
  const units = [];
  for (const p of paras) {
    if (p.where[unit] == null) continue;
    const key = `${p.where[group] ?? ''}|${p.where[unit]}`;
    let u = units[units.length - 1];
    if (!u || u.key !== key) { u = { key, group: p.where[group] ?? null, unit: p.where[unit], size: 0 }; units.push(u); }
    u.size += p.text.length;
  }
  const total = units.reduce((a, u) => a + u.size, 0) || 1;
  return { group, unit, units: units.map(({ group: g, unit: n, size }) => ({ g, n, w: +(size / total).toFixed(5) })) };
}
