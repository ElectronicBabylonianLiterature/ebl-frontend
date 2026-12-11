import React, { useContext, useState } from 'react'
import _ from 'lodash'
import { Link } from 'react-router-dom'
import DisplayToken from 'transliteration/ui/DisplayToken'
import { GlossaryToken } from 'transliteration/domain/glossary'
import { Label, statusAbbreviation } from 'transliteration/domain/labels'
import DictionaryWord from 'dictionary/domain/Word'
import lineNumberToString from 'transliteration/domain/lineNumberToString'
import {
  createLemmaMap,
  LemmaMap,
  LineLemmasContext,
} from 'transliteration/ui/LineLemmasContext'
import { LemmaPopover } from 'transliteration/ui/WordInfo'
import RouterLinkModeContext from 'common/ui/RouterLinkModeContext'

export default function GlossaryLine({
  tokens,
  useRouterLinks,
}: {
  tokens: readonly GlossaryToken[]
  useRouterLinks?: boolean
}): JSX.Element {
  const useRouterLinksFromContext = useContext(RouterLinkModeContext)
  const shouldUseRouterLinks =
    useRouterLinks === undefined ? useRouterLinksFromContext : useRouterLinks

  const firstToken = tokens[0]
  if (!firstToken) return <></>
  const word = firstToken.dictionaryWord

  return (
    <div>
      {word ? (
        <>
          <GlossaryLemma word={word} useRouterLinks={shouldUseRouterLinks} />
          {', '}
          <GlossaryGuideword word={word} />
        </>
      ) : (
        <span className="text-warning">
          {firstToken.uniqueLemma} (unresolved dictionary entry)
        </span>
      )}
      {': '}
      {_(tokens)
        .groupBy((token) => token.value)
        .toPairs()
        .map(([value, tokensByValue], index) => (
          <React.Fragment key={value}>
            {index > 0 && ', '}
            <GlossaryWord tokens={tokensByValue} />
          </React.Fragment>
        ))
        .value()}
    </div>
  )
}

function GlossaryLemma({
  word,
  useRouterLinks,
}: {
  word: DictionaryWord
  useRouterLinks: boolean
}): JSX.Element {
  const dictionaryPath = `/dictionary/${word._id}`
  return (
    <>
      {useRouterLinks ? (
        <Link to={dictionaryPath}>
          <span className="Glossary__lemma">{word.lemma.join(' ')}</span>
          {word.homonym !== 'I' && (
            <span className="Glossary__homonym"> {word.homonym}</span>
          )}
        </Link>
      ) : (
        <a href={dictionaryPath}>
          <span className="Glossary__lemma">{word.lemma.join(' ')}</span>
          {word.homonym !== 'I' && (
            <span className="Glossary__homonym"> {word.homonym}</span>
          )}
        </a>
      )}
    </>
  )
}

function GlossaryGuideword({ word }: { word: DictionaryWord }): JSX.Element {
  return <>“{word.guideWord}”</>
}

function GlossaryWord({
  tokens,
}: {
  tokens: readonly GlossaryToken[]
}): JSX.Element {
  const token = _.head(tokens)?.word
  const [lemmaMap, lemmaSetter] = useState<LemmaMap>(
    createLemmaMap(tokens.map((token) => token.uniqueLemma)),
  )

  return (
    <LineLemmasContext.Provider
      value={{
        lemmaMap: lemmaMap,
        lemmaSetter: lemmaSetter,
      }}
    >
      <span className="Transliteration">
        {token && (
          <LemmaPopover token={token}>
            <DisplayToken token={token} />
          </LemmaPopover>
        )}
      </span>
      {_(tokens)
        .map('label')
        .uniq()
        .map((label, index) => (
          <React.Fragment key={index}>
            {index > 0 ? ', ' : ' ('}
            {_.compact([label.object, label.surface, label.column])
              .map((singleLabel, index) => (
                <GlossaryLabel key={index} label={singleLabel} />
              ))
              .concat(
                <React.Fragment key="line number">
                  {label.line && lineNumberToString(label.line)}
                </React.Fragment>,
              )}
          </React.Fragment>
        ))
        .value()}
      )
    </LineLemmasContext.Provider>
  )
}

function GlossaryLabel({
  label: { abbreviation, status },
}: {
  label: Label
}): JSX.Element {
  return (
    <>
      {abbreviation}
      {status && <sup>{status.map(statusAbbreviation)}</sup>}{' '}
    </>
  )
}
