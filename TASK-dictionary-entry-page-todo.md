# TASK dictionary-entry-page: TODO

- [x] Word type: references, lad, dal, sadLabel, isGhostWord, derivedPatterns (by group), corpusLinks; form origin and isGhostWord
- [x] Entry page: sections only with content, in the order CDA, References, LAD, SAD, DAL, AfO Register, Logograms, Library, Corpus
- [x] Top of the entry: origin badges, forms with source tags and ghost marking, "In the corpora" links (DAPCA, ARCHIBAB, Oracc)
- [x] CDA section: Meaning, Attested stems, Derivatives with GAG pattern labels, Addenda and corrigenda
- [x] References: grouped by work with CompactCitation, notes inline, popover without notes, AI credit line
- [x] LAD entries fetched live from the LAD API, failures shown as a plain link
- [x] DAL cards with concordance and link to DAL; AfO Register as a table, newest volume first
- [x] Section ids and navigation; old anchors Ⅵ and Ⅶ still load Library and Corpus
- [x] Unique ids for attested stem entries
- [x] Search: DAL and LAD source switches
- [x] Word editor: references editor
- [x] Tests, 100 % coverage of the changed files, yarn lint, yarn tsc, yarn test:ci
- [x] Nominal pattern on the page of a derived word (reads the verb's derivedPatterns, per-word labels from `words`)
- [x] Notice on new words saying which source created them (`createdFrom`)
- [ ] Remove this file and TASK-dictionary-entry-page-log.md before the PR is merged
