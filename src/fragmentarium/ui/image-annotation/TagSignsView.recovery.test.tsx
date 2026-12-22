import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import MemorySession from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import { Route, Switch } from 'router/compat'
import FragmentariumRoutes from 'router/fragmentariumRoutes'
import { breadcrumbs, getServices } from 'test-support/appDriverHelpers'

jest.mock('fragmentarium/ui/image-annotation/Annotator', () => {
  throw new Error('Failed to fetch sign annotation tools')
})

test('a failed Tag Signs import preserves the direct URL and navigation', async () => {
  const user = userEvent.setup()
  const path = '/library/K.1/annotate?source=library#sign-2'
  const session = new MemorySession(['read:fragments', 'annotate:fragments'])
  render(
    <MemoryRouter initialEntries={[path]}>
      <SessionContext.Provider value={session}>
        <Switch>
          {FragmentariumRoutes({ ...getServices(), sitemap: false })}
          <Route path="/" render={() => <h1>Welcome</h1>} />
        </Switch>
      </SessionContext.Provider>
    </MemoryRouter>,
  )

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Could not load the sign annotation tools.',
  )
  expect(screen.getByRole('main')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Tag Signs' })).toBeVisible()
  breadcrumbs.expectCrumb('K.1', '/library/K.1')
  expect(
    screen.getByRole('link', { name: 'Reload this page' }),
  ).toHaveAttribute('href', path)
  await user.click(screen.getByRole('link', { name: 'go to the homepage' }))
  expect(screen.getByRole('heading', { name: 'Welcome' })).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
