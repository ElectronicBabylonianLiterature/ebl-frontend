import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { KingDateField } from 'chronology/domain/DateParameters'
import { KingField } from 'chronology/ui/Kings/KingField'
import { findKingByOrderGlobal, type King } from 'chronology/ui/Kings/Kings'

function kingByOrder(order: number): King {
  const king = findKingByOrderGlobal(order)
  if (!king) throw new Error(`Missing king at order ${order}`)
  return king
}

function kingInput(): HTMLElement {
  return screen.getByRole('combobox', { name: 'select-king' })
}

const urNamma = kingByOrder(12)
const urNammaLabel = 'Ur-Namma (2110–2093), Third Dynasty of Ur'
const ayakurgal = kingByOrder(0.12)
const ayakurgalLabel = 'Ayakurgal, First Dynasty of Lagash'

test('shows the calendar only while a dynasty 2 king is selected', async () => {
  const user = userEvent.setup()
  const setKing = jest.fn()
  const setCalendarVisible = jest.fn()
  render(
    <KingField
      setKing={setKing}
      setIsCalenderFieldDisplayed={setCalendarVisible}
    />,
  )

  const input = kingInput()
  expect(screen.getByText('King')).toBeVisible()
  await user.tab()
  expect(input).toHaveFocus()
  await user.keyboard('Ur-Namma')
  expect(screen.getByRole('option', { name: urNammaLabel })).toBeVisible()
  await user.keyboard('{Enter}')
  expect(setKing).toHaveBeenNthCalledWith(1, urNamma)
  expect(setCalendarVisible).toHaveBeenNthCalledWith(1, true)

  await user.type(input, 'Ayakurgal')
  await user.click(screen.getByRole('option', { name: ayakurgalLabel }))
  expect(setKing).toHaveBeenNthCalledWith(2, ayakurgal)
  expect(setCalendarVisible).toHaveBeenNthCalledWith(2, false)
  expect(setCalendarVisible).toHaveBeenCalledTimes(2)
  expect(input).toHaveAttribute('aria-expanded', 'false')
})

const savedKings: [string, KingDateField][] = [
  ['ordinary', { ...urNamma }],
  ['broken', { ...urNamma, isBroken: true }],
  ['uncertain', { ...urNamma, isUncertain: true }],
  ['broken and uncertain', { ...urNamma, isBroken: true, isUncertain: true }],
  ['unmarked', { ...urNamma, isBroken: false, isUncertain: false }],
]

test.each(savedKings)(
  'displays the saved %s king without changing the date',
  (_description: string, king: KingDateField): void => {
    const setKing = jest.fn()
    render(<KingField king={king} setKing={setKing} />)

    expect(kingInput()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText(urNammaLabel)).toBeVisible()
    expect(setKing).not.toHaveBeenCalled()
  },
)

test.each([186, 213])(
  'leaves excluded king %i unselected and accepts a replacement without a calendar',
  async (order: number): Promise<void> => {
    const user = userEvent.setup()
    const setKing = jest.fn()
    render(<KingField king={kingByOrder(order)} setKing={setKing} />)

    expect(screen.getByText('King')).toBeVisible()
    await user.type(kingInput(), 'Ayakurgal')
    await user.keyboard('{Enter}')
    expect(setKing).toHaveBeenCalledWith(ayakurgal)
    expect(screen.getByText(ayakurgalLabel)).toBeVisible()
  },
)
