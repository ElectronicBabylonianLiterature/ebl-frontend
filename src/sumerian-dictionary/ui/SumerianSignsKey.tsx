import React from 'react'

export default function SumerianSignsKey(): JSX.Element {
  return (
    <ul className="SumerianDictionary__signs-key" aria-label="Key to the signs">
      <li>
        <span className="SumerianDictionary__key-chip" aria-hidden="true">
          x
        </span>{' '}
        dashed: no sign on the tablet, or one only some witnesses write
      </li>
      <li>
        <span className="SumerianDictionary__translit" aria-hidden="true">
          <span className="SumerianDictionary__sandhi">m</span>e
        </span>{' '}
        faint: a sound Attinger brackets
      </li>
      <li>
        <span className="SumerianDictionary__gloss-label">gloss</span>{' '}
        pronunciation gloss
      </li>
      <li>
        <i
          className="fas fa-exclamation-triangle SumerianDictionary__warning-icon"
          aria-hidden="true"
        />{' '}
        known-wrong character
      </li>
      <li>
        <span className="SumerianDictionary__info" aria-hidden="true">
          i
        </span>{' '}
        explains a sign or spelling
      </li>
    </ul>
  )
}
