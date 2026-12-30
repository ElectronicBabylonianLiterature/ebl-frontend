import React, { Fragment } from 'react'
import 'dictionary/ui/display/wordEntry.sass'

function Root({ root }: { root: string }): JSX.Element {
  const radicals = Array.from(root.replace(/'/g, 'ʾ'))
  return (
    <span className="word-entry__root">
      <span className="word-entry__root-mark">√</span>
      {radicals.map((radical, index) => (
        <Fragment key={index}>
          {index > 0 && <span className="word-entry__root-mark">-</span>}
          {radical}
        </Fragment>
      ))}
    </span>
  )
}

export default function WordRoots({
  roots,
}: {
  roots: readonly string[]
}): JSX.Element {
  return (
    <>
      {roots.map((root, index) => (
        <Fragment key={index}>
          {index > 0 && ' or '}
          <Root root={root} />
        </Fragment>
      ))}
    </>
  )
}
