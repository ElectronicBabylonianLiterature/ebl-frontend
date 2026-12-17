import { useCallback, useEffect, useState } from 'react'
const buttonY = 89
const buttonEscape = 27
const buttonShift = 16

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

  const onPressingDown = useCallback(
    (event: KeyboardEvent): void => {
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

  useEffect(() => {
    document.addEventListener('keydown', onPressingDown, false)
    document.addEventListener('keyup', onReleaseButton, false)
    return (): void => {
      document.removeEventListener('keydown', onPressingDown, false)
      document.removeEventListener('keyup', onReleaseButton, false)
    }
  }, [onPressingDown, onReleaseButton])

  return { isChangeExistingModeButtonPressed, isDisableAnnotating }
}
