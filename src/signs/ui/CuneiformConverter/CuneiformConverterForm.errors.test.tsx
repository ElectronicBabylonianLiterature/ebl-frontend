import React, { act } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import CuneiformConverterForm from 'signs/ui/CuneiformConverter/CuneiformConverterForm'
import { ApiError } from 'http/ApiClient'
import SignService from 'signs/application/SignService'
import { settle } from 'test-support/concurrencyLimiterHelpers'
import { expectConsoleErrors, observeConsole } from 'setupTests'

jest.mock('signs/application/SignService')

const MockSignService = SignService as jest.Mock<jest.Mocked<SignService>>
const signServiceMock = new MockSignService()

const failureMessage = 'Some lines could not be converted. Please try again.'
const redactedError = /^Query Error: Conversion failed$/

function setUpForm(
  writeText: jest.Mock = jest.fn().mockResolvedValue(true),
): void {
  Object.defineProperty(window.navigator, 'clipboard', {
    value: { writeText },
    writable: true,
  })
  render(<CuneiformConverterForm signService={signServiceMock} />)
}

function convert(value: string): void {
  fireEvent.change(screen.getByLabelText('input-atf'), { target: { value } })
  fireEvent.click(screen.getByText('Convert'))
}

beforeEach(() => {
  jest.resetAllMocks()
})

it('reports a failed line conversion and leaves that line empty', async () => {
  signServiceMock.getUnicodeFromAtf
    .mockRejectedValueOnce(new Error('query failed for private input'))
    .mockResolvedValueOnce([{ unicode: [73979] }])
  const consoleError = expectConsoleErrors(redactedError)
  setUpForm()

  convert('first\nsecond')

  await waitFor(() => {
    expect(screen.getByLabelText('Converted Text')).toHaveValue('\n𒃻')
  })
  expect(consoleError).toHaveBeenCalledWith('Query Error:', 'Conversion failed')
  expect(screen.getByRole('status')).toHaveTextContent(failureMessage)
  expect(screen.getByRole('status')).not.toHaveTextContent('private')
})

it('keeps API response content out of the console on a failed line', async () => {
  const consoleError = expectConsoleErrors(
    /^Query Error: API request failed \(HTTP 503\)$/,
  )
  signServiceMock.getUnicodeFromAtf.mockRejectedValueOnce(
    new ApiError('private line', { description: 'private line' }, 503),
  )
  setUpForm()
  convert('private line')
  expect(await screen.findByText(failureMessage)).toBeVisible()
  expect(consoleError).toHaveBeenCalledWith(
    'Query Error:',
    'API request failed (HTTP 503)',
  )
  expect(screen.getByLabelText('Converted Text')).toHaveAccessibleDescription(
    failureMessage,
  )
})

it('reports conversion failures that are not cancellations', async () => {
  signServiceMock.getUnicodeFromAtf.mockImplementation(() => {
    throw new Error('private conversion details')
  })
  const consoleError = expectConsoleErrors(redactedError)
  setUpForm()

  convert('first')

  const notice = await screen.findByText(failureMessage)
  expect(notice).toBe(screen.getByRole('status'))
  expect(consoleError).toHaveBeenCalledWith('Query Error:', 'Conversion failed')
  expect(screen.getByLabelText('Converted Text')).toHaveValue('')
})

it('converts on Shift + Enter', async () => {
  const consoleError = observeConsole('error')
  signServiceMock.getUnicodeFromAtf.mockResolvedValue([{ unicode: [73979] }])
  setUpForm()

  const inputTextArea = screen.getByLabelText('input-atf')
  fireEvent.change(inputTextArea, { target: { value: 'first' } })
  fireEvent.keyDown(inputTextArea, { key: 'Enter', shiftKey: true })

  await waitFor(() => {
    expect(screen.getByLabelText('Converted Text')).toHaveValue('𒃻')
  })
  expect(consoleError).not.toHaveBeenCalled()
})

it('does not convert on Enter without Shift', async () => {
  const consoleError = observeConsole('error')
  signServiceMock.getUnicodeFromAtf.mockResolvedValue([{ unicode: [73979] }])
  setUpForm()

  const inputTextArea = screen.getByLabelText('input-atf')
  fireEvent.change(inputTextArea, { target: { value: 'first' } })
  fireEvent.keyDown(inputTextArea, { key: 'Enter', shiftKey: false })

  expect(signServiceMock.getUnicodeFromAtf).not.toHaveBeenCalled()
  expect(consoleError).not.toHaveBeenCalled()
})

it('does not report cancelled conversions', async () => {
  const consoleError = observeConsole('error')
  const pendingQueries: Array<() => void> = []
  signServiceMock.getUnicodeFromAtf.mockImplementation(
    () =>
      new Promise((resolve) => {
        pendingQueries.push(() => resolve([{ unicode: [73979] }]))
      }),
  )
  setUpForm()

  convert('a\nb\nc\nd\ne')
  await waitFor(() => expect(pendingQueries).toHaveLength(4))

  convert('f')
  pendingQueries.forEach((resolveQuery) => resolveQuery())

  await waitFor(() => {
    expect(screen.getByLabelText('Converted Text')).toHaveValue('')
  })
  expect(consoleError).not.toHaveBeenCalled()
})

it('does not report a conversion aborted at the network', async () => {
  const consoleError = observeConsole('error')
  const signals: AbortSignal[] = []
  signServiceMock.getUnicodeFromAtf.mockImplementation(
    (_line: string, signal?: AbortSignal) =>
      new Promise((_resolve, reject) => {
        signals.push(signal as AbortSignal)
        signal?.addEventListener('abort', () =>
          reject(new DOMException('aborted', 'AbortError')),
        )
      }),
  )
  setUpForm()

  convert('first')
  await waitFor(() => expect(signals).toHaveLength(1))
  convert('second')
  await waitFor(() => expect(signals).toHaveLength(2))
  await settle()

  expect(signals[0].aborted).toBe(true)
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
  expect(consoleError).not.toHaveBeenCalled()
})

it('reports clipboard failures', async () => {
  const clipboardError = new Error('clipboard unavailable')
  const consoleError = expectConsoleErrors(
    /^Failed to copy text: {2}Error: clipboard unavailable$/,
  )
  setUpForm(jest.fn().mockRejectedValue(clipboardError))

  fireEvent.click(screen.getByText('Copy'))

  await waitFor(() => {
    expect(consoleError).toHaveBeenCalledWith(
      'Failed to copy text: ',
      clipboardError,
    )
  })
})

it.each([
  ['valid', '𒃻'],
  ['', ''],
])(
  'keeps one live region for a 422 and clears it on retry with %p',
  async (retry: string, expected: string): Promise<void> => {
    const consoleError = observeConsole('error')
    signServiceMock.getUnicodeFromAtf
      .mockRejectedValueOnce(
        new ApiError('Invalid transliteration: private', {}, 422),
      )
      .mockResolvedValue([{ unicode: [73979] }])
    setUpForm()
    const status = screen.getByRole('status')
    const output = screen.getByLabelText('Converted Text')
    expect(status).toBeEmptyDOMElement()

    convert('private\nvalid')
    await waitFor(() => expect(output).toHaveValue('\n𒃻'))
    expect(screen.getByRole('status')).toBe(status)
    expect(status).toBeVisible()
    expect(status).toHaveTextContent(
      'Lines with invalid transliteration appear blank in the converted text.',
    )
    expect(status).not.toHaveTextContent('private')
    expect(output).toHaveAccessibleDescription(/invalid transliteration/)

    fireEvent.change(screen.getByLabelText('Select Font'), {
      target: { value: 'Esagil' },
    })
    expect(screen.getByRole('status')).toBe(status)
    expect(status).toHaveTextContent('invalid transliteration')

    convert(retry)
    await waitFor(() => expect(output).toHaveValue(expected))
    expect(screen.getByRole('status')).toBe(status)
    expect(status).toBeEmptyDOMElement()
    expect(output).not.toHaveAccessibleDescription()
    expect(consoleError).not.toHaveBeenCalled()
  },
)

it('ignores a late 422 after a valid conversion', async (): Promise<void> => {
  const pending = Promise.withResolvers<never>()
  signServiceMock.getUnicodeFromAtf
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce([{ unicode: [73979] }])
  setUpForm()
  const status = screen.getByRole('status')
  convert('obsolete')
  await waitFor(() =>
    expect(signServiceMock.getUnicodeFromAtf).toHaveBeenCalledTimes(1),
  )

  convert('valid')
  const output = screen.getByLabelText('Converted Text')
  await waitFor(() => expect(output).toHaveValue('𒃻'))
  await act(async (): Promise<void> => {
    pending.reject(new ApiError('Invalid transliteration', {}, 422))
    await settle()
  })

  expect(screen.getByRole('status')).toBe(status)
  expect(status).toBeEmptyDOMElement()
  expect(output).toHaveValue('𒃻')
})
