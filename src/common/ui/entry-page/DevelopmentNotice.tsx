import React from 'react'
import { Alert } from 'react-bootstrap'

export default function DevelopmentNotice({
  resourceName,
  className,
}: {
  resourceName: string
  className: string
}): JSX.Element {
  return (
    <Alert variant="warning" className={className}>
      The {resourceName} is still under active development: some entries may be
      incomplete or inconsistent.
    </Alert>
  )
}
