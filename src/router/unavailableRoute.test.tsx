import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Route, Switch } from 'router/compat'
import CorpusRoutes from 'router/corpusRoutes'
import FullPageRoutes from 'router/FullPageRoutes'
import { getServices } from 'test-support/AppDriver'

jest.mock('corpus/ui/edit-lite/ChapterEditLiteView', () => {
  throw new Error('Failed to fetch chapter editor')
})

jest.mock('fragmentarium/ui/fragment/SimpleFragmentView', () => {
  throw new Error('Failed to fetch fragment viewer')
})

test.each([
  ['/corpus/L/1/2/SB/I/edit?line=4#editor', 'chapter editor'],
  ['/library/K.1/html?view=full#4', 'fragment'],
])(
  'a failed import at %s keeps reload and navigation available',
  async (path, section) => {
    const user = userEvent.setup()
    const services = getServices()
    render(
      <MemoryRouter initialEntries={[path]}>
        <Switch>
          {FullPageRoutes(services)}
          {CorpusRoutes({ ...services, sitemap: false })}
          <Route path="/" render={() => <h1>Welcome</h1>} />
        </Switch>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      `Could not load the ${section}.`,
    )
    expect(
      screen.getByRole('link', { name: 'Reload this page' }),
    ).toHaveAttribute('href', path)
    await user.click(screen.getByRole('link', { name: 'go to the homepage' }))
    expect(screen.getByRole('heading', { name: 'Welcome' })).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  },
)
