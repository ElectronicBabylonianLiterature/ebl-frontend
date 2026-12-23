import { useCallback, useLayoutEffect, useState } from 'react'
import useAnnotationAccess from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationAccess'
const buttonY = 89
const buttonEscape = 27
const buttonShift = 16

function isShortcut(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.repeat || event.isComposing) return false
  if (event.altKey || event.ctrlKey || event.metaKey) return false
  return !(
    event.target instanceof HTMLElement &&
    event.target.closest(
      'input,textarea,select,[contenteditable],[role="dialog"]',
    )
  )
}

export default function useAnnotationKeyboardShortcuts({
  reset,
}: {
  reset: () => void
}): {
  isChangeExistingModeButtonPressed: boolean
  isDisableAnnotating: boolean
} {
  const [
    isChangeExistingModeButtonPressed,
    setIsChangeExistingModeButtonPressed,
  ] = useState(false)
  const [isDisableAnnotating, setIsDisableAnnotating] = useState(false)
  const authorized = useAnnotationAccess()

  const onPressingDown = useCallback(
    (event: KeyboardEvent): void => {
      if (!isShortcut(event)) return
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
    },
    [reset, setIsChangeExistingModeButtonPressed, setIsDisableAnnotating],
  )

  const onReleaseButton = useCallback(
    (event: KeyboardEvent): void => {
      if (event.keyCode === buttonY) {
        setIsChangeExistingModeButtonPressed(false)
      } else if (event.keyCode === buttonShift) {
        setIsDisableAnnotating(false)
      }
    },
    [setIsChangeExistingModeButtonPressed],
  )

  useLayoutEffect(() => {
    const release = (): void => {
      setIsChangeExistingModeButtonPressed(false)
      setIsDisableAnnotating(false)
    }
    if (!authorized) {
      release()
      return
    }
    window.addEventListener('blur', release)
    document.addEventListener('keydown', onPressingDown, false)
    document.addEventListener('keyup', onReleaseButton, false)
    return (): void => {
      window.removeEventListener('blur', release)
      document.removeEventListener('keydown', onPressingDown, false)
      document.removeEventListener('keyup', onReleaseButton, false)
    }
  }, [authorized, onPressingDown, onReleaseButton])

  return { isChangeExistingModeButtonPressed, isDisableAnnotating }
}
