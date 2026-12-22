import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HelmetProvider } from 'react-helmet-async'
import { MemoryRouter } from 'react-router-dom'
import Header from 'Header'
import MemorySession from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import { Route, Switch } from 'router/compat'
import ToolsRoutes from 'router/toolsRoutes'
import { breadcrumbs, getServices } from 'test-support/appDriverHelpers'

jest.mock('bibliography/ui/BibliographyEntryForm', () => {
  throw new Error('Failed to fetch bibliography form')
})

test('form import failure preserves navigation', async (): Promise<void> => {
  const user = userEvent.setup()
  const path = '/tools/references/new-reference?mode=quick#create'
  const session = new MemorySession(['write:bibliography'])
  render(
    <MemoryRouter initialEntries={[path]}>
      <HelmetProvider>
        <SessionContext.Provider value={session}>
          <Header />
          <Switch>
            {ToolsRoutes({ ...getServices(), sitemap: false })}
            <Route path="/" render={(): JSX.Element => <h1>Welcome</h1>} />
          </Switch>
        </SessionContext.Provider>
      </HelmetProvider>
    </MemoryRouter>,
  )

  const home = screen.getByRole('link', {
    name: 'electronic Babylonian Library (eBL)',
  })
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Could not load the bibliography form.',
  )
  expect(screen.getByRole('main')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Create' })).toBeVisible()
  breadcrumbs.expectCrumb('Bibliography', '/tools/references')
  expect(
    screen.getByRole('link', { name: 'Reload this page' }),
  ).toHaveAttribute('href', path)

  expect(home).toBeVisible()
  await user.click(home)
  expect(screen.getByRole('heading', { name: 'Welcome' })).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
