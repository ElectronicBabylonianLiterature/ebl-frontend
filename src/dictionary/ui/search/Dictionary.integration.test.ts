import FakeApi from 'test-support/FakeApi'
import AppDriver from 'test-support/AppDriver'
import { wordDto } from 'test-support/test-word'

const query = {
  word: 'lem[ma?]',
  meaning: 'some meaning',
  root: 'lmm',
  vowelClass: ['a/a'],
  origin: ['CDA'],
}
const words = [wordDto]

let fakeApi: FakeApi
let appDriver: AppDriver

afterEach(() => {
  fakeApi.verifyExpectations()
})

beforeEach(async () => {
  fakeApi = new FakeApi()
  appDriver = new AppDriver(fakeApi.client)
    .withSession()
    .withPath(`/dictionary`)
    .render()
  await appDriver.waitForRouteLoadingToDisappear()
  await appDriver.waitForText('Akkadian Dictionary')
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
  fakeApi.expectSearchWords(
    { [attribute]: query[attribute], origin: ['CDA', 'CDA_ADDENDA'] },
    words,
  )
  appDriver.changeValueByLabel(label, query[attribute])
  appDriver.click('Query', 0)
  await appDriver.waitForText(words[0].lemma.join(' '))
  expect(appDriver.getView().container).toMatchSnapshot()
  expect(appDriver.getView().getByText(words[0].lemma.join(' '))).toBeVisible()
})

test('Vowel class', async () => {
  fakeApi.expectSearchWords(
    { vowelClass: query.vowelClass, origin: ['CDA', 'CDA_ADDENDA'] },
    words,
  )
  appDriver.clickByRole('checkbox', /a\/a/)
  appDriver.click('Query', 0)
  await appDriver.waitForText(words[0].lemma.join(' '))
  expect(appDriver.getView().container).toMatchSnapshot()
  expect(appDriver.getView().getByText(words[0].lemma.join(' '))).toBeVisible()
})
