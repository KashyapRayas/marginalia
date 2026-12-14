// Single source of truth for record shapes, enums and the provenance rules.
// Both the server (on every write) and the CLI validator import this file.

export const COLLECTIONS = ['thinkers', 'works', 'movements', 'sources', 'links'];

// How a link's target relates to the work that makes the reference.
export const LINK_TYPES = {
  references:           { label: 'Names directly',        weight: 1.0, desc: 'The text explicitly names the work, person or idea.' },
  responds_to:          { label: 'Polemic / response',    weight: 1.0, desc: 'Written as an answer to, or attack on, the target.' },
  adapts:               { label: 'Adapts',                weight: 1.0, desc: 'A stage, film or other adaptation of the target.' },
  parodies:             { label: 'Parodies / satirizes',  weight: 0.9, desc: 'Mocks the target through a character, scene or style.' },
  character_modeled_on: { label: 'Character modeled on',  weight: 0.8, desc: 'A character is drawn from a real person or their ideas.' },
  embodies:             { label: 'Character embodies',    weight: 0.8, desc: 'A character speaks for or dramatizes a movement.' },
  epigraph:             { label: 'Epigraph',              weight: 0.6, desc: 'Quoted as an epigraph.' },
  alludes_to:           { label: 'Alludes to',            weight: 0.6, desc: 'Unnamed but recognizable echo; scholars must support it.' },
  influenced_by:        { label: 'Influenced by',         weight: 0.5, desc: 'Biographical influence: the author read or absorbed the target.' },
};

// Reliability tiers for sources. Tier decides how much a claim can be trusted.
export const SOURCE_TIERS = {
  A: { label: 'Primary', desc: 'The work itself, or the author\'s letters, notebooks, diaries.' },
  B: { label: 'Scholarly', desc: 'Academic biographies, peer-reviewed work, Stanford Encyclopedia of Philosophy.' },
  C: { label: 'Reference', desc: 'General encyclopedias and reputable websites (Britannica, Wikipedia).' },
  D: { label: 'AI analysis', desc: 'Output of an AI reading. A lead to check, never proof on its own.' },
};

export const SOURCE_KINDS = ['primary_text', 'letters_notebooks', 'biography', 'scholarship', 'encyclopedia', 'website', 'ai_analysis'];
export const WORK_FORMS = ['novel', 'novella', 'short story', 'play', 'poem', 'treatise', 'essay', 'pamphlet', 'letter', 'aphorisms', 'journalism', 'manifesto', 'memoir', 'dialogue', 'travel journal', 'music'];

// Status is DERIVED from evidence and from Claude's automated checks (data/verifications.json), never typed in.
export const STATUSES = {
  verified:     { label: 'Verified',     desc: 'Passage found in a public-domain edition of the text, at the stated place, by an automated search you can rerun.' },
  corroborated: { label: 'Corroborated', desc: 'An independent scholarly or reference page, fetched and searched, says the same thing.' },
  sourced:      { label: 'Sourced',      desc: 'Cites a primary or scholarly source with a locator, but no machine check was possible (usually a copyrighted text).' },
  weak:         { label: 'Weak',         desc: 'General reference only, or a source without a precise place.' },
  unverified:   { label: 'Unverified',   desc: 'Only an AI reading, or no source. Treat as a lead.' },
  failed:       { label: 'Failed check', desc: 'An automated check did not find the passage or claim. Being fixed or removed.' },
};
export const CHECK_OUTCOMES = {
  confirmed: 'Found at the stated place', corroborated: 'Independent source agrees', partial: 'Partly corroborated',
  elsewhere: 'Found, but not where stated', not_found: 'Not found', error: 'Check could not run',
};

const ID_RE = /^[a-z0-9]+(?:-{1,2}[a-z0-9]+)*$/;

const FIELDS = {
  thinkers: {
    id: 'id', name: 'string!', born: 'year!', died: 'year?', origin: 'string?', wikidata: 'qid?',
    summary: 'string!', movements: 'refs:movements?', sources: 'cites?',
  },
  works: {
    id: 'id', title: 'string!', original_title: 'string?', author: 'ref:thinkers!', year: 'year!', year_end: 'year?',
    form: 'enum:WORK_FORMS!', overview: 'string!', key_points: 'strings!', movements: 'refs:movements?',
    wikidata: 'qid?', sources: 'cites?',
  },
  movements: {
    id: 'id', name: 'string!', start: 'year!', end: 'year?', summary: 'string!', key_ideas: 'strings!',
    key_works: 'refs:works?', sources: 'cites?',
  },
  sources: {
    id: 'id', tier: 'enum:SOURCE_TIERS!', kind: 'enum:SOURCE_KINDS!', title: 'string!', author: 'string?',
    year: 'year?', publisher: 'string?', url: 'url?', note: 'string?',
  },
  links: {
    id: 'id', from: 'ref:works!', to: 'anyref!', type: 'enum:LINK_TYPES!', locator: 'string?',
    claim: 'string!', quote: 'string?', sources: 'cites!', added_by: 'string!', added_at: 'date!',
  },
};

const ENUMS = { WORK_FORMS, SOURCE_KINDS, SOURCE_TIERS: Object.keys(SOURCE_TIERS), LINK_TYPES: Object.keys(LINK_TYPES) };

export function emptyDb() { return Object.fromEntries(COLLECTIONS.map((c) => [c, []])); }

export function indexDb(db) {
  const idx = {};
  for (const c of COLLECTIONS) idx[c] = new Map(db[c].map((r) => [r.id, r]));
  idx.checks = new Map();
  for (const v of db.verifications || []) { if (!idx.checks.has(v.link)) idx.checks.set(v.link, []); idx.checks.get(v.link).push(v); }
  idx.any = (id) => {
    for (const c of ['works', 'thinkers', 'movements']) if (idx[c].has(id)) return { kind: c, rec: idx[c].get(id) };
    return null;
  };
  return idx;
}

// Field-level checks for one record. Returns a list of {field, message}.
export function checkRecord(collection, rec, idx) {
  const errs = [];
  const spec = FIELDS[collection];
  if (!spec) return [{ field: '', message: `Unknown collection "${collection}"` }];
  const err = (field, message) => errs.push({ field, message });

  for (const key of Object.keys(rec)) if (!(key in spec)) err(key, `Unknown field "${key}"`);

  for (const [field, rule] of Object.entries(spec)) {
    const v = rec[field];
    const required = rule.endsWith('!') || rule === 'id';
    const base = rule.replace(/[!?]$/, '');
    const empty = v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
    if (empty) { if (required) err(field, 'Required'); continue; }

    if (base === 'id' && !ID_RE.test(v)) err(field, 'Use lowercase letters, digits and hyphens, e.g. "dostoevsky-demons"');
    else if (base === 'string' && typeof v !== 'string') err(field, 'Must be text');
    else if (base === 'strings' && (!Array.isArray(v) || v.some((s) => typeof s !== 'string' || !s.trim()))) err(field, 'Must be a list of non-empty lines');
    else if (base === 'year' && !(Number.isInteger(v) && v > -3000 && v <= 2100)) err(field, 'Must be a whole year; use negative numbers for BCE');
    else if (base === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) err(field, 'Must be a date like 2026-12-14');
    else if (base === 'url' && !/^https?:\/\/\S+$/.test(v)) err(field, 'Must start with http:// or https://');
    else if (base === 'qid' && !/^Q\d+$/.test(v)) err(field, 'Must be a Wikidata id like Q991');
    else if (base.startsWith('enum:')) {
      const list = ENUMS[base.slice(5)];
      if (!list.includes(v)) err(field, `Must be one of: ${list.join(', ')}`);
    } else if (base.startsWith('ref:')) {
      if (idx && !idx[base.slice(4)].has(v)) err(field, `No ${base.slice(4).replace(/s$/, '')} with id "${v}"`);
    } else if (base.startsWith('refs:')) {
      if (!Array.isArray(v)) err(field, 'Must be a list of ids');
      else if (idx) for (const id of v) if (!idx[base.slice(5)].has(id)) err(field, `No ${base.slice(5).replace(/s$/, '')} with id "${id}"`);
    } else if (base === 'anyref') {
      if (idx && !idx.any(v)) err(field, `"${v}" is not a known work, thinker or movement`);
    } else if (base === 'cites') {
      if (!Array.isArray(v)) { err(field, 'Must be a list of citations'); continue; }
      v.forEach((c, i) => {
        if (!c || typeof c.source !== 'string') err(field, `Citation ${i + 1} needs a source id`);
        else if (idx && !idx.sources.has(c.source)) err(field, `Citation ${i + 1}: no source with id "${c.source}"`);
        for (const k of Object.keys(c || {})) if (!['source', 'locator', 'note'].includes(k)) err(field, `Citation ${i + 1}: unknown key "${k}"`);
      });
    }
  }
  if (collection === 'thinkers' && rec.died != null && rec.born != null && rec.died < rec.born) err('died', 'Death year is before birth year');
  if (collection === 'works' && rec.year_end != null && rec.year_end < rec.year) err('year_end', 'End year is before start year');
  if (collection === 'movements' && rec.end != null && rec.end < rec.start) err('end', 'End year is before start year');
  return errs;
}

// The provenance rule, in one place:
//   failed       <- any automated check missed (wrong place, not found, could not run)
//   verified     <- a check found the passage at the stated place in a public-domain text
//   corroborated <- a fetched scholarly or reference page agrees
//   sourced      <- cites tier A/B with a locator; nothing machine-checkable
//   weak         <- tier A/B without locator, or tier C only
//   unverified   <- tier D (AI) only, or nothing
export function deriveStatus(link, idx) {
  const checks = idx.checks?.get(link.id) || [];
  if (checks.some((c) => ['elsewhere', 'not_found', 'error'].includes(c.outcome))) return 'failed';
  if (checks.some((c) => c.outcome === 'confirmed')) return 'verified';
  if (checks.some((c) => c.outcome === 'corroborated')) return 'corroborated';
  const cites = (link.sources || []).map((c) => ({ ...c, tier: idx.sources.get(c.source)?.tier })).filter((c) => c.tier);
  const strong = cites.filter((c) => c.tier === 'A' || c.tier === 'B');
  if (strong.some((c) => c.locator && c.locator.trim())) return 'sourced';
  if (strong.length || cites.some((c) => c.tier === 'C')) return 'weak';
  return 'unverified';
}

export function yearOf(kind, rec) {
  if (kind === 'works') return rec.year;
  if (kind === 'thinkers') return rec.born;
  if (kind === 'movements') return rec.start;
  return null;
}

// Whole-database checks: integrity, duplicates, chronology, provenance gaps.
export function validateDb(db) {
  const idx = indexDb(db);
  const issues = [];
  const add = (level, collection, id, field, message) => issues.push({ level, collection, id, field, message });

  for (const c of COLLECTIONS) {
    const seen = new Set();
    for (const rec of db[c]) {
      if (seen.has(rec.id)) add('error', c, rec.id, 'id', 'Duplicate id');
      seen.add(rec.id);
      for (const e of checkRecord(c, rec, idx)) add('error', c, rec.id, e.field, e.message);
    }
  }

  const pairSeen = new Map();
  for (const l of db.links) {
    const from = idx.works.get(l.from);
    const to = idx.any(l.to);
    if (from && to && to.kind === 'works') {
      const toYear = to.rec.year;
      if (toYear > (from.year_end ?? from.year)) add('error', 'links', l.id, 'to', `Anachronism: "${from.title}" (${from.year}) cannot reference "${to.rec.title}" (${toYear})`);
    }
    if (from && to && to.kind === 'thinkers' && to.rec.born > (from.year_end ?? from.year)) {
      add('error', 'links', l.id, 'to', `Anachronism: ${to.rec.name} was born after "${from.title}" was written`);
    }
    if (l.from === l.to) add('error', 'links', l.id, 'to', 'A work cannot reference itself');
    const key = `${l.from}|${l.to}|${l.type}|${l.locator || ''}`;
    if (pairSeen.has(key)) add('warning', 'links', l.id, 'to', `Same reference as link "${pairSeen.get(key)}"`);
    pairSeen.set(key, l.id);

    const status = deriveStatus(l, idx);
    const tiers = (l.sources || []).map((c) => idx.sources.get(c.source)?.tier);
    if (status === 'failed') add('error', 'links', l.id, 'checks', 'An automated check failed. Fix the locator or remove the reference.');
    if (status === 'unverified') add('warning', 'links', l.id, 'sources', 'Only AI or no evidence. Find it in the text or in scholarship before relying on it.');
    if (['references', 'parodies', 'epigraph', 'embodies'].includes(l.type) && !l.locator) add('warning', 'links', l.id, 'locator', 'Textual claims need a locator (part, chapter) so you can check them.');
    if (l.type === 'alludes_to' && !tiers.includes('B') && status !== 'corroborated') add('warning', 'links', l.id, 'sources', 'Allusions are interpretive; cite a scholar, or a page that reports the scholarship.');
    if (l.quote && l.quote.split(/\s+/).length > 40) add('warning', 'links', l.id, 'quote', 'Keep quotes short (under 40 words).');
  }

  for (const w of db.works) {
    if (!w.sources?.length) add('info', 'works', w.id, 'sources', 'No source for dates or overview yet.');
    const author = idx.thinkers.get(w.author);
    if (author && author.died != null && w.year > author.died + 5) add('warning', 'works', w.id, 'year', `Published ${w.year - author.died} years after ${author.name} died; check it is posthumous.`);
    if (author && w.year < author.born + 10) add('error', 'works', w.id, 'year', `${author.name} would have been under 10.`);
  }
  for (const v of db.verifications || []) if (!idx.links.has(v.link)) add('error', 'links', v.link, 'checks', 'A check names a link that does not exist.');
  for (const t of db.thinkers) if (!t.wikidata) add('info', 'thinkers', t.id, 'wikidata', 'No Wikidata id, so dates cannot be cross-checked.');
  for (const s of db.sources) if (s.tier !== 'D' && s.kind !== 'primary_text' && !s.url && !s.publisher) add('info', 'sources', s.id, 'url', 'Add a URL or publisher so the source can be found.');

  return issues;
}
