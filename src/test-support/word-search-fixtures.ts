import {
  NominalPatterns,
  WordSearchResult,
  WordSummary,
} from 'dictionary/domain/wordSearchResult'

export const kingSummary: WordSummary = {
  _id: 'šarru I',
  lemma: ['šarru'],
  homonym: 'I',
  attested: true,
  guideWord: 'king',
  pos: ['N'],
  nominalPattern: { pattern: 'pars' },
  forms: [
    { lemma: ['šarrum'], attested: true },
    { lemma: ['šarraʾu'], attested: false },
  ],
  derivedFrom: null,
  derived: [
    [{ lemma: ['šarratu'], homonym: 'I', notes: [] }],
    [{ lemma: ['šarrūtu'], homonym: 'I', notes: [] }],
  ],
  attestedIn: {
    periods: [
      { name: 'OB', sources: ['CDA'] },
      { name: 'SB', sources: ['CDA', 'INDEX'] },
    ],
    places: [{ name: 'Mari', sources: ['LAD'] }],
  },
  sources: ['CDA', 'AFO_REGISTER', 'INDEX'],
  referenceCount: 1234,
  definition: { source: 'CDA', text: '"king" **1.** of *mātu*' },
}

export const newSummary: WordSummary = {
  _id: 'adrūtu I',
  lemma: ['adrūtu'],
  homonym: 'I',
  attested: false,
  guideWord: 'darkness',
  pos: ['N'],
  nominalPattern: { pattern: 'pars', ending: 'ūt', uncertain: true },
  isGhostWord: true,
  forms: [],
  derivedFrom: { lemma: ['adru'], homonym: 'I', notes: [] },
  derived: [],
  sources: ['EBL'],
  referenceCount: 1,
  definition: null,
}

export function searchResult(
  items: readonly WordSummary[],
  counts: Partial<Omit<WordSearchResult, 'items'>> = {},
): WordSearchResult {
  return { items, total: items.length, properNouns: 0, ...counts }
}

export const nominalPatterns: NominalPatterns = {
  patterns: [
    { value: 'pars', count: 1500 },
    { value: 'pirs', count: 435 },
  ],
  endings: [{ value: 'ūt', count: 300 }],
}
