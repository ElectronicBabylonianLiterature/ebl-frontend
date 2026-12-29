import {
  createSummaryItemDto,
  fragmentRepository,
  mockQueryItems,
} from 'fragmentarium/infrastructure/fragmentRepository.testSupport'
import { mediaFixture } from 'fragmentarium/ui/images/gallery.testSupport'

const museumNumber = { prefix: 'K', number: '1', suffix: '' }
const legacyPath = '/fragments/K.1/thumbnail/small'

test.each([
  { hasPhoto: true, thumbnailPath: legacyPath },
  { hasPhoto: true, thumbnailPath: null },
  { hasPhoto: true, thumbnailPath: undefined },
  { hasPhoto: false, thumbnailPath: legacyPath },
  { hasPhoto: false, thumbnailPath: null },
  { hasPhoto: false, thumbnailPath: undefined },
])('does not infer authorized media from legacy fields %p', async (fields) => {
  const row = createSummaryItemDto({ museumNumber, ...fields })
  if (fields.thumbnailPath === undefined) delete row.thumbnailPath
  mockQueryItems([row])

  const { items } = await fragmentRepository.query({ number: 'K.1' })
  expect(items[0].fragment?.hasPhoto).toBe(fields.hasPhoto)
  expect(items[0].fragment?.mediaSummary).toBeUndefined()
})

test.each([true, false])(
  'keeps the authorized fallback over a legacy path when hasPhoto is %s',
  async (hasPhoto: boolean): Promise<void> => {
    const { id, representations } = mediaFixture()
    const thumbnail = representations.thumbnails.small
    mockQueryItems([
      createSummaryItemDto({
        museumNumber,
        hasPhoto,
        thumbnailPath: legacyPath,
        mediaSummary: {
          count: 2,
          types: ['PHOTO'],
          primary: { id: 'primary', type: 'PHOTO' },
          thumbnailMediaId: id,
          thumbnail,
        },
      }),
    ])

    const { items } = await fragmentRepository.query({ number: 'K.1' })
    expect(items[0].fragment?.mediaSummary?.fallbackThumbnail).toEqual({
      id,
      thumbnail,
    })
  },
)
