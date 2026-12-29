import React, { act } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as transliteration from 'fragmentarium/domain/replaceTransliteration'
import { ApiError } from 'http/ApiClient'
import { expectConsoleErrors, observeConsole } from 'setupTests'
import SignService from 'signs/application/SignService'
import { UnicodeAtf } from 'signs/domain/Sign'
import CuneiformConverterForm from 'signs/ui/CuneiformConverter/CuneiformConverterForm'
import { deferred, settle } from 'test-support/concurrencyLimiterHelpers'

jest.mock('signs/application/SignService')

const MockSignService = SignService as jest.Mock<jest.Mocked<SignService>>
const invalidInput =
  'Lines with invalid transliteration appear blank in the converted text.'
const failure = 'Some lines could not be converted. Please try again.'

function convert(value: string): void {
  fireEvent.change(screen.getByLabelText('input-atf'), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: 'Convert' }))
}

it('describes mixed failures once and clears them on retry', async () => {
  const service = new MockSignService()
  const consoleError = expectConsoleErrors(
    /^Query Error: API request failed \(HTTP 503\)$/,
  )
  const unavailable = new ApiError('private response', { text: 'secret' }, 503)
  const validation = Promise.withResolvers<never>()
  const retry = deferred<UnicodeAtf[]>()
  service.getUnicodeFromAtf
    .mockRejectedValueOnce(unavailable)
    .mockResolvedValueOnce([{ unicode: [73979] }])
    .mockReturnValueOnce(validation.promise)
    .mockRejectedValueOnce(unavailable)
    .mockResolvedValueOnce([{ unicode: [74848] }])
    .mockReturnValueOnce(retry.promise)
  render(<CuneiformConverterForm signService={service} />)
  const status = screen.getByRole('status')
  const output = screen.getByLabelText('Converted Text')
  expect(status).toBeEmptyDOMElement()

  convert('private\nfirst\ninvalid\nsecret\nlast')
  await waitFor(() => expect(consoleError).toHaveBeenCalledTimes(2))
  validation.reject(new ApiError('private transliteration', {}, 422))
  await waitFor(() => expect(output).toHaveValue('\n𒃻\n\n\n𒑠'))
  expect(screen.getByRole('status')).toBe(status)
  expect(status).toBeVisible()
  expect(output).toHaveAccessibleDescription(`${invalidInput} ${failure}`)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(consoleError).toHaveBeenCalledTimes(2)
  expect(consoleError).toHaveBeenCalledWith(
    'Query Error:',
    'API request failed (HTTP 503)',
  )

  convert('corrected')
  expect(screen.getByRole('status')).toBe(status)
  expect(status).toBeEmptyDOMElement()
  expect(output).not.toHaveAccessibleDescription()
  expect(output).toHaveValue('')
  retry.resolve([{ unicode: [73979] }])
  await waitFor(() => expect(output).toHaveValue('𒃻'))
  expect(screen.getByRole('status')).toBe(status)
  expect(status).toBeEmptyDOMElement()
})

it('clears stale output if preparing the next conversion fails', async () => {
  const service = new MockSignService()
  service.getUnicodeFromAtf.mockResolvedValueOnce([{ unicode: [73979] }])
  const consoleError = expectConsoleErrors(/^Query Error: Conversion failed$/)
  render(<CuneiformConverterForm signService={service} />)
  const output = screen.getByLabelText('Converted Text')
  convert('valid')
  await waitFor(() => expect(output).toHaveValue('𒃻'))
  const replacement = jest
    .spyOn(transliteration, 'default')
    .mockImplementationOnce(() => {
      throw new Error('private input')
    })
  try {
    convert('private')
    expect(await screen.findByText(failure)).toBeVisible()
    expect(output).toHaveValue('')
    expect(consoleError).toHaveBeenCalledWith(
      'Query Error:',
      'Conversion failed',
    )
    expect(service.getUnicodeFromAtf).toHaveBeenCalledTimes(1)
  } finally {
    replacement.mockRestore()
  }
})

it('ignores a late service failure after reconversion', async () => {
  const service = new MockSignService()
  const consoleError = observeConsole('error')
  const obsolete = Promise.withResolvers<never>()
  service.getUnicodeFromAtf
    .mockReturnValueOnce(obsolete.promise)
    .mockResolvedValueOnce([{ unicode: [74848] }])
  render(<CuneiformConverterForm signService={service} />)
  const status = screen.getByRole('status')
  const output = screen.getByLabelText('Converted Text')

  const input = screen.getByLabelText('input-atf')
  input.focus()
  function submit(value: string): void {
    fireEvent.change(input, { target: { value } })
    expect(fireEvent.keyDown(input, { key: 'Enter', shiftKey: true })).toBe(
      false,
    )
  }
  submit('obsolete')
  await waitFor(() =>
    expect(service.getUnicodeFromAtf).toHaveBeenCalledTimes(1),
  )
  submit('current')
  await waitFor(() => expect(output).toHaveValue('𒑠'))
  expect(service.getUnicodeFromAtf.mock.calls[0][1]?.aborted).toBe(true)
  await act(async () => {
    obsolete.reject(new ApiError('private response', {}, 503))
    await settle()
  })

  expect(output).toHaveValue('𒑠')
  expect(input).toHaveFocus()
  expect(screen.getByRole('status')).toBe(status)
  expect(status).toBeEmptyDOMElement()
  expect(consoleError).not.toHaveBeenCalled()
})
