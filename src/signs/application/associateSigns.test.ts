import { associateSigns } from 'signs/application/associateSigns'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import { AnnotationTokenType } from 'fragmentarium/domain/annotation'
import { signFactory } from 'test-support/sign-fixtures'

const sign = signFactory.build()
function token(
  value: string,
  index: number | null = 1,
  type:
    | AnnotationTokenType.HasSign
    | AnnotationTokenType.Number = AnnotationTokenType.HasSign,
) {
  return AnnotationToken.initActive(value, type, value, [1], value, index)
}

it('coalesces by lower-case value and subIndex, preserving path, shape, resolved and inactive tokens', async () => {
  const lookup = jest.fn().mockResolvedValue([sign])
  const existing = token('b').attachSign(sign)
  const blank = AnnotationToken.blank()
  const a = token('A')
  const rows = await associateSigns(
    [
      [a, token('a'), blank],
      [existing, token('a', null), token('a', 2)],
    ],
    lookup,
  )
  expect(lookup).toHaveBeenCalledTimes(3)
  expect(rows).toEqual([
    [a.attachSign(sign), token('a').attachSign(sign), blank],
    [
      existing,
      token('a', null).attachSign(sign),
      token('a', 2).attachSign(sign),
    ],
  ])
})

it('requires a reading even when shared with an optional token, retrying only failed queries', async () => {
  const cache = new Map()
  const lookup = jest
    .fn()
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce([sign])
    .mockResolvedValueOnce([])
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue([sign])
  const rows = [
    [
      token('A', 1, AnnotationTokenType.Number),
      token('a'),
      token('a', 1, AnnotationTokenType.Number),
      token('b'),
      token('c', 1, AnnotationTokenType.Number),
      token('d'),
    ],
  ]
  await expect(associateSigns(rows, lookup, undefined, cache)).rejects.toThrow(
    "Reading 'a'",
  )
  const result = await associateSigns(rows, lookup, undefined, cache)
  expect(lookup).toHaveBeenCalledTimes(6)
  expect(result[0].map((entry) => entry.hasSign)).toEqual([
    true,
    true,
    true,
    true,
    false,
    true,
  ])
})

it('bounds active lookups on a dense fragment', async () => {
  let active = 0,
    peak = 0
  const lookup = jest.fn(async () => {
    peak = Math.max(peak, ++active)
    await Promise.resolve()
    active--
    return [sign]
  })
  const line = Array.from({ length: 2000 }, (_, i) => token(String(i % 100)))
  const result = await associateSigns([line, line], lookup)
  expect(result.flat()).toHaveLength(4000)
  expect(peak).toBe(4)
  expect(lookup).toHaveBeenCalledTimes(100)
})

it('discards late results and aborts pending lookups on navigation', async () => {
  const controller = new AbortController()
  const cache = new Map()
  const lookup = jest.fn().mockResolvedValue([sign])
  const result = associateSigns(
    [Array.from({ length: 10 }, (_, i) => token(String(i)))],
    lookup,
    controller.signal,
    cache,
  )
  controller.abort()
  await expect(result).rejects.toHaveProperty('name', 'AbortError')
  expect(lookup).toHaveBeenCalledTimes(4)
  expect(cache.size).toBe(0)
  await expect(
    associateSigns([[token('a')]], lookup, controller.signal),
  ).rejects.toHaveProperty('name', 'AbortError')
  expect(lookup).toHaveBeenCalledTimes(4)
})
