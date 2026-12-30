import React, { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SwitchGroup from 'common/ui/search-form/SwitchGroup'

function Wrapper(): JSX.Element {
  const [selected, setSelected] = useState<string[]>(['a', 'b'])
  return (
    <SwitchGroup
      id="test"
      allLabel="All"
      options={[
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ]}
      extraOptions={[{ value: 'x', label: 'Extra' }]}
      selected={selected}
      onChange={setSelected}
    />
  )
}

const click = (name: string) =>
  userEvent.click(screen.getByRole('checkbox', { name }))
const checked = () =>
  ['All', 'A', 'B', 'Extra'].filter((name) =>
    screen
      .getByRole<HTMLInputElement>('checkbox', { name })
      .matches(':checked'),
  )

it('shows what "All" covers as switched on', () => {
  render(<Wrapper />)
  expect(checked()).toEqual(['All', 'A', 'B'])
})

it('switches everything covered off and on, but not the extra option', async () => {
  render(<Wrapper />)
  await click('Extra')
  await click('All')
  expect(checked()).toEqual(['Extra'])
  await click('All')
  expect(checked()).toEqual(['All', 'A', 'B', 'Extra'])
})

it('switches "All" off with one option and on with the last', async () => {
  render(<Wrapper />)
  await click('A')
  expect(checked()).toEqual(['B'])
  await click('A')
  expect(checked()).toEqual(['All', 'A', 'B'])
})
