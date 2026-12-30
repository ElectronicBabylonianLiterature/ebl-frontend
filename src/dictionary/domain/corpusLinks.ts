import { ArchibabLink, OraccLink } from 'dictionary/domain/Word'

export function dapcaUrl(wordId: string): string {
  return `https://dapca.cnr.it/lemma/ebl/${encodeURIComponent(wordId)}`
}

export function archibabUrl(link: ArchibabLink): string {
  return `https://archibab.fr/textes?lems=${encodeURIComponent(link.lemma)}`
}

export function oraccUrl(link: OraccLink): string {
  return `https://oracc.museum.upenn.edu/search/search-results/${encodeURIComponent(
    link.citationForm,
  )}?proj=neo&ga_lang=akk&ga_isid=${encodeURIComponent(link.id)}`
}

export function dalUrl(dalId: string): string {
  return `https://dnms.org/dal/p#${encodeURIComponent(dalId)}`
}

export function ladUrl(ladId: string): string {
  return `https://lad.saw-leipzig.de/entry/${encodeURIComponent(ladId)}`
}
