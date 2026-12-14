// Ring 9 of the expansion: the aestheticians Tolstoy surveys, and the writers Nietzsche attacks by name.
// Every link is tied to a public-domain translation already registered in data/texts.json,
// and gets a text check in data/checks.json.
import { loadDb, upsert } from '../lib/store.mjs';
const NOTE = 'Ring 9 (the aestheticians, Carlyle and Darwin)';
const on = '2026-12-14';
const thinkers = [
  { id: 'aristotle', name: 'Aristotle', born: -384, died: -322, origin: 'Stagira (Macedonia)', summary: 'Plato\'s student and Alexander the Great\'s tutor, who wrote on nearly every field of knowledge. His Poetics explains tragedy as arousing pity and fear to bring about their catharsis.' },
  { id: 'baumgarten', name: 'Alexander Gottlieb Baumgarten', born: 1714, died: 1762, origin: 'Prussia', summary: 'German philosopher of the Leibniz–Wolff school who coined "aesthetics" for the science of sensuous knowledge, with beauty as its object.' },
  { id: 'fichte', name: 'Johann Gottlieb Fichte', born: 1762, died: 1814, origin: 'Saxony', summary: 'German idealist who built Kant\'s philosophy into a system grounded in the self-positing I. His Addresses to the German Nation (1808) made him a voice of German nationalism.' },
  { id: 'carlyle', name: 'Thomas Carlyle', born: 1795, died: 1881, origin: 'Scotland', summary: 'Scottish essayist and historian of the French Revolution. In On Heroes, Hero-Worship and the Heroic in History he argued that history is the work of great men.' },
  { id: 'darwin', name: 'Charles Darwin', born: 1809, died: 1882, origin: 'England', summary: 'English naturalist whose On the Origin of Species (1859) explained the evolution of life by natural selection, and whose Descent of Man (1871) extended it to humans.' },
];
const works = [
  { id: 'darwin-descent-of-man', title: 'The Descent of Man, and Selection in Relation to Sex', author: 'darwin', year: 1871, form: 'treatise', overview: 'Darwin applies evolution to human beings, arguing that they descend from earlier primates, and sets out sexual selection: traits such as birds\' plumage spread because mates prefer them.', key_points: ['Humans share descent with other animals; the differences are of degree, not kind.', 'Sexual selection: some traits spread because the other sex finds them attractive.', 'The moral sense has natural origins in social instincts.'] },
];
const link = (id, from, to, locator, claim, src) => ({ id, from, to, type: 'references', locator, claim, sources: [{ source: src, locator }], added_by: 'claude', added_at: on });
const links = [
  link('what-is-art--baumgarten--references', 'tolstoy-what-is-art', 'baumgarten', 'ch. 2; ch. 3', 'Tolstoy dates aesthetics from Baumgarten, who "founded" it in 1750, and opens his survey of theories of beauty with Baumgarten\'s: truth is the object of logical knowledge, beauty of sensuous knowledge.', 'text-tolstoy-what-is-art'),
  link('what-is-art--fichte--references', 'tolstoy-what-is-art', 'fichte', 'ch. 3', 'Tolstoy summarises Fichte\'s aesthetics: the world has two sides, the sum of our limits and the sum of our free activity, and beauty is seen from the second.', 'text-tolstoy-what-is-art'),
  link('what-is-art--descent-of-man--references', 'tolstoy-what-is-art', 'darwin-descent-of-man', 'ch. 3', 'Tolstoy cites the Descent of Man for Darwin\'s view that the feeling for beauty is natural to animals as well as to man.', 'text-tolstoy-what-is-art'),
  link('twilight--carlyle--references', 'nietzsche-twilight', 'carlyle', '"Skirmishes of an Untimely Man", §12; §44', 'Nietzsche calls Carlyle\'s life an "unconscious and involuntary farce" of heroic moralising, and later names Carlyle\'s religious cult of the great man as one way of misunderstanding genius.', 'text-nietzsche-twilight'),
  link('bge--carlyle--references', 'nietzsche-beyond-good-evil', 'carlyle', 'Ch. VIII, §252', 'Nietzsche calls Carlyle a half-actor and rhetorician who hid under passionate grimaces what England lacked: real power of intellect.', 'text-nietzsche-beyond-good-evil'),
  link('twilight--darwin--references', 'nietzsche-twilight', 'darwin', '"Skirmishes of an Untimely Man", §14', 'In "Anti-Darwin" Nietzsche calls the struggle for existence more assumption than fact: life is usually abundance, any struggle is for power, and where it happens the weak prevail because they are many and more cunning.', 'text-nietzsche-twilight'),
  link('untimely--darwin--references', 'nietzsche-untimely', 'darwin', '"David Strauss, the Confessor and the Writer", §7', 'Nietzsche mocks Strauss for extolling Darwin as one of mankind\'s greatest benefactors and then building an ethics that ignores Darwin entirely.', 'text-nietzsche-untimely'),
  link('crime-punishment--darwin--references', 'dostoevsky-crime-punishment', 'darwin', 'Part V, ch. 1', 'Lebeziatnikov, the novel\'s earnest progressive, has tried expounding "the Darwinian theory" to Luzhin, who has begun to listen sarcastically.', 'text-dostoevsky-crime-punishment'),
  link('crime-punishment--fourier--references', 'dostoevsky-crime-punishment', 'fourier', 'Part V, ch. 1', 'In the same passage Lebeziatnikov has also tried expounding "the system of Fourier" to Luzhin.', 'text-dostoevsky-crime-punishment'),
  link('birth-tragedy--aristotle--references', 'nietzsche-birth-tragedy', 'aristotle', '§22', 'Nietzsche complains that since Aristotle no account of the tragic effect has started from the hearer\'s aesthetic response. The usual ones, such as fear and pity forced to a discharge, treat the audience only as moral beings.', 'text-nietzsche-birth-tragedy'),
  link('twilight--aristotle--references', 'nietzsche-twilight', 'aristotle', '"What I Owe to the Ancients", §5', 'Nietzsche says the tragic feeling has been misunderstood "not only by Aristotle" but by the pessimists. Tragedy says yes to life; it is not, as Aristotle had it, a purging of terror and pity.', 'text-nietzsche-twilight'),
];
const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const t of thinkers) if (!has('thinkers', t.id)) await upsert('thinkers', t, { note: NOTE });
for (const w of works) if (!has('works', w.id)) await upsert('works', w, { note: NOTE });
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 9 applied');
