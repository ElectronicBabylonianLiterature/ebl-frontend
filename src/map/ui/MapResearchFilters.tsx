import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Button, Form } from 'react-bootstrap'
import { periodModifiers } from 'common/utils/period'
import type FragmentService from 'fragmentarium/application/FragmentService'
import {
  MAP_RESEARCH_PERIODS,
  type MapResearchFilters as ResearchFilters,
  mapGenreLabel,
  mapResearchCohort,
  normalizeMapResearchFilters,
} from 'fragmentarium/domain/mapResearchFilters'
import type { FragmentMapDataState } from 'map/domain/useFragmentMapData'
import MapCoverageDetails from 'map/ui/MapCoverageDetails'

export type GenreAuthority = Partial<Pick<FragmentService, 'fetchGenres'>>

interface GenreAuthorityState {
  readonly source: GenreAuthority
  readonly genres: readonly string[]
  readonly unavailable: boolean
}

export function useGenreAuthority(
  source: GenreAuthority | undefined,
  enabled: boolean,
): GenreAuthorityState | null {
  const [authority, setAuthority] = useState<GenreAuthorityState | null>(null)
  useEffect(() => {
    if (!enabled || !source?.fetchGenres || authority?.source === source) return
    const controller = new AbortController()
    void source.fetchGenres(controller.signal).then(
      (paths) => {
        if (!controller.signal.aborted) {
          setAuthority({
            source,
            genres: [
              ...new Set(
                paths.filter((path) => path.length > 0).map((path) => path.join(':')),
              ),
            ],
            unavailable: false,
          })
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setAuthority({ source, genres: [], unavailable: true })
        }
      },
    )
    return () => controller.abort()
  }, [source, enabled, authority])
  return authority?.source === source ? authority : null
}

function groupGenres(genres: readonly string[]): ReadonlyMap<string, string[]> {
  const groups = new Map<string, string[]>()
  genres.forEach((genre) => {
    const [category] = genre.split(':')
    const group = groups.get(category)
    if (group) group.push(genre)
    else groups.set(category, [genre])
  })
  return groups
}

export default function MapResearchFilters({
  filters,
  onChange,
  authority,
  hasGenreAuthority,
  invalidGenre,
  data,
}: {
  readonly filters?: ResearchFilters
  readonly onChange: (filters?: ResearchFilters) => void
  readonly authority: GenreAuthorityState | null
  readonly hasGenreAuthority: boolean
  readonly invalidGenre: boolean
  readonly data: FragmentMapDataState
}): JSX.Element {
  const id = useId()
  const periodControl = useRef<HTMLSelectElement>(null)
  const groups = useMemo(() => groupGenres(authority?.genres ?? []), [authority])
  const patch = (change: Partial<Record<keyof ResearchFilters, string>>): void =>
    onChange(normalizeMapResearchFilters({ ...filters, ...change }))
  const selectedGenre = filters?.genre

  return (
    <div className="map-tool-panel map-research-filters">
      <Form.Group controlId={`${id}-period`}>
        <Form.Label>Script period</Form.Label>
        <Form.Select
          ref={periodControl}
          value={filters?.scriptPeriod ?? ''}
          onChange={({ currentTarget }) =>
            patch({ scriptPeriod: currentTarget.value, scriptPeriodModifier: '' })
          }
        >
          <option value="">Any period</option>
          {MAP_RESEARCH_PERIODS.map(({ name }) => (
            <option key={name}>{name}</option>
          ))}
        </Form.Select>
      </Form.Group>
      {filters?.scriptPeriod && filters.scriptPeriod !== 'Uncertain' && (
        <Form.Group controlId={`${id}-modifier`}>
          <Form.Label>Period modifier</Form.Label>
          <Form.Select
            value={filters.scriptPeriodModifier ?? ''}
            onChange={({ currentTarget }) =>
              patch({ scriptPeriodModifier: currentTarget.value })
            }
          >
            <option value="">Any modifier</option>
            {periodModifiers.map(({ name }) => (
              <option key={name} value={name}>
                {name === 'None' ? 'No modifier recorded' : name}
              </option>
            ))}
          </Form.Select>
        </Form.Group>
      )}
      <Form.Group controlId={`${id}-genre`}>
        <Form.Label>Genre</Form.Label>
        <Form.Select
          value={selectedGenre ?? ''}
          disabled={groups.size === 0 && !selectedGenre}
          aria-describedby={`${id}-genre-note`}
          aria-invalid={invalidGenre}
          onChange={({ currentTarget }) => patch({ genre: currentTarget.value })}
        >
          <option value="">Any genre</option>
          {selectedGenre && !authority?.genres.includes(selectedGenre) && (
            <option value={selectedGenre}>
              {invalidGenre ? 'Unavailable genre' : mapGenreLabel(selectedGenre)}
            </option>
          )}
          {[...groups].map(([category, genres]) => (
            <optgroup key={category} label={category}>
              {genres.map((genre) => (
                <option key={genre} value={genre}>
                  {mapGenreLabel(genre)}
                </option>
              ))}
            </optgroup>
          ))}
        </Form.Select>
        <Form.Text id={`${id}-genre-note`}>
          {invalidGenre
            ? 'Choose an available genre or clear the genre filter.'
            : !hasGenreAuthority || authority?.unavailable
              ? 'The genre authority is unavailable.'
              : authority
                ? 'Period and genre apply together.'
                : 'Loading the genre authority…'}
        </Form.Text>
      </Form.Group>
      <div className="map-tool-panel__actions">
        <Button
          type="button"
          size="sm"
          variant="outline-secondary"
          disabled={!filters}
          onClick={() => {
            onChange()
            periodControl.current?.focus()
          }}
        >
          Clear research filters
        </Button>
      </div>
      <p className="map-tool-panel__status" role="status">
        {mapResearchCohort(filters)}
      </p>
      <MapCoverageDetails data={data} />
    </div>
  )
}
