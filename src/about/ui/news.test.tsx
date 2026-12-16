import React from 'react'
import { render, screen } from '@testing-library/react'
import AboutNews from 'about/ui/news'
import { newsletters } from 'about/ui/newsletters'
import { MemoryRouter } from 'react-router-dom'
import { fireEvent } from '@testing-library/react'

test('renders AboutNews component with default newsletter', () => {
  render(
    <MemoryRouter>
      <AboutNews />
    </MemoryRouter>,
  )
  expect(
    screen.getByText(new RegExp(`Newsletter #${newsletters[0].number}`)),
  ).toBeInTheDocument()
})

test('renders AboutNews component with complete menu', () => {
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
})

test('updates active newsletter on link click', () => {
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
})

test('does not render level-one headings from newsletter markdown', () => {
  render(
    <MemoryRouter>
      <AboutNews />
    </MemoryRouter>,
  )

  expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
})
