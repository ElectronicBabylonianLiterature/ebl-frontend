import React from 'react'
import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from 'App'
import { AuthenticationContext } from 'auth/Auth'
import Auth0AuthenticationService from 'auth/Auth0AuthenticationService'
import {
  createMockAuth0Client,
  unsignedAccessToken,
} from 'auth/react-auth0-spa.testSupport'
import { getServices } from 'test-support/appDriverHelpers'
import Services from 'router/Services'

jest.mock(
  'router/router',
  () =>
    function ProjectRoute(services: Services) {
      const ProjectSearch = jest.requireActual(
        'research-projects/subpages/ResearchProjectSearch',
      ).default
      const { ResearchProjects } = jest.requireActual(
        'research-projects/researchProject',
      )
      return (
        <ProjectSearch
          {...services}
          project={ResearchProjects.CAIC}
          fragmentQuery={{ project: 'CAIC', transliteration: 'ma' }}
          pagination={{ pageIndex: 0, pageSize: 50 }}
        />
      )
    },
)
jest.mock(
  'research-projects/subpages/PageContent',
  () =>
    function Layout({ children }: React.PropsWithChildren) {
      return <>{children}</>
    },
)
jest.mock('fragmentarium/ui/SearchForm', () => ({
  __esModule: true,
  default: () => null,
  isValidNumber: () => true,
}))

it.each(['permission change', 'logout'])(
  'replaces the mounted project results after %s',
  async (transition) => {
    const client = createMockAuth0Client()
    const auth = new Auth0AuthenticationService(client, '/', {
      user: { sub: 'researcher' },
    })
    client.getTokenSilently.mockResolvedValueOnce(
      unsignedAccessToken({
        sub: 'researcher',
        permissions: ['read:fragments', 'read:CAIC-fragments'],
      }),
    )
    await auth.getAccessToken()
    const services = getServices()
    const query = jest
      .spyOn(services.fragmentService, 'query')
      .mockResolvedValueOnce({ items: [], matchCountTotal: 7 })
      .mockResolvedValue({ items: [], matchCountTotal: 2 })
    render(
      <MemoryRouter
        initialEntries={['/projects/CAIC/search?transliteration=ma']}
      >
        <AuthenticationContext.Provider value={auth}>
          <App {...services} />
        </AuthenticationContext.Provider>
      </MemoryRouter>,
    )
    expect(await screen.findByText(/Found 7 matching lines/)).toBeVisible()
    await act(async () => {
      if (transition === 'logout') await auth.logout()
      else {
        client.getTokenSilently.mockResolvedValueOnce(
          unsignedAccessToken({
            sub: 'researcher',
            permissions: ['read:fragments'],
          }),
        )
        await auth.getAccessToken()
      }
    })
    expect(await screen.findByText(/Found 2 matching lines/)).toBeVisible()
    expect(screen.queryByText(/Found 7 matching lines/)).not.toBeInTheDocument()
    expect(query).toHaveBeenCalledTimes(2)
  },
)
