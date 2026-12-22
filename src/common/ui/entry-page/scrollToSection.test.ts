import { scrollToSection } from 'common/ui/entry-page/useEntrySectionState'
import prefersReducedMotion from 'common/utils/prefersReducedMotion'

jest.mock('common/utils/prefersReducedMotion')

function nextFrames(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  )
}

describe('scrollToSection', () => {
  beforeEach(() => {
    ;(prefersReducedMotion as jest.Mock).mockReturnValue(true)
    document.body.innerHTML = ''
  })

  it('makes a plain section focusable and focuses it', async () => {
    const section = document.createElement('section')
    section.id = 'plain'
    document.body.appendChild(section)
    scrollToSection('plain')
    await nextFrames()
    await nextFrames()
    expect(section).toHaveAttribute('tabindex', '-1')
    expect(section).toHaveFocus()
  })

  it('keeps the tab order of an element that is already focusable', async () => {
    const button = document.createElement('button')
    button.id = 'focusable'
    button.setAttribute('tabindex', '0')
    document.body.appendChild(button)
    scrollToSection('focusable')
    await nextFrames()
    await nextFrames()
    expect(button).toHaveAttribute('tabindex', '0')
    expect(button).toHaveFocus()
  })

  it('leaves the focus alone once cancelled', async () => {
    const section = document.createElement('section')
    section.id = 'cancelled'
    document.body.appendChild(section)
    scrollToSection('cancelled')()
    await nextFrames()
    await nextFrames()
    expect(section).not.toHaveFocus()
  })

  it('does nothing when the target does not exist', async () => {
    scrollToSection('missing')
    await nextFrames()
    await nextFrames()
    expect(document.body).toHaveFocus()
  })

  it('keeps the focus on an element inside the section', async () => {
    const section = document.createElement('section')
    section.id = 'with-focus'
    const link = document.createElement('a')
    link.href = '/somewhere'
    section.appendChild(link)
    document.body.appendChild(section)
    link.focus()
    scrollToSection('with-focus')
    await nextFrames()
    await nextFrames()
    expect(link).toHaveFocus()
    expect(link.scrollIntoView).toHaveBeenCalledWith({
      behavior: 'auto',
      block: 'center',
    })
  })
})
