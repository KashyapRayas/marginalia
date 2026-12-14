// Ring 13 of the expansion: the Russian poets, fabulists, playwrights and émigrés that Dostoevsky,
// Tolstoy and Chekhov name. Every link is tied to a public-domain translation already registered in
// data/texts.json, and gets a text check in data/checks.json.
import { loadDb, upsert } from '../lib/store.mjs';
const NOTE = 'Ring 13 (the Russian contemporaries)';
const on = '2026-12-14';
const thinkers = [
  { id: 'derzhavin', name: 'Gavrila Derzhavin', born: 1743, died: 1816, origin: 'Russia', summary: 'The leading Russian poet of Catherine the Great\'s reign. His ode "God" (1784) contains the famous line "I am a tsar, I am a slave, I am a worm, I am a god".' },
  { id: 'krylov', name: 'Ivan Krylov', born: 1769, died: 1844, origin: 'Russia', summary: 'Russia\'s great fabulist. Many of his fables, some adapted from La Fontaine, became proverbs.' },
  { id: 'zhukovsky', name: 'Vasily Zhukovsky', born: 1783, died: 1852, origin: 'Russia', summary: 'Romantic poet and translator who brought Gray, Schiller and the Odyssey into Russian, and tutored the future Alexander II.' },
  { id: 'tyutchev', name: 'Fyodor Tyutchev', born: 1803, died: 1873, origin: 'Russia', summary: 'Lyric poet and diplomat, a Slavophile in politics, whose short metaphysical poems were championed by Nekrasov and later by the Symbolists.' },
  { id: 'kukolnik', name: 'Nestor Kukolnik', born: 1809, died: 1868, origin: 'Russia', summary: 'Author of patriotic verse dramas such as The Hand of the Almighty Saved the Fatherland (1834), celebrated in the 1830s and soon forgotten.' },
  { id: 'herzen', name: 'Alexander Herzen', born: 1812, died: 1870, origin: 'Russia', summary: 'Writer and socialist who emigrated in 1847 and ran the free Russian press from London, including the newspaper The Bell (1857–67); author of the memoir My Past and Thoughts.' },
  { id: 'bakunin', name: 'Mikhail Bakunin', born: 1814, died: 1876, origin: 'Russia', summary: 'Russian revolutionary and founder of collectivist anarchism, who fought on the barricades of 1848–49 and broke with Marx in the First International.' },
  { id: 'nekrasov', name: 'Nikolay Nekrasov', born: 1821, died: 1878, origin: 'Russia', summary: 'Poet of peasant suffering and editor of The Contemporary, who published Dostoevsky\'s Poor Folk in 1846.' },
  { id: 'ostrovsky', name: 'Alexander Ostrovsky', born: 1823, died: 1886, origin: 'Russia', summary: 'Playwright of Moscow merchant life, best known for The Storm (1859), who largely created the Russian repertory of plays.' },
  { id: 'leskov', name: 'Nikolai Leskov', born: 1831, died: 1895, origin: 'Russia', summary: 'Storyteller of provincial and religious Russia, author of Lady Macbeth of the Mtsensk District and The Enchanted Wanderer.' },
];
const link = (id, from, to, locator, claim, src) => ({ id, from, to, type: 'references', locator, claim, sources: [{ source: src, locator }], added_by: 'claude', added_at: on });
const links = [
  // Dostoevsky
  link('demons--herzen--references', 'dostoevsky-demons', 'herzen', 'Part II, ch. 6, §3; ch. 7, §2; ch. 9', 'Pyotr Verkhovensky tells Lembke the revolutionary poem passed around town is said to be Herzen\'s tribute to Shatov; the lame teacher says Herzen spent his whole life on the future organisation of society; and Herzen\'s works and a bound volume of The Bell are taken in the search of Stepan Trofimovitch\'s rooms.', 'text-dostoevsky-demons'),
  link('demons--krylov--references', 'dostoevsky-demons', 'krylov', 'Part I, ch. 1, §9; ch. 5, §4', 'Shatov says Belinsky, like the Inquisitive Man in Krylov\'s fable, missed the elephant in the museum and stared at the French socialist beetles. Later Captain Lebyadkin offers to read "a Krylov\'s fable" called "The Cockroach", which turns out to be his own.', 'text-dostoevsky-demons'),
  link('demons--derzhavin--references', 'dostoevsky-demons', 'derzhavin', 'Part II, ch. 2, §2', 'Captain Lebyadkin tells Stavrogin he is "a slave, a worm, but not a God", which is where he differs from Derzhavin, turning the line from Derzhavin\'s ode "God".', 'text-dostoevsky-demons'),
  link('demons--kukolnik--references', 'dostoevsky-demons', 'kukolnik', 'Part I, ch. 1, §5; Part II, ch. 9', 'Stepan Trofimovitch looks like the engraved portrait of the poet Kukolnik that Varvara Petrovna fell for as a girl, and the narrator later calls him "the Kukolnik" who bore himself so loftily before them.', 'text-dostoevsky-demons'),
  link('karamazov--nekrasov--references', 'dostoevsky-karamazov', 'nekrasov', 'Part II, Book V, ch. 4', 'In "Rebellion" Ivan cites Nekrasov\'s lines on a peasant who lashes his foundering horse "on its meek eyes", as an example of the Russian pleasure in inflicting pain.', 'text-dostoevsky-karamazov'),
  link('karamazov--tyutchev--references', 'dostoevsky-karamazov', 'tyutchev', 'Part II, Book V, ch. 5', 'Introducing "The Grand Inquisitor", Ivan quotes Tyutchev\'s lines bearing witness that Christ, carrying the cross in a slave\'s dress, went wandering through Russia and blessed it.', 'text-dostoevsky-karamazov'),
  link('karamazov--ostrovsky--references', 'dostoevsky-karamazov', 'ostrovsky', 'Part IV, Book XII, ch. 13', 'In his closing speech the defence counsel Fetyukovitch asks the jury not to fear certain words and ideas, like the Moscow women in Ostrovsky\'s play who are scared at the sound of them.', 'text-dostoevsky-karamazov'),
  link('karamazov--bakunin--references', 'dostoevsky-karamazov', 'bakunin', 'Part I, Book I, ch. 2', 'The liberal Miüsov had known Proudhon and Bakunin personally.', 'text-dostoevsky-karamazov'),
  // Tolstoy
  link('anna-karenina--krylov--references', 'tolstoy-anna-karenina', 'krylov', 'Part VII, ch. 6', 'Levin quips that sending a man abroad is like punishing a fish by putting it into water, then remembers the idea came from a Krylov fable by way of an acquaintance and a newspaper.', 'text-tolstoy-anna-karenina'),
  link('what-is-art--ostrovsky--references', 'tolstoy-what-is-art', 'ostrovsky', 'ch. 12', 'Tolstoy names Ostrovsky\'s Minin among the imitations that followed Pushkin\'s Boris Godunov, itself written under the influence of criticism that extolled Shakespeare.', 'text-tolstoy-what-is-art'),
  link('kingdom-of-god--herzen--references', 'tolstoy-kingdom-of-god', 'herzen', 'ch. 8; ch. 12', 'Tolstoy borrows Herzen\'s phrase "Genghis Khan with the telegraph" for modern governments as organisations of violence, and says Herzen\'s prophecy has come true.', 'text-tolstoy-kingdom-of-god'),
  link('kingdom-of-god--zhukovsky--references', 'tolstoy-kingdom-of-god', 'zhukovsky', 'ch. 12', 'Tolstoy calls an execution of the kind Zhukovsky proposed, meant to stir religious feeling in the spectators, one of the most perverting acts imaginable.', 'text-tolstoy-kingdom-of-god'),
  // Chekhov
  link('seagull--nekrasov--references', 'chekhov-seagull', 'nekrasov', 'Act I', 'Treplieff describes his mother Arkadina as able to recite all of Nekrasov\'s poetry by heart.', 'text-chekhov-seagull'),
  link('duel--leskov--references', 'chekhov-duel', 'leskov', 'ch. 16', 'Von Koren cites Leskov\'s story of a conscientious Danila who fed and warmed a leper in Christ\'s name, and says real love of humanity would have thrown the leper in a pit.', 'text-chekhov-duel'),
];
const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const t of thinkers) if (!has('thinkers', t.id)) await upsert('thinkers', t, { note: NOTE });
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 13 applied');
