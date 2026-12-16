import { useEffect, useState } from 'react'
import type FragmentService from 'fragmentarium/application/FragmentService'

export type GenreAuthority = Partial<Pick<FragmentService, 'fetchGenres'>>
export type MapGenreList = 'loading' | 'unavailable' | readonly string[]

export default function useMapGenreAuthority(
  source: GenreAuthority | undefined,
  enabled: boolean,
) {
  const [snapshot, setSnapshot] = useState<{
    readonly source: GenreAuthority
    readonly genres: MapGenreList
  }>()
  const genres = snapshot?.source === source ? snapshot?.genres : undefined
  const fallback: MapGenreList = source?.fetchGenres ? 'loading' : 'unavailable'

  useEffect(() => {
    if (!enabled || !source?.fetchGenres || genres !== undefined) return
    const controller = new AbortController()
    void source.fetchGenres(controller.signal).then(
      (paths) => {
        if (!controller.signal.aborted) {
          setSnapshot({
            source,
            genres: [
              ...new Set(
                paths
                  .filter((path) => path.length)
                  .map((path) => path.join(':')),
              ),
            ],
          })
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setSnapshot({ source, genres: 'unavailable' })
        }
      },
    )
    return () => controller.abort()
  }, [source, enabled, genres])

  return {
    genres: genres ?? fallback,
    retry: source?.fetchGenres ? () => setSnapshot(undefined) : undefined,
  }
}

export function isUnavailableGenre(
  genres: MapGenreList,
  genre: string | undefined,
): boolean {
  return Boolean(genre && typeof genres !== 'string' && !genres.includes(genre))
}

export function genreRequestStatus(
  genres: MapGenreList,
  genre: string | undefined,
): 'loading' | 'error' | undefined {
  if (!genre) return undefined
  if (genres === 'loading') return 'loading'
  if (genres === 'unavailable' || isUnavailableGenre(genres, genre))
    return 'error'
  return undefined
}
