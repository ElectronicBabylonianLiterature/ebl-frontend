import React, { useLayoutEffect, useRef } from 'react'

export default function useFocusLossReport(
  onRemovedWithFocus: () => void,
): React.MutableRefObject<HTMLDivElement | null> {
  const container = useRef<HTMLDivElement | null>(null)
  useLayoutEffect(() => {
    const element = container.current
    return () => {
      if (element?.contains(document.activeElement)) {
        onRemovedWithFocus()
      }
    }
  }, [onRemovedWithFocus])
  return container
}
