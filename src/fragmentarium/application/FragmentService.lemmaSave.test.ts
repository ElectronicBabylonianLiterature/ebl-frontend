import FragmentService from 'fragmentarium/application/FragmentService'
import ApiFragmentRepository from 'fragmentarium/infrastructure/FragmentRepository'
import {
  bibliographyService,
  imageRepository,
  wordRepository,
} from 'fragmentarium/application/fragmentService.testSupport'
import { createApiClientTestContext } from 'http/ApiClient.testSupport'
import { fragment, fragmentDto } from 'test-support/test-fragment'

it('checks the current fragment even when an older copy is cached', async () => {
  const { apiClient } = createApiClientTestContext()
  const service = new FragmentService(
    new ApiFragmentRepository(apiClient),
    imageRepository,
    wordRepository,
    bibliographyService,
  )
  fetchMock.mockResponseOnce(JSON.stringify(fragmentDto))
  await service.find(fragment.number)
  fetchMock.mockResponseOnce(JSON.stringify(fragmentDto))

  const reloaded = await service.reloadFragment(fragment.number)
  await expect(service.find(fragment.number)).resolves.toBe(reloaded)

  expect(fetchMock).toHaveBeenCalledTimes(2)
  expect(fetchMock.mock.calls[1][1]).toEqual(
    expect.objectContaining({ cache: 'no-store' }),
  )
})

it('does not cache a recovery response across a change of identity', async () => {
  const { apiClient } = createApiClientTestContext()
  let identity = 'first'
  const service = new FragmentService(
    new ApiFragmentRepository(apiClient),
    imageRepository,
    wordRepository,
    bibliographyService,
    () => identity,
  )
  fetchMock.mockResponseOnce(JSON.stringify(fragmentDto))
  const pending = service.reloadFragment(fragment.number)
  identity = 'second'
  const previous = await pending
  fetchMock.mockResponseOnce(JSON.stringify(fragmentDto))
  await expect(service.find(fragment.number)).resolves.not.toBe(previous)
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

it('does not evict an unrelated search while reading the annotation source', async () => {
  const { apiClient } = createApiClientTestContext()
  const service = new FragmentService(
    new ApiFragmentRepository(apiClient),
    imageRepository,
    wordRepository,
    bibliographyService,
  )
  fetchMock.mockResponseOnce(JSON.stringify({ items: [], matchCountTotal: 0 }))
  const results = await service.queryLatest()
  fetchMock.mockResponseOnce(JSON.stringify(fragmentDto))
  await service.fetchFreshFragment(
    fragment.number,
    new AbortController().signal,
  )
  await expect(service.queryLatest()).resolves.toEqual(results)
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

it('keeps the existing lemma save when no acknowledgment is requested', async () => {
  const { apiClient } = createApiClientTestContext()
  const service = new FragmentService(
    new ApiFragmentRepository(apiClient),
    imageRepository,
    wordRepository,
    bibliographyService,
  )
  fetchMock.mockResponseOnce(JSON.stringify(fragmentDto))
  const saved = await service.updateLemmaAnnotation(fragment.number, {})
  expect(saved.number).toBe(fragment.number)
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

it.each([200, 503])(
  'invalidates cached reads only after HTTP acknowledges the lemma save (%i)',
  async (status) => {
    const { apiClient } = createApiClientTestContext()
    const service = new FragmentService(
      new ApiFragmentRepository(apiClient),
      imageRepository,
      wordRepository,
      bibliographyService,
    )
    const latest = { items: [], matchCountTotal: 0 }
    fetchMock.mockResponseOnce(JSON.stringify(fragmentDto))
    fetchMock.mockResponseOnce(JSON.stringify(latest))
    await service.find(fragment.number)
    await service.queryLatest()

    fetchMock.mockResponseOnce('Invalid JSON response', { status })
    const acknowledged = jest.fn()
    await expect(
      service.updateLemmaAnnotation(
        fragment.number,
        { 0: { 0: ['Name I'] } },
        acknowledged,
      ),
    ).rejects.toThrow()

    fetchMock.mockResponseOnce(JSON.stringify(fragmentDto))
    fetchMock.mockResponseOnce(JSON.stringify(latest))
    await service.find(fragment.number)
    await service.queryLatest()
    expect(acknowledged).toHaveBeenCalledTimes(status === 200 ? 1 : 0)
    expect(fetchMock).toHaveBeenCalledTimes(status === 200 ? 5 : 3)
  },
)
