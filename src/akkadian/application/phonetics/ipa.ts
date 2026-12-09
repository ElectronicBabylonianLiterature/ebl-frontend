import { transcriptionToIpaMap } from 'akkadian/domain/transcription/transcription'

export interface IpaProps {
  isStressed?: boolean
  isAffricative?: boolean
  isPharyngealized?: boolean
}

function getIpaMap(isAffricative: boolean, isPharyngealized: boolean) {
  let IpaMap = transcriptionToIpaMap.basic
  if (isAffricative) {
    IpaMap = {
      ...IpaMap,
      ...transcriptionToIpaMap.affricative,
    }
  }
  if (isPharyngealized) {
    IpaMap = {
      ...IpaMap,
      ...transcriptionToIpaMap.pharyngealized,
    }
  }
  if (isAffricative && isPharyngealized) {
    IpaMap = {
      ...IpaMap,
      ...transcriptionToIpaMap['pharyngealized-affricative'],
    }
  }
  return IpaMap
}

export function transcriptionToIpa(
  transcription: string,
  options: IpaProps = {
    isStressed: false,
    isAffricative: false,
    isPharyngealized: false,
  },
): string {
  const map = getIpaMap(
    options.isAffricative ?? false,
    options.isPharyngealized ?? false,
  )
  // One pass over the text: chaining replacements would convert the output of one rule again by a
  // later one (affricative ṣ → t͡s… → t͡t͡s…).
  const table = map as Record<string, string>
  const keys = Object.keys(table)
    .sort((a, b) => b.length - a.length)
    .map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const ipa = transcription.replace(
    new RegExp(keys.join('|'), 'gu'),
    (letter) => table[letter],
  )
  return options.isStressed ? `ˈ${ipa}` : ipa
}
