import React, { PropsWithChildren, useId } from 'react'
import { OverlayTrigger, Popover } from 'react-bootstrap'

export default function HelpButton({
  label,
  children,
}: PropsWithChildren<{ label: string }>): JSX.Element {
  const id = useId()
  return (
    <OverlayTrigger
      placement="auto-start"
      trigger={['hover', 'focus']}
      overlay={
        <Popover id={id} className="search-form__popover">
          <Popover.Body>{children}</Popover.Body>
        </Popover>
      }
    >
      <button
        type="button"
        className="search-form__help"
        aria-label={`Help: ${label}`}
      >
        <i className="fas fa-info-circle" aria-hidden="true" />
      </button>
    </OverlayTrigger>
  )
}
