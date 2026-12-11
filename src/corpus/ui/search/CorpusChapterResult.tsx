import React, { useEffect, useState } from 'react'
import withData from 'http/withData'
import TextService from 'corpus/application/TextService'
import { CorpusQueryItem } from 'query/QueryResult'
import { Col, Row } from 'react-bootstrap'
import { ChapterId, chapterIdToString } from 'transliteration/domain/chapter-id'
import { ChapterDisplay } from 'corpus/domain/chapter'
import { Markdown } from 'common/ui/Markdown'
import { genreFromAbbr } from 'corpus/ui/Corpus'
import CorpusChapterMatches from 'corpus/ui/search/CorpusChapterMatches'
import { RefreshCorpusMatches } from 'corpus/ui/search/CorpusSearchRecovery'
import fetchCorpusMatchBatch from 'corpus/ui/search/fetchCorpusMatchBatch'
import {
  CorpusMatchPair,
  uniqueCorpusMatchPairs,
} from 'corpus/ui/search/CorpusMatchPairs'
import useNearViewport from 'common/hooks/useNearViewport'

function GenreInfoRow({
  chapterId,
  textName,
}: {
  chapterId: ChapterId
  textName: string
}): JSX.Element {
  return (
    <Row>
      <Col className="justify-content-left fragment-result__match-info text-secondary">
        <a
          href={ChapterDisplay.urlFor(chapterId)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <small>
            <Markdown text={genreFromAbbr(chapterId.textId.genre)} />
            {textName && (
              <>
                &nbsp;&gt;&nbsp;
                <Markdown text={textName} />
              </>
            )}
            {' > '}
            {`${chapterIdToString(chapterId)} `}
            <i className="fas fa-external-link-alt" aria-hidden="true" />
          </small>
        </a>
      </Col>
    </Row>
  )
}

const ChapterResult = withData<
  {
    chapterId: ChapterId
    textService: TextService
    pairs: readonly CorpusMatchPair[]
    variantsToShow: number
    onTextNameChange: (textName: string) => void
  },
  {
    textService: TextService
    active: number
  },
  { chapter: ChapterDisplay | null }
>(
  function ChapterMatches({
    data: { chapter: chapterDisplay },
    chapterId,
    pairs,
    textService,
    variantsToShow,
    onTextNameChange,
  }): JSX.Element {
    useEffect(() => {
      onTextNameChange(chapterDisplay?.textName ?? '')
    }, [chapterDisplay, onTextNameChange])
    if (!chapterDisplay)
      return (
        <div role="alert">
          Chapter matches are unavailable for {chapterIdToString(chapterId)}.{' '}
          <RefreshCorpusMatches chapterId={chapterId} />
        </div>
      )
    return (
      <>
        <CorpusChapterMatches
          initialChapter={chapterDisplay}
          chapterId={chapterId}
          pairs={pairs}
          initiallyVisible={Math.min(pairs.length, variantsToShow)}
          textService={textService}
        />
        <hr />
      </>
    )
  },
  async ({ textService, chapterId, pairs, variantsToShow }, signal) => ({
    chapter: await fetchCorpusMatchBatch(
      textService,
      chapterId,
      pairs.slice(0, variantsToShow),
      signal,
    ),
  }),
  {
    watch: ({ active }) => [active],
    retry: true,
  },
)

export default function LazyChapterResult({
  chapter,
  textService,
  variantsToShow,
  pageIndex,
}: {
  chapter: CorpusQueryItem
  textService: TextService
  variantsToShow: number
  pageIndex: number
}): JSX.Element {
  const { containerRef, isNearViewport } = useNearViewport('0px')
  const [textName, setTextName] = useState('')
  const chapterId: ChapterId = {
    textId: chapter.textId,
    name: chapter.name,
    stage: chapter.stage,
  }
  const pairs = uniqueCorpusMatchPairs(chapter.lines, chapter.variants)
  if (pairs.length === 0) {
    return (
      <div className="corpus-search__chapter-slot">
        <p>
          Matching lines are unavailable for {chapterIdToString(chapterId)}.
        </p>
      </div>
    )
  }
  return (
    <div className="corpus-search__chapter-slot" ref={containerRef}>
      <GenreInfoRow chapterId={chapterId} textName={textName} />
      {isNearViewport && (
        <ChapterResult
          textService={textService}
          chapterId={chapterId}
          active={pageIndex}
          pairs={pairs}
          variantsToShow={variantsToShow}
          onTextNameChange={setTextName}
        />
      )}
      {!isNearViewport && (
        <p>Chapter {chapterIdToString(chapterId)} loads as you scroll.</p>
      )}
    </div>
  )
}
