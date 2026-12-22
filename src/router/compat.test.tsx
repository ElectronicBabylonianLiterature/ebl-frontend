import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LocationDisplay from 'test-support/LocationDisplay'
import { Redirect, Route } from 'router/compat'

function renderRedirect(initialEntry: string, to: string): void {
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Redirect exact from="/signs" to={to} />
      <LocationDisplay />
    </MemoryRouter>,
  )
}

describe('Redirect', () => {
  it('preserves the current query string and hash', async () => {
    renderRedirect('/signs?listsName=MZL&listsNumber=1#result', '/tools/signs')

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/tools/signs?listsName=MZL&listsNumber=1#result',
      )
    })
  })

  it('keeps target query string and hash when they are explicit', async () => {
    renderRedirect(
      '/signs?listsName=MZL&listsNumber=1#result',
      '/tools/signs?value=ba#search',
    )

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/tools/signs?value=ba#search',
      )
    })
  })
})

describe('Route', () => {
  function renderAt(path: string, route: JSX.Element): void {
    render(<MemoryRouter initialEntries={[path]}>{route}</MemoryRouter>)
  }

  it('renders its children on every location when it has no path', () => {
    renderAt('/anywhere', <Route>always</Route>)
    expect(screen.getByText('always')).toBeInTheDocument()
  })

  it('gives a component the match of its path', () => {
    function Entry({ match }: { match: { params: { id?: string } } }) {
      return <>entry {match.params.id}</>
    }
    renderAt('/entries/42', <Route path="/entries/:id" component={Entry} />)
    expect(screen.getByText('entry 42')).toBeInTheDocument()
  })

  it('calls children as a function with the match', () => {
    renderAt(
      '/entries/42',
      <Route path="/entries/:id">
        {({ match }): string => `child ${match.params.id} ${match.path}`}
      </Route>,
    )
    expect(screen.getByText('child 42 /entries/:id')).toBeInTheDocument()
  })

  it('renders nothing when its path does not match', () => {
    renderAt('/other', <Route path="/entries/:id">entry</Route>)
    expect(screen.queryByText('entry')).not.toBeInTheDocument()
  })
})

it('redirects from every location when it has no from', async () => {
  render(
    <MemoryRouter initialEntries={['/anywhere?q=1']}>
      <Redirect to="/target" />
      <LocationDisplay />
    </MemoryRouter>,
  )
  await waitFor(() => {
    expect(screen.getByTestId('location')).toHaveTextContent('/target?q=1')
  })
})

it('matches its from path exactly unless told otherwise', async () => {
  render(
    <MemoryRouter initialEntries={['/signs/a']}>
      <Redirect from="/signs" to="/tools/signs" />
      <LocationDisplay />
    </MemoryRouter>,
  )
  await waitFor(() => {
    expect(screen.getByTestId('location')).toHaveTextContent('/signs/a')
  })
})
