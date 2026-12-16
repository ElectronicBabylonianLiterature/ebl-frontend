import React from 'react'
import { useCallback, useState } from 'react'
import { Text } from 'transliteration/domain/text'
import 'fragmentarium/ui/fragment/lemma-annotation/Lemmatizer.sass'
import WordService from 'dictionary/application/WordService'
import EditableToken from 'fragmentarium/ui/fragment/linguistic-annotation/EditableToken'
import Word from 'dictionary/domain/Word'
import withData from 'http/withData'
import { isCancellation } from 'common/utils/abortError'
import { LemmaOption } from 'fragmentarium/ui/lemmatization/lemmaOptions'
import LemmaAnnotation, {
  LemmaAnnotatorProps,
} from 'fragmentarium/ui/fragment/lemma-annotation/LemmaAnnotation'

type LemmaId = string
type LemmaWordMap = ReadonlyMap<LemmaId, Word>

const createEditableTokens = (
  text: Text,
  words: LemmaWordMap,
): EditableToken[] => {
  const tokens: EditableToken[] = []
  let indexInText = 0

  text.allLines.forEach((line, lineIndex) => {
    line.content.forEach((token, indexInLine) => {
      if (token.lemmatizable) {
        const lemmas = (token.uniqueLemma ?? []).map((lemma) => {
          return new LemmaOption(words.get(lemma) ?? lemma)
        })
        tokens.push(
          new EditableToken(token, indexInText, indexInLine, lineIndex, lemmas),
        )
        indexInText++
      }
    })
  })
  return tokens
}

const LoadWords = withData<
  Omit<LemmaAnnotatorProps, 'editableTokens'>,
  {
    wordService: WordService
    savedText: boolean
  },
  EditableToken[]
>(
  ({ data, ...props }) => <LemmaAnnotation {...props} editableTokens={data} />,
  (props, signal) => {
    const tokens: Set<string> = new Set(
      props.text.allLines
        .flatMap((line) => line.content)
        .flatMap((token) => token.uniqueLemma || []),
    )

    return props.wordService
      .findAll([...tokens], signal)
      .then((words) => new Map(words.map((word) => [word._id, word])))
      .then((wordMap) => createEditableTokens(props.text, wordMap))
      .catch((error: Error) => {
        if (props.savedText && !isCancellation(error, signal)) {
          throw new Error(
            'Lemmatization was saved, but the dictionary could not reload. Retry loading the dictionary.',
          )
        }
        throw error
      })
  },
  {
    watch: (props) => [props.text],
    retry: true,
  },
)

export const InitializeLemmatizer = (
  props: Omit<LemmaAnnotatorProps, 'editableTokens' | 'setText'>,
): JSX.Element => {
  const [text, setText] = useState<Text>(props.text)
  const [savedText, setSavedText] = useState(false)
  const updateSavedText = useCallback<
    React.Dispatch<React.SetStateAction<Text>>
  >((next) => {
    setSavedText(true)
    setText(next)
  }, [])

  return (
    <LoadWords
      {...props}
      text={text}
      setText={updateSavedText}
      savedText={savedText}
    />
  )
}
