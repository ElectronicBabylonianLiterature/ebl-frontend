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

export default function useAnnotationKeyboardShortcuts({
  reset,
  annotations,
  savedAnnotations,
  fragmentNumber,
}: {
  reset: () => void
  annotations: readonly Annotation[]
  savedAnnotations: readonly Annotation[]
  fragmentNumber: string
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

  useEffect(() => {
    const alertUser = (event: BeforeUnloadEvent): boolean | null => {
      if (!_.isEqual(savedAnnotations, annotations)) {
        event.preventDefault()
        return (event.returnValue = false)
      } else {
        return null
      }
    }

    window.addEventListener('beforeunload', alertUser, {
      capture: true,
      once: true,
    })
    return (): void => {
      window.removeEventListener('beforeunload', alertUser, { capture: true })
    }
  }, [annotations, fragmentNumber, savedAnnotations])

  return { isChangeExistingModeButtonPressed, isDisableAnnotating }
}
