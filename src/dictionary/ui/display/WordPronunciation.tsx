import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from 'react-bootstrap'
import Word from 'dictionary/domain/Word'
import transcriptionsToPhoneticSegments from 'akkadian/application/phonetics/segments'
import { apiUrl } from 'http/ApiClient'

type PronunciationWord = Pick<Word, '_id' | 'lemma'>
type PlaybackState = 'idle' | 'playing' | 'failed'

export function pronunciationIpa(word: PronunciationWord): string | null {
  try {
    const ipa = transcriptionsToPhoneticSegments(word.lemma, {
      ipaProps: { isPharyngealized: true },
    })
      .map((segment) => segment.ipa)
      .join(' ')
    return ipa.trim() ? ipa : null
  } catch {
    return null
  }
}

export function pronunciationUrl(word: PronunciationWord, ipa: string): string {
  return apiUrl(
    `/words/${encodeURIComponent(word._id)}/pronunciation?ipa=${encodeURIComponent(
      ipa,
    )}`,
  )
}

export default function WordPronunciation({
  word,
}: {
  word: PronunciationWord
}): JSX.Element | null {
  const ipa = useMemo(() => pronunciationIpa(word), [word])
  const url = ipa === null ? null : pronunciationUrl(word, ipa)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [state, setState] = useState<PlaybackState>('idle')

  useEffect(() => {
    setState('idle')
    return () => {
      audioRef.current?.pause()
      audioRef.current = null
    }
  }, [url])

  if (url === null) {
    return null
  }

  const getAudio = (): HTMLAudioElement => {
    if (audioRef.current === null) {
      const audio = new Audio(url)
      const update = (next: PlaybackState): void => {
        if (audioRef.current === audio) {
          setState(next)
        }
      }
      audio.addEventListener('ended', () => update('idle'))
      audio.addEventListener('error', () => update('failed'))
      audioRef.current = audio
    }
    return audioRef.current
  }

  const play = (): void => {
    const audio = getAudio()
    audio.currentTime = 0
    setState('playing')
    Promise.resolve(audio.play()).catch(() => {
      if (audioRef.current === audio) {
        setState('failed')
      }
    })
  }

  return (
    <Button
      variant="link"
      className="word-pronunciation"
      active={state === 'playing'}
      disabled={state === 'failed'}
      aria-label="Play pronunciation"
      title={
        state === 'failed'
          ? 'No pronunciation available for this word'
          : 'Synthetic pronunciation (Microsoft Azure neural voice)'
      }
      onClick={play}
    >
      <i className="fas fa-volume-high" aria-hidden="true" />
    </Button>
  )
}
