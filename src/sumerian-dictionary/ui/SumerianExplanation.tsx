import React, { useRef, useState } from 'react'
import _ from 'lodash'
import classNames from 'classnames'

export interface Explanation {
  readonly id: string
  readonly label: string
  readonly text: string
}

export interface ExplanationDisclosure {
  readonly regionId: string
  readonly open: Explanation | null
  readonly toggle: (explanation: Explanation, button: HTMLButtonElement) => void
  readonly closeOnEscape: (keyboardEvent: React.KeyboardEvent) => void
}

export function useExplanationDisclosure(): ExplanationDisclosure {
  const [regionId] = useState(() => _.uniqueId('SumerianExplanation-'))
  const [open, setOpen] = useState<Explanation | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)

  function toggle(explanation: Explanation, button: HTMLButtonElement): void {
    opener.current = button
    setOpen(open?.id === explanation.id ? null : explanation)
  }

  function closeOnEscape(keyboardEvent: React.KeyboardEvent): void {
    if (keyboardEvent.key === 'Escape' && open) {
      setOpen(null)
      opener.current?.focus()
    }
  }

  return { regionId, open, toggle, closeOnEscape }
}

export function ExplanationButton({
  explanation,
  disclosure,
  warning = false,
}: {
  explanation: Explanation
  disclosure: ExplanationDisclosure
  warning?: boolean
}): JSX.Element {
  const expanded = disclosure.open?.id === explanation.id
  return (
    <button
      type="button"
      className={classNames('SumerianDictionary__info', {
        'SumerianDictionary__info--warning': warning,
      })}
      title={warning ? explanation.text : undefined}
      aria-label={`About ${explanation.label}`}
      aria-expanded={expanded}
      aria-controls={expanded ? disclosure.regionId : undefined}
      onClick={(clickEvent): void =>
        disclosure.toggle(explanation, clickEvent.currentTarget)
      }
    >
      {warning ? (
        <i className="fas fa-exclamation-triangle" aria-hidden="true" />
      ) : (
        <span aria-hidden="true">i</span>
      )}
    </button>
  )
}

export function ExplanationArea({
  disclosure,
  className,
  children,
}: {
  disclosure: ExplanationDisclosure
  className?: string
  children: React.ReactNode
}): JSX.Element {
  return (
    <div className={className} onKeyDown={disclosure.closeOnEscape}>
      {children}
      <div role="status">
        {disclosure.open && (
          <p
            id={disclosure.regionId}
            role="note"
            aria-label={`About ${disclosure.open.label}`}
            className="SumerianDictionary__explanation"
          >
            {disclosure.open.text}{' '}
            <span className="SumerianDictionary__explanation-hint">
              (Esc closes)
            </span>
          </p>
        )}
      </div>
    </div>
  )
}
