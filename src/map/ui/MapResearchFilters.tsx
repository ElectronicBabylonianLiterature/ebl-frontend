import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Button, Form } from 'react-bootstrap'
import { periodModifiers } from 'common/utils/period'
import {
  MAP_RESEARCH_PERIODS,
  type MapResearchFilters as ResearchFilters,
  mapGenreLabel,
  mapResearchCohort,
  mapResearchFilterKey,
  normalizeMapResearchFilters,
} from 'fragmentarium/domain/mapResearchFilters'
import type { FragmentMapDataState } from 'map/domain/useFragmentMapData'
import MapCoverageDetails, {
  coverageResultMessage,
} from 'map/ui/MapCoverageDetails'
import {
  isUnavailableGenre,
  type MapGenreList,
} from 'map/ui/useMapGenreAuthority'

function groupGenres(genres: MapGenreList): ReadonlyMap<string, string[]> {
  const groups = new Map<string, string[]>()
  if (typeof genres === 'string') return groups
  genres.forEach((genre) => {
    const [category] = genre.split(':')
    const group = groups.get(category)
    if (group) group.push(genre)
    else groups.set(category, [genre])
  })
  return groups
}

type FilterPatch = Partial<Record<keyof ResearchFilters, string>>

interface FilterControlProps {
  readonly id: string
  readonly patch: (change: FilterPatch) => void
  readonly periodControl: React.RefObject<HTMLSelectElement>
}

function PeriodFilters({
  id,
  draft,
  patch,
  periodControl,
}: FilterControlProps & { readonly draft?: ResearchFilters }): JSX.Element {
  return (
    <>
      <Form.Group controlId={`${id}-period`}>
        <Form.Label>Script period</Form.Label>
        <Form.Select
          ref={periodControl}
          value={draft?.scriptPeriod ?? ''}
          onChange={({ currentTarget }) =>
            patch({
              scriptPeriod: currentTarget.value,
              scriptPeriodModifier: '',
            })
          }
        >
          <option value="">Any period</option>
          {MAP_RESEARCH_PERIODS.map(({ name }) => (
            <option key={name}>{name}</option>
          ))}
        </Form.Select>
      </Form.Group>
      {draft?.scriptPeriod && draft.scriptPeriod !== 'Uncertain' && (
        <Form.Group controlId={`${id}-modifier`}>
          <Form.Label>Period modifier</Form.Label>
          <Form.Select
            value={draft.scriptPeriodModifier ?? ''}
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
    </>
  )
}

function genreNote(genres: MapGenreList, invalidGenre: boolean): string {
  if (invalidGenre)
    return 'This genre is unavailable. Choose a genre or select Any genre, then apply.'
  const messages = {
    unavailable: 'The genre authority is unavailable.',
    loading: 'Loading the genre authority…',
  }
  return typeof genres === 'string'
    ? messages[genres]
    : 'Period and genre apply together.'
}

function GenreFilters({
  id,
  selectedGenre,
  invalidGenre,
  genres,
  groups,
  patch,
  periodControl,
  retryGenres,
}: FilterControlProps & {
  readonly selectedGenre?: string
  readonly invalidGenre: boolean
  readonly genres: MapGenreList
  readonly groups: ReadonlyMap<string, string[]>
  readonly retryGenres?: () => void
}): JSX.Element {
  return (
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
        {selectedGenre && (typeof genres === 'string' || invalidGenre) && (
          <option value={selectedGenre}>{mapGenreLabel(selectedGenre)}</option>
        )}
        {[...groups].map(([category, entries]) => (
          <optgroup key={category} label={category}>
            {entries.map((genre) => (
              <option key={genre} value={genre}>
                {mapGenreLabel(genre)}
              </option>
            ))}
          </optgroup>
        ))}
      </Form.Select>
      <Form.Text id={`${id}-genre-note`}>
        {genreNote(genres, invalidGenre)}
      </Form.Text>
      {genres === 'unavailable' && retryGenres && (
        <Button
          type="button"
          size="sm"
          variant="outline-secondary"
          onClick={() => {
            periodControl.current?.focus()
            retryGenres()
          }}
        >
          Retry genres
        </Button>
      )}
    </Form.Group>
  )
}

export default function MapResearchFilters({
  filters,
  onChange,
  genres,
  retryGenres,
  retryGeometry,
  data,
}: {
  readonly filters?: ResearchFilters
  readonly onChange: (filters?: ResearchFilters) => void
  readonly genres: MapGenreList
  readonly retryGenres?: () => void
  readonly retryGeometry?: () => void
  readonly data: FragmentMapDataState
}): JSX.Element {
  const id = useId()
  const periodControl = useRef<HTMLSelectElement>(null)
  const [staged, setStaged] = useState<{
    key: string
    filters?: ResearchFilters
  }>()
  const groups = useMemo(() => groupGenres(genres), [genres])
  const filterKey = mapResearchFilterKey(filters)
  useEffect(() => {
    setStaged(undefined)
  }, [filterKey])
  const draft = staged?.key === filterKey ? staged.filters : filters
  const draftKey = mapResearchFilterKey(draft)
  const patch = (change: FilterPatch): void =>
    setStaged({
      key: filterKey,
      filters: normalizeMapResearchFilters({ ...draft, ...change }),
    })
  const selectedGenre = draft?.genre
  const invalidGenre = isUnavailableGenre(genres, selectedGenre)
  const invalidAppliedGenre = isUnavailableGenre(genres, filters?.genre)
  const canApply =
    draftKey !== filterKey &&
    !invalidGenre &&
    (!selectedGenre || typeof genres !== 'string')
  const result = invalidAppliedGenre
    ? 'Choose an available genre or remove the genre filter to load records.'
    : coverageResultMessage(data)

  const apply = (next?: ResearchFilters): void => {
    setStaged(undefined)
    onChange(next)
  }

  return (
    <Form
      aria-label="Research filters"
      className="map-tool-panel map-research-filters"
      onSubmit={(event) => {
        event.preventDefault()
        if (canApply) apply(draft)
      }}
    >
      <PeriodFilters
        id={id}
        draft={draft}
        patch={patch}
        periodControl={periodControl}
      />
      <GenreFilters
        id={id}
        selectedGenre={selectedGenre}
        invalidGenre={invalidGenre}
        genres={genres}
        groups={groups}
        patch={patch}
        periodControl={periodControl}
        retryGenres={retryGenres}
      />
      <div className="map-tool-panel__actions">
        <Button
          type="submit"
          size="sm"
          variant="primary"
          aria-disabled={!canApply}
        >
          Apply filters
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline-secondary"
          disabled={!filters && !draft}
          onClick={() => {
            apply()
            periodControl.current?.focus()
          }}
        >
          Clear filters
        </Button>
      </div>
      <p className="map-tool-panel__status" role="status">
        {invalidAppliedGenre
          ? result
          : `Applied cohort: ${mapResearchCohort(filters)} · ${result}`}
      </p>
      {retryGeometry && (
        <Button
          type="button"
          size="sm"
          variant="outline-secondary"
          onClick={() => {
            periodControl.current?.focus()
            retryGeometry()
          }}
        >
          Retry coverage geometry
        </Button>
      )}
      <MapCoverageDetails data={data} />
    </Form>
  )
}
