import {
  normalizeFragmentMediaResponse,
  normalizeMediaSummary,
} from 'fragmentarium/infrastructure/mediaMapper'

const thumbnail = {
  url: '/media/photo-id/thumbnail/small?fragment=K.1',
  mimeType: 'image/jpeg',
}

describe('unrecognized media types', () => {
  test('keeps a known primary with its thumbnail', (): void => {
    const primary = { id: 'photo-id', type: 'PHOTO', thumbnail }

    expect(
      normalizeMediaSummary({
        count: 2,
        types: ['LINE_DRAWING', 'PHOTO'],
        primary,
      }),
    ).toEqual({ count: 2, types: ['PHOTO'], primary })
  })

  test('keeps a photo fallback for an unknown primary', (): void => {
    expect(
      normalizeMediaSummary({
        count: 2,
        types: ['PHOTO', 'LINE_DRAWING'],
        primary: {
          id: 'drawing-id',
          type: 'LINE_DRAWING',
          thumbnail: {
            url: '/media/drawing-id/thumbnail/small?fragment=K.1',
            mimeType: 'image/png',
          },
        },
        thumbnailMediaId: 'photo-id',
        thumbnail,
      }),
    ).toEqual({
      count: 2,
      types: ['PHOTO'],
      fallbackThumbnail: { id: 'photo-id', thumbnail },
    })
  })

  test('preserves recognized resources when a future type is present', () => {
    expect(
      normalizeFragmentMediaResponse({
        media: [
          {
            id: 'photo-id',
            type: 'PHOTO',
            sortOrder: 0,
            isPrimary: true,
            representations: {
              original: {
                url: '/fragments/K.1/media/photo-id/file',
                mimeType: 'image/jpeg',
              },
            },
          },
          {
            id: 'line-drawing-id',
            type: 'LINE_DRAWING',
            sortOrder: 1,
            isPrimary: false,
            representations: {
              original: {
                url: '/fragments/K.1/media/line-drawing-id/file',
                mimeType: 'image/png',
              },
            },
          },
        ],
      }),
    ).toEqual({
      media: [
        {
          id: 'photo-id',
          type: 'PHOTO',
          sortOrder: 0,
          isPrimary: true,
          references: [],
          representations: {
            original: {
              url: '/fragments/K.1/media/photo-id/file',
              mimeType: 'image/jpeg',
            },
            thumbnails: {},
          },
        },
      ],
      hasInvalidMedia: false,
    })
  })
})
