import FragmentService from 'fragmentarium/application/FragmentService'
import {
  fragmentRepository,
  setupCacheTest,
} from 'fragmentarium/application/fragmentServiceCache.testSupport'

let service: FragmentService

beforeEach(() => {
  service = setupCacheTest().service
})

describe('provenance caching', () => {
  test('caches empty provenance list results', async () => {
    fragmentRepository.fetchProvenances.mockReturnValue(Promise.resolve([]))

    await expect(service.fetchProvenances()).resolves.toEqual([])
    await expect(service.fetchProvenances()).resolves.toEqual([])

    expect(fragmentRepository.fetchProvenances).toHaveBeenCalledTimes(1)
  })

  test('caches empty provenance children results', async () => {
    fragmentRepository.fetchProvenanceChildren.mockReturnValue(
      Promise.resolve([]),
    )

    await expect(service.fetchProvenanceChildren('P.empty')).resolves.toEqual(
      [],
    )
    await expect(service.fetchProvenanceChildren('P.empty')).resolves.toEqual(
      [],
    )

    expect(fragmentRepository.fetchProvenanceChildren).toHaveBeenCalledTimes(1)
    expect(fragmentRepository.fetchProvenanceChildren).toHaveBeenCalledWith(
      'P.empty',
    )
  })
})
