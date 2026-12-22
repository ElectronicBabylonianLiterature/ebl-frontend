import React, { useState } from 'react'
import _ from 'lodash'
import classNames from 'classnames'

export default function SumerianDictionaryAbout({
  children,
}: {
  children: React.ReactNode
}): JSX.Element {
  const [contentId] = useState(() => _.uniqueId('SumerianDictionaryAbout-'))
  const [open, setOpen] = useState(false)
  return (
    <div className="SumerianDictionary__about">
      <button
        type="button"
        className="SumerianDictionary__about-toggle"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={(): void => setOpen(!open)}
      >
        About this dictionary
      </button>
      <div
        id={contentId}
        role="region"
        aria-label="About this dictionary"
        className={classNames('SumerianDictionary__about-content', {
          'SumerianDictionary__about-content--open': open,
        })}
      >
        {children}
      </div>
    </div>
  )
}
