# Rules for adding to this catalog

The owner uses this map to decide what to read before a book. A wrong reference costs them hours of reading, so accuracy beats coverage.

The owner does not verify anything themselves. Claude does all the checking, and the site shows how each reference was checked. The site is static and read-only: never add forms, edit buttons or a write API. The owner asks for additions in chat.

## Adding a reference

1. Add records through `lib/store.mjs` (`upsert`, with a `note` saying why) or `node cli.mjs add <collection> <file>` with `MARGINALIA_AUTHOR=claude`, so `data/changelog.jsonl` logs every change. Never hand-edit `data/*.json` silently.
2. Every link needs a `locator` (part and chapter, which hold across translations, or a letter's date) and at least one citation.
3. Add at least one check to `data/checks.json` for every new link:
   - If a public-domain translation exists (Project Gutenberg), register it in `data/texts.json` with its heading structure, and add a **text** check with `expect` set to the place the locator claims.
   - Otherwise add a **web** check against a page that is specifically about the work or author (SEP first, then Wikipedia). Anchor patterns on a phrase from the relevant sentence, not on a navbox or bibliography. Set `partial: true` and a `note` when the page confirms only part of the claim.
4. Run `npm run verify` (or `node cli.mjs verify <link-id>`). A check that comes back `elsewhere` means the locator is wrong: fix it to where the text actually has it. `not_found` means: fix the pattern if it's a spelling or translation difference (check the text), otherwise weaken or remove the claim. Never loosen a pattern until it matches something irrelevant.
5. If you aren't sure of a chapter and can't check it, write "chapter to confirm" in the locator and leave the locator off the text citation. The link then derives as Weak, which is honest.
6. Interpretive links (`alludes_to`, `character_modeled_on`) need a tier B scholar or a corroborating page.
7. Anything that came from an AI reading, including your own, with no checkable source goes in as tier D (`ai_analysis`) and stays Unverified.
8. Don't hand-type Wikidata IDs. Run `npm run wikidata`, which pins only when the years match, then `npm run check:online`, which also checks names.
9. Run `npm run check` (zero errors is the bar), then `npm run build`.

## Expansion

Grow breadth-first from Dostoevsky, as recorded in `data/frontier.json`: finish a ring, mark it done, and list the next ring. The ring marked `next` there is the one to do.

## Writing

Quotes and excerpts stay under 40 words, and only from public-domain translations. Overviews, key points and claims are in your own words.
