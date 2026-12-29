import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthenticationContext } from 'auth/Auth'
import Auth0AuthenticationService from 'auth/Auth0AuthenticationService'
import MemorySession, {
  renewingSession,
  renewalFailedSession,
  Session,
} from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import SessionRecovery from 'auth/SessionRecovery'
import { createMockAuth0Client } from 'auth/react-auth0-spa.testSupport'
import { getServices } from 'test-support/appDriverHelpers'
import TagSignsView from 'fragmentarium/ui/image-annotation/TagSignsView'

jest.mock(
  'fragmentarium/ui/image-annotation/Annotator',
  () =>
    function MockAnnotator() {
      return <input aria-label="Draft" />
    },
)

test('pauses the same annotation draft but drops it on verified loss of access', async () => {
  const writer = new MemorySession(['read:fragments', 'annotate:fragments'])
  const client = createMockAuth0Client()
  const auth = new Auth0AuthenticationService(client, '/', {
    user: { sub: 'one' },
    session: writer,
  })
  const { signService, fragmentService } = getServices()
  const view = (session: Session): JSX.Element => (
    <MemoryRouter>
      <AuthenticationContext.Provider value={auth}>
        <SessionContext.Provider value={session}>
          {session === renewalFailedSession && <SessionRecovery />}
          <TagSignsView
            signService={signService}
            fragmentService={fragmentService}
            number="K.1"
          />
        </SessionContext.Provider>
      </AuthenticationContext.Provider>
    </MemoryRouter>
  )
  const { rerender } = render(view(writer))
  const input = await screen.findByLabelText('Draft')
  for (const session of [renewingSession, renewalFailedSession]) {
    rerender(view(session))
    expect(input).toBeDisabled()
    expect(input).not.toBeVisible()
  }
  expect(
    screen.getByText(/Signing in again will discard unsaved annotations/),
  ).toBeVisible()
  expect(client.loginWithRedirect).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Sign in again' }))
  expect(client.loginWithRedirect).toHaveBeenCalledTimes(1)
  rerender(view(writer))
  expect(screen.getByLabelText('Draft')).toBe(input)
  expect(input).toBeEnabled()
  rerender(view(new MemorySession(['read:fragments'])))
  expect(input).not.toBeInTheDocument()
  rerender(view(renewingSession))
  expect(screen.queryByLabelText('Draft')).not.toBeInTheDocument()
})
