import {
  formatCount,
  getEpsd2Url,
  getEtcslUrl,
  getWordTitle,
  sortEpsd2FormsByCount,
  splitCitationForm,
} from 'sumerian-dictionary/domain/sumerianWordHelpers'
import {
  getAlignmentLabel,
  getPartOfSpeechCode,
  getPartOfSpeechLabel,
} from 'sumerian-dictionary/domain/sumerianDictionaryLabels'

describe('getWordTitle', () => {
  it.each([
    ['lugal', 'I', 'lugal I'],
    ['lugal', '', 'lugal'],
  ])('%s %s', (citationForm, homonym, expected) => {
    expect(getWordTitle({ citationForm, homonym })).toEqual(expected)
  })
})

describe('splitCitationForm', () => {
  it('marks braced determinatives', () => {
    expect(splitCitationForm('{ĝeš}sar-{d}en')).toEqual([
      { text: 'ĝeš', determinative: true },
      { text: 'sar-', determinative: false },
      { text: 'd', determinative: true },
      { text: 'en', determinative: false },
    ])
  })

  it('keeps a form without determinatives whole', () => {
    expect(splitCitationForm('du₁₁-g')).toEqual([
      { text: 'du₁₁-g', determinative: false },
    ])
  })
})

it('sorts ePSD2 forms most frequent first', () => {
  const forms = [
    { spelling: 'a', count: 1, percent: 1, tags: [] },
    { spelling: 'b', count: 9, percent: 90, tags: [] },
  ]
  expect(sortEpsd2FormsByCount(forms).map((form) => form.spelling)).toEqual([
    'b',
    'a',
  ])
})

it('builds external links', () => {
  expect(getEtcslUrl('1.8.2.3')).toEqual(
    'https://etcsl.orinst.ox.ac.uk/cgi-bin/etcsl.cgi?text=c.1.8.2.3',
  )
  expect(getEpsd2Url('o0033341')).toEqual(
    'https://oracc.museum.upenn.edu/epsd2/o0033341',
  )
})

it('encodes the ids in external links', () => {
  expect(getEtcslUrl('1.8 & 2#3')).toEqual(
    'https://etcsl.orinst.ox.ac.uk/cgi-bin/etcsl.cgi?text=c.1.8%20%26%202%233',
  )
  expect(getEpsd2Url('o1/x#y')).toEqual(
    'https://oracc.museum.upenn.edu/epsd2/o1%2Fx%23y',
  )
})

it('formats counts with English grouping', () => {
  expect(formatCount(181438)).toEqual('181,438')
})

describe('part of speech', () => {
  it.each([
    [{ pos: 'V/t', attingerPos: 'V' }, 'V/t', 'Transitive verb'],
    [{ pos: '', attingerPos: 'ADJ' }, 'ADJ', 'ADJ'],
    [{ pos: '', attingerPos: '' }, '', ''],
  ])('%j', (word, code, label) => {
    expect(getPartOfSpeechCode(word)).toEqual(code)
    expect(getPartOfSpeechLabel(word)).toEqual(label)
  })
})

it.each([
  ['exact', 'Attinger and ePSD2 agree on the spelling and part of speech'],
  ['unknown-tier', 'unknown-tier'],
])('labels the alignment tier %s', (tier, label) => {
  expect(getAlignmentLabel(tier)).toEqual(label)
})
