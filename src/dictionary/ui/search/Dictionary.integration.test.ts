import FakeApi from 'test-support/FakeApi'
import AppDriver from 'test-support/AppDriver'
import {
  kingSummary,
  nominalPatterns,
  searchResult,
} from 'test-support/word-search-fixtures'

const query = {
  word: 'lem[ma?]',
  meaning: 'some meaning',
  root: 'lmm',
  vowelClass: ['a/a'],
}
const result = searchResult([kingSummary])

let fakeApi: FakeApi
let appDriver: AppDriver

afterEach(() => {
  fakeApi.verifyExpectations()
})

beforeEach(async () => {
  fakeApi = new FakeApi().allowNominalPatterns(nominalPatterns)
  appDriver = new AppDriver(fakeApi.client)
    .withSession()
    .withPath(`/dictionary`)
    .render()
  await appDriver.waitForRouteLoadingToDisappear()
  await appDriver.waitForText('Akkadian Dictionary')
  await appDriver.waitForText(/^pars/)
})

test('renders dictionary search page', () => {
  expect(appDriver.getView().container).toMatchSnapshot()
  expect(
    appDriver
      .getView()
      .getAllByRole('heading', { name: 'Akkadian Dictionary' }),
  ).not.toHaveLength(0)
})

test.each([
  ['Word', 'word'],
  ['Meaning', 'meaning'],
  ['Root', 'root'],
])('%s', async (label, attribute) => {
  fakeApi.expectSearchWords({ [attribute]: query[attribute] }, result)
  appDriver.changeValueByLabel(label, query[attribute])
  appDriver.click('Query', 0)
  await appDriver.waitForText('šarru')
  expect(appDriver.getView().container).toMatchSnapshot()
  expect(appDriver.getView().getByText('šarru')).toBeVisible()
})

test('Vowel class', async () => {
  fakeApi.expectSearchWords({ vowelClass: query.vowelClass }, result)
  appDriver.clickByRole('checkbox', /a\/a/)
  appDriver.click('Query', 0)
  await appDriver.waitForText('šarru')
  expect(appDriver.getView().container).toMatchSnapshot()
  expect(appDriver.getView().getByText('šarru')).toBeVisible()
})
