import React from 'react'
import { Spinner as BootstrapSpinner } from 'react-bootstrap'

type Props = {
  loading?: boolean
  children?: React.ReactNode
}

export default function Spinner({
  loading = true,
  children,
}: Props): JSX.Element | null {
  return loading ? (
    <>
      <BootstrapSpinner
        className="mr-2"
        aria-label="Spinner"
        as="span"
        animation="border"
        size="sm"
        aria-hidden="true"
      />
      {children || ' Loading...'}
    </>
  ) : null
}

export function LoadingStatus({
  children,
}: React.PropsWithChildren): JSX.Element {
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <span role="status" aria-atomic="true">
      {mounted && <Spinner>{children}</Spinner>}
    </span>
  )
}
