import React, {
  PropsWithChildren,
  ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import _ from 'lodash'
import { Link } from 'react-router-dom'
import SessionContext from 'auth/SessionContext'
import InlineMarkdown from 'common/ui/InlineMarkdown'
import ErrorBoundary from 'common/errors/ErrorBoundary'
import { Derived } from 'dictionary/domain/Word'
import { derivedWordId } from 'dictionary/domain/gagPatterns'
import { partOfSpeechLabel } from 'dictionary/domain/positionsOfSpeech'
import { searchSources } from 'dictionary/domain/wordQuery'
import { WordSummary } from 'dictionary/domain/wordSearchResult'

const MAX_FORMS = 3
const MAX_RELATED = 8

function wordUrl(id: string): string {
  return `/dictionary/${encodeURIComponent(id)}`
}

function sourceLabel(code: string): string {
  const source = searchSources.find(({ value }) => value === code)
  return source?.shortLabel ?? source?.label ?? code
}

function isProperNoun(word: WordSummary): boolean {
  return !_.isEmpty(word.namedEntityTags)
}

function formLabel({ lemma, attested }: WordSummary['forms'][number]): string {
  return `${attested ? '' : '*'}${lemma.join(' ')}`
}

function otherForms(word: WordSummary): string[] {
  const lemma = word.lemma.join(' ')
  return _.uniq(word.forms.map(formLabel)).filter(
    (form) => form !== lemma && form !== `${lemma}m`,
  )
}

function isWord({ lemma }: Derived): boolean {
  return lemma.join('') !== ''
}

function curlQuotes(text: string): string {
  return text.replace(/"([^"]*)"/g, '“$1”')
}

function WordLink({ word }: { word: Derived }): JSX.Element {
  return (
    <>
      <Link to={wordUrl(derivedWordId(word))}>
        <em>{word.lemma.join(' ')}</em>
      </Link>{' '}
      {word.homonym}
    </>
  )
}

function Heading({ word }: { word: WordSummary }): JSX.Element {
  const session = useContext(SessionContext)
  const pos = [...(word.namedEntityTags ?? []), ...word.pos]
    .map((code) => partOfSpeechLabel(code) ?? code)
    .join(', ')
  const { nominalPattern: pattern } = word
  return (
    <div className="word-result__heading">
      <dfn>
        <Link
          to={wordUrl(word._id)}
          className={`word-result__lemma${word.isGhostWord ? ' word-result__lemma--ghost' : ''}`}
        >
          {word.attested === false && '*'}
          {word.lemma.join(' ')}
        </Link>{' '}
        {word.homonym}
      </dfn>
      {word.guideWord && (
        <span>
          “<InlineMarkdown source={word.guideWord} />”
        </span>
      )}
      {pos && <span className="word-result__detail">{pos}</span>}
      {pattern && (
        <em className="word-result__detail">
          {pattern.pattern}
          {pattern.ending && ` + -${pattern.ending}`}
          {(pattern.uncertain || pattern.checked === false) && '?'}
        </em>
      )}
      {!isProperNoun(word) && !word.sources.includes('CDA') && (
        <span
          className="word-result__tag"
          title="Not listed in the printed CDA"
        >
          new
        </span>
      )}
      {word.isGhostWord && (
        <span className="word-result__tag word-result__tag--ghost">
          ghost word
        </span>
      )}
      {session.isAllowedToWriteWords() && (
        <Link
          to={`${wordUrl(word._id)}/edit`}
          className="word-result__edit"
          aria-label={`Edit ${word._id}`}
        >
          <i className="fas fa-edit" aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}

function Definition({
  source,
  text,
}: NonNullable<WordSummary['definition']>): JSX.Element {
  const element = useRef<HTMLDivElement>(null)
  const [isLong, setIsLong] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  useLayoutEffect(() => {
    const { scrollHeight = 0, clientHeight = 0 } = element.current ?? {}
    setIsLong(scrollHeight > clientHeight + 2)
  }, [text])
  return (
    <>
      <div
        ref={element}
        className={`word-result__definition${isOpen ? '' : ' word-result__definition--cut'}`}
      >
        <span className="word-result__source">{sourceLabel(source)}:</span>{' '}
        <InlineMarkdown source={curlQuotes(text.replace(/;\s*$/, ''))} />
      </div>
      {isLong && (
        <button
          type="button"
          className="word-result__toggle"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? 'Show less' : 'Show all'}
        </button>
      )}
    </>
  )
}

function Related({ words }: { words: readonly Derived[] }): JSX.Element {
  const shown = words.slice(0, MAX_RELATED)
  const more = words.length - shown.length
  return (
    <div className="word-result__detail">
      Related:{' '}
      {shown.map((word, index) => (
        <React.Fragment key={index}>
          {index > 0 && ', '}
          <WordLink word={word} />
        </React.Fragment>
      ))}
      {more > 0 && ` and ${more} more`}
    </div>
  )
}

function Fact({ children }: PropsWithChildren): JSX.Element {
  return <span className="word-result__fact">{children}</span>
}

function attestedNames({ attestedIn }: WordSummary): string {
  const names = (attestedIn?.periods ?? []).map(({ name }) => name).join(', ')
  const places = (attestedIn?.places ?? []).map(({ name }) => name).join(', ')
  return names && places ? `${names} (${places})` : names || places
}

function Facts({ word }: { word: WordSummary }): JSX.Element {
  const forms = otherForms(word)
  const attested = attestedNames(word)
  const facts: ReactNode[] = [
    word.derivedFrom && isWord(word.derivedFrom) && (
      <>
        from <WordLink word={word.derivedFrom} />
      </>
    ),
    forms.length > 0 && (
      <>
        also <em>{forms.slice(0, MAX_FORMS).join(', ')}</em>
        {forms.length > MAX_FORMS && ' …'}
      </>
    ),
    attested && <span title="Attested in">{attested}</span>,
    word.sources.map(sourceLabel).join(', '),
    word.referenceCount > 0 &&
      `${word.referenceCount.toLocaleString('en')} reference${
        word.referenceCount === 1 ? '' : 's'
      }`,
  ]
  return (
    <div className="word-result__detail">
      {_.compact(facts).map((fact, index) => (
        <Fact key={index}>{fact}</Fact>
      ))}
    </div>
  )
}

export default function WordResult({
  word,
}: {
  word: WordSummary
}): JSX.Element {
  const related = word.derived.flat().filter(isWord)
  return (
    <li className="word-result">
      <ErrorBoundary>
        <Heading word={word} />
        {word.definition && <Definition {...word.definition} />}
        {related.length > 0 && <Related words={related} />}
        <Facts word={word} />
      </ErrorBoundary>
    </li>
  )
}
