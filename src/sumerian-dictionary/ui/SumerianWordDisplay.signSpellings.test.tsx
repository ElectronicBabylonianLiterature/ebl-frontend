import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'
import {
  region,
  renderWordAndWait,
} from 'sumerian-dictionary/ui/SumerianWordDisplay.testSupport'
import {
  renderingFactory,
  signPositionFactory,
  sumerianWordFactory,
} from 'test-support/sumerian-dictionary-fixtures'
import { Rendering } from 'sumerian-dictionary/domain/SumerianWordParts'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')
jest.mock('markup/application/MarkupService')

beforeEach(() => {
  jest.clearAllMocks()
  installMockIntersectionObserver()
})

const epsd2 = { oid: 'o0031537', headword: 'kalag[strong]V/i', builds: [] }

async function signsSectionOf(
  renderings: readonly Rendering[],
): Promise<HTMLElement> {
  await renderWordAndWait(
    sumerianWordFactory.build({
      citationForm: 'kala-g',
      renderings,
      sources: { attinger: null, epsd2 },
    }),
  )
  return region(/^Signs/)
}

function subsection(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement
}

it('leaves the Signs section out without signed spellings', async () => {
  await renderWordAndWait(
    sumerianWordFactory.build({
      renderings: [renderingFactory.build({ source: 'epsd2', kind: 'form' })],
    }),
  )
  expect(
    screen.queryByRole('region', { name: /^Signs/ }),
  ).not.toBeInTheDocument()
})

it('draws one table per array, a row per spelling in stored order', async () => {
  const section = await signsSectionOf([
    renderingFactory.build({
      spelling: 'kala-g',
      signs: [signPositionFactory.build({ reading: 'kala' })],
    }),
    renderingFactory.build({
      spelling: 'kal',
      kind: 'variant',
      printed: 'ka(l)',
    }),
    renderingFactory.build({
      spelling: 'kalag',
      source: 'epsd2',
      kind: 'base',
    }),
    renderingFactory.build({
      spelling: 'kal-ga',
      source: 'epsd2',
      kind: 'base',
    }),
    renderingFactory.build({
      spelling: 'kalag-ga',
      source: 'epsd2',
      kind: 'form',
    }),
  ])
  expect(
    within(section)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent),
  ).toEqual([
    'Attingercitation form',
    'Attingernon-standard spellings, in the order he prints them',
    'ePSD2bases, as ePSD2 lists them',
  ])
  expect(within(subsection('signs-key')).getAllByRole('row')).toHaveLength(2)
  expect(
    within(subsection('signs-base'))
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('cell')[0].textContent),
  ).toEqual(['kalag', 'kal-ga'])
  expect(within(subsection('signs-variant')).getByText('printed')).toHaveClass(
    'SumerianDictionary__printed',
  )
  expect(within(section).queryByText('kalag-ga')).not.toBeInTheDocument()
  expect(
    within(section).queryByText(/A spelling marked/),
  ).not.toBeInTheDocument()
  expect(
    within(section).getByText(/Each spelling of the word/),
  ).toBeInTheDocument()
})

it('counts several citation forms in the heading', async () => {
  await signsSectionOf([
    renderingFactory.build({ spelling: 'kala-g' }),
    renderingFactory.build({ spelling: 'kalag' }),
  ])
  expect(
    within(subsection('signs-key')).getByRole('heading'),
  ).toHaveTextContent('Attingercitation forms')
})

it('marks a doubtful base and explains the mark', async () => {
  const section = await signsSectionOf([
    renderingFactory.build({
      spelling: 'ak-lu',
      source: 'epsd2',
      kind: 'base',
      doubtful: true,
    }),
  ])
  const base = within(subsection('signs-base'))
  expect(base.getByText('ak-lu')).toHaveClass('SumerianDictionary__doubtful')
  expect(base.getByText('ak-lu')).toHaveTextContent('ak-lu? (doubtful)')
  await userEvent.click(base.getByRole('button', { name: 'About ak-lu' }))
  expect(base.getByRole('note', { name: 'About ak-lu' })).toHaveTextContent(
    'Doubtful: ePSD2 files this base under kalag, but a review found it cannot write the word (no sign in common, not alike in sound). (Esc closes)',
  )
  expect(within(section).getByText(/A spelling marked/)).toBeInTheDocument()
})

it('prints an ePSD2 base without its language tag and gives the tagged spelling under it', async () => {
  await signsSectionOf([
    renderingFactory.build({
      spelling: 'a₂ %sux:ĝal₂',
      source: 'epsd2',
      kind: 'base',
    }),
    renderingFactory.build({
      spelling: 'kalag',
      source: 'epsd2',
      kind: 'base',
    }),
  ])
  const base = within(subsection('signs-base'))
  expect(base.getByText('a₂ ĝal₂')).toHaveClass('SumerianDictionary__translit')
  expect(base.queryByRole('button', { name: /^About/ })).not.toBeInTheDocument()
  const [tagged, untagged] = base.getAllByRole('row').slice(1)
  expect(
    within(tagged).getByText('a₂ %sux:ĝal₂', { selector: 'code' }),
  ).toBeInTheDocument()
  expect(within(tagged).getAllByRole('cell')[0]).toHaveTextContent(
    'a₂ ĝal₂ePSD2: a₂ %sux:ĝal₂',
  )
  expect(untagged).not.toHaveTextContent('ePSD2:')
  expect(region(/^Signs/)).toHaveTextContent(
    "ePSD2's language tags, such as %sux:, are left out of its bases; the line under such a base gives ePSD2's spelling in full.",
  )
})

it('raises a gloss in the spelling', async () => {
  await signsSectionOf([
    renderingFactory.build({
      spelling: '{+zi-ku-um}zikum',
      source: 'epsd2',
      kind: 'base',
    }),
  ])
  expect(within(subsection('signs-base')).getByText('zi-ku-um')).toHaveClass(
    'SumerianDictionary__gloss-spelling',
  )
})

it('lists the sub-parts in the navigation', async () => {
  await signsSectionOf([
    renderingFactory.build({ spelling: 'kala-g' }),
    renderingFactory.build({
      spelling: 'kalag',
      source: 'epsd2',
      kind: 'base',
    }),
  ])
  const navigation = screen.getByRole('navigation', { name: 'On this page' })
  expect(
    within(navigation).getByRole('link', { name: 'Attinger citation forms' }),
  ).toHaveAttribute('href', '#signs-key')
  expect(
    within(navigation).getByRole('link', { name: 'ePSD2 bases' }),
  ).toHaveAttribute('href', '#signs-base')
})
