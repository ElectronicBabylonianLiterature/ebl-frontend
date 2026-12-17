import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'
import {
  region,
  renderWordAndWait,
} from 'sumerian-dictionary/ui/SumerianWordDisplay.testSupport'
import { sumerianWordFactory } from 'test-support/sumerian-dictionary-fixtures'
import * as sumerianRendering from 'sumerian-dictionary/domain/sumerianRendering'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')
jest.mock('markup/application/MarkupService')

beforeEach(() => {
  jest.clearAllMocks()
  installMockIntersectionObserver()
})

const word = sumerianWordFactory.build({
  id: 'o0033341',
  citationForm: 'lugal',
  homonym: 'I',
  guideWord: 'king',
  pos: 'N',
  attingerSenses: [{ meaning: 'roi', lang: 'fr', entryId: 'att-1' }],
  epsd2Senses: [{ num: '1.', meaning: 'king', lang: 'en' }],
  epsd2Forms: [{ spelling: 'lugal', count: 3, percent: 100, tags: [] }],
  attestation: {
    count: 9,
    periods: [
      { name: 'Ur III', epsd2: ['Ur III'], ebl: true },
      { name: 'Early Dynastic', epsd2: ['Early Dynastic'], ebl: false },
    ],
  },
  sources: {
    attinger: {
      entryId: 'att-04420',
      node: 'n',
      letter: 'L',
      depth: 0,
      partOfSpeech: 'N',
      headword: { text: 'lugal', display: 'lugal, ES u₃-mu-un', marks: [] },
    },
    epsd2: { oid: 'o0033341', headword: 'lugal[king]N', builds: [] },
  },
  match: {
    tier: 'exact',
    method: 'm',
    spelling: 'lugal',
    candidateCount: 1,
    curated: true,
    curatedOid: '',
    curatedStatus: '',
    oidStatus: '',
    review: [],
  },
})

function navigation(): HTMLElement {
  return screen.getByRole('navigation', { name: 'On this page' })
}

it('heads the navigation with the title, guide word and part of speech', async () => {
  await renderWordAndWait(word)
  expect(
    within(navigation()).getByText('lugal I', {
      selector: '.EntryPage__nav-top-title',
    }),
  ).toBeInTheDocument()
  expect(
    within(navigation()).getByText('king · Noun', {
      selector: '.EntryPage__nav-top-type',
    }),
  ).toBeInTheDocument()
  expect(
    within(navigation())
      .getAllByRole('link')
      .map((link) => link.getAttribute('href')),
  ).toEqual([
    '#entry-top',
    '#attinger',
    '#epsd2',
    '#epsd2-meanings',
    '#epsd2-spellings',
    '#sources',
  ])
})

it('shows the sources with alignment, curation and the periods in the order given', async () => {
  await renderWordAndWait(word)
  const sources = region(/Sources$/)
  expect(sources).toHaveTextContent(
    'Attingerlugal, ES u₃-mu-un (att-04420)' +
      'ePSD2lugal[king]N (o0033341)' +
      'AlignmentAttinger and ePSD2 agree on the spelling and part of speech — decided by a curating scholar' +
      'PeriodsUr III, Early Dynastic' +
      'Identifiero0033341',
  )
  expect(
    within(sources).getByRole('link', { name: /lugal\[king\]N/ }),
  ).toHaveAttribute('href', 'https://oracc.museum.upenn.edu/epsd2/o0033341')
})

it('writes the section to the URL hash when a menu link is clicked', async () => {
  await renderWordAndWait(word)
  const spellings = within(navigation()).getByRole('link', {
    name: 'Attested spellings',
  })
  fireEvent.click(spellings)
  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/#epsd2-spellings',
    ),
  )
  expect(spellings).toHaveAttribute('aria-current', 'true')
})

it('collapses a section from its heading and keeps the menu in sync', async () => {
  await renderWordAndWait(word, { initialEntry: '/#epsd2-spellings' })
  const toggle = screen.getByRole('button', { name: 'ePSD2' })
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  fireEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(
    within(navigation()).getByRole('button', { name: 'Expand ePSD2' }),
  ).toHaveAttribute('aria-expanded', 'false')
})

it('keeps the sections from rendering again when a section is toggled', async () => {
  await renderWordAndWait(word)
  const cuneiformLookups = jest.spyOn(sumerianRendering, 'getSpellingCuneiform')
  const toggle = screen.getByRole('button', { name: 'ePSD2' })
  fireEvent.click(toggle)
  fireEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(cuneiformLookups).not.toHaveBeenCalled()
  cuneiformLookups.mockRestore()
})
