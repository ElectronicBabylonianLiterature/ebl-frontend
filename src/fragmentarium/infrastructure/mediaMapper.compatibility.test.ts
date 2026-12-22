import { createFragment } from 'fragmentarium/infrastructure/fragmentFactories'
import { fragmentDto } from 'test-support/test-fragment'

const primary = { id: 'photo-id', type: 'PHOTO' }
const thumbnail = {
  url: '/media/photo-id/thumbnail/small?fragment=K.1',
  mimeType: 'image/jpeg',
  width: 240,
  height: 180,
}

describe('fragment media summary compatibility', () => {
  test('prefers the primary thumbnail over a fallback', (): void => {
    const summary = {
      count: 2,
      types: ['PHOTO', 'COPY'],
      primary: { ...primary, thumbnail },
    }
    const fragment = createFragment({
      ...fragmentDto,
      hasPhoto: false,
      mediaSummary: {
        ...summary,
        thumbnailMediaId: 'copy-id',
        thumbnail: {
          ...thumbnail,
          url: '/media/copy-id/thumbnail/small?fragment=K.1',
        },
      },
    })

    expect(fragment.mediaSummary).toEqual(summary)
  })

  test('keeps a primary without inventing a thumbnail', (): void => {
    const mediaSummary = { count: 1, types: ['PHOTO'], primary }
    const fragment = createFragment({
      ...fragmentDto,
      hasPhoto: true,
      mediaSummary,
    })

    expect(fragment.mediaSummary).toEqual(mediaSummary)
  })

  test.each([
    { hasPhoto: true, mediaSummary: { count: -1, types: 'PHOTO' } },
    { hasPhoto: true, mediaSummary: { count: 1, types: ['BAD'] } },
    { hasPhoto: true, mediaSummary: { count: 1, types: ['PHOTO', 'COPY'] } },
    { hasPhoto: true, mediaSummary: null },
    { hasPhoto: false, mediaSummary: { count: 0, types: ['PHOTO'], primary } },
    {
      hasPhoto: false,
      mediaSummary: {
        count: 5,
        types: ['NOPE'],
        thumbnailMediaId: primary.id,
        thumbnail,
      },
    },
  ])('never infers media from unusable data %p', (fields): void => {
    const fragment = createFragment({ ...fragmentDto, ...fields })
    expect(fragment.mediaSummary).toBeUndefined()
  })

  test.each([true, false])(
    'keeps an empty projection when hasPhoto is %s',
    (hasPhoto: boolean): void => {
      const fragment = createFragment({
        ...fragmentDto,
        hasPhoto,
        mediaSummary: { count: 0, types: [], primary: null },
      })

      expect(fragment.mediaSummary).toEqual({ count: 0, types: [] })
    },
  )
})
