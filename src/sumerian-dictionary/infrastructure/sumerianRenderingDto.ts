import {
  Epsd2Form,
  FormTag,
  FormTagCode,
  Rendering,
  RenderingKind,
  SignCandidate,
  SignPosition,
  SumerianSource,
} from 'sumerian-dictionary/domain/SumerianWordParts'

export type WithOptional<T, K extends keyof T> = Omit<T, K> &
  Partial<Pick<T, K>>

type FormTagDto = Omit<FormTag, 'codes'> & {
  readonly codes: readonly WithOptional<FormTagCode, 'meaning' | 'label'>[]
}

export type Epsd2FormDto = Omit<Epsd2Form, 'tags'> & {
  readonly tags?: readonly FormTagDto[]
}

type SignCandidateDto = WithOptional<
  SignCandidate,
  'characterList' | 'knownWrongCharacter' | 'formOf' | 'listNumber'
>

type SignPositionDto = Omit<
  WithOptional<
    SignPosition,
    'determinative' | 'optional' | 'gloss' | 'printed'
  >,
  'candidates'
> & {
  readonly candidates: readonly SignCandidateDto[]
}

export type RenderingDto = WithOptional<
  Omit<Rendering, 'source' | 'kind' | 'printed' | 'signs' | 'doubtful'>,
  'unrendered' | 'signLists' | 'knownWrongCharacters'
>

export type SignedRenderingDto = RenderingDto & {
  readonly signs: readonly SignPositionDto[]
}

export type AttingerVariantRenderingDto = SignedRenderingDto & {
  readonly printed?: string
}

export type Epsd2BaseRenderingDto = SignedRenderingDto & {
  readonly doubtful?: boolean
}

type AnyRenderingDto = RenderingDto & {
  readonly signs?: readonly SignPositionDto[]
  readonly printed?: string
  readonly doubtful?: boolean
}

function toSignCandidate(dto: SignCandidateDto): SignCandidate {
  return {
    ...dto,
    characterList: dto.characterList ?? '',
    knownWrongCharacter: dto.knownWrongCharacter ?? false,
    formOf: dto.formOf ?? [],
    listNumber: dto.listNumber ?? null,
  }
}

function toSignPosition(dto: SignPositionDto): SignPosition {
  return {
    ...dto,
    candidates: dto.candidates.map(toSignCandidate),
    determinative: dto.determinative ?? false,
    optional: dto.optional ?? false,
    gloss: dto.gloss ?? false,
    printed: dto.printed ?? '',
  }
}

export function toRenderingLists(
  dto: RenderingDto,
): Pick<Rendering, 'unrendered' | 'signLists' | 'knownWrongCharacters'> {
  return {
    unrendered: dto.unrendered ?? [],
    signLists: dto.signLists ?? [],
    knownWrongCharacters: dto.knownWrongCharacters ?? [],
  }
}

export function toRenderings(
  dtos: readonly AnyRenderingDto[],
  source: SumerianSource,
  kind: RenderingKind,
): readonly Rendering[] {
  return dtos.map((dto) => ({
    ...dto,
    source,
    kind,
    ...toRenderingLists(dto),
    printed: dto.printed ?? '',
    signs: (dto.signs ?? []).map(toSignPosition),
    doubtful: dto.doubtful ?? false,
  }))
}

export function toEpsd2Form(dto: Epsd2FormDto): Epsd2Form {
  return {
    ...dto,
    tags: (dto.tags ?? []).map((tag) => ({
      ...tag,
      codes: tag.codes.map((code) => ({
        ...code,
        meaning: code.meaning ?? '',
        label: code.label ?? '',
      })),
    })),
  }
}
