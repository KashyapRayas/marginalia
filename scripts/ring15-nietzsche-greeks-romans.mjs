// Ring 15 of the expansion: the Greek and Roman authors Nietzsche names in the registered texts.
// Every link is tied to a public-domain translation already in data/texts.json, and gets a text check
// in data/checks.json. Ancient dates are approximate; each summary says so where it matters.
import { loadDb, upsert } from '../lib/store.mjs';
const NOTE = 'Ring 15 (Nietzsche\'s Greeks and Romans)';
const on = '2026-12-14';
const thinkers = [
  { id: 'homer', name: 'Homer', born: -850, died: -750, origin: 'Ionia', summary: 'Greek epic poet to whom antiquity credited the Iliad and the Odyssey. Nothing certain is known of his life: Herodotus put him about four hundred years before his own time, around 850 BC, and most scholars date the poems to the 8th century BC. The dates here follow that convention.' },
  { id: 'archilochus', name: 'Archilochus', born: -680, died: -645, origin: 'Paros', summary: 'Greek poet of Paros, among the earliest Greek lyric poets whose verse survives, in fragments. He was notorious for his invective against Lycambes and his daughters. Dates approximate.' },
  { id: 'theognis', name: 'Theognis of Megara', born: -570, died: -485, origin: 'Megara', summary: 'Greek elegiac poet whose maxims to the young Cyrnus speak for an old aristocracy, dividing people into the noble "good" and the base. Nearly 1,400 lines survive under his name. Dates uncertain.' },
  { id: 'pindar', name: 'Pindar', born: -518, died: -438, origin: 'Thebes', summary: 'Greek lyric poet of Thebes whose odes celebrate victors at the Olympic and other games. Dates approximate.' },
  { id: 'aeschylus', name: 'Aeschylus', born: -525, died: -456, origin: 'Athens', summary: 'The earliest of the three great Athenian tragedians, author of the Oresteia and, by tradition, Prometheus Bound. Seven of his plays survive.' },
  { id: 'euripides', name: 'Euripides', born: -480, died: -406, origin: 'Athens', summary: 'The youngest of the three great Athenian tragedians. His plays, among them Medea, Hippolytus and the Bacchae, bring argument, everyday speech and psychological realism onto the tragic stage. Birth year approximate.' },
  { id: 'aristophanes', name: 'Aristophanes', born: -446, died: -386, origin: 'Athens', summary: 'Athenian comic playwright. The Clouds mocks Socrates, and The Frogs stages a contest between Aeschylus and Euripides. Eleven of his plays survive. Dates approximate.' },
  { id: 'thucydides', name: 'Thucydides', born: -460, died: -395, origin: 'Athens', summary: 'Athenian general and historian of the Peloponnesian War between Athens and Sparta, which he left unfinished. Dates approximate: he was still alive after Athens fell in 404 BC.' },
  { id: 'sallust', name: 'Sallust', born: -86, died: -35, origin: 'Amiternum, Italy', summary: 'Roman historian of the conspiracy of Catiline and the Jugurthine War, known for a terse, compressed style.' },
  { id: 'horace', name: 'Horace', born: -65, died: -8, origin: 'Venusia, Italy', summary: 'Roman poet of the Odes, Satires and Epistles, including the verse letter known as the Art of Poetry.' },
  { id: 'petronius', name: 'Petronius', born: 27, died: 66, origin: 'Rome', summary: 'Courtier of the emperor Nero, generally taken to be the author of the Satyricon, a comic novel of low life that survives in fragments. Dates approximate.' },
  { id: 'plutarch', name: 'Plutarch', born: 46, died: 120, origin: 'Chaeronea', summary: 'Greek writer and priest at Delphi whose Parallel Lives pair famous Greeks and Romans as studies of character. Born about AD 46; he died after 119.' },
];
const works = [
  { id: 'euripides-bacchae', title: 'The Bacchae', original_title: 'Βάκχαι', author: 'euripides', year: -405, form: 'play', overview: 'Dionysus comes home to Thebes, where his divinity is denied. King Pentheus tries to stamp out his worship, is lured into spying on the women\'s rites, and is torn apart by them, his mother among them.', key_points: ['Probably written in Macedonia at the end of Euripides\' life, and staged after his death, in 405 BC.', 'The old men Cadmus and Tiresias join the god\'s worship out of prudence.', 'Agave returns carrying her son\'s head, believing it a lion\'s.'] },
];
const link = (id, from, to, locator, claim, src) => ({ id, from, to, type: 'references', locator, claim, sources: [{ source: src, locator }], added_by: 'claude', added_at: on });
const BT = 'nietzsche-birth-tragedy', BGE = 'nietzsche-beyond-good-evil', GM = 'nietzsche-genealogy', TI = 'nietzsche-twilight', AC = 'nietzsche-antichrist', UM = 'nietzsche-untimely';
const links = [
  link('birth-tragedy--homer--references', BT, 'homer', '§5', 'Nietzsche sets Homer, "the aged dreamer" and type of the Apollonian naïve artist, beside Archilochus as the two forefathers of Greek poetry.', 'text-nietzsche-birth-tragedy'),
  link('birth-tragedy--archilochus--references', BT, 'archilochus', '§§5–6', 'Archilochus, "the first lyrist of the Greeks", is Nietzsche\'s case for the lyric poet as a Dionysian artist rather than a subjective one; §6 credits him with bringing the folk-song into literature.', 'text-nietzsche-birth-tragedy'),
  link('birth-tragedy--pindar--references', BT, 'pindar', '§6', 'Nietzsche contrasts the language of Homer with that of Pindar: between them, he says, the orgiastic flute music of Olympus must have sounded and driven poetry to imitate music.', 'text-nietzsche-birth-tragedy'),
  link('birth-tragedy--aeschylus--references', BT, 'aeschylus', '§9; §12', 'Nietzsche reads the Prometheus of Aeschylus as a Dionysian mask that also shows an Apollonian yearning for justice, and says Euripides combated and vanquished Aeschylean tragedy.', 'text-nietzsche-birth-tragedy'),
  link('birth-tragedy--euripides--references', BT, 'euripides', '§§11–12', 'Nietzsche blames Euripides for the death of tragedy: he brought the spectator onto the stage, and is "the poet of æsthetic Socratism".', 'text-nietzsche-birth-tragedy'),
  link('birth-tragedy--bacchae--references', BT, 'euripides-bacchae', '§5; §12', 'Nietzsche reads the Bacchae, written at the end of Euripides\' life, as the poet\'s own question whether the Dionysian has a right to exist: the god is too strong, and Pentheus, his most intelligent adversary, is enchanted and destroyed.', 'text-nietzsche-birth-tragedy'),
  link('birth-tragedy--aristophanes--references', BT, 'aristophanes', '§13; §17', 'Nietzsche notes that Aristophanic comedy speaks of Socrates and Euripides together, with Socrates as the head sophist, and praises "the unerring instinct of Aristophanes" for hating Socrates, Euripides and the new dithyramb alike.', 'text-nietzsche-birth-tragedy'),
  link('bge--aristophanes--references', BGE, 'aristophanes', 'Ch. II, §28', 'Nietzsche says Aristophanes is untranslatable for a German, and dwells on the story that under Plato\'s pillow at his death was found a book of Aristophanes.', 'text-nietzsche-beyond-good-evil'),
  link('bge--petronius--references', BGE, 'petronius', 'Ch. II, §28', 'Petronius is named with Aristophanes as untranslatable for a German, whose language cannot manage presto.', 'text-nietzsche-beyond-good-evil'),
  link('bge--homer--references', BGE, 'homer', 'Ch. VII, §224', 'Nietzsche counts the ability to enjoy Homer again among the gains of the modern "historical sense", which the French of the seventeenth century lacked.', 'text-nietzsche-beyond-good-evil'),
  link('bge--horace--references', BGE, 'horace', 'Ch. IX, §264', 'Nietzsche borrows Horace\'s pitchfork for the educator who preaches "Be natural!": drive nature out, and the inherited "plebeianism" always comes back.', 'text-nietzsche-beyond-good-evil'),
  link('genealogy--theognis--references', GM, 'theognis', 'First Essay, §5', 'Nietzsche finds in Theognis, "the Megarian poet", the mouthpiece of a Greek nobility that called itself the truthful, and traces his word for the noble, esthlos, to "one who is".', 'text-nietzsche-genealogy'),
  link('genealogy--homer--references', GM, 'homer', 'Second Essay, §7; Third Essay, §25', 'Nietzsche asks in what mood Homer\'s gods look down on the fates of men, and later sets "Plato versus Homer" as the true antagonism between the defamer of life and its panegyrist.', 'text-nietzsche-genealogy'),
  link('twilight--sallust--references', TI, 'sallust', '"What I Owe to the Ancients", §1', 'Nietzsche says his sense of style, of the epigram as style, woke at once when he first read Sallust.', 'text-nietzsche-twilight'),
  link('twilight--horace--references', TI, 'horace', '"What I Owe to the Ancients", §1', 'No poet, Nietzsche says, has given him the artistic rapture of a Horatian ode, a "mosaic of words".', 'text-nietzsche-twilight'),
  link('twilight--thucydides--references', TI, 'thucydides', '"What I Owe to the Ancients", §2', 'Nietzsche calls Thucydides his "cure" after all Platonism: with Machiavelli\'s Prince, the closest to him in refusing to deceive himself.', 'text-nietzsche-twilight'),
  link('antichrist--pindar--references', AC, 'pindar', '§1', 'The book opens with Pindar\'s line that neither by land nor by water will you find the road to the Hyperboreans: "even Pindar, in his day, knew that much about us".', 'text-nietzsche-antichrist'),
  link('antichrist--petronius--references', AC, 'petronius', '§46', 'After reading Paul, Nietzsche says, he turned with delight to Petronius, "immortally healthy, immortally cheerful and sound".', 'text-nietzsche-antichrist'),
  link('untimely--plutarch--references', UM, 'plutarch', '"On the Use and Abuse of History", §6', 'Nietzsche tells the young to look for biographies of fighters against their time: "Feast your souls on Plutarch."', 'text-nietzsche-untimely'),
];
const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const t of thinkers) if (!has('thinkers', t.id)) await upsert('thinkers', t, { note: NOTE });
for (const w of works) if (!has('works', w.id)) await upsert('works', w, { note: NOTE });
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 15 applied');
