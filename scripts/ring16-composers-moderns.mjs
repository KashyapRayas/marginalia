// Ring 16 of the expansion: the composers Tolstoy and Nietzsche write about, and the moderns Nietzsche
// names that the catalog lacked. Every link is tied to a public-domain translation already in
// data/texts.json, and gets a text check in data/checks.json.
import { loadDb, upsert } from '../lib/store.mjs';
const NOTE = 'Ring 16 (composers, and Nietzsche\'s remaining moderns)';
const on = '2026-12-14';
const thinkers = [
  { id: 'machiavelli', name: 'Niccolò Machiavelli', born: 1469, died: 1527, origin: 'Florence', summary: 'Florentine diplomat and political writer. The Prince advises a ruler on winning and keeping power without the moral pieties of earlier advice books.' },
  { id: 'bacon', name: 'Francis Bacon', born: 1561, died: 1626, origin: 'England', summary: 'English statesman and philosopher who called for a new, experimental method in natural science, set out in his Novum Organum (1620).' },
  { id: 'hobbes', name: 'Thomas Hobbes', born: 1588, died: 1679, origin: 'England', summary: 'English philosopher. His Leviathan (1651) argues that people give up their natural liberty to an absolute sovereign to escape a war of all against all.' },
  { id: 'lessing', name: 'Gotthold Ephraim Lessing', born: 1729, died: 1781, origin: 'Saxony', summary: 'German dramatist and critic of the Enlightenment, author of Nathan the Wise and Laocoön, and a model of clear German prose.' },
  { id: 'mozart', name: 'Wolfgang Amadeus Mozart', born: 1756, died: 1791, origin: 'Salzburg', summary: 'Austrian composer of operas (The Marriage of Figaro, Don Giovanni, The Magic Flute), symphonies and concertos, and for later ages the model of Classical grace.' },
  { id: 'beethoven', name: 'Ludwig van Beethoven', born: 1770, died: 1827, origin: 'Bonn', summary: 'German composer whose symphonies, piano sonatas and string quartets carry music from Classicism into Romanticism. He wrote his last works after he had gone deaf.' },
  { id: 'holderlin', name: 'Friedrich Hölderlin', born: 1770, died: 1843, origin: 'Württemberg', summary: 'German poet of hymns and odes to the gods of Greece, and of the novel Hyperion. He spent the last thirty-six years of his life mentally ill, in a tower room in Tübingen.' },
  { id: 'mendelssohn', name: 'Felix Mendelssohn', born: 1809, died: 1847, origin: 'Hamburg', summary: 'German composer, pianist and conductor of the early Romantic period, whose 1829 Berlin performance of Bach\'s St Matthew Passion began the Bach revival.' },
  { id: 'schumann', name: 'Robert Schumann', born: 1810, died: 1856, origin: 'Saxony', summary: 'German Romantic composer and music critic, known for his piano cycles and songs. He wrote incidental music for Byron\'s Manfred.' },
];
const works = [
  { id: 'machiavelli-prince', title: 'The Prince', original_title: 'Il Principe', author: 'machiavelli', year: 1532, form: 'treatise', overview: 'A short handbook for a new ruler on how to win and hold a state, by force and cunning where needed, since a prince who always acts virtuously will come to ruin among so many who are not.', key_points: ['Written in 1513, after Machiavelli lost his post in Florence; printed in 1532, five years after his death.', 'It is safer to be feared than loved, if one cannot be both.', 'A prince must know how to be both the fox and the lion.'] },
  { id: 'beethoven-kreutzer-sonata', title: 'Kreutzer Sonata', original_title: 'Violinsonate Nr. 9 A-Dur, op. 47', author: 'beethoven', year: 1803, form: 'music', overview: 'A sonata for violin and piano in three movements, first played in Vienna in 1803 by Beethoven and the violinist George Bridgetower. On publication in 1805 Beethoven dedicated it to the French violinist Rodolphe Kreutzer, who is said never to have played it.', key_points: ['A slow introduction gives way to a stormy, fast first movement.', 'Tolstoy took the title of his 1889 novella from it.'] },
  { id: 'beethoven-ninth-symphony', title: 'Symphony No. 9', original_title: 'Sinfonie Nr. 9 d-Moll, op. 125', author: 'beethoven', year: 1824, form: 'music', overview: 'Beethoven\'s last symphony, first performed in Vienna in 1824, when he was almost completely deaf. In the finale, voices sing Schiller\'s Ode to Joy and its call for all people to become brothers.', key_points: ['Voices enter only in the last movement.', 'The finale sets lines from Schiller\'s Ode to Joy (1785).'] },
];
const link = (id, from, to, locator, claim, src) => ({ id, from, to, type: 'references', locator, claim, sources: [{ source: src, locator }], added_by: 'claude', added_at: on });
const BT = 'nietzsche-birth-tragedy', BGE = 'nietzsche-beyond-good-evil', TI = 'nietzsche-twilight', UM = 'nietzsche-untimely', WA = 'tolstoy-what-is-art';
const DS = '"David Strauss, the Confessor and the Writer"', SE = '"Schopenhauer as Educator"';
const links = [
  link('kreutzer--kreutzer-sonata--references', 'tolstoy-kreutzer-sonata', 'beethoven-kreutzer-sonata', 'ch. 23', 'Pozdnyshev\'s wife and the violinist play Beethoven\'s Kreutzer Sonata. He says its first presto carries him into the composer\'s state of soul, and that such music stirs up an excitement it never brings to a conclusion.', 'text-tolstoy-kreutzer-sonata'),
  link('what-is-art--ninth-symphony--references', WA, 'beethoven-ninth-symphony', 'ch. 16', 'Tolstoy\'s test case for bad art: the Ninth Symphony neither transmits the highest religious feeling nor unites ordinary people in one feeling, so he ranks it as bad art.', 'text-tolstoy-what-is-art'),
  link('what-is-art--ode-to-joy--references', WA, 'schiller-ode-to-joy', 'ch. 16', 'Tolstoy notes that the Ninth Symphony ends with Schiller\'s poem on feeling that unites people, but says the music does not accord with it: it unites only a few.', 'text-tolstoy-what-is-art'),
  link('what-is-art--beethoven--references', WA, 'beethoven', 'ch. 12; ch. 14', 'Tolstoy blames criticism for praising the works Beethoven wrote after he went deaf, which he calls unfinished and unintelligible, and tells of hearing the late Sonata Op. 101 as an example of such music.', 'text-tolstoy-what-is-art'),
  link('birth-tragedy--beethoven--references', BT, 'beethoven', '§1', 'To approach the Dionysian, Nietzsche asks the reader to turn Beethoven\'s "jubilee-song" into a painting.', 'text-nietzsche-birth-tragedy'),
  link('bge--mozart--references', BGE, 'mozart', 'Ch. VIII, §245', 'Nietzsche says the "good old" time sang itself out in Mozart, whose rococo can still speak to something left in us.', 'text-nietzsche-beyond-good-evil'),
  link('bge--beethoven--references', BGE, 'beethoven', 'Ch. VIII, §245', 'Beethoven, for Nietzsche, is the event between an old soul breaking down and a future one always coming: the music in which the Europe of Rousseau and Napoleon learned to sing.', 'text-nietzsche-beyond-good-evil'),
  link('bge--mendelssohn--references', BGE, 'mendelssohn', 'Ch. VIII, §245', 'Nietzsche calls Mendelssohn "that halcyon master", quickly admired and as quickly forgotten: "the beautiful episode of German music".', 'text-nietzsche-beyond-good-evil'),
  link('bge--schumann--references', BGE, 'schumann', 'Ch. VIII, §245', 'Nietzsche calls it a relief that Schumann\'s Romanticism has been surmounted, finds his taste a petty one, and calls his Manfred music "a mistake and a misunderstanding".', 'text-nietzsche-beyond-good-evil'),
  link('bge--prince--references', BGE, 'machiavelli-prince', 'Ch. II, §28', 'German prose, Nietzsche says, even Lessing\'s, cannot imitate the tempo of Machiavelli, who in his Principe sets out long, dangerous thoughts at a gallop.', 'text-nietzsche-beyond-good-evil'),
  link('twilight--prince--references', TI, 'machiavelli-prince', '"What I Owe to the Ancients", §2', 'Thucydides, "and perhaps Machiavelli\'s principe", are the nearest to Nietzsche in their resolve not to deceive themselves.', 'text-nietzsche-twilight'),
  link('bge--bacon--references', BGE, 'bacon', 'Ch. VIII, §252', 'The English are "not a philosophical race", Nietzsche says: Bacon stands for an attack on the philosophical spirit itself.', 'text-nietzsche-beyond-good-evil'),
  link('bge--hobbes--references', BGE, 'hobbes', 'Ch. VIII, §252; Ch. IX, §294', 'Nietzsche names Hobbes with Hume and Locke among those who lowered the idea of a philosopher, and later quotes his remark that laughing is an infirmity of human nature, before ranking philosophers by their laughter.', 'text-nietzsche-beyond-good-evil'),
  link('bge--lessing--references', BGE, 'lessing', 'Ch. II, §28', 'Lessing is the exception to German heaviness, Nietzsche says, owing to his histrionic nature: the translator of Bayle who took refuge with Diderot and Voltaire.', 'text-nietzsche-beyond-good-evil'),
  link('untimely--lessing--references', UM, 'lessing', `${DS}, §4; ${SE}, §2`, 'Nietzsche mocks Strauss\'s reverence for Lessing in the first meditation, and in the third calls Lessing "the most tempting of all models for prose style", whose manner Schopenhauer avoided.', 'text-nietzsche-untimely'),
  link('untimely--holderlin--references', UM, 'holderlin', `${DS}, §2; ${SE}, §3`, 'Nietzsche recalls Philistines feasting in memory of Hölderlin, an anti-Philistine "wrecked by Philistinism", and says Germany\'s Hölderlins were undone by its culture.', 'text-nietzsche-untimely'),
  link('untimely--beethoven--references', UM, 'beethoven', `${DS}, §5; ${SE}, §3`, 'Nietzsche ridicules Strauss for likening Beethoven to "sweetmeats", and counts Beethoven among the iron natures that could hold out against German culture.', 'text-nietzsche-untimely'),
];
const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const t of thinkers) if (!has('thinkers', t.id)) await upsert('thinkers', t, { note: NOTE });
for (const w of works) if (!has('works', w.id)) await upsert('works', w, { note: NOTE });
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 16 applied');
