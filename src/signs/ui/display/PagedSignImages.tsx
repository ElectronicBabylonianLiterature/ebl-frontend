import React, { useEffect, useRef, useState } from 'react'
import { SignImageAccess } from 'signs/ui/display/signImageAccess'
import { accessDenied } from 'http/mediaErrors'
import { Button } from 'react-bootstrap'
import {
  CroppedAnnotation,
  SignImagePage,
} from 'signs/domain/CroppedAnnotation'

function useSignImagePage(first: SignImagePage) {
  const deny = React.useContext(SignImageAccess)
  const [{ items, more }, setPage] = useState(first)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const request = useRef<AbortController>()
  useEffect(() => () => request.current?.abort(), [])

  async function loadMore(): Promise<void> {
    if (!more || request.current) return
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    setFailed(false)
    try {
      const next = await more(controller.signal)
      if (!controller.signal.aborted) {
        setPage({ items: [...items, ...next.items], more: next.more })
      }
    } catch (error) {
      if (accessDenied(error)) deny?.()
      else if (!controller.signal.aborted) setFailed(true)
    } finally {
      request.current = undefined
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  return { items, more, loading, failed, loadMore }
}

export default function PagedSignImages({
  first,
  label,
  children,
}: {
  first: SignImagePage
  label: string
  children: (items: CroppedAnnotation[]) => JSX.Element
}): JSX.Element {
  const { items, more, loading, failed, loadMore } = useSignImagePage(first)
  return (
    <>
      {children(items)}
      {failed && (
        <div role="alert">Could not load more images. Please retry.</div>
      )}
      {more && (
        <Button variant="outline-primary" disabled={loading} onClick={loadMore}>
          {loading ? 'Loading…' : label}
        </Button>
      )}
    </>
  )
}
