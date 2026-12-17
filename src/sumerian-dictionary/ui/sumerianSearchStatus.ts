import { formatCount } from 'sumerian-dictionary/domain/sumerianWordHelpers'
import {
  kindOptions,
  SearchOptions,
  SumerianSearchState,
  sourceOptions,
} from 'sumerian-dictionary/ui/sumerianDictionaryPage'

function optionLabel<T extends string>(
  options: SearchOptions<T>,
  value: T,
): string {
  return options
    .filter(([option]) => option === value)
    .map(([, label]) => label)
    .join('')
}

function lemmata(count: number): string {
  return count === 1 ? 'lemma' : 'lemmata'
}

export function getSearchScope(state: SumerianSearchState): string {
  return [
    state.kind !== 'all' && ` in ${optionLabel(kindOptions, state.kind)}`,
    state.source !== 'any' &&
      ` from ${optionLabel(sourceOptions, state.source)}`,
  ]
    .filter(Boolean)
    .join('')
}

export function getSearchStatus(
  state: SumerianSearchState,
  shown: number,
  total: number,
): string {
  return total === 0
    ? `No lemmata match ${state.query}${getSearchScope(state)}.`
    : `Showing ${formatCount(shown)} of ${formatCount(total)} ${lemmata(total)}`
}
