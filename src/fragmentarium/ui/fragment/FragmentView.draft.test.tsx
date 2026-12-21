import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { AuthenticationContext } from 'auth/Auth'
import Auth0AuthenticationService from 'auth/Auth0AuthenticationService'
import { createMockAuth0Client } from 'auth/react-auth0-spa.testSupport'
import MemorySession from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import FragmentView from 'fragmentarium/ui/fragment/FragmentView'
import { mockColophonLookups } from 'fragmentarium/ui/fragment/ColophonEditor.testSupport'
import { referenceFactory } from 'test-support/bibliography-fixtures'
import { Colophon, ColophonStatus } from 'fragmentarium/domain/Colophon'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { createFragmentViewHarness } from 'fragmentarium/ui/fragment/FragmentView.testSupport'
import { DictionaryContext } from 'dictionary/ui/dictionary-context'

jest.mock('editor/Editor', () =>
  jest.requireActual('editor/Editor.testSupport'),
)

jest.mock('fragmentarium/ui/edition/TemplateForm', () =>
  jest.requireActual('fragmentarium/ui/edition/TemplateForm.testSupport'),
)

const writer = ['read:fragments', 'transliterate:fragments']

function setup() {
  const services = createFragmentViewHarness()
  mockColophonLookups(services.fragmentService)
  const fragment = fragmentFactory.build({
    number: 'K.1',
    atf: '1. ku',
    references: [referenceFactory.build({ pages: '1' })],
    colophon: new Colophon({ notesToScribalProcess: 'original note' }),
  })
  services.fragmentService.find.mockResolvedValue(fragment)
  function view(scopes: string[], sub = 'one', number = 'K.1') {
    const session = new MemorySession(scopes)
    const auth = new Auth0AuthenticationService(createMockAuth0Client(), '/', {
      user: { sub },
      session,
    })
    return (
      <HelmetProvider>
        <MemoryRouter>
          <AuthenticationContext.Provider value={auth}>
            <SessionContext.Provider value={session}>
              <DictionaryContext.Provider value={services.wordService}>
                <FragmentView
                  {...services}
                  number={number}
                  activeLine=""
                  tab={null}
                  folioName={null}
                  folioNumber={null}
                  session={session}
                />
              </DictionaryContext.Provider>
            </SessionContext.Provider>
          </AuthenticationContext.Provider>
        </MemoryRouter>
      </HelmetProvider>
    )
  }
  const { rerender } = render(view(writer))
  return { rerender, view, find: services.fragmentService.find, fragment }
}

async function edit() {
  fireEvent.change(await screen.findByLabelText('transliteration'), {
    target: { value: '1. draft' },
  })
}

test('revalidates access before restoring unsaved fields on an unrelated grant', async () => {
  const { rerender, view, find } = setup()
  await edit()
  rerender(view([...writer, 'read:words']))
  expect(screen.queryByDisplayValue('1. draft')).not.toBeInTheDocument()
  expect(await screen.findByLabelText('transliteration')).toHaveValue(
    '1. draft',
  )
  expect(find).toHaveBeenCalledTimes(2)
})

test('drops the draft on revocation even after editing rights return', async () => {
  const { rerender, view } = setup()
  await edit()
  rerender(view(['read:fragments']))
  expect(screen.queryByDisplayValue('1. draft')).not.toBeInTheDocument()
  rerender(view(writer))
  expect(await screen.findByLabelText('transliteration')).toHaveValue('1. ku')
})

test.each([
  ['two', 'K.1'],
  ['one', 'K.2'],
])('isolates drafts for %s on %s', async (subject, number) => {
  const { rerender, view } = setup()
  await edit()
  rerender(view(writer, subject, number))
  expect(await screen.findByLabelText('transliteration')).toHaveValue('1. ku')
})

async function referencePages() {
  fireEvent.click(await screen.findByRole('tab', { name: /References/ }))
  return screen.findByLabelText('Pages')
}

async function colophonNotes() {
  fireEvent.click(await screen.findByRole('tab', { name: /Colophon/ }))
  const panel = await screen.findByRole('tabpanel', { name: /Colophon/ })
  return within(panel).getByRole('textbox')
}

async function editMetadata() {
  fireEvent.change(await referencePages(), { target: { value: '12-14' } })
  fireEvent.change(await colophonNotes(), { target: { value: 'draft note' } })
}

test('restores reference and colophon edits alongside refreshed untouched fields', async () => {
  const { rerender, view, find, fragment } = setup()
  await editMetadata()
  find.mockResolvedValue(
    fragmentFactory.build({
      number: 'K.1',
      atf: '1. ku',
      references: fragment.references,
      colophon: new Colophon({
        colophonStatus: ColophonStatus.OnlyColophon,
        notesToScribalProcess: 'original note',
      }),
    }),
  )
  rerender(view([...writer, 'read:words']))
  expect(screen.queryByDisplayValue('draft note')).not.toBeInTheDocument()
  expect(await referencePages()).toHaveValue('12-14')
  expect(await colophonNotes()).toHaveValue('draft note')
  const panel = screen.getByRole('tabpanel', { name: /Colophon/ })
  expect(within(panel).getByText('Only Colophon')).toBeInTheDocument()
})

test('drops reference and colophon drafts after writer access is revoked', async () => {
  const { rerender, view } = setup()
  await editMetadata()
  rerender(view(['read:fragments']))
  await screen.findByRole('tab', { name: /Display/ })
  rerender(view(writer))
  expect(await referencePages()).toHaveValue('1')
  expect(await colophonNotes()).toHaveValue('original note')
})
