import _ from 'lodash'
import {
  AnnotationSetDto,
  readAnnotationSet,
} from 'fragmentarium/infrastructure/annotationSet'
import { Fragment, Script } from 'fragmentarium/domain/fragment'
import { Genres } from 'fragmentarium/domain/Genres'
import Reference from 'bibliography/domain/Reference'
import { LemmatizationDto } from 'transliteration/domain/Lemmatization'
import { AnnotationSet } from 'fragmentarium/domain/annotation'
import FragmentDto, {
  MesopotamianDateDto,
} from 'fragmentarium/domain/FragmentDtos'
import { ArchaeologyDto } from 'fragmentarium/domain/archaeologyDtos'
import { Colophon } from 'fragmentarium/domain/Colophon'
import { LineLemmaAnnotations } from 'fragmentarium/ui/fragment/lemma-annotation/LemmaAnnotation'
import { AnnotationSpans } from 'fragmentarium/ui/text-annotation/annotationSpan'
import { EditionFields } from 'fragmentarium/application/FragmentService'
import {
  createFragment,
  createFragmentPath,
} from 'fragmentarium/infrastructure/fragmentFactories'
import { ApiFragmentInfo } from 'fragmentarium/infrastructure/fragmentRepositoryInfo'

const authorizedScopesField = 'authorized_scopes'

export class ApiFragmentUpdates extends ApiFragmentInfo {
  updateGenres(number: string, genres: Genres): Promise<Fragment> {
    const path = createFragmentPath(number, 'genres')
    return this.apiClient
      .postJson<FragmentDto>(path, {
        genres: genres.genres,
      })
      .then(createFragment)
  }
  updateScopes(number: string, scopes: string[]): Promise<Fragment> {
    const path = createFragmentPath(number, 'scopes')
    return this.apiClient
      .postJson<FragmentDto>(path, { [authorizedScopesField]: scopes })
      .then(createFragment)
  }
  updateScript(number: string, script: Script): Promise<Fragment> {
    const path = createFragmentPath(number, 'script')
    return this.apiClient
      .postJson<FragmentDto>(path, {
        script: {
          period: script.period.name,
          periodModifier: script.periodModifier.name,
          uncertain: script.uncertain,
        },
      })
      .then(createFragment)
  }

  updateDate(
    number: string,
    date: MesopotamianDateDto | undefined,
  ): Promise<Fragment> {
    const path = createFragmentPath(number, 'date')
    return this.apiClient
      .postJson<FragmentDto>(path, { date })
      .then(createFragment)
  }

  updateDatesInText(
    number: string,
    datesInText: readonly MesopotamianDateDto[],
  ): Promise<Fragment> {
    const path = createFragmentPath(number, 'dates-in-text')
    return this.apiClient
      .postJson<FragmentDto>(path, { datesInText })
      .then(createFragment)
  }

  updateEdition(number: string, updates: EditionFields): Promise<Fragment> {
    const path = createFragmentPath(number, 'edition')
    return this.apiClient
      .postJson<FragmentDto>(path, _.omitBy(updates, _.isNull))
      .then(createFragment)
  }

  updateLemmatization(
    number: string,
    lemmatization: LemmatizationDto,
  ): Promise<Fragment> {
    const path = createFragmentPath(number, 'lemmatization')
    return this.apiClient
      .postJson<FragmentDto>(path, { lemmatization: lemmatization })
      .then(createFragment)
  }

  updateLemmaAnnotation(
    number: string,
    annotations: LineLemmaAnnotations,
    onPersisted?: () => void,
  ): Promise<Fragment> {
    const path = createFragmentPath(number, 'lemma-annotation')
    return this.apiClient
      .postJson<FragmentDto>(path, annotations, true, onPersisted)
      .then(createFragment)
  }

  updateReferences(number: string, references: Reference[]): Promise<Fragment> {
    const path = createFragmentPath(number, 'references')
    return this.apiClient
      .postJson<FragmentDto>(path, { references: references })
      .then(createFragment)
  }

  updateArchaeology(
    number: string,
    archaeology: ArchaeologyDto,
  ): Promise<Fragment> {
    const path = createFragmentPath(number, 'archaeology')
    return this.apiClient
      .postJson<FragmentDto>(path, { archaeology: archaeology })
      .then(createFragment)
  }

  updateColophon(number: string, colophon: Colophon): Promise<Fragment> {
    const path = createFragmentPath(number, 'colophon')
    return this.apiClient
      .postJson<FragmentDto>(path, { colophon: colophon })
      .then(createFragment)
  }

  updateAnnotations(set: AnnotationSet): Promise<AnnotationSet> {
    const {
      fragmentNumber,
      mediaId,
      revision,
      annotationRevision,
      annotations,
    } = set
    return this.apiClient
      .postJson<AnnotationSetDto>(
        `${createFragmentPath(fragmentNumber)}/annotations`,
        {
          fragmentNumber,
          mediaId,
          revision,
          annotationRevision,
          textRevision: set.textRevision,
          annotations: annotations.map(({ geometry, data }) => ({
            geometry: _.omit(geometry, 'type'),
            data,
          })),
        },
      )
      .then((dto) => readAnnotationSet(dto, set, annotationRevision + 1))
  }

  updateNamedEntityAnnotations(
    number: string,
    annotations: AnnotationSpans,
  ): Promise<Fragment> {
    return this.apiClient
      .postJson<FragmentDto>(createFragmentPath(number, 'named-entities'), {
        namedEntities: annotations.namedEntities,
        realia: annotations.realia,
      })
      .then(createFragment)
  }
}
