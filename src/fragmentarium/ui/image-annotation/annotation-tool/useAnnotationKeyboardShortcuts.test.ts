import { act, renderHook, RenderHookResult } from '@testing-library/react'
import { createElement } from 'react'
import MemorySession, { renewingSession, Session } from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import Annotation from 'fragmentarium/domain/annotation'
import useAnnotationKeyboardShortcuts from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationKeyboardShortcuts'
import { annotations as annotationFixtures } from 'test-support/test-annotation'

const buttonY = 89
const buttonEscape = 27
const buttonShift = 16
const buttonUnrelated = 65

type Shortcuts = ReturnType<typeof useAnnotationKeyboardShortcuts>

const reset = jest.fn()
const writer = new MemorySession(['read:fragments', 'annotate:fragments'])

function setUp(
  annotations: readonly Annotation[] = [],
  initialSaved: readonly Annotation[] = [],
  getSession: () => Session = () => writer,
): RenderHookResult<Shortcuts, readonly Annotation[]> {
  return renderHook(
    (savedAnnotations: readonly Annotation[]): Shortcuts =>
      useAnnotationKeyboardShortcuts({
        reset,
        annotations,
        savedAnnotations,
      }),
    {
      initialProps: initialSaved,
      wrapper: ({ children }): JSX.Element =>
        createElement(
          SessionContext.Provider,
          { value: getSession() },
          children,
        ),
    },
  )
}

function press(keyCode: number, type: 'keydown' | 'keyup'): void {
  act(() => {
    document.dispatchEvent(new KeyboardEvent(type, { keyCode }))
  })
}

beforeEach(() => jest.clearAllMocks())

describe('key presses', () => {
  it('resets on escape', () => {
    setUp()

    press(buttonEscape, 'keydown')

    expect(reset).toHaveBeenCalled()
  })

  it('enters change-existing mode while Y is held', () => {
    const { result } = setUp()

    press(buttonY, 'keydown')
    expect(result.current.isChangeExistingModeButtonPressed).toBe(true)

    press(buttonY, 'keyup')
    expect(result.current.isChangeExistingModeButtonPressed).toBe(false)
  })

  it('disables annotating while shift is held', () => {
    const { result } = setUp()

    press(buttonShift, 'keydown')
    expect(result.current.isDisableAnnotating).toBe(true)

    press(buttonShift, 'keyup')
    expect(result.current.isDisableAnnotating).toBe(false)
  })

  it('clears held Shift during renewal even if keyup is missed', (): void => {
    let session: Session = writer
    const { result, rerender } = setUp([], [], () => session)
    press(buttonShift, 'keydown')
    expect(result.current.isDisableAnnotating).toBe(true)

    session = renewingSession
    rerender([])
    expect(result.current.isDisableAnnotating).toBe(false)
    press(buttonShift, 'keydown')
    expect(result.current.isDisableAnnotating).toBe(false)
    session = writer
    rerender([])
    expect(result.current.isDisableAnnotating).toBe(false)
  })

  it('ignores an unrelated key', () => {
    const { result } = setUp()

    press(buttonUnrelated, 'keydown')
    press(buttonUnrelated, 'keyup')

    expect(reset).not.toHaveBeenCalled()
    expect(result.current.isChangeExistingModeButtonPressed).toBe(false)
    expect(result.current.isDisableAnnotating).toBe(false)
  })

  it('stops listening once unmounted', () => {
    const { unmount } = setUp()
    unmount()

    press(buttonEscape, 'keydown')

    expect(reset).not.toHaveBeenCalled()
  })
})

describe('leaving the page', () => {
  function dispatchBeforeUnload(): boolean {
    const event = new Event('beforeunload', { cancelable: true })
    act(() => {
      window.dispatchEvent(event)
    })
    return event.defaultPrevented
  }

  it('blocks repeated attempts to leave until unmount', (): void => {
    const { unmount } = setUp(annotationFixtures, [])

    expect(dispatchBeforeUnload()).toBe(true)
    expect(dispatchBeforeUnload()).toBe(true)
    unmount()
    expect(dispatchBeforeUnload()).toBe(false)
  })

  it('stops blocking when a save completes during renewal', (): void => {
    let session: Session = writer
    const { rerender } = setUp(annotationFixtures, [], () => session)
    session = renewingSession
    rerender([])
    expect(dispatchBeforeUnload()).toBe(true)
    expect(dispatchBeforeUnload()).toBe(true)
    rerender([...annotationFixtures])
    expect(dispatchBeforeUnload()).toBe(false)
  })

  it('allows leaving once every annotation is saved', () => {
    const annotations = annotationFixtures
    setUp(annotations, annotations)

    expect(dispatchBeforeUnload()).toBe(false)
  })
})
