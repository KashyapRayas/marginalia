// Ring 17 of the expansion: the works Tolstoy holds up as the best modern art in What Is Art? (ch. 16),
// and the Decadent poets he quotes against themselves (ch. 10). Every link is tied to the public-domain
// translation in data/texts.json (pg64908) and gets a text check in data/checks.json.
import { loadDb, upsert } from '../lib/store.mjs';
const NOTE = 'Ring 17 (Tolstoy\'s canon in What Is Art?)';
const on = '2026-12-14';
const thinkers = [
  { id: 'harriet-beecher-stowe', name: 'Harriet Beecher Stowe', born: 1811, died: 1896, origin: 'Connecticut', summary: 'American writer and abolitionist whose novel Uncle Tom\'s Cabin (1852) turned many Northern readers against slavery.' },
  { id: 'george-eliot', name: 'George Eliot', born: 1819, died: 1880, origin: 'England', summary: 'English novelist, the pen name of Mary Ann Evans, author of Adam Bede and Middlemarch. She translated Strauss\'s Life of Jesus and Feuerbach\'s Essence of Christianity into English.' },
  { id: 'mallarme', name: 'Stéphane Mallarmé', born: 1842, died: 1898, origin: 'Paris', summary: 'French Symbolist poet whose difficult, allusive verse holds that poetry should suggest rather than name.' },
  { id: 'verlaine', name: 'Paul Verlaine', born: 1844, died: 1896, origin: 'Metz', summary: 'French poet of the Symbolist generation, known for the musical vagueness of his verse and for a turbulent life that included his affair with Rimbaud.' },
];
const works = [
  { id: 'dickens-christmas-carol', title: 'A Christmas Carol', author: 'dickens', year: 1843, form: 'novella', overview: 'The miser Ebenezer Scrooge is visited on Christmas Eve by the ghost of his partner Marley and by three spirits, of Christmas past, present and yet to come, and wakes a generous man.', key_points: ['Published in December 1843.', 'Scrooge sees his clerk Bob Cratchit\'s family, and the sick child Tiny Tim.'] },
  { id: 'stowe-uncle-toms-cabin', title: 'Uncle Tom\'s Cabin', author: 'harriet-beecher-stowe', year: 1852, form: 'novel', overview: 'The enslaved Tom is sold away from his family and passes through kind and cruel masters, keeping his Christian faith until he is beaten to death on Simon Legree\'s plantation. Eliza escapes north with her child across the frozen Ohio River.', key_points: ['First serialized in 1851–52 in the antislavery paper The National Era.', 'The best-selling novel of the nineteenth century.'] },
  { id: 'eliot-adam-bede', title: 'Adam Bede', author: 'george-eliot', year: 1859, form: 'novel', overview: 'In an English village in 1799, the carpenter Adam Bede loves Hetty Sorrel, who is seduced by the young squire Arthur Donnithorne. Condemned for killing her baby, she is reprieved at the last moment and transported. The Methodist preacher Dinah Morris stands by her in prison.', key_points: ['George Eliot\'s first full-length novel.', 'Dinah Morris is a woman preacher among the Methodists.'] },
  { id: 'dickens-tale-of-two-cities', title: 'A Tale of Two Cities', author: 'dickens', year: 1859, form: 'novel', overview: 'Set in London and Paris before and during the French Revolution. Charles Darnay, a French aristocrat who has renounced his family, is condemned in Paris, and the dissolute lawyer Sydney Carton, who looks like him, takes his place at the guillotine.', key_points: ['Published in weekly parts in 1859 in Dickens\'s magazine All the Year Round.', 'It opens: "It was the best of times, it was the worst of times".'] },
  { id: 'dostoevsky-house-of-the-dead', title: 'The House of the Dead', original_title: 'Записки из Мёртвого дома', author: 'dostoevsky', year: 1862, form: 'novel', overview: 'The memoirs of a nobleman serving ten years of penal servitude in Siberia for killing his wife. The narrator is invented; the prison and its convicts come from Dostoevsky\'s own four years in the Omsk prison camp after the Petrashevsky affair.', key_points: ['Serialized from 1860 and published as a book in 1862.', 'Also translated as Notes from a Dead House and Memoirs from the House of Death.'] },
];
const link = (id, from, to, locator, claim) => ({ id, from, to, type: 'references', locator, claim, sources: [{ source: 'text-tolstoy-what-is-art', locator }], added_by: 'claude', added_at: on });
const WA = 'tolstoy-what-is-art';
const HIGH = 'among his modern examples of the highest art, the art that flows from love of God and man';
const links = [
  link('what-is-art--robbers--references', WA, 'schiller-robbers', 'ch. 16', `Tolstoy names Schiller's The Robbers first ${HIGH}.`),
  link('what-is-art--tale-of-two-cities--references', WA, 'dickens-tale-of-two-cities', 'ch. 16', `Tolstoy names A Tale of Two Cities, with Dickens's Christmas stories, ${HIGH}.`),
  link('what-is-art--christmas-carol--references', WA, 'dickens-christmas-carol', 'ch. 16', `Tolstoy names A Christmas Carol ${HIGH}.`),
  link('what-is-art--uncle-toms-cabin--references', WA, 'stowe-uncle-toms-cabin', 'ch. 16', `Tolstoy names Uncle Tom's Cabin ${HIGH}.`),
  link('what-is-art--house-of-the-dead--references', WA, 'dostoevsky-house-of-the-dead', 'ch. 16', `Tolstoy names Dostoevsky's works, "especially his Memoirs from the House of Death", ${HIGH}.`),
  link('what-is-art--adam-bede--references', WA, 'eliot-adam-bede', 'ch. 16', `Tolstoy names George Eliot's Adam Bede ${HIGH}.`),
  link('what-is-art--don-quixote--references', WA, 'cervantes-don-quixote', 'ch. 16', 'Tolstoy names Don Quixote among the few works that might count as good universal art, though he finds even these comprehensible mainly to their own circle.'),
  link('what-is-art--pickwick--references', WA, 'dickens-pickwick', 'ch. 16', 'Tolstoy names The Pickwick Papers, with David Copperfield, among the few works that might count as good universal art, though he finds even these comprehensible mainly to their own circle.'),
  link('what-is-art--verlaine--references', WA, 'verlaine', 'ch. 10', 'Tolstoy quotes Verlaine\'s "Art poétique", which asks for music above all and for verse where the vague joins the precise, as a recipe for obscure poetry.'),
  link('what-is-art--mallarme--references', WA, 'mallarme', 'ch. 10', 'Tolstoy quotes Mallarmé\'s view that the charm of poetry lies in guessing its meaning, so that there should always be an enigma in poetry.'),
];
const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const t of thinkers) if (!has('thinkers', t.id)) await upsert('thinkers', t, { note: NOTE });
for (const w of works) if (!has('works', w.id)) await upsert('works', w, { note: NOTE });
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 17 applied');
