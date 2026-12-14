// Ring 23 of the expansion: the last names the registered texts discuss rather than list. Fear and
// Trembling (pg60333) on Descartes, Chekhov's The Duel (pg13505) on Tolstoy, Fathers and Children
// (pg30723) on Mozart, Beyond Good and Evil (pg4363) on Darwin, and Anna Karenina (pg1399) on Wagner.
// All targets are already in the catalog, so this ring adds references only. Every link gets a text
// check in data/checks.json.
import { loadDb, upsert } from '../lib/store.mjs';
const NOTE = 'Ring 23 (the last names the registered texts discuss)';
const on = '2026-12-14';
const link = (id, from, to, locator, claim, src) => ({ id, from, to, type: 'references', locator, claim, sources: [{ source: `text-${src}`, locator }], added_by: 'claude', added_at: on });
const links = [
  link('fear-trembling--descartes--references', 'kierkegaard-fear-trembling', 'descartes', 'Preface', 'Kierkegaard opens by mocking the age\'s clearance sale of ideas, in which every lecturer claims to have doubted everything and to "go right on". Against them he sets Descartes, the humble and honest thinker who did what he said and said what he did, and who never doubted in matters of faith.', 'kierkegaard-fear-trembling'),
  link('duel--tolstoy--references', 'chekhov-duel', 'tolstoy', 'ch. 1; ch. 4', 'Laevsky, who justifies his idle life by literary types and theories of Russian degeneration, comforts himself by thinking how mercilessly true Tolstoy is, to Samoylenko\'s embarrassment, who has never read him. Von Koren later mocks Laevsky\'s pose of a man who once served civilisation, sounded it to its depths and was deceived by it: a Faust, a second Tolstoy.', 'chekhov-duel'),
  link('bge--darwin--references', 'nietzsche-beyond-good-evil', 'darwin', 'Ch. VIII, §253', 'Nietzsche names Darwin, with Mill and Spencer, among the respectable but mediocre Englishmen now gaining ascendancy in middle-class European taste, and grants that a certain English narrowness, aridity and industrious care may suit scientific discoveries like Darwin\'s, while the creator of new values may have to be ignorant.', 'nietzsche-beyond-good-evil'),
  link('anna-karenina--wagner--references', 'tolstoy-anna-karenina', 'wagner', 'Part VII, ch. 5', 'At a concert Levin argues with Pestsov about the Wagner school: Wagner\'s mistake, he says, is to carry music into the domain of another art, as poetry errs when it tries to paint a face, while Pestsov holds that art is one and reaches its height only by joining all the arts.', 'tolstoy-anna-karenina'),
  link('fathers-sons--mozart--references', 'turgenev-fathers-sons', 'mozart', 'ch. 16', 'At Madame Odintsov\'s, Katya plays Mozart\'s Sonata-Fantasia in C minor for Arkady. He is struck by the last part, where tragic suffering breaks into the careless melody, though the feelings the music stirs in him have nothing to do with Katya; of her he thinks only that she plays well enough and is not bad-looking.', 'turgenev-fathers-sons'),
];
const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 23 applied');
