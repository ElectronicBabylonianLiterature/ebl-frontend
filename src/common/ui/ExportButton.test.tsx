import React from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Modal } from 'react-bootstrap'
import Download from 'common/ui/Download'
import ExportButton from 'common/ui/ExportButton'
import { deferred } from 'test-support/concurrencyLimiterHelpers'

async function openDownload(
  load: React.ComponentProps<typeof ExportButton>['load'],
): Promise<{
  user: ReturnType<typeof userEvent.setup>
  progress: HTMLElement
  container: HTMLElement
}> {
  const user = userEvent.setup()
  const view = render(
    <Download
      baseFileName="Test.1"
      wordDownloadButton={
        <ExportButton key="word" format="Word" load={load}>
          Download as Word
        </ExportButton>
      }
      pdfDownloadButton={
        <ExportButton key="pdf" format="PDF" load={load}>
          Download as PDF
        </ExportButton>
      }
    />,
  )
  const toggle = screen.getByRole('button', { name: 'Download' })
  const progress = screen.getByRole('status')
  expect(progress).toBeEmptyDOMElement()
  await user.click(toggle)
  await user.click(screen.getByText('Download as PDF'))
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  return { user, progress, container: view.container }
}

test('loads outside the closed dropdown, shows a failed import and retries it', async () => {
  const save = jest.fn()
  const generate = jest.fn().mockResolvedValue(save)
  let fail = (_error: Error): void => undefined
  const load = jest
    .fn()
    .mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        fail = reject
      }),
    )
    .mockResolvedValueOnce(generate)
  const { user, progress, container: menu } = await openDownload(load)
  expect(screen.getByRole('status', { hidden: true })).toBe(progress)
  expect(progress).toHaveTextContent('Preparing PDF download…')
  expect(menu).not.toContainElement(progress)
  expect(progress).toBeVisible()

  await act(async () => fail(new Error('Module unavailable')))
  const alert = await screen.findByRole('alert')
  expect(menu).not.toContainElement(alert)
  expect(alert).toBeVisible()
  expect(alert).toHaveTextContent('Module unavailable')
  expect(screen.getByRole('status')).toBe(progress)
  expect(progress).toBeEmptyDOMElement()
  expect(progress).not.toContainElement(alert)
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(load).toHaveBeenCalledTimes(2)
  expect(screen.getByRole('status')).toBe(progress)
  expect(progress).toBeEmptyDOMElement()
})

test('shares one status while PDF and Word exports finish independently', async () => {
  const pdf = deferred<() => void>()
  const word = deferred<() => void>()
  const load = jest
    .fn()
    .mockResolvedValueOnce(() => pdf.promise)
    .mockResolvedValueOnce(() => word.promise)
  const { user, progress } = await openDownload(load)
  await user.click(screen.getByRole('button', { name: 'Download' }))
  const pdfButton = screen.getByRole('button', { name: 'Download as PDF' })
  expect(pdfButton).toHaveAttribute('aria-disabled', 'true')
  await user.click(screen.getByText('Download as Word'))

  expect(screen.getByRole('status', { hidden: true })).toBe(progress)
  expect(progress).toHaveAttribute('aria-atomic', 'false')
  expect(progress).toHaveTextContent('Preparing PDF download…')
  expect(progress).toHaveTextContent('Preparing Word download…')

  await act(async () => pdf.resolve(jest.fn()))
  expect(progress).not.toHaveTextContent('Preparing PDF')
  expect(progress).toHaveTextContent('Preparing Word download…')
  await act(async () => word.resolve(jest.fn()))
  expect(screen.getByRole('status')).toBe(progress)
  expect(progress).toBeEmptyDOMElement()
})

test('keeps the measuring element laid out independently and removes it on completion', async () => {
  let finish = (): void => undefined
  const save = jest.fn()
  const generate = jest.fn(
    (_container: JQuery) =>
      new Promise<() => void>((resolve) => {
        finish = () => resolve(save)
      }),
  )
  const load = jest.fn().mockResolvedValue(generate)
  const { container: menu } = await openDownload(load)
  await waitFor(() => expect(generate).toHaveBeenCalled())
  const container = generate.mock.calls[0][0]
  const element = container[0]
  expect(element).toBeInTheDocument()
  expect(menu).not.toContainElement(element)
  expect(element).toHaveStyle({ visibility: 'hidden', display: 'block' })
  await act(async () => finish())
  expect(save).toHaveBeenCalledTimes(1)
  expect(element).not.toBeInTheDocument()
})

test('cleans up a failed conversion and allows dismissing its error', async () => {
  const generate = jest.fn().mockRejectedValue(new Error('Invalid document'))
  const { user } = await openDownload(async () => generate)
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid document')
  expect(generate.mock.calls[0][0][0]).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Close alert' }))
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('defers export errors until the dialog closes and allows keyboard retry', async () => {
  let fail = (_error: Error): void => undefined
  const save = jest.fn()
  const load = jest
    .fn()
    .mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        fail = reject
      }),
    )
    .mockResolvedValueOnce(async () => save)
  const { user, progress } = await openDownload(load)
  expect(progress).toBeVisible()
  expect(progress).toHaveTextContent('Preparing PDF download…')
  const { unmount } = render(
    <Modal show animation={false} aria-label="Instructions">
      <button type="button">Read instructions</button>
    </Modal>,
  )
  await waitFor(() => expect(progress).toBeEmptyDOMElement())
  expect(progress).toBeInTheDocument()
  await act(async () => fail(new Error('Export unavailable')))
  expect(screen.getByRole('dialog')).toBeVisible()
  expect(screen.queryByText('Export unavailable')).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Retry' }),
  ).not.toBeInTheDocument()

  unmount()
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Export unavailable',
  )
  expect(screen.getByRole('status')).toBe(progress)
  const retry = screen.getByRole('button', { name: 'Retry' })
  retry.focus()
  await user.keyboard('{Enter}')
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
