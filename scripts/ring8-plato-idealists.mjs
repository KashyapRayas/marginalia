// Ring 8 of the expansion: Plato and the idealists, as the catalog's books name them.
// Every link is tied to a public-domain translation already registered in data/texts.json,
// and gets a text check in data/checks.json.
import { loadDb, upsert } from '../lib/store.mjs';
const NOTE = 'Ring 8 (Plato and the idealists)';
const on = '2026-12-14';
const thinkers = [
  { id: 'plato', name: 'Plato', born: -428, died: -347, origin: 'Athens', summary: 'Athenian philosopher, Socrates\' student and the founder of the Academy. His dialogues, most with Socrates as the main speaker, set the questions of Western philosophy on knowledge, love, justice and the soul. Dates are approximate.' },
  { id: 'schelling', name: 'Friedrich Wilhelm Joseph Schelling', born: 1775, died: 1854, origin: 'Germany', summary: 'German idealist, between Fichte and Hegel. Held that nature and mind are two sides of one absolute, and made art the place where that unity is seen.' },
  { id: 'emerson', name: 'Ralph Waldo Emerson', born: 1803, died: 1882, origin: 'United States', summary: 'American essayist and lecturer, the leading voice of Transcendentalism. Preached self-reliance and trust in one\'s own intuition over custom and authority.' },
  { id: 'spencer', name: 'Herbert Spencer', born: 1820, died: 1903, origin: 'England', summary: 'English philosopher and sociologist who built a system of philosophy on evolution and coined "survival of the fittest". Widely read in Russia in the 1870s and 1880s.' },
  { id: 'eduard-von-hartmann', name: 'Eduard von Hartmann', born: 1842, died: 1906, origin: 'Germany', summary: 'German philosopher who joined Schopenhauer\'s pessimism to Hegel\'s idealism. His Philosophy of the Unconscious made him the most read philosopher in Germany for a time.' },
];
const works = [
  { id: 'plato-symposium', title: 'Symposium', original_title: 'Συμπόσιον', author: 'plato', year: -385, form: 'dialogue', overview: 'Written around 385–370 BCE. At a drinking party the guests each give a speech in praise of Eros. Socrates, retelling what the priestess Diotima taught him, describes love as a climb from desire for one beautiful body to the love of beauty itself.', key_points: ['Pausanias distinguishes a common, bodily love from a heavenly love of the soul.', 'Diotima\'s ladder: love rises from bodies to souls to beauty itself.', 'Alcibiades bursts in drunk and praises Socrates.'] },
  { id: 'plato-republic', title: 'Republic', original_title: 'Πολιτεία', author: 'plato', year: -375, form: 'dialogue', overview: 'Written around 375 BCE. Socrates asks what justice is and answers by designing an ideal city ruled by philosophers, with the soul\'s parts matching the city\'s classes. The work includes the allegory of the cave and banishes most poetry from the city.', key_points: ['Justice is each part of the soul, and of the city, doing its own work.', 'Philosophers should rule, because only they know the Good.', 'Imitative poetry is expelled for feeding the passions and copying copies.'] },
  { id: 'hartmann-philosophy-unconscious', title: 'Philosophy of the Unconscious', original_title: 'Philosophie des Unbewussten', author: 'eduard-von-hartmann', year: 1869, form: 'treatise', overview: 'Hartmann\'s system: an unconscious will and idea drive nature and history toward the point where consciousness sees the misery of existence and ends it. It went through many editions within a decade.', key_points: ['The Unconscious, will and idea together, works purposefully in nature and history.', 'Life holds more pain than pleasure, so the world process tends toward its own end.'] },
];
const link = (id, from, to, locator, claim, src) => ({ id, from, to, type: 'references', locator, claim, sources: [{ source: src, locator }], added_by: 'claude', added_at: on });
const links = [
  link('anna-karenina--symposium--references', 'tolstoy-anna-karenina', 'plato-symposium', 'Part I, ch. 11', 'Over dinner Oblonsky calls his affairs a tragedy. Levin answers that the two kinds of love "Plato defines in his Banquet" are the test of a man, and that only the non-platonic kind talks of tragedy.', 'text-tolstoy-anna-karenina'),
  link('what-is-art--republic--references', 'tolstoy-what-is-art', 'plato-republic', 'ch. 5', 'Tolstoy names Plato in the Republic among the teachers of mankind who went so far as to repudiate all art.', 'text-tolstoy-what-is-art'),
  link('twilight--plato--references', 'nietzsche-twilight', 'plato', '"The Problem of Socrates", §2; "What I Owe to the Ancients", §2', 'Nietzsche calls Socrates and Plato symptoms of decline, and later declares himself a thorough sceptic about Plato, a moralist who was "pre-existently Christian".', 'text-nietzsche-twilight'),
  link('what-is-art--schelling--references', 'tolstoy-what-is-art', 'schelling', 'ch. 3', 'In his survey of aesthetics Tolstoy summarises Schelling: beauty is the infinite perceived in the finite, and art unites the conscious with the unconscious.', 'text-tolstoy-what-is-art'),
  link('bge--schelling--references', 'nietzsche-beyond-good-evil', 'schelling', 'Ch. I, §11', 'Nietzsche mocks the German search for "faculties" after Kant, and the faculty for the transcendental that Schelling named intellectual intuition.', 'text-nietzsche-beyond-good-evil'),
  link('kreutzer-sonata--hartmann--references', 'tolstoy-kreutzer-sonata', 'eduard-von-hartmann', 'ch. 11', 'Pozdnyshev cites "the Schopenhauers, the Hartmanns, and all the Buddhists" on Nirvana as the greatest happiness.', 'text-tolstoy-kreutzer-sonata'),
  link('untimely--philosophy-unconscious--references', 'nietzsche-untimely', 'hartmann-philosophy-unconscious', '"On the Use and Abuse of History", §9', 'Nietzsche ridicules Hartmann\'s Philosophy of the Unconscious as a philosophy of "unconscious irony", whose faith in the world process flatters an age sick with history.', 'text-nietzsche-untimely'),
  link('twilight--emerson--references', 'nietzsche-twilight', 'emerson', '"Skirmishes of an Untimely Man", §13', 'Nietzsche praises Emerson as more enlightened, versatile and subtle than Carlyle, and above all happier.', 'text-nietzsche-twilight'),
  link('untimely--emerson--references', 'nietzsche-untimely', 'emerson', '"Schopenhauer as Educator", §8', 'Nietzsche quotes Emerson on what happens when God "lets loose a thinker on this planet": then all things are at risk.', 'text-nietzsche-untimely'),
  link('genealogy--spencer--references', 'nietzsche-genealogy', 'spencer', 'First Essay, §3; Second Essay, §12', 'Nietzsche cites Spencer\'s equation of "good" with "useful" as more logical than the English psychologists\' theory, though no truer, and attacks his definition of life as adaptation for leaving out the will to power.', 'text-nietzsche-genealogy'),
  link('what-is-art--spencer--references', 'tolstoy-what-is-art', 'spencer', 'ch. 3; ch. 5', 'Tolstoy summarises Spencer\'s theory that art originates in play, and in ch. 5 files it under the "physiological-evolutionary" definitions he rejects.', 'text-tolstoy-what-is-art'),
  link('duel--spencer--references', 'chekhov-duel', 'spencer', 'ch. 1; ch. 4', 'Laevsky remembers his romance as "kisses, and calm evenings, and vows, and Spencer". Von Koren sneers that Laevsky has never read the Spencer he talks down to.', 'text-chekhov-duel'),
];
const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const t of thinkers) if (!has('thinkers', t.id)) await upsert('thinkers', t, { note: NOTE });
for (const w of works) if (!has('works', w.id)) await upsert('works', w, { note: NOTE });
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 8 applied');
