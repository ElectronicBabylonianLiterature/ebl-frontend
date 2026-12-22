import {
  getEpsd2FiledWord,
  getListNumberLabel,
  getListNumberWork,
  getSandhiReading,
  getSignedRenderings,
  groupGlossRuns,
  hasEblSignPage,
  hasLanguageTags,
  removeLanguageTags,
  splitGlossedSpelling,
} from 'sumerian-dictionary/domain/sumerianSigns'
import {
  renderingFactory,
  signCandidateFactory,
  signPositionFactory,
  sumerianWordFactory,
} from 'test-support/sumerian-dictionary-fixtures'

it('keeps the renderings of one kind in stored order', () => {
  const renderings = [
    renderingFactory.build({ spelling: 'b', kind: 'base' }),
    renderingFactory.build({ spelling: 'k', kind: 'key' }),
    renderingFactory.build({ spelling: 'a', kind: 'base' }),
  ]
  expect(
    getSignedRenderings(renderings, 'base').map(({ spelling }) => spelling),
  ).toEqual(['b', 'a'])
})

describe('hasEblSignPage', () => {
  it.each([
    [{ signList: 'ebl' as const }, true],
    [{ signList: 'ogsl' as const }, false],
    [{ signList: 'ebl' as const, name: '' }, false],
  ])('%j', (overrides, expected) => {
    expect(hasEblSignPage(signCandidateFactory.build(overrides))).toBe(expected)
  })
})

it.each([
  [{ list: 'MZL', number: '757' }, 'MesZL 757', 'Borger'],
  [{ list: 'LAK', number: '100' }, 'LAK 100', 'Deimel'],
] as const)('labels %j', (listNumber, label, author) => {
  expect(getListNumberLabel(listNumber)).toEqual(label)
  expect(getListNumberWork(listNumber)).toContain(author)
})

it.each([
  ['a₂ %sux:ĝal₂', 'a₂ ĝal₂'],
  ['%sux ĝal₂', 'ĝal₂'],
  ['a₂ %sux-x-emesal:ĝal₂ %sux', 'a₂ ĝal₂'],
  ['a₂-ĝal₂', 'a₂-ĝal₂'],
])('removes language tags from %s', (spelling, expected) => {
  expect(removeLanguageTags(spelling)).toEqual(expected)
  expect(hasLanguageTags(spelling)).toEqual(spelling !== expected)
})

it.each([
  [
    '{+zi-ku-um}zikum',
    [
      { text: 'zi-ku-um', gloss: true },
      { text: 'zikum', gloss: false },
    ],
  ],
  [
    'babbar{+ba-ab-ba-ra}',
    [
      { text: 'babbar', gloss: false },
      { text: 'ba-ab-ba-ra', gloss: true },
    ],
  ],
  ['{d}en', [{ text: '{d}en', gloss: false }]],
])('splits the glosses of %s', (spelling, expected) => {
  expect(splitGlossedSpelling(spelling)).toEqual(expected)
})

it('groups consecutive gloss positions into one run', () => {
  const [zi, ku, zikum, um] = [
    signPositionFactory.build({ reading: 'zi', gloss: true }),
    signPositionFactory.build({ reading: 'ku', gloss: true }),
    signPositionFactory.build({ reading: 'zikum' }),
    signPositionFactory.build({ reading: 'um', gloss: true }),
  ]
  expect(groupGlossRuns([zi, ku, zikum, um])).toEqual([
    { gloss: true, positions: [zi, ku] },
    { gloss: false, positions: [zikum] },
    { gloss: true, positions: [um] },
  ])
})

describe('getSandhiReading', () => {
  it.each([
    ['me', '(m)e', { before: 'm', reading: 'e', after: '' }],
    ['en', 'e(n)', { before: '', reading: 'e', after: 'n' }],
    ['ĝa₂', '(ĝa₂)', { before: '', reading: 'ĝa₂', after: '' }],
    ['me', '(x)e', { before: '', reading: 'me', after: '' }],
    ['me', '', { before: '', reading: 'me', after: '' }],
  ])('%s printed %s', (reading, printed, expected) => {
    expect(
      getSandhiReading(signPositionFactory.build({ reading, printed })),
    ).toEqual(expected)
  })
})

it.each([
  ['kalag[strong]V/i', 'kalag'],
  ['', 'kala-g'],
  [null, 'kala-g'],
])('finds the word ePSD2 files under %s', (headword, filedWord) => {
  const word = sumerianWordFactory.build({
    citationForm: 'kala-g',
    sources: {
      attinger: null,
      epsd2: headword === null ? null : { oid: 'o1', headword, builds: [] },
    },
  })
  expect(getEpsd2FiledWord(word)).toEqual(filedWord)
})
