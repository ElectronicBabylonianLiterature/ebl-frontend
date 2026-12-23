import _ from 'lodash'

import BibliographyBatchLoader, {
  handleLookupError,
} from 'bibliography/application/BibliographyBatchLoader'
import BibliographyEntry from 'bibliography/domain/BibliographyEntry'
import BibliographyRepository from 'bibliography/infrastructure/BibliographyRepository'
import { CacheEntry, getCachedValue } from 'common/utils/cache'

export const cacheEntryLifetimeInMilliseconds = 5 * 60 * 1000
export const maximumCachedEntries = 500

export { defaultCacheScope } from 'common/utils/cache'

interface EntryRequest {
  readonly promise: Promise<BibliographyEntry>
  readonly interactive: boolean
}

type CachedEntry = CacheEntry<BibliographyEntry> & { readonly sequence: number }

export default class BibliographyEntryLoader {
  private sequence = 0
  private minimumSequence = 0
  private readonly entries = new Map<string, CachedEntry>()
  private readonly findRequests = new Map<string, EntryRequest>()
  private readonly batchLoader: BibliographyBatchLoader

  constructor(private readonly bibliographyRepository: BibliographyRepository) {
    this.batchLoader = new BibliographyBatchLoader(
      bibliographyRepository,
      (id, entry, sequence) => this.cacheEntry(id, entry, sequence),
    )
  }

  find(id: string, lookup?: 'interactive'): Promise<BibliographyEntry> {
    const cachedEntry = this.getCachedEntry(id)
    if (cachedEntry) {
      return Promise.resolve(cachedEntry)
    }

    return (
      this.reusableRequest(id, lookup) ??
      this.batchLoader.findInFlight(id) ??
      this.fetchEntry(id, lookup)
    )
  }

  private reusableRequest(
    id: string,
    lookup?: 'interactive',
  ): Promise<BibliographyEntry> | undefined {
    const pending = this.findRequests.get(id)
    if (pending?.interactive && !lookup) {
      this.findRequests.delete(id)
      return undefined
    }
    return pending?.promise
  }

  private fetchEntry(
    id: string,
    lookup?: 'interactive',
  ): Promise<BibliographyEntry> {
    const sequence = ++this.sequence
    const interactive = lookup === 'interactive'
    const response = interactive
      ? this.bibliographyRepository.find(id, lookup)
      : this.bibliographyRepository.find(id)
    const isCurrent = (): boolean =>
      this.findRequests.get(id)?.promise === promise
    const promise: Promise<BibliographyEntry> = response
      .then((entry) => {
        if (isCurrent()) this.cacheEntry(id, entry, sequence)
        return entry
      })
      .finally(() => {
        if (isCurrent()) this.findRequests.delete(id)
      })

    this.findRequests.set(id, { promise, interactive })
    return promise
  }

  findManyById(
    ids: readonly string[],
    reportError?: (error: Error) => void,
  ): Promise<ReadonlyMap<string, BibliographyEntry>> {
    const uniqueIds = _.uniq(ids)
    return _.isEmpty(uniqueIds)
      ? Promise.resolve(new Map<string, BibliographyEntry>())
      : this.loadEntriesByIds(uniqueIds, reportError)
  }

  private getCachedEntry(id: string): BibliographyEntry | null {
    const previous = this.entries.get(id)
    const entry = getCachedValue<string, BibliographyEntry>(this.entries, id)
    if (previous && !entry) {
      this.minimumSequence = Math.max(this.minimumSequence, previous.sequence)
    }
    return entry && entry.id !== id
      ? getCachedValue<string, BibliographyEntry>(this.entries, entry.id)
      : entry
  }

  private cacheEntry(
    id: string,
    entry: BibliographyEntry,
    sequence: number,
  ): void {
    if (sequence < this.minimumSequence) return
    const current = this.entries.get(entry.id)
    const winner =
      current && current.sequence > sequence
        ? current
        : {
            value: entry,
            sequence,
            expiresAt: Date.now() + cacheEntryLifetimeInMilliseconds,
          }
    if (id !== entry.id) this.storeEntry(id, winner)
    this.storeEntry(entry.id, winner)
    this.trimEntries()
  }

  private storeEntry(key: string, entry: CachedEntry): void {
    this.entries.delete(key)
    this.entries.set(key, entry)
  }

  private trimEntries(): void {
    for (const [key, oldest] of this.entries) {
      if (this.entries.size <= maximumCachedEntries) break
      this.minimumSequence = Math.max(this.minimumSequence, oldest.sequence)
      this.entries.delete(key)
    }
  }

  cacheUpdatedEntry(entry: BibliographyEntry): BibliographyEntry {
    this.invalidateEntryCaches(entry.id)
    this.cacheEntry(entry.id, entry, ++this.sequence)
    return entry
  }

  private invalidateEntryCaches(id: string): void {
    this.invalidateInFlightRequests()
    this.entries.forEach((cachedEntry, key) => {
      if (cachedEntry.value.id === id) {
        this.entries.delete(key)
      }
    })
  }

  clear(): void {
    this.invalidateInFlightRequests()
    this.entries.clear()
  }

  private loadEntriesByIds(
    ids: readonly string[],
    reportError?: (error: Error) => void,
  ): Promise<ReadonlyMap<string, BibliographyEntry>> {
    const entriesById = new Map<string, BibliographyEntry>()
    const missingIds: string[] = []
    const inFlightRequests: Array<Promise<void>> = []

    ids.forEach((id) => {
      const existingEntry = this.findAvailableEntry(id, reportError)
      if (existingEntry) {
        inFlightRequests.push(
          existingEntry.then((entry) => {
            if (entry) {
              entriesById.set(id, entry)
            }
          }),
        )
      } else {
        missingIds.push(id)
      }
    })

    const fetchMissingEntries = _.isEmpty(missingIds)
      ? Promise.resolve(new Map<string, BibliographyEntry>())
      : this.batchLoader.load(missingIds, ++this.sequence, reportError)

    return Promise.all([
      Promise.all(inFlightRequests),
      fetchMissingEntries,
    ]).then(([, fetchedEntries]) => {
      fetchedEntries.forEach((entry, id) => {
        entriesById.set(id, entry)
      })
      return entriesById
    })
  }

  private findAvailableEntry(
    id: string,
    reportError?: (error: Error) => void,
  ): Promise<BibliographyEntry | undefined> | undefined {
    const cachedEntry = this.getCachedEntry(id)
    if (cachedEntry) {
      return Promise.resolve(cachedEntry)
    }

    const directFindRequest = this.reusableRequest(id)
    return directFindRequest
      ? directFindRequest.catch((error: Error) =>
          handleLookupError(error, reportError),
        )
      : this.batchLoader.findManyInFlight(id, reportError)
  }

  private invalidateInFlightRequests(): void {
    this.minimumSequence = this.sequence + 1
    this.findRequests.clear()
    this.batchLoader.clear()
  }
}
