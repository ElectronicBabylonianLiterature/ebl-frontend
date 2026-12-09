import React from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import WordPronunciation, {
  pronunciationIpa,
  pronunciationUrl,
} from 'dictionary/ui/display/WordPronunciation'

const word = { _id: 'ṣabātu I', lemma: ['ṣabātu'] }
const label = 'Play pronunciation'

let playSpy: jest.SpyInstance
let pauseSpy: jest.SpyInstance

function lastAudio(): HTMLMediaElement {
  return playSpy.mock.instances[
    playSpy.mock.instances.length - 1
  ] as HTMLMediaElement
}

beforeEach(() => {
  playSpy = jest
    .spyOn(HTMLMediaElement.prototype, 'play')
    .mockImplementation(() => Promise.resolve())
  pauseSpy = jest
    .spyOn(HTMLMediaElement.prototype, 'pause')
    .mockImplementation(() => undefined)
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('pronunciationIpa', () => {
  it('uses the pharyngealised IPA', () => {
    const ipa = pronunciationIpa(word)
    expect(ipa).toContain('sˤa')
  })

  it('returns null when the IPA cannot be computed', () => {
    expect(pronunciationIpa({ _id: 'x', lemma: ['@@@'] })).toBeNull()
  })
})

describe('WordPronunciation', () => {
  it('renders the button with a tooltip', () => {
    render(<WordPronunciation word={word} />)
    const button = screen.getByRole('button', { name: label })
    expect(button).toHaveAttribute(
      'title',
      'Synthetic pronunciation (Microsoft Azure neural voice)',
    )
  })

  it('does not request audio before clicking', () => {
    const audioSpy = jest.spyOn(window, 'Audio')
    render(<WordPronunciation word={word} />)
    expect(audioSpy).not.toHaveBeenCalled()
    expect(playSpy).not.toHaveBeenCalled()
  })

  it('renders nothing when the IPA cannot be computed', () => {
    const { container } = render(
      <WordPronunciation word={{ _id: 'x', lemma: ['@@@'] }} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('plays the pronunciation from the API on click', async () => {
    render(<WordPronunciation word={word} />)
    const button = screen.getByRole('button', { name: label })

    await userEvent.click(button)

    expect(playSpy).toHaveBeenCalledTimes(1)
    const audio = lastAudio()
    const ipa = pronunciationIpa(word) as string
    expect(ipa).toContain('sˤa')
    expect(audio.src).toContain(
      `/words/${encodeURIComponent(
        word._id,
      )}/pronunciation?ipa=${encodeURIComponent(ipa)}`,
    )
    expect(audio.src).toEqual(pronunciationUrl(word, ipa))
    expect(pronunciationUrl(word, ipa)).toEqual(
      `${process.env.REACT_APP_DICTIONARY_API_URL}/words/${encodeURIComponent(
        word._id,
      )}/pronunciation?ipa=${encodeURIComponent(ipa)}`,
    )
    expect(audio.src).toContain(encodeURIComponent('sˤa'))
    expect(button).toHaveClass('active')

    act(() => {
      audio.dispatchEvent(new Event('ended'))
    })
    expect(button).not.toHaveClass('active')
  })

  it('reuses the audio element on subsequent clicks', async () => {
    render(<WordPronunciation word={word} />)
    const button = screen.getByRole('button', { name: label })

    await userEvent.click(button)
    const first = lastAudio()
    act(() => {
      first.dispatchEvent(new Event('ended'))
    })
    await userEvent.click(button)

    expect(playSpy).toHaveBeenCalledTimes(2)
    expect(lastAudio()).toBe(first)
  })

  it('hides the button when the audio fails to load', async () => {
    render(<WordPronunciation word={word} />)

    await userEvent.click(screen.getByRole('button', { name: label }))
    act(() => {
      lastAudio().dispatchEvent(new Event('error'))
    })

    expect(
      screen.queryByRole('button', { name: label }),
    ).not.toBeInTheDocument()
  })

  it('hides the button when play() is rejected', async () => {
    playSpy.mockImplementation(() =>
      Promise.reject(new Error('NotSupportedError')),
    )
    render(<WordPronunciation word={word} />)

    await userEvent.click(screen.getByRole('button', { name: label }))

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: label }),
      ).not.toBeInTheDocument(),
    )
  })

  it('stops playback on unmount', async () => {
    const { unmount } = render(<WordPronunciation word={word} />)
    await userEvent.click(screen.getByRole('button', { name: label }))

    unmount()

    expect(pauseSpy).toHaveBeenCalled()
  })
})
