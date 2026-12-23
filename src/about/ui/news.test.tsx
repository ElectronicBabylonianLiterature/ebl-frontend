import React from 'react'
import { act, render, screen } from '@testing-library/react'
import AboutNews from 'about/ui/news'
import { newsletters } from 'about/ui/newsletters'
import { MemoryRouter } from 'react-router-dom'
import { fireEvent } from '@testing-library/react'
import { deferred } from 'test-support/concurrencyLimiterHelpers'

afterEach(() => {
  jest.restoreAllMocks()
})

test('renders AboutNews component with default newsletter', async () => {
  render(
    <MemoryRouter>
      <AboutNews />
    </MemoryRouter>,
  )
  expect(
    screen.getByText(new RegExp(`Newsletter #${newsletters[0].number}`)),
  ).toBeInTheDocument()
  expect(
    await screen.findByRole('heading', { name: 'eBL Newsletter 23', level: 2 }),
  ).toBeVisible()
  expect(screen.getByText('December 17, 2026')).toBeVisible()
})

test('renders AboutNews component with complete menu', async () => {
  render(
    <MemoryRouter>
      <AboutNews />
    </MemoryRouter>,
  )
  newsletters.forEach((newsletter) => {
    expect(
      screen.getByText(new RegExp(`^#\\s*${newsletter.number}$`)),
    ).toBeInTheDocument()
  })
  expect(await screen.findByText('eBL Newsletter 23')).toBeVisible()
})

test('updates active newsletter on link click', async () => {
  render(
    <MemoryRouter>
      <AboutNews />
    </MemoryRouter>,
  )
  const secondNewsletterLink = screen.getByText(
    new RegExp(`^#\\s*${newsletters[1].number}$`),
  )
  fireEvent.click(secondNewsletterLink)
  expect(
    screen.getByText(new RegExp(`Newsletter #${newsletters[1].number}`)),
  ).toBeInTheDocument()
  expect(await screen.findByText('eBL Newsletter 22')).toBeVisible()
})

test('does not render level-one headings from newsletter markdown', async () => {
  render(
    <MemoryRouter>
      <AboutNews />
    </MemoryRouter>,
  )

  expect(await screen.findByText('eBL Newsletter 23')).toBeVisible()
  expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
})

test('loads only the requested issue and ignores a late response after navigation', async () => {
  const pending = deferred<{ default: string }>()
  const latest = jest.spyOn(newsletters[0], 'load')
  const previous = jest
    .spyOn(newsletters[1], 'load')
    .mockReturnValueOnce(pending.promise)
  render(
    <MemoryRouter initialEntries={['/about/news/22']}>
      <AboutNews />
    </MemoryRouter>,
  )
  expect(previous).toHaveBeenCalledTimes(1)
  expect(latest).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('#1'))
  expect(await screen.findByText('eBL Newsletter 1')).toBeVisible()
  await act(async () => pending.resolve({ default: 'Late issue' }))
  expect(screen.queryByText('Late issue')).not.toBeInTheDocument()
  expect(screen.getByText('eBL Newsletter 1')).toBeVisible()
})

test('keeps archive navigation available and retries the failed issue', async () => {
  const load = jest
    .spyOn(newsletters[0], 'load')
    .mockRejectedValueOnce(new Error('Offline'))
  render(
    <MemoryRouter>
      <AboutNews />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Could not load Newsletter #23.',
  )
  expect(screen.getByText('#1')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByText('eBL Newsletter 23')).toBeVisible()
  expect(load).toHaveBeenCalledTimes(2)
})
