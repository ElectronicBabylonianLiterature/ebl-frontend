import React, { PropsWithChildren } from 'react'
import 'dictionary/ui/display/wordEntry.sass'

export interface WordEntrySectionProps {
  readonly id: string
  readonly title: string
  readonly legacyId?: string
}

export function WordEntrySection({
  id,
  title,
  legacyId,
  children,
}: PropsWithChildren<WordEntrySectionProps>): JSX.Element {
  return (
    <section
      className="word-entry__section"
      id={id}
      aria-labelledby={`${id}-heading`}
    >
      {legacyId && <span id={legacyId} />}
      <h3 className="word-entry__heading" id={`${id}-heading`}>
        <a className="word-entry__anchor" href={`#${id}`}>
          {title}
        </a>
      </h3>
      {children}
    </section>
  )
}

export function WordEntrySubsection({
  id,
  title,
  children,
}: PropsWithChildren<WordEntrySectionProps>): JSX.Element {
  return (
    <div className="word-entry__subsection" id={id}>
      <h4 className="word-entry__subheading">{title}</h4>
      <div className="word-entry__subsection-body">{children}</div>
    </div>
  )
}

export function WordEntryNavigation({
  sections,
}: {
  sections: readonly WordEntrySectionProps[]
}): JSX.Element {
  return (
    <nav className="word-entry__navigation" aria-label="On this page">
      <ul className="word-entry__navigation-list">
        {sections.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`}>{section.title}</a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
