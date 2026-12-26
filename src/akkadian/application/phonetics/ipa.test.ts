import { transcriptionToIpa } from 'akkadian/application/phonetics/ipa'

const transcription = "ṭṣšmaḫhk'"

it('Convert Akkadian transcription to IPA (basic)', () => {
  expect(transcriptionToIpa(transcription)).toEqual('ᵵᵴʃmaxxkʔ')
})

it('Convert Akkadian transcription to IPA (affricative)', () => {
  expect(transcriptionToIpa(transcription, { isAffricative: true })).toEqual(
    'ᵵt̴͡s̴ʃmaxxkʔ',
  )
})

it('Convert Akkadian transcription to IPA (pharyngealized)', () => {
  expect(transcriptionToIpa(transcription, { isPharyngealized: true })).toEqual(
    'tˤsˤʃmaxxkʔ',
  )
})

it('Convert Akkadian transcription to IPA (affricative & pharyngealized)', () => {
  expect(
    transcriptionToIpa(transcription, {
      isAffricative: true,
      isPharyngealized: true,
    }),
  ).toEqual('tˤt͡sˤʃmaxxkʔ')
})

it('Convert Akkadian transcription to IPA (stressed syllable)', () => {
  expect(transcriptionToIpa('an', { isStressed: true })).toEqual('ˈan')
  expect(transcriptionToIpa('ān', { isStressed: true })).toEqual('ˈaːn')
  expect(transcriptionToIpa('ân', { isStressed: true })).toEqual('ˈaːːn')
})

describe('replaces every occurrence of a letter', () => {
  it.each([
    ['ḫaḫ', {}, 'xax'],
    ['šaš', {}, 'ʃaʃ'],
    ['ṣuṣ', { isPharyngealized: true }, 'sˤusˤ'],
    ['ṭaṭ', { isPharyngealized: true }, 'tˤatˤ'],
    ['ṣuṣ', {}, 'ᵴuᵴ'],
    ['ṭaṭ', {}, 'ᵵaᵵ'],
    ['sas', { isAffricative: true }, 't͡sat͡s'],
    ['ṣaṣ', { isAffricative: true, isPharyngealized: true }, 't͡sˤat͡sˤ'],
    ['ṣas', { isAffricative: true }, 't̴͡s̴at͡s'],
    ['ʾaʾ', {}, 'ʔaʔ'],
  ])('%s %o → %s', (transcription, options, expected) => {
    expect(transcriptionToIpa(transcription, options)).toEqual(expected)
  })

  it('converts each repeated affricative ṣ like a single one', () => {
    const single = transcriptionToIpa('ṣ', { isAffricative: true })
    expect(transcriptionToIpa('ṣuṣ', { isAffricative: true })).toEqual(
      `${single}u${single}`,
    )
  })

  it('leaves syllables without repeated letters unchanged', () => {
    expect(transcriptionToIpa('ṣab', { isPharyngealized: true })).toEqual(
      'sˤab',
    )
    expect(transcriptionToIpa('ma')).toEqual('ma')
  })
})
