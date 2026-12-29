import { CacheEntry, getCachedValue, setCachedValue } from 'common/utils/cache'

type GetOrFetchCachedValueParams<CacheKey, CacheValue> = {
  readonly cache: Map<CacheKey, CacheEntry<CacheValue>>
  readonly requests: Map<CacheKey, Promise<CacheValue>>
  readonly key: CacheKey
  readonly maximumCacheSize: number
  readonly cacheEntryLifetimeInMilliseconds: number
  readonly fetchValue: () => Promise<CacheValue>
  readonly getCurrentTime?: () => number
}

export default function getOrFetchCachedValue<CacheKey, CacheValue>({
  cache,
  requests,
  key,
  maximumCacheSize,
  cacheEntryLifetimeInMilliseconds,
  fetchValue,
  getCurrentTime = () => Date.now(),
}: GetOrFetchCachedValueParams<CacheKey, CacheValue>): Promise<CacheValue> {
  const cachedValue = getCachedValue(cache, key, getCurrentTime)

  if (cachedValue !== null) {
    return Promise.resolve(cachedValue)
  }

  return shareInFlight(requests, key, fetchValue, (value) =>
    setCachedValue({
      cache,
      key,
      value,
      maximumCacheSize,
      cacheEntryLifetimeInMilliseconds,
      getCurrentTime,
    }),
  )
}

export function shareInFlight<Key, Value>(
  requests: Map<Key, Promise<Value>>,
  key: Key,
  fetchValue: () => Promise<Value>,
  onCurrentResult: (value: Value) => void,
): Promise<Value> {
  const inFlightRequest = requests.get(key)

  if (inFlightRequest) {
    return inFlightRequest
  }

  const request: Promise<Value> = fetchValue()
    .then((value) => {
      if (requests.get(key) === request) {
        onCurrentResult(value)
      }
      return value
    })
    .finally(() => {
      if (requests.get(key) === request) {
        requests.delete(key)
      }
    })

  requests.set(key, request)

  return request
}
