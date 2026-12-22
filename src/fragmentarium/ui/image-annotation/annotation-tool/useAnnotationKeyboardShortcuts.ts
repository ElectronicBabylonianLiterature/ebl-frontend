import { useContext, useEffect, useLayoutEffect, useState } from 'react'
import _ from 'lodash'
import { isSessionRenewalUnresolved } from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import Annotation from 'fragmentarium/domain/annotation'

const buttonY = 89
const buttonEscape = 27
const buttonShift = 16

export function useAnnotationShortcutsPaused(): boolean {
  return isSessionRenewalUnresolved(useContext(SessionContext))
}

export function shouldIgnoreAnnotationShortcut(event: KeyboardEvent): boolean {
  const { target } = event
  if (event.defaultPrevented || event.isComposing) return true
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      Boolean(
        target.closest(
          'input, textarea, select, [contenteditable], [role="textbox"]',
        ),
      ))
  )
}

function useUnsavedAnnotationWarning(
  annotations: readonly Annotation[],
  savedAnnotations: readonly Annotation[],
): void {
  useEffect(() => {
    if (_.isEqual(savedAnnotations, annotations)) {
      return
    }

    function warnBeforeUnload(event: BeforeUnloadEvent): void {
      event.preventDefault()
      event.returnValue = false
    }

    window.addEventListener('beforeunload', warnBeforeUnload, true)
    return (): void => {
      window.removeEventListener('beforeunload', warnBeforeUnload, true)
    }
  }, [annotations, savedAnnotations])
}

export default function useAnnotationKeyboardShortcuts({
  reset,
  annotations,
  savedAnnotations,
}: {
  reset: () => void
  annotations: readonly Annotation[]
  savedAnnotations: readonly Annotation[]
}): {
  isChangeExistingModeButtonPressed: boolean
  isDisableAnnotating: boolean
} {
  const paused = useAnnotationShortcutsPaused()
  const [
    isChangeExistingModeButtonPressed,
    setIsChangeExistingModeButtonPressed,
  ] = useState(false)
  const [isDisableAnnotating, setIsDisableAnnotating] = useState(false)

  useLayoutEffect(() => {
    if (paused) {
      setIsChangeExistingModeButtonPressed(false)
      setIsDisableAnnotating(false)
      return
    }

    function onKeyDown(event: KeyboardEvent): void {
      if (shouldIgnoreAnnotationShortcut(event)) return
      switch (event.keyCode) {
        case buttonEscape:
          reset()
          break
        case buttonY:
          setIsChangeExistingModeButtonPressed(true)
          break
        case buttonShift:
          setIsDisableAnnotating(true)
          break
        default:
          break
      }
    }

    function onKeyUp(event: KeyboardEvent): void {
      if (event.keyCode === buttonY) {
        setIsChangeExistingModeButtonPressed(false)
      } else if (event.keyCode === buttonShift) {
        setIsDisableAnnotating(false)
      }
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('keyup', onKeyUp)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('keyup', onKeyUp)
    }
  }, [paused, reset])

  useUnsavedAnnotationWarning(annotations, savedAnnotations)

  return { isChangeExistingModeButtonPressed, isDisableAnnotating }
}
