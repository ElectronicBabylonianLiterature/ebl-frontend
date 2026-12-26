import React, { useLayoutEffect, useReducer, useRef } from 'react'
import { FormControl, FormControlProps } from 'react-bootstrap'

/** Text input which replaces what is typed (e.g. sz with š) and keeps the
 * cursor in its place. React resets the cursor to the end of the text whenever
 * the value it writes differs from the typed one. */
export default function ReplacingInput({
  value,
  replace,
  onChange,
  ...props
}: Omit<FormControlProps, 'value' | 'onChange'> & {
  value: string
  replace: (text: string) => string
  onChange: (value: string) => void
}): JSX.Element {
  const input = useRef<HTMLInputElement>(null)
  const cursor = useRef<number | null>(null)
  const [, rerender] = useReducer((count: number) => count + 1, 0)

  useLayoutEffect(() => {
    if (cursor.current !== null) {
      input.current?.setSelectionRange(cursor.current, cursor.current)
      cursor.current = null
    }
  })

  return (
    <FormControl
      {...props}
      ref={input}
      type="text"
      value={value}
      onChange={(event) => {
        const { value: typed, selectionStart } = event.target
        const replaced = replace(typed)
        if (replaced !== typed) {
          const beforeCursor = typed.slice(0, selectionStart ?? typed.length)
          cursor.current = replace(beforeCursor).length
          rerender()
        }
        onChange(replaced)
      }}
    />
  )
}
