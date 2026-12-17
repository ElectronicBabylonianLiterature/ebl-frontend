import React from 'react'
import {
  getSpellingCuneiform,
  hasCuneiform,
  SpellingCuneiform,
  SpellingQuery,
} from 'sumerian-dictionary/domain/sumerianRendering'
import { Rendering } from 'sumerian-dictionary/domain/SumerianWordParts'
import {
  getKnownWrongCharacterText,
  unrenderedTitles,
} from 'sumerian-dictionary/ui/sumerianSignTitles'

function CuneiformContent({
  cuneiform,
}: {
  cuneiform: SpellingCuneiform
}): JSX.Element {
  return cuneiform.complete ? (
    <>{cuneiform.complete}</>
  ) : (
    <>
      {cuneiform.partial.map((piece, index) =>
        piece.kind === 'sign' ? (
          <React.Fragment key={index}>{piece.value}</React.Fragment>
        ) : (
          <span
            key={index}
            className="SumerianDictionary__cuneiform-missing"
            title={unrenderedTitles[piece.reason]}
          >
            {piece.value}
          </span>
        ),
      )}
    </>
  )
}

function KnownWrongCharacterIcon({
  characters,
}: {
  characters: readonly string[]
}): JSX.Element {
  const text = getKnownWrongCharacterText(characters)
  return (
    <i
      className="fas fa-exclamation-triangle SumerianDictionary__warning-icon"
      title={text}
      aria-label={text}
      role="img"
    />
  )
}

export function CuneiformView({
  cuneiform,
  className,
}: {
  cuneiform: SpellingCuneiform
  className: string
}): JSX.Element | null {
  return hasCuneiform(cuneiform) ? (
    <span className={className}>
      <CuneiformContent cuneiform={cuneiform} />
      {cuneiform.knownWrongCharacters.length > 0 && (
        <KnownWrongCharacterIcon characters={cuneiform.knownWrongCharacters} />
      )}
    </span>
  ) : null
}

export default function SumerianCuneiform({
  renderings,
  query,
}: {
  renderings: readonly Rendering[]
  query: SpellingQuery
}): JSX.Element | null {
  return (
    <CuneiformView
      cuneiform={getSpellingCuneiform(renderings, query)}
      className="SumerianDictionary__cuneiform"
    />
  )
}
