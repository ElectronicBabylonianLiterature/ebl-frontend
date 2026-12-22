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
import {
  ExplanationButton,
  ExplanationDisclosure,
} from 'sumerian-dictionary/ui/SumerianExplanation'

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

export interface CuneiformWarning {
  readonly id: string
  readonly disclosure: ExplanationDisclosure
}

export function CuneiformView({
  cuneiform,
  className,
  warning,
}: {
  cuneiform: SpellingCuneiform
  className: string
  warning: CuneiformWarning
}): JSX.Element | null {
  const characters = cuneiform.knownWrongCharacters
  return hasCuneiform(cuneiform) ? (
    <span className={className}>
      <CuneiformContent cuneiform={cuneiform} />
      {characters.length > 0 && (
        <ExplanationButton
          warning
          explanation={{
            id: warning.id,
            label: `known-wrong character ${characters.join(' ')}`,
            text: `${getKnownWrongCharacterText(characters)}.`,
          }}
          disclosure={warning.disclosure}
        />
      )}
    </span>
  ) : null
}

export default function SumerianCuneiform({
  renderings,
  query,
  disclosure,
}: {
  renderings: readonly Rendering[]
  query: SpellingQuery
  disclosure: ExplanationDisclosure
}): JSX.Element | null {
  return (
    <CuneiformView
      cuneiform={getSpellingCuneiform(renderings, query)}
      className="SumerianDictionary__cuneiform"
      warning={{
        id: `${query.source} ${query.kind} ${query.spelling}`,
        disclosure,
      }}
    />
  )
}
