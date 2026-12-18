import { createContext, useContext, useEffect, useRef } from 'react'

const RetriedRequest = createContext(false)
export default RetriedRequest

export function useRetryFocus() {
  const retried = useContext(RetriedRequest)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (retried && document.activeElement === document.body)
      ref.current?.focus()
  }, [retried])
  return { ref, tabIndex: -1 }
}
