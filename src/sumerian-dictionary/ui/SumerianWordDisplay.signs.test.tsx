import { screen, within } from '@testing-library/react'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'
import {
  region,
  renderWordAndWait,
} from 'sumerian-dictionary/ui/SumerianWordDisplay.testSupport'
import {
  renderingFactory,
  signCandidateFactory,
  signPositionFactory,
  sumerianWordFactory,
} from 'test-support/sumerian-dictionary-fixtures'
import { SignPosition } from 'sumerian-dictionary/domain/SumerianWordParts'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')
jest.mock('markup/application/MarkupService')

beforeEach(() => {
  jest.clearAllMocks()
  installMockIntersectionObserver()
})

async function signsOf(signs: readonly SignPosition[]): Promise<HTMLElement> {
  await renderWordAndWait(
    sumerianWordFactory.build({
      renderings: [renderingFactory.build({ spelling: 'lugal', signs })],
    }),
  )
  return within(region(/^Signs/)).getByRole('table')
}

it('links a sign eBL identifies to its sign page', async () => {
  const section = await signsOf([
    signPositionFactory.build({
      reading: 'lugal',
      candidates: [signCandidateFactory.build({ name: 'LUGAL', utf8: '𒈗' })],
    }),
  ])
  const chip = within(section).getByRole('link', { name: /LUGAL/ })
  expect(chip).toHaveAttribute('href', '/tools/signs/LUGAL')
  expect(chip).toHaveAttribute('title', 'LUGAL in the eBL sign list')
  expect(chip).toHaveTextContent(/^𒈗lugalLUGAL$/)
})

it('does not link an OGSL sign and labels it', async () => {
  const section = await signsOf([
    signPositionFactory.build({
      reading: 'ŋa₂',
      determinative: true,
      candidates: [
        signCandidateFactory.build({
          name: 'GA₂',
          signList: 'ogsl',
          characterList: 'ogsl',
          formOf: ['GA₂', 'MA'],
        }),
      ],
    }),
  ])
  expect(within(section).queryByRole('link')).not.toBeInTheDocument()
  expect(within(section).getByText('OGSL')).toBeInTheDocument()
  expect(within(section).getByText('{ŋa₂}')).toBeInTheDocument()
  expect(within(section).getByTitle(/^GA₂ in the Oracc/)).toHaveAttribute(
    'title',
    'GA₂ in the Oracc Global Sign List (eBL does not carry this reading); form of GA₂, MA; character from OGSL',
  )
})

it('marks an eBL character known to be wrong', async () => {
  await signsOf([
    signPositionFactory.build({
      candidates: [
        signCandidateFactory.build({ name: 'KA', knownWrongCharacter: true }),
      ],
    }),
  ])
  expect(screen.getByText('eBL character known wrong')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /KA/ })).toHaveAttribute(
    'title',
    'KA in the eBL sign list; eBL stores this character; it is known to be wrong',
  )
})

it('shows a list number, else a question mark, for a sign without a character', async () => {
  const section = await signsOf([
    signPositionFactory.build({
      candidates: [
        signCandidateFactory.build({
          name: 'ZIKUM',
          utf8: '',
          listNumber: { list: 'MZL', number: '757' },
        }),
      ],
    }),
    signPositionFactory.build({
      candidates: [signCandidateFactory.build({ name: 'AGAR', utf8: '' })],
    }),
  ])
  expect(within(section).getByText('MesZL 757')).toHaveAttribute(
    'title',
    'eBL gives this sign no character; its number in Borger, Mesopotamisches Zeichenlexikon',
  )
  expect(within(section).getByText('?')).toHaveClass(
    'SumerianDictionary__chip-glyph',
  )
})

it.each([
  ['grammar', 'g', '-g', 'not a sign', /^A consonant Attinger/],
  ['unread', 'x', 'x', 'unread', /^A sign the spelling leaves/],
  ['gap', '…', '…', 'gap', /^A gap/],
  ['unresolved', 'usu₃a', 'usu₃a', 'not in a sign list', /^No sign list/],
  ['gloss', 'Latin', 'Latin', 'not a sign', /^Written in Latin/],
  ['sign', 'kur', 'kur', 'not in a sign list', /^No sign list/],
] as const)(
  'draws a %s position as a dashed chip',
  async (kind, reading, shown, label, title) => {
    const section = await signsOf([
      signPositionFactory.build({ kind, reading, candidates: [] }),
    ])
    const chip = within(section).getByTitle(title)
    expect(chip).toHaveClass('SumerianDictionary__chip--not-a-sign')
    expect(chip).toHaveTextContent(`${shown}${label}`)
    expect(within(section).queryByRole('link')).not.toBeInTheDocument()
  },
)

it('groups the candidates of an undecided sign', async () => {
  const section = await signsOf([
    signPositionFactory.build({
      reading: 'maru',
      candidates: [
        signCandidateFactory.build({ name: 'TE@g' }),
        signCandidateFactory.build({ name: 'TUR' }),
      ],
    }),
  ])
  const group = within(section).getByRole('group', {
    name: 'Read either way',
  })
  expect(within(group).getAllByRole('link')).toHaveLength(2)
})

it('braces an unresolved determinative and marks an optional gap', async () => {
  const section = await signsOf([
    signPositionFactory.build({
      kind: 'unresolved',
      reading: 'ki',
      determinative: true,
      candidates: [],
    }),
    signPositionFactory.build({
      kind: 'gap',
      reading: '…',
      optional: true,
      candidates: [],
    }),
  ])
  expect(within(section).getByTitle(/^No sign list/)).toHaveTextContent(
    '{ki}not in a sign list',
  )
  const gap = within(section).getByTitle(/^A gap/)
  expect(gap).toHaveTextContent('…gap · optional')
  expect(gap).toHaveClass('SumerianDictionary__chip--optional')
})

it('brackets the signs of a gloss', async () => {
  const section = await signsOf([
    signPositionFactory.build({ reading: 'zi', gloss: true }),
    signPositionFactory.build({ reading: 'ku', gloss: true }),
    signPositionFactory.build({ reading: 'zikum' }),
  ])
  const gloss = within(section).getByTitle(/^A gloss:/)
  expect(within(gloss).getByText('gloss')).toBeInTheDocument()
  expect(within(gloss).getAllByRole('link')).toHaveLength(2)
  expect(within(gloss).getAllByRole('link')[0]).toHaveClass(
    'SumerianDictionary__chip--gloss',
  )
  expect(within(gloss).getAllByRole('link')[0].title).toMatch(
    /written small, as a gloss/,
  )
})

it('marks an optional sign and draws bracketed sandhi letters faint', async () => {
  const section = await signsOf([
    signPositionFactory.build({
      reading: 'ĝa₂',
      optional: true,
      printed: '(ĝa₂)',
      candidates: [signCandidateFactory.build({ name: 'GA₂' })],
    }),
    signPositionFactory.build({
      reading: 'me',
      printed: '(m)e',
      candidates: [signCandidateFactory.build({ name: 'ME' })],
    }),
    signPositionFactory.build({
      reading: 'en',
      printed: 'e(n)',
      candidates: [signCandidateFactory.build({ name: 'EN' })],
    }),
    signPositionFactory.build({
      reading: 'a',
      optional: true,
      candidates: [signCandidateFactory.build({ name: 'A' })],
    }),
  ])
  const optional = within(section).getByRole('link', { name: /GA₂/ })
  expect(optional).toHaveClass('SumerianDictionary__chip--optional')
  expect(optional).toHaveTextContent('GA₂ · optional')
  expect(optional.title).toMatch(/some witnesses write \(printed \(ĝa₂\)\)/)
  expect(
    within(section).getByRole('link', { name: /A · optional/ }).title,
  ).toMatch(/printed in brackets/)
  expect(within(section).getByText('m')).toHaveClass(
    'SumerianDictionary__sandhi',
  )
  expect(within(section).getByText('n')).toHaveClass(
    'SumerianDictionary__sandhi',
  )
  expect(within(section).getByRole('link', { name: /ME/ }).title).toMatch(
    /brackets “m”, the sound of the word before it/,
  )
  expect(within(section).getByRole('link', { name: /EN/ }).title).toMatch(
    /brackets “n”, the sound of the word after it/,
  )
})
