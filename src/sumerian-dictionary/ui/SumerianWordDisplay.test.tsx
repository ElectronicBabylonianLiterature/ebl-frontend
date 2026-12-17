import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MemorySession, { guestSession } from 'auth/Session'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'
import {
  markupService,
  renderWord,
  renderWordAndWait,
  sectionHeadings,
  sumerianDictionaryService,
} from 'sumerian-dictionary/ui/SumerianWordDisplay.testSupport'
import {
  renderingFactory,
  sumerianWordFactory,
  wordLinkFactory,
} from 'test-support/sumerian-dictionary-fixtures'
import { IncompatibleEntryError } from 'sumerian-dictionary/infrastructure/sumerianWordDtoShape'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')
jest.mock('markup/application/MarkupService')

beforeEach(() => {
  jest.clearAllMocks()
  installMockIntersectionObserver()
})

it('tells a reader without the read:sumerian-lex scope and fetches nothing', () => {
  renderWord(sumerianWordFactory.build(), { session: new MemorySession([]) })
  expect(
    screen.getByText(
      /Your account does not have access to the Sumerian Dictionary yet/,
    ),
  ).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Tools' })).toBeInTheDocument()
  expect(sumerianDictionaryService.find).not.toHaveBeenCalled()
})

it('asks a guest to log in on an entry link', () => {
  renderWord(sumerianWordFactory.build(), { session: guestSession })
  expect(
    screen.getByText('Please log in to browse the Sumerian Dictionary.'),
  ).toBeInTheDocument()
  expect(sumerianDictionaryService.find).not.toHaveBeenCalled()
})

it('reports an entry it cannot read and lets the reader retry', async () => {
  const word = sumerianWordFactory.build({ citationForm: 'lugal' })
  sumerianDictionaryService.find.mockRejectedValueOnce(
    new IncompatibleEntryError(),
  )
  renderWord(word)
  expect(
    await screen.findByText(/cannot read yet. Please try again later./),
  ).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
    /^lugal/,
  )
})

it('fetches the word with a signal', async () => {
  const word = sumerianWordFactory.build({ id: 'o0033341' })
  await renderWordAndWait(word)
  expect(sumerianDictionaryService.find).toHaveBeenCalledWith(
    'o0033341',
    expect.any(AbortSignal),
  )
})

it('shows the title block with the head cuneiform and guide word', async () => {
  const word = sumerianWordFactory.build({
    citationForm: '{ĝeš}sar',
    homonym: 'II',
    guideWord: 'garden',
    renderings: [renderingFactory.build({ kind: 'key', cuneiform: ['𒄑𒊬'] })],
  })
  await renderWordAndWait(word)
  const heading = screen.getByRole('heading', { level: 1 })
  expect(heading).toHaveTextContent('ĝešsar II𒄑𒊬“garden”')
  expect(within(heading).getByText('ĝeš').tagName).toEqual('SUP')
  expect(screen.getByText('development', { exact: false })).toHaveClass(
    'sumerian-dictionary-development-notice',
  )
})

it('warns in the title when the head character is known to be wrong', async () => {
  const word = sumerianWordFactory.build({
    citationForm: 'LAK225',
    renderings: [
      renderingFactory.build({
        kind: 'form',
        source: 'epsd2',
        spelling: 'LAK225',
        cuneiform: ['𒓺'],
        knownWrongCharacters: ['LAK225'],
      }),
    ],
  })
  await renderWordAndWait(word)
  const heading = screen.getByRole('heading', { level: 1 })
  expect(
    within(heading).getByRole('img', {
      name: 'eBL stores this character; it is known to be wrong: LAK225',
    }),
  ).toBeInTheDocument()
})

it('renders the citation form from eBL-ATF where present', async () => {
  markupService.fromString.mockResolvedValue([
    { type: 'EmphasisPart', text: 'marked-up' },
  ])
  const word = sumerianWordFactory.build({ atf: '{ŋeš}sar' })
  await renderWordAndWait(word)
  await screen.findByText('marked-up')
  expect(markupService.fromString).toHaveBeenCalledWith(
    '@sux{{ŋeš}sar}',
    expect.any(AbortSignal),
  )
})

it.each([
  ['fails', (): Promise<never> => Promise.reject(new Error('unavailable'))],
  ['returns no parts', (): Promise<never[]> => Promise.resolve([])],
])(
  'keeps the citation form in the title when the markup %s',
  async (_, read) => {
    markupService.fromString.mockImplementation(read)
    const word = sumerianWordFactory.build({
      citationForm: 'lugal',
      atf: 'lugal',
    })
    await renderWordAndWait(word)
    await waitFor(() =>
      expect(markupService.fromString).toHaveBeenCalledTimes(1),
    )
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading).toHaveTextContent(/^lugal/)
    expect(within(heading).queryByRole('alert')).not.toBeInTheDocument()
  },
)

it('shows every metadata item that has a value', async () => {
  const word = sumerianWordFactory.build({
    guideWord: 'king',
    pos: 'N',
    atf: 'lugal',
    emesal: [{ form: 'u₃-mu-un', source: 'attinger' }],
    stems: ['lugal'],
    determinatives: ['lu₂'],
    caseFrame: ['-e'],
    head: wordLinkFactory.build({ citationForm: 'gal', guideWord: 'big' }),
    attestation: { count: 12345, periods: [] },
    uncertain: true,
  })
  markupService.fromString.mockResolvedValue([])
  await renderWordAndWait(word)
  const metadata = screen.getByRole('group', { name: 'Entry details' })
  expect(metadata).toHaveTextContent(
    'Guide word: king Part of speech: Noun (N) eBL-ATF: lugal Emesal: u₃-mu-un Stems: lugal Determinatives: lu₂ Case frame: -e Compound of: gal big ePSD2 instances: 12,345 Status: uncertain',
  )
  expect(
    within(metadata).getByRole('link', { name: 'gal big' }),
  ).toHaveAttribute('href', `/tools/sumerian-dictionary/${word.head?.id}`)
})

it('leaves out metadata without a value', async () => {
  await renderWordAndWait(sumerianWordFactory.build())
  expect(
    screen.getByRole('group', { name: 'Entry details' }),
  ).toBeEmptyDOMElement()
})

it('sets the page title once the word has loaded', async () => {
  await renderWordAndWait(
    sumerianWordFactory.build({ citationForm: 'lugal', homonym: 'I' }),
  )
  await waitFor(() =>
    expect(document.title).toEqual('lugal I · Sumerian Dictionary - eBL'),
  )
})

it('lists only the sections with content, grouped by source', async () => {
  const word = sumerianWordFactory.build({
    epsd2Senses: [{ num: '1.', meaning: 'king', lang: 'en' }],
    citations: [{ work: 'ELA', passage: '', etcsl: '', compositionId: '' }],
  })
  await renderWordAndWait(word)
  expect(sectionHeadings()).toEqual([
    'Attinger’s Glossaire',
    'ePSD2',
    'Sources',
  ])
})
