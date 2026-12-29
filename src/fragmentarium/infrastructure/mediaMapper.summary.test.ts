import { normalizeMediaSummary } from 'fragmentarium/infrastructure/mediaMapper'

describe('media summary normalization', () => {
  test('accepts count greater than zero without a primary selection', () => {
    expect(
      normalizeMediaSummary({
        count: 2,
        types: ['COPY'],
      }),
    ).toEqual({
      count: 2,
      types: ['COPY'],
    })
  })

  test('ignores a fallback without a source or a raster image', (): void => {
    const thumbnail = {
      url: '/media/photo-id/thumbnail/small?fragment=K.1',
      mimeType: 'image/jpeg',
      width: 240,
      height: 180,
    }
    const summary = {
      count: 2,
      types: ['PHOTO'],
      primary: { id: 'editorial-photo', type: 'PHOTO' },
      thumbnail,
    }

    expect(normalizeMediaSummary(summary)).toEqual({
      count: 2,
      types: ['PHOTO'],
      primary: summary.primary,
    })
    expect(
      normalizeMediaSummary({
        ...summary,
        thumbnailMediaId: 'photo-id',
        thumbnail: { ...thumbnail, mimeType: 'image/svg+xml' },
      }),
    ).toEqual({
      count: 2,
      types: ['PHOTO'],
      primary: summary.primary,
    })
  })

  test('normalizes an empty summary to a zero count with no types', () => {
    expect(
      normalizeMediaSummary({
        count: 0,
        types: ['PHOTO'],
      }),
    ).toEqual({
      count: 0,
      types: [],
    })
  })

  test('drops invalid primary data but keeps valid summary data', () => {
    expect(
      normalizeMediaSummary({
        count: 1,
        types: ['PHOTO'],
        primary: {
          id: '',
          type: 'PHOTO',
        },
      }),
    ).toEqual({
      count: 1,
      types: ['PHOTO'],
    })
  })

  test('drops an unrecognized primary along with its thumbnail', (): void => {
    expect(
      normalizeMediaSummary({
        count: 1,
        types: ['PHOTO'],
        primary: {
          id: 'media-id',
          type: 'LINE_DRAWING',
          thumbnail: {
            url: '/media/media-id/thumbnail/small?fragment=K.1',
            mimeType: 'image/jpeg',
          },
        },
      }),
    ).toEqual({ count: 1, types: ['PHOTO'] })
  })

  test('deduplicates known types and keeps the total count', (): void => {
    expect(
      normalizeMediaSummary({
        count: 4,
        types: ['PHOTO', 'LINE_DRAWING', 'COPY', 'PHOTO'],
      }),
    ).toEqual({ count: 4, types: ['PHOTO', 'COPY'] })
  })

  test('adds a valid primary type that is missing from the type list', () => {
    expect(
      normalizeMediaSummary({
        count: 2,
        types: ['PHOTO'],
        primary: {
          id: 'copy-id',
          type: 'COPY',
        },
      }),
    ).toEqual({
      count: 2,
      types: ['PHOTO', 'COPY'],
      primary: {
        id: 'copy-id',
        type: 'COPY',
      },
    })
  })

  test('keeps primary data and drops malformed primary thumbnails', () => {
    expect(
      normalizeMediaSummary({
        count: 1,
        types: ['PHOTO'],
        primary: {
          id: 'photo-id',
          type: 'PHOTO',
          thumbnail: {
            url: '',
            mimeType: 'image/jpeg',
          },
        },
      }),
    ).toEqual({
      count: 1,
      types: ['PHOTO'],
      primary: {
        id: 'photo-id',
        type: 'PHOTO',
      },
    })
  })

  test('returns null for malformed summary objects', () => {
    expect(normalizeMediaSummary(null)).toBeNull()
    expect(normalizeMediaSummary('not-a-summary')).toBeNull()
    expect(normalizeMediaSummary({ count: 1, types: 'PHOTO' })).toBeNull()
    expect(normalizeMediaSummary({ count: -1, types: ['PHOTO'] })).toBeNull()
    expect(normalizeMediaSummary({ count: 1.5, types: ['PHOTO'] })).toBeNull()
  })

  test('returns null for positive counts with no valid type or primary', () => {
    expect(
      normalizeMediaSummary({
        count: 1,
        types: ['BAD'],
      }),
    ).toBeNull()
    expect(
      normalizeMediaSummary({
        count: 5,
        types: ['NOPE'],
      }),
    ).toBeNull()
    expect(normalizeMediaSummary({ count: 3, types: [] })).toBeNull()
  })

  test('returns null when distinct media types exceed the item count', () => {
    expect(
      normalizeMediaSummary({
        count: 1,
        types: ['PHOTO', 'COPY'],
      }),
    ).toBeNull()
  })

  test('returns null when a zero count still carries a primary', () => {
    expect(
      normalizeMediaSummary({
        count: 0,
        types: ['PHOTO'],
        primary: { id: 'media-id', type: 'PHOTO' },
      }),
    ).toBeNull()
  })
})
