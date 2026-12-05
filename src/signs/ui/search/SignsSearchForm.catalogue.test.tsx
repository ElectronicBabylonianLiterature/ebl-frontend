import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { signSearchCatalogues } from 'signs/ui/search/signSearchCatalogues'
import {
  catalogueButton,
  catalogueNumber,
  catalogueSelect,
  renderSignsSearchForm,
} from 'signs/ui/search/signsSearchForm.testSupport'

const mockNavigate = jest.fn()
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}))

beforeEach(() => mockNavigate.mockClear())

it('Queries a sign list by name and number', async () => {
  renderSignsSearchForm()
  await userEvent.selectOptions(catalogueSelect(), 'MZL')
  await userEvent.type(catalogueNumber(), '123')
  await userEvent.click(catalogueButton())

  expect(mockNavigate).toHaveBeenCalledWith('?listsName=MZL&listsNumber=123')
})

it('Converts apostrophes in MesZL numbers to Borger’s prime', async () => {
  renderSignsSearchForm()
  await userEvent.selectOptions(catalogueSelect(), 'MZL')
  await userEvent.type(catalogueNumber(), "527'")
  await userEvent.click(catalogueButton())

  expect(mockNavigate).toHaveBeenCalledWith(
    '?listsName=MZL&listsNumber=527%E2%80%B2',
  )
})

it('Leaves the numbers of other sign lists unchanged', async () => {
  renderSignsSearchForm()
  await userEvent.selectOptions(catalogueSelect(), 'SLLHA')
  await userEvent.type(catalogueNumber(), "125'")
  await userEvent.click(catalogueButton())

  expect(mockNavigate).toHaveBeenCalledWith(
    '?listsName=SLLHA&listsNumber=125%27',
  )
})

it.each([
  ['LAK', ' 036 ', '?listsName=LAK&listsNumber=036'],
  ['ABZ', "367'", '?listsName=ABZ&listsNumber=367%E2%80%B2'],
])('Queries %s numbers like MesZL numbers', async (list, number, expected) => {
  renderSignsSearchForm()
  await userEvent.selectOptions(catalogueSelect(), list)
  await userEvent.type(catalogueNumber(), number)
  await userEvent.click(catalogueButton())

  expect(mockNavigate).toHaveBeenCalledWith(expected)
})

it('Offers the catalogues of the help, in the same order', () => {
  renderSignsSearchForm()
  const options = within(catalogueSelect())
    .getAllByRole('option')
    .filter((option) => option.getAttribute('value') !== '')
  expect(options.map((option) => option.textContent)).toEqual(
    signSearchCatalogues.map(({ label }) => label),
  )
  expect(options.map((option) => option.getAttribute('value'))).toEqual([
    'MZL',
    'SLLHA',
    'ABZ',
    'OBZL',
    'KWU',
    'LAK',
    'HZL',
  ])
})

it('Queries the catalogue on Enter in the number field', async () => {
  renderSignsSearchForm({ value: 'ba' }, 'ba')
  await userEvent.selectOptions(catalogueSelect(), 'MZL')
  await userEvent.type(catalogueNumber(), '579{Enter}')

  expect(mockNavigate).toHaveBeenCalledTimes(1)
  expect(mockNavigate).toHaveBeenCalledWith('?listsName=MZL&listsNumber=579')
})

it('Labels the catalogue fields and makes the help reachable', () => {
  renderSignsSearchForm()
  expect(catalogueSelect()).toHaveClass('form-select')
  expect(catalogueNumber()).toBeVisible()
  expect(
    screen.getByRole('button', { name: 'Catalogue abbreviations' }),
  ).not.toHaveAttribute('tabindex', '-1')
})

it('Does not query a sign list without a number', async () => {
  renderSignsSearchForm()
  await userEvent.selectOptions(catalogueSelect(), 'MZL')
  await userEvent.click(catalogueButton())

  expect(mockNavigate).not.toHaveBeenCalled()
})
