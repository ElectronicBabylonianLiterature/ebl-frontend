import { useEffect, useState } from 'react'
import EXIF from 'exif-js'

function decodeArtist(value: string): string {
  const bytes = Uint8Array.from(value.split(''), (character) => {
    const code = character.charCodeAt(0)
    return code <= 255 ? code : 63
  })
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)
}

export default function useExifArtist(photo?: Blob): string | undefined {
  const [artist, setArtist] = useState<string>()
  useEffect(() => {
    let current = true
    setArtist(undefined)
    if (photo) {
      EXIF.getData(photo as never, function (this: unknown) {
        const value: unknown = EXIF.getTag(this, 'Artist')
        if (current && typeof value === 'string') {
          setArtist(decodeArtist(value))
        }
      })
    }
    return (): void => {
      current = false
    }
  }, [photo])
  return artist
}
