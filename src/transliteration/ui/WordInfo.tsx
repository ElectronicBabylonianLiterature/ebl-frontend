import classNames from 'classnames'
import React from 'react'
import { PropsWithChildren } from 'react'
import {
  AnyWord,
  Token,
  isUncheckedMachineLemma,
} from 'transliteration/domain/token'
import { Overlay, Popover } from 'react-bootstrap'
import { useDictionary } from 'dictionary/ui/dictionary-context'

import 'transliteration/ui/WordInfo.sass'
import { LineGroup } from 'transliteration/ui/LineGroup'
import LemmaInfo from 'transliteration/ui/WordInfoLemmas'
import { isAnyWord } from 'transliteration/domain/type-guards'
import { TokenActionWrapperProps } from 'transliteration/ui/LineAccumulator'
import {
  LineLemmasContext,
  useLineLemmasContext,
} from 'transliteration/ui/LineLemmasContext'
import RouterLinkModeContext from 'common/ui/RouterLinkModeContext'

export function VariantAlignmentIndicator({
  children,
  token,
}: {
  children: React.ReactNode
  token: Token
}): JSX.Element {
  return (
    <>
      {children}
      {isAnyWord(token) &&
      (token.hasVariantAlignment || token.hasOmittedAlignment) ? (
        <sup className="word-info__variant-alignment-indicator">‡</sup>
      ) : null}
    </>
  )
}

export function PopoverTitle({
  children,
  id,
  onClose,
}: {
  children?: React.ReactNode | undefined
  id?: string
  onClose?: () => void
}): JSX.Element {
  return (
    <Popover.Header className={onClose && 'word-info__popover-header'}>
      <span id={id} className={'word-info__header'}>
        {children}
      </span>
      {onClose && (
        <button
          type="button"
          className="btn-close"
          aria-label="Close word information"
          onClick={onClose}
        />
      )}
    </Popover.Header>
  )
}

export function hasLemma(token: Token): token is AnyWord {
  return isAnyWord(token) && token.uniqueLemma.length > 0
}

function isSelectingTriggerText(trigger: HTMLSpanElement): boolean {
  const selection = trigger.ownerDocument.getSelection()
  return (
    selection?.isCollapsed === false &&
    selection.getRangeAt(0).intersectsNode(trigger)
  )
}

function handleTabAtPopoverBoundary(
  event: React.KeyboardEvent<HTMLDivElement>,
  close: () => void,
): void {
  if (event.key !== 'Tab') {
    return
  }
  const dialog = event.currentTarget
  const actions = dialog.querySelectorAll('button:not(:disabled), a[href]')
  if (
    event.shiftKey &&
    (event.target === dialog || event.target === actions[0])
  ) {
    event.preventDefault()
    close()
  } else if (!event.shiftKey && event.target === actions[actions.length - 1]) {
    close()
  }
}

function LemmaProvenanceNote({
  token,
}: {
  token: AnyWord
}): JSX.Element | null {
  const provenance = token.lemmaProvenance
  if (!provenance) {
    return null
  }
  return (
    <p className="word-info__provenance">
      {provenance.source === 'MACHINE'
        ? 'Lemma set by a program, not yet checked.'
        : 'Lemma proposed by a program and confirmed.'}
    </p>
  )
}

function LemmaInfoPopover({
  token,
  children,
  lineGroup,
}: PropsWithChildren<{
  token: AnyWord
  lineGroup?: LineGroup
}>): JSX.Element {
  const dictionary = useDictionary()
  const { lemmaMap, lemmaSetter } = useLineLemmasContext()
  const [show, setShow] = React.useState(false)
  const triggerRef = React.useRef<HTMLSpanElement>(null)
  const spacePressed = React.useRef(false)
  const popoverId = `word-info-${React.useId()}`
  const titleId = `${popoverId}-title`
  const toggle = (): void => setShow((previous) => !previous)
  const close = React.useCallback((): void => {
    setShow(false)
    triggerRef.current?.focus()
  }, [])

  const dismissWithEscape = (event: React.KeyboardEvent): void => {
    if (show && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }

  const handleTriggerClick = (
    event: React.MouseEvent<HTMLSpanElement>,
  ): void => {
    const trigger = event.currentTarget
    if (event.detail > 0 && isSelectingTriggerText(trigger)) {
      return
    }
    trigger.focus({ preventScroll: true })
    toggle()
  }

  const handleTriggerKeyDown = (event: React.KeyboardEvent): void => {
    dismissWithEscape(event)
    if (event.key === ' ') {
      event.preventDefault()
      spacePressed.current = true
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      toggle()
    }
  }

  const handleTriggerKeyUp = (event: React.KeyboardEvent): void => {
    if (event.key === ' ' && spacePressed.current) {
      event.preventDefault()
      spacePressed.current = false
      toggle()
    }
  }

  const handlePopoverKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
  ): void => {
    dismissWithEscape(event)
    handleTabAtPopoverBoundary(event, close)
  }

  const popover = (
    <Popover
      id={popoverId}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      className="word-info__popover"
      onKeyDown={handlePopoverKeyDown}
    >
      <PopoverTitle id={titleId} onClose={close}>
        {children}
      </PopoverTitle>
      <Popover.Body>
        <LemmaProvenanceNote token={token} />
        <LineLemmasContext.Provider value={{ lemmaMap, lemmaSetter }}>
          <LemmaInfo
            word={token}
            dictionary={dictionary}
            manuscriptLines={lineGroup?.manuscriptLines}
          />
        </LineLemmasContext.Provider>
      </Popover.Body>
    </Popover>
  )

  return (
    <span className={'word-info__wrapper'}>
      <span
        role="button"
        tabIndex={0}
        ref={triggerRef}
        className={classNames('word-info__trigger', {
          'word-info__trigger--machine-lemma': isUncheckedMachineLemma(token),
        })}
        aria-haspopup="dialog"
        aria-expanded={show}
        aria-controls={show ? popoverId : undefined}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        onKeyUp={handleTriggerKeyUp}
        onBlur={() => {
          spacePressed.current = false
        }}
      >
        <VariantAlignmentIndicator token={token}>
          {children}
        </VariantAlignmentIndicator>
      </span>
      <Overlay
        show={show}
        target={triggerRef.current}
        rootClose
        placement="top"
        onHide={(): void => setShow(false)}
        onEnter={(node: HTMLElement): void => {
          if (node.ownerDocument.activeElement === triggerRef.current) {
            node.focus({ preventScroll: true })
          }
        }}
      >
        {popover}
      </Overlay>
    </span>
  )
}

export function LemmaPopover({
  token,
  children,
  lineGroup,
}: TokenActionWrapperProps & {
  lineGroup?: LineGroup
}): JSX.Element {
  const useRouterLinks = React.useContext(RouterLinkModeContext)

  if (!useRouterLinks) {
    return (
      <VariantAlignmentIndicator token={token}>
        {children}
      </VariantAlignmentIndicator>
    )
  }

  return hasLemma(token) ? (
    <LemmaInfoPopover token={token} lineGroup={lineGroup}>
      {children}
    </LemmaInfoPopover>
  ) : (
    <VariantAlignmentIndicator token={token}>
      {children}
    </VariantAlignmentIndicator>
  )
}
