import { periodModifiers, periods } from 'common/utils/period'
import type { FragmentQuery } from 'query/FragmentQuery'

export type MapResearchFilters = Pick<
  FragmentQuery,
  'scriptPeriod' | 'scriptPeriodModifier' | 'genre'
>

export const MAP_RESEARCH_PERIODS = periods.filter(
  ({ name }) => name !== 'None',
)
const FILTER_KEYS = ['scriptPeriod', 'scriptPeriodModifier', 'genre'] as const

export function normalizeMapResearchFilters(
  filters?: Partial<Record<(typeof FILTER_KEYS)[number], string>>,
): MapResearchFilters | undefined {
  const scriptPeriod = MAP_RESEARCH_PERIODS.find(
    ({ name }) => name === filters?.scriptPeriod,
  )?.name
  const scriptPeriodModifier =
    scriptPeriod && scriptPeriod !== 'Uncertain'
      ? periodModifiers.find(
          ({ name }) => name === filters?.scriptPeriodModifier,
        )?.name
      : undefined
  const genre = filters?.genre?.trim()
  const validGenre =
    genre &&
    genre.length <= 256 &&
    genre.split(':').every((part) => part.trim())
      ? genre
      : undefined
  if (!scriptPeriod && !validGenre) return undefined

  return {
    ...(scriptPeriod && { scriptPeriod }),
    ...(scriptPeriodModifier && { scriptPeriodModifier }),
    ...(validGenre && { genre: validGenre }),
  }
}

export function readMapResearchFilters(
  params: URLSearchParams,
): MapResearchFilters | undefined {
  return normalizeMapResearchFilters({
    scriptPeriod: params.get('scriptPeriod') ?? undefined,
    scriptPeriodModifier: params.get('scriptPeriodModifier') ?? undefined,
    genre: params.get('genre') ?? undefined,
  })
}

export function writeMapResearchFilters(
  params: URLSearchParams,
  filters?: MapResearchFilters,
): void {
  FILTER_KEYS.forEach((key) => {
    const value = filters?.[key]
    if (value) params.set(key, value)
    else params.delete(key)
  })
}

export function mapResearchFilterKey(filters?: MapResearchFilters): string {
  const params = new URLSearchParams()
  writeMapResearchFilters(params, filters)
  return params.toString()
}

export function mapGenreLabel(genre: string): string {
  return genre.split(':').join(' › ')
}

export function mapResearchCohort(filters?: MapResearchFilters): string {
  const modifier = filters?.scriptPeriodModifier
  const period = filters?.scriptPeriod
  const periodLabel =
    modifier && modifier !== 'None'
      ? `${modifier} ${period}`
      : modifier === 'None'
        ? `${period} (no modifier)`
        : period
  return (
    [periodLabel, filters?.genre && mapGenreLabel(filters.genre)]
      .filter(Boolean)
      .join(' · ') || 'All periods and genres'
  )
}
