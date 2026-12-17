import _ from 'lodash'
import {
  Rendering,
  RenderingKind,
  SumerianSource,
  UnrenderedReason,
  UnrenderedToken,
} from 'sumerian-dictionary/domain/SumerianWordParts'

export type CuneiformPiece =
  | { readonly kind: 'sign'; readonly value: string }
  | {
      readonly kind: 'missing'
      readonly value: string
      readonly reason: UnrenderedReason
    }

export interface SpellingCuneiform {
  readonly complete: string
  readonly partial: readonly CuneiformPiece[]
  readonly knownWrongCharacters: readonly string[]
}

export interface SpellingQuery {
  readonly source: SumerianSource
  readonly kind: Exclude<RenderingKind, 'base'>
  readonly spelling: string
}

type RenderingIndex = ReadonlyMap<string, readonly Rendering[]>

const placeholders = new Set(['?', 'X'])
const completeSeparator = ' / '
const emptyCuneiform: SpellingCuneiform = {
  complete: '',
  partial: [],
  knownWrongCharacters: [],
}
const renderingIndexes = new WeakMap<readonly Rendering[], RenderingIndex>()

function indexKey(
  source: SumerianSource,
  kind: RenderingKind,
  spelling: string,
): string {
  return [source, kind, spelling.trim()].join('\u0000')
}

function renderingSpellings(rendering: Rendering): readonly string[] {
  const spelling = rendering.spelling.trim()
  return rendering.kind === 'variant'
    ? _.uniq([spelling, rendering.printed.trim() || spelling])
    : [spelling]
}

function indexBySpelling(renderings: readonly Rendering[]): RenderingIndex {
  const byKey = new Map<string, Rendering[]>()
  renderings
    .filter((rendering) => rendering.kind !== 'base')
    .forEach((rendering) =>
      renderingSpellings(rendering).forEach((spelling) => {
        const key = indexKey(rendering.source, rendering.kind, spelling)
        byKey.set(key, [...(byKey.get(key) ?? []), rendering])
      }),
    )
  return byKey
}

function getSpellingIndex(renderings: readonly Rendering[]): RenderingIndex {
  const cached = renderingIndexes.get(renderings)
  if (cached) {
    return cached
  }
  const built = indexBySpelling(renderings)
  renderingIndexes.set(renderings, built)
  return built
}

function isShownComplete(rendering: Rendering): boolean {
  return rendering.complete && Boolean(rendering.cuneiform[0])
}

function unrenderedTokenText({ token, reason }: UnrenderedToken): string {
  return reason === 'noCharacter' && token.length === 1
    ? token.toLowerCase()
    : token
}

function toMissingPiece(token: UnrenderedToken): CuneiformPiece {
  return {
    kind: 'missing',
    value: unrenderedTokenText(token),
    reason: token.reason,
  }
}

function appendPiece(
  pieces: readonly CuneiformPiece[],
  piece: CuneiformPiece,
): readonly CuneiformPiece[] {
  const last = _.last(pieces)
  return last && last.kind === 'sign' && piece.kind === 'sign'
    ? [
        ...pieces.slice(0, -1),
        { kind: 'sign', value: last.value + piece.value },
      ]
    : [...pieces, piece]
}

function placePieces(
  characters: readonly string[],
  tokens: readonly UnrenderedToken[],
): readonly CuneiformPiece[] {
  return characters.reduce<{
    pieces: readonly CuneiformPiece[]
    next: number
  }>(
    ({ pieces, next }, character) =>
      placeholders.has(character)
        ? {
            pieces: appendPiece(pieces, toMissingPiece(tokens[next])),
            next: next + 1,
          }
        : {
            pieces: appendPiece(pieces, { kind: 'sign', value: character }),
            next,
          },
    { pieces: [], next: 0 },
  ).pieces
}

export function getPartialPieces(
  rendering: Rendering,
): readonly CuneiformPiece[] | null {
  const characters = Array.from(rendering.cuneiform[0] ?? '')
  const signs = characters.filter((character) => !placeholders.has(character))
  if (signs.length === 0) {
    return null
  }
  const tokens = rendering.unrendered.filter((token) => token.token)
  if (characters.length - signs.length === tokens.length) {
    return placePieces(characters, tokens)
  }
  return [
    { kind: 'sign', value: signs.join('') },
    ...tokens.map(toMissingPiece),
  ]
}

function toSpellingCuneiform(
  matching: readonly Rendering[],
): SpellingCuneiform {
  const complete = matching.filter(isShownComplete)
  if (complete.length > 0) {
    return {
      complete: _.uniq(
        complete.map((rendering) => rendering.cuneiform[0]),
      ).join(completeSeparator),
      partial: [],
      knownWrongCharacters: _.uniq(
        complete.flatMap((rendering) => rendering.knownWrongCharacters),
      ),
    }
  }
  const partial = _.first(
    matching.flatMap((rendering) => {
      const pieces = getPartialPieces(rendering)
      return pieces ? [{ rendering, pieces }] : []
    }),
  )
  return partial
    ? {
        complete: '',
        partial: partial.pieces,
        knownWrongCharacters: partial.rendering.knownWrongCharacters,
      }
    : emptyCuneiform
}

export function getSpellingCuneiform(
  renderings: readonly Rendering[],
  query: SpellingQuery,
): SpellingCuneiform {
  const key = indexKey(query.source, query.kind, query.spelling)
  return toSpellingCuneiform(getSpellingIndex(renderings).get(key) ?? [])
}

export function hasCuneiform(cuneiform: SpellingCuneiform): boolean {
  return Boolean(cuneiform.complete) || cuneiform.partial.length > 0
}

export function getKeyRenderingSpellings(
  renderings: readonly Rendering[],
): readonly string[] {
  return _.uniq(
    renderings
      .filter((rendering) => rendering.kind === 'key')
      .map((rendering) => rendering.spelling),
  )
}

export function getHeadCuneiform({
  renderings,
  citationForm,
}: {
  renderings: readonly Rendering[]
  citationForm: string
}): SpellingCuneiform {
  const key = renderings.find(
    (rendering) => rendering.kind === 'key' && isShownComplete(rendering),
  )
  if (key) {
    return {
      complete: key.cuneiform[0],
      partial: [],
      knownWrongCharacters: key.knownWrongCharacters,
    }
  }
  const form = getSpellingCuneiform(renderings, {
    source: 'epsd2',
    kind: 'form',
    spelling: citationForm,
  })
  return form.complete ? form : emptyCuneiform
}
