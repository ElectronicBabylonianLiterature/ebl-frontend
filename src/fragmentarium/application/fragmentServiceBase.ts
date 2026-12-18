import Reference from 'bibliography/domain/Reference'
import Annotation from 'fragmentarium/domain/annotation'
import { Fragment, Script } from 'fragmentarium/domain/fragment'
import { LemmatizationDto } from 'transliteration/domain/Lemmatization'
import { Genres } from 'fragmentarium/domain/Genres'
import WordRepository from 'dictionary/infrastructure/WordRepository'
import BibliographyService from 'bibliography/application/BibliographyService'
import ReferenceInjector from 'transliteration/application/ReferenceInjector'
import { ArchaeologyDto } from 'fragmentarium/domain/archaeologyDtos'
import { Colophon } from 'fragmentarium/domain/Colophon'
import { LineLemmaAnnotations } from 'fragmentarium/ui/fragment/lemma-annotation/LemmaAnnotation'
import { MesopotamianDateDto } from 'fragmentarium/domain/FragmentDtos'
import { AnnotationSpans } from 'fragmentarium/ui/text-annotation/annotationSpan'
import { AnnotationSaveResult } from 'fragmentarium/ui/text-annotation/annotationSave'
import ConcurrencyLimiter from 'common/utils/ConcurrencyLimiter'
import SharedAbortableRequests from 'common/utils/SharedAbortableRequests'
import {
  AnnotationRepository,
  EditionFields,
  FragmentRepository,
  ImageRepository,
} from 'fragmentarium/application/fragmentServicePorts'
import {
  defaultCacheScope,
  FragmentCache,
} from 'fragmentarium/application/fragmentCache'
import { injectReferences } from 'fragmentarium/application/fragmentReferences'

const fragmentFetchConcurrencyLimit = 6
const thumbnailFetchConcurrencyLimit = 8

export class FragmentServiceBase {
  protected readonly referenceInjector: ReferenceInjector
  protected readonly cache: FragmentCache
  protected readonly fragmentFetchLimiter = new ConcurrencyLimiter(
    fragmentFetchConcurrencyLimit,
  )
  protected readonly thumbnailFetchLimiter = new ConcurrencyLimiter(
    thumbnailFetchConcurrencyLimit,
  )
  protected readonly fragmentRequests = new SharedAbortableRequests<Fragment>()

  constructor(
    protected readonly fragmentRepository: FragmentRepository &
      AnnotationRepository,
    protected readonly imageRepository: ImageRepository,
    protected readonly wordRepository: WordRepository,
    protected readonly bibliographyService: BibliographyService,
    getCacheScope: () => string = () => defaultCacheScope,
  ) {
    this.referenceInjector = new ReferenceInjector(bibliographyService)
    this.cache = new FragmentCache(getCacheScope)
  }

  updateGenres(number: string, genres: Genres): Promise<Fragment> {
    return this.refresh(this.fragmentRepository.updateGenres(number, genres))
  }

  reloadFragment(number: string, signal?: AbortSignal): Promise<Fragment> {
    return this.refresh(this.fragmentRepository.findFresh(number, signal))
  }

  updateScript(number: string, script: Script): Promise<Fragment> {
    return this.refresh(this.fragmentRepository.updateScript(number, script))
  }

  updateScopes(number: string, scopes: string[]): Promise<Fragment> {
    return this.fragmentRepository
      .updateScopes(number, scopes)
      .then((fragment) => {
        this.cache.clearThumbnails(number)
        return this.afterPersistence(fragment, null)
      })
  }

  updateDate(
    number: string,
    date: MesopotamianDateDto | undefined,
  ): Promise<Fragment> {
    return this.refresh(this.fragmentRepository.updateDate(number, date))
  }

  updateDatesInText(
    number: string,
    datesInText: MesopotamianDateDto[],
  ): Promise<Fragment> {
    return this.refresh(
      this.fragmentRepository.updateDatesInText(number, datesInText),
    )
  }

  updateEdition(number: string, updates: EditionFields): Promise<Fragment> {
    return this.refresh(this.fragmentRepository.updateEdition(number, updates))
  }

  updateLemmatization(
    number: string,
    lemmatization: LemmatizationDto,
  ): Promise<Fragment> {
    return this.refresh(
      this.fragmentRepository.updateLemmatization(number, lemmatization),
    )
  }

  updateLemmaAnnotation(
    number: string,
    annotations: LineLemmaAnnotations,
    onPersisted?: () => void,
  ): Promise<Fragment> {
    if (!onPersisted) {
      return this.refresh(
        this.fragmentRepository.updateLemmaAnnotation(number, annotations),
      )
    }
    let acknowledged = false
    return this.refresh(
      this.fragmentRepository.updateLemmaAnnotation(number, annotations, () => {
        acknowledged = true
        onPersisted()
      }),
    ).catch((error: Error) => {
      if (acknowledged) {
        this.cache.clearFragments(number)
        this.cache.clearQueryResults()
      }
      throw error
    })
  }

  updateReferences(
    number: string,
    references: readonly Reference[],
  ): Promise<Fragment> {
    return this.refresh(
      this.fragmentRepository.updateReferences(number, references),
    )
  }

  updateArchaeology(
    number: string,
    archaeology: ArchaeologyDto,
  ): Promise<Fragment> {
    return this.refresh(
      this.fragmentRepository.updateArchaeology(number, archaeology),
    )
  }

  updateColophon(number: string, colophon: Colophon): Promise<Fragment> {
    return this.refresh(
      this.fragmentRepository.updateColophon(number, colophon),
    )
  }

  updateAnnotations(
    number: string,
    annotations: readonly Annotation[],
  ): Promise<readonly Annotation[]> {
    return this.fragmentRepository
      .updateAnnotations(number, annotations)
      .then((updatedAnnotations) => {
        this.cache.clearFragments(number)
        this.cache.clearQueryResults()
        return updatedAnnotations
      })
  }

  updateNamedEntityAnnotations(
    number: string,
    annotations: AnnotationSpans,
  ): Promise<AnnotationSaveResult> {
    const generation = this.cache.currentGeneration
    return this.fragmentRepository
      .updateNamedEntityAnnotations(number, annotations)
      .then((persisted: Fragment) =>
        this.afterPersistence(persisted, generation)
          .then((fragment: Fragment) => ({
            fragment,
            refreshError: null,
          }))
          .catch((error: Error) => ({
            fragment: persisted,
            refreshError: error,
          })),
      )
  }

  protected refresh(updated: Promise<Fragment>): Promise<Fragment> {
    const generation = this.cache.currentGeneration
    return updated.then((fragment) =>
      this.afterPersistence(fragment, generation),
    )
  }

  private async afterPersistence(
    persisted: Fragment,
    requestGeneration: number | null,
  ): Promise<Fragment> {
    const canPublish = requestGeneration === this.cache.currentGeneration
    this.cache.clearFragments(persisted.number)
    this.cache.clearQueryResults()
    const generation = this.cache.currentGeneration
    const fragment = await this.injectReferences(persisted)
    if (canPublish && generation === this.cache.currentGeneration) {
      this.cache.storeUpdatedFragment(fragment)
    }
    return fragment
  }

  protected injectReferences(fragment: Fragment): Promise<Fragment> {
    return injectReferences(this.referenceInjector, fragment)
  }
}
