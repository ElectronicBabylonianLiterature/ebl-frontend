import { getDisplayName } from 'signs/domain/signListNames'

export interface SignSearchCatalogue {
  readonly name: string
  readonly label: string
  readonly reference: string
}

const references: readonly (readonly [string, string])[] = [
  ['MZL', 'R. Borger, *Mesopotamisches Zeichenlexikon* (Münster, ²2010).'],
  [
    'SLLHA',
    'A. Deimel, *Šumerisches Lexikon* (Rom, 1925/1950) / R. Labat, *Manuel d’épigraphie akkadienne* (Paris, ⁶1988).',
  ],
  [
    'ABZ',
    'R. Borger, *Assyrisch-babylonische Zeichenliste* (Neukirchen-Vluyn, ⁴1988).',
  ],
  [
    'OBZL',
    'C. Mittermayer, *Altbabylonische Zeichenliste der sumerisch-literarischen Texte* (Göttingen, 2006).',
  ],
  [
    'KWU',
    'N. Schneider, *Die Keilschriftzeichen der Wirtschaftsurkunden von Ur III* (Rom, 1935).',
  ],
  [
    'LAK',
    'A. Deimel, *Liste der archaischen Keilschriftzeichen* (Leipzig, 1922).',
  ],
  [
    'HZL',
    'Ch. Rüster; E. Neu, *Hethitisches Zeichenlexikon* (Wiesbaden, 1989).',
  ],
]

export const signSearchCatalogues: readonly SignSearchCatalogue[] =
  references.map(([name, reference]) => ({
    name,
    label: getDisplayName(name),
    reference,
  }))
