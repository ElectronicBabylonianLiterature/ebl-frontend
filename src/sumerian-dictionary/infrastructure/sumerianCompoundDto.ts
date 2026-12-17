import {
  CompoundLink,
  CompoundMeaning,
  CompoundRenderingPart,
  CompoundSense,
} from 'sumerian-dictionary/domain/SumerianCompound'
import { WithOptional } from 'sumerian-dictionary/infrastructure/sumerianRenderingDto'
import {
  toWordLink,
  WordLinkDto,
} from 'sumerian-dictionary/infrastructure/sumerianWordLinkDto'

type CompoundSenseDto = WithOptional<
  CompoundSense,
  'number' | 'qualifier' | 'english' | 'context'
>

type CompoundMeaningDto = WithOptional<
  Omit<CompoundMeaning, 'groups'>,
  'division' | 'label'
> & {
  readonly groups?: readonly { readonly senses?: readonly CompoundSenseDto[] }[]
}

export type CompoundLinkDto = WordLinkDto & {
  readonly meanings?: readonly CompoundMeaningDto[]
  readonly rendering?: {
    readonly parts?: readonly CompoundRenderingPart[]
  } | null
}

function toCompoundSense(dto: CompoundSenseDto): CompoundSense {
  return {
    number: dto.number ?? 0,
    qualifier: dto.qualifier ?? '',
    gloss: dto.gloss,
    english: dto.english ?? '',
    context: dto.context ?? '',
  }
}

function toCompoundMeaning(dto: CompoundMeaningDto): CompoundMeaning {
  return {
    division: dto.division ?? '',
    label: dto.label ?? '',
    groups: (dto.groups ?? []).map((group) => ({
      senses: (group.senses ?? []).map(toCompoundSense),
    })),
  }
}

export function toCompoundLink(dto: CompoundLinkDto): CompoundLink {
  return {
    ...toWordLink(dto),
    meanings: (dto.meanings ?? []).map(toCompoundMeaning),
    renderingParts: (dto.rendering?.parts ?? []).map((part) => ({
      text: part.text,
      cuneiform: part.cuneiform,
    })),
  }
}
