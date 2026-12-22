import React from 'react'
import { act, isInaccessible, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import withData, { WithData } from 'http/withData'
import ErrorReporterContext, { ErrorReporter } from 'ErrorReporterContext'
import { deferred } from 'test-support/concurrencyLimiterHelpers'

interface Props {
  prop: string
}

const data = 'Test data'
const propValue = 'passed value'
const errorMessage = 'error'

const errorReportingService: ErrorReporter = {
  captureException: jest.fn(),
  showReportDialog: jest.fn(),
  setUser: jest.fn(),
  clearScope: jest.fn(),
}

function renderWithConfig(
  retry: boolean,
  getter: (props: Props, signal: AbortSignal) => Promise<string>,
): void {
  const InnerComponent = (props: WithData<Props, string>): JSX.Element => (
    <h1>
      {props.prop} {props.data}
    </h1>
  )
  const ComponentWithData = withData<Props, unknown, string>(
    InnerComponent,
    getter,
    { retry },
  )
  render(
    <ErrorReporterContext.Provider value={errorReportingService}>
      <ComponentWithData prop={propValue} />
      <input type="search" aria-label="Search" />
    </ErrorReporterContext.Provider>,
  )
}

test('does not show a retry button when retry is not enabled', async () => {
  const getter = jest
    .fn()
    .mockReturnValue(Promise.reject(new Error(errorMessage)))
  renderWithConfig(false, getter)

  await screen.findByText(errorMessage)

  expect(
    screen.queryByRole('button', { name: 'Retry' }),
  ).not.toBeInTheDocument()
})

test('re-queries the API when the retry button is clicked', async () => {
  const getter = jest
    .fn()
    .mockReturnValueOnce(Promise.reject(new Error(errorMessage)))
    .mockReturnValueOnce(Promise.resolve(data))
  renderWithConfig(true, getter)

  await screen.findByText(errorMessage)
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

  expect(await screen.findByText(`${propValue} ${data}`)).toBeInTheDocument()
  expect(getter).toHaveBeenCalledTimes(2)
})

function failingRetry(
  pending: Promise<void>,
  error: Error,
): jest.Mock<Promise<string>, [Props, AbortSignal]> {
  return jest
    .fn<Promise<string>, [Props, AbortSignal]>()
    .mockRejectedValueOnce(new Error(errorMessage))
    .mockImplementationOnce(async () => {
      await pending
      throw error
    })
}

test('keeps re-querying the API on every repeated retry', async () => {
  const user = userEvent.setup()
  const firstRetry = deferred<void>()
  const secondRetry = deferred<string>()
  const getter = failingRetry(firstRetry.promise, new Error('Second failure'))
  getter.mockReturnValueOnce(secondRetry.promise)
  renderWithConfig(true, getter)

  await screen.findByText(errorMessage)
  const status = screen.getByRole('status')
  expect(status).toBeEmptyDOMElement()
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  expect(screen.getByRole('status')).toBe(status)
  expect(status).toHaveTextContent('Retrying')
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()

  firstRetry.resolve()
  expect(await screen.findByRole('alert')).toHaveTextContent('Second failure')
  expect(status).toBeEmptyDOMElement()
  const retry = screen.getByRole('button', { name: 'Retry' })
  expect(retry).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(screen.getByRole('status')).toBe(status)
  expect(status).toHaveTextContent('Retrying')
  expect(screen.queryByText('Second failure')).not.toBeInTheDocument()

  secondRetry.resolve(data)
  expect(await screen.findByText(`${propValue} ${data}`)).toBeInTheDocument()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  expect(getter).toHaveBeenCalledTimes(3)
})

test('clears the error and shows the spinner while a retry is pending', async () => {
  const pending = deferred<string>()
  let alertAtRequestStart: HTMLElement | null = null
  const getter = jest
    .fn<Promise<string>, [Props, AbortSignal]>()
    .mockRejectedValueOnce(new Error(errorMessage))
    .mockImplementationOnce(() => {
      alertAtRequestStart = screen.queryByRole('alert')
      return pending.promise
    })
  renderWithConfig(true, getter)

  await screen.findByText(errorMessage)
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

  expect(alertAtRequestStart).toBeNull()
  expect(screen.queryByText(errorMessage)).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Retry' }),
  ).not.toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Retrying')
  expect(screen.getByLabelText('Spinner')).toBeInTheDocument()
  expect(isInaccessible(screen.getByText('Loading...'))).toBe(true)
  expect(getter).toHaveBeenCalledTimes(2)
})

test('keeps focus in the search field after Tab on retry', async () => {
  const user = userEvent.setup()
  const pending = deferred<void>()
  const getter = failingRetry(pending.promise, new Error('Request timed out'))
  renderWithConfig(true, getter)

  await user.click(await screen.findByRole('button', { name: 'Retry' }))
  await user.tab()
  const search = screen.getByRole('searchbox', { name: 'Search' })
  expect(search).toHaveFocus()
  pending.resolve()
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Request timed out',
  )
  expect(screen.getByRole('button', { name: 'Retry' })).toBeEnabled()
  expect(search).toHaveFocus()
})

test('does not turn a cancelled initial load into a failure', async () => {
  const pending = deferred<void>()
  renderWithConfig(true, async () => {
    await pending.promise
    throw new DOMException('Cancelled', 'AbortError')
  })
  await act(async () => {
    pending.resolve()
    await pending.promise
  })
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Retry' }),
  ).not.toBeInTheDocument()
})

test('restores Retry when the current request reports an abort', async () => {
  const pending = deferred<void>()
  const cancelled = new DOMException('Cancelled', 'AbortError')
  const getter = failingRetry(pending.promise, cancelled)
  getter.mockResolvedValueOnce(data)
  renderWithConfig(true, getter)

  await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))
  expect(screen.queryByText(errorMessage)).not.toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Retrying')
  pending.resolve()
  expect(await screen.findByRole('alert')).toHaveTextContent(errorMessage)
  expect(screen.queryByText('Cancelled')).not.toBeInTheDocument()
  expect(getter.mock.calls[1][1].aborted).toBe(false)
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
  expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  expect(await screen.findByText(`${propValue} ${data}`)).toBeInTheDocument()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})
