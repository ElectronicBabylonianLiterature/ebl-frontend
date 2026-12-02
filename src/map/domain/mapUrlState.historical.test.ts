import {
  mergeMapUrlStateIntoSearch,
  parseMapUrlState,
  serializeMapUrlState,
} from 'map/domain/mapUrlState'

it('shares a historical plan and its opacity alongside the selected excavation area', () => {
  const original =
    'mv=1&selected=area%3Aexample&historical=example-plan&historicalOpacity=0'
  const state = parseMapUrlState(original)
  expect(state.historicalMap).toEqual({ id: 'example-plan', opacity: 0 })
  expect(serializeMapUrlState(state)).toBe(original)
  expect(
    mergeMapUrlStateIntoSearch(original, {
      ...state,
      historicalMap: undefined,
    }),
  ).toBe('mv=1&selected=area%3Aexample')
})

it('omits invalid identifiers and ignores invalid opacity without clearing a valid plan', () => {
  expect(
    parseMapUrlState('historical=..%2Fexample').historicalMap,
  ).toBeUndefined()
  for (const opacity of ['x', '101', '-1', '50.5']) {
    expect(
      parseMapUrlState(`historical=example&historicalOpacity=${opacity}`)
        .historicalMap,
    ).toEqual({ id: 'example' })
  }
  const state = parseMapUrlState('historical=example')
  expect(serializeMapUrlState(state)).toBe('mv=1&historical=example')
})
