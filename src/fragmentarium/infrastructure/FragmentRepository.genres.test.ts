import FragmentRepository from 'fragmentarium/infrastructure/FragmentRepository'

it('passes the caller signal to the public period lookup', async () => {
  const fetchJson = jest.fn().mockResolvedValue(['Old Babylonian'])
  const repository = new FragmentRepository({
    fetchJson,
    postJson: jest.fn(),
    fetchBlob: jest.fn(),
  })
  const { signal } = new AbortController()
  await expect(repository.fetchPeriods(signal)).resolves.toEqual([
    'Old Babylonian',
  ])
  expect(fetchJson).toHaveBeenCalledWith('/periods', false, signal)
})

it('shares the public genre lookup with prefetch and subsequent callers', async () => {
  const genres = [['ARCHIVAL']]
  const fetchJson = jest.fn().mockResolvedValue(genres)
  const repository = new FragmentRepository({
    fetchJson,
    postJson: jest.fn(),
    fetchBlob: jest.fn(),
  })
  const prefetch = repository.fetchGenres()
  const lookup = repository.fetchGenres(new AbortController().signal)
  await expect(prefetch).resolves.toEqual(genres)
  await expect(lookup).resolves.toEqual(genres)
  await expect(repository.fetchGenres()).resolves.toEqual(genres)
  expect(fetchJson).toHaveBeenCalledTimes(1)
  expect(fetchJson).toHaveBeenCalledWith(
    '/genres',
    false,
    expect.any(AbortSignal),
  )
})

it('allows a new genre lookup after a failed prefetch', async () => {
  const fetchJson = jest
    .fn()
    .mockRejectedValueOnce(new Error('Unavailable'))
    .mockResolvedValue([['ARCHIVAL']])
  const repository = new FragmentRepository({
    fetchJson,
    postJson: jest.fn(),
    fetchBlob: jest.fn(),
  })
  await expect(repository.fetchGenres()).rejects.toThrow('Unavailable')
  await expect(repository.fetchGenres()).resolves.toEqual([['ARCHIVAL']])
  expect(fetchJson).toHaveBeenCalledTimes(2)
})
