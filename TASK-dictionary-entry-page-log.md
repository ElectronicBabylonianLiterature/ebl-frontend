# TASK dictionary-entry-page: log

- Read PLAN §3 of the dictionary update and the preview mockup; the page follows the mockup's sections and order.
- Domain: `Word` gains the API's new optional fields; `wordSources`, `gagPatterns` (table from GAG, 3rd ed., generated from the
  data-preparation `gag/patterns.json`) and `corpusLinks` helpers.
- `derivedPatterns` is looked up by `group` (the API stores no null placeholders).
- Display split into small components (WordEntrySection, WordEntryOverview, WordCdaSection, WordReferences, LadEntries, DalCards,
  wordEntrySections); WordDisplayDetails removed, its parts moved to the overview and the CDA section.
- `referencePopover` and `FullCitation` take an optional `showNotes`; `CompactCitation` takes `inlineNotes`. Defaults unchanged.
- Pre-existing issues found and fixed:
  - `word.origin.includes('CDA')` matched `CDA_ADDENDA` when origin was a string; origins are now compared as whole codes.
  - Attested stem entries repeated the ids `attested-stem-{i}` for every stem, and the stem links pointed at entries; stems now
    carry `attested-stem-{stem}` and entries `attested-stem-{stem}-{entry}`.
  - `wordPosLabels` and the undecodable-hash branch of `WordDisplay` had no test.
- Updated snapshots after inspecting the diffs (WordDisplay, logograms, dictionary search switches, word editor).
- Checks: yarn lint, yarn tsc, coverage of the changed files 100 %, yarn test:ci.
- Full runs: `yarn test:ci` gave 2 failing suites (Dictionary.integration, fragmentariumRoutes.paginationHistory), both
  timeouts while a second, unrelated test process used the same CPUs; both pass on their own. `yarn test:ci:workers` then
  passed: 1152 suites, 9537 tests, no console output.
- Nominal pattern and creation notice:
  - `DerivedPattern` gains `words` (per-word labels); `PatternLabel` is shared by group and word labels. `Word` gains
    `createdFrom: { source, note? }`.
  - On the verb's page a word of a derived group other than the first shows its own label when `words` has one.
  - On a derived word's page the word it is derived from is fetched through `WordService` (only when `derivedFrom` is
    set; a failed request shows nothing) and "Nominal pattern" shows the group label for the group's first word, else
    the word's own label.
  - New words show "New in eBL. Created from <source>." with the markdown note, styled like the preview's notice.
  - `derivedWordId` builds word ids for both the derivative links and the matching.
  - Snapshot WordDisplay: only an empty text node before each derived group is gone (Join replaced).
