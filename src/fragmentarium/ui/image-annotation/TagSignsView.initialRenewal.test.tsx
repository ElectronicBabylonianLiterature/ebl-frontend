import React from 'react'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthenticationContext } from 'auth/Auth'
import MemorySession, { renewingSession, Session } from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import TagSignsView from 'fragmentarium/ui/image-annotation/TagSignsView'
import {
  driverAuthentication,
  getServices,
} from 'test-support/appDriverHelpers'

jest.mock(
  'fragmentarium/ui/image-annotation/Annotator',
  () =>
    function MockAnnotator(): JSX.Element {
      return <input aria-label="Sign annotation" />
    },
)

const denial = /Please log in with annotation permission/

function openDuringRenewal(): (session: Session) => void {
  let session: Session = renewingSession
  const authentication = driverAuthentication(() => session)
  const { signService, fragmentService } = getServices()
  const view = (): JSX.Element => (
    <MemoryRouter>
      <AuthenticationContext.Provider value={authentication}>
        <SessionContext.Provider value={session}>
          <TagSignsView
            number="K.1"
            signService={signService}
            fragmentService={fragmentService}
          />
        </SessionContext.Provider>
      </AuthenticationContext.Provider>
    </MemoryRouter>
  )
  const { rerender } = render(view())
  const main = within(screen.getByRole('main'))
  expect(main.getByText(/Waiting for access to Tag Signs/)).toBeVisible()
  expect(screen.queryByText(denial)).not.toBeInTheDocument()
  expect(
    screen.queryByText(/Loading sign annotation tools/),
  ).not.toBeInTheDocument()
  expect(screen.queryByLabelText('Sign annotation')).not.toBeInTheDocument()
  return (resolved: Session): void => {
    session = resolved
    rerender(view())
  }
}

test('opens Tag Signs after renewal verifies both permissions', async () => {
  const resolveSession = openDuringRenewal()
  resolveSession(new MemorySession(['read:fragments', 'annotate:fragments']))

  const editor = await screen.findByRole('textbox', { name: 'Sign annotation' })
  expect(editor).toBeVisible()
  expect(editor).toBeEnabled()
  expect(screen.queryByText(/Waiting for access/)).not.toBeInTheDocument()
  expect(screen.queryByText(denial)).not.toBeInTheDocument()
})

test.each(['read:fragments', 'annotate:fragments'])(
  'denies Tag Signs when renewal grants only %s',
  (permission: string): void => {
    const resolveSession = openDuringRenewal()
    resolveSession(new MemorySession([permission]))

    expect(screen.getByText(denial)).toBeVisible()
    expect(screen.queryByText(/Waiting for access/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Sign annotation')).not.toBeInTheDocument()
  },
)
