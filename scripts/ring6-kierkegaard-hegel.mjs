// Ring 6 of the expansion: sources of Kierkegaard and Hegel that a text or SEP ties to a place.
import { loadDb, upsert } from '../lib/store.mjs';
const NOTE = 'Ring 6 (Kierkegaard and Hegel)';
const on = '2026-12-14';
const thinkers = [
  { id: 'sophocles', name: 'Sophocles', born: -496, died: -406, origin: 'Athens', summary: 'Athenian tragedian, author of Oedipus the King and Antigone. Seven of his more than a hundred plays survive.' },
];
const works = [
  { id: 'sophocles-antigone', title: 'Antigone', author: 'sophocles', year: -441, form: 'play', overview: 'First performed around 441 BC. Antigone buries her brother against King Creon\'s decree, appealing to the unwritten law of the gods; both are destroyed.', key_points: ['Family duty and divine law against the law of the city.', 'Neither Antigone nor Creon will yield.', 'Creon learns too late, after his son and wife are dead.'] },
  { id: 'kierkegaard-concept-irony', title: 'On the Concept of Irony with Continual Reference to Socrates', original_title: 'Om Begrebet Ironi med stadigt Hensyn til Socrates', author: 'kierkegaard', year: 1841, form: 'treatise', overview: 'Kierkegaard\'s university dissertation. Reads Socrates as the master of irony, a negative freedom that dissolves the established order without putting anything in its place.', key_points: ['Socrates is irony in person.', 'Irony is a negative, infinite freedom.', 'Irony must be mastered, not lived without limit.'] },
];
const sources = [
  { id: 'text-hegel-phenomenology', tier: 'A', kind: 'primary_text', title: 'Phänomenologie des Geistes', author: 'G. W. F. Hegel', year: 1807, note: 'The work itself, checked in the German original. Locators use chapter and section letters, which hold across translations.' },
];
const link = (id, from, to, locator, claim, sources) => ({ id, from, to, type: 'references', locator, claim, sources, added_by: 'claude', added_at: on });
const links = [
  link('phenomenology--antigone--references', 'hegel-phenomenology', 'sophocles-antigone', 'ch. V, C (law-testing reason); ch. VI, A (the ethical world)', 'Hegel quotes Antigone on the unwritten law of the gods, then reads her deliberate crime as the clash of divine and human law in the Greek ethical world.', [{ source: 'text-hegel-phenomenology', locator: 'ch. V, C; ch. VI, A' }]),
  link('phenomenology--stoicism--references', 'hegel-phenomenology', 'stoicism', 'ch. IV, B', 'Stoicism is the first shape of a self-consciousness that finds freedom in thought alone, followed by Scepticism and the Unhappy Consciousness.', [{ source: 'text-hegel-phenomenology', locator: 'ch. IV, B' }]),
  link('concept-irony--socrates--references', 'kierkegaard-concept-irony', 'socrates', 'Throughout', 'Socrates is the dissertation\'s subject: irony as he practised it.', [{ source: 'sep-kierkegaard' }]),
];
const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const s of sources) if (!has('sources', s.id)) await upsert('sources', s, { note: NOTE });
for (const t of thinkers) if (!has('thinkers', t.id)) await upsert('thinkers', t, { note: NOTE });
for (const w of works) if (!has('works', w.id)) await upsert('works', w, { note: NOTE });
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 6 applied');
