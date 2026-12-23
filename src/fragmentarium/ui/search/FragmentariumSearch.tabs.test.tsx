import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  createFragmentariumSearchHarness,
  queryResult,
  FragmentariumSearchHarness,
} from 'fragmentarium/ui/search/FragmentariumSearch.testSupport'
import { corpusQueryItemFactory } from 'test-support/query-item-factory'

let harness: FragmentariumSearchHarness

beforeEach(() => {
  jest.clearAllMocks()
  harness = createFragmentariumSearchHarness()
  harness.fragmentService.query.mockResolvedValue(queryResult())
})

test('switching result tabs does not repeat the Library or Corpus queries', async () => {
  harness.renderSearch({ transliteration: 'kur' })

  await screen.findByText('Found 2 matching lines. Showing documents 1-1')
  expect(harness.textService.query).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('tab', { name: 'Corpus' }))
  await userEvent.click(screen.getByRole('tab', { name: 'Library' }))
  await userEvent.click(screen.getByRole('tab', { name: 'Corpus' }))

  expect(await screen.findByText('Found 0 chapters')).toBeVisible()
  expect(harness.textService.query).toHaveBeenCalledTimes(1)
  expect(harness.fragmentService.query).toHaveBeenCalledTimes(1)
})

test('loads only the latest criteria when the Corpus is first activated', async () => {
  const view = harness.renderSearch({
    transliteration: 'kur',
    lemmas: 'ina I',
    lemmaOperator: 'line',
  })

  await screen.findByText('Found 2 matching lines. Showing documents 1-1')
  view.rerender(
    harness.buildSearchElement(
      { transliteration: 'ana', lemmas: 'ina I', lemmaOperator: 'line' },
      'library',
    ),
  )
  expect(
    await screen.findByText('Found 2 matching lines. Showing documents 1-1'),
  ).toBeVisible()
  expect(harness.textService.query).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('tab', { name: 'Corpus' }))
  expect(await screen.findByText('Found 0 chapters')).toBeVisible()

  expect(harness.textService.query).toHaveBeenCalledTimes(1)
  expect(harness.textService.query).toHaveBeenLastCalledWith(
    {
      transliteration: 'ana',
      lemmas: 'ina I',
      lemmaOperator: 'line',
      limit: 51,
      offset: 0,
    },
    expect.any(AbortSignal),
  )
})

test('requeries the active Corpus on transliteration changes', async (): Promise<void> => {
  const { textService, renderSearch, buildSearchElement } = harness
  const view = renderSearch({ transliteration: 'kur' }, 'corpus')
  expect(await screen.findByText('Found 0 chapters')).toBeVisible()

  const criteria = { transliteration: 'kur', number: 'K.1' }
  view.rerender(buildSearchElement(criteria, 'corpus'))
  expect(textService.query).toHaveBeenCalledTimes(1)
  const [firstQuery, firstSignal] = textService.query.mock.calls[0]
  expect(firstQuery.transliteration).toBe('kur')
  expect(firstSignal).toBeInstanceOf(AbortSignal)

  textService.query.mockResolvedValueOnce({
    items: [corpusQueryItemFactory.build({ name: 'Updated chapter' })],
    matchCountTotal: 1,
  })
  view.rerender(
    buildSearchElement({ ...criteria, transliteration: 'ana' }, 'corpus'),
  )

  expect(await screen.findByText('Updated chapter')).toBeVisible()
  expect(textService.query).toHaveBeenCalledTimes(2)
  expect(textService.query).toHaveBeenNthCalledWith(
    2,
    { transliteration: 'ana', limit: 51, offset: 0 },
    expect.any(AbortSignal),
  )
  const secondSignal = textService.query.mock.calls[1][1]
  expect(secondSignal).not.toBe(firstSignal)
  expect(secondSignal?.aborted).toBe(false)
})

test('aborts a pending Library request on tab switch and restarts it on revisit', async () => {
  harness.fragmentService.query.mockReturnValueOnce(
    new Promise(() => undefined),
  )
  harness.renderSearch({ transliteration: 'ma' })
  const signal = harness.fragmentService.query.mock.calls[0][1]
  const libraryTab = screen.getByRole('tab', { name: 'Library' })
  libraryTab.focus()
  await userEvent.keyboard('{ArrowRight}')
  expect(await screen.findByText('Found 0 chapters')).toBeVisible()
  expect(signal?.aborted).toBe(true)
  await userEvent.keyboard('{ArrowLeft}')
  expect(
    await screen.findByText('Found 2 matching lines. Showing documents 1-1'),
  ).toBeVisible()
  expect(harness.fragmentService.query).toHaveBeenCalledTimes(2)
})
