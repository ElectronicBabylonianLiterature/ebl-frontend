import React, { useLayoutEffect, useRef, useState } from 'react'
import { SignImageAccess } from 'signs/ui/display/signImageAccess'
import { accessDenied } from 'http/mediaErrors'
import { Button } from 'react-bootstrap'
import {
  CroppedAnnotation,
  SignImagePage,
} from 'signs/domain/CroppedAnnotation'

type PageState = 'idle' | 'loading' | 'loaded' | 'failed'

function useSignImagePage(first: SignImagePage): SignImagePage & {
  state: PageState
  loadMore: () => Promise<void>
} {
  const deny = React.useContext(SignImageAccess)
  const [{ items, more }, setPage] = useState(first)
  const [state, setState] = useState<PageState>('idle')
  const request = useRef<AbortController>()
  useLayoutEffect(() => () => request.current?.abort(), [])

  async function loadMore(): Promise<void> {
    if (!more || request.current) return
    const controller = new AbortController()
    request.current = controller
    setState('loading')
    try {
      const next = await more(controller.signal)
      if (!controller.signal.aborted) {
        setPage({ items: [...items, ...next.items], more: next.more })
        setState('loaded')
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        if (accessDenied(error) && deny) deny()
        else setState('failed')
      }
    } finally {
      request.current = undefined
    }
  }

  return { items, more, state, loadMore }
}

export default function PagedSignImages({
  first,
  itemName,
  children,
}: {
  first: SignImagePage
  itemName: 'sign image' | 'variant'
  children: (items: CroppedAnnotation[]) => JSX.Element
}): JSX.Element {
  const { items, more, state, loadMore } = useSignImagePage(first)
  const button = useRef<HTMLButtonElement>(null)
  const status = useRef<HTMLSpanElement>(null)
  const subject = `${itemName}s`
  const unit = items.length === 1 ? itemName : subject
  const loading = state === 'loading'
  const failed = state === 'failed'

  useLayoutEffect(() => {
    const message = status.current
    if (loading || !message || document.activeElement !== message) return
    if (button.current) button.current.focus()
    else message.scrollIntoView({ block: 'nearest' })
  }, [loading, items, failed])

  function activate(): void {
    if (document.activeElement === button.current) {
      status.current?.focus({ preventScroll: true })
    }
    void loadMore()
  }

  return (
    <>
      {children(items)}
      {failed && (
        <div role="alert">Could not load more {subject}. Please retry.</div>
      )}
      {more && (
        <Button
          ref={button}
          variant="outline-primary"
          disabled={loading}
          hidden={loading}
          onClick={activate}
        >
          Load more {subject}
          {failed && <span className="visually-hidden"> (retry)</span>}
        </Button>
      )}
      {first.more && (
        <span
          ref={status}
          role="status"
          aria-live="polite"
          tabIndex={-1}
          className={
            loading ? 'focus-ring' : 'visually-hidden-focusable focus-ring'
          }
        >
          {loading && `Loading more ${subject}…`}
          {state === 'loaded' && `${items.length} ${unit} loaded.`}
          {state === 'loaded' && !more && ' All pages loaded.'}
        </span>
      )}
    </>
  )
}
