import {
  AttestationPart,
  CompoundAttestation,
  CompoundLink,
  CompoundMeaning,
  CompoundRendering,
  CompoundRenderingPart,
  CompoundSense,
  HeadwordMark,
  NoteCall,
  PartMark,
  PartNoteCall,
  SensePart,
} from 'sumerian-dictionary/domain/SumerianCompound'
import {
  RenderingDto,
  toRenderingLists,
  WithOptional,
} from 'sumerian-dictionary/infrastructure/sumerianRenderingDto'
import {
  toWordLink,
  WordLinkDto,
} from 'sumerian-dictionary/infrastructure/sumerianWordLinkDto'

interface MarkedDto<Call, Mark> {
  readonly noteCalls?: readonly Call[]
  readonly marks?: readonly Mark[]
}

type CompoundSenseDto = Partial<
  Omit<CompoundSense, 'gloss' | 'noteCalls' | 'marks'>
> &
  Pick<CompoundSense, 'gloss'> &
  MarkedDto<PartNoteCall<SensePart>, PartMark<SensePart>>

type CompoundAttestationDto = Partial<
  Omit<CompoundAttestation, 'noteCalls' | 'marks'>
> &
  MarkedDto<PartNoteCall<AttestationPart>, PartMark<AttestationPart>>

type CompoundMeaningDto = Partial<Pick<CompoundMeaning, 'division' | 'label'>> &
  MarkedDto<NoteCall, HeadwordMark> & {
    readonly groups?: readonly {
      readonly senses?: readonly CompoundSenseDto[]
      readonly attestations?: readonly CompoundAttestationDto[]
    }[]
  }

type CompoundRenderingDto = RenderingDto & {
  readonly parts: readonly WithOptional<CompoundRenderingPart, 'cuneiform'>[]
}

export type CompoundLinkDto = WordLinkDto & {
  readonly meanings?: readonly CompoundMeaningDto[]
  readonly rendering?: CompoundRenderingDto | null
}

function toMarks<Call, Mark>(
  dto: MarkedDto<Call, Mark>,
): { readonly noteCalls: readonly Call[]; readonly marks: readonly Mark[] } {
  return { noteCalls: dto.noteCalls ?? [], marks: dto.marks ?? [] }
}

function toCompoundSense(dto: CompoundSenseDto): CompoundSense {
  return {
    number: dto.number ?? 0,
    qualifier: dto.qualifier ?? '',
    gloss: dto.gloss,
    quoted: dto.quoted ?? false,
    context: dto.context ?? '',
    separator: dto.separator ?? '',
    english: dto.english ?? '',
    ...toMarks(dto),
  }
}

function toCompoundAttestation(
  dto: CompoundAttestationDto,
): CompoundAttestation {
  return {
    context: dto.context ?? '',
    work: dto.work ?? '',
    passage: dto.passage ?? '',
    comment: dto.comment ?? '',
    separator: dto.separator ?? '',
    edition: dto.edition ?? 'uncatalogued',
    etcsl: dto.etcsl ?? '',
    compositionId: dto.compositionId ?? '',
    abbreviationId: dto.abbreviationId ?? '',
    ...toMarks(dto),
  }
}

function toCompoundMeaning(dto: CompoundMeaningDto): CompoundMeaning {
  return {
    division: dto.division ?? '',
    label: dto.label ?? '',
    groups: (dto.groups ?? []).map((group) => ({
      senses: (group.senses ?? []).map(toCompoundSense),
      attestations: (group.attestations ?? []).map(toCompoundAttestation),
    })),
    ...toMarks(dto),
  }
}

function toCompoundRendering(dto: CompoundRenderingDto): CompoundRendering {
  return {
    spelling: dto.spelling,
    cuneiform: dto.cuneiform,
    complete: dto.complete,
    ...toRenderingLists(dto),
    parts: dto.parts.map((part) => ({
      text: part.text,
      cuneiform: part.cuneiform ?? [],
    })),
  }
}

export function toCompoundLink(dto: CompoundLinkDto): CompoundLink {
  return {
    ...toWordLink(dto),
    meanings: (dto.meanings ?? []).map(toCompoundMeaning),
    rendering: dto.rendering ? toCompoundRendering(dto.rendering) : null,
  }
}
