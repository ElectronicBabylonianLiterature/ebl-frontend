import {
  excavationSites,
  Findspot,
  PartialDate,
} from 'fragmentarium/domain/archaeology'
import {
  createArchaeology,
  fromFindspotDto,
  toFindspotDto,
  toArchaeologyDto,
} from 'fragmentarium/domain/archaeologyDtos'
import { findspotFactory } from 'test-support/archaeology-fixtures'

it('preserves empty findspot defaults when writing a record with only an ID', () => {
  const findspot = new Findspot(42)

  expect(toFindspotDto(findspot)).toMatchObject({
    _id: 42,
    site: '',
    sector: '',
    area: '',
    building: '',
    buildingType: null,
    date: null,
    plans: [],
    primaryContext: null,
  })
})

describe('createArchaeology', () => {
  it('leaves a missing excavation number and findspot empty', () => {
    const archaeology = createArchaeology({
      site: 'Assyria',
      isRegularExcavation: true,
    })

    expect(archaeology.excavationNumber).toBeUndefined()
    expect(archaeology.findspot).toBeNull()
    expect(archaeology.site?.name).toEqual('Assyria')
  })

  it('uses the empty excavation site when none is given', () => {
    expect(createArchaeology({}).site).toEqual(excavationSites[''])
  })
})

it('preserves canonical site identity for reads and excludes it from writes', () => {
  const serverDto = {
    site: 'Assur',
    siteId: 'ASSUR',
    findspotId: 42,
    mapLocation: { polygonIds: ['assur-a'] },
  }
  const archaeology = createArchaeology(serverDto)
  expect(archaeology.siteId).toBe('ASSUR')
  expect(toArchaeologyDto(archaeology)).toMatchObject({
    site: 'Assur',
    findspotId: 42,
  })
  expect(toArchaeologyDto(archaeology)).not.toHaveProperty('siteId')
  expect(toArchaeologyDto(archaeology)).not.toHaveProperty('mapLocation')
})

describe('fromFindspotDto', () => {
  it('keeps an open-ended date range without an end', () => {
    const findspotDto = toFindspotDto(
      findspotFactory.build({
        date: { start: new PartialDate(-1200), end: null, notes: '' },
        plans: [],
      }),
    )

    expect(fromFindspotDto(findspotDto).date).toEqual({
      start: new PartialDate(-1200),
      end: null,
      notes: '',
    })
  })
})

it.each([null, { polygonIds: ['assur-area'], precision: 'area' }])(
  'drops server-only map metadata when converting an enriched findspot',
  (mapLocation) => {
    const serverFindspot = {
      ...toFindspotDto(findspotFactory.build({ plans: [] })),
      siteId: 'ASSUR',
      mapLocation,
    }
    expect(toFindspotDto(fromFindspotDto(serverFindspot))).not.toHaveProperty(
      'mapLocation',
    )
    const archaeology = createArchaeology({
      findspotId: serverFindspot._id,
      findspot: serverFindspot,
    })
    const writeDto = toArchaeologyDto(archaeology)
    expect(archaeology.findspot?.siteId).toBe('ASSUR')
    expect(writeDto.findspotId).toBe(serverFindspot._id)
    expect(writeDto.findspot).not.toHaveProperty('mapLocation')
    expect(writeDto.findspot).not.toHaveProperty('siteId')
  },
)
