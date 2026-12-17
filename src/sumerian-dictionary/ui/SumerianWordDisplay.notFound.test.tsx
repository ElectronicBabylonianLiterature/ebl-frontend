import { screen } from '@testing-library/react'
import { ApiError } from 'http/ApiClient'
import {
  renderWord,
  sumerianDictionaryService,
} from 'sumerian-dictionary/ui/SumerianWordDisplay.testSupport'
import { sumerianWordFactory } from 'test-support/sumerian-dictionary-fixtures'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')
jest.mock('markup/application/MarkupService')

beforeEach(() => jest.clearAllMocks())

it('shows a not-found page with a way back to search', async () => {
  const word = sumerianWordFactory.build({ id: 'all' })
  sumerianDictionaryService.find.mockRejectedValueOnce(
    new ApiError('No Sumerian dictionary entry has the id "all".', {}, 404),
  )
  renderWord(word)
  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Entry not found',
    }),
  ).toBeInTheDocument()
  expect(screen.getByText('all').tagName).toEqual('CODE')
  expect(
    screen.getByRole('link', { name: 'Search the Sumerian Dictionary' }),
  ).toHaveAttribute('href', '/tools/sumerian-dictionary')
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('keeps the error alert for other API errors', async () => {
  const word = sumerianWordFactory.build({ id: 'lugal' })
  sumerianDictionaryService.find.mockRejectedValueOnce(
    new ApiError('Service unavailable', {}, 503),
  )
  renderWord(word)
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Service unavailable',
  )
})
