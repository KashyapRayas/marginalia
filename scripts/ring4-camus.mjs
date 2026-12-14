// Ring 4 of the expansion: the rest of Camus's sources that an independent page ties to him.
// Every link here also gets a web check in data/checks.json; run `npm run verify` afterwards.
import { loadDb, upsert } from '../lib/store.mjs';

const NOTE = 'Ring 4 (Camus)';
const on = '2026-12-14';
const W = 'https://en.wikipedia.org/wiki/';

const sources = [
  { id: 'wiki-camus', tier: 'C', kind: 'encyclopedia', title: 'Albert Camus', publisher: 'Wikipedia', url: W + 'Albert_Camus', note: 'Fetched and searched by the automated checker; the matching excerpt is stored with each check.' },
  { id: 'wiki-fall', tier: 'C', kind: 'encyclopedia', title: 'The Fall (Camus novel)', publisher: 'Wikipedia', url: W + 'The_Fall_(Camus_novel)', note: 'Fetched and searched by the automated checker; the matching excerpt is stored with each check.' },
];
const thinkers = [
  { id: 'epicurus', name: 'Epicurus', born: -341, died: -270, origin: 'Greece', summary: 'Greek philosopher who taught in his Garden at Athens that the world is atoms and void, that the gods do not intervene, and that the good life is a quiet freedom from pain and fear, death included.' },
  { id: 'lucretius', name: 'Lucretius', born: -99, died: -55, origin: 'Rome', summary: 'Roman poet whose single long poem sets out Epicurus\'s physics and his case against fear of the gods and of death.' },
  { id: 'plotinus', name: 'Plotinus', born: 205, died: 270, origin: 'Roman Egypt', summary: 'Founder of Neoplatonism. Taught that everything flows from a single source, the One, and that the soul can return to it. His treatises were collected by his student Porphyry as the Enneads.' },
  { id: 'augustine', name: 'Augustine of Hippo', born: 354, died: 430, origin: 'Roman North Africa', summary: 'Bishop of Hippo, in what is now Algeria. His Confessions and City of God fused Neoplatonism with Christianity and set the terms of Western thinking on sin, grace and history.' },
  { id: 'dante', name: 'Dante Alighieri', born: 1265, died: 1321, origin: 'Italy (Florence)', summary: 'Florentine poet, exiled from his city, whose Divine Comedy maps the afterlife as a journey down through Hell and up to Paradise.' },
  { id: 'saint-just', name: 'Louis Antoine de Saint-Just', born: 1767, died: 1794, origin: 'France', summary: 'Jacobin and member of the Committee of Public Safety during the Terror. Argued at Louis XVI\'s trial that a king is guilty simply by reigning. Guillotined with Robespierre.' },
  { id: 'lautreamont', name: 'Comte de Lautréamont', born: 1846, died: 1870, origin: 'Uruguay / France', summary: 'Pen name of Isidore Ducasse, born in Montevideo, author of the violent prose poem Les Chants de Maldoror. Died at 24, almost unread; the Surrealists later claimed him.' },
  { id: 'rimbaud', name: 'Arthur Rimbaud', born: 1854, died: 1891, origin: 'France', summary: 'French poet of A Season in Hell and Illuminations, who stopped writing poetry around twenty-one. His call to "change life" became a watchword for later rebels.' },
];
const works = [
  { id: 'camus-christian-metaphysics', title: 'Christian Metaphysics and Neoplatonism', original_title: 'Métaphysique chrétienne et néoplatonisme', author: 'camus', year: 1936, form: 'treatise', overview: 'Camus\'s university thesis in Algiers on how early Christianity absorbed Greek thought, traced from the Gnostics through Plotinus to Augustine.', key_points: ['Christianity had to take on Greek philosophy to become a world religion.', 'Plotinus supplies the metaphysics; Augustine fuses it with faith in a personal God and in grace.', 'An early form of the contrast between Greek measure and Christian hope that returns in his later essays.'], sources: [{ source: 'wiki-camus' }] },
  { id: 'dante-divine-comedy', title: 'Divine Comedy', original_title: 'Commedia', author: 'dante', year: 1308, year_end: 1320, form: 'poem', overview: 'Dante, guided first by Virgil and then by Beatrice, travels down through the nine circles of Hell, up the mountain of Purgatory, and into Paradise.', key_points: ['Hell is a funnel of circles; the deeper the circle, the graver the sin.', 'Punishments fit the sins they punish.', 'Written in the Florentine vernacular rather than Latin.'] },
  { id: 'rousseau-social-contract', title: 'The Social Contract', original_title: 'Du contrat social', author: 'rousseau', year: 1762, form: 'treatise', overview: 'Asks what could make political authority legitimate, and answers: only the general will of a people that is sovereign over itself.', key_points: ['Legitimate authority rests on an agreement in which each gives himself to all.', 'The general will aims at the common good and is not the sum of private wills.', 'Sovereignty belongs to the people and cannot be handed over.'] },
];
const text = (w, title, author, year) => ({ id: `text-${w}`, tier: 'A', kind: 'primary_text', title, author, year, note: 'The work itself. Locators use part and chapter, which hold across translations.' });
sources.push(text('camus-christian-metaphysics', 'Christian Metaphysics and Neoplatonism', 'Albert Camus', 1936));

const link = (id, from, to, type, locator, claim, cites) => ({ id, from, to, type, locator, claim, sources: cites, added_by: 'claude', added_at: on });
const rebel = (loc) => ({ source: 'text-camus-rebel', locator: loc });
const links = [
  link('christian-metaphysics--plotinus--references', 'camus-christian-metaphysics', 'plotinus', 'references', 'Throughout', 'Plotinus is one of the thesis\'s two subjects: the Greek metaphysics that Christianity took over.', [{ source: 'text-camus-christian-metaphysics', locator: 'Throughout' }, { source: 'sep-camus' }, { source: 'wiki-camus' }]),
  link('christian-metaphysics--augustine--references', 'camus-christian-metaphysics', 'augustine', 'references', 'Throughout', 'Augustine is the thesis\'s other subject: where Neoplatonism and Christian faith are fused.', [{ source: 'text-camus-christian-metaphysics', locator: 'Throughout' }, { source: 'sep-camus' }, { source: 'wiki-camus' }]),
  link('rebel--epicurus--references', 'camus-rebel', 'epicurus', 'references', 'Part II, "The Sons of Cain"', 'Epicurus opens Camus\'s history of metaphysical rebellion: a refusal of the gods that still seeks calm rather than revolt.', [rebel('Part II, "The Sons of Cain"')]),
  link('rebel--lucretius--references', 'camus-rebel', 'lucretius', 'references', 'Part II, "The Sons of Cain"', 'Lucretius pushes Epicurus\'s indifference toward open accusation of the gods.', [rebel('Part II, "The Sons of Cain"')]),
  link('rebel--lautreamont--references', 'camus-rebel', 'lautreamont', 'references', 'Part II, "The Poetry of Revolt": Lautréamont and Banality', 'Lautréamont\'s Maldoror as rebellion that swings from total revolt to conformity.', [rebel('Part II, "The Poetry of Revolt"')]),
  link('rebel--rimbaud--references', 'camus-rebel', 'rimbaud', 'references', 'Part II, "The Poetry of Revolt": Surrealism and Revolution', 'Rimbaud, poet of revolt who renounced poetry, set against the Surrealists who made him their saint.', [rebel('Part II, "The Poetry of Revolt"')]),
  link('rebel--saint-just--references', 'camus-rebel', 'saint-just', 'references', 'Part III, "The Regicides"', 'Saint-Just\'s case against Louis XVI, and the Republic of Virtue he helped enforce, as the turn from rebellion to terror.', [rebel('Part III, "The Regicides"')]),
  link('rebel--social-contract--references', 'camus-rebel', 'rousseau-social-contract', 'references', 'Part III, "The Regicides": The New Gospel', 'Camus reads the Social Contract as the new gospel of the Revolution: the general will takes the place of God.', [rebel('Part III, "The Regicides"')]),
  link('fall--divine-comedy--alludes', 'camus-fall', 'dante-divine-comedy', 'alludes_to', 'Opening chapter (Amsterdam\'s canals as the circles of hell)', 'Clamence likens Amsterdam\'s concentric canals to the circles of hell and places himself in the last one; critics read the whole confession as a descent like Dante\'s.', [{ source: 'text-camus-fall', locator: 'Opening chapter' }, { source: 'wiki-fall' }]),
];

const db = await loadDb();
const has = (c, id) => db[c].some((r) => r.id === id);
for (const s of sources) if (!has('sources', s.id)) await upsert('sources', s, { note: NOTE });
for (const t of thinkers) if (!has('thinkers', t.id)) await upsert('thinkers', t, { note: NOTE });
for (const w of works) if (!has('works', w.id)) await upsert('works', w, { note: NOTE });
for (const l of links) if (!has('links', l.id)) await upsert('links', l, { note: NOTE });
console.log('ring 4 applied');
