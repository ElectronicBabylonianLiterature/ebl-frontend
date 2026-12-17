import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'
import {
  region,
  renderWordAndWait,
} from 'sumerian-dictionary/ui/SumerianWordDisplay.testSupport'
import {
  renderingFactory,
  signCandidateFactory,
  signPositionFactory,
  sumerianWordFactory,
} from 'test-support/sumerian-dictionary-fixtures'
import { SignPosition } from 'sumerian-dictionary/domain/SumerianWordParts'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')
jest.mock('markup/application/MarkupService')

beforeEach(() => {
  jest.clearAllMocks()
  installMockIntersectionObserver()
})

const knownWrong = signPositionFactory.build({
  reading: 'ka',
  candidates: [
    signCandidateFactory.build({ name: 'KA', knownWrongCharacter: true }),
  ],
})

const plain = signPositionFactory.build({
  reading: 'lugal',
  candidates: [signCandidateFactory.build({ name: 'LUGAL' })],
})

const numbered = signPositionFactory.build({
  reading: 'zikum',
  candidates: [
    signCandidateFactory.build({
      name: 'ZIKUM',
      utf8: '',
      listNumber: { list: 'MZL', number: '757' },
    }),
  ],
})

const unread = signPositionFactory.build({
  kind: 'unread',
  reading: 'x',
  candidates: [],
})

async function signsOf(signs: readonly SignPosition[]): Promise<HTMLElement> {
  await renderWordAndWait(
    sumerianWordFactory.build({
      renderings: [renderingFactory.build({ spelling: 'lugal', signs })],
    }),
  )
  return region(/^Signs/)
}

it('puts a key above the first Signs table', async () => {
  const section = await signsOf([plain])
  const key = within(section).getByRole('list', { name: 'Key to the signs' })
  expect(key).toHaveTextContent(
    'x dashed: no sign on the tablet, or one only some witnesses write',
  )
  expect(key).toHaveTextContent('me faint: a sound Attinger brackets')
  expect(key).toHaveTextContent('gloss pronunciation gloss')
  expect(key).toHaveTextContent('known-wrong character')
  expect(key.compareDocumentPosition(within(section).getByRole('table'))).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  )
})

it('gives no explanation button to a sign with nothing to explain', async () => {
  const section = await signsOf([plain])
  expect(
    within(section).queryByRole('button', { name: /^About/ }),
  ).not.toBeInTheDocument()
})

it('opens and closes the explanation of a sign below its sequence', async () => {
  const section = await signsOf([knownWrong])
  const button = within(section).getByRole('button', { name: 'About KA' })
  expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(button).not.toHaveAttribute('aria-controls')
  await userEvent.click(button)
  const note = within(section).getByRole('note', { name: 'About KA' })
  const announcing = within(section)
    .getAllByRole('status')
    .filter((status) => within(status).queryByRole('note') !== null)
  expect(announcing).toHaveLength(1)
  expect(note).toHaveTextContent(
    'KA in the eBL sign list; eBL stores this character; it is known to be wrong. (Esc closes)',
  )
  expect(button).toHaveAttribute('aria-expanded', 'true')
  expect(button).toHaveAttribute('aria-controls', note.id)
  await userEvent.click(button)
  expect(within(section).queryByRole('note')).not.toBeInTheDocument()
})

it('keeps one explanation open per sequence', async () => {
  const section = await signsOf([knownWrong, numbered])
  await userEvent.click(
    within(section).getByRole('button', { name: 'About KA' }),
  )
  await userEvent.click(
    within(section).getByRole('button', { name: 'About ZIKUM' }),
  )
  expect(within(section).getAllByRole('note')).toHaveLength(1)
  expect(within(section).getByRole('note')).toHaveTextContent(
    'ZIKUM in the eBL sign list; eBL gives this sign no character; its number in Borger, Mesopotamisches Zeichenlexikon.',
  )
  expect(
    within(section).getByRole('button', { name: 'About KA' }),
  ).toHaveAttribute('aria-expanded', 'false')
})

it('explains a position that is not a sign', async () => {
  const section = await signsOf([unread])
  await userEvent.click(
    within(section).getByRole('button', { name: 'About x (unread)' }),
  )
  expect(within(section).getByRole('note')).toHaveTextContent(
    'A sign the spelling leaves unread.',
  )
})

it('closes the explanation with Escape and returns focus to its button', async () => {
  const section = await signsOf([knownWrong])
  const button = within(section).getByRole('button', { name: 'About KA' })
  button.focus()
  await userEvent.keyboard('{Escape}')
  await userEvent.click(button)
  await userEvent.tab({ shift: true })
  expect(within(section).getByRole('link', { name: /KA/ })).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('note')).not.toBeInTheDocument()
  expect(button).toHaveFocus()
})
