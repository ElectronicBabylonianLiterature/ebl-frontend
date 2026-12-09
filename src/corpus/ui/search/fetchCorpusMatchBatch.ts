import TextService from 'corpus/application/TextService'
import { ChapterDisplay } from 'corpus/domain/chapter'
import {
  CorpusMatchPair,
  corpusMatchPairKey,
} from 'corpus/ui/search/CorpusMatchPairs'
import { ApiError } from 'http/ApiClient'
import { ChapterId } from 'transliteration/domain/chapter-id'

export default async function fetchCorpusMatchBatch(
  textService: TextService,
  chapterId: ChapterId,
  pairs: readonly CorpusMatchPair[],
  signal: AbortSignal,
): Promise<ChapterDisplay | null> {
  try {
    const chapter = await textService.findChapterDisplay(
      chapterId,
      pairs.map((pair) => pair.line),
      pairs.map((pair) => pair.variant),
      signal,
    )
    const returned = new Set(
      chapter.lines.flatMap((line) =>
        line.variants.map((variant) =>
          corpusMatchPairKey({
            line: line.originalIndex,
            variant: variant.originalIndex,
          }),
        ),
      ),
    )
    return pairs.every((pair) => returned.has(corpusMatchPairKey(pair)))
      ? chapter
      : null
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 500)
    )
      return null
    throw error
  }
}
