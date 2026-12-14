// Ring 5 of the expansion: the sources Nietzsche names in his own books.
// Each link is tied to a public-domain translation and gets a text check in data/checks.json.
import { loadDb, upsert } from '../lib/store.mjs';

const NOTE = 'Ring 5 (Nietzsche)';
const on = '2026-12-14';

const thinkers = [
  { id: 'heraclitus', name: 'Heraclitus', born: -535, died: -475, origin: 'Ephesus (Ionia)', summary: 'Pre-Socratic philosopher known from fragments. Taught that everything is in flux and held together by strife between opposites, under a rational order he called the logos.' },
  { id: 'socrates', name: 'Socrates', born: -470, died: -399, origin: 'Athens', summary: 'Athenian philosopher who wrote nothing and is known through Plato and Xenophon. Questioned his fellow citizens about virtue and knowledge, and was condemned to death for impiety and corrupting the young.' },
  { id: 'spinoza', name: 'Baruch Spinoza', born: 1632, died: 1677, origin: 'Dutch Republic', summary: 'Dutch philosopher, expelled from Amsterdam\'s Jewish community, whose Ethics sets out in the manner of geometry a single substance, God or Nature, of which everything is a part.' },
  { id: 'kant', name: 'Immanuel Kant', born: 1724, died: 1804, origin: 'Prussia (Königsberg)', summary: 'German philosopher whose critiques asked what reason can know and how it should act. His moral philosophy rests on the categorical imperative: act only on a rule you could will to be universal law.' },
  { id: 'david-strauss', name: 'David Friedrich Strauss', born: 1808, died: 1874, origin: 'Germany (Württemberg)', summary: 'German theologian whose Life of Jesus (1835) read the Gospels as myth. In old age he wrote The Old Faith and the New, a cheerful creed of science and culture for educated Germans.' },
  { id: 'wagner', name: 'Richard Wagner', born: 1813, died: 1883, origin: 'Germany (Saxony)', summary: 'German composer of the Ring cycle, Tristan and Parsifal, and author of essays on art and politics. Nietzsche\'s close friend in the early 1870s and, after their break, his chief target.' },
  { id: 'renan', name: 'Ernest Renan', born: 1823, died: 1892, origin: 'France (Brittany)', summary: 'French scholar of religion whose Life of Jesus (1863) presented Jesus as a gentle, purely human genius. The book was a sensation across Europe.' },
  { id: 'paul-ree', name: 'Paul Rée', born: 1849, died: 1901, origin: 'Germany (Pomerania)', summary: 'German philosopher and physician, Nietzsche\'s close friend in the late 1870s. Wrote short works explaining morality as a product of evolution and habit, in the manner of English moral philosophy.' },
];

const works = [
  { id: 'nietzsche-untimely', title: 'Untimely Meditations', original_title: 'Unzeitgemässe Betrachtungen', author: 'nietzsche', year: 1873, year_end: 1876, form: 'essay', overview: 'Four essays against the complacent culture of the new German Empire: an attack on David Strauss, a study of the use and abuse of history, and tributes to Schopenhauer and Wagner as models for a higher culture.', key_points: ['Strauss stands for the "culture-philistine", educated and smug.', 'Too much history paralyses life; a culture needs the power to forget.', 'Schopenhauer and Wagner are held up as educators toward a culture of genius.'] },
  { id: 'nietzsche-beyond-good-evil', title: 'Beyond Good and Evil', original_title: 'Jenseits von Gut und Böse', author: 'nietzsche', year: 1886, form: 'aphorisms', overview: 'Nine chapters of aphorisms that ask what drives philosophers, how morals rank people, and what a philosopher of the future would be.', key_points: ['Every great philosophy is a confession of its author\'s drives.', 'There is a master morality and a slave morality.', 'The will to power is proposed as the basic drive of life.'] },
  { id: 'nietzsche-genealogy', title: 'On the Genealogy of Morals', original_title: 'Zur Genealogie der Moral', author: 'nietzsche', year: 1887, form: 'treatise', overview: 'Three essays that trace where our moral values came from: good and evil from the resentment of the weak, guilt from debt and cruelty, and ascetic ideals from a will that would rather will nothing than not will.', key_points: ['Slave morality begins when resentment becomes creative.', 'Bad conscience is instinct turned inward.', 'The ascetic ideal gives suffering a meaning.'] },
  { id: 'nietzsche-antichrist', title: 'The Antichrist', original_title: 'Der Antichrist', author: 'nietzsche', year: 1895, form: 'treatise', overview: 'Written in 1888 and published in 1895. A polemic against Christianity as a religion of pity that turns weakness into virtue, with a portrait of Jesus as a gentle figure distorted by Paul and the Church.', key_points: ['Pity preserves what is weak and multiplies suffering.', 'Jesus lived an inner state, not a doctrine; the Church inverted him.', 'Paul made a religion of judgment and the afterlife.'] },
  { id: 'ree-origin-moral', title: 'The Origin of the Moral Sensations', original_title: 'Der Ursprung der moralischen Empfindungen', author: 'paul-ree', year: 1877, form: 'treatise', overview: 'A short naturalistic account of morality: unselfish acts were first praised because they were useful, later the usefulness was forgotten and the praise remained. Since the will is not free, moral blame has no ground.', key_points: ['Moral feelings have a natural history.', 'Goodness was first what benefited others.', 'Without free will there is no moral responsibility.'] },
  { id: 'strauss-old-faith', title: 'The Old Faith and the New', original_title: 'Der alte und der neue Glaube', author: 'david-strauss', year: 1872, form: 'treatise', overview: 'Strauss asks whether educated people are still Christians and answers no, offering instead a creed built on modern science and on German poetry and music.', key_points: ['Christian belief is no longer tenable.', 'Science, Darwin included, replaces revelation.', 'Culture and art take over religion\'s consoling role.'] },
];

const text = (w, title, author, year) => ({ id: `text-${w}`, tier: 'A', kind: 'primary_text', title, author, year, note: 'The work itself. Locators use essay, chapter and section numbers, which hold across translations.' });
const sources = [
  text('nietzsche-untimely', 'Untimely Meditations', 'Friedrich Nietzsche', 1873),
  text('nietzsche-beyond-good-evil', 'Beyond Good and Evil', 'Friedrich Nietzsche', 1886),
  text('nietzsche-genealogy', 'On the Genealogy of Morals', 'Friedrich Nietzsche', 1887),
  text('nietzsche-antichrist', 'The Antichrist', 'Friedrich Nietzsche', 1895),
];

const link = (id, from, to, type, locator, claim) => ({ id, from, to, type, locator, claim, sources: [{ source: `text-${from}`, locator }], added_by: 'claude', added_at: on });
const links = [
  link('antichrist--dostoevsky--references', 'nietzsche-antichrist', 'dostoevsky', 'references', '§31', 'Nietzsche wishes a Dostoevsky had lived near Jesus: someone able to feel the charm of a figure mixing the sublime, the sick and the childlike.'),
  link('antichrist--renan--references', 'nietzsche-antichrist', 'renan', 'references', '§29 (also §§17, 31, 32)', 'Nietzsche mocks Renan for explaining Jesus with the ideas of the genius and the hero, which he calls the least fitting concepts possible.'),
  link('genealogy--ree-origin--references', 'nietzsche-genealogy', 'ree-origin-moral', 'references', 'Preface, §4', 'Nietzsche says his first impulse to publish on the origin of morality came from Rée\'s book, which he rejected point by point.'),
  link('bge--kant--references', 'nietzsche-beyond-good-evil', 'kant', 'references', 'Ch. I, §5', 'Kant\'s route to the categorical imperative is Nietzsche\'s example of a philosopher dressing up a prejudice as a dialectical result.'),
  link('bge--spinoza--references', 'nietzsche-beyond-good-evil', 'spinoza', 'references', 'Ch. I, §5', 'Spinoza\'s geometrical method is Nietzsche\'s second example: a philosophy clad in mathematical armour to keep attackers away.'),
  link('twilight--heraclitus--references', 'nietzsche-twilight', 'heraclitus', 'references', '"Reason" in Philosophy, §2', 'Nietzsche exempts Heraclitus, with reverence, from his charge that philosophers despise the senses, and agrees with him that Being is an empty fiction.'),
  link('twilight--socrates--references', 'nietzsche-twilight', 'socrates', 'references', 'The Problem of Socrates', 'A whole chapter reads Socrates as a symptom of decline: his reason against instinct, and his last words, show a man weary of life.'),
  link('birth-tragedy--wagner--references', 'nietzsche-birth-tragedy', 'wagner', 'references', 'Foreword to Richard Wagner', 'The book opens with a foreword addressed to Wagner, which places it in conversation with his essay on Beethoven.'),
  link('untimely--strauss-old-faith--references', 'nietzsche-untimely', 'strauss-old-faith', 'references', '"David Strauss, the Confessor and the Writer"', 'The first meditation is a full attack on Strauss\'s book as the confession of the culture-philistine.'),
  link('untimely--schopenhauer--references', 'nietzsche-untimely', 'schopenhauer', 'references', '"Schopenhauer as Educator"', 'The third meditation takes Schopenhauer as the hard teacher who shows a young reader how to become himself.'),
];

const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const s of sources) if (!has('sources', s.id)) await upsert('sources', s, { note: NOTE });
for (const t of thinkers) if (!has('thinkers', t.id)) await upsert('thinkers', t, { note: NOTE });
for (const w of works) if (!has('works', w.id)) await upsert('works', w, { note: NOTE });
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 5 applied');
