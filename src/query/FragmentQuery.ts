import { PeriodModifiers } from 'common/utils/period'
import { Periods } from 'common/utils/periodDefinitions'
import { ResearchProjects } from 'research-projects/researchProject'
import { MuseumKey } from 'fragmentarium/domain/museum'

export type QueryType = 'and' | 'or' | 'line' | 'phrase'
export type PeriodString = keyof typeof Periods | ''
export type PeriodModifierString = keyof typeof PeriodModifiers | ''

export type FragmentQuery = Partial<{
  lemmas: string
  lemmaOperator: QueryType
  limit: number
  offset: number
  count: 'exact' | 'page' | 'none'
  number: string
  pages: string
  transliteration: string
  bibId: string
  bibLabel: string
  scriptPeriod: PeriodString
  scriptPeriodModifier: PeriodModifierString
  genre: string
  site: string
  museum: MuseumKey
  project: keyof typeof ResearchProjects | null
  latest: boolean
  dossier: string
  lemmaSource: 'MACHINE' | 'MACHINE_REVIEWED' | ''
  findspotId: number | string
}>

export type FragmentSearchCriteria = Omit<
  FragmentQuery,
  'limit' | 'offset' | 'count'
>
