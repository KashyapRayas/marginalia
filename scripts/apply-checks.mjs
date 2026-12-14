// One-off: record what the automated checks established. Every change goes through upsert(), so it is logged.
import { readFile } from 'node:fs/promises';
import { loadDb, upsert } from '../lib/store.mjs';

const W = 'https://en.wikipedia.org/wiki/';
const wiki = (id, title, page, lang = 'en') => ({ id, tier: 'C', kind: 'encyclopedia', title, publisher: lang === 'en' ? 'Wikipedia' : 'Wikipédia (French)', url: lang === 'en' ? W + page : page, note: 'Fetched and searched by the automated checker; the matching excerpt is stored with each check.' });
const NEW_SOURCES = [
  wiki('wiki-demons', 'Demons (Dostoevsky novel)', 'Demons_(Dostoevsky_novel)'),
  wiki('wiki-catechism', 'Catechism of a Revolutionary', 'Catechism_of_a_Revolutionary'),
  wiki('wiki-idiot', 'The Idiot', 'The_Idiot'),
  wiki('wiki-witbd', 'What Is to Be Done? (novel)', 'What_Is_to_Be_Done%3F_(novel)'),
  wiki('wiki-chernyshevsky', 'Nikolay Chernyshevsky', 'Nikolay_Chernyshevsky'),
  wiki('wiki-pisarev', 'Dmitry Pisarev', 'Dmitry_Pisarev'),
  wiki('wiki-belinsky', 'Vissarion Belinsky', 'Vissarion_Belinsky'),
  wiki('wiki-shestov', 'Lev Shestov', 'Lev_Shestov'),
  wiki('wiki-notes-underground', 'Notes from Underground', 'Notes_from_Underground'),
  wiki('wiki-myth', 'The Myth of Sisyphus', 'The_Myth_of_Sisyphus'),
  wiki('wiki-rebel', 'The Rebel (book)', 'The_Rebel_(book)'),
  wiki('wiki-sade', 'Marquis de Sade', 'Marquis_de_Sade'),
  wiki('wiki-stirner', 'Max Stirner', 'Max_Stirner'),
  wiki('wiki-hero', 'A Hero of Our Time', 'A_Hero_of_Our_Time'),
  wiki('wiki-stranger', 'The Stranger (Camus novel)', 'The_Stranger_(Camus_novel)'),
  wiki('wiki-karamazov', 'The Brothers Karamazov', 'The_Brothers_Karamazov'),
  wiki('wiki-berdyaev', 'Nikolai Berdyaev', 'Nikolai_Berdyaev'),
  wiki('wiki-bakhtin', 'Mikhail Bakhtin', 'Mikhail_Bakhtin'),
  wiki('frwiki-homme-revolte', "L'Homme révolté", 'https://fr.wikipedia.org/wiki/L%27Homme_r%C3%A9volt%C3%A9', 'fr'),
  wiki('frwiki-la-peste', 'La Peste', 'https://fr.wikipedia.org/wiki/La_Peste', 'fr'),
];

// Locators and claims made precise by what the text search found.
const EDITS = {
  'demons--socialism--embodies': { locator: 'Part I, ch. 2, §3 (Stavrogin finds Considérant on Liputin\'s table)', claim: 'Liputin, of Stepan Trofimovich\'s provincial circle, is caught with a volume of Considérant and called a Fourierist: 1840s utopian socialism surviving as small-town radicalism.', textLoc: 'Part I, ch. 2, §3' },
  'fathers-sons--force-matter--references': { locator: 'ch. 10', claim: 'Bazarov, having seen Nikolai Petrovich reading Pushkin, tells Arkady to give him Büchner instead; the text calls the book "Stoff und Kraft" (Büchner\'s title is Kraft und Stoff).', textLoc: 'ch. 10' },
  'karamazov--robbers--references': { locator: 'Book II, ch. 6 ("Why Is Such a Man Alive?")', claim: 'At the elder\'s cell Fyodor Pavlovich casts Ivan as Karl Moor, Dmitri as Franz Moor and himself as the old Count: the family as Schiller\'s Robbers.', textLoc: 'Book II, ch. 6' },
  'ward-6--meditations--references': { locator: 'ch. 10 (Ragin and Gromov in the ward)', textLoc: 'ch. 10' },
  'ward-6--stoicism--embodies': { locator: 'ch. 10 (Ragin and Gromov in the ward)', textLoc: 'ch. 10' },
  'fear-trembling--hegel--responds': { locator: 'Preface; "Preliminary Expectoration"', textLoc: 'Preface; "Preliminary Expectoration"' },
  'poor-folk--overcoat--responds': { locator: 'Letters of July 1st–8th (Varvara sends the story; Devushkin replies on July 8th)', textLoc: 'letters of July 1st–8th' },
  'poor-folk--stationmaster--references': { locator: 'Letter of July 1st', textLoc: 'letter of July 1st' },
  'notes-underground--what-is-to-be-done--responds': { locator: 'Part I, ch. 7–10', textLoc: 'Part I, ch. 7–10' },
};

const db = await loadDb();
const have = new Set(db.sources.map((s) => s.id));
for (const s of NEW_SOURCES) if (!have.has(s.id)) await upsert('sources', s, { note: 'Page used by an automated corroboration check' });

const results = JSON.parse(await readFile('data/verifications.json', 'utf8'));
const fresh = await loadDb();
for (const link of fresh.links) {
  const mine = results.filter((r) => r.link === link.id);
  const edit = EDITS[link.id];
  if (!mine.length && !edit) continue;
  const next = structuredClone(link);
  const notes = [];
  if (edit?.locator && edit.locator !== next.locator) { notes.push(`locator "${next.locator ?? ''}" → "${edit.locator}"`); next.locator = edit.locator; }
  if (edit?.claim && edit.claim !== next.claim) { notes.push('claim reworded to match the text'); next.claim = edit.claim; }
  for (const r of mine) {
    if (r.kind === 'web' && ['corroborated', 'partial'].includes(r.outcome) && !next.sources.some((c) => c.source === r.source)) {
      next.sources.push({ source: r.source }); notes.push(`cite ${r.source}`);
    }
    if (r.kind === 'text' && r.outcome === 'confirmed') {
      const id = `text-${link.from}`;
      let c = next.sources.find((x) => x.source === id);
      if (!c) {
        if (!(await loadDb()).sources.some((s) => s.id === id)) {
          const w = fresh.works.find((x) => x.id === link.from), a = fresh.thinkers.find((t) => t.id === w.author);
          await upsert('sources', { id, tier: 'A', kind: 'primary_text', title: w.title, author: a.name, year: w.year, note: 'The work itself. Locators use part and chapter, which hold across translations.' }, { note: 'Primary text searched by an automated check' });
        }
        c = { source: id }; next.sources.unshift(c); notes.push(`cite ${id}`);
      }
      const loc = edit?.textLoc ?? (r.found[0].locator === 'Whole text' ? null : (link.locator || r.found[0].locator));
      if (loc && c.locator !== loc) { notes.push(`${id} locator → "${loc}"`); c.locator = loc; }
    }
  }
  if (!notes.length) continue;
  await upsert('links', next, { note: `From automated checks: ${notes.join('; ')}` });
  console.log(link.id, '·', notes.join('; '));
}
