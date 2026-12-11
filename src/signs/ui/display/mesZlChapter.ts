export type MesZlChapter = 'kap3' | 'kap2'

export function isMesZlChapter(value: unknown): value is MesZlChapter {
  return value === 'kap3' || value === 'kap2'
}
