import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CatalogueHelpButton, {
  SignsSearchHelp,
} from 'signs/ui/search/SignsSearchHelpPopover'
import { signSearchCatalogues } from 'signs/ui/search/signSearchCatalogues'

it('lists every sign list abbreviation with its reference', () => {
  render(<SignsSearchHelp onClose={jest.fn()} />)

  expect(screen.getAllByRole('listitem')).toHaveLength(
    signSearchCatalogues.length,
  )
  expect(screen.getByText('MesZL')).toBeVisible()
  expect(screen.getByText('Mesopotamisches Zeichenlexikon')).toBeVisible()
})

async function openHelp(): Promise<HTMLElement> {
  render(<CatalogueHelpButton />)
  const trigger = screen.getByRole('button', {
    name: 'Catalogue abbreviations',
  })
  await userEvent.click(trigger)
  expect(await screen.findByRole('tooltip')).toBeVisible()
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  return trigger
}

it('closes on Escape', async () => {
  const trigger = await openHelp()
  await userEvent.keyboard('{Escape}')
  await waitFor(() =>
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
  )
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
})

it('closes with its close button and returns the focus', async () => {
  const trigger = await openHelp()
  await userEvent.click(screen.getByRole('button', { name: 'Close' }))
  await waitFor(() =>
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
  )
  expect(trigger).toHaveFocus()
})

it('closes on a click outside', async () => {
  await openHelp()
  await userEvent.click(document.body)
  await waitFor(() =>
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
  )
})
