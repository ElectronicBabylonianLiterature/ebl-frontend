import LadRepository, {
  ladApiUrl,
} from 'dictionary/infrastructure/LadRepository'

const entry = { id: 'LAD010163', lemma: 'pašāru', url: 'https://example.org' }
const originalFetch = global.fetch

afterEach(() => {
  global.fetch = originalFetch
})

function mockFetch(response: Partial<Response>): jest.Mock {
  const fetchMock = jest.fn().mockResolvedValue(response)
  global.fetch = fetchMock
  return fetchMock
}

test('find fetches the LAD entry', async () => {
  const fetchMock = mockFetch({ ok: true, json: () => Promise.resolve(entry) })
  const signal = new AbortController().signal

  await expect(new LadRepository().find('LAD010163', signal)).resolves.toEqual(
    entry,
  )
  expect(fetchMock).toHaveBeenCalledWith(`${ladApiUrl}/LAD010163`, { signal })
})

test('find rejects when LAD responds with an error', async () => {
  mockFetch({ ok: false, status: 404 })

  await expect(new LadRepository().find('LAD000000')).rejects.toThrow(
    'LAD responded with 404.',
  )
})
