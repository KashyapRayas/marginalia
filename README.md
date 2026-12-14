# Marginalia

**What to read before you read.**

Marginalia is an open-source, checked reading map of philosophy and literature. Pick a book and it shows what that book refers to, where in the book each reference comes up, and which of those earlier works are worth reading first.

It maps a broad span of philosophy and the literature around it: what each major work read, argued with, answered, or drew on, and which earlier sources matter most. The catalog now covers 174 thinkers, 101 works, 13 movements and 364 references, from Homer and Plato to Tolstoy, Nietzsche and beyond.

Every reference ships with its evidence, and the site shows exactly how it was checked.

**[Explore the live site →](https://kashyaprayas.github.io/marginalia/)**

---

## What's in it

- **Start here** — one shelf per thinker, the quickest way into a book.
- **Lineage** — a thinker in the centre. *Read before* lists what their books reference; *Read after* lists later works that answer them. Search by thinker, book title, or century of birth.
- **Timeline** — lifespans and works on a time axis, with that thinker's references drawn in. Narrow to one work with the chips or by clicking a dot.
- **Catalog** — sortable, filterable tables of works, thinkers and movements.
- **Work pages** — overview, key points, a ranked **Read before this** list, a chapter map of where each reference comes up, and every reference with its evidence.
- **Sources & method** — every source, its reliability tier, and the rules behind each status.
- **Verification** — counts by status, every reference with its check trail, the texts searched, the expansion rings, the validator and the change log.

Every reference has a **How this was checked** panel naming the edition searched or the page fetched, the patterns looked for, where they were expected, an excerpt of what was found, and the date.

The site is **static and read-only**: no forms, no editing, no accounts. It is built into a single self-contained HTML file that opens straight from disk. A theme switch in the sidebar offers Match system, Light or Dark, and the browser remembers your choice.

## How references are checked

Two kinds of automated check are declared in `data/checks.json` and run by `node cli.mjs verify`:

- **Text check** — downloads a public-domain translation from Project Gutenberg (registered in `data/texts.json`), splits it into parts, books, chapters, acts or sections, and searches it. It passes only if the passage is at the stated place. If the passage turns up somewhere else, the check fails and the locator is corrected.
- **Web check** — fetches a scholarly or reference page (Stanford Encyclopedia of Philosophy first, then Wikipedia) and looks for the claim's key terms close together. A check that confirms only part of a claim is recorded as *partial* and does not raise the status.

Results, with excerpts, are written to `data/verifications.json`. Downloaded texts are cached in `.cache/texts/`.

Status is computed, never typed in (`lib/schema.mjs → deriveStatus`):

| Status | Meaning | Current count |
|---|---|---|
| Verified | Passage found at the stated place in a public-domain text | 311 |
| Corroborated | A fetched scholarly or reference page says the same | 45 |
| Sourced | Cites a primary or scholarly source with a locator; no machine check possible (usually a copyrighted text) | 7 |
| Weak | General reference only, or no precise place | 1 |
| Unverified | Only an AI reading, or nothing | 0 |
| Failed check | A check missed; the reference is fixed or removed | 0 |

Copyrighted works (Camus, Sartre, Heidegger, Freud, Bakhtin, modern translations) can't be searched, so their references rely on corroboration or stay *Sourced*, and the page says so.

The validator also refuses anachronisms (a work citing something later), dangling ids, a check whose reference doesn't exist, and Wikidata ids whose name or dates don't match.

## Quick start

Requires Node 20 or later. No dependencies.

```bash
npm run build         # writes dist/index.html: one self-contained file that opens from disk
npm start             # rebuilds on every request and previews at http://127.0.0.1:4321
npm run verify        # reruns every automated check (needs network)
npm run check         # validator, offline
npm run check:online  # also checks source URLs, and dates and names against Wikidata
npm run wikidata      # pins Wikidata ids for new thinkers: people only, when the years match
```

Run `node cli.mjs stats` for current counts, or `node cli.mjs validate --verbose` to see notes alongside errors and warnings.

## Expansion

The catalog grows breadth-first, one ring at a time, as recorded in `data/frontier.json` and shown on the Verification page. Each ring adds the writers the previous rings' books cite. Each ring's additions are kept as a script in `scripts/`, and each ring's note says what was left out and why.

| Ring | Added |
|---|---|
| 1 | Dostoevsky |
| 2 | His sources and later readers, from Cervantes to Camus |
| 3 | Their sources: Hegel, Schopenhauer, Feuerbach, Kierkegaard, Tolstoy, Chekhov, Sartre and others |
| 4 | The rest of Camus's sources: Plotinus, Augustine, Epicurus, Lucretius, Dante and others |
| 5 | Nietzsche's sources: Heraclitus, Socrates, Spinoza, Kant, Wagner and others |
| 6 | Kierkegaard and Hegel: Sophocles |
| 7 | Tolstoy and Chekhov: Khomyakov, Garrison, Adin Ballou, Chelčický, Shakespeare, Maupassant |
| 8 | Plato and the idealists: Plato, Schelling, Emerson, Herbert Spencer, Eduard von Hartmann |
| 9 | The aestheticians, Carlyle and Darwin: Aristotle, Baumgarten, Fichte, Carlyle, Darwin |
| 10 | Hume, Mill, Buckle and Malthus: Locke, Hume, Bentham, Joseph de Maistre, Malthus, Comte, John Stuart Mill, Buckle, Grant Allen |
| 11 | The French novelists and poets: Molière, Stendhal, Paul de Kock, Balzac, Victor Hugo, George Sand, Baudelaire, Zola |
| 12 | The French socialists, moralists and historians: Montaigne, Pascal, Galiani, Saint-Simon, Robert Owen, Cabet, Thiers, Littré, Tocqueville, Proudhon, Guyau |
| 13 | The Russian contemporaries: Derzhavin, Krylov, Zhukovsky, Tyutchev, Kukolnik, Herzen, Bakunin, Nekrasov, Ostrovsky, Leskov |
| 14 | Dostoevsky's remaining references: Raphael, Luther, Kepler, Newton, Napoleon, Byron, Ryleyev, Claude Bernard, Vogt, Moleschott |
| 15 | Nietzsche's Greeks and Romans: Homer, Archilochus, Theognis, Pindar, Aeschylus, Euripides, Aristophanes, Thucydides, Sallust, Horace, Petronius, Plutarch |
| 16 | Composers, and Nietzsche's remaining moderns: Machiavelli, Bacon, Hobbes, Lessing, Mozart, Beethoven, Hölderlin, Mendelssohn, Schumann |
| 17 | Tolstoy's canon in What Is Art?: Harriet Beecher Stowe, George Eliot, Mallarmé, Verlaine |
| 18 | Tolstoy's and Chekhov's remaining references: Diogenes, Shaftesbury, Montesquieu, Hutcheson, Winckelmann, Burke, Victor Cousin, Jonathan Dymond, Daniel Musser, Camille Doucet, Max Schasler, Maxime Du Camp, Eugène Véron, Taine, F. W. Farrar, Jules Claretie, James Sully, E.-M. de Vogüé, Édouard Rod |
| 19 | Stirner's and Feuerbach's interlocutors: Jakob Böhme, Descartes, Bettina von Arnim, Wilhelm Weitling, Bruno Bauer |
| 20 | Nietzsche's moderns in the books that did not yet link them: no new thinkers; references to Goethe, Schopenhauer, Wagner, Kant, Rousseau, Descartes, Plato, Socrates, Epicurus, Spinoza, Luther, Hegel, Renan, George Eliot |
| 21 | The Birth of Tragedy's Greeks and Germans, and Paul in The Antichrist: Paul the Apostle; references to Socrates, Sophocles, Plato, Schiller, Goethe, Kant and Hamlet |
| 22 | The novelists' remaining references: no new thinkers; Pushkin in What Is Art?, Fathers and Children and The Brothers Karamazov, Schopenhauer in What Is Art?, Shakespeare in Demons, Schiller in Crime and Punishment |
| 23 | The last names the registered texts discuss: no new thinkers; Descartes in Fear and Trembling, Tolstoy in The Duel, Mozart in Fathers and Children, Darwin in Beyond Good and Evil, Wagner in Anna Karenina |

Next: new public-domain texts for works the catalog already holds (Dead Souls, A Hero of Our Time, The House of the Dead, The World as Will and Idea, The Joyful Wisdom). Every registered text has now been read for the names it discusses.

## Forking and contributing

This is a personal project, open-sourced under the MIT license so you can fork it, adapt it, or build your own reading map from it. You do not need to contribute back, and pull requests aren't expected. The owner maintains this catalog directly and handles any incoming PRs personally.

If you do want to understand or reuse the catalog's rules, they follow `CLAUDE.md` and the same evidence rules the site enforces:

1. Add records through `lib/store.mjs` (or `node cli.mjs add`), so `data/changelog.jsonl` logs every change with a note.
2. Give every reference a locator and at least one check or source.
3. Run `npm run verify` (when network is available), then `npm run check`.
4. Run `npm run build` and commit the updated `dist/index.html`.

An AI reading with no checkable source is allowed only as tier D (`ai_analysis`) and stays Unverified. Quotes must stay under 40 words and come only from public-domain translations. The site stays static and read-only: no forms, edit buttons or write APIs.

## Project layout

```
data/                    thinkers, works, movements, sources, links (.json)
data/texts.json          public-domain editions and how to split them into chapters
data/checks.json         what to look for, per reference
data/verifications.json  results of the last run, with excerpts
data/frontier.json       expansion order (rings outward through the catalog)
data/changelog.jsonl     every change, by whom, with a note
lib/schema.mjs           field rules, link types, tiers, status, validator
lib/store.mjs            reads and writes data/, refuses changes that add errors, logs them
lib/verify.mjs           text and web checks
lib/graph.mjs            "read before" ranking
cli.mjs                  validate, verify, add, delete, read-before, wikidata-find, stats
build.mjs                builds dist/index.html
server.mjs               preview server (read-only)
public/                  UI source: index.html, styles.css, app.js
scripts/                 one script per ring and other data migrations, kept for the record
```

## License

MIT © 2026 Kashyap Rayas. See [LICENSE](LICENSE).

Public-domain texts are fetched from [Project Gutenberg](https://www.gutenberg.org/) and are not redistributed in this repository; they are cached locally only when checks run. Reference-page checks read Stanford Encyclopedia of Philosophy or Wikipedia pages at check time.
