import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWordSearchForm } from 'dictionary/ui/search/WordSearchForm.testSupport'

const mockNavigate = jest.fn()
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}))

const toggle = (name: string) =>
  userEvent.click(screen.getByRole('checkbox', { name }))
const queryButton = () => screen.getByRole('button', { name: 'Query' })

beforeEach(() => {
  mockNavigate.mockClear()
})

it('submits all fields', async () => {
  await renderWordSearchForm()
  await userEvent.type(screen.getByLabelText('Word'), 'szarru')
  await userEvent.type(screen.getByLabelText('Meaning'), 'some meaning')
  await userEvent.type(screen.getByLabelText('Root'), 's,rr')
  await toggle('a/a')
  await userEvent.selectOptions(
    screen.getByRole('combobox', { name: 'Nominal pattern' }),
    'pirs',
  )
  await userEvent.selectOptions(
    screen.getByRole('combobox', { name: 'Ending of the pattern' }),
    'ūt',
  )
  await toggle('Verb')
  await toggle('Oracc')
  await userEvent.click(queryButton())

  const query = new URLSearchParams(mockNavigate.mock.calls[0][0])
  expect(query.get('word')).toEqual('šarru')
  expect(query.get('meaning')).toEqual('some meaning')
  expect(query.get('root')).toEqual('ṣrr')
  expect(query.getAll('vowelClass')).toEqual(['a/a'])
  expect(query.get('pattern')).toEqual('pirs')
  expect(query.get('ending')).toEqual('ūt')
  expect(query.getAll('pos')).toEqual(['N', 'AJ', 'AV', 'OTHER'])
  expect(query.getAll('source')).toEqual([
    'CDA',
    'LAD',
    'SAD',
    'DAL',
    'AFO_REGISTER',
    'INDEX',
    'EBL',
  ])
})

it('leaves the defaults out of the address', async () => {
  await renderWordSearchForm({ meaning: 'king' })
  await userEvent.click(queryButton())
  expect(mockNavigate).toHaveBeenCalledWith('?meaning=king')
})

it('leaves out words known only from Ebla unless asked for', async () => {
  await renderWordSearchForm({ word: 'a' })
  expect(screen.getByRole('checkbox', { name: 'Ebla' })).not.toBeChecked()
  expect(screen.getByRole('checkbox', { name: 'Not stated' })).toBeChecked()
  await toggle('Ebla')
  await toggle('Not stated')
  await userEvent.click(queryButton())

  const query = new URLSearchParams(mockNavigate.mock.calls[0][0])
  expect(query.getAll('period').sort()).toEqual(
    'Ebla,LB,MA,MB,NA,NB,OA,OAkk,OB,SB,Ur III'.split(','),
  )
})

it('shows the query of the address', async () => {
  await renderWordSearchForm({
    word: 'šarru',
    vowelClass: ['a/i'],
    source: ['SAD'],
    pattern: 'purussāʾ',
  })
  expect(screen.getByLabelText('Word')).toHaveValue('šarru')
  expect(screen.getByRole('checkbox', { name: 'a/i' })).toBeChecked()
  expect(screen.getByRole('checkbox', { name: 'SAD' })).toBeChecked()
  expect(screen.getByRole('checkbox', { name: 'CDA' })).not.toBeChecked()
  expect(screen.getByRole('checkbox', { name: 'Noun' })).toBeChecked()
  expect(
    screen.getByRole('checkbox', { name: 'Proper nouns' }),
  ).not.toBeChecked()
  expect(screen.getByRole('combobox', { name: 'Nominal pattern' })).toHaveValue(
    'purussāʾ',
  )
})

it('needs something to search for', async () => {
  await renderWordSearchForm()
  expect(queryButton()).toBeDisabled()
  await toggle('a/a')
  expect(queryButton()).toBeEnabled()
  await toggle('a/a')
  expect(queryButton()).toBeDisabled()
})

it('asks for a source and a part of speech', async () => {
  await renderWordSearchForm({ word: 'šarru' })
  await toggle('All sources')
  expect(screen.getByText('Switch on at least one source.')).toBeVisible()
  expect(queryButton()).toBeDisabled()
  await toggle('LAD')
  await toggle('All')
  expect(
    screen.getByText('Switch on at least one part of speech.'),
  ).toBeVisible()
  await toggle('Proper nouns')
  expect(queryButton()).toBeEnabled()
})

it('works without the list of patterns', async () => {
  await renderWordSearchForm({}, Promise.reject(new Error('failed')))
  expect(
    screen.getByRole('option', { name: 'Any pattern' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('option', { name: 'No ending' })).toBeInTheDocument()
})

it.each([
  ['Word', /from the beginning/],
  ['Meaning', /Whole words/],
  ['Root', /verbal root/],
  ['Dictionary source', /Leipzig Akkadian Dictionary/],
])('explains %s', async (label, text) => {
  await renderWordSearchForm()
  await userEvent.hover(screen.getByRole('button', { name: `Help: ${label}` }))
  expect(await screen.findByText(text)).toBeInTheDocument()
})
