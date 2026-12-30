import { act, within } from '@testing-library/react'

type IntersectionCallback = (
  entries: IntersectionObserverEntry[],
  observer: IntersectionObserver,
) => void

export class MockIntersectionObserver implements IntersectionObserver {
  static instances: MockIntersectionObserver[] = []

  readonly root: Element | null = null
  readonly rootMargin: string
  readonly thresholds: ReadonlyArray<number> = []
  readonly callback: IntersectionCallback
  readonly observedElements: Element[] = []

  constructor(
    callback: IntersectionCallback,
    options?: IntersectionObserverInit,
  ) {
    this.callback = callback
    this.rootMargin = options?.rootMargin ?? ''
    MockIntersectionObserver.instances.push(this)
  }

  observe(element: Element): void {
    this.observedElements.push(element)
  }

  unobserve(element: Element): void {
    const index = this.observedElements.indexOf(element)
    if (index !== -1) {
      this.observedElements.splice(index, 1)
    }
  }

  disconnect(): void {
    this.observedElements.length = 0
  }

  takeRecords(): IntersectionObserverEntry[] {
    return []
  }
}

export function installMockIntersectionObserver(): void {
  MockIntersectionObserver.instances = []
  window.IntersectionObserver =
    MockIntersectionObserver as typeof IntersectionObserver
}

export function triggerIntersection(
  visibility: {
    readonly id: string
    readonly isIntersecting: boolean
    readonly top?: number
  }[],
): void {
  const observer =
    MockIntersectionObserver.instances[
      MockIntersectionObserver.instances.length - 1
    ]
  const entries = visibility.map(
    ({ id, isIntersecting, top = 0 }) =>
      ({
        target: { id } as Element,
        isIntersecting,
        boundingClientRect: { top } as DOMRectReadOnly,
      }) as IntersectionObserverEntry,
  )
  observer.callback(entries, observer)
}

function observerOf(element: Element): MockIntersectionObserver | undefined {
  return MockIntersectionObserver.instances.find((instance) =>
    instance.observedElements.includes(element),
  )
}

export function observedElementContaining(text: string): Element {
  const element = MockIntersectionObserver.instances
    .flatMap((instance) => instance.observedElements)
    .find(
      (observed) => within(observed as HTMLElement).queryByText(text) !== null,
    )
  if (!element) {
    throw new Error(`No observed element contains the text "${text}".`)
  }
  return element
}

export function isObserved(element: Element): boolean {
  return observerOf(element) !== undefined
}

export function rootMarginOf(element: Element): string | undefined {
  return observerOf(element)?.rootMargin
}

export function reportIntersectionOf(
  element: Element,
  isIntersecting = true,
): void {
  const observer = observerOf(element)
  if (!observer) {
    throw new Error('The element is not observed.')
  }
  act(() => {
    observer.callback(
      [
        {
          target: element,
          isIntersecting,
          intersectionRatio: isIntersecting ? 1 : 0,
        } as IntersectionObserverEntry,
      ],
      observer,
    )
  })
}
