import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HelmetProvider } from 'react-helmet-async'
import { Link, MemoryRouter } from 'react-router-dom'
import AboutRoutes from 'router/aboutRoutes'
import { Route, Switch } from 'router/compat'
import { getServices } from 'test-support/AppDriver'

jest.mock('about/ui/about', () => {
  throw new Error('Failed to fetch About module')
})

test('a failed About import offers a page reload and keeps navigation available', async () => {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/about/news/23?source=home']}>
      <HelmetProvider>
        <Link to="/">Home</Link>
        <React.Suspense fallback="Loading">
          <Switch>
            {AboutRoutes({ ...getServices(), sitemap: false })}
            <Route path="/" render={() => <h1>Welcome</h1>} />
          </Switch>
        </React.Suspense>
      </HelmetProvider>
    </MemoryRouter>,
  )

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Could not load the About section.',
  )
  expect(
    screen.getByRole('link', { name: 'Reload this page' }),
  ).toHaveAttribute('href', '/about/news/23?source=home')
  await user.click(screen.getByRole('link', { name: 'Home' }))
  expect(screen.getByRole('heading', { name: 'Welcome' })).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
