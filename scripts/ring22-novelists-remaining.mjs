// Ring 22 of the expansion: the names the novels and What Is Art? discuss and did not yet link. What Is
// Art? (pg64908) on Pushkin's monument and Schopenhauer's aesthetics; Fathers and Children (pg30723) on
// Pushkin; Demons (pg8117) on Shakespeare; The Brothers Karamazov (pg28054) on Pushkin; Crime and
// Punishment (pg2554) on Schiller. All targets are already in the catalog, so this ring adds references
// only. Every link gets a text check in data/checks.json.
import { loadDb, upsert } from '../lib/store.mjs';
const NOTE = 'Ring 22 (the novelists\' remaining references)';
const on = '2026-12-14';
const link = (id, from, to, locator, claim, src) => ({ id, from, to, type: 'references', locator, claim, sources: [{ source: `text-${src}`, locator }], added_by: 'claude', added_at: on });
const WA = 'tolstoy-what-is-art', FS = 'turgenev-fathers-sons', DE = 'dostoevsky-demons', BK = 'dostoevsky-karamazov', CP = 'dostoevsky-crime-punishment';
const links = [
  link('what-is-art--pushkin--references', WA, 'pushkin', 'ch. 17', 'Tolstoy takes the Moscow monument to Pushkin as his example of how the art of the upper classes perverts the people: peasants wrote asking why Pushkin was so honoured, and a man of the people who expects a hero or a teacher of goodness learns instead of a man of easy morals, killed in a duel, whose service was verses about love, and cannot make out why that should make a man great.', WA),
  link('what-is-art--schopenhauer--references', WA, 'schopenhauer', 'ch. 3', 'In his survey of aesthetic theories Tolstoy sets Schopenhauer beside Herbart as an opponent of Hegel and summarises his view: the Will objectifies itself on various planes, each with its own beauty, and beauty is perceived when one renounces one\'s individuality to contemplate one of them, a capacity the artist\'s genius has in a higher degree.', WA),
  link('fathers-sons--pushkin--references', FS, 'pushkin', 'ch. 10', 'Bazarov tells Arkady that his father reading Pushkin is no earthly use, romantic rubbish for a grown man, and Arkady quietly takes The Gipsies out of Nikolai Petrovitch\'s hands and leaves a German book in its place, which Nikolai takes as a sign that his day is over.', FS),
  link('demons--shakespeare--references', DE, 'shakespeare', 'Part I, ch. 2, §1; Part II, ch. 8; Part III, ch. 1, §4', 'Stepan Trofimovitch likens young Stavrogin\'s debauchery to Prince Harry\'s youth with Falstaff in Henry IV, and Varvara Petrovna reads the chronicle without comfort. In Pyotr Stepanovitch\'s Shigalovism Shakespeare will be stoned, and at the fête Stepan Trofimovitch insists that Shakespeare and Raphael are worth more than the emancipation of the serfs, against those who ask which is more beautiful, Shakespeare or boots.', DE),
  link('karamazov--pushkin--references', BK, 'pushkin', 'Part I, Book II, ch. 7; Part III, Book VIII, ch. 3; Part IV, Book XI, ch. 2', 'Rakitin dismisses Pushkin as the poet of women\'s feet, and later rates his own verses on Madame Hohlakov\'s little foot above the poet for whom a monument is planned. On Mitya\'s jealousy the narrator cites Pushkin\'s remark that Othello was not jealous but trustful, and builds on it his own account of the jealous man.', BK),
  link('crime-punishment--schiller--references', CP, 'schiller', 'Part I, ch. 4; Part VI, ch. 3–4', 'Schiller stands for the lofty idealist: Raskolnikov mocks his mother\'s hopes of Luzhin\'s generosity as the way of "Schilleresque noble hearts", to whom every goose is a swan until the last moment, and Svidrigailov repeatedly calls Raskolnikov himself "a Schiller", an idealist who preaches to him about vice.', CP),
];
const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 22 applied');
