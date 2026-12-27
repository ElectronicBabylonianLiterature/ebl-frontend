import React from 'react'
import { render } from '@testing-library/react'
import WordRoots from 'dictionary/ui/display/WordRoots'

test.each([
  [['škn'], '√š-k-n'],
  [["kd'"], '√k-d-ʾ'],
  [['kbd', 'kbt'], '√k-b-d or √k-b-t'],
])('shows the roots %p as %s', (roots, expected) => {
  const { container } = render(<WordRoots roots={roots} />)

  expect(container).toHaveTextContent(expected, { normalizeWhitespace: false })
})
