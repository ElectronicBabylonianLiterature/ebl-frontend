import React from 'react'
import { render, screen } from '@testing-library/react'
import LazySection from 'common/ui/LazySection'
import {
  MockIntersectionObserver,
  isObserved,
  observedElementContaining,
  reportIntersectionOf,
  rootMarginOf,
} from 'test-support/intersectionObserverMock'

let contentRenders = 0

function Content(): JSX.Element {
  contentRenders += 1
  return <p>Loaded content</p>
}

function renderLazySection(eager?: boolean): void {
  render(
    <LazySection eager={eager} placeholder={<p>Placeholder</p>}>
      <Content />
    </LazySection>,
  )
}

describe('with IntersectionObserver', () => {
  const originalIntersectionObserver = window.IntersectionObserver

  beforeEach(() => {
    contentRenders = 0
    MockIntersectionObserver.instances = []
    window.IntersectionObserver =
      MockIntersectionObserver as typeof IntersectionObserver
  })

  afterEach(() => {
    window.IntersectionObserver = originalIntersectionObserver
  })

  it('shows the placeholder and does not mount the content', () => {
    renderLazySection()

    expect(screen.getByText('Placeholder')).toBeInTheDocument()
    expect(screen.queryByText('Loaded content')).not.toBeInTheDocument()
    expect(contentRenders).toBe(0)
  })

  it('observes the section with a margin around the viewport', () => {
    renderLazySection()
    const section = observedElementContaining('Placeholder')

    expect(rootMarginOf(section)).toBe('400px')
  })

  it('keeps the placeholder while the section is far from the viewport', () => {
    renderLazySection()
    reportIntersectionOf(observedElementContaining('Placeholder'), false)

    expect(screen.getByText('Placeholder')).toBeInTheDocument()
    expect(contentRenders).toBe(0)
  })

  it('mounts the content once the section approaches the viewport', () => {
    renderLazySection()
    const section = observedElementContaining('Placeholder')
    reportIntersectionOf(section)

    expect(screen.getByText('Loaded content')).toBeInTheDocument()
    expect(screen.queryByText('Placeholder')).not.toBeInTheDocument()
    expect(isObserved(section)).toBe(false)
  })

  it('mounts the content at once when eager', () => {
    renderLazySection(true)

    expect(screen.getByText('Loaded content')).toBeInTheDocument()
    expect(screen.queryByText('Placeholder')).not.toBeInTheDocument()
  })
})

describe('without IntersectionObserver', () => {
  it('mounts the content at once', () => {
    expect(window.IntersectionObserver).toBeUndefined()
    renderLazySection()

    expect(screen.getByText('Loaded content')).toBeInTheDocument()
    expect(screen.queryByText('Placeholder')).not.toBeInTheDocument()
  })
})
