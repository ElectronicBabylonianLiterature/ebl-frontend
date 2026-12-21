import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { AuthenticationContext } from 'auth/Auth'
import Auth0AuthenticationService from 'auth/Auth0AuthenticationService'
import { createMockAuth0Client } from 'auth/react-auth0-spa.testSupport'
import MemorySession from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import FragmentView from 'fragmentarium/ui/fragment/FragmentView'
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
  const fragment = fragmentFactory.build({ number: 'K.1', atf: '1. ku' })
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
  return { rerender, view, find: services.fragmentService.find }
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
