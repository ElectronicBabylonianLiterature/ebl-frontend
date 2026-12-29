import React, {
  createContext,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react'
import { createPortal } from 'react-dom'
import { Alert, Button, Dropdown } from 'react-bootstrap'
import Spinner from 'common/ui/Spinner'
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

type FeedbackHosts = {
  progress: HTMLDivElement | null
  alerts: HTMLDivElement | null
}

const FeedbackHost = createContext<FeedbackHosts>({
  progress: null,
  alerts: null,
})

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
  const [progress, setProgress] = useState<HTMLDivElement | null>(null)
  const [alerts, setAlerts] = useState<HTMLDivElement | null>(null)
  const hosts = useMemo(() => ({ progress, alerts }), [progress, alerts])
  return (
    <FeedbackHost.Provider value={hosts}>
      {children}
      {createPortal(
        <div
          ref={setAlerts}
          className="toast-container position-fixed bottom-0 start-50 translate-middle-x"
        >
          <div role="status" aria-atomic="false" ref={setProgress} />
        </div>,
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
  const hosts = useContext(FeedbackHost)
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

  const progress = loading && (
    <ExportFeedback>
      <div className="bg-body border rounded shadow p-3 mb-2">
        <Spinner>Preparing {format} download…</Spinner>
      </div>
    </ExportFeedback>
  )
  const failure = error && (
    <ExportFeedback>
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
    </ExportFeedback>
  )

  return (
    <>
      <Dropdown.Item as="button" disabled={loading} onClick={download}>
        {children}
      </Dropdown.Item>
      {hosts.progress ? (
        createPortal(progress, hosts.progress)
      ) : (
        <div role="status">{progress}</div>
      )}
      {hosts.alerts ? createPortal(failure, hosts.alerts) : failure}
    </>
  )
}
