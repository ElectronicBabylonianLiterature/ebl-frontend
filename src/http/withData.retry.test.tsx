import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import withData, { WithData } from 'http/withData'
import ErrorReporterContext, { ErrorReporter } from 'ErrorReporterContext'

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

function renderWithConfig(retry: boolean, getter: jest.Mock): void {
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

test('keeps re-querying the API on every repeated retry', async () => {
  const getter = jest
    .fn()
    .mockImplementationOnce(() => Promise.reject(new Error(errorMessage)))
    .mockImplementationOnce(() => Promise.reject(new Error(errorMessage)))
    .mockImplementationOnce(() => Promise.resolve(data))
  renderWithConfig(true, getter)

  await screen.findByText(errorMessage)
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

  const retry = await screen.findByRole('button', { name: 'Retry' })
  expect(retry).toHaveFocus()
  await userEvent.click(retry)

  expect(await screen.findByText(`${propValue} ${data}`)).toBeInTheDocument()
  expect(getter).toHaveBeenCalledTimes(3)
})

test('clears the error and shows the spinner while a retry is pending', async () => {
  const getter = jest
    .fn()
    .mockReturnValueOnce(Promise.reject(new Error(errorMessage)))
    .mockReturnValueOnce(new Promise(() => undefined))
  renderWithConfig(true, getter)

  await screen.findByText(errorMessage)
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

  expect(screen.queryByText(errorMessage)).not.toBeInTheDocument()
  expect(screen.getByLabelText('Spinner')).toBeInTheDocument()
  expect(getter).toHaveBeenCalledTimes(2)
})
