import _ from 'lodash'
import BibliographyEntry from 'bibliography/domain/BibliographyEntry'
import {
  FragmentQuery,
  PeriodModifierString,
  PeriodString,
  QueryType,
} from 'query/FragmentQuery'
import { ResearchProjects } from 'research-projects/researchProject'
import replaceTransliteration from 'fragmentarium/domain/replaceTransliteration'

export interface SearchFormState {
  number: string | null
  referenceEntry: { id: string; label: string }
  referenceLabelError: string | null
  pages: string | null
  lemmas: string | null
  lemmaOperator: QueryType | null
  transliteration: string | null
  scriptPeriod: PeriodString
  scriptPeriodModifier: PeriodModifierString
  genre: string | null
  project: keyof typeof ResearchProjects | null
  isValid: boolean
  site: string | null
  museum: string | null
  dossier: string | null
  lemmaSource: NonNullable<FragmentQuery['lemmaSource']> | null
  findspotId: number | string | null
}

export type SearchFormValue =
  | string
  | null
  | undefined
  | QueryType
  | BibliographyEntry
  | keyof typeof ResearchProjects

export function isValidNumber(number?: string): boolean {
  return !number || !/^\[.*\]+$/.test(number.trim())
}

export function isValidFindspotId(
  value: FragmentQuery['findspotId'] | null,
): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string' && !/^\d+$/.test(value)) return false
  const numericValue = Number(value)
  return Number.isSafeInteger(numericValue) && numericValue >= 0
}

export function initializeSearchFormState(
  fragmentQuery: FragmentQuery,
): SearchFormState {
  return {
    number: fragmentQuery.number || null,
    referenceEntry: {
      id: fragmentQuery.bibId || '',
      label: fragmentQuery.bibLabel || '',
    },
    referenceLabelError: null,
    pages: fragmentQuery.pages || null,
    lemmas: fragmentQuery.lemmas || '',
    lemmaOperator: fragmentQuery.lemmaOperator || 'line',
    transliteration: fragmentQuery.transliteration || '',
    scriptPeriod: fragmentQuery.scriptPeriod || '',
    scriptPeriodModifier: fragmentQuery.scriptPeriodModifier || '',
    genre: fragmentQuery.genre || '',
    site: fragmentQuery.site || '',
    isValid:
      isValidNumber(fragmentQuery.number) &&
      isValidFindspotId(fragmentQuery.findspotId),
    project: fragmentQuery.project || null,
    museum: fragmentQuery.museum || null,
    dossier: fragmentQuery.dossier || null,
    lemmaSource: fragmentQuery.lemmaSource || null,
    findspotId: fragmentQuery.findspotId ?? null,
  }
}

export function flattenSearchFormState(state: SearchFormState): FragmentQuery {
  const cleanedTransliteration = _.trimEnd(state.transliteration || '')
  const stateWithoutNull = _.omitBy(
    {
      number: state.number,
      lemmas: state.lemmas,
      lemmaOperator: state.lemmas ? state.lemmaOperator : '',
      bibId: state.referenceEntry.id,
      label: state.referenceEntry.label,
      pages: state.pages,
      transliteration: replaceTransliteration(cleanedTransliteration),
      scriptPeriodModifier: state.scriptPeriod
        ? state.scriptPeriodModifier
        : '',
      scriptPeriod: state.scriptPeriod,
      genre: state.genre,
      site: state.site,
      project: state.project,
      museum: state.museum,
      dossier: state.dossier,
      lemmaSource: state.lemmaSource,
      findspotId: state.findspotId,
    },
    (value) => value === null || value === undefined || value === '',
  )
  return _.omit(stateWithoutNull, 'isValid')
}
