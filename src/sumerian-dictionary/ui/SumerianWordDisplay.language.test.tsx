import { screen, within } from '@testing-library/react'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'
import {
  region,
  renderWordAndWait,
} from 'sumerian-dictionary/ui/SumerianWordDisplay.testSupport'
import {
  sumerianWordFactory,
  wordLinkFactory,
} from 'test-support/sumerian-dictionary-fixtures'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')
jest.mock('markup/application/MarkupService')

beforeEach(() => {
  jest.clearAllMocks()
  installMockIntersectionObserver()
})

it('marks each meaning with the language of its source', async () => {
  const word = sumerianWordFactory.build({
    attingerSenses: [{ meaning: 'roi', lang: 'fr', entryId: 'att-1' }],
    epsd2Senses: [{ num: '1.', meaning: 'king', lang: 'en' }],
  })
  await renderWordAndWait(word)
  expect(
    within(region(/^Attinger’s Glossaire/)).getByText('roi'),
  ).toHaveAttribute('lang', 'fr')
  expect(within(region(/^ePSD2/)).getByText('king')).toHaveAttribute(
    'lang',
    'en',
  )
})

it('names a link without a citation form by the entry id', async () => {
  const word = sumerianWordFactory.build({
    compounds: [
      wordLinkFactory.build({
        id: 'o0029228',
        citationForm: '',
        homonym: '',
        guideWord: '',
      }),
    ],
  })
  await renderWordAndWait(word)
  expect(
    within(region(/^Compounds/)).getByRole('link', { name: 'o0029228' }),
  ).toHaveAttribute('href', '/tools/sumerian-dictionary/o0029228')
  expect(region(/^Compounds/)).toHaveTextContent('no guide word')
})

it('names the ePSD2 link by its id when the headword is empty', async () => {
  const word = sumerianWordFactory.build({
    sources: {
      attinger: null,
      epsd2: { oid: 'o0033341', headword: '', builds: [] },
    },
  })
  await renderWordAndWait(word)
  expect(screen.getByRole('link', { name: 'o0033341' })).toBeInTheDocument()
})
