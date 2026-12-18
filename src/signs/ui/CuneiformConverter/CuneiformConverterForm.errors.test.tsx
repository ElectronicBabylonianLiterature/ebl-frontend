import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import CuneiformConverterForm from 'signs/ui/CuneiformConverter/CuneiformConverterForm'
import { ApiError } from 'http/ApiClient'
import SignService from 'signs/application/SignService'
import { expectConsoleErrors, observeConsole } from 'setupTests'

jest.mock('signs/application/SignService')

const signServiceMock = new (SignService as jest.Mock<
  jest.Mocked<SignService>
>)()

function setUpForm(writeText: jest.Mock = jest.fn().mockResolvedValue(true)) {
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
  const queryError = new Error('query failed')
  signServiceMock.getUnicodeFromAtf
    .mockRejectedValueOnce(queryError)
    .mockResolvedValueOnce([{ unicode: [73979] }])
  const consoleError = expectConsoleErrors(/^Query Error: Error: query failed$/)
  setUpForm()

  convert('first\nsecond')

  await waitFor(() => {
    expect(screen.getByLabelText('Converted Text')).toHaveValue('\n𒃻')
  })
  expect(consoleError).toHaveBeenCalledWith('Query Error:', queryError)
})

it('reports conversion failures that are not cancellations', async () => {
  const conversionError = new Error('conversion failed')
  signServiceMock.getUnicodeFromAtf.mockImplementation(() => {
    throw conversionError
  })
  const consoleError = expectConsoleErrors(
    /^Query Error: Error: conversion failed$/,
  )
  setUpForm()

  convert('first')

  await waitFor(() => {
    expect(consoleError).toHaveBeenCalledWith('Query Error:', conversionError)
  })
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
  await new Promise((resolve) => setTimeout(resolve, 0))

  expect(signals[0].aborted).toBe(true)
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

it('shows invalid input locally without logging the submitted line and clears the notice on retry', async () => {
  const consoleError = observeConsole('error')
  signServiceMock.getUnicodeFromAtf
    .mockRejectedValueOnce(
      new ApiError('Invalid transliteration: private', {}, 422),
    )
    .mockResolvedValue([{ unicode: [73979] }])
  setUpForm()
  convert('private\nvalid')
  expect(await screen.findByRole('status')).toHaveTextContent(
    'invalid transliteration',
  )
  await waitFor(() =>
    expect(screen.getByLabelText('Converted Text')).toHaveValue('\n𒃻'),
  )
  expect(consoleError).not.toHaveBeenCalled()
  convert('valid')
  await waitFor(() =>
    expect(screen.getByLabelText('Converted Text')).toHaveValue('𒃻'),
  )
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})
