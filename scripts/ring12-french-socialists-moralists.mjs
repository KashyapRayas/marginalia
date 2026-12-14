// Ring 12 of the expansion: the French socialists, moralists and historians (and two neighbours,
// Galiani and Owen) that Dostoevsky, Turgenev, Marx, Tolstoy and Nietzsche name. Every link is tied
// to a public-domain translation already registered in data/texts.json, and gets a text check.
import { loadDb, upsert } from '../lib/store.mjs';
const NOTE = 'Ring 12 (the French socialists, moralists and historians)';
const on = '2026-12-14';
const thinkers = [
  { id: 'montaigne', name: 'Michel de Montaigne', born: 1533, died: 1592, origin: 'France', summary: 'French writer who invented the essay as a form. His Essais test every question against his own experience, under the motto "Que sais-je?" ("What do I know?").' },
  { id: 'pascal', name: 'Blaise Pascal', born: 1623, died: 1662, origin: 'France', summary: 'French mathematician and physicist turned Christian apologist. His unfinished Pensées argue that reason alone cannot reach God, and propose the wager on God\'s existence.' },
  { id: 'galiani', name: 'Ferdinando Galiani', born: 1728, died: 1787, origin: 'Naples', summary: 'Neapolitan abbé and economist, a celebrated wit of the Paris salons, whose letters to Madame d\'Épinay were prized for their cynical brilliance.' },
  { id: 'saint-simon', name: 'Henri de Saint-Simon', born: 1760, died: 1825, origin: 'France', summary: 'French count who planned a society run by industrialists and scientists for the good of the poorest class. His followers turned the plan into a movement, Saint-Simonianism.' },
  { id: 'robert-owen', name: 'Robert Owen', born: 1771, died: 1858, origin: 'Wales', summary: 'Welsh mill owner who reformed working conditions at New Lanark and founded the cooperative community of New Harmony, Indiana; a founder of British socialism and the cooperative movement.' },
  { id: 'cabet', name: 'Étienne Cabet', born: 1788, died: 1856, origin: 'France', summary: 'French utopian communist whose novel Voyage en Icarie (1840) described an ideal community. His followers, the Icarians, founded colonies in America.' },
  { id: 'thiers', name: 'Adolphe Thiers', born: 1797, died: 1877, origin: 'France', summary: 'French statesman and historian whose admiring History of the Consulate and the Empire (1845–62) told Napoleon\'s story. As first president of the Third Republic he crushed the Paris Commune.' },
  { id: 'littre', name: 'Émile Littré', born: 1801, died: 1881, origin: 'France', summary: 'French lexicographer of the Dictionnaire de la langue française and the leading disciple of Comte\'s positivism.' },
  { id: 'tocqueville', name: 'Alexis de Tocqueville', born: 1805, died: 1859, origin: 'France', summary: 'French political thinker and statesman, author of Democracy in America (1835–40) and The Old Regime and the Revolution (1856).' },
  { id: 'proudhon', name: 'Pierre-Joseph Proudhon', born: 1809, died: 1865, origin: 'France', summary: 'French socialist, the first to call himself an anarchist, who answered "What is property?" (1840) with "Property is theft!".' },
  { id: 'guyau', name: 'Jean-Marie Guyau', born: 1854, died: 1888, origin: 'France', summary: 'French philosopher and poet who saw art and morality as the expansion of life itself rather than duty or disinterested pleasure. He died at thirty-three.' },
];
const works = [
  { id: 'proudhon-philosophy-poverty', title: 'The Philosophy of Poverty', original_title: 'Système des contradictions économiques, ou Philosophie de la misère', author: 'proudhon', year: 1846, form: 'treatise', overview: 'Proudhon argues that each economic institution, from the division of labour and machinery to competition, credit and property, both serves and harms the workers, and looks for a way to balance these contradictions rather than abolish them.', key_points: ['Every economic category carries its own contradiction.', 'Reform by balancing the contradictions, not by revolution.', 'Marx answered it in The Poverty of Philosophy (1847).'] },
];
const link = (id, from, to, locator, claim, src) => ({ id, from, to, type: 'references', locator, claim, sources: [{ source: src, locator }], added_by: 'claude', added_at: on });
const links = [
  // Dostoevsky
  link('demons--cabet--references', 'dostoevsky-demons', 'cabet', 'Part II, ch. 7, §2', 'At the meeting of "our own", the lame teacher defends Shigalov by recalling that Fourier, "still more Cabet", and even Proudhon proposed despotic and fantastic measures. Pyotr Verkhovensky answers that all such books are novels, an aesthetic entertainment.', 'text-dostoevsky-demons'),
  link('demons--proudhon--references', 'dostoevsky-demons', 'proudhon', 'Part II, ch. 7, §2', 'The lame teacher names "even Proudhon himself" among the socialists who proposed despotic and fantastic measures.', 'text-dostoevsky-demons'),
  link('demons--fourier--references', 'dostoevsky-demons', 'fourier', 'Part II, ch. 7, §2', 'Fourier heads the list of socialists the lame teacher cites in Shigalov\'s defence, and Verkhovensky dismisses "all these books, Fourier, Cabet" as novels.', 'text-dostoevsky-demons'),
  link('demons--pascal--references', 'dostoevsky-demons', 'pascal', 'Part I, ch. 2, §4', 'Stepan Trofimovitch quotes a French quip about monks and credits it to Pascal; Varvara Petrovna retorts that it is never his own, and he later sighs that he is "not a Pascal after all".', 'text-dostoevsky-demons'),
  link('demons--tocqueville--references', 'dostoevsky-demons', 'tocqueville', 'Part I, ch. 1, §5', 'Stepan Trofimovitch takes Tocqueville into the garden, with a Paul de Kock in his pocket.', 'text-dostoevsky-demons'),
  link('demons--littre--references', 'dostoevsky-demons', 'littre', 'Part II, ch. 8', 'Pyotr Verkhovensky tells Stavrogin that when he left Russia, Littré\'s dictum that crime is insanity was all the rage, and that he came back to find crime counted as common sense.', 'text-dostoevsky-demons'),
  link('karamazov--proudhon--references', 'dostoevsky-karamazov', 'proudhon', 'Part I, Book I, ch. 2', 'The liberal Miüsov had known Proudhon and Bakunin personally, and loved to describe the February Revolution of 1848.', 'text-dostoevsky-karamazov'),
  // Turgenev
  link('fathers-sons--proudhon--references', 'turgenev-fathers-sons', 'proudhon', 'ch. 13', 'When Bazarov says pretty women need not understand their talk, Madame Kukshin asks whether he has adopted Proudhon\'s ideas; Bazarov answers that he adopts no one\'s ideas.', 'text-turgenev-fathers-sons'),
  // Marx
  link('manifesto--philosophy-poverty--references', 'marx-manifesto', 'proudhon-philosophy-poverty', 'Section III.2', 'The Manifesto cites Proudhon\'s Philosophie de la misère as its example of "conservative, or bourgeois, socialism".', 'text-marx-manifesto'),
  link('manifesto--saint-simon--references', 'marx-manifesto', 'saint-simon', 'Section III.3', 'The Manifesto names Saint-Simon, Fourier and Owen as the founders of "critical-utopian" socialism, born in the early, undeveloped period of the class struggle.', 'text-marx-manifesto'),
  link('manifesto--owen--references', 'marx-manifesto', 'robert-owen', 'Section III.3', 'The Manifesto names Owen among the critical-utopian socialists, and says the Owenites in England oppose the Chartists.', 'text-marx-manifesto'),
  link('manifesto--fourier--references', 'marx-manifesto', 'fourier', 'Section III.3', 'The Manifesto names Fourier among the critical-utopian socialists, and says the Fourierists in France oppose the Réformistes.', 'text-marx-manifesto'),
  // Tolstoy
  link('war-and-peace--thiers--references', 'tolstoy-war-and-peace', 'thiers', 'Book X, ch. 7; Book XIII, ch. 10; Second Epilogue, ch. 2', 'Tolstoy quotes Thiers\'s admiring history of Napoleon in order to puncture it, for instance against what really happened when Lavrushka met Napoleon, and names him as the Bonapartist who said Napoleon\'s power rested on his virtue and genius.', 'text-tolstoy-war-and-peace'),
  link('what-is-art--guyau--references', 'tolstoy-what-is-art', 'guyau', 'ch. 2; ch. 3', 'Tolstoy summarises Guyau, "highly esteemed by some authors of our day", for whom beauty is not outside the object, and who counts even the arts of taste and touch.', 'text-tolstoy-what-is-art'),
  // Nietzsche
  link('antichrist--pascal--references', 'nietzsche-antichrist', 'pascal', '§5', 'Nietzsche calls "the corruption of Pascal" the most lamentable example of Christianity spoiling strong minds: Pascal believed original sin had ruined his intellect, when Christianity had.', 'text-nietzsche-antichrist'),
  link('bge--pascal--references', 'nietzsche-beyond-good-evil', 'pascal', 'Ch. III, §45; §46', 'Nietzsche says a psychologist of religion would need an experience as immense as Pascal\'s intellectual conscience, and calls the faith of Pascal a continuous suicide of reason.', 'text-nietzsche-beyond-good-evil'),
  link('genealogy--pascal--references', 'nietzsche-genealogy', 'pascal', 'Third Essay, §17', 'Among the ascetic priest\'s remedies Nietzsche lists Pascal\'s principle "il faut s\'abêtir" (one must make oneself stupid).', 'text-nietzsche-genealogy'),
  link('twilight--pascal--references', 'nietzsche-twilight', 'pascal', '"Skirmishes of an Untimely Man", §9', 'Nietzsche calls the genuine Christian, "Pascal for instance", an anti-artist who sucks the blood from everything he sees.', 'text-nietzsche-twilight'),
  link('untimely--montaigne--references', 'nietzsche-untimely', 'montaigne', '"Schopenhauer as Educator", §2', 'Nietzsche says the only author he can rank with Schopenhauer, or above him, for honesty is Montaigne, whose existence makes life on earth more joyful.', 'text-nietzsche-untimely'),
  link('bge--montaigne--references', 'nietzsche-beyond-good-evil', 'montaigne', 'Ch. VI, §208', 'Nietzsche\'s sceptic makes a festival of his virtue and says with Montaigne, "What do I know?"', 'text-nietzsche-beyond-good-evil'),
  link('bge--galiani--references', 'nietzsche-beyond-good-evil', 'galiani', 'Ch. II, §26; Ch. IX, §288', 'Nietzsche calls the Abbé Galiani the profoundest, acutest and perhaps filthiest man of his century, and quotes his "vertu est enthousiasme".', 'text-nietzsche-beyond-good-evil'),
];
const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const t of thinkers) if (!has('thinkers', t.id)) await upsert('thinkers', t, { note: NOTE });
for (const w of works) if (!has('works', w.id)) await upsert('works', w, { note: NOTE });
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 12 applied');
