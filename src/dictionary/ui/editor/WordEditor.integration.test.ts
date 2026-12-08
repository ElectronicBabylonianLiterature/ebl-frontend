import FakeApi from 'test-support/FakeApi'
import AppDriver from 'test-support/AppDriver'
import { wordDto } from 'test-support/test-word'
import { submitForm } from 'test-support/utils'

const word = wordDto

let fakeApi: FakeApi
let appDriver: AppDriver

afterEach(() => {
  fakeApi.verifyExpectations()
})

beforeEach(async () => {
  fakeApi = new FakeApi().expectWord(word)
  appDriver = new AppDriver(fakeApi.client)
    .withSession()
    .withPath(`/dictionary/${encodeURIComponent(word._id)}/edit`)
    .render()
  await appDriver.waitForText('Save')
})

test('renders editor', () => {
  expect(appDriver.getView().container).toMatchSnapshot()
  expect(appDriver.getView().getByLabelText('Legacy Lemma')).toBeVisible()
})

test('Edit', async () => {
  const newLegacyLemma = 'new lemma'
  fakeApi.expectUpdateWord({ ...word, legacyLemma: newLegacyLemma })
  appDriver.changeValueByLabel('Legacy Lemma', newLegacyLemma)
  await submitForm(appDriver.getView().container)
  await appDriver.waitForTextToDisappear('Saving...')
  expect(appDriver.getView().container).toMatchSnapshot()
  expect(appDriver.getView().getByLabelText('Legacy Lemma')).toHaveValue(
    newLegacyLemma,
  )
})


test('saves consecutive edits using the server-issued spelling revision', async () => {
  const submitted = { ...word, legacyLemma: 'First correction' }
  const saved = { ...submitted, spellingRevision: 1 }
  fakeApi.expectUpdateWord(submitted, saved)
  appDriver.changeValueByLabel('Legacy Lemma', submitted.legacyLemma)
  await submitForm(appDriver.getView().container)
  await appDriver.waitForTextToDisappear('Saving...')

  const second = { ...saved, legacyLemma: 'Second correction' }
  fakeApi.expectUpdateWord(second, { ...second, spellingRevision: 2 })
  appDriver.changeValueByLabel('Legacy Lemma', second.legacyLemma)
  await submitForm(appDriver.getView().container)
  await appDriver.waitForTextToDisappear('Saving...')
  expect(appDriver.getView().getByLabelText('Legacy Lemma')).toHaveValue(
    second.legacyLemma,
  )
})
