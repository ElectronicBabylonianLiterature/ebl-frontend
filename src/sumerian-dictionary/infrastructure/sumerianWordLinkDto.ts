import { WordLink } from 'sumerian-dictionary/domain/SumerianWordParts'
import { WithOptional } from 'sumerian-dictionary/infrastructure/sumerianRenderingDto'

export type WordLinkDto = WithOptional<WordLink, 'homonym' | 'guideWord'>

export function toWordLink(dto: WordLinkDto): WordLink {
  return {
    id: dto.id,
    citationForm: dto.citationForm,
    homonym: dto.homonym ?? '',
    guideWord: dto.guideWord ?? '',
  }
}
