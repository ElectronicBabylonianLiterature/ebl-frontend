export const tabIds = [
  'project',
  'library',
  'corpus',
  'signs',
  'akkadian-dictionary',
  'bibliography',
  'news',
  'archaeology',
] as const
export type TabId = (typeof tabIds)[number]
