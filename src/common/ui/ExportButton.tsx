import React, {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
} from 'react'
import { createPortal } from 'react-dom'
import { Alert, Button, Dropdown } from 'react-bootstrap'
import { LoadingStatus } from 'common/ui/Spinner'
import usePromiseEffect from 'common/hooks/usePromiseEffect'
import { applyWhenNotAborted } from 'common/utils/applyWhenCurrent'

type PrepareExport = (
  container: JQuery,
  signal: AbortSignal,
) => Promise<() => void>

type Props = {
  format: 'Word' | 'PDF'
  load: () => Promise<PrepareExport>
  children: React.ReactNode
}

const FeedbackHost = createContext<HTMLDivElement | null>(null)

function observeModalState(notify: () => void): () => void {
  const observer = new MutationObserver(notify)
  observer.observe(document.body, { attributeFilter: ['class'] })
  return () => observer.disconnect()
}

function ExportFeedback({
  children,
}: React.PropsWithChildren): JSX.Element | null {
  const modalOpen = useSyncExternalStore(observeModalState, () =>
    document.body.classList.contains('modal-open'),
  )
  return modalOpen ? null : <>{children}</>
}

export function ExportFeedbackProvider({
  children,
}: React.PropsWithChildren): JSX.Element {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  return (
    <FeedbackHost.Provider value={host}>
      {children}
      {createPortal(
        <div
          ref={setHost}
          className="toast-container position-fixed bottom-0 start-50 translate-middle-x"
        />,
        document.body,
      )}
    </FeedbackHost.Provider>
  )
}

async function runExport(
  load: Props['load'],
  signal: AbortSignal,
): Promise<void> {
  const [{ default: $ }, prepare] = await Promise.all([
    import('jquery'),
    load(),
  ])
  if (signal.aborted) return
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  Object.assign(host.style, {
    position: 'fixed',
    top: '0',
    left: '-10000px',
    visibility: 'hidden',
  })
  const container = document.createElement('div')
  host.appendChild(container)
  document.body.appendChild(host)
  const remove = (): void => host.remove()
  signal.addEventListener('abort', remove, { once: true })
  try {
    const save = await prepare($(container), signal)
    if (!signal.aborted) save()
  } finally {
    signal.removeEventListener('abort', remove)
    remove()
  }
}

export default function ExportButton({
  format,
  load,
  children,
}: Props): JSX.Element {
  const host = useContext(FeedbackHost)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [runDownload] = usePromiseEffect()

  function download(): void {
    setLoading(true)
    setError(null)
    runDownload((signal) =>
      applyWhenNotAborted(() => runExport(load, signal), signal, {
        onSuccess: () => setLoading(false),
        onError: (failure) => {
          setError(failure)
          setLoading(false)
        },
      }),
    )
  }

  const feedback = loading ? (
    <div className="bg-body border rounded shadow p-3 mb-2">
      <LoadingStatus>Preparing {format} download…</LoadingStatus>
    </div>
  ) : (
    error && (
      <Alert
        className="pe-auto text-break"
        variant="danger"
        dismissible
        onClose={() => setError(null)}
      >
        <strong>{format} download failed</strong>
        <div>{error.message}</div>
        <Button variant="danger" onClick={download}>
          Retry
        </Button>
      </Alert>
    )
  )

  return (
    <>
      <Dropdown.Item as="button" disabled={loading} onClick={download}>
        {children}
      </Dropdown.Item>
      {feedback && (
        <ExportFeedback>
          {host ? createPortal(feedback, host) : feedback}
        </ExportFeedback>
      )}
    </>
  )
}
