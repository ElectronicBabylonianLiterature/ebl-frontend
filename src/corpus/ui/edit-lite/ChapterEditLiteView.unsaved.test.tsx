import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Auth0AuthenticationService from 'auth/Auth0AuthenticationService'
import { createMockAuth0Client } from 'auth/react-auth0-spa.testSupport'
import {
  guestSession,
  renewingSession,
  renewalFailedSession,
} from 'auth/Session'
import {
  countRequests,
  createEditLiteFakeApi,
  editFirstLine,
  editLiteChapterId,
  editLiteManuscriptDtos,
  leavePage,
  mockEditSource,
  openManuscriptsTab,
  renderLoadedEditLiteRoute,
  tabPanel,
  writerSession,
} from 'corpus/ui/edit-lite/ChapterEditLiteView.testSupport'
import {
  firstSiglum,
  openManuscript,
  queryEditor,
} from 'corpus/ui/edit-lite/EditLiteManuscripts.testSupport'
import { loadedEditor } from 'corpus/ui/edit-lite/SplitLines.testSupport'
import { unsavedChangesMessage } from 'fragmentarium/ui/edition/beforeUnloadWarning'
import { createChapterUrl } from 'test-support/FakeApiExpectation'

jest.mock('editor/Editor', () =>
  jest.requireActual('editor/Editor.testSupport'),
)
jest.mock('corpus/application/edit-lite/createChapterEditSource')

const manuscriptsUrl = `${createChapterUrl(editLiteChapterId)}/manuscripts`

function button(name: string): HTMLElement {
  return screen.getByRole('button', { name })
}

test('leaving a page without changes does not warn', async () => {
  mockEditSource()
  await renderLoadedEditLiteRoute()
  await loadedEditor('1')

  expect(leavePage()).toBe('')
})

test('an unsaved draft warns until it is reset', async () => {
  mockEditSource()
  await renderLoadedEditLiteRoute()
  await editFirstLine()

  expect(leavePage()).toBe(unsavedChangesMessage)

  await userEvent.click(button('Reset'))

  expect(leavePage()).toBe('')
})

test('an unsaved draft warns until it is saved', async () => {
  mockEditSource()
  await renderLoadedEditLiteRoute()
  await editFirstLine()
  await userEvent.click(button('Save line'))
  await screen.findByRole('region', { name: 'Line 1a' })

  expect(leavePage()).toBe('')
})

test('a draft of a line that is no longer selected still warns', async () => {
  mockEditSource()
  await renderLoadedEditLiteRoute()
  await editFirstLine()
  await userEvent.click(button('Next'))
  await loadedEditor('2')

  expect(leavePage()).toBe(unsavedChangesMessage)
})

test('an unsaved new line warns and can only be discarded after renewal', async () => {
  const authentication = new Auth0AuthenticationService(
    createMockAuth0Client(),
    '/',
    { user: { sub: 'researcher-one' }, session: writerSession },
  )
  mockEditSource()
  const { changeSession } = await renderLoadedEditLiteRoute({ authentication })
  await loadedEditor('1')
  await userEvent.click(button('Add line'))
  const discard = await screen.findByRole('button', {
    name: 'Discard new line',
  })
  expect(discard).toBeEnabled()
  expect(leavePage()).toBe(unsavedChangesMessage)
  for (const session of [renewingSession, renewalFailedSession]) {
    changeSession(session)
    expect(discard).toBeDisabled()
    await userEvent.click(discard)
    expect(leavePage()).toBe(unsavedChangesMessage)
  }

  changeSession(writerSession)
  expect(discard).toBeEnabled()
  await userEvent.click(discard)

  expect(leavePage()).toBe('')
})

test('an unsaved new line warns until it is saved', async () => {
  mockEditSource()
  await renderLoadedEditLiteRoute()
  await loadedEditor('1')
  await userEvent.click(button('Add line'))
  await userEvent.click(
    await screen.findByRole('button', { name: 'Save line' }),
  )
  await screen.findByRole('region', { name: 'Line 4' })

  expect(leavePage()).toBe('')
})

test('unsaved manuscripts warn until they are saved', async () => {
  const savedManuscripts = [...editLiteManuscriptDtos]
  const fakeApi = createEditLiteFakeApi(savedManuscripts)
  const source = mockEditSource()
  const saveManuscripts = source.saveManuscripts.getMockImplementation()
  if (!saveManuscripts) {
    throw new Error('Missing fake manuscript save implementation')
  }
  source.saveManuscripts.mockImplementationOnce(
    async (manuscripts, fragments) => {
      const outline = await saveManuscripts(manuscripts, fragments)
      savedManuscripts[0] = {
        ...savedManuscripts[0],
        notes: manuscripts[0].notes,
      }
      return outline
    },
  )
  await renderLoadedEditLiteRoute({ fakeApi })
  await openManuscriptsTab()
  const manuscript = within(await openManuscript(firstSiglum))

  expect(leavePage()).toBe('')

  await userEvent.type(manuscript.getByLabelText('Notes'), '!')

  expect(leavePage()).toBe(unsavedChangesMessage)

  await userEvent.click(button('Save manuscripts'))
  expect(
    await within(tabPanel('Manuscripts')).findByText('1 manuscript'),
  ).toBeVisible()
  expect(source.saveManuscripts).toHaveBeenCalledTimes(1)
  expect(source.saveManuscripts.mock.calls[0][0]).toMatchObject([
    { id: 1, notes: '!' },
  ])
  expect(countRequests(fakeApi, manuscriptsUrl)).toBe(2)
  expect(leavePage()).toBe('')

  expect(queryEditor(firstSiglum)).toBeNull()
  const savedEditor = await openManuscript(firstSiglum)
  expect(within(savedEditor).getByLabelText('Notes')).toHaveValue('!')
})

test('undoing a manuscript edit stops the warning', async () => {
  mockEditSource()
  await renderLoadedEditLiteRoute()
  await openManuscriptsTab()
  const manuscript = within(await openManuscript(firstSiglum))
  await userEvent.type(manuscript.getByLabelText('Notes'), '!{Backspace}')

  expect(leavePage()).toBe('')
})

test('the warning is gone when the page is left', async () => {
  mockEditSource()
  const view = await renderLoadedEditLiteRoute()
  await editFirstLine()
  view.unmount()

  expect(leavePage()).toBe('')
})

test('a reader is never warned', async () => {
  mockEditSource()
  await renderLoadedEditLiteRoute({ session: guestSession })
  await loadedEditor('1')

  expect(leavePage()).toBe('')
})
