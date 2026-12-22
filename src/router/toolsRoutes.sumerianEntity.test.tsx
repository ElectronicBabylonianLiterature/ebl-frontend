import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { Switch } from 'router/compat'
import SessionContext from 'auth/SessionContext'
import MemorySession, { guestSession, Session } from 'auth/Session'
import { getEntityRoutes } from 'router/toolsRoutes.entities'
import { CachedMarkupService } from 'markup/application/MarkupService'
import type MarkupService from 'markup/application/MarkupService'

jest.mock('markup/application/MarkupService')
jest.mock('sumerian-dictionary/ui/SumerianWordDisplay', () => ({
  __esModule: true,
  default: ({
    id,
    markupService,
  }: {
    id: string
    markupService: MarkupService
  }): JSX.Element => (
    <div data-testid="sumerian-word-id">
      {id}
      {markupService === mockCachedMarkupService && ' with the cached markup'}
    </div>
  ),
}))

const mockCachedMarkupService = new (CachedMarkupService as jest.Mock<
  jest.Mocked<CachedMarkupService>
>)()

type EntityRouteServices = Omit<
  Parameters<typeof getEntityRoutes>[0],
  'sitemap'
>

function renderEntityRoute(
  path: string,
  session: Session = new MemorySession(['read:sumerian-lex']),
): void {
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[path]}>
        <SessionContext.Provider value={session}>
          <Switch>
            {getEntityRoutes({
              sitemap: false,
              ...({
                cachedMarkupService: mockCachedMarkupService,
              } as unknown as EntityRouteServices),
            })}
          </Switch>
        </SessionContext.Provider>
      </MemoryRouter>
    </HelmetProvider>,
  )
}

describe('Sumerian dictionary entry route', () => {
  it.each([
    ['/tools/sumerian-dictionary/sux-004613', 'sux-004613'],
    ['/tools/sumerian-dictionary/%7Bma%E2%82%82%7Dmaru', '{ma₂}maru'],
  ])('opens %s with the id %s', async (path, id) => {
    renderEntityRoute(path)
    expect(await screen.findByTestId('sumerian-word-id')).toHaveTextContent(
      `${id} with the cached markup`,
    )
  })

  it('answers a malformed id itself without loading the entry screen', () => {
    renderEntityRoute('/tools/sumerian-dictionary/%E0%A4%A')
    expect(
      screen.getByRole('heading', { name: 'Entry not found' }),
    ).toBeInTheDocument()
    expect(screen.getByText('%E0%A4%A')).toBeInTheDocument()
    expect(screen.queryByTestId('sumerian-word-id')).not.toBeInTheDocument()
  })

  it('does not load the entry screen for a guest', async () => {
    renderEntityRoute('/tools/sumerian-dictionary/sux-004613', guestSession)
    expect(
      screen.getByText('Please log in to browse the Sumerian Dictionary.'),
    ).toBeInTheDocument()
    expect(screen.queryByTestId('sumerian-word-id')).not.toBeInTheDocument()
  })
})
