// Ring 10 of the expansion: the English empiricists and utilitarians, Buckle and Malthus, Comte and de Maistre,
// as Dostoevsky, Tolstoy and Nietzsche name them. Every link is tied to a public-domain translation
// already registered in data/texts.json, and gets a text check in data/checks.json.
import { loadDb, upsert } from '../lib/store.mjs';
const NOTE = 'Ring 10 (Hume, Mill, Buckle and Malthus)';
const on = '2026-12-14';
const thinkers = [
  { id: 'locke', name: 'John Locke', born: 1632, died: 1704, origin: 'England', summary: 'English philosopher who argued in An Essay Concerning Human Understanding (1689) that all ideas come from experience. His Two Treatises of Government shaped liberal political thought.' },
  { id: 'hume', name: 'David Hume', born: 1711, died: 1776, origin: 'Scotland', summary: 'Scottish empiricist and sceptic. His doubts about causation and induction, Kant said, woke him from his "dogmatic slumber".' },
  { id: 'bentham', name: 'Jeremy Bentham', born: 1748, died: 1832, origin: 'England', summary: 'English philosopher and legal reformer who founded utilitarianism: the right act is the one that brings the greatest happiness of the greatest number.' },
  { id: 'joseph-de-maistre', name: 'Joseph de Maistre', born: 1753, died: 1821, origin: 'Savoy', summary: 'Savoyard diplomat and Catholic counter-revolutionary who defended throne and altar against the French Revolution. He was Sardinia\'s envoy in St Petersburg from 1803 to 1817.' },
  { id: 'malthus', name: 'Thomas Robert Malthus', born: 1766, died: 1834, origin: 'England', summary: 'English clergyman and economist whose Essay on the Principle of Population (1798) argued that population outgrows the food supply unless held back by misery, vice or restraint.' },
  { id: 'comte', name: 'Auguste Comte', born: 1798, died: 1857, origin: 'France', summary: 'French philosopher who founded positivism and named sociology. Late in life he proposed a "Religion of Humanity" with its own priesthood and calendar of saints.' },
  { id: 'john-stuart-mill', name: 'John Stuart Mill', born: 1806, died: 1873, origin: 'England', summary: 'English philosopher and economist, Bentham\'s heir in utilitarianism, and author of A System of Logic, Principles of Political Economy (1848) and On Liberty (1859).' },
  { id: 'buckle', name: 'Henry Thomas Buckle', born: 1821, died: 1862, origin: 'England', summary: 'English historian whose unfinished History of Civilization in England (1857–61) looked for general laws of history and credited progress to the growth of knowledge rather than to morals or religion.' },
  { id: 'grant-allen', name: 'Grant Allen', born: 1848, died: 1899, origin: 'Canada', summary: 'Canadian-born writer and popularizer of science, a follower of Herbert Spencer, whose Physiological Aesthetics (1877) explained the pleasure of beauty in terms of the nervous system.' },
];
const works = [
  { id: 'malthus-essay-population', title: 'An Essay on the Principle of Population', author: 'malthus', year: 1798, form: 'treatise', overview: 'Malthus argues that population, left unchecked, grows faster than the means of feeding it, so that poverty and hunger are not accidents of bad government but a standing pressure on every society.', key_points: ['Population tends to grow geometrically, food supply only arithmetically.', 'Population is held down by "positive" checks such as famine, disease and war, and by "preventive" ones such as late marriage.', 'Against Godwin and Condorcet: no reform can abolish poverty for good.'] },
];
const link = (id, from, to, locator, claim, src) => ({ id, from, to, type: 'references', locator, claim, sources: [{ source: src, locator }], added_by: 'claude', added_at: on });
const links = [
  // Dostoevsky
  link('notes-underground--buckle--references', 'dostoevsky-notes-underground', 'buckle', 'Part I, ch. 7', 'The Underground Man compares the theory that people turn good by pursuing their own advantage to Buckle\'s claim that civilization makes mankind softer and less fit for war. Both follow logically, he says, yet blood flows in streams through the very century Buckle lived in.', 'text-dostoevsky-notes-underground'),
  link('idiot--malthus--references', 'dostoevsky-idiot', 'malthus', 'Part III, ch. 4', 'Lebedeff calls Malthus a friend of humanity with ill-founded moral principles, and says such a friend of humanity ends up its devourer.', 'text-dostoevsky-idiot'),
  // Tolstoy
  link('anna-karenina--mill--references', 'tolstoy-anna-karenina', 'john-stuart-mill', 'Part I, ch. 3; Part III, ch. 29', 'Oblonsky skims a newspaper article that alludes to Bentham and Mill. Later Levin studies Mill\'s political economy hoping for answers about Russian farming, and finds laws drawn from European conditions that do not fit Russia.', 'text-tolstoy-anna-karenina'),
  link('war-and-peace--buckle--references', 'tolstoy-war-and-peace', 'buckle', 'Second Epilogue, ch. 1; ch. 3', 'Tolstoy says modern historians "from Gibbon to Buckle" still assume that individuals guide nations toward a known aim, and that Buckle threw out the idea of power without finding another way to handle history.', 'text-tolstoy-war-and-peace'),
  link('what-is-art--malthus-essay--references', 'tolstoy-what-is-art', 'malthus-essay-population', 'ch. 7', 'Tolstoy gives Malthus\'s theory of population growing geometrically and food arithmetically as an example of an unfounded theory accepted because it justifies the position of those who hold it.', 'text-tolstoy-what-is-art'),
  link('what-is-art--grant-allen--references', 'tolstoy-what-is-art', 'grant-allen', 'ch. 3; ch. 5', 'Tolstoy summarises Grant Allen, a follower of Spencer, for whom beauty has a physical origin, and later files him under the "physiological-evolutionary" definitions of art.', 'text-tolstoy-what-is-art'),
  link('kingdom-of-god--maistre--references', 'tolstoy-kingdom-of-god', 'joseph-de-maistre', 'ch. 6', 'Tolstoy quotes the Vicomte de Vogüé, who defends war by joining Joseph de Maistre\'s view of it as a divine law of redemption by sacrifice to Darwin\'s struggle for existence.', 'text-tolstoy-kingdom-of-god'),
  link('kingdom-of-god--darwin--references', 'tolstoy-kingdom-of-god', 'darwin', 'ch. 6', 'In the same letters Vogüé writes that he holds "with Darwin" that violent struggle is a law of nature.', 'text-tolstoy-kingdom-of-god'),
  // Nietzsche
  link('twilight--malthus--references', 'nietzsche-twilight', 'malthus', '"Skirmishes of an Untimely Man", §14', 'In "Anti-Darwin" Nietzsche says life is usually abundance, not want, and warns against confusing Malthus with nature.', 'text-nietzsche-twilight'),
  link('twilight--buckle--references', 'nietzsche-twilight', 'buckle', '"Skirmishes of an Untimely Man", §44', 'Nietzsche says the English understand the great man in only two ways: democratically, like Buckle, or religiously, like Carlyle.', 'text-nietzsche-twilight'),
  link('genealogy--buckle--references', 'nietzsche-genealogy', 'buckle', 'First Essay, §4', 'Nietzsche calls Buckle the notorious case of the democratic prejudice in history, in whom the plebeian spirit of modern England broke out "like a slimy volcano".', 'text-nietzsche-genealogy'),
  link('twilight--comte--references', 'nietzsche-twilight', 'comte', '"Skirmishes of an Untimely Man", §4', 'Nietzsche calls Comte the most intelligent of Jesuits, who wanted to lead the French back to Rome by way of science, and says he drew on The Imitation of Christ.', 'text-nietzsche-twilight'),
  link('bge--comte--references', 'nietzsche-beyond-good-evil', 'comte', 'Ch. III, §48', 'Nietzsche finds Comte\'s sociology Catholic and un-German, with Roman logic in its instincts.', 'text-nietzsche-beyond-good-evil'),
  link('bge--hume--references', 'nietzsche-beyond-good-evil', 'hume', 'Ch. VIII, §252', 'Nietzsche names Hume with Hobbes and Locke as the English who lowered the idea of a philosopher for more than a century, and says it was against Hume that Kant rose.', 'text-nietzsche-beyond-good-evil'),
  link('bge--locke--references', 'nietzsche-beyond-good-evil', 'locke', 'Ch. I, §20; Ch. VIII, §252', 'Nietzsche rejects "Locke\'s superficiality" about the origin of ideas, and later approves Schelling\'s "I despise Locke".', 'text-nietzsche-beyond-good-evil'),
  link('bge--bentham--references', 'nietzsche-beyond-good-evil', 'bentham', 'Ch. VII, §228', 'Nietzsche mocks the English utilitarians for plodding in Bentham\'s footsteps, as Bentham plodded in Helvétius\'s, without a single new thought.', 'text-nietzsche-beyond-good-evil'),
  link('bge--mill--references', 'nietzsche-beyond-good-evil', 'john-stuart-mill', 'Ch. VIII, §253', 'Nietzsche names Mill with Darwin and Spencer as respectable but mediocre Englishmen now gaining sway over middle-class European taste: minds suited to collecting small facts and drawing conclusions from them.', 'text-nietzsche-beyond-good-evil'),
  link('untimely--hume--references', 'nietzsche-untimely', 'hume', '"On the Use and Abuse of History", §1', 'Nietzsche cites David Hume\'s satire on people who console themselves that the next twenty years of life will be better than the last.', 'text-nietzsche-untimely'),
];
const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const t of thinkers) if (!has('thinkers', t.id)) await upsert('thinkers', t, { note: NOTE });
for (const w of works) if (!has('works', w.id)) await upsert('works', w, { note: NOTE });
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 10 applied');
