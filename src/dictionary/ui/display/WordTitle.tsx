import React from 'react'
import Word, { wordPosLabels } from 'dictionary/domain/Word'
import { Markdown } from 'common/ui/Markdown'
import { Col, Row } from 'react-bootstrap'
import transcriptionsToPhoneticSegments from 'akkadian/application/phonetics/segments'
import { Ipa } from 'akkadian/ui/akkadianWordAnalysis'
import WordPronunciation from 'dictionary/ui/display/WordPronunciation'
import GagPatternLabel from 'dictionary/ui/display/GagPatternLabel'
import 'dictionary/ui/display/wordEntry.sass'

function wordIpa(word: Word): JSX.Element {
  try {
    return (
      <Ipa
        segments={transcriptionsToPhoneticSegments(word.lemma)}
        enclose={true}
      />
    )
  } catch {
    return <></>
  }
}

export default function WordTitle({ word }: { word: Word }): JSX.Element {
  return (
    <>
      <Row>
        <Col>
          <strong
            className={word.isGhostWord ? 'word-entry__ghost-form' : undefined}
          >
            {word.attested === false && '*'}
            {word.lemma.join(' ')} {word.homonym}
          </strong>
          {word.isGhostWord && (
            <span className="word-entry__tag word-entry__tag--ghost">
              ghost word
            </span>
          )}
          {word.guideWord.length > 0 && (
            <>
              , &ldquo;
              <Markdown text={word.guideWord} />
              &rdquo;
            </>
          )}
        </Col>
        {(wordPosLabels(word).length > 0 || word.nominalPattern) && (
          <Col>
            <h5 className="text-secondary">
              {wordPosLabels(word).length > 0 &&
                `(${wordPosLabels(word).join(', ')})`}
              {word.nominalPattern && (
                <span className="word-title__nominal-pattern">
                  {' '}
                  <GagPatternLabel
                    derivedPattern={word.nominalPattern}
                    id={`nominal-pattern-${word._id}`.replace(/\s/g, '-')}
                  />
                </span>
              )}
            </h5>
          </Col>
        )}
        <Col xs="auto" className="ipaTranscription pr-5 mr-5">
          {wordIpa(word)}
          <WordPronunciation word={word} />
        </Col>
      </Row>
      {word.arabicGuideWord.length > 0 && (
        <Row>
          <Col className="arabicGuideWord">{word.arabicGuideWord}</Col>
        </Row>
      )}
    </>
  )
}
