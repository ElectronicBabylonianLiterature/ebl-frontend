import React, { useRef, useState } from 'react'
import { CloseButton, OverlayTrigger, Popover } from 'react-bootstrap'
import { OverlayInjectedProps } from 'react-bootstrap/Overlay'
import InlineMarkdown from 'common/ui/InlineMarkdown'
import { signSearchCatalogues } from 'signs/ui/search/signSearchCatalogues'

const popoverId = 'signs-search-catalogue-help'

export function SignsSearchHelp({
  onClose,
  ...props
}: Partial<OverlayInjectedProps> & { onClose: () => void }): JSX.Element {
  return (
    <Popover {...props} id={popoverId} className="signs__help__popover">
      <Popover.Header className="signs__help__header">
        <span>Catalogue abbreviations</span>
        <CloseButton aria-label="Close" onClick={onClose} />
      </Popover.Header>
      <Popover.Body>
        <ul className="signs__help__lists">
          {signSearchCatalogues.map(({ name, label, reference }) => (
            <li className="signs__help__list" key={name}>
              <span className="signs__help__list__label">{label}</span>
              <span className="signs__help__list__reference">
                <InlineMarkdown source={reference} />
              </span>
            </li>
          ))}
        </ul>
      </Popover.Body>
    </Popover>
  )
}

export default function CatalogueHelpButton(): JSX.Element {
  const [show, setShow] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const close = (): void => {
    setShow(false)
    trigger.current?.focus()
  }
  return (
    <OverlayTrigger
      trigger="click"
      placement="bottom"
      rootClose
      show={show}
      onToggle={setShow}
      overlay={(props): JSX.Element =>
        SignsSearchHelp({ ...props, onClose: close })
      }
    >
      <button
        ref={trigger}
        type="button"
        aria-label="Catalogue abbreviations"
        aria-expanded={show}
        aria-controls={show ? popoverId : undefined}
        className="btn btn-link p-0 border-0 align-baseline"
      >
        <i className="fas fa-info-circle" aria-hidden="true" />
      </button>
    </OverlayTrigger>
  )
}
