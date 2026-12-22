import { readFileSync } from 'fs'
import { runInNewContext } from 'vm'
import { renderHook, waitFor } from '@testing-library/react'
import type EXIF from 'exif-js'
import useExifArtist from 'fragmentarium/ui/images/useExifArtist'

const onePixelJpegWithArtist = Uint8Array.from(
  atob(
    '/9j/4QAqRXhpZgAASUkqAAgAAAABADsBAgAIAAAAGgAAAAAAAABNw7xsbGVyAP/bAEMAAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAf/AAAsIAAEAAQEBEQD/xAAmAAEAAAAAAAAAAAAAAAAAAAAAEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAA/AD//2Q==',
  ),
  (byte: string): number => byte.charCodeAt(0),
)

test('reads the UTF-8 Artist from a JPEG blob', async (): Promise<void> => {
  const photo = new Blob([onePixelJpegWithArtist], { type: 'image/jpeg' })
  const { result } = renderHook(() => useExifArtist(photo))
  await waitFor(() => expect(result.current).toBe('Müller'))
})

test('the installed EXIF parser reads Artist in strict mode', (): void => {
  const source = readFileSync(require.resolve('exif-js'), 'utf8')
  const context: { EXIF?: typeof EXIF } = {}
  runInNewContext(`"use strict";\n${source}`, context)
  const tags = context.EXIF?.readFromBinaryFile(onePixelJpegWithArtist.buffer)
  expect(tags).toHaveProperty('Artist', 'M\xc3\xbcller')
})
