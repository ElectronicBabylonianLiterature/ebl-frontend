import React from 'react'
import { render, screen } from '@testing-library/react'
import Spinner, { LoadingStatus } from 'common/ui/Spinner'

const defaultSpinnerText = 'Loading...'

it('Has loading indicator', () => {
  render(<Spinner loading />)
  expect(screen.getByText(defaultSpinnerText)).toBeInTheDocument()
})

it('Loading defaults to true', async () => {
  render(<Spinner />)
  expect(screen.getByText(defaultSpinnerText)).toBeInTheDocument()
})

it('Shows children', () => {
  const spinnerText = 'Spinning'
  render(<Spinner loading>{spinnerText}</Spinner>)
  expect(screen.getByText(spinnerText)).toBeInTheDocument()
})

it('Displays nothing if loading false', async () => {
  render(
    <div data-testid="wrapper">
      <Spinner loading={false} />
    </div>,
  )
  expect(screen.getByTestId('wrapper')).toBeEmptyDOMElement()
})

it('announces an on-demand panel without adding another status to existing spinners', () => {
  render(
    <>
      <Spinner />
      <LoadingStatus>Loading editor…</LoadingStatus>
    </>,
  )
  expect(screen.getByRole('status', { hidden: true })).toHaveTextContent(
    'Loading editor…',
  )
  for (const indicator of screen.getAllByLabelText('Spinner')) {
    expect(indicator).not.toHaveAttribute('role')
    expect(indicator).toHaveAttribute('aria-hidden', 'true')
  }
})

it('mounts an empty status before updating the same region with the message', () => {
  let initialStatus: HTMLElement | undefined
  function Panel({ children }: React.PropsWithChildren): JSX.Element {
    React.useLayoutEffect(() => {
      initialStatus = screen.getByRole('status')
      expect(initialStatus).toBeEmptyDOMElement()
    }, [])
    return <LoadingStatus>{children}</LoadingStatus>
  }

  const { rerender } = render(<Panel>Loading chapter…</Panel>)
  const status = screen.getByRole('status')
  expect(status).toBe(initialStatus)
  expect(status).toHaveTextContent('Loading chapter…')
  expect(status).toHaveAttribute('aria-atomic', 'true')

  rerender(
    <Panel>
      Loading <strong>bibliography</strong>…
    </Panel>,
  )
  expect(screen.getByRole('status')).toBe(status)
  expect(status).toHaveTextContent('Loading bibliography…')
  expect(screen.getByText('bibliography')).toBeVisible()

  rerender(<Panel />)
  expect(screen.getByRole('status')).toBe(status)
  expect(status).toHaveTextContent(defaultSpinnerText)
})
