import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { Switch } from 'router/compat'
import { getEntityRoutes } from 'router/toolsRoutes.entities'

jest.mock('sumerian-dictionary/ui/SumerianWordDisplay', () => ({
  __esModule: true,
  default: ({ id }: { id: string }): JSX.Element => (
    <div data-testid="sumerian-word-id">{id}</div>
  ),
}))

type EntityRouteServices = Omit<
  Parameters<typeof getEntityRoutes>[0],
  'sitemap'
>

function renderEntityRoute(path: string): void {
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[path]}>
        <Switch>
          {getEntityRoutes({
            sitemap: false,
            ...({} as EntityRouteServices),
          })}
        </Switch>
      </MemoryRouter>
    </HelmetProvider>,
  )
}

describe('Sumerian dictionary entry route', () => {
  it.each([
    ['/tools/sumerian-dictionary/sux-004613', 'sux-004613'],
    ['/tools/sumerian-dictionary/%7Bma%E2%82%82%7Dmaru', '{ma₂}maru'],
    ['/tools/sumerian-dictionary/%E0%A4%A', '%E0%A4%A'],
  ])('opens %s with the id %s', async (path, id) => {
    renderEntityRoute(path)
    expect(await screen.findByTestId('sumerian-word-id')).toHaveTextContent(id)
  })
})
