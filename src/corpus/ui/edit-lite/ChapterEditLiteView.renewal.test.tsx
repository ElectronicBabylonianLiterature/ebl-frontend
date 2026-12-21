import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Auth0AuthenticationService from 'auth/Auth0AuthenticationService'
import {
  expiredSession,
  renewalFailedSession,
  renewingSession,
} from 'auth/Session'
import {
  createMockAuth0Client,
  unsignedAccessToken,
} from 'auth/react-auth0-spa.testSupport'
import { readOnlyNotice } from 'corpus/ui/edit-lite/ChapterEditLiteView'
import {
  createSourceMock,
  editFirstLine,
  leavePage,
  mockEditSource,
  renderLoadedEditLiteRoute,
  waitForLoadedEditLite,
  writerSession,
} from 'corpus/ui/edit-lite/ChapterEditLiteView.testSupport'
import { unsavedChangesMessage } from 'fragmentarium/ui/edition/beforeUnloadWarning'

jest.mock('editor/Editor', () =>
  jest.requireActual('editor/Editor.testSupport'),
)
jest.mock('corpus/application/edit-lite/createChapterEditSource')

const writerPermissions = ['read:texts', 'write:texts']

type ChapterRenewal = {
  receiveToken(
    permissions: string[],
    subject?: string,
    exp?: number,
  ): Promise<string>
  failRenewal(message: string): Promise<string>
  retry(permissions: string[]): Promise<string>
  unsubscribe(): void
}

async function openDraftAcrossRenewal(): Promise<ChapterRenewal> {
  const pendingToken = Promise.withResolvers<string>()
  const client = createMockAuth0Client()
  client.getTokenSilently.mockReturnValue(pendingToken.promise)
  const expiresAt = Date.now() + 60000
  const authentication = new Auth0AuthenticationService(client, '/', {
    user: { sub: 'researcher-one' },
    session: writerSession,
    expiresAt,
  })

  mockEditSource()
  const { changeSession } = await renderLoadedEditLiteRoute({ authentication })
  await editFirstLine()
  expect(screen.getByLabelText('Number')).toHaveValue('1a')
  await userEvent.click(screen.getByRole('button', { name: 'Delete line' }))
  expect(screen.getByRole('dialog', { name: 'Delete line' })).toBeVisible()

  jest.useFakeTimers()
  jest.setSystemTime(expiresAt - 1000)
  const unsubscribe = authentication.subscribeSession(() =>
    changeSession(authentication.getSession()),
  )
  try {
    await act(async () => {
      jest.advanceTimersByTime(1000)
    })
    expect(authentication.getSession()).toBe(renewingSession)
    expect(client.getTokenSilently).toHaveBeenCalledTimes(1)
  } catch (error) {
    unsubscribe()
    throw error
  }
  return {
    receiveToken(permissions, subject = 'researcher-one', exp) {
      pendingToken.resolve(
        unsignedAccessToken({ sub: subject, permissions, exp }),
      )
      return authentication.getAccessToken()
    },
    failRenewal(message) {
      pendingToken.reject(new Error(message))
      return authentication.getAccessToken()
    },
    retry(permissions) {
      expect(authentication.getSession()).toBe(renewalFailedSession)
      client.getTokenSilently.mockResolvedValue(
        unsignedAccessToken({ sub: 'researcher-one', permissions }),
      )
      return authentication.getAccessToken()
    },
    unsubscribe,
  }
}

afterEach(() => {
  jest.useRealTimers()
})

test('preserves the draft and pauses writing until the same writer renews', async () => {
  const renewal = await openDraftAcrossRenewal()
  try {
    const [sourceParameters] = createSourceMock.mock.calls[0]
    expect(sourceParameters.mayWriteNow?.()).toBe(false)
    expect(screen.getByLabelText('Number')).toBeVisible()
    expect(screen.getByLabelText('Number')).toHaveAttribute('readonly')
    expect(
      screen.queryByRole('dialog', { name: 'Delete line' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Manuscripts' })).toBeEnabled()
    for (const name of ['Reset', 'Delete line', 'Save line']) {
      expect(screen.getByRole('button', { name })).toBeDisabled()
    }
    expect(leavePage()).toBe(unsavedChangesMessage)

    await act(async () => {
      await renewal.receiveToken(writerPermissions)
    })
    expect(screen.getByLabelText('Number')).toHaveValue('1a')
    expect(screen.getByLabelText('Number')).toBeVisible()
    expect(leavePage()).toBe(unsavedChangesMessage)
    expect(sourceParameters.mayWriteNow?.()).toBe(true)
    expect(createSourceMock).toHaveBeenCalledTimes(1)
  } finally {
    renewal.unsubscribe()
  }
})

test.each(['Login required', 'Consent required'])(
  'preserves a paused draft after %s and a successful retry',
  async (message) => {
    const renewal = await openDraftAcrossRenewal()
    try {
      const [sourceParameters] = createSourceMock.mock.calls[0]
      await act(async () => {
        await expect(renewal.failRenewal(message)).rejects.toThrow(
          'Authentication expired',
        )
      })
      expect(sourceParameters.mayWriteNow?.()).toBe(false)
      expect(screen.getByLabelText('Number')).toBeVisible()
      expect(screen.getByLabelText('Number')).toHaveAttribute('readonly')
      expect(
        screen.queryByRole('dialog', { name: 'Delete line' }),
      ).not.toBeInTheDocument()
      expect(leavePage()).toBe(unsavedChangesMessage)

      await act(async () => {
        await renewal.retry(writerPermissions)
      })
      expect(screen.getByRole('dialog', { name: 'Delete line' })).toBeVisible()
      expect(screen.getByLabelText('Number')).toHaveValue('1a')
      expect(screen.getByLabelText('Number')).toBeVisible()
      expect(leavePage()).toBe(unsavedChangesMessage)
      expect(sourceParameters.mayWriteNow?.()).toBe(true)
      expect(createSourceMock).toHaveBeenCalledTimes(1)
    } finally {
      renewal.unsubscribe()
    }
  },
)

test.each([
  ['write permission is removed', ['read:texts'], 'researcher-one'],
  [
    'the renewed token identifies a different researcher',
    writerPermissions,
    'researcher-two',
  ],
] as const)(
  'clears the old draft if %s',
  async (_title, permissions, subject) => {
    const renewal = await openDraftAcrossRenewal()
    try {
      const [sourceParameters] = createSourceMock.mock.calls[0]
      await act(async () => {
        const received = renewal.receiveToken([...permissions], subject)
        if (subject === 'researcher-one') {
          await expect(received).resolves.toEqual(expect.any(String))
        } else {
          await expect(received).rejects.toThrow('identity changed')
        }
      })
      await waitForLoadedEditLite()
      expect(screen.getByText(readOnlyNotice)).toBeVisible()
      const persistedNumber = screen.getByLabelText('Number')
      expect(persistedNumber).toBeDisabled()
      expect(persistedNumber).toHaveValue('1')
      expect(sourceParameters.mayWriteNow?.()).toBe(false)
      expect(leavePage()).toBe('')
    } finally {
      renewal.unsubscribe()
    }
  },
)

test('keeps unsaved text visible and locked when the renewed token has expired', async () => {
  const renewal = await openDraftAcrossRenewal()
  try {
    await act(async () => {
      await expect(
        renewal.receiveToken(writerPermissions, 'researcher-one', 1),
      ).rejects.toThrow('Authentication expired')
    })
    expect(screen.getByLabelText('Number')).toBeVisible()
    expect(screen.getByLabelText('Number')).toHaveValue('1a')
    expect(screen.getByLabelText('Number')).toHaveAttribute('readonly')
    expect(leavePage()).toBe(unsavedChangesMessage)
    expect(createSourceMock).toHaveBeenCalledTimes(1)
  } finally {
    renewal.unsubscribe()
  }
})

test('retains the draft for the same authentication service without a subject', async () => {
  const authentication = new Auth0AuthenticationService(
    createMockAuth0Client(),
    '/',
    { user: {}, session: writerSession },
  )
  mockEditSource()
  const { changeSession } = await renderLoadedEditLiteRoute({ authentication })
  await editFirstLine()
  changeSession(expiredSession)
  expect(screen.getByLabelText('Number')).toHaveValue('1a')
  expect(screen.getByLabelText('Number')).toHaveAttribute('readonly')
  changeSession(writerSession)
  expect(screen.getByLabelText('Number')).toHaveValue('1a')
  expect(screen.getByLabelText('Number')).toBeEnabled()
})
