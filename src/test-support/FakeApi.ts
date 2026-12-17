import { ChapterDisplay } from 'corpus/domain/chapter'
import { ChapterId } from 'transliteration/domain/chapter-id'
import { ExtantLines } from 'corpus/domain/extant-lines'
import Word from 'dictionary/domain/Word'
import { museumNumberToString } from 'fragmentarium/domain/MuseumNumber'
import FragmentDto from 'fragmentarium/domain/FragmentDtos'
import { stringify } from 'common/utils/queryString'
import { WordQuery } from 'dictionary/application/WordService'
import FakeApiBase from 'test-support/FakeApiBase'
import {
  createChapterUrl,
  createTextUrl,
  Dto,
} from 'test-support/FakeApiExpectation'

export default class FakeApi extends FakeApiBase {
  expectTexts(texts: Dto[]): FakeApi {
    return this.expectGet('/texts', texts)
  }

  allowProvenances(provenances: Dto[]): FakeApi {
    return this.allowGet('/provenances', provenances)
  }

  expectText(text: Dto): FakeApi {
    return this.expectGet(createTextUrl(text), text)
  }

  expectChapterDisplay(chapter: ChapterDisplay): FakeApi {
    return this.expectGet(`${createChapterUrl(chapter.id)}/display`, {
      id: chapter.id,
      textHasDoi: chapter.textHasDoi,
      textName: chapter.textName,
      isSingleStage: chapter.isSingleStage,
      title: chapter.title,
      lines: chapter.lines,
      record: chapter.record,
    })
  }

  expectLineDetails(id: ChapterId, line: number, lineDetails: Dto): FakeApi {
    return this.expectGet(`${createChapterUrl(id)}/lines/${line}`, lineDetails)
  }

  expectManuscripts(id: ChapterId, manuscriptsDto: Dto[]): FakeApi {
    return this.expectGet(`${createChapterUrl(id)}/manuscripts`, manuscriptsDto)
  }

  expectExtantLines(id: ChapterId, extantLines: ExtantLines): FakeApi {
    return this.expectGet(`${createChapterUrl(id)}/extant_lines`, extantLines)
  }

  expectAnnotations(
    number: string,
    annotationDtos: readonly Dto[],
    mediaId: string,
    revision: string,
  ): FakeApi {
    return this.expectGet(
      `/fragments/${number}/annotations?${stringify({ generateAnnotations: false, mediaId, revision })}`,
      {
        fragmentNumber: number,
        mediaId,
        revision,
        textRevision: 'a'.repeat(64),
        annotationRevision: 0,
        annotations: annotationDtos,
      },
    )
  }

  expectFragment(fragmentDto: FragmentDto): FakeApi {
    return this.expectGet(
      `/fragments/${museumNumberToString(fragmentDto.museumNumber)}`,
      fragmentDto,
    )
  }

  expectPhoto(
    number: string,
    photo: { blobParts: string[]; options: { type: string } },
  ): FakeApi {
    return this.expectGet(`/fragments/${number}/photo`, photo, true)
  }

  expectSearchWords(query: WordQuery, words: readonly Word[]): FakeApi {
    return this.expectGet(
      `/words?query=${encodeURIComponent(
        stringify(query, { skipEmptyString: true }),
      )}`,
      words,
    )
  }

  expectWord(word: Word): FakeApi {
    return this.expectGet(`/words/${encodeURIComponent(word._id)}`, word)
  }

  expectUpdateWord(word: Word, savedWord: Word = word): FakeApi {
    return this.expectPost(
      `/words/${encodeURIComponent(word._id)}?returnWord=true`,
      word,
      savedWord,
    )
  }

  allowStatistics(statistics: Dto): FakeApi {
    return this.allowGet('/statistics', statistics)
  }

  allowDossiers(dossiers: Dto[]): FakeApi {
    return this.allowGet('/dossiers', dossiers)
  }

  allowGenres(genres: string[][]): FakeApi {
    return this.allowGet('/genres', genres)
  }

  allowLatestFragments(queryResult: Dto): FakeApi {
    return this.allowGet('/fragments/latest', queryResult)
  }

  allowImage(file: string): FakeApi {
    return this.allowGet(`/images/${file}`, {}, true)
  }
}
