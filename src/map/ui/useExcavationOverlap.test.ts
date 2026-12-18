import { act, renderHook } from '@testing-library/react'
import useExcavationOverlap from 'map/ui/useExcavationOverlap'

it('remembers overlapping areas only when more than one was hit', () => {
  const selectArea = jest.fn()
  const { result } = renderHook(() => useExcavationOverlap(selectArea))
  expect(result.current.overlappingAreaIds).toEqual([])

  act(() => result.current.selectClickedArea('a', ['a', 'b']))
  expect(selectArea).toHaveBeenLastCalledWith('a')
  expect(result.current.overlappingAreaIds).toEqual(['a', 'b'])

  act(() => result.current.selectClickedArea('c', ['c']))
  expect(selectArea).toHaveBeenLastCalledWith('c')
  expect(result.current.overlappingAreaIds).toEqual([])
})
