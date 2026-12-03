import {
  excavationAreaSelection,
  parseMapSelection,
  serializeMapSelection,
  type MapSelection,
} from 'map/domain/mapSelection'
import {
  DEFAULT_MAP_URL_STATE,
  parseMapUrlState,
  serializeMapUrlState,
} from 'map/domain/mapUrlState'

describe('map selection serialization', () => {
  const selection: MapSelection = {
    type: 'excavation-area',
    polygonId: 'assur-area-a-abc123',
  }

  it('round-trips an excavation-area selection', () => {
    expect(parseMapSelection(serializeMapSelection(selection))).toEqual(
      selection,
    )
  })

  it('serializes null to an empty string', () => {
    expect(serializeMapSelection(null)).toBe('')
  })

  it('parses empty or unknown values to null', () => {
    expect(parseMapSelection('')).toBeNull()
    expect(parseMapSelection('site:babylon')).toBeNull()
    expect(parseMapSelection('area:')).toBeNull()
  })

  it('round-trips every area through a shareable URL', () => {
    const selection = excavationAreaSelection(['site:area,1', 'site:area-2'])
    const query = serializeMapUrlState({ ...DEFAULT_MAP_URL_STATE, selection })
    expect(parseMapUrlState(query).selection).toEqual(selection)
    expect(selection?.type).toBe('excavation-areas')
  })

  it('preserves the existing single-area format', () => {
    expect(serializeMapSelection(excavationAreaSelection(['area:id']))).toBe(
      'area:area:id',
    )
    expect(parseMapSelection('area:area:id')).toEqual({
      type: 'excavation-area',
      polygonId: 'area:id',
    })
  })

  it.each([
    'areas:',
    'areas:{"polygonIds":["a","b"]}',
    'areas:["a"]',
    'areas:["a","a"]',
    'areas:["a",null]',
    'areas:["a"," "]',
  ])('rejects invalid groups (%s)', (value) => {
    expect(parseMapSelection(value)).toBeNull()
  })
})
