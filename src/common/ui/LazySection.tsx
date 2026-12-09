import React, { ReactNode } from 'react'
import useNearViewport from 'common/hooks/useNearViewport'

export const LAZY_SECTION_ROOT_MARGIN = '400px'

export default function LazySection({
  children,
  placeholder,
  eager = false,
  rootMargin = LAZY_SECTION_ROOT_MARGIN,
}: {
  children: ReactNode
  placeholder: ReactNode
  eager?: boolean
  rootMargin?: string
}): JSX.Element {
  const { containerRef, isNearViewport } = useNearViewport(rootMargin)
  const isLoaded = eager || isNearViewport
  return (
    <div ref={containerRef} className="lazy-section">
      {isLoaded ? children : placeholder}
    </div>
  )
}
