import React from 'react'
import { render, screen } from '@testing-library/react'
import WordAttestation from 'dictionary/ui/display/WordAttestation'

test('shows periods and places with their sources', () => {
  render(
    <WordAttestation
      attestedIn={{
        periods: [{ name: 'OB', sources: ['CDA', 'INDEX'] }],
        places: [{ name: 'Mari', sources: ['LAD'] }],
      }}
    />,
  )

  expect(screen.getByText('Attested in:')).toBeInTheDocument()
  expect(
    screen
      .getAllByRole('listitem')
      .map((item) => [item.textContent, item.title]),
  ).toEqual([
    [
      'OB',
      'Old Babylonian, according to: A Concise Dictionary of Akkadian; Akkadian Lexicographical Index',
    ],
    ['Mari', 'Mari, according to: Leipzig Akkadian Dictionary'],
  ])
})

test.each([undefined, { periods: [], places: [] }])(
  'shows nothing for %p',
  (attestedIn) => {
    const { container } = render(<WordAttestation attestedIn={attestedIn} />)

    expect(container).toBeEmptyDOMElement()
  },
)
