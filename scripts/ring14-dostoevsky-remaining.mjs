// Ring 14 of the expansion: what Dostoevsky's registered novels still name that the catalog lacked:
// Napoleon, the scientists and materialists, Byron, Raphael, Luther, Ryleyev, and Gogol's Dead Souls.
// Every link is tied to a public-domain translation already registered in data/texts.json, and gets
// a text check in data/checks.json.
import { loadDb, upsert } from '../lib/store.mjs';
const NOTE = 'Ring 14 (Dostoevsky\'s remaining references)';
const on = '2026-12-14';
const thinkers = [
  { id: 'raphael', name: 'Raphael', born: 1483, died: 1520, origin: 'Urbino', summary: 'Italian High Renaissance painter. His Sistine Madonna (c. 1512) hangs in Dresden, where Dostoevsky saw it.' },
  { id: 'luther', name: 'Martin Luther', born: 1483, died: 1546, origin: 'Saxony', summary: 'German monk whose Ninety-five Theses (1517) began the Protestant Reformation, and who translated the Bible into German. Legend has him throw his inkstand at the devil.' },
  { id: 'kepler', name: 'Johannes Kepler', born: 1571, died: 1630, origin: 'Württemberg', summary: 'German astronomer who found the three laws of planetary motion.' },
  { id: 'newton', name: 'Isaac Newton', born: 1643, died: 1727, origin: 'England', summary: 'English mathematician and physicist whose Principia (1687) set out the laws of motion and universal gravitation.' },
  { id: 'napoleon', name: 'Napoleon Bonaparte', born: 1769, died: 1821, origin: 'Corsica', summary: 'Corsican-born general who made himself Emperor of the French (1804–15) and invaded Russia in 1812; for many nineteenth-century writers, the model of the extraordinary man.' },
  { id: 'byron', name: 'Lord Byron', born: 1788, died: 1824, origin: 'England', summary: 'English Romantic poet of Childe Harold\'s Pilgrimage and Don Juan, whose brooding, rebellious heroes gave Europe the "Byronic hero".' },
  { id: 'ryleyev', name: 'Kondraty Ryleyev', born: 1795, died: 1826, origin: 'Russia', summary: 'Russian poet and a leader of the Decembrist rising of 1825, hanged in 1826. His historical ballads, the Dumy (Meditations), were long banned.' },
  { id: 'claude-bernard', name: 'Claude Bernard', born: 1813, died: 1878, origin: 'France', summary: 'French physiologist who founded experimental medicine, set out in his Introduction to the Study of Experimental Medicine (1865).' },
  { id: 'vogt', name: 'Carl Vogt', born: 1817, died: 1895, origin: 'Germany', summary: 'German naturalist and popular materialist, remembered for saying that the brain secretes thought as the kidneys secrete urine.' },
  { id: 'moleschott', name: 'Jacob Moleschott', born: 1822, died: 1893, origin: 'Netherlands', summary: 'Dutch physiologist whose The Circuit of Life (1852) made him, with Vogt and Büchner, a leader of German scientific materialism.' },
];
const works = [
  { id: 'gogol-dead-souls', title: 'Dead Souls', original_title: 'Мёртвые души', author: 'gogol', year: 1842, form: 'novel', overview: 'The swindler Chichikov travels the provinces buying up serfs who have died since the last census, to mortgage them as if they were alive. Each landowner he visits is a comic portrait of Russian life.', key_points: ['A gallery of landowners: Manilov, Korobochka ("Madame Box"), Nozdryov, Sobakevich, Plyushkin.', 'The tale of Captain Kopeikin, told inside the novel.', 'Only fragments of the second volume survive; Gogol burned the manuscript shortly before he died.'] },
];
const link = (id, from, to, locator, claim, src) => ({ id, from, to, type: 'references', locator, claim, sources: [{ source: src, locator }], added_by: 'claude', added_at: on });
const links = [
  link('crime-punishment--napoleon--references', 'dostoevsky-crime-punishment', 'napoleon', 'Part III, ch. 5; Part V, ch. 4', 'Raskolnikov\'s article names Napoleon among the lawgivers who were all criminals, Porfiry asks whether all Russians now think themselves Napoleons, and Raskolnikov later tells Sonya: "I wanted to become a Napoleon, that is why I killed her."', 'text-dostoevsky-crime-punishment'),
  link('crime-punishment--newton--references', 'dostoevsky-crime-punishment', 'newton', 'Part III, ch. 5', 'Raskolnikov tells Porfiry that if Kepler\'s and Newton\'s discoveries could have become known only by sacrificing a hundred lives, Newton would have had the right, even the duty, to eliminate them.', 'text-dostoevsky-crime-punishment'),
  link('crime-punishment--kepler--references', 'dostoevsky-crime-punishment', 'kepler', 'Part III, ch. 5', 'Kepler is named with Newton in Raskolnikov\'s example of discoveries that would justify sacrificing lives.', 'text-dostoevsky-crime-punishment'),
  link('crime-punishment--raphael--references', 'dostoevsky-crime-punishment', 'raphael', 'Part V, ch. 1; Part VI, ch. 4', 'Lebeziatnikov calls useful work better than the work of a Raphael or a Pushkin, and Svidrigailov says his young fiancée\'s face is like Raphael\'s Sistine Madonna.', 'text-dostoevsky-crime-punishment'),
  link('notes-underground--napoleon--references', 'dostoevsky-notes-underground', 'napoleon', 'Part I, ch. 7', 'Against the theory that civilization makes people gentler, the Underground Man points to the bloodshed of the century: "Take Napoleon—the Great and also the present one."', 'text-dostoevsky-notes-underground'),
  link('idiot--napoleon--references', 'dostoevsky-idiot', 'napoleon', 'Part IV, ch. 4', 'General Ivolgin tells Myshkin a long tale of having served as Napoleon\'s page in Moscow in 1812.', 'text-dostoevsky-idiot'),
  link('idiot--dead-souls--references', 'dostoevsky-idiot', 'gogol-dead-souls', 'Part IV, ch. 4', 'When General Ivolgin passes off a story as his own, his son Kolya cries that it was Gogol, in Dead Souls.', 'text-dostoevsky-idiot'),
  link('idiot--gogol--references', 'dostoevsky-idiot', 'gogol', 'Part IV, ch. 1', 'In his essay on ordinary people the narrator uses Gogol\'s Podkolesin and Pirogov as types: the bridegroom who flees his wedding, and the stupid man wholly sure of his own talents.', 'text-dostoevsky-idiot'),
  link('karamazov--napoleon--references', 'dostoevsky-karamazov', 'napoleon', 'Part II, Book V, ch. 2', 'Smerdyakov says it would have been a good thing if Napoleon had conquered Russia in 1812: a clever nation would have annexed a very stupid one.', 'text-dostoevsky-karamazov'),
  link('karamazov--claude-bernard--references', 'dostoevsky-karamazov', 'claude-bernard', 'Part IV, Book XI, ch. 4; Book XII, ch. 9', 'In prison Dmitri asks Alyosha who Claude Bernard was, and makes "Bernards" his word for clever materialists like Rakitin; he mutters it again at his trial.', 'text-dostoevsky-karamazov'),
  link('karamazov--luther--references', 'dostoevsky-karamazov', 'luther', 'Part IV, Book XI, ch. 9', 'When Ivan throws a glass at his visitor, the devil cries that he "remembers Luther\'s inkstand".', 'text-dostoevsky-karamazov'),
  link('karamazov--byron--references', 'dostoevsky-karamazov', 'byron', 'Part IV, Book XII, ch. 14', 'In his reply the prosecutor mocks the defence\'s picture of Smerdyakov as a Byronic hero avenging his illegitimate birth: "a romance in the Byronic style".', 'text-dostoevsky-karamazov'),
  link('karamazov--dead-souls--references', 'dostoevsky-karamazov', 'gogol-dead-souls', 'Part III, Book VIII, ch. 7', 'At Mokroe, Kalganov reports that Maximov claims Gogol wrote Dead Souls about him.', 'text-dostoevsky-karamazov'),
  link('demons--byron--references', 'dostoevsky-demons', 'byron', 'Part II, ch. 1, §2', 'Stepan Trofimovitch calls Turgenev\'s Bazarov "an indistinct mixture of Nozdryov and Byron".', 'text-dostoevsky-demons'),
  link('demons--raphael--references', 'dostoevsky-demons', 'raphael', 'Part II, ch. 5, §3; Part III, ch. 1, §4', 'Stepan Trofimovitch is set on speaking of the Sistine Madonna at the fête, and there declares Shakespeare and Raphael more precious than the emancipation of the serfs.', 'text-dostoevsky-demons'),
  link('demons--moleschott--references', 'dostoevsky-demons', 'moleschott', 'Part II, ch. 6, §2', 'A lieutenant who smashed his landlady\'s icon with an axe had laid out the works of Vogt, Moleschott and Büchner on lecterns, and burned a church candle before each.', 'text-dostoevsky-demons'),
  link('demons--vogt--references', 'dostoevsky-demons', 'vogt', 'Part II, ch. 6, §2', 'Vogt heads the lieutenant\'s three materialists set out on lecterns with church candles before them.', 'text-dostoevsky-demons'),
  link('demons--buchner--references', 'dostoevsky-demons', 'buchner', 'Part II, ch. 6, §2', 'Büchner\'s works stand on the third lectern of the lieutenant\'s materialist shrine.', 'text-dostoevsky-demons'),
  link('demons--ryleyev--references', 'dostoevsky-demons', 'ryleyev', 'Part II, ch. 6, §4', 'Pyotr Verkhovensky tells Lembke that Stepan Trofimovitch keeps forbidden books, "Ryliev\'s \'Reflections,\' all Herzen\'s works".', 'text-dostoevsky-demons'),
  link('demons--dead-souls--references', 'dostoevsky-demons', 'gogol-dead-souls', 'Part I, ch. 3, §10; Part III, ch. 1, §1', 'Stepan Trofimovitch calls Praskovya "Gogol\'s Madame Box" (Korobochka), only spiteful, and the narrator compares the town\'s hangers-on to Gogol\'s Tentyotnikov.', 'text-dostoevsky-demons'),
];
const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const t of thinkers) if (!has('thinkers', t.id)) await upsert('thinkers', t, { note: NOTE });
for (const w of works) if (!has('works', w.id)) await upsert('works', w, { note: NOTE });
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 14 applied');
