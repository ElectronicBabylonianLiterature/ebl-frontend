import _ from 'lodash'
import { GlossaryData, GlossaryToken } from 'transliteration/domain/glossary'
import WordService from 'dictionary/application/WordService'
import { Text } from 'transliteration/domain/text'
import Label from 'transliteration/domain/Label'
import { AnyWord } from 'transliteration/domain/token'
import { AbstractLine } from 'transliteration/domain/abstract-line'
import { TextLine } from 'transliteration/domain/text-line'
import {
  isTextLine,
  isObjectAtLine,
  isSurfaceAtLine,
  isColumnAtLine,
  isAnyWord,
} from 'transliteration/domain/type-guards'

type LabeledLine = readonly [Label, TextLine]

function updateLabel(label: Label, line: AbstractLine): Label {
  if (isObjectAtLine(line)) {
    return label.setObject(line.label)
  }
  if (isSurfaceAtLine(line)) {
    return label.setSurface(line.label)
  }
  if (isColumnAtLine(line)) {
    return label.setColumn(line.label)
  }
  return label
}

function labelLines(text: Text): LabeledLine[] {
  let label = new Label()
  const labeledLines: LabeledLine[] = []
  text.lines.forEach((line) => {
    if (isTextLine(line)) {
      labeledLines.push([label.setLineNumber(line.lineNumber), line])
    } else {
      label = updateLabel(label, line)
    }
  })
  return labeledLines
}

function createGlossaryData(tokens: GlossaryToken[]): GlossaryData {
  return _(tokens)
    .groupBy((token) => token.uniqueLemma)
    .toPairs()
    .sortBy(_.head)
    .value()
}

export default class GlossaryFactory {
  private readonly dictionary: WordService

  constructor(dictionary: WordService) {
    this.dictionary = dictionary
  }

  createGlossary(text: Text, signal?: AbortSignal): Promise<GlossaryData> {
    const labeledLines = labelLines(text)
    const tokensMap = labeledLines.flatMap((line) =>
      this.createTokensMapForLine(line),
    )
    return this.createTokens(tokensMap, signal).then(createGlossaryData)
  }

  private createTokensMapForLine([label, line]: LabeledLine): {
    label: Label
    token: AnyWord
    lemma: string
  }[] {
    return line.content
      .filter(isAnyWord)
      .filter((token: AnyWord) => token.lemmatizable)
      .flatMap((token) =>
        token.uniqueLemma?.map((lemma) => ({
          label: label,
          token: token,
          lemma: lemma,
        })),
      )
  }

  private createTokens(
    tokens: {
      label: Label
      token: AnyWord
      lemma: string
    }[],
    signal?: AbortSignal,
  ): Promise<GlossaryToken[]> {
    const lemmas = [...new Set(tokens.map((token) => token.lemma))]
    return this.dictionary.findAll(lemmas, signal).then((dictionaryWords) => {
      const byId = new Map(dictionaryWords.map((word) => [word._id, word]))
      return tokens.map((token) => ({
        label: token.label,
        value: token.token.value,
        word: token.token,
        uniqueLemma: token.lemma,
        dictionaryWord: byId.get(token.lemma) ?? null,
      }))
    })
  }
}
