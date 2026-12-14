# Webline: a checked reading map

A timeline and catalog of philosophical and literary works, and of how they reference each other. It starts from Dostoevsky and expands both ways: what he read and argued with, and who answered him later.

The site is **static and read-only**. Claude adds records and checks them. You read the result, including exactly how each reference was checked.

```bash
npm run build         # writes dist/index.html: one file, works from disk
npm start             # rebuilds and previews at http://127.0.0.1:4321
npm run verify        # reruns every automated check (needs network)
npm run check         # validator, offline
npm run check:online  # also source URLs, and dates and names against Wikidata
```

No dependencies; Node 20+.

## Views

- **Lineage**: a thinker in the center. *Read before* lists what their books reference; *Read after* lists later works that answer them.
- **Timeline**: lifespans and works on a time axis. Select a work to draw its references.
- **Catalog**: sortable tables of works, thinkers and movements.
- **Work page**: overview, key points, references with locators, and a ranked **Read before this** list.
- **Sources & method**: every source, its tier, and the rules behind each status.
- **Verification**: counts by status, every reference with its check trail, the texts searched, the expansion order, the validator and the change log.

Every reference has a **How this was checked** panel. It names the edition searched or the page fetched, the patterns looked for, where they were expected, an excerpt of what was found, and the date.

## How references are checked

Two automated checks, declared in `data/checks.json` and run by `node cli.mjs verify`:

- **Text check**: downloads a public-domain translation from Project Gutenberg (registered in `data/texts.json`), splits it into parts, books, chapters and letters, and searches it. It passes only if the passage is at the stated place. If it turns up elsewhere, the check fails and the locator gets fixed.
- **Web check**: fetches a scholarly or reference page (Stanford Encyclopedia of Philosophy, Wikipedia) and looks for the claim's key terms close together. A check that confirms only part of a claim is recorded as *partial* and does not raise the status.

Results, with excerpts, go to `data/verifications.json`.

**Status is computed, never typed in** (`lib/schema.mjs → deriveStatus`):

| Status | Meaning |
|---|---|
| Verified | Passage found at the stated place in a public-domain text |
| Corroborated | A fetched scholarly or reference page says the same |
| Sourced | Cites a primary or scholarly source with a locator; no machine check possible (usually a copyrighted text) |
| Weak | General reference only, or no precise place |
| Unverified | Only an AI reading, or nothing |
| Failed check | A check missed; the reference is fixed or removed |

Copyrighted works (Camus, Sartre, Heidegger, Freud, Bakhtin, modern translations) can't be searched, so their references rely on corroboration or stay *Sourced*, and the page says so.

The validator also refuses anachronisms (a work citing something later), dangling IDs, a check whose link doesn't exist, and Wikidata IDs whose name or dates don't match.

## Adding to it

Ask Claude. It follows `CLAUDE.md`: add records through the store so `data/changelog.jsonl` logs them, add a check for each new reference, run `verify` and `check`, then rebuild. The expansion order is recorded in `data/frontier.json` and shown on the Verification page.

## Files

```
data/                 thinkers, works, movements, sources, links (.json)
data/texts.json       public-domain editions and how to split them into chapters
data/checks.json      what to look for, per reference
data/verifications.json  results of the last run, with excerpts
data/frontier.json    expansion order (rings outward from Dostoevsky)
data/changelog.jsonl  every change, by whom, with a note
lib/schema.mjs        field rules, link types, tiers, status, validator
lib/store.mjs         reads and writes data/, refuses changes that add errors, logs them
lib/verify.mjs        text and web checks
lib/graph.mjs         "read before" ranking
cli.mjs               validate, verify, add, delete, read-before, wikidata-find
build.mjs             builds dist/index.html
server.mjs            preview server (read-only)
public/               UI source
scripts/              one-off data migrations, kept for the record
```
