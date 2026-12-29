import React from 'react'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  mockEditSource,
  openTab,
  renderLoadedEditLiteRoute,
  tabPanel,
} from 'corpus/ui/edit-lite/ChapterEditLiteView.testSupport'

jest.mock('editor/Editor', () =>
  jest.requireActual('editor/Editor.testSupport'),
)
jest.mock('corpus/application/edit-lite/createChapterEditSource')
jest.mock('react-bootstrap', () => {
  const actual =
    jest.requireActual<typeof import('react-bootstrap')>('react-bootstrap')
  return {
    ...actual,
    Tabs: (props: React.ComponentProps<typeof actual.Tabs>) => (
      <>
        <actual.Tabs {...props} />
        {props.activeKey === 'import' && (
          <button
            type="button"
            onClick={(event) => props.onSelect?.(null, event)}
          >
            Clear tab selection
          </button>
        )}
      </>
    ),
  }
})

test('a null tab selection keeps the active import draft visible', async () => {
  mockEditSource()
  await renderLoadedEditLiteRoute()
  await openTab('Import')
  const draft = within(tabPanel('Import')).getByLabelText(/^ChapterImport-/)
  await userEvent.type(draft, '4. kur')

  await userEvent.click(
    screen.getByRole('button', { name: 'Clear tab selection' }),
  )

  expect(tabPanel('Import')).toHaveClass('active')
  expect(draft).toBeVisible()
  expect(draft).toHaveValue('4. kur')
})
