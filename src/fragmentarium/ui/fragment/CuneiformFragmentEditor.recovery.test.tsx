import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MemorySession from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import { EditorTabs } from 'fragmentarium/ui/fragment/CuneiformFragmentEditor'
import { getServices } from 'test-support/appDriverHelpers'
import { fragmentFactory } from 'test-support/fragment-fixtures'

jest.mock('fragmentarium/ui/edition/Edition', () => {
  throw new Error('Failed to fetch edition editor')
})

test('a failed edition import keeps the fragment tabs and reload URL', async () => {
  const path = '/library/K.1?source=library#line-2'
  const session = new MemorySession([
    'read:fragments',
    'transliterate:fragments',
  ])
  render(
    <MemoryRouter initialEntries={[path]}>
      <SessionContext.Provider value={session}>
        <EditorTabs
          {...getServices()}
          fragment={fragmentFactory.build({ number: 'K.1' })}
          activeLine=""
          onSave={jest.fn()}
          onToggle={jest.fn()}
          isColumnVisible
        />
      </SessionContext.Provider>
    </MemoryRouter>,
  )

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Could not load the edition editor.',
  )
  expect(screen.getByRole('tab', { name: 'Display' })).toBeVisible()
  expect(screen.queryByRole('main')).not.toBeInTheDocument()
  expect(
    screen.getByRole('link', { name: 'Reload this page' }),
  ).toHaveAttribute('href', path)
})
