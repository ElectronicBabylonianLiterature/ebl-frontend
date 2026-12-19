import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import GagPatternLabel from 'dictionary/ui/display/GagPatternLabel'

function patternLabel(): HTMLElement {
  return screen.getByText(
    (_content, element) =>
      element?.classList.contains('word-entry__gag') ?? false,
  )
}

test('a pattern from the GAG table explains itself in a tooltip', async () => {
  render(<GagPatternLabel derivedPattern={{ pattern: 'pars' }} id="label" />)

  expect(patternLabel()).toHaveAttribute('tabindex', '0')
  expect(patternLabel()).toHaveAttribute('aria-describedby', 'label')
  await userEvent.hover(patternLabel())

  expect(await screen.findByRole('tooltip')).toHaveTextContent(
    'GAG § 55 b, no. 1 a',
  )
})

test('a pattern outside the GAG table has no empty tooltip', async () => {
  render(
    <GagPatternLabel derivedPattern={{ pattern: 'maprastum' }} id="label" />,
  )

  expect(patternLabel()).toHaveTextContent('Pattern: maprastum')
  expect(patternLabel()).not.toHaveAttribute('tabindex')
  expect(patternLabel()).not.toHaveAttribute('aria-describedby')
  await userEvent.hover(patternLabel())

  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})

test('an uncertain label has a question mark and says so', async () => {
  render(
    <GagPatternLabel
      derivedPattern={{ pattern: 'pars', checked: true, uncertain: true }}
      id="label"
    />,
  )

  expect(patternLabel()).toHaveTextContent('Pattern: pars?')
  await userEvent.hover(patternLabel())

  expect(await screen.findByRole('tooltip')).toHaveTextContent(
    'Uncertain label.',
  )
})
