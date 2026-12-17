import React from 'react'
import { SignPosition } from 'sumerian-dictionary/domain/SumerianWordParts'
import { groupGlossRuns } from 'sumerian-dictionary/domain/sumerianSigns'
import { glossTitle } from 'sumerian-dictionary/ui/sumerianSignTitles'
import {
  ExplanationArea,
  ExplanationDisclosure,
  useExplanationDisclosure,
} from 'sumerian-dictionary/ui/SumerianExplanation'
import { NotASignChip, SignChip } from 'sumerian-dictionary/ui/SumerianSignChip'

function PositionChips({
  position,
  id,
  disclosure,
}: {
  position: SignPosition
  id: string
  disclosure: ExplanationDisclosure
}): JSX.Element {
  if (position.kind !== 'sign' || position.candidates.length === 0) {
    return <NotASignChip position={position} id={id} disclosure={disclosure} />
  }
  const chips = position.candidates.map((candidate, index) => (
    <SignChip
      key={index}
      position={position}
      candidate={candidate}
      id={`${id}-${index}`}
      disclosure={disclosure}
    />
  ))
  return position.candidates.length > 1 ? (
    <span
      className="SumerianDictionary__chip-alternatives"
      role="group"
      aria-label="Read either way"
      title="Read either way"
    >
      {chips}
    </span>
  ) : (
    <>{chips}</>
  )
}

export default function SumerianSignSequence({
  positions,
}: {
  positions: readonly SignPosition[]
}): JSX.Element {
  const disclosure = useExplanationDisclosure()
  return (
    <ExplanationArea disclosure={disclosure}>
      <div className="SumerianDictionary__sign-sequence">
        {groupGlossRuns(positions).map((run, runIndex) => {
          const chips = run.positions.map((position, index) => (
            <PositionChips
              key={index}
              position={position}
              id={`${runIndex}-${index}`}
              disclosure={disclosure}
            />
          ))
          return run.gloss ? (
            <span
              key={runIndex}
              className="SumerianDictionary__gloss"
              title={glossTitle}
            >
              <span className="SumerianDictionary__gloss-label">gloss</span>
              <span className="SumerianDictionary__gloss-signs">{chips}</span>
            </span>
          ) : (
            <React.Fragment key={runIndex}>{chips}</React.Fragment>
          )
        })}
      </div>
    </ExplanationArea>
  )
}
