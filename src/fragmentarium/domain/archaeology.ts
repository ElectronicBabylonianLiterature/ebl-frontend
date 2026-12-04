import Reference from 'bibliography/domain/Reference'
import _ from 'lodash'

export type SiteKey = string
export interface ExcavationSite {
  readonly name: string
  readonly abbreviation: string
  readonly parent: string | null
}

export const excavationSites: Record<string, ExcavationSite> = {
  '': {
    name: '',
    abbreviation: '',
    parent: null,
  },
}
export type BuildingType =
  | 'RESIDENTIAL'
  | 'TEMPLE'
  | 'PALACE'
  | 'OTHER_MONUMENTAL'
  | 'UNKNOWN'
  | 'NOT_IN_BUILDING'

export interface ExcavationPlan {
  readonly svg: string
  readonly references: readonly Reference[]
}
export class PartialDate {
  readonly year: number
  readonly month?: number | null
  readonly day?: number | null

  constructor(
    year: number,
    month: number | null = null,
    day: number | null = null,
  ) {
    this.year = year
    this.month = month
    this.day = day
  }

  toString(): string {
    return this.toLocaleString()
  }

  toLocaleString(locale = 'default'): string {
    if (this.isBCE()) {
      return this.formatBCE()
    }
    return this.formatCE(locale)
  }

  private isBCE(): boolean {
    return this.year < 0
  }

  private formatBCE(): string {
    return `${Math.abs(this.year)} BCE`
  }

  private formatCE(locale: string): string {
    const options = this.getDateFormatOptions()
    const date = this.createDate()
    return new Intl.DateTimeFormat(locale, options).format(date)
  }

  private getDateFormatOptions(): Intl.DateTimeFormatOptions {
    if (this.day) {
      return { year: 'numeric', month: '2-digit', day: '2-digit' }
    }
    if (this.month) {
      return { year: 'numeric', month: '2-digit' }
    }
    return { year: 'numeric' }
  }

  private createDate(): Date {
    return new Date(this.year, (this.month || 1) - 1, this.day || 1)
  }
}

export type DateRange = {
  start: PartialDate
  end?: PartialDate | null
  notes?: string | null
}
type Stringlike = string | number | null | undefined
function pad(s?: Stringlike, left = ' ', right = ' '): string {
  return s ? `${left}${s}${right}` : ''
}

function padRight(s: Stringlike, right = ' '): string {
  return pad(s, '', right)
}
function parenthesize(s: Stringlike, suffix = ''): string {
  return pad(s, '(', `)${suffix}`)
}
function join(parts: Stringlike[], separator = ' '): string {
  return _.compact(parts).join(separator)
}
function addFullstop(s: Stringlike): string {
  return padRight(_.trimEnd(`${s}`, ' .'), '.')
}

type FindspotOptions = {
  readonly site?: ExcavationSite
  readonly sector?: string
  readonly area?: string
  readonly building?: string
  readonly buildingType?: BuildingType | null
  readonly levelLayerPhase?: string
  readonly date?: DateRange | null
  readonly plans?: readonly ExcavationPlan[]
  readonly room?: string
  readonly context?: string
  readonly primaryContext?: boolean | null
  readonly notes?: string
  readonly siteId?: string | null
}

export class Findspot {
  readonly site: ExcavationSite
  readonly sector: string
  readonly area: string
  readonly building: string
  readonly buildingType: BuildingType | null
  readonly levelLayerPhase: string
  readonly date: DateRange | null
  readonly plans: readonly ExcavationPlan[]
  readonly room: string
  readonly context: string
  readonly primaryContext: boolean | null
  readonly notes: string
  readonly siteId?: string | null

  constructor(
    readonly id: number,
    options: FindspotOptions = {},
  ) {
    this.site = options.site ?? excavationSites['']
    this.sector = options.sector ?? ''
    this.area = options.area ?? ''
    this.building = options.building ?? ''
    this.buildingType = options.buildingType ?? null
    this.levelLayerPhase = options.levelLayerPhase ?? ''
    this.date = options.date ?? null
    this.plans = options.plans ?? []
    this.room = options.room ?? ''
    this.context = options.context ?? ''
    this.primaryContext = options.primaryContext ?? null
    this.notes = options.notes ?? ''
    this.siteId = options.siteId
  }

  private dateString(): string {
    const start = this.date?.start.toString()
    const end = this.date?.end?.toString()
    const range = end ? `${start} – ${end}` : start

    return join([range, this.date?.notes], ', ')
  }

  private get premises(): string {
    const buildingType = _.capitalize(this.buildingType || '').replaceAll(
      '_',
      ' ',
    )
    return join([
      join([this.sector, this.area, this.building], ' > '),
      parenthesize(buildingType),
    ])
  }

  private get primaryContextString(): string {
    switch (this.primaryContext) {
      case true:
        return 'primary context'
      case false:
        return 'secondary context'
      case null:
        return ''
    }
  }

  toString(): string {
    const layer = join([this.levelLayerPhase, parenthesize(this.dateString())])
    const context = join([
      this.context,
      parenthesize(this.primaryContextString),
    ])

    const parts = addFullstop(
      join([this.premises, layer, this.room, context], ', '),
    )
    return addFullstop(join([parts, this.notes]))
  }
}

export interface Archaeology {
  readonly excavationNumber?: string
  readonly site?: ExcavationSite
  readonly siteId?: string | null
  readonly isRegularExcavation?: boolean
  readonly date?: DateRange | null
  readonly findspotId?: number | null
  readonly findspot?: Findspot | null
  readonly isFindspotUncertain?: boolean | null
}
