import React, { useEffect, useState } from 'react'
import _ from 'lodash'
import Word, { Derived } from 'dictionary/domain/Word'
import WordService from 'dictionary/application/WordService'
import { derivedWordId } from 'dictionary/domain/gagPatterns'
import { Markdown } from 'common/ui/Markdown'
import GagPatternLabel from 'dictionary/ui/display/GagPatternLabel'
import { SingleDerivative } from 'dictionary/ui/display/WordDisplayParts'
import 'dictionary/ui/display/wordEntry.sass'

type WordsById = Readonly<Record<string, Word>>

function useDerivedWords(
  derived: readonly (readonly Derived[])[],
  wordService: WordService,
): WordsById {
  const [words, setWords] = useState<WordsById>({})
  const ids = _.uniq(derived.flat().map(derivedWordId))
  const key = ids.join('\n')
  useEffect(() => {
    const controller = new AbortController()
    wordService
      .findAll(ids, controller.signal)
      .then((found) => setWords(_.keyBy(found, '_id')))
      .catch(_.noop)
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, wordService])
  return words
}

function DerivedWord({
  entry,
  word,
  labelId,
}: {
  entry: Derived
  word?: Word
  labelId: string
}): JSX.Element {
  return (
    <span className="word-entry__derived-word">
      <SingleDerivative {...entry} />
      {entry.isNew && (
        <span
          className="badge badge-secondary word-entry__new-derivative"
          title="Not listed in the printed CDA"
        >
          new
          <span className="visually-hidden">
            : not listed in the printed CDA
          </span>
        </span>
      )}
      {word && word.guideWord && (
        <span className="word-entry__derived-guide-word">
          {' '}
          &ldquo;
          <Markdown text={word.guideWord} />
          &rdquo;
        </span>
      )}
      {word?.nominalPattern && (
        <GagPatternLabel derivedPattern={word.nominalPattern} id={labelId} />
      )}
    </span>
  )
}

export default function WordDerivedGroups({
  wordId,
  derived,
  wordService,
}: {
  wordId: string
  derived: readonly (readonly Derived[])[]
  wordService: WordService
}): JSX.Element {
  const words = useDerivedWords(derived, wordService)
  return (
    <ol className="word-entry__derived-groups">
      {derived.map((group, groupIndex) => (
        <li key={groupIndex}>
          {group.map((entry, index) => (
            <React.Fragment key={index}>
              {index > 0 && ', '}
              <DerivedWord
                entry={entry}
                word={words[derivedWordId(entry)]}
                labelId={['gag-pattern', wordId, groupIndex, index]
                  .join('-')
                  .replace(/\s/g, '-')}
              />
            </React.Fragment>
          ))}
        </li>
      ))}
    </ol>
  )
}
