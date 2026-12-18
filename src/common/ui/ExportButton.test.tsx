import React from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Modal } from 'react-bootstrap'
import Download from 'common/ui/Download'
import ExportButton from 'common/ui/ExportButton'

async function openDownload(
  load: React.ComponentProps<typeof ExportButton>['load'],
) {
  const user = userEvent.setup()
  const view = render(
    <Download
      baseFileName="Test.1"
      wordDownloadButton={<span key="word" />}
      pdfDownloadButton={
        <ExportButton key="pdf" format="PDF" load={load}>
          Download as PDF
        </ExportButton>
      }
    />,
  )
  const toggle = screen.getByRole('button', { name: 'Download' })
  await user.click(toggle)
  await user.click(screen.getByText('Download as PDF'))
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  return { user, ...view }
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
  const { user, container: menu } = await openDownload(load)
  const progress = screen.getByRole('status')
  expect(progress).toHaveTextContent('Preparing PDF')
  expect(menu).not.toContainElement(progress)
  expect(progress).toBeVisible()

  await act(async () => fail(new Error('Module unavailable')))
  const alert = await screen.findByRole('alert')
  expect(menu).not.toContainElement(alert)
  expect(alert).toBeVisible()
  expect(alert).toHaveTextContent('Module unavailable')
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(load).toHaveBeenCalledTimes(2)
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
  const { user } = await openDownload(load)
  expect(screen.getByRole('status')).toBeVisible()
  const { unmount } = render(
    <Modal show animation={false} aria-label="Instructions">
      <button type="button">Read instructions</button>
    </Modal>,
  )
  await waitFor(() =>
    expect(screen.queryByRole('status')).not.toBeInTheDocument(),
  )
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
  const retry = screen.getByRole('button', { name: 'Retry' })
  retry.focus()
  await user.keyboard('{Enter}')
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
